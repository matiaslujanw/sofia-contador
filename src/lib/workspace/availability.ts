import type {WorkspaceState} from './model';
import type {Section} from './routes';
/** Fail closed: existing data is kept; unavailable tools are absent from the working UI. */
export function availableFeatures(state:WorkspaceState){return {
 book:state.accountingReady===true,
 proposals:state.accountingReady===true&&(state.operatingVersion??0)>=2,
 core:state.core?.ready===true,
 deletion:state.companyDeletionReady===true,
};}
export function sectionAvailable(state:WorkspaceState,section:Section){
 if(['bancos','impuestos','estados'].includes(section))return false;
 if((section==='contabilidad'||section==='exportar'))return availableFeatures(state).book;
 if(['nucleo','diario','mayor','balance'].includes(section))return availableFeatures(state).core;
 return true;
}
