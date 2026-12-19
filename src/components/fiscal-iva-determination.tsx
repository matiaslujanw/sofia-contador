'use client';
import {cents,money} from '@/lib/workspace/format';
import type {computeFiscal,FiscalInput} from '@/lib/accounting/fiscal-work';
import {SectionHeading} from './workspace-ui';
/** Trace of the centralized fiscal result; never persists or determines a second balance. */
export function FiscalIvaDetermination({input,result,locale}:{input:FiscalInput;result:ReturnType<typeof computeFiscal>;locale:string}){
 const r=result.results.IVA,i=input.taxes.IVA;
 const rows:[string,bigint,string][]=[
  ['Débito fiscal',r.debit,'Ventas aprobadas, con notas de crédito y débito emitidas.'],
  ['Menos crédito fiscal computable',-r.credit,'Compras aprobadas y crédito bancario revisado, sin repetir el incluido en facturas.'],
  ['IVA no computable (informativo)',r.nonComputable,'Ya excluido del crédito computable; no se resta nuevamente.'],
  ['Ajustes que aumentan el impuesto',cents(i.adjustDebit),'Ajustes ingresados con respaldo fiscal.'],
  ['Menos ajustes que reducen el impuesto',-cents(i.adjustCredit),'Ajustes ingresados con respaldo fiscal.'],
  ['Menos saldo técnico anterior',-cents(i.priorTechnical),'Saldo técnico a favor del período anterior; separado de libre disponibilidad.'],
  ['Impuesto determinado',r.determined,'Resultado técnico positivo según el motor contable.'],
  ['Saldo técnico a favor a trasladar',r.technicalCarry,'Resultado técnico negativo; no se compensa con libre disponibilidad.'],
  ['Menos retenciones fuera del resumen',-cents(i.retentions),'Certificados revisados, excluyendo lo ya computado del banco.'],
  ['Menos percepciones fuera del resumen',-cents(i.perceptions),'Certificados revisados, excluyendo lo ya computado del banco.'],
  ['Menos retenciones bancarias',-r.bankRetentions,'Tratamiento computar aprobado con respaldo en el resumen.'],
  ['Menos percepciones bancarias',-r.bankPerceptions,'Tratamiento computar aprobado con respaldo en el resumen.'],
  ['Menos libre disponibilidad anterior',-cents(i.priorFree),'Saldo anterior revisado, sin sumarlo al saldo técnico.'],
  ['Saldo a pagar',r.payable,'Impuesto determinado menos saldos y pagos a cuenta disponibles, con mínimo cero.'],
  ['Libre disponibilidad a trasladar',r.freeCarry,'Excedente de saldos y pagos a cuenta disponibles, separado del saldo técnico.'],
 ];
 return <section className="panel"><SectionHeading title="IVA: determinación paso a paso" subtitle="Borrador calculado exclusivamente con las fuentes revisadas. Los pendientes se muestran en los controles del papel."/><div className="table-wrap"><table aria-label="Determinación mensual de IVA"><thead><tr><th>Concepto</th><th>Importe ARS</th><th>Origen / cálculo</th></tr></thead><tbody>{rows.map(([label,amount,source])=><tr key={label}><th>{label}</th><td className="numbers">{money(amount,'ARS',locale)}</td><td>{source}</td></tr>)}</tbody></table></div><p className="muted mt-3">El resultado no acredita una declaración presentada. Revisá computabilidad, prorrateo si corresponde y comprobantes especiales antes de aprobar. Ley de IVA: arts. 11, 12 y 24.</p></section>;
}
