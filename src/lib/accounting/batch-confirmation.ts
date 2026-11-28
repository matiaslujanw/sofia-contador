import {z} from 'zod';
import {cents,decimalFromCents} from '@/lib/workspace/format';
import type {Company} from '@/lib/workspace/model';
import {workFile,readWork} from './work-archive';
import {digest,type AuditResult,type XubioReport,journalEntries} from './xubio-audit';
export const batchStatsSchema=z.object({beforeCount:z.number().int().nonnegative(),beforeDebit:z.string(),batchCount:z.number().int().positive(),batchDebit:z.string()});
export type BatchStats=z.infer<typeof batchStatsSchema>;
export function diarioStats(report:XubioReport){const entries=journalEntries(report);return {count:entries.length,debit:decimalFromCents(entries.reduce((sum,e)=>sum+cents(e.debit),0n))};}
export function verifyBatchImport(ids:string[],stats:BatchStats,report:XubioReport,audit:AuditResult){
 if(!audit.ready||report.kind!=='diario'||report.mode!=='detail'||report.errors.length)throw new Error('Verificá un Diario detallado actualizado y los controles de auditoría.');
 if(ids.some(id=>!audit.findings.some(f=>f.candidate.id===id&&f.status==='matched')))throw new Error('No todos los asientos del lote tienen coincidencia única en el Diario actualizado.');
 const after=diarioStats(report);
 if(after.count-stats.beforeCount!==stats.batchCount||cents(after.debit)-cents(stats.beforeDebit)!==cents(stats.batchDebit))throw new Error('La diferencia de cantidad o total antes/después no coincide con el lote. Revisá otras registraciones y el alcance de los reportes.');
 return {afterCount:after.count,afterDebit:after.debit};
}
export const batchReceiptName=(xlsName:string)=>xlsName.replace('xubio-asientos-','xubio-importacion-confirmada-').replace('.xls','.csv');
export async function batchReceipt(company:Company,month:string,xlsName:string,xlsHash:string,report:XubioReport,stats:BatchStats,after:{afterCount:number;afterDebit:string},reviewFingerprint:string){return workFile(company,month,'xubio-receipt-v1',batchReceiptName(xlsName),{confirmation:{xlsName,xlsHash,reportHash:report.sha256,...stats,...after,reviewFingerprint,date:new Date().toISOString(),state:'import-confirmed-by-reviewed-diario'}});}
export async function readBatchReceipt(file:File,company:Company,month:string){const data=await readWork(file,company,month,'xubio-receipt-v1');return z.object({xlsName:z.string(),xlsHash:z.string(),reportHash:z.string(),reviewFingerprint:z.string(),state:z.literal('import-confirmed-by-reviewed-diario')}).parse(data.confirmation);}
export async function receiptFingerprint(value:unknown){return digest(JSON.stringify(value));}

export const batchDownloadName=(xlsName:string)=>xlsName.replace('xubio-asientos-','xubio-descarga-').replace('.xls','.csv');
export function batchDownload(company:Company,month:string,xlsName:string,xlsHash:string){return workFile(company,month,'xubio-download-v1',batchDownloadName(xlsName),{download:{xlsName,xlsHash,date:new Date().toISOString(),state:'delivered-to-browser-not-imported'}});}
export async function readBatchDownload(file:File,company:Company,month:string){const data=await readWork(file,company,month,'xubio-download-v1');return z.object({xlsName:z.string(),xlsHash:z.string(),state:z.literal('delivered-to-browser-not-imported')}).parse(data.download);}
