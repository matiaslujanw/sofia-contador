import {voucherTotalDifference} from "@/lib/workspace/voucher-totals";
import { cents, decimalFromCents } from "@/lib/workspace/format";
import type { Account, Company, Voucher, WorkspaceState } from "@/lib/workspace/model";
import { worksheetCsv } from "@/lib/workspace/monthly-control";
import { bookSchema, type BookRecord, type BookValues, type JournalLine } from "./model";

export function bookScope(state: WorkspaceState, company: Company, month: string) {
  const periods = new Map(state.periods.filter(p => p.company_id === company.id && p.organization_id === company.organization_id && p.month.slice(0,7) <= month).map(p => [p.id,p]));
  return (state.bookRecords ?? []).filter(r => r.company_id === company.id && r.organization_id === company.organization_id && periods.has(r.period_id));
}
export function pair(debit: string, credit: string, amount: bigint): JournalLine[] {
  if (amount < 0n) return pair(credit, debit, -amount);
  if (!amount) return [];
  return [{account_id:debit,debit:decimalFromCents(amount),credit:"0.00"},{account_id:credit,debit:"0.00",credit:decimalFromCents(amount)}];
}
export function journalLines(v: BookValues): JournalLine[] {
  if (v.kind === "journal") return v.lines;
  if (v.kind === "cash") return pair(v.flow === "in" ? v.cash_account_id : v.counterpart_account_id, v.flow === "in" ? v.counterpart_account_id : v.cash_account_id, cents(v.amount));
  if (v.kind === "accrual") return pair(v.debit_account_id,v.credit_account_id,cents(v.amount));
  if (v.kind === "opening") return pair(v.role === "customer" ? v.control_account_id : v.offset_account_id, v.role === "customer" ? v.offset_account_id : v.control_account_id,cents(v.amount));
  return [];
}
export function depreciation(v: Extract<BookValues,{kind:"asset"}>, month: string) {
  const months = (m:string) => Number(m.slice(0,4))*12+Number(m.slice(5,7));
  const elapsed=months(month)-months(v.service_on);
  const stop=v.disposal_on?months(v.disposal_on)-months(v.service_on)-1:v.life_months-1;
  const base=cents(v.cost)-cents(v.residual), life=BigInt(v.life_months);
  const earned=(n:number)=>base*BigInt(Math.max(0,Math.min(v.life_months,n+1,stop+1)))/life;
  if(v.frequency==='annual')return month.slice(5,7)===v.annual_month?earned(elapsed)-earned(elapsed-12):0n;
  return earned(elapsed)-earned(elapsed-1);
}
export function validateBook(state: WorkspaceState, company: Company, periodId: string, input: unknown, ownId?: string) {
  const v=bookSchema.parse(input);
  const period=state.periods.find(p=>p.id===periodId && p.company_id===company.id && p.organization_id===company.organization_id);
  if(!period || period.status!=="open" || company.status!=="active") throw new Error("Seleccioná un período abierto de una empresa activa.");
  if(v.date.slice(0,7)!==period.month.slice(0,7)) throw new Error("La fecha debe pertenecer al período.");
  if(v.currency!==company.currency) throw new Error("Registrá en la moneda de la empresa. Las conversiones requieren revisión previa.");
  if(v.document_id && !state.documents.some(d=>d.id===v.document_id && d.company_id===company.id && d.period_id===periodId)) throw new Error("El respaldo no pertenece al período.");
  const records=(state.bookRecords??[]).filter(r=>r.company_id===company.id && r.organization_id===company.organization_id && r.id!==ownId);
  if(records.some(r=>r.period_id===periodId && r.payload.kind===v.kind && r.payload.reference===v.reference)) throw new Error("Ya existe esa referencia en el mes.");
  if(v.kind==="bank_balance" && records.some(r=>r.period_id===periodId&&r.payload.kind==="bank_balance"&&r.payload.cash_account_id===v.cash_account_id))throw new Error("Ya cargaste los saldos de esta cuenta en el mes.");
  if(v.kind==="opening" && records.some(r=>r.payload.kind==="opening" && r.payload.role===v.role && r.payload.cuit===v.cuit)) throw new Error("Ya existe una apertura para esa contraparte.");
  if(v.kind==="accrual" && records.some(r=>r.period_id===periodId && r.payload.kind==="accrual" && r.payload.tax===v.tax)) throw new Error("Ese concepto ya está devengado en el mes.");
  if(v.kind==="journal" && v.source_key.startsWith("asset:")) {
    const id=v.source_key.split(':')[1],asset=records.find(r=>r.id===id)?.payload;
    if(!asset || asset.kind!=='asset' || v.source_key!==`asset:${id}:${period.month.slice(0,7)}`)throw new Error("Origen de amortización inválido.");
    const expected=pair(asset.expense_account_id,asset.accumulated_account_id,depreciation(asset,period.month.slice(0,7)));
    if(!expected.length || JSON.stringify(v.lines)!==JSON.stringify(expected))throw new Error("La cuota o las cuentas no corresponden al bien de uso.");
  }
  if(v.kind==="journal" && v.source_key.startsWith("voucher:")) {
    const voucher=state.vouchers.find(x=>x.id===v.source_key.slice(8)&&x.company_id===company.id&&x.period_id===periodId&&x.currency===v.currency&&x.review_status==='approved');
    const total=v.lines.reduce((s,l)=>s+cents(l.debit),0n);
    if(!voucher || (!v.voucher_mapping && total!==(cents(voucher.total)<0n?-cents(voucher.total):cents(voucher.total))))throw new Error("El asiento no coincide con el comprobante aprobado.");
  }
  if(v.kind==='journal' && v.source_key.startsWith('voucher:') && v.voucher_mapping) {
    const voucher=state.vouchers.find(x=>x.id===v.source_key.slice(8)&&x.company_id===company.id&&x.period_id===periodId)!;
    const expected=voucherJournal(voucher,v.voucher_mapping);
    if(expected.kind!=='journal'||JSON.stringify(expected.lines)!==JSON.stringify(v.lines)||v.document_id!==voucher.document_id||v.date!==voucher.date)throw new Error('La propuesta cambió: revisá el comprobante y sus cuentas.');
  }
  if(v.kind==="journal" && records.some(r=>r.payload.kind==="journal" && r.payload.source_key===v.source_key)) throw new Error("El origen ya tiene un asiento.");
  const accounts = new Map(state.accounts.filter(a=>a.company_id===company.id && a.organization_id===company.organization_id && a.status==="active").map(a=>[a.id,a]));
  const accountIds=[...journalLines(v).map(l=>l.account_id),...((v.kind==="statement"||v.kind==="bank_balance")?[v.cash_account_id]:[]),...(v.kind==="asset"?[v.expense_account_id,v.accumulated_account_id]:[])];
  if(accountIds.some(id=>!accounts.has(id))) throw new Error("Las cuentas deben estar activas y pertenecer a la empresa.");
  if(accountIds.some(id=>state.accounts.some(child=>child.company_id===company.id&&child.parent_code===accounts.get(id)?.code)))throw new Error("No se imputa a una cuenta agrupadora. Elegí una cuenta de detalle del plan.");
  if(v.kind!=="asset" && journalLines(v).length && new Set(journalLines(v).map(l=>l.account_id)).size<2) throw new Error("Usá al menos dos cuentas distintas.");
  if((v.kind==="cash" || v.kind==="statement" || v.kind==="bank_balance") && accounts.get(v.cash_account_id)?.kind!=="asset") throw new Error("Caja/banco debe ser una cuenta de activo.");
  if(v.kind==="asset" && (!['expense','cost'].includes(accounts.get(v.expense_account_id)?.kind??'') || accounts.get(v.accumulated_account_id)?.kind!=="asset" || v.expense_account_id===v.accumulated_account_id)) throw new Error("Elegí gasto de amortización y amortización acumulada de activo.");
  if(v.kind==="opening" && accounts.get(v.control_account_id)?.kind!==(v.role==='customer'?'asset':'liability')) throw new Error("Clientes requieren cuenta de activo y proveedores de pasivo.");
  if(v.kind==="cash") {
    if(v.category==='partners'&&(!v.document_id||!v.partner_treatment))throw new Error('La transferencia de socio requiere respaldo y confirmar si es capital, préstamo o reintegro.');
    if(v.category==='partners'){const kind=accounts.get(v.counterpart_account_id)?.kind;if(v.role!=='other'||v.voucher_id||v.partner_treatment==='capital'&&kind!=='equity'||v.partner_treatment==='loan'&&kind!=='liability'||v.partner_treatment==='reimbursement'&&!['asset','liability'].includes(kind??''))throw new Error('Revisá la naturaleza: capital contra patrimonio neto, préstamo contra pasivo y reintegro contra cuenta respaldada de activo/pasivo.');}
    if(v.role!=="other" && accounts.get(v.counterpart_account_id)?.kind!==(v.role==='customer'?'asset':'liability')) throw new Error("Usá la cuenta de clientes (activo) o proveedores (pasivo), sin duplicar el ingreso/gasto.");
    if(v.category==='transfer' && (v.role!=='other'||accounts.get(v.counterpart_account_id)?.kind!=='asset'))throw new Error("La transferencia propia requiere dos cuentas de activo y Otro movimiento.");
    if(v.role==="customer" && v.flow!=="in" || v.role==="supplier" && v.flow!=="out") throw new Error("Clientes: cobros. Proveedores: pagos. Para reintegros usá un asiento con respaldo.");
    if(v.voucher_id) {
      const voucher=state.vouchers.find(x=>x.id===v.voucher_id && x.company_id===company.id && x.organization_id===company.organization_id);
      if(!voucher || voucher.currency!==v.currency || voucher.counterparty_cuit!==v.cuit || voucher.date>v.date || (voucher.direction==='sale'?'customer':'supplier')!==v.role || cents(voucher.total)<=0n) throw new Error("El comprobante no es compatible con este cobro/pago.");
      const settled=records.reduce((s,r)=>s+(r.payload.kind==='cash'&&r.payload.voucher_id===v.voucher_id?cents(r.payload.amount):0n),0n);
      if(settled+cents(v.amount)>cents(voucher.total)) throw new Error("El pago supera el saldo del comprobante.");
    }
    if(v.settles_id) {
      const debt=records.find(r=>r.id===v.settles_id)?.payload;
      if(!debt || debt.kind!=="accrual" || debt.currency!==v.currency || v.flow!=="out" || debt.date>v.date || v.counterpart_account_id!==debt.credit_account_id) throw new Error("La obligación no es compatible con el pago.");
      const settled=records.reduce((s,r)=>s+(r.payload.kind==='cash'&&r.payload.settles_id===v.settles_id?cents(r.payload.amount):0n),0n);
      if(settled+cents(v.amount)>cents(debt.amount)) throw new Error("El pago supera el saldo de la obligación.");
    }
  }
  if(v.kind==='statement') {
    const ids=statementMatches(v);
    if(new Set(ids).size!==ids.length||v.match_id&&(v.match_ids?.length??0)>0)throw new Error('Elegí coincidencia individual o agrupada, sin repetir movimientos.');
    let sum=0n;
    for(const id of ids){const match=records.find(r=>r.id===id)?.payload;
      if(!match||match.kind!=='cash'||match.currency!==v.currency||match.date.slice(0,7)>period.month.slice(0,7)||(match.cash_account_id!==v.cash_account_id&&!(match.category==='transfer'&&match.counterpart_account_id===v.cash_account_id)))throw new Error('La coincidencia debe conservar cuenta, moneda y mes.');
      if(records.some(r=>r.payload.kind==='statement'&&r.payload.cash_account_id===v.cash_account_id&&statementMatches(r.payload).includes(id)))throw new Error('El movimiento ya está conciliado.');
      sum+=(match.flow==='in'?1n:-1n)*(match.cash_account_id===v.cash_account_id?1n:-1n)*cents(match.amount);
    }
    if(ids.length&&sum!==cents(v.amount))throw new Error('La suma de las coincidencias no coincide con el importe del extracto.');
  }
  return v;
}
export function currentAccounts(state:WorkspaceState,company:Company,month:string,projection=partyAccounting(state,company,month)){
 const result=new Map<string,{role:'customer'|'supplier';cuit:string;name:string;opening:bigint;charges:bigint;settled:bigint;balance:bigint}>();
 for(const row of projection.rows){const key=row.role+':'+row.cuit,e=result.get(key)??{role:row.role,cuit:row.cuit,name:row.name,opening:0n,charges:0n,settled:0n,balance:0n};if(row.kind==='opening')e.opening+=row.delta;else if(row.kind==='voucher')e.charges+=row.delta;else e.settled-=row.delta;e.balance+=row.delta;result.set(key,e);}
 return [...result.values()];
}
export function accountingReport(records: BookRecord[], accounts: Account[], month:string, fromMonth=month) {
  const period=records.filter(r=>r.payload.date.slice(0,7)>=fromMonth&&r.payload.date.slice(0,7)<=month);
  const kinds=new Map(accounts.map(a=>[a.id,a.kind]));
  let income=0n,expense=0n,cost=0n,inflow=0n,outflow=0n;
  const distribution=new Map<string,bigint>();
  for(const {payload:v} of period){
    if(v.kind==='cash' && v.category!=='transfer'){if(v.flow==='in')inflow+=cents(v.amount);else outflow+=cents(v.amount);}
    if(v.kind==='opening')continue;
    for(const l of journalLines(v)){const net=cents(l.debit)-cents(l.credit),kind=kinds.get(l.account_id);if(kind==='revenue')income-=net;if(kind==='cost'||kind==='expense'){expense+=net;if(kind==='cost')cost+=net;distribution.set(l.account_id,(distribution.get(l.account_id)??0n)+net);}}
  }
  return {income,expense,cost,operatingExpense:expense-cost,result:income-expense,inflow,outflow,distribution:[...distribution].map(([id,value])=>({id,name:accounts.find(a=>a.id===id)?.name??id,value}))};
}
export function bookCsv(records:BookRecord[],accounts:Account[]) {
  return worksheetCsv([['origen_sofia','fecha','referencia','concepto','moneda','codigo_cuenta','cuenta','debe','haber'],...records.flatMap(r=>journalLines(r.payload).map(l=>[r.id,r.payload.date,r.payload.reference,r.payload.description,r.payload.currency,accounts.find(a=>a.id===l.account_id)?.code??'',accounts.find(a=>a.id===l.account_id)?.name??'',l.debit,l.credit]))]);
}

export function voucherJournal(v:Voucher, mapping:{control:string;vat:string;other:string;rounding?:string;rounding_reason?:string}):BookValues {
 const difference=voucherTotalDifference(v);
 if(difference>1n||difference< -1n)throw new Error('La diferencia supera un centavo. Revisá el comprobante original.');
 if(difference!==0n&&(!mapping.rounding||!mapping.rounding_reason?.trim()||mapping.rounding_reason.trim().length<5))throw new Error('Elegí la cuenta de redondeo y explicá el tratamiento antes de confirmar.');
 if(v.review_status!=="approved" || !v.account_id)throw new Error("El comprobante debe estar aprobado e imputado.");
 if(v.direction==='purchase' && v.deductible_vat===null)throw new Error("Definí el IVA computable, incluso si es cero.");
 const base=cents(v.taxable)+cents(v.untaxed)+cents(v.exempt), vat=cents(v.vat), other=cents(v.other_taxes), total=cents(v.total);
 const credit=v.direction==='purchase'?cents(v.deductible_vat!):vat;
 const lines:JournalLine[]=[];
 const add=(account_id:string,value:bigint,debit:boolean)=>{if(!value)return;if(!account_id)throw new Error("Faltan cuentas fiscales.");lines.push({account_id,debit:decimalFromCents((debit?value:-value)>0n?(debit?value:-value):0n),credit:decimalFromCents((debit?-value:value)>0n?(debit?-value:value):0n)});};
 const purchase=v.direction==='purchase';
 add(v.account_id,base+(purchase?vat-credit:0n),purchase);add(mapping.vat,credit,purchase);add(mapping.other,other,purchase);add(mapping.control,total,!purchase);add(mapping.rounding??'',difference,purchase);
 return bookSchema.parse({kind:'journal',date:v.date,reference:`COMP-${v.id}`,description:`${v.receipt_type} ${v.point_of_sale}-${v.receipt_number} · ${v.counterparty_name??''}`.slice(0,180),currency:v.currency,document_id:v.document_id,source_key:`voucher:${v.id}`,voucher_mapping:mapping,lines});
}

export function bookObligations(state:WorkspaceState) {
 const records=state.bookRecords??[];
 return records.flatMap(r=>{
  const v=r.payload;if(v.kind!=='accrual')return [];
  const payments=records.filter(p=>p.company_id===r.company_id && p.organization_id===r.organization_id && p.payload.kind==='cash' && p.payload.settles_id===r.id);
  const paid=payments.reduce((sum,p)=>sum+(p.payload.kind==='cash'?cents(p.payload.amount):0n),0n);
  return [{id:`book:${r.id}`,company_id:r.company_id,period_id:r.period_id,title:`[Devengado] ${v.tax}`,due_on:v.due_on,amount:decimalFromCents(cents(v.amount)-paid),status:paid>=cents(v.amount)?'paid' as const:'pending' as const,filed_on:null,paid_on:paid>=cents(v.amount)?payments.map(p=>p.payload.date).sort().at(-1)??null:null,document_id:v.document_id,notes:`Devengado: ${v.amount}. Pagado: ${decimalFromCents(paid)}. ${v.description}. Se administra desde Contabilidad operativa; no acredita presentación de DDJJ.`}];
 });
}

export type PartyMovement={id:string;voucherId:string|null;accountId:string;role:'customer'|'supplier';cuit:string;name:string;date:string;type:string;reference:string;description:string;delta:bigint;method:string;kind:'opening'|'voucher'|'payment'};
export function partyDocuments(state:WorkspaceState,company:Company,month:string){
 const periods=new Set(state.periods.filter(p=>p.company_id===company.id&&p.organization_id===company.organization_id&&p.month.slice(0,7)<=month).map(p=>p.id));
 return state.vouchers.filter(v=>v.company_id===company.id&&v.organization_id===company.organization_id&&periods.has(v.period_id)&&v.date.slice(0,7)<=month&&v.currency===company.currency);
}
/** The subledger is a projection of the same persisted records used by Diario/Mayor. */
export function partyAccounting(state:WorkspaceState,company:Company,month:string){
 const records=bookScope(state,company,month).filter(r=>r.payload.currency===company.currency&&r.payload.date.slice(0,7)<=month),documents=new Map(partyDocuments(state,company,month).map(v=>[v.id,v])),rows:PartyMovement[]=[],issues:string[]=[];
 if(state.core?.entries.some(e=>e.company_id===company.id&&e.organization_id===company.organization_id&&e.status==='confirmed'&&e.date.slice(0,7)<=month))issues.push('Hay asientos en el Diario relacional separado. Este auxiliar no los incorpora automáticamente; revisá el alcance.');
 const signed=(r:BookRecord,accountId:string,role:'customer'|'supplier')=>journalLines(r.payload).filter(l=>l.account_id===accountId).reduce((s,l)=>s+(role==='customer'?cents(l.debit)-cents(l.credit):cents(l.credit)-cents(l.debit)),0n);
 for(const record of records){const v=record.payload;
  if(v.kind==='opening'||v.kind==='cash'&&v.role!=='other'&&v.cuit){const role=v.role as 'customer'|'supplier',accountId=v.kind==='opening'?v.control_account_id:v.counterpart_account_id;rows.push({id:record.id,voucherId:v.kind==='cash'?v.voucher_id:null,accountId,role,cuit:v.cuit!,name:v.name,date:v.date,type:v.kind==='opening'?'Saldo inicial':role==='customer'?'Cobro':'Pago',reference:v.reference,description:v.description,delta:signed(record,accountId,role),method:v.kind==='cash'?v.payment_method??'Sin informar':'',kind:v.kind==='opening'?'opening':'payment'});continue;}
  if(v.kind!=='journal'||!v.source_key.startsWith('voucher:'))continue;
  const candidate=documents.get(v.source_key.slice(8)),source=candidate?.period_id===record.period_id?candidate:undefined;
  if(!source?.counterparty_cuit){issues.push(`${v.reference}: falta identificar el comprobante y CUIT del asiento.`);continue;}
  const role=source.direction==='sale'?'customer':'supplier';let accountId=v.voucher_mapping?.control;
  if(!accountId){const ids=[...new Set(v.lines.map(l=>l.account_id))].filter(id=>state.accounts.some(a=>a.id===id&&a.company_id===company.id&&a.organization_id===company.organization_id&&a.kind===(role==='customer'?'asset':'liability'))&&signed(record,id,role)===cents(source.total));if(ids.length===1)accountId=ids[0];}
  if(!accountId||!v.lines.some(l=>l.account_id===accountId)){issues.push(`${v.reference}: la cuenta de cliente/proveedor del asiento no está identificada de forma única.`);continue;}
  if(voucherProposalChanged(source,record))issues.push(`${v.reference}: el comprobante cambió después del asiento; el saldo conserva los importes contabilizados.`);
  rows.push({id:record.id,voucherId:source.id,accountId,role,cuit:source.counterparty_cuit,name:source.counterparty_name??'',date:v.date,type:source.receipt_type,reference:v.reference,description:v.description,delta:signed(record,accountId,role),method:'',kind:'voucher'});
 }
 const posted=new Map(rows.filter(r=>r.kind==='voucher').map(r=>[r.voucherId,r]));for(const row of rows)if(row.kind==='payment'&&row.voucherId){const source=posted.get(row.voucherId);if(!source)issues.push(`${row.reference}: el comprobante aplicado todavía no tiene asiento identificado.`);else if(source.accountId!==row.accountId)issues.push(`${row.reference}: la cuenta del pago/cobro difiere de la del comprobante.`);}
 const controls=new Map<string,{accountId:string;role:'customer'|'supplier';identified:bigint}>();for(const row of rows){const key=row.accountId+':'+row.role,c=controls.get(key)??{accountId:row.accountId,role:row.role,identified:0n};c.identified+=row.delta;controls.set(key,c);const account=state.accounts.find(a=>a.id===row.accountId&&a.company_id===company.id&&a.organization_id===company.organization_id);if(!account||account.kind!==(row.role==='customer'?'asset':'liability'))issues.push('Revisá la clasificación de las cuentas de clientes/proveedores.');}
 const assigned=new Set(rows.map(r=>r.id)),controlIds=new Set(rows.map(r=>r.accountId));for(const r of records)if(!assigned.has(r.id)&&journalLines(r.payload).some(l=>controlIds.has(l.account_id)))issues.push(`${r.payload.reference}: afecta una cuenta corriente sin contraparte identificada.`);
 const reconciliation=[...controls.values()].map(c=>{const ledger=records.reduce((s,r)=>s+signed(r,c.accountId,c.role),0n);return {...c,ledger,difference:ledger-c.identified};});
 if(reconciliation.some(r=>r.difference!==0n))issues.push('Hay diferencias entre las cuentas corrientes identificadas y el Libro Mayor.');
 return {rows:rows.sort((a,b)=>a.date.localeCompare(b.date)||(a.kind==='opening'?-1:b.kind==='opening'?1:0)||a.id.localeCompare(b.id)),reconciliation,issues:[...new Set(issues)]};
}
export function partyLedger(state:WorkspaceState,company:Company,month:string,role:'customer'|'supplier',cuit:string){let balance=0n;return partyAccounting(state,company,month).rows.filter(r=>r.role===role&&r.cuit===cuit).map(row=>({...row,balance:balance+=row.delta}));}

export function statementMatches(v:Extract<BookValues,{kind:"statement"}>):string[]{return [...(v.match_id?[v.match_id]:[]),...(v.match_ids??[])];}

export function voucherProposalChanged(v:Voucher,record:BookRecord){
 const payload=record.payload;if(payload.kind!=='journal'||!payload.voucher_mapping)return false;
 try{const expected=voucherJournal(v,payload.voucher_mapping);return expected.kind!=='journal'||JSON.stringify(expected.lines)!==JSON.stringify(payload.lines)||v.date!==payload.date||v.document_id!==payload.document_id;}catch{return true;}
}
