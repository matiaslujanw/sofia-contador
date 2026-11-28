import {createDemoWorkspace} from '@/lib/workspace/demo';
import type {Account} from '@/lib/workspace/model';
export function vigiaAcceptanceFixture(){
 const month='2026-10',state=createDemoWorkspace(month),company=state.companies[0],period=state.periods.find(p=>p.company_id===company.id&&p.month.startsWith(month))!;
 company.legal_name='Seguridad sintética SAS';company.trade_name='Seguridad sintética';state.documents=[];state.bookRecords=[];
 const ids={expense:state.accounts.find(a=>a.kind==='expense')!.id,bank:state.accounts.find(a=>a.name==='Banco de prueba')!.id,suppliers:state.accounts.find(a=>a.kind==='liability')!.id,vat:'10000000-0000-4000-8000-000000000910',rounding:'10000000-0000-4000-8000-000000000911',partner:'10000000-0000-4000-8000-000000000912'};
 for(const [id,code,name,kind]of [[ids.vat,'1.2.01','IVA crédito fiscal sintético','asset'],[ids.rounding,'5.9.01','Redondeos sintéticos revisados','expense'],[ids.partner,'2.2.01','Préstamos de socios sintéticos','liability']])state.accounts.push({...state.accounts[0],id,code,name,kind:kind as Account['kind']});
 state.vouchers=state.vouchers.map((v,i)=>({...v,receipt_type:'001',receipt_number:9001+i,date:`2026-10-0${5+i}`,counterparty_cuit:'30711111111',counterparty_name:`Proveedor sintético ${i+1}`,account_id:null,document_id:null,review_status:'pending' as const,deductible_vat:null,taxable:'100.00',vat:i===2?'10.50':'21.00',total:i===1?'120.99':i===2?'110.50':'121.00',vat_breakdown:Object.fromEntries([[i===2?'10.5':'21',i===2?'10.50':'21.00']])}));
 state.tasks=state.tasks.map(t=>t.period_id===period.id?{...t,status:t.title==='Recepción de comprobantes emitidos'?'not_applicable' as const:'pending' as const}:t);
 return {state,company,period,month,ids};
}
