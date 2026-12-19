"use client";
import Link from 'next/link';
import {fiscalDetails} from '@/lib/accounting/fiscal-detail';
import type {FiscalBanks,FiscalInput} from '@/lib/accounting/fiscal-work';
import {money} from '@/lib/workspace/format';
import {useWorkspace} from './workspace-context';
import {SectionHeading} from './workspace-ui';
export function FiscalSources({banks,input,showRates=false}:{banks:FiscalBanks;input:FiscalInput;showRates?:boolean}){
 const {state,company,month,locale,href}=useWorkspace();if(!company)return null;
 const detail=fiscalDetails(state,company,month,banks,input);
 return <section className="panel"><SectionHeading title="Documentación del papel" subtitle="Compras, ventas y banco del mes seleccionado. Solo los comprobantes aprobados integran los subtotales fiscales."/>
 <div className="table-wrap"><table aria-label="Fuentes del papel impositivo"><thead><tr><th>Fuente</th><th>Estado</th><th>Acción</th></tr></thead><tbody>{([['Compras',detail.purchases,'compras'],['Ventas',detail.sales,'ventas']] as const).map(([title,d,type])=><tr key={type}><td>{title}</td><td>{d.absent?'Sin actividad confirmado':d.rows.length?`${d.rows.length} comprobantes · ${d.reviewed} revisados`:'Documentación pendiente'}</td><td><Link className="text-button" href={href(d.rows.length?'comprobantes':'preparacion',{}, {tipo:type})}>{d.rows.length?'Revisar comprobantes':'Cargar o declarar sin actividad'}</Link></td></tr>)}<tr><td>Banco Comafi</td><td>{banks.sources.length?`${banks.sources.length} extractos · ${banks.sources.filter(s=>s.reviewed).length} revisados`:'Extracto pendiente'}</td><td><Link className="text-button" href={href('preparacion',{}, {tipo:'banco'})}>Cargar o revisar banco</Link></td></tr></tbody></table></div>
 <details className="mt-3" open={showRates||undefined}><summary>Ver IVA informado por alícuota</summary><p className="muted">IVA informado en comprobantes aprobados, antes de limitar su computabilidad. Los cargos del banco se discriminan debajo. Un comprobante sin desglose sigue participando en el IVA total.</p><div className="table-wrap"><table aria-label="IVA informado por alícuota"><thead><tr><th>Alícuota</th><th>Compras</th><th>Ventas</th></tr></thead><tbody>{detail.rates.map(([rate,r])=><tr key={rate}><td>{rate}%</td><td>{money(r.purchase,'ARS',locale)}</td><td>{money(r.sale,'ARS',locale)}</td></tr>)}</tbody></table></div></details>
 </section>;
}
