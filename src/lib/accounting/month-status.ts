import {availableFeatures} from '@/lib/workspace/availability';
import {cents} from '@/lib/workspace/format';
import type {Company,WorkspaceState} from '@/lib/workspace/model';
import type {Section} from '@/lib/workspace/routes';
import {bookScope,partyAccounting,statementMatches,voucherProposalChanged} from './engine';
import {operatingBooks} from './operating-books';
export type MonthAction={label:string;detail:string;section:Section;type?:string};
export function monthStatus(state:WorkspaceState,company:Company,month:string){
 const period=state.periods.find(p=>p.company_id===company.id&&p.organization_id===company.organization_id&&p.month.startsWith(month)),vouchers=state.vouchers.filter(v=>v.company_id===company.id&&v.organization_id===company.organization_id&&v.period_id===period?.id),docs=state.documents.filter(d=>d.company_id===company.id&&d.organization_id===company.organization_id&&d.period_id===period?.id),records=bookScope(state,company,month),books=operatingBooks(state,company,month),pending:MonthAction[]=[];
 const features=availableFeatures(state);
 for(const direction of ['purchase','sale'] as const){const own=vouchers.filter(v=>v.direction===direction),absent=state.tasks.some(t=>t.company_id===company.id&&t.period_id===period?.id&&t.title===(direction==='sale'?'Recepción de comprobantes emitidos':'Recepción de comprobantes recibidos')&&t.status==='not_applicable');if(!own.length&&!absent)pending.push({label:`Completar ${direction==='sale'?'ventas':'compras'}`,detail:'Cargá documentación o confirmá expresamente que no hubo actividad.',section:'preparacion',type:direction==='sale'?'ventas':'compras'});}
 const review=vouchers.filter(v=>v.review_status!=='approved'||!v.account_id||v.direction==='purchase'&&v.deductible_vat===null).length;
 if(review)pending.push({label:`Revisar ${review} comprobantes`,detail:'Definí imputación, IVA computable y aprobación antes de contabilizar.',section:'comprobantes'});
 const changed=vouchers.filter(v=>records.some(r=>r.payload.kind==='journal'&&r.payload.source_key===`voucher:${v.id}`&&voucherProposalChanged(v,r))).length;if(features.book&&changed)pending.push({label:`Revisar ${changed} asientos cuyo origen cambió`,detail:'La clasificación fue modificada después de contabilizar. Regularizá el asiento con historial antes de exportar.',section:'contabilidad',type:'journal'});
 const unposted=vouchers.filter(v=>!records.some(r=>r.payload.kind==='journal'&&r.payload.source_key===`voucher:${v.id}`)).length;
 if(features.proposals&&unposted)pending.push({label:`Preparar ${unposted} asientos de comprobantes`,detail:'La importación del archivo no equivale al registro del asiento.',section:'comprobantes'});
 if(!docs.some(d=>d.category==='Extractos bancarios'))pending.push({label:'Cargar y revisar extracto Comafi',detail:'Un extracto sin movimientos también debe cargarse; no se presume cero por ausencia.',section:'preparacion',type:'banco'});
 const bankBalances=records.filter(r=>r.period_id===period?.id&&r.payload.kind==='bank_balance');
 if(docs.some(d=>d.category==='Extractos bancarios')&&!bankBalances.length)pending.push({label:'Registrar saldos y conciliar el banco',detail:'El PDF guardado, incluso sin movimientos, no acredita el saldo del Mayor. Confirmá la apertura y el saldo final de cada cuenta.',section:'contabilidad',type:'reconciliation'});
 for(const balance of bankBalances){const v=balance.payload;if(v.kind!=='bank_balance')continue;const net=records.filter(r=>r.period_id===period?.id&&r.payload.kind==='statement'&&r.payload.cash_account_id===v.cash_account_id).reduce((sum,r)=>sum+(r.payload.kind==='statement'?cents(r.payload.amount):0n),0n),ledger=books.rows.find(r=>r.account.id===v.cash_account_id)?.net??0n;if(cents(v.opening_balance)+net!==cents(v.closing_balance)||ledger!==cents(v.closing_balance))pending.push({label:'Resolver diferencia de saldo bancario',detail:'El saldo del extracto no coincide con sus movimientos o con el saldo del Mayor operativo.',section:'contabilidad',type:'reconciliation'});}
 const unmatched=records.filter(r=>r.payload.kind==='statement'&&!statementMatches(r.payload).length).length;
 if(unmatched)pending.push({label:`Conciliar ${unmatched} movimientos bancarios`,detail:'Vinculá los pagos o cobros, sin volver a computar la factura.',section:'contabilidad',type:'reconciliation'});
 if(!docs.some(d=>d.name===`sofia-${month}-papel-impositivo.csv`))pending.push({label:'Preparar y revisar impuestos',detail:'IVA, IIBB local y TEM según configuración. Alícuotas y municipio pendientes requieren definición.',section:'fiscal'});
 const paper=docs.filter(d=>d.name===`sofia-${month}-papel-impositivo.csv`).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0];if(paper&&(period?.updated_at&&period.updated_at>paper.created_at||state.activity.some(a=>a.company_id===company.id&&a.period_id===period?.id&&a.entity==='vouchers'&&a.created_at>paper.created_at)))pending.push({label:'Revisar vigencia del papel guardado',detail:'El período se modificó o hubo revisiones posteriores. Revalidá sus fuentes antes de usar saldos o exportar.',section:'fiscal'});
 if(features.book){const parties=partyAccounting(state,company,month);if(parties.issues.length)pending.push({label:'Revisar cuentas corrientes contra Mayor',detail:parties.issues.join(' '),section:'cartera'});}
 return {period,pending,loaded:vouchers.length,review,unposted,books};
}
