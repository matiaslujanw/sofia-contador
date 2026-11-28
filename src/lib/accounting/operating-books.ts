import type {Company,WorkspaceState} from '@/lib/workspace/model';
import type {Entry,EntryLine} from './core/model';
import {accountingBooks,booksCsv} from './core/engine';
import {emptyCore} from './core/model';
import {journalLines,bookScope} from './engine';
/** Read-only projection into the shared reporting engine. Never writes or sums both books. */
export function operatingBooks(state:WorkspaceState,company:Company,month:string){
 const records=bookScope(state,company,month).filter(r=>journalLines(r.payload).length).sort((a,b)=>a.payload.date.localeCompare(b.payload.date)||a.id.localeCompare(b.id));
 const entries:Entry[]=records.map((r,i)=>({id:r.id,organization_id:r.organization_id,company_id:r.company_id,period_id:r.period_id,exercise_id:company.id,number:i+1,date:r.payload.date,description:r.payload.description,currency:r.payload.currency,status:'confirmed',source_key:r.payload.kind==='journal'?r.payload.source_key:`${r.payload.kind}:${r.id}`,request_hash:'',content_hash:'',voucher_id:r.payload.kind==='journal'&&r.payload.source_key.startsWith('voucher:')?r.payload.source_key.slice(8):null,document_id:r.payload.document_id,reversal_of:null,created_by:'',created_at:''}));
 const lines:EntryLine[]=records.flatMap(r=>journalLines(r.payload).map((line,i)=>({...line,id:`${r.id}:${i}`,entry_id:r.id,position:i+1,company_id:r.company_id,organization_id:r.organization_id,party_id:null})));
 const last=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).toISOString().slice(0,10),from=month+'-01';
 const projection={...state,core:{...emptyCore,profiles:state.core?.profiles??[],entries,lines}};
 const result=accountingBooks(projection,company,from,last,company.id);
 return {...result,csv:booksCsv(result,company,from,last)};
}
