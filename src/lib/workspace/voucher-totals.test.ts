import {expect,test} from 'vitest';
import {voucherTotalDifference} from './voucher-totals';
import {createDemoWorkspace} from './demo';
import {voucherJournal} from '@/lib/accounting/engine';
test('la diferencia se conserva y no se exporta como asiento desbalanceado ni ajusta IVA',()=>{
 const v={...createDemoWorkspace('2026-11').vouchers[0],taxable:'100.00',vat:'21.00',untaxed:'0.00',exempt:'0.00',other_taxes:'0.00',total:'120.99',deductible_vat:'21.00',review_status:'approved' as const};
 expect(voucherTotalDifference(v)).toBe(-1n);expect(()=>voucherJournal(v,{control:'cuenta-proveedor',vat:'iva',other:''})).toThrow('redondeo');expect(v.vat).toBe('21.00');expect(v.total).toBe('120.99');
});
