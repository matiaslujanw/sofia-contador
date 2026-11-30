import {cents} from '@/lib/workspace/format';
import type {DirectoryParty} from './company-setup';
import {currentAccounts,partyAccounting,partyDocuments} from './engine';
import type {Company,WorkspaceState} from '@/lib/workspace/model';
export type PortfolioRow={role:'customer'|'supplier';cuit:string;name:string;opening:bigint;charges:bigint;settled:bigint;balance:bigint;registered:boolean;active:boolean;pending:number;pendingAmount:bigint};
export function companyPortfolio(state:WorkspaceState,company:Company,month:string,directory:DirectoryParty[],projection=partyAccounting(state,company,month)):PortfolioRow[]{
 const parties=new Map(directory.map(p=>[p.cuit,p]));
 const result=new Map<string,PortfolioRow>();
 for(const p of directory)for(const role of ['customer','supplier'] as const)if(p[role])result.set(`${role}:${p.cuit}`,{role,cuit:p.cuit,name:p.name,opening:0n,charges:0n,settled:0n,balance:0n,registered:true,active:p.active,pending:0,pendingAmount:0n});
 for(const b of state.accountingReady?currentAccounts(state,company,month,projection):[]){const p=parties.get(b.cuit),role=b.role as PortfolioRow['role'];result.set(`${role}:${b.cuit}`,{...b,role,name:p?.name??b.name,registered:!!p,active:p?.active??true,pending:0,pendingAmount:0n});}
 const posted=new Set(projection.rows.filter(r=>r.kind==='voucher').map(r=>r.voucherId));
 for(const v of partyDocuments(state,company,month)){if(!v.counterparty_cuit)continue;const role=v.direction==='sale'?'customer':'supplier',key=role+':'+v.counterparty_cuit,p=parties.get(v.counterparty_cuit),row=result.get(key)??{role,cuit:v.counterparty_cuit,name:p?.name??v.counterparty_name??'',opening:0n,charges:0n,settled:0n,balance:0n,registered:!!p,active:p?.active??true,pending:0,pendingAmount:0n};if(!posted.has(v.id)){row.pending++;row.pendingAmount+=cents(v.total);}if(!state.accountingReady)row.charges+=cents(v.total);result.set(key,row);}
 return [...result.values()].sort((a,b)=>a.name.localeCompare(b.name,'es')||a.cuit.localeCompare(b.cuit)||a.role.localeCompare(b.role));
}
