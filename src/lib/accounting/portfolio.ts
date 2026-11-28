import type {DirectoryParty} from './company-setup';
import {currentAccounts} from './engine';
import type {Company,WorkspaceState} from '@/lib/workspace/model';
export type PortfolioRow={role:'customer'|'supplier';cuit:string;name:string;opening:bigint;charges:bigint;settled:bigint;balance:bigint;registered:boolean;active:boolean};
export function companyPortfolio(state:WorkspaceState,company:Company,month:string,directory:DirectoryParty[]):PortfolioRow[]{
 const parties=new Map(directory.map(p=>[p.cuit,p]));
 const result=new Map<string,PortfolioRow>();
 for(const p of directory)for(const role of ['customer','supplier'] as const)if(p[role])result.set(`${role}:${p.cuit}`,{role,cuit:p.cuit,name:p.name,opening:0n,charges:0n,settled:0n,balance:0n,registered:true,active:p.active});
 for(const b of currentAccounts(state,company,month)){const p=parties.get(b.cuit),role=b.role as PortfolioRow['role'];result.set(`${role}:${b.cuit}`,{...b,role,name:p?.name??b.name,registered:!!p,active:p?.active??true});}
 return [...result.values()].sort((a,b)=>a.name.localeCompare(b.name,'es')||a.cuit.localeCompare(b.cuit)||a.role.localeCompare(b.role));
}
