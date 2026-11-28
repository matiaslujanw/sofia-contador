import {expect,test} from 'vitest';
import {syntheticComafiRows} from '../../../tests/fixtures/comafi';
import {parseComafiRows} from '@/lib/imports/comafi';
import {bankRulesFile,readBankRules,suggestBankRules} from './bank-rules';
import {vigiaAcceptanceFixture} from './acceptance.fixture';
test('reutiliza conceptos exactos por empresa/moneda/sentido y observa cambios de importe sin aprobarlos',async()=>{
 const f=vigiaAcceptanceFixture(),result=parseComafiRows(syntheticComafiRows('2026-10')),movement=result.accounts[0].movements.find(m=>m.category==='commission')!,rules=[{concept:movement.description,currency:'ARS',sign:'out' as const,category:'interest' as const,lastAmount:movement.amount,accountId:f.ids.expense}];
 const saved=await readBankRules(bankRulesFile(f.company,rules),f.company),next=suggestBankRules(result,saved);expect(next.count).toBeGreaterThan(0);expect(next.result.accounts[0].movements.find(m=>m.id===movement.id)?.category).toBe('interest');expect(result.accounts[0].movements.find(m=>m.id===movement.id)?.category).toBe('commission');expect(suggestBankRules(result,[{...rules[0],lastAmount:'-1.00'}]).warnings.join()).toContain('Cambió el importe');expect(suggestBankRules(result,[{...rules[0],currency:'USD'}]).count).toBe(0);await expect(readBankRules(bankRulesFile(f.company,rules),f.state.companies[1])).rejects.toThrow('empresa');
});
