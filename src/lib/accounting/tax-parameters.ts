import {z} from 'zod';
const month=z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/);
export const taxParameterSchema=z.object({id:z.uuid(),tax:z.enum(['IIBB','TEM']),activity:z.string().trim().min(1).max(180),jurisdiction:z.string().trim().min(1).max(120),from:month,to:month.nullable(),rate:z.string().regex(/^\d{1,3}(\.\d{1,4})?$/).refine(n=>Number(n)<=100),evidence:z.string().trim().min(5).max(500)}).refine(v=>!v.to||v.to>=v.from,'La vigencia final no puede ser anterior a la inicial.');
export type TaxParameter=z.infer<typeof taxParameterSchema>;
export function activeTaxParameters(parameters:TaxParameter[],month:string,tax:'IIBB'|'TEM'){return parameters.filter(p=>p.tax===tax&&p.from<=month&&(!p.to||p.to>=month));}
export function validParameterPeriods(parameters:TaxParameter[]){return new Set(parameters.map(p=>p.id)).size===parameters.length&&!parameters.some((a,i)=>parameters.slice(i+1).some(b=>a.tax===b.tax&&a.activity===b.activity&&a.jurisdiction===b.jurisdiction&&a.from<=(b.to??'9999-12')&&b.from<=(a.to??'9999-12')));}
