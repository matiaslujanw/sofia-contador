import {readSource} from '@/lib/imports';
import {worksheetCsv} from '@/lib/workspace/monthly-control';
import type {Company,Document} from '@/lib/workspace/model';

const headers=['format','organization','company','month','key','payload'];
export async function hashWork(value:unknown){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');}
export function newestWork(docs:Document[],name:string){return docs.filter(d=>d.category==='Papeles de trabajo'&&d.name===name).sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id))[0];}
export function workFile(company:Company,month:string,format:string,name:string,records:Record<string,unknown>){
 const rows=Object.entries(records).map(([key,value])=>{const json=JSON.stringify(value);if(json.length>2000)throw new Error('Una fila del respaldo supera el límite.');return [format,company.organization_id,company.id,month,key,json];});
 if(rows.length>4999)throw new Error('El respaldo supera el límite de registros.');
 return new File([worksheetCsv([headers,...rows])],name,{type:'text/csv'});
}
export async function readWork(file:File,company:Company,month:string,format:string){
 const table=await readSource(await file.arrayBuffer(),file.name);
 if(JSON.stringify(table.headers)!==JSON.stringify(headers))throw new Error('El respaldo tiene un formato desconocido.');
 const data:Record<string,unknown>={};
 for(const {cells} of table.rows){if(cells.length!==6||cells[0]!==format||cells[1]!==company.organization_id||cells[2]!==company.id||cells[3]!==month||Object.hasOwn(data,cells[4])||!cells[4]||['__proto__','constructor','prototype'].includes(cells[4]))throw new Error('El respaldo no corresponde a esta empresa/período o contiene registros repetidos.');data[cells[4]]=JSON.parse(cells[5]);}
 return data;
}
