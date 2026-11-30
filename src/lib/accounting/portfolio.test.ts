import {expect,test} from 'vitest';
import {createDemoWorkspace} from '@/lib/workspace/demo';
import {companyPortfolio} from './portfolio';
import {partyLedger,pair} from './engine';

test('un CUIT tiene roles separados y saldos del motor, sin perder históricos por inactivar el directorio',()=>{
 const month='2026-07',state=createDemoWorkspace(month),company=state.companies[0],period=state.periods.find(p=>p.company_id===company.id&&p.month.startsWith(month))!,sample=state.vouchers[0],cuit='30719990041';
 state.vouchers=[{...sample,id:crypto.randomUUID(),organization_id:company.organization_id,company_id:company.id,period_id:period.id,date:month+'-05',currency:company.currency,counterparty_cuit:cuit,total:'100.00',direction:'purchase'},{...sample,id:crypto.randomUUID(),company_id:state.companies[1].id,counterparty_cuit:cuit,total:'999.00'}];
 const base={description:'Sintético',reference:'AP',currency:company.currency,document_id:null};
 state.bookRecords=[{id:crypto.randomUUID(),company_id:company.id,organization_id:company.organization_id,period_id:period.id,payload:{...base,kind:'opening',date:month+'-01',role:'supplier',cuit,name:'Nombre histórico',amount:'50.00',control_account_id:'10000000-0000-4000-8000-000000000302',offset_account_id:'10000000-0000-4000-8000-000000000301'}},{id:crypto.randomUUID(),company_id:company.id,organization_id:company.organization_id,period_id:period.id,payload:{...base,kind:'cash',date:month+'-06',reference:'PAGO',flow:'out',role:'supplier',cuit,name:'Nombre histórico',amount:'30.00',cash_account_id:'10000000-0000-4000-8000-000000000303',counterpart_account_id:'10000000-0000-4000-8000-000000000302',category:'commercial',payment_method:'Transferencia',voucher_id:null,settles_id:null}}];
 state.bookRecords.push({id:crypto.randomUUID(),company_id:company.id,organization_id:company.organization_id,period_id:period.id,payload:{...base,reference:'FACTURA',date:month+'-05',kind:'journal',source_key:'voucher:'+state.vouchers[0].id,lines:pair(state.accounts[0].id,'10000000-0000-4000-8000-000000000302',10000n)}});
 const rows=companyPortfolio(state,company,month,[{cuit,name:'Nombre permanente',customer:true,supplier:true,active:false}]);expect(rows).toHaveLength(2);const supplier=rows.find(p=>p.role==='supplier')!;expect(supplier).toMatchObject({cuit,name:'Nombre permanente',opening:5000n,charges:10000n,settled:3000n,balance:12000n,registered:true,active:false});expect(rows.find(p=>p.role==='customer')!.balance).toBe(0n);expect(partyLedger(state,company,month,'supplier',cuit).at(-1)?.balance).toBe(supplier.balance);
 expect(companyPortfolio(state,company,'2026-06',[])).toHaveLength(0);
});
