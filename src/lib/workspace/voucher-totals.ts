import {cents} from './format';
import type {Voucher} from './model';
export function voucherTotalDifference(v:Pick<Voucher,'taxable'|'untaxed'|'exempt'|'vat'|'other_taxes'|'total'>){return cents(v.total)-[v.taxable,v.untaxed,v.exempt,v.vat,v.other_taxes].reduce((sum,value)=>sum+cents(value),0n);}
