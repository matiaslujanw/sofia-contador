import * as XLSX from 'xlsx';
import {cents,decimalFromCents} from '@/lib/workspace/format';
import type {Company,WorkspaceState,Voucher} from '@/lib/workspace/model';
import {fiscalScope,comafiCategories,type FiscalBanks,type FiscalInput,type computeFiscal} from './fiscal-work';
import {voucherJournal,pair} from './engine';
import {accountProperties} from './core/engine';
import {bookSchema,type BookValues} from './model';
export type FiscalMapping={control:string;vat:string;other:string;rounding:string;rounding_reason:string};
export const emptyFiscalMapping=():FiscalMapping=>({control:'',vat:'',other:'',rounding:'',rounding_reason:''});
export function checkedFiscalEntry(state:WorkspaceState,company:Company,month:string,source:Voucher|FiscalBanks['rows'][number],mapping:FiscalMapping,input:FiscalInput):BookValues{
 const scope=fiscalScope(state,company,month);let entry:BookValues;
 if('direction' in source){if(!scope.vouchers.some(v=>v.id===source.id)||source.currency!=='ARS')throw new Error('El comprobante requiere alcance o conversión fiscal revisada.');if(state.bookRecords.some(r=>r.company_id===company.id&&r.organization_id===company.organization_id&&r.payload.kind==='journal'&&r.payload.source_key===`voucher:${source.id}`))throw new Error('Ya existe un asiento de este comprobante en Sofía.');if(source.xubio_status==='registered')throw new Error('El comprobante ya figura registrado en Xubio.');entry=voucherJournal(source,mapping);}
 else{
  const decision=input.bank[source.id];if(!decision||!['include','exclude'].includes(decision.treatment)||!decision.evidence.trim())throw new Error('Revisá el tratamiento fiscal y respaldo del cargo bancario.');
  if(source.currency!=='ARS'||source.date.slice(0,7)!==month)throw new Error('El cargo requiere conversión o revisión del período.');
  // A partial fiscal credit is not a partial bank debit: it needs an explicit split.
  if(decision.treatment==='include'&&cents(decision.amount)!==cents(source.amount))throw new Error('El cargo tiene computabilidad parcial: discriminá las cuentas del importe restante antes de contabilizar.');
  if(!mapping.control||!mapping.other||mapping.control===mapping.other)throw new Error('Elegí cuentas distintas para el cargo y el banco.');
  const value=cents(source.amount);entry=bookSchema.parse({kind:'journal',date:source.date,reference:`Banco ${source.account} ${source.date}`,description:source.description.slice(0,180)||'Cargo bancario revisado',currency:'ARS',document_id:source.documentId,source_key:`fiscal-bank:${source.id}`,lines:value>0n?pair(mapping.other,mapping.control,value):pair(mapping.control,mapping.other,-value)});
 }
 if(entry.kind!=='journal')throw new Error('Propuesta incompatible.');
 for(const line of entry.lines){const a=state.accounts.find(a=>a.id===line.account_id&&a.company_id===company.id&&a.organization_id===company.organization_id&&a.status==='active');if(!a||!accountProperties(state,a).postable)throw new Error('Elegí cuentas de detalle activas de esta empresa.');}
 if(new Set(entry.lines.map(l=>l.account_id)).size<2)throw new Error('Revisá las cuentas: el asiento requiere contrapartidas distintas.');
 return entry;
}
export function fiscalDetails(state:WorkspaceState,company:Company,month:string,banks:FiscalBanks,input:FiscalInput){
 const {vouchers,tasks}=fiscalScope(state,company,month);
 const byDirection=(direction:'purchase'|'sale')=>{const rows=vouchers.filter(v=>v.direction===direction);return {rows,absent:!rows.length&&tasks.some(t=>t.title===(direction==='sale'?'Recepción de comprobantes emitidos':'Recepción de comprobantes recibidos')&&t.status==='not_applicable'),reviewed:rows.filter(v=>v.review_status==='approved').length};};
 const rates=new Map<string,{purchase:bigint;sale:bigint}>();for(const v of vouchers.filter(v=>v.currency==='ARS'&&v.review_status==='approved'))for(const [rate,value] of Object.entries(v.vat_breakdown??{})){const row=rates.get(rate)??{purchase:0n,sale:0n};row[v.direction==='purchase'?'purchase':'sale']+=cents(String(value));rates.set(rate,row);}
 return {purchases:byDirection('purchase'),sales:byDirection('sale'),rates:[...rates].sort(([a],[b])=>Number(a)-Number(b)),banks:banks.rows.map(row=>({...row,decision:input.bank[row.id]}))};
}
export function fiscalWorkbook(state:WorkspaceState,company:Company,month:string,banks:FiscalBanks,input:FiscalInput,result:ReturnType<typeof computeFiscal>){
 const detail=fiscalDetails(state,company,month,banks,input),wb=XLSX.utils.book_new();
 const add=(name:string,rows:(string|number)[][])=>{const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=(rows[0]??[]).map(()=>({wch:24}));XLSX.utils.book_append_sheet(wb,ws,name);};
 const meta=[['Empresa',company.legal_name],['CUIT',company.cuit],['Período',month],['Inicio actividades',company.start_date??'Sin definir'],['Cierre ejercicio MM-DD',company.fiscal_year_end||'Sin definir'],['Estado',input.approved&&result.ready?'Revisado; no presentado':'Borrador'],['Compras',detail.purchases.absent?'Sin actividad confirmado':`${detail.purchases.rows.length} cargadas; ${detail.purchases.reviewed} revisadas`],['Ventas',detail.sales.absent?'Sin actividad confirmado':`${detail.sales.rows.length} cargadas; ${detail.sales.reviewed} revisadas`],['Extractos',String(banks.sources.length)],...result.issues.map(i=>['Observación',i])];
 add('Control',meta);
 for(const [name,d] of [['Compras',detail.purchases],['Ventas',detail.sales]] as const)add(name,[['Fecha','Tipo','Punto venta','Número','CUIT','Contraparte','Moneda','Neto gravado','No gravado','Exento','IVA informado','IVA computable','Otros tributos','Total original','Revisión','Respaldo original','Cuenta imputada','IVA por alícuota'],...d.rows.map(v=>[v.date,v.receipt_type,String(v.point_of_sale),String(v.receipt_number),v.counterparty_cuit??'',v.counterparty_name??'',v.currency,v.taxable,v.untaxed,v.exempt,v.vat,v.direction==='purchase'?v.deductible_vat??'Pendiente':v.vat,v.other_taxes,v.total,v.review_status,state.documents.find(d=>d.id===v.document_id)?.name??(v.document_id?'Respaldo archivado':'Carga manual'),state.accounts.find(a=>a.id===v.account_id)?.name??'Pendiente',Object.entries(v.vat_breakdown??{}).map(([rate,value])=>`${rate}%: ${value}`).join(' / ')])]);
 add('Banco',[['Fecha','Cuenta','Moneda','Concepto','Clasificación','Importe original','Tratamiento','Importe computable','Compra relacionada','Respaldo','Archivo'],...detail.banks.map(r=>[r.date,r.account,r.currency,r.description,comafiCategories[r.category],r.amount,r.decision?.treatment??'pending',r.decision?.treatment==='include'?r.decision.amount:'0.00',r.decision?.voucherId??'',r.decision?.evidence??'',r.original])]);
 const labels:Record<string,string>={debit:'Débito fiscal / impuesto según base',credit:'Crédito fiscal computable',nonComputable:'IVA no computable',technicalCarry:'Saldo técnico a favor a trasladar',determined:'Impuesto determinado',bankRetentions:'Retenciones bancarias',bankPerceptions:'Percepciones bancarias',available:'Saldos y pagos a cuenta disponibles',payable:'Importe a pagar',freeCarry:'Saldo de libre disponibilidad / a favor',priorTechnical:'Saldo técnico anterior',priorFree:'Saldo anterior de libre disponibilidad / a favor',retentions:'Otras retenciones',perceptions:'Otras percepciones',adjustDebit:'Ajustes que aumentan el impuesto',adjustCredit:'Ajustes que reducen el impuesto',base:'Base imponible',rate:'Alícuota %',manual:'Impuesto determinado ingresado'};
 add('Liquidación',[['Impuesto','Concepto','Importe ARS o alícuota %'],...result.enabled.flatMap(t=>[...Object.entries(result.results[t]).map(([k,v])=>[t,labels[k]??k,decimalFromCents(v)]),...Object.entries(input.taxes[t]).filter(([k])=>!['mode','basisReviewed','references'].includes(k)).map(([k,v])=>[t,`Dato revisado: ${labels[k]??k}`,String(v)]),[t,'Respaldo',input.taxes[t].references]])]);
 add('IVA por alícuota',[['Alícuota','IVA compras revisadas informado','IVA ventas revisadas informado'],...detail.rates.map(([rate,r])=>[rate,decimalFromCents(r.purchase),decimalFromCents(r.sale)])]);
 return XLSX.write(wb,{bookType:'xlsx',type:'array'}) as ArrayBuffer;
}
