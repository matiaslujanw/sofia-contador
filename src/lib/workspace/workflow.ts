import type {Company,WorkspaceState} from './model';
import type {Section} from './routes';
export type NextWork={section:Section;type?:string;label:string;detail:string};
/** Suggest a location, never a posting or an approval. Only use this company and period. */
export function nextWork(state:WorkspaceState,company:Company,month:string):NextWork{
 const period=state.periods.find(p=>p.company_id===company.id&&p.organization_id===company.organization_id&&p.month.startsWith(month));
 if(!period)return {section:'cierre',label:'Iniciar este mes',detail:'Elegí el período para comenzar a guardar la documentación.'};
 if(period.status==='closed')return {section:'cierre',label:'Consultar cierre del mes',detail:'Este período está cerrado. Sus datos permanecen disponibles para consulta.'};
 if(!state.accounts.some(a=>a.company_id===company.id&&a.organization_id===company.organization_id&&a.status==='active'))return {section:'cuentas',label:'Cargar plan de cuentas',detail:'Configurá el plan de Xubio una sola vez para esta empresa.'};
 for(const [direction,type,word,title]of [['purchase','compras','compras','Recepción de comprobantes recibidos'],['sale','ventas','ventas','Recepción de comprobantes emitidos']] as const){const rows=state.vouchers.filter(v=>v.company_id===company.id&&v.organization_id===company.organization_id&&v.period_id===period.id&&v.direction===direction),absent=state.tasks.some(t=>t.company_id===company.id&&t.organization_id===company.organization_id&&t.period_id===period.id&&t.title===title&&t.status==='not_applicable');
  if(rows.length&&absent)return {section:'preparacion',type,label:`Revisar declaración de ${word}`,detail:'Hay comprobantes y una declaración sin actividad. Revisá cuál corresponde.'};
  if(!rows.length&&!absent)return {section:'preparacion',type,label:`Cargar ${word}`,detail:'Importá de ARCA, cargá manualmente o confirmá que no hubo movimientos.'};
  if(rows.some(v=>v.review_status!=='approved'||!v.account_id||direction==='purchase'&&v.deductible_vat===null))return {section:'comprobantes',type,label:`Revisar ${word}`,detail:'Completá la cuenta contable, el tratamiento de IVA y la revisión de los comprobantes.'};
 }
 if(!state.documents.some(d=>d.company_id===company.id&&d.organization_id===company.organization_id&&d.period_id===period.id&&d.category==='Extractos bancarios'))return {section:'preparacion',type:'banco',label:'Cargar resumen bancario',detail:'Guardá y revisá el resumen del mes, incluso si no tuvo movimientos.'};
 return {section:'impuestos',label:'Continuar con impuestos',detail:'Abrí el papel para revisar las fuentes, los cargos bancarios y los saldos anteriores.'};
}
