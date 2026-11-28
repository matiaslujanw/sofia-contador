import {expect,test} from 'vitest';
import {vigiaAcceptanceFixture} from './acceptance.fixture';
import {portalPurchaseFiles,comparePortal,portalTemplate,readPortalInventory,portalFingerprint} from './portal-iva';
import {voucherIdentity} from '@/lib/imports';
test('genera pares TXT ANSI con campos y longitudes oficiales sin alterar importes',()=>{
 const f=vigiaAcceptanceFixture(),v={...f.state.vouchers[0],review_status:'approved' as const,deductible_vat:'21.00'},files=portalPurchaseFiles([v]);const header=new TextDecoder('windows-1252').decode(files.headers).split('\r\n')[0],rate=new TextDecoder().decode(files.rates).split('\r\n')[0];expect(header).toHaveLength(325);expect(rate).toHaveLength(84);expect(header.slice(0,8)).toBe('20261005');expect(header.slice(8,11)).toBe('001');expect(header.slice(104,119)).toBe('000000000012100');expect(header.slice(224,227)).toBe('PES');expect(header.slice(237,239)).toBe('1 ');expect(header.slice(239,254)).toBe('000000000002100');expect(rate.slice(50,65)).toBe('000000000010000');expect(rate.slice(65,69)).toBe('0005');expect(rate.slice(69,84)).toBe('000000000002100');expect(v.total).toBe('121.00');
 for(const invalid of [{...v,total:'120.99'},{...v,receipt_type:'003'},{...v,vat_breakdown:{'21':'10.50','10.5':'10.50'}},{...v,other_taxes:'1.00'},{...v,review_status:'pending' as const},{...v,currency:'USD'}])expect(()=>portalPurchaseFiles([invalid])).toThrow();
 expect(()=>portalPurchaseFiles([v,v])).toThrow('duplicado');
});
test('compara un relevamiento explícito del Portal y diferencia coincidencias, cambios y faltantes',async()=>{
 const f=vigiaAcceptanceFixture();for(const v of f.state.vouchers)v.review_status='approved';const v=f.state.vouchers[0];const inventory=await readPortalInventory(new File([portalTemplate+`compra;2026-10-05;001;1;9001;30711111111;ARS;100.00;0.00;0.00;21.00;0.00;121.00`],'portal.csv',{type:'text/csv'}),f.month);
 expect(comparePortal(f.state.vouchers,f.company,f.month,inventory,false).rows.every(r=>r.status==='pending')).toBe(true);expect(comparePortal(f.state.vouchers,f.company,f.month,inventory,true).rows.map(r=>r.status)).toEqual(['matched','missing','missing']);
 expect(comparePortal([{...v,total:'121.01'}],f.company,f.month,inventory,true).rows[0].status).toBe('different');expect(comparePortal(f.state.vouchers,f.state.companies[1],f.month,inventory,true).rows).toHaveLength(0);
 await expect(readPortalInventory(new File(['Fecha;Total\n2026-10-05;121.00'],'mis-comprobantes.csv'),f.month)).rejects.toThrow('Mis Comprobantes');
 const before=await portalFingerprint(f.state.vouchers,f.company,f.month,'open:v1',inventory);expect(await portalFingerprint(f.state.vouchers,f.company,f.month,'open:v2',inventory)).not.toBe(before);expect(voucherIdentity({...v,counterparty_cuit:v.counterparty_cuit!})).toBe(voucherIdentity(inventory[0]));
});
