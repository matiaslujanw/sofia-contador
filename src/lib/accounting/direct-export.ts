import {z} from 'zod';
import type {Company,WorkspaceState} from '@/lib/workspace/model';
import {cents,decimalFromCents} from '@/lib/workspace/format';
import {makeCandidates,emptyAuditMapping,digest} from './xubio-audit';
import {accountProperties} from './core/engine';
import {journalLines} from './engine';
import {readWork,workFile} from './work-archive';
import type {BookRecord} from './model';
export const directPrefix=(month:string)=>`sofia-xubio-${month}-`;
export const directBatchSchema=z.object({id:z.string().regex(/^[a-f0-9]{64}$/),circuit:z.string().trim().min(1).max(100),periodId:z.uuid(),periodRevision:z.string(),xlsName:z.string(),xlsHash:z.string().regex(/^[a-f0-9]{64}$/),count:z.number().int().positive(),debit:z.string().regex(/^\d+\.\d{2}$/),createdAt:z.iso.datetime()});
export type DirectBatch=z.infer<typeof directBatchSchema>&{records:{id:string;hash:string;origin:string|null}[]};
export function directScope(state:WorkspaceState,company:Company,month:string,exported:Set<string>){
 const period=state.periods.find(p=>p.company_id===company.id&&p.organization_id===company.organization_id&&p.month.startsWith(month));
 if(!period)return {period,records:[] as BookRecord[],issues:['Iniciá el período de la empresa.']};
 if(!state.accountingReady)return {period,records:[] as BookRecord[],issues:['Todavía no hay un libro habilitado para confirmar y exportar asientos. Los borradores no se exportan como registros contables.']};
 const candidates=makeCandidates(state,company,period.id,emptyAuditMapping,[]).filter(c=>c.source==='book');
 const records:BookRecord[]=[],issues:string[]=[];
 if(state.core?.entries.some(e=>e.company_id===company.id&&e.organization_id===company.organization_id&&e.period_id===period.id&&e.status==='confirmed'))issues.push('Hay asientos en el Diario relacional separado. Revisá su incorporación: este lote no combina ambos libros automáticamente.');
 for(const c of candidates){const r=c.record!;const origin=r.payload.kind==='journal'&&r.payload.source_key.startsWith('voucher:')?r.payload.source_key:null;
  if(exported.has('book:'+r.id)||(origin&&exported.has(origin)))continue;
  if(c.blocked.length){issues.push(`${r.payload.reference}: ${c.blocked.join(' ')}`);continue;}
  const lines=journalLines(r.payload);if(lines.some(l=>{const a=state.accounts.find(a=>a.id===l.account_id&&a.company_id===company.id&&a.organization_id===company.organization_id);return !a||!accountProperties(state,a).postable;})){issues.push(`${r.payload.reference}: hay cuentas agrupadoras o no imputables.`);continue;}if(r.payload.date.slice(0,7)!==month||r.payload.currency!=='ARS'||lines.length<2||lines.reduce((s,l)=>s+cents(l.debit)-cents(l.credit),0n)!==0n){issues.push(`${r.payload.reference}: revisá fecha, moneda y balance del asiento.`);continue;}
  records.push(r);
 }
 return {period,records:records.sort((a,b)=>a.payload.date.localeCompare(b.payload.date)||a.id.localeCompare(b.id)),issues};
}
export async function directBatch(state:WorkspaceState,company:Company,month:string,records:BookRecord[],circuit:string,bytes:ArrayBuffer):Promise<DirectBatch>{
 const period=state.periods.find(p=>p.company_id===company.id&&p.organization_id===company.organization_id&&p.month.startsWith(month));if(!period||!records.length)throw new Error('No hay asientos confirmados para el lote.');
 const canonical=directScope(state,company,month,new Set());if(canonical.issues.length||records.some(r=>!canonical.records.some(c=>c.id===r.id&&JSON.stringify(c.payload)===JSON.stringify(r.payload))))throw new Error('El lote contiene registros no vigentes o ajenos.');
 const circuitName=circuit.trim();if(!circuitName||circuitName.length>100)throw new Error('Indicá el circuito contable exacto.');
 const rows=await Promise.all(records.map(async r=>({id:r.id,hash:await digest(JSON.stringify(r.payload)),origin:r.payload.kind==='journal'&&r.payload.source_key.startsWith('voucher:')?r.payload.source_key:null})));
 if(new Set(rows.map(r=>r.id)).size!==rows.length)throw new Error('El lote contiene registros repetidos.');
 const id=await digest(JSON.stringify({company:company.id,month,period:period.id,revision:period.updated_at??'',circuit:circuitName,rows}));
 return {...directBatchSchema.parse({id,circuit:circuitName,periodId:period.id,periodRevision:period.updated_at??'',xlsName:`${directPrefix(month)}${id.slice(0,16)}.xls`,xlsHash:await digest(bytes),count:rows.length,debit:decimalFromCents(records.reduce((s,r)=>s+journalLines(r.payload).reduce((n,l)=>n+cents(l.debit),0n),0n)),createdAt:new Date().toISOString()}),records:rows};
}
export function directManifest(company:Company,month:string,batch:DirectBatch){const {records,...meta}=batch;return workFile(company,month,'direct-xubio-v1',batch.xlsName.replace('.xls','.csv'),{meta,...Object.fromEntries(records.map(r=>['record:'+r.id,r]))});}
export async function readDirectManifest(file:File,company:Company,month:string):Promise<DirectBatch>{const data=await readWork(file,company,month,'direct-xubio-v1'),meta=directBatchSchema.parse(data.meta),records=Object.entries(data).filter(([k])=>k!=='meta').map(([key,value])=>{const r=z.object({id:z.uuid(),hash:z.string().regex(/^[a-f0-9]{64}$/),origin:z.string().nullable()}).parse(value);if(key!==`record:${r.id}`)throw new Error('El lote tiene un origen incompatible.');return r;});if(records.length!==meta.count)throw new Error('El lote está incompleto.');if(meta.xlsName!==`${directPrefix(month)}${meta.id.slice(0,16)}.xls`||await digest(JSON.stringify({company:company.id,month,period:meta.periodId,revision:meta.periodRevision,circuit:meta.circuit,rows:records}))!==meta.id)throw new Error('La identidad del lote fue alterada.');return {...meta,records};}
