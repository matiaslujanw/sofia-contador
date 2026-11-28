import {z} from 'zod';
import {comafiCategories,type ComafiCategory,type ComafiResult} from '@/lib/imports/comafi';
import {cents} from '@/lib/workspace/format';
import type {Company} from '@/lib/workspace/model';
import {workFile,readWork} from './work-archive';
export const bankRulesName='sofia-reglas-conceptos-bancarios.csv';
const ruleSchema=z.object({concept:z.string().min(1).max(300),currency:z.string().regex(/^[A-Z]{3}$/),sign:z.enum(['in','out']),category:z.enum(Object.keys(comafiCategories) as [ComafiCategory,...ComafiCategory[]]),lastAmount:z.string().regex(/^-?\d{1,14}(?:\.\d{1,2})?$/),accountId:z.uuid()});
export type BankRule=z.infer<typeof ruleSchema>;
export const bankConcept=(text:string)=>text.trim().replace(/\s+/g,' ').toLocaleLowerCase('es-AR');
export const bankRuleKey=(rule:Pick<BankRule,'concept'|'currency'|'sign'>)=>JSON.stringify([bankConcept(rule.concept),rule.currency,rule.sign]);
export function bankRulesFile(company:Company,rules:BankRule[]){return workFile(company,'permanente','bank-rules-v1',bankRulesName,Object.fromEntries(rules.map((rule,i)=>[`rule:${i}`,ruleSchema.parse(rule)])));}
export async function readBankRules(file:File,company:Company){const data=await readWork(file,company,'permanente','bank-rules-v1');const rules=Object.values(data).map(v=>ruleSchema.parse(v));if(new Set(rules.map(bankRuleKey)).size!==rules.length)throw new Error('Hay conceptos repetidos en las reglas.');return rules;}
export function suggestBankRules(result:ComafiResult,rules:BankRule[]){let count=0;const warnings:string[]=[];const next={...result,accounts:result.accounts.map(a=>({...a,movements:a.movements.map(m=>{const rule=rules.find(r=>bankRuleKey(r)===bankRuleKey({concept:m.description,currency:a.currency,sign:cents(m.amount)>0n?'in':'out'}));if(!rule)return m;count++;if(cents(rule.lastAmount)!==cents(m.amount))warnings.push(`Cambió el importe de ${m.description}: revisá la regla y su respaldo.`);return {...m,category:rule.category};})}))};return {result:next,count,warnings};}
