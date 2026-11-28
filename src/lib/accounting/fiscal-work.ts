import {activeTaxParameters} from './tax-parameters';
import {z} from 'zod';
import {cents,decimalFromCents} from '@/lib/workspace/format';
import {vatWorksheet,worksheetCsv} from '@/lib/workspace/monthly-control';
import type {Company,Document,WorkspaceState} from '@/lib/workspace/model';
import {comafiCategories,readComafiPdf,type ComafiCategory,type ComafiResult} from '@/lib/imports/comafi';
import {restoreComafiWorksheet} from '@/lib/imports/comafi-restore';
import {hashWork,readWork,workFile} from './work-archive';
import {setupSchema,type CompanySetup} from './company-setup';
export const fiscalName=(month:string)=>`sofia-${month}-papel-impositivo.csv`;
export const taxNames=['IVA','IIBB','TEM'] as const;
export type TaxName=typeof taxNames[number];
const amount=z.string().regex(/^\d{1,14}(?:\.\d{1,2})?$/,'Ingresá importes positivos con hasta dos decimales.');
const signed=z.string().regex(/^-?\d{1,14}(?:\.\d{1,2})?$/);
export const taxInputSchema=z.object({priorTechnical:amount,priorFree:amount,retentions:amount,perceptions:amount,adjustDebit:amount,adjustCredit:amount,base:amount,rate:z.string().regex(/^\d{1,3}(?:\.\d{1,4})?$/).refine(v=>Number(v)<=100,'Alícuota entre 0 y 100.'),mode:z.enum(['base_rate','manual']),manual:amount,basisReviewed:z.boolean(),references:z.string().trim().max(1500)});
export type TaxInput=z.infer<typeof taxInputSchema>;
export const emptyTax=():TaxInput=>({priorTechnical:'0.00',priorFree:'0.00',retentions:'0.00',perceptions:'0.00',adjustDebit:'0.00',adjustCredit:'0.00',base:'0.00',rate:'0',mode:'base_rate',manual:'0.00',basisReviewed:false,references:''});
const bankDecisionSchema=z.object({treatment:z.enum(['pending','include','in_voucher','exclude']),amount:signed,voucherId:z.string(),evidence:z.string().trim().max(500)});
export type BankDecision=z.infer<typeof bankDecisionSchema>;
export type FiscalBankRow={id:string;documentId:string;account:string;currency:string;date:string;description:string;category:ComafiCategory;amount:string;original:string;sha256:string};
export type FiscalBanks={rows:FiscalBankRow[];sources:{id:string;sha:string;reviewed:boolean}[];issues:string[]};
export type FiscalInput={taxes:Record<TaxName,TaxInput>;bank:Record<string,BankDecision>;bankComplete:boolean;documentsComplete:boolean;approved:boolean};
export function emptyFiscal():FiscalInput{return {taxes:{IVA:emptyTax(),IIBB:emptyTax(),TEM:emptyTax()},bank:{},bankComplete:false,documentsComplete:false,approved:false};}
export async function loadFiscalBanks(docs:Document[],company:Company,month:string,read:(d:Document)=>Promise<File>):Promise<FiscalBanks>{
 const own=docs.filter(d=>d.company_id===company.id&&d.organization_id===company.organization_id).sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id));
 const rows:FiscalBankRow[]=[],sources:FiscalBanks['sources']=[],issues:string[]=[],seen=new Set<string>(),accounts=new Set<string>();
 for(const doc of own.filter(d=>d.category==='Extractos bancarios')){
  try{const file=await read(doc);if(!file.name.toLowerCase().endsWith('.pdf'))throw new Error('Extracto sin lector compatible.');let result:ComafiResult=await readComafiPdf(await file.arrayBuffer());if(result.month!==month)throw new Error('El extracto corresponde a otro mes.');const sha=result.source_sha256!;if(seen.has(sha))continue;seen.add(sha);let reviewed=false;
   for(const paper of own.filter(d=>d.category==='Papeles de trabajo'&&d.name===`comafi-${month}-papel-bancario.csv`)){try{const saved=await restoreComafiWorksheet(result,company.cuit,file.name,await read(paper));result=saved.result;reviewed=saved.reviewed;break;}catch{/* A paper from another PDF must never replace this one's amounts. */}}
   sources.push({id:doc.id,sha,reviewed});
   if(!reviewed)issues.push(`Revisá y guardá la clasificación de ${doc.name} en Resumen bancario.`);
   for(const account of result.accounts){const key=`${account.number}:${account.currency}`;if(accounts.has(key))issues.push(`Hay versiones distintas del extracto de la cuenta …${account.number.slice(-4)}. Revisá el alcance antes de aprobar.`);accounts.add(key);
    for(const movement of account.movements){if(['transfer','other'].includes(movement.category))continue;rows.push({id:`${sha}:${account.number}:${movement.id}`,documentId:doc.id,account:account.number,currency:account.currency,date:movement.date,description:movement.description,category:movement.category,amount:decimalFromCents(-cents(movement.amount)),original:file.name,sha256:sha});}
   }
  }catch{issues.push(`No se pudo verificar ${doc.name}. Abrí el original en Resumen bancario.`);}
 }
 return {rows,sources,issues};
}
export function fiscalScope(state:WorkspaceState,company:Company,month:string){const period=state.periods.find(p=>p.company_id===company.id&&p.organization_id===company.organization_id&&p.month.startsWith(month));return {period,vouchers:state.vouchers.filter(v=>v.company_id===company.id&&v.organization_id===company.organization_id&&v.period_id===period?.id),tasks:state.tasks.filter(t=>t.company_id===company.id&&t.organization_id===company.organization_id&&t.period_id===period?.id)};}
export async function fiscalSourceHash(state:WorkspaceState,company:Company,month:string,setup:CompanySetup,banks:FiscalBanks){const {vouchers,tasks,period}=fiscalScope(state,company,month);return hashWork({rules:'fiscal-local-v1',company:company.id,cuit:company.cuit,month,period:period?.id,periodRevision:period?.updated_at??'',setup:{iva:setup.iva,iibb:setup.iibb,tem:setup.tem,municipality:setup.municipality,parameters:(setup.taxParameters??[]).filter(p=>p.from<=month&&(!p.to||p.to>=month))},vouchers:[...vouchers].sort((a,b)=>a.id.localeCompare(b.id)),tasks:tasks.filter(t=>['Recepción de comprobantes emitidos','Recepción de comprobantes recibidos'].includes(t.title)).map(t=>[t.id,t.status]).sort(),banks});}
const max=(v:bigint)=>v>0n?v:0n;
export type TaxResult={debit:bigint;credit:bigint;nonComputable:bigint;technicalCarry:bigint;determined:bigint;bankRetentions:bigint;bankPerceptions:bigint;available:bigint;payable:bigint;freeCarry:bigint};
export function computeFiscal(state:WorkspaceState,company:Company,month:string,setup:CompanySetup,input:FiscalInput,banks:FiscalBanks){
 setupSchema.parse(setup);const inputs=Object.fromEntries(taxNames.map(t=>[t,taxInputSchema.parse(input.taxes[t])])) as Record<TaxName,TaxInput>;
 const scope=fiscalScope(state,company,month),sheet=vatWorksheet(scope.vouchers),issues=[...banks.issues];
 const enabled=taxNames.filter(t=>setup[t.toLowerCase() as 'iva'|'iibb'|'tem']);
 if(!scope.period)issues.push('Iniciá el período.');if(!enabled.length)issues.push('Configurá los impuestos aplicables a esta empresa.');if(setup.tem&&!setup.municipality)issues.push('Indicá el municipio de TEM en Configuración de empresa.');
 for(const direction of ['purchase','sale'] as const){const absent=scope.tasks.some(t=>t.title===(direction==='sale'?'Recepción de comprobantes emitidos':'Recepción de comprobantes recibidos')&&t.status==='not_applicable'),rows=scope.vouchers.filter(v=>v.direction===direction);if(!rows.length&&!absent)issues.push(`Falta cargar ${direction==='sale'?'ventas':'compras'} o declarar el mes sin actividad.`);if(rows.length&&absent)issues.push('Hay comprobantes y una declaración contradictoria sin actividad.');}
 if(scope.vouchers.some(v=>v.review_status!=='approved'))issues.push('Hay comprobantes pendientes de aprobación.');
 if(setup.iva&&sheet.missingCredit)issues.push('Definí el IVA computable de todas las compras, incluso si es cero.');
 if(sheet.foreignCurrency)issues.push('Hay comprobantes en otra moneda: falta su conversión fiscal revisada.');
 if(!input.documentsComplete)issues.push('Confirmá que la documentación fiscal del mes está completa.');
 if(!input.bankComplete)issues.push('Confirmá que cargaste todos los resúmenes bancarios o que no hubo cuentas bancarias en el período.');
 const included:{row:FiscalBankRow;amount:bigint}[]=[];let pendingBank=0;
 for(const row of banks.rows){const decision=input.bank[row.id];if(!decision||decision.treatment==='pending'){pendingBank++;continue;}const d=bankDecisionSchema.parse(decision);
  if(row.currency!=='ARS'&&d.treatment!=='exclude'){issues.push('Los cargos bancarios en otra moneda requieren conversión fiscal; no se computan en ARS.');continue;}
  if(d.treatment==='in_voucher'){if(!scope.vouchers.some(v=>v.id===d.voucherId&&v.direction==='purchase'&&v.currency==='ARS'&&v.review_status==='approved'))issues.push('Vinculá el cargo ya incluido a una compra aprobada de este mes.');continue;}
  if(d.treatment==='include'){const value=cents(d.amount),original=cents(row.amount);if(!d.evidence)issues.push('Cada cargo computado requiere un respaldo o explicación fiscal.');if((value>0n)!==(original>0n)||max(value)+max(-value)>max(original)+max(-original)){issues.push('El importe computable bancario debe conservar el signo y no superar el cargo original.');continue;}included.push({row,amount:value});}
 }
 if(pendingBank)issues.push(`Hay ${pendingBank} cargos bancarios pendientes de tratamiento fiscal.`);
 const bankSum=(categories:ComafiCategory[])=>included.filter(x=>categories.includes(x.row.category)).reduce((s,x)=>s+x.amount,0n);
 const results={} as Record<TaxName,TaxResult>;
 for(const tax of taxNames){const i=inputs[tax];if(tax!=='IVA'&&enabled.includes(tax)){const parameters=activeTaxParameters(setup.taxParameters??[],month,tax);if(!parameters.length)issues.push(`${tax}: faltan parámetros por actividad, jurisdicción y vigencia en Configuración de empresa.`);if(parameters.length===1&&i.mode==='base_rate'&&Number(i.rate)!==Number(parameters[0].rate))issues.push(`${tax}: la alícuota no coincide con el parámetro vigente; revisá el tratamiento.`);if(parameters.length>1&&i.mode!=='manual')issues.push(`${tax}: varias actividades vigentes requieren liquidación discriminada y revisión del importe determinado.`);if(tax==='IIBB'&&parameters.some(p=>p.jurisdiction.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()!=='tucuman'))issues.push('IIBB: esta entrega requiere jurisdicción local Tucumán.');if(tax==='TEM'&&parameters.some(p=>p.jurisdiction!==setup.municipality))issues.push('TEM: revisá municipio y jurisdicción de los parámetros.');}if(enabled.includes(tax)&&tax!=='IVA'&&!i.basisReviewed)issues.push(`${tax}: revisá la base, alícuota o impuesto determinado de la liquidación local.`);if(enabled.includes(tax)&&(cents(i.priorTechnical)||cents(i.priorFree)||cents(i.retentions)||cents(i.perceptions)||cents(i.adjustDebit)||cents(i.adjustCredit)||i.mode==='manual')&&!i.references)issues.push(`${tax}: agregá respaldo de saldos anteriores, pagos a cuenta o ajustes manuales.`);
  const [whole,fraction='']=i.rate.split('.'),rate=BigInt(whole)*10000n+BigInt(fraction.padEnd(4,'0'));
  const debit=tax==='IVA'?sheet.debit:i.mode==='manual'?cents(i.manual):(cents(i.base)*rate+500000n)/1000000n;
  const credit=tax==='IVA'?sheet.credit+bankSum(['vat','vat_general','vat_reduced']):0n;
  const technical=debit-credit+cents(i.adjustDebit)-cents(i.adjustCredit)-(tax==='IVA'?cents(i.priorTechnical):0n);
  const determined=max(technical),technicalCarry=tax==='IVA'?max(-technical):0n;
  const bankRetentions=tax==='IVA'?bankSum(['vat_withholding']):tax==='IIBB'?bankSum(['iibb_withholding']):0n;
  const bankPerceptions=tax==='IVA'?bankSum(['vat_perception']):tax==='IIBB'?bankSum(['iibb_perception']):0n;
  const available=cents(i.priorFree)+cents(i.retentions)+cents(i.perceptions)+bankRetentions+bankPerceptions+(tax!=='IVA'?max(-technical):0n);
  results[tax]={debit,credit,nonComputable:tax==='IVA'?scope.vouchers.filter(v=>v.direction==='purchase'&&v.currency==='ARS'&&v.review_status==='approved'&&v.deductible_vat!==null).reduce((sum,v)=>sum+cents(v.vat)-cents(v.deductible_vat!),0n):0n,determined,technicalCarry,bankRetentions,bankPerceptions,available,payable:max(determined-available),freeCarry:max(available-determined)};
 }
 const bankTotals=Object.fromEntries(Object.keys(comafiCategories).map(category=>[category,bankSum([category as ComafiCategory])]));
 return {enabled,results,bankTotals,issues:[...new Set(issues)],sheet,ready:issues.length===0};
}
export function fiscalFile(company:Company,month:string,input:FiscalInput,sourceHash:string,result:ReturnType<typeof computeFiscal>){
 return workFile(company,month,'fiscal-work-v1',fiscalName(month),{meta:{sourceHash,approved:input.approved&&result.ready,ready:result.ready,bankComplete:input.bankComplete,documentsComplete:input.documentsComplete},...Object.fromEntries(taxNames.map(t=>[`tax:${t}`,taxInputSchema.parse(input.taxes[t])])),...Object.fromEntries(Object.entries(input.bank).map(([id,d])=>[`bank:${id}`,bankDecisionSchema.parse(d)])),summary:Object.fromEntries(result.enabled.map(t=>[t,Object.fromEntries(Object.entries(result.results[t]).map(([k,v])=>[k,decimalFromCents(v)]))]))});
}
export async function readFiscal(file:File,company:Company,month:string){const data=await readWork(file,company,month,'fiscal-work-v1');const meta=z.object({sourceHash:z.string().regex(/^[a-f0-9]{64}$/),approved:z.boolean(),ready:z.boolean(),bankComplete:z.boolean(),documentsComplete:z.boolean()}).parse(data.meta);const input=emptyFiscal();input.approved=meta.approved;input.bankComplete=meta.bankComplete;input.documentsComplete=meta.documentsComplete;for(const t of taxNames)input.taxes[t]=taxInputSchema.parse(data[`tax:${t}`]);for(const [key,value] of Object.entries(data)){if(key.startsWith('bank:'))input.bank[key.slice(5)]=bankDecisionSchema.parse(value);else if(!['meta','summary',...taxNames.map(t=>`tax:${t}`)].includes(key))throw new Error('Registro impositivo desconocido.');}const reportAmount=z.string().regex(/^-?\d{1,22}(?:\.\d{1,2})?$/);const resultSchema=z.object(Object.fromEntries(['debit','credit','technicalCarry','determined','bankRetentions','bankPerceptions','available','payable','freeCarry'].map(k=>[k,reportAmount])));const summary=z.partialRecord(z.enum(taxNames),resultSchema.extend({nonComputable:reportAmount.optional()})).parse(data.summary) as Partial<Record<TaxName,Record<string,string>>>;return {input,meta,summary};}
export function fiscalSummaryCsv(company:Company,month:string,input:FiscalInput,result:ReturnType<typeof computeFiscal>){return worksheetCsv([['empresa','cuit','periodo','impuesto','concepto','importe_ars','estado'],...result.enabled.flatMap(t=>Object.entries(result.results[t]).map(([k,v])=>[company.legal_name,company.cuit,month,t,({debit:'Débito / impuesto base',credit:'Crédito computable',nonComputable:'IVA no computable de compras revisadas',technicalCarry:'Saldo técnico a favor',determined:'Impuesto determinado',bankRetentions:'Retenciones bancarias',bankPerceptions:'Percepciones bancarias',available:'Créditos disponibles',payable:'A pagar',freeCarry:'Saldo a favor trasladable'} as Record<string,string>)[k],decimalFromCents(v),input.approved&&result.ready?'Revisado por la profesional':'Borrador pendiente de revisión'])),...Object.entries(result.bankTotals).filter(([,v])=>v!==0n).map(([k,v])=>[company.legal_name,company.cuit,month,'Banco',comafiCategories[k as ComafiCategory],decimalFromCents(v),'Cargos discriminados; no sumar nuevamente al impuesto'])]);}
export {comafiCategories};
