"use client";
import {useWorkspace} from './workspace-context';
export function AccountingActivation(){
 const {state,mode}=useWorkspace();
 const ready=state.accountingReady!==false,version=state.operatingVersion??(mode==='demo'?2:0);
 if(ready&&version>=2)return null;
 return <section className="panel notice notice-warning" aria-label="Activación contable"><h3>Activación contable pendiente</h3><p>{ready?'El libro existe; falta verificar la actualización de propuestas vinculadas.':'El libro operativo no está disponible: un Diario vacío no significa que las operaciones estén contabilizadas.'}</p><p className="mt-2">Una persona administradora debe verificar el proyecto Supabase usado por Vercel y aplicar únicamente las migraciones que falten, en este orden. No hace falta volver a cargar las compras ni el plan.</p><ol className="list-decimal pl-5 mt-3">
 <li><a className="text-button" href="/activar-libro-operativo.sql" download>20261126000100 · libro operativo</a></li>
 <li><a className="text-button" href="/activar-frecuencia-bienes.sql" download>20261126000200 · frecuencia de bienes</a></li>
 <li><a className="text-button" href="/activar-tolerancia-centavo.sql" download>20261128000200 · tolerancia de importación</a></li>
 <li><a className="text-button" href="/activar-propuestas-contables.sql" download>20261128000300 · propuestas vinculadas</a></li>
 </ol><div className="heading-actions mt-3"><a className="button button-secondary" href="/verificar-activacion.sql" download>Consulta para verificar activación</a><a className="text-button" href="https://github.com/matiaslujanw/sofia-contador/blob/main/docs/VIGIA_ACCEPTANCE.md" target="_blank" rel="noreferrer">Guía y alcance</a></div><p className="muted text-sm mt-2">El núcleo relacional independiente requiere 20261127000100. Sus asientos no se suman al libro operativo. Recargá esta página después de la activación; publicar en Vercel no ejecuta SQL.</p></section>;
}
