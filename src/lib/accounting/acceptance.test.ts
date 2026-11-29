import {expect,test} from 'vitest';
import {vigiaAcceptanceFixture} from './acceptance.fixture';
import {voucherJournal,validateBook,journalLines,currentAccounts,accountingReport} from './engine';
import {operatingBooks} from './operating-books';
import {monthStatus} from './month-status';
import {computeFiscal,emptyFiscal,fiscalSourceHash} from './fiscal-work';
import {defaultSetup,setupFile,readSetup} from './company-setup';
import {activeTaxParameters,validParameterPeriods} from './tax-parameters';
import {cents} from '@/lib/workspace/format';
import type {BookValues} from './model';
function prepared(){const f=vigiaAcceptanceFixture();for(const v of f.state.vouchers){v.review_status='approved';v.account_id=f.ids.expense;v.deductible_vat=v.vat;}return f;}
function post(f:ReturnType<typeof prepared>,values:BookValues){const payload=validateBook(f.state,f.company,f.period.id,values);f.state.bookRecords.push({id:crypto.randomUUID(),company_id:f.company.id,organization_id:f.company.organization_id,period_id:f.period.id,payload});return f.state.bookRecords.at(-1)!;}
test('octubre conserva tres compras y el centavo, separa pago parcial, IVA y préstamo de socio',()=>{
 const f=prepared(),map={control:f.ids.suppliers,vat:f.ids.vat,other:'',rounding:f.ids.rounding,rounding_reason:'Redondeo original revisado'};
 for(const v of f.state.vouchers)post(f,voucherJournal(v,map));const original=f.state.vouchers[1];expect(original).toMatchObject({total:'120.99',vat:'21.00',taxable:'100.00'});
 expect(()=>post(f,voucherJournal(original,map))).toThrow('referencia');expect(()=>post(f,{...voucherJournal(original,map),reference:'REINTENTO'})).toThrow('origen');
 let books=operatingBooks(f.state,f.company,f.month);expect(books.valid).toBe(true);expect(books.entries).toHaveLength(3);expect(books.rows.find(r=>r.account.id===f.ids.vat)?.net).toBe(5250n);expect(books.rows.find(r=>r.account.id===f.ids.suppliers)?.net).toBe(-35249n);
 const base={date:'2026-10-10',description:'Pago parcial sintético',reference:'PAGO-A',document_id:null,currency:'ARS'};
 const payment:BookValues={...base,kind:'cash',flow:'out',role:'supplier',cuit:original.counterparty_cuit,name:original.counterparty_name!,amount:'40.00',cash_account_id:f.ids.bank,counterpart_account_id:f.ids.suppliers,category:'commercial',voucher_id:original.id,settles_id:null};
 const one=post(f,payment),two=post(f,{...payment,reference:'PAGO-B',amount:'20.00'});
 const statement:BookValues={...base,reference:'EXT-A',kind:'statement',cash_account_id:f.ids.bank,amount:'-60.00',match_id:null,match_ids:[one.id,two.id]};post(f,statement);expect(()=>post(f,{...statement,reference:'EXT-B'})).toThrow('conciliado');expect(()=>post(f,{...statement,reference:'EXT-C',match_ids:[one.id,one.id]})).toThrow('repetir');
 const funding:BookValues={...base,reference:'SOCIO',kind:'cash',flow:'in',role:'other',cuit:null,name:'Socio sintético',amount:'100.00',cash_account_id:f.ids.bank,counterpart_account_id:f.ids.partner,category:'partners',voucher_id:null,settles_id:null};expect(()=>post(f,funding)).toThrow('confirmar');
 const docId=crypto.randomUUID();f.state.documents.push({id:docId,company_id:f.company.id,organization_id:f.company.organization_id,period_id:f.period.id,name:'respaldo-sintetico.csv',category:'Respaldos',storage_path:docId,mime_type:'text/csv',size_bytes:4,created_at:'2026-10-10T00:00:00Z'});post(f,{...funding,document_id:docId,partner_treatment:'loan'});
 books=operatingBooks(f.state,f.company,f.month);expect(books.rows.find(r=>r.account.id===f.ids.bank)?.net).toBe(4000n);expect(books.valid).toBe(true);expect(currentAccounts(f.state,f.company,f.month)[0].balance).toBe(29249n);expect(accountingReport(f.state.bookRecords,f.state.accounts,f.month).income).toBe(0n);
});
test('asiento alterado, cuenta agrupadora y diferencia mayor a un centavo quedan bloqueados',()=>{
 const f=prepared(),v=f.state.vouchers[1],mapping={control:f.ids.suppliers,vat:f.ids.vat,other:'',rounding:f.ids.rounding,rounding_reason:'Redondeo revisado'},proposal=voucherJournal(v,mapping);if(proposal.kind!=='journal')throw new Error();
 expect(()=>post(f,{...proposal,lines:proposal.lines.map(l=>l.account_id===f.ids.vat?{...l,account_id:f.ids.expense}:l)})).toThrow('propuesta');
 f.state.accounts.push({...f.state.accounts[0],id:crypto.randomUUID(),parent_code:f.state.accounts.find(a=>a.id===f.ids.expense)!.code});expect(()=>post(f,proposal)).toThrow('agrupadora');
 expect(()=>voucherJournal({...v,total:'120.98'},mapping)).toThrow('centavo');
 for(const total of ['121.01','120.99']){const j=voucherJournal({...v,total},mapping);expect(journalLines(j).reduce((s,l)=>s+cents(l.debit)-cents(l.credit),0n)).toBe(0n);}
});
test('mes vacío no se interpreta como documentación completa y las ventas sin actividad no piden importación',()=>{
 const f=vigiaAcceptanceFixture(),status=monthStatus(f.state,f.company,f.month);expect(status.review).toBe(3);expect(status.unposted).toBe(3);expect(status.pending.some(p=>p.label==='Completar ventas')).toBe(false);expect(status.pending.some(p=>p.label.includes('Comafi'))).toBe(true);
 f.state.accountingReady=false;expect(monthStatus(f.state,f.company,f.month).pending.some(p=>p.label.includes('Activar'))).toBe(false);
});
test('parámetros fiscales permanentes respetan vigencia, actividad, jurisdicción y revisión tras reapertura',async()=>{
 const f=prepared(),id=crypto.randomUUID(),parameter={id,tax:'IIBB' as const,activity:'Seguridad sintética',jurisdiction:'Tucumán',from:'2026-10',to:null,rate:'3.5',evidence:'Norma sintética solo para pruebas'},setup={...defaultSetup,iva:true,iibb:true,taxParameters:[parameter]};
 expect(await readSetup(setupFile(f.company,setup),f.company)).toEqual(setup);expect(activeTaxParameters(setup.taxParameters,'2026-09','IIBB')).toHaveLength(0);expect(validParameterPeriods([parameter,{...parameter,id:crypto.randomUUID()}])).toBe(false);
 const data=emptyFiscal();data.documentsComplete=true;data.bankComplete=true;data.taxes.IIBB={...data.taxes.IIBB,rate:'3.5',basisReviewed:true};const banks={rows:[],sources:[],issues:[]};expect(computeFiscal(f.state,f.company,f.month,setup,data,banks).ready).toBe(true);expect(computeFiscal(f.state,f.company,f.month,{...setup,taxParameters:[]},data,banks).issues.join()).toContain('parámetros');
 const before=await fiscalSourceHash(f.state,f.company,f.month,setup,banks);f.period.updated_at='2026-11-28T20:00:00Z';expect(await fiscalSourceHash(f.state,f.company,f.month,setup,banks)).not.toBe(before);
});
