import {z} from 'zod';
import {workFile,readWork} from './work-archive';
import type {Company} from '@/lib/workspace/model';
export const companySetupName='sofia-configuracion-permanente.csv';
export const partySchema=z.object({cuit:z.string().regex(/^\d{11}$/,'Ingresá un CUIT de 11 dígitos.'),name:z.string().trim().min(1,'Ingresá la razón social.').max(180),customer:z.boolean(),supplier:z.boolean(),active:z.boolean()}).refine(p=>p.customer||p.supplier,'Elegí cliente, proveedor o ambos.');
export const setupSchema=z.object({municipality:z.string().trim().max(120),iva:z.boolean(),iibb:z.boolean(),tem:z.boolean(),parties:z.array(partySchema).max(1000)}).refine(s=>new Set(s.parties.map(p=>p.cuit)).size===s.parties.length,'Ya existe ese CUIT en el directorio.');
export type CompanySetup=z.infer<typeof setupSchema>;
export type DirectoryParty=z.infer<typeof partySchema>;
export const defaultSetup:CompanySetup={municipality:'',iva:false,iibb:false,tem:false,parties:[]};
export function setupFile(company:Company,input:CompanySetup){const {parties,...settings}=setupSchema.parse(input);return workFile(company,'permanente','company-setup-v1',companySetupName,{settings,...Object.fromEntries(parties.map(p=>[`party:${p.cuit}`,p]))});}
export async function readSetup(file:File,company:Company){const data=await readWork(file,company,'permanente','company-setup-v1');if(!data.settings||Object.keys(data).some(k=>k!=='settings'&&!k.startsWith('party:')))throw new Error('Configuración incompleta.');const settings=data.settings as object;const setup=setupSchema.parse({...settings,parties:Object.entries(data).filter(([k])=>k.startsWith('party:')).map(([k,p])=>{const party=partySchema.parse(p);if(k!==`party:${party.cuit}`)throw new Error('CUIT incompatible con el directorio.');return party;})});return setup;}
