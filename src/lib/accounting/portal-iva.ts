import {z} from 'zod';
import {cents} from '@/lib/workspace/format';
import {readSource, voucherIdentity, type ImportVoucher} from '@/lib/imports';
import type {Company,Voucher} from '@/lib/workspace/model';
import {hashWork,readWork,workFile} from './work-archive';
import {voucherTotalDifference} from '@/lib/workspace/voucher-totals';

export const portalName=(month:string)=>`portal-iva-${month}-revision.csv`;
const amount=z.string().regex(/^\d{1,14}\.\d{2}$/);
const snapshotRow=z.object({direction:z.enum(['purchase','sale']),date:z.iso.date(),receipt_type:z.string().regex(/^\d{3}$/),point_of_sale:z.number().int().min(0).max(99999),receipt_number:z.number().int().positive(),counterparty_cuit:z.string().regex(/^\d{11}$/),currency:z.literal('ARS'),taxable:amount,untaxed:amount,exempt:amount,vat:amount,other_taxes:amount,total:amount});
export type PortalRow=z.infer<typeof snapshotRow>;
const headers=['direccion','fecha','tipo','punto_venta','numero','cuit','moneda','neto','no_gravado','exento','iva','otros_tributos','total'];
export const portalTemplate=headers.join(';')+'\r\n';
export async function readPortalInventory(file:File,month:string){
 const table=await readSource(await file.arrayBuffer(),file.name);
 if(JSON.stringify(table.headers)!==JSON.stringify(headers))throw new Error('Usá la plantilla de relevamiento del Portal IVA. Mis Comprobantes no acredita lo registrado en Portal IVA.');
 const result:PortalRow[]=[],seen=new Set<string>();
 for(const row of table.rows){const c=row.cells;if(row.invalidCells?.length)throw new Error(`Fila ${row.row}: convertí fórmulas a valores.`);
  const v=snapshotRow.parse({direction:c[0]==='compra'?'purchase':c[0]==='venta'?'sale':c[0],date:c[1],receipt_type:c[2],point_of_sale:Number(c[3]),receipt_number:Number(c[4]),counterparty_cuit:c[5],currency:c[6],taxable:c[7],untaxed:c[8],exempt:c[9],vat:c[10],other_taxes:c[11],total:c[12]});
  if(!v.date.startsWith(month))throw new Error(`Fila ${row.row}: fuera del mes.`);const key=voucherIdentity(v as ImportVoucher);if(seen.has(key))throw new Error(`Fila ${row.row}: identidad repetida en el Portal.`);seen.add(key);result.push(v);
 }return result;
}
function comparable(v:Pick<Voucher,'date'|'currency'|'taxable'|'untaxed'|'exempt'|'vat'|'other_taxes'|'total'>){return JSON.stringify([v.date,v.currency,...[v.taxable,v.untaxed,v.exempt,v.vat,v.other_taxes,v.total].map(n=>cents(n).toString())]);}
export function comparePortal(vouchers:Voucher[],company:Company,month:string,inventory:PortalRow[],reviewed:boolean){
 const own=vouchers.filter(v=>v.company_id===company.id&&v.organization_id===company.organization_id&&v.date.startsWith(month));
 const index=new Map(inventory.map(v=>[voucherIdentity(v as ImportVoucher),v]));
 const rows=own.map(v=>{const found=index.get(voucherIdentity({...v,counterparty_cuit:v.counterparty_cuit??''}));return {voucher:v,status:!reviewed?'pending':v.review_status!=='approved'?'review':!found?'missing':comparable(v)===comparable(found)?'matched':'different'};});
 const extra=inventory.filter(v=>!own.some(own=>voucherIdentity({...own,counterparty_cuit:own.counterparty_cuit??''})===voucherIdentity(v as ImportVoucher)));
 return {rows,extra};
}
export async function portalFingerprint(vouchers:Voucher[],company:Company,month:string,periodStatus:string,inventory:PortalRow[]){return hashWork({company:company.id,month,status:periodStatus,vouchers:vouchers.filter(v=>v.company_id===company.id&&v.organization_id===company.organization_id&&v.date.startsWith(month)).sort((a,b)=>a.id.localeCompare(b.id)),inventory});}
export function portalReviewFile(company:Company,month:string,fingerprint:string,inventory:PortalRow[],confirmed:boolean){return workFile(company,month,'portal-iva-v1',portalName(month),{meta:{fingerprint,confirmed},...Object.fromEntries(inventory.map((row,i)=>[`row:${i}`,row]))});}
export async function restorePortalReview(file:File,company:Company,month:string){const data=await readWork(file,company,month,'portal-iva-v1');const meta=z.object({fingerprint:z.string(),confirmed:z.boolean()}).parse(data.meta);const inventory=Object.entries(data).filter(([k])=>k.startsWith('row:')).map(([,v])=>snapshotRow.parse(v));return {meta,inventory};}
const digits=(v:string|number,width:number)=>{const text=String(v);if(!/^\d+$/.test(text)||text.length>width)throw new Error('Campo numérico fuera de formato.');return text.padStart(width,'0');};
const money=(v:string)=>digits(cents(v).toString(),15);
const rateCodes:Record<string,string>={'2.5':'0009','5':'0008','10.5':'0004','21':'0005','27':'0006'};
export function portalPurchaseFiles(vouchers:Voucher[]){
 if(!vouchers.length)throw new Error('No hay compras faltantes seleccionadas.');
 const seen=new Set<string>(),heads:string[]=[],rates:string[]=[];
 for(const v of vouchers){
  const key=voucherIdentity({...v,counterparty_cuit:v.counterparty_cuit??''});if(seen.has(key))throw new Error('Comprobante duplicado.');seen.add(key);
  if(v.direction!=='purchase'||v.receipt_type!=='001'||v.currency!=='ARS'||v.exchange_rate!=='1.000000'&&v.exchange_rate!=='1.00'&&v.exchange_rate!=='1')throw new Error('Salida verificada solo para Factura A (001), compras ordinarias en ARS.');
  if(v.review_status!=='approved'||v.deductible_vat===null||cents(v.total)<=0n)throw new Error('Aprobá la compra y definí el crédito fiscal.');
  if(cents(v.other_taxes)||cents(v.untaxed)||cents(v.exempt)||voucherTotalDifference(v)!==0n)throw new Error('Tributos, exentos, no gravados o redondeo requieren un caso de Portal verificado; conservá el papel y revisá en el portal.');
  const nonzero=Object.entries(v.vat_breakdown).filter(([,n])=>cents(n)!==0n);
  if(nonzero.length!==1||!rateCodes[nonzero[0][0]]||cents(nonzero[0][1])!==cents(v.vat))throw new Error('Se requiere una alícuota informada. Para IVA mixto faltan bases originales por alícuota.');
  const [whole,decimal='']=nonzero[0][0].split('.'),rateUnits=BigInt(whole)*100n+BigInt(decimal.padEnd(2,'0'));if((cents(v.taxable)*rateUnits+5000n)/10000n!==cents(v.vat))throw new Error('El IVA no coincide con base y alícuota bajo el redondeo verificado. Revisalo en el portal sin cambiar el original.');
  if(cents(v.deductible_vat)<0n||cents(v.deductible_vat)>cents(v.vat))throw new Error('Crédito computable fuera de rango.');
  const name=(v.counterparty_name??'').trim();if(!name||!/^[\x20-\x7e\xa0-\xff]+$/.test(name)||!/^\d{11}$/.test(v.counterparty_cuit??''))throw new Error('Revisá denominación ANSI y CUIT del vendedor.');
  const identity=v.receipt_type+digits(v.point_of_sale,5)+digits(v.receipt_number,20);
  const header=v.date.replaceAll('-','')+identity+' '.repeat(16)+'80'+digits(v.counterparty_cuit!,20)+name.slice(0,30).padEnd(30,' ')+money(v.total)+money(v.untaxed)+money(v.exempt)+'0'.repeat(15*5)+'PES'+'0001000000'+'1'+' '+money(v.deductible_vat)+money(v.other_taxes)+'0'.repeat(11)+' '.repeat(30)+'0'.repeat(15);
  const rate=identity+'80'+digits(v.counterparty_cuit!,20)+money(v.taxable)+nonzero.map(([rate])=>rateCodes[rate])[0]+money(v.vat);
  if(header.length!==325||rate.length!==84)throw new Error('Longitud de registro incorrecta.');heads.push(header);rates.push(rate);
 }
 const ansi=(lines:string[])=>Uint8Array.from([...lines.join('\r\n')+'\r\n'].map(char=>char.charCodeAt(0)));
 return {headers:ansi(heads),rates:ansi(rates),count:heads.length};
}
