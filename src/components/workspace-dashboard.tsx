"use client";
import {useState} from "react";
import {nextWork} from "@/lib/workspace/workflow";

import {
  Building2, ChartNoAxesCombined, ChevronRight,
  ClipboardCheck, Files, ListTree,
  Plus, ReceiptText, ShieldAlert, Wallet, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import {availableFeatures} from "@/lib/workspace/availability";
import {brand} from "@/lib/brand";
import { companyName, cuitLabel, initials, money, monthLabel } from "@/lib/workspace/format";
import { companyInsights } from "@/lib/workspace/insights";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useWorkspace } from "./workspace-context";
import { Badge, Empty, Heading, SectionHeading, Search } from "./workspace-ui";

export function Kpi({ title, value, note, icon: Icon, tone = "accent" }: {
  title: string; value: string | number | null; note: string; icon: LucideIcon; tone?: "accent" | "positive" | "warning" | "neutral";
}) {
  return <article className="panel kpi">
    <div className="kpi-top"><p>{title}</p><span className={`section-icon ${tone}`}><Icon size={17} strokeWidth={1.8} aria-hidden="true" /></span></div>
    <strong className={value === null ? "kpi-empty" : "numbers"}>{value ?? "Pendiente"}</strong><small>{note}</small>
  </article>;
}

export function StudyDashboard() {
 const {state,canEdit,href}=useWorkspace(),[search,setSearch]=useState('');
 const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.\s-]/g,'').toLowerCase();
 const companies=state.companies.filter(c=>c.status==='active'),visible=companies.filter(c=>normalize(`${companyName(c)} ${c.legal_name} ${c.cuit}`).includes(normalize(search)));
 return <>
 <div className="study-welcome"><span className="eyebrow">Estudio contable</span><Heading title={brand.title} description="Elegí una empresa para trabajar. Cada una conserva sus datos y sus períodos." actions={canEdit&&<Link className="button button-primary" href={href('empresas',{}, {tipo:'nueva'})}><Plus size={17}/>Nueva empresa</Link>}/></div>
 <div className="study-company-heading"><h2>Tus empresas</h2><Search label="Buscar empresa por nombre o CUIT" value={search} onChange={setSearch}/></div>
 {visible.length?<div className="company-picker studio-companies" aria-label="Empresas del estudio">{visible.map((company,i)=><Link className="company-door" key={company.id} href={href('inicio',{companyId:company.id})}><span className={`company-monogram tone-${i%2}`} aria-hidden="true">{initials(companyName(company))}</span><span className="company-door-name"><strong>{companyName(company)}</strong><small>{company.legal_name}</small><small>CUIT {cuitLabel(company.cuit)}</small></span><span className="company-door-action">Abrir empresa <ChevronRight size={18}/></span></Link>)}</div>:<section className="panel"><Empty icon={Building2} title={companies.length?'No encontramos esa empresa':'Todavía no hay empresas activas'} text={companies.length?'Probá con otro nombre o CUIT.':canEdit?'Creá una empresa para comenzar.':'Las empresas aparecerán cuando el estudio las agregue.'}/></section>}
 </>;
}

export function CompanyHome(){
 const {company,state,period,month,locale,href}=useWorkspace();if(!company)return null;
 const features=availableFeatures(state),next=nextWork(state,company,month),vouchers=state.vouchers.filter(v=>v.company_id===company.id&&v.organization_id===company.organization_id&&v.period_id===period?.id),docs=state.documents.filter(d=>d.company_id===company.id&&d.organization_id===company.organization_id&&d.period_id===period?.id);
 const reception=(direction:'purchase'|'sale')=>{const rows=vouchers.filter(v=>v.direction===direction),absent=state.tasks.some(t=>t.company_id===company.id&&t.organization_id===company.organization_id&&t.period_id===period?.id&&t.title===(direction==='sale'?'Recepción de comprobantes emitidos':'Recepción de comprobantes recibidos')&&t.status==='not_applicable');return rows.length?`${rows.length} comprobantes · ${rows.filter(v=>v.review_status!=='approved').length} por revisar`:absent?'Sin actividad declarado':'Pendiente de carga o declaración sin actividad';};
 const extracts=docs.filter(d=>d.category==='Extractos bancarios').length,fiscalSaved=docs.some(d=>d.name===`sofia-${month}-papel-impositivo.csv`);
 return <>
 <Heading title={companyName(company)} description={`${monthLabel(month,locale)} · CUIT ${cuitLabel(company.cuit)}`} actions={<Link className="button button-secondary" href={href('datos')}>Datos de la empresa</Link>}/>
 <section className="next-work"><div><span className="eyebrow">{period?.status==='closed'?'Consulta del período':'Por dónde seguir'}</span><h2>{next.label}</h2><p>{next.detail}</p></div><Link className="button button-primary" href={href(next.section,{},next.type?{tipo:next.type}:undefined)}>{next.label}<ChevronRight size={18}/></Link></section>
 <div className="work-launch-grid" role="region" aria-label="Trabajo del mes">
 <section className="panel work-launch-card"><div className="work-card-title"><span>01</span><SectionHeading title="Documentación" subtitle="Compras, ventas y resumen bancario."/></div><ul className="workflow-status">{([['Compras','compras',reception('purchase')],['Ventas','ventas',reception('sale')],['Banco','banco',extracts?`${extracts} extractos guardados`:'Pendiente de carga']] as const).map(([label,type,status])=><li key={type}><Link href={href('preparacion',{}, {tipo:type})}><strong>{label}</strong><span>{status}</span><ChevronRight size={16}/></Link></li>)}</ul><Link className="button button-secondary" href={href('preparacion')}>Comenzar preparación del mes</Link></section>
 <section className="panel work-launch-card"><div className="work-card-title"><span>02</span><SectionHeading title="Impuestos" subtitle="IVA, IIBB Tucumán y TEM."/></div><p className="muted">{fiscalSaved?'Hay un papel guardado: abrilo para recuperar fuentes y verificar su revisión.':'Revisá los comprobantes y el banco para elaborar el papel de trabajo.'}</p><div className="work-card-actions"><Link className="button button-primary" href={href('impuestos')}>Abrir módulo impositivo</Link><Link className="text-button" href={href('impuestos',{}, {tipo:'control-iva'})}>Controlar Libro IVA y comprobantes</Link></div></section>
 {features.book&&<section className="panel work-launch-card"><div className="work-card-title"><span>03</span><SectionHeading title="Contabilidad" subtitle="Separá las facturas de sus cobros y pagos."/></div><div className="work-shortcuts"><Link href={href('contabilidad',{}, {tipo:'cash'})}>Cobros, pagos y otros movimientos<ChevronRight size={16}/></Link><Link href={href('contabilidad',{}, {tipo:'accrual'})}>Devengar y pagar impuestos<ChevronRight size={16}/></Link><Link href={href('contabilidad',{}, {tipo:'reconciliation'})}>Conciliación bancaria<ChevronRight size={16}/></Link></div><Link className="button button-secondary" href={href('contabilidad',{}, {tipo:'journal'})}>Revisar asientos</Link></section>}
 <section className="panel work-launch-card"><div className="work-card-title"><span>{features.book?'04':'03'}</span><SectionHeading title={features.book?'Revisión y exportación':'Revisión y cierre'} subtitle="Comprobá el trabajo del mes antes de finalizar."/></div><p className="muted">El checklist reúne los controles del período. El cierre y la presentación de las declaraciones requieren tu revisión.</p><div className="work-card-actions"><Link className="button button-secondary" href={href('cierre')}>Abrir cierre</Link>{features.book?<Link className="text-button" href={href('exportar')}>Exportar asientos confirmados a Xubio</Link>:<Link className="text-button" href={href('portal')}>Preparar documentación para ARCA</Link>}</div></section>
 </div>
 <section className="panel company-base"><SectionHeading title="Datos permanentes" subtitle="Se configuran una vez y se actualizan cuando cambian."/><div className="company-base-links"><Link href={href('cuentas')}><ListTree size={18}/>Plan de cuentas de Xubio</Link><Link href={href('cartera')}><Building2 size={18}/>Clientes y proveedores</Link><Link href={href('datos')}><ReceiptText size={18}/>Datos fiscales de la empresa</Link></div><dl className="company-dates"><div><dt>Inicio de actividades</dt><dd>{company.start_date?company.start_date.split('-').reverse().join('/'):'Sin definir'}</dd></div><div><dt>Cierre de ejercicio</dt><dd>{company.fiscal_year_end?`${company.fiscal_year_end.slice(3)}/${company.fiscal_year_end.slice(0,2)}`:'Sin definir'}</dd></div></dl></section>
 {features.book&&<details className="panel"><summary>Bienes de uso e informes</summary><div className="company-base-links mt-3"><Link href={href('contabilidad',{}, {tipo:'assets'})}>Bienes de uso y amortizaciones</Link><Link href={href('contabilidad',{}, {tipo:'reports'})}>Resultados y rentabilidad</Link><Link href={href('contabilidad',{}, {tipo:'books'})}>Diario, Mayor y Sumas y Saldos</Link></div></details>}
 </>;
}

export function CompanyDashboard({ report = false }: { report?: boolean }) {
  const { company, state, period, month, href, locale } = useWorkspace();
  if (!company) return <>
    <Heading title="Informes financieros" description="Consultá los indicadores de una empresa por período." />
    <section className="panel"><Empty icon={ChartNoAxesCombined} title="Elegí una empresa" text="Usá el selector superior o abrí una empresa desde el listado."
      action={<Link className="button button-secondary" href={href("empresas")}>Ver empresas</Link>} /></section>
  </>;
  const metrics = companyInsights(state, company, month);
  const amount = (value: bigint | null) => value === null ? null : money(value, company.currency, locale);
  const graph = metrics.series.map((entry) => ({
    month: monthLabel(entry.month, locale, true), sales: entry.sales === null ? null : Number(entry.sales) / 100,
    purchases: entry.purchases === null ? null : Number(entry.purchases) / 100,
  }));

  return <>
    <section className="company-overview">
      <span aria-hidden="true" className="avatar company-hero-avatar">{initials(companyName(company))}</span>
      <Heading title={report ? "Informes financieros" : companyName(company)} description={`${report ? companyName(company) + " · " : ""}${monthLabel(month, locale)} · ${company.currency}`}
        actions={<Link className="button button-secondary" href={href("cierre")}><ClipboardCheck size={17} aria-hidden="true" /> Abrir cierre</Link>} />
    </section>
    {metrics.otherCurrencies > 0 && <p className="notice">Hay {metrics.otherCurrencies} comprobantes en otras monedas. Los totales de esta pantalla corresponden a {company.currency}.</p>}
    <div className="kpi-grid">
      <Kpi title="Ventas netas" value={amount(metrics.sales)} note={metrics.sales === 0n ? "Margen sobre ventas no aplicable" : "Base neta de comprobantes emitidos"} icon={ReceiptText} tone="positive" />
      <Kpi title="Compras netas" value={amount(metrics.purchases)} note="Base neta de comprobantes recibidos" icon={Files} />
      <Kpi title="IVA de compras" value={amount(metrics.vatCreditReported)} note="IVA informado en comprobantes recibidos" icon={Wallet} tone="neutral" />
      <Kpi title="Avance del cierre" value={period ? `${metrics.progress.percent}%` : null} note={period ? `${metrics.progress.complete} de ${metrics.progress.total} tareas aplicables` : "Período sin iniciar"} icon={ClipboardCheck} tone="warning" />
    </div>
    <div className="dashboard-grid">
      <section className="panel">
        <SectionHeading title="Evolución de compras y ventas" subtitle={`Últimos seis meses · ${company.currency}`} icon={ChartNoAxesCombined} />
        {graph.some((entry) => entry.sales !== null || entry.purchases !== null) ? <>
          <div className="chart-box" role="img" aria-label="Gráfico de compras y ventas netas por mes">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240} initialDimension={{ width: 600, height: 246 }}>
              <BarChart data={graph} margin={{ top: 5, left: 2, right: 6, bottom: 0 }}>
                <CartesianGrid stroke="#3a4658" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="month" tickFormatter={(value: string) => value.split(" ")[0]} interval={0} tick={{ fill: "#a0aec0", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis width={62} tick={{ fill: "#a0aec0", fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={(value) => new Intl.NumberFormat(locale, { notation: "compact" }).format(value)} />
                <Tooltip cursor={{ fill: "#323d50" }} contentStyle={{ background: "#131922", border: "1px solid #465166", borderRadius: 8, color: "#f8fafc" }}
                  labelStyle={{ color: "#f8fafc" }} formatter={(value) => new Intl.NumberFormat(locale, { style: "currency", currency: company.currency }).format(Number(value))} />
                <Bar dataKey="sales" name="Ventas" fill="#2dd4bf" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="purchases" name="Compras" fill="var(--brand)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend"><span><i style={{ background: "#2dd4bf" }} />Ventas</span><span><i style={{ background: "var(--brand)" }} />Compras</span></div>
          <details className="mt-3 text-sm"><summary className="text-button cursor-pointer">Ver datos del gráfico</summary><div className="table-wrap"><table>
            <thead><tr><th scope="col">Período</th><th scope="col" className="cell-numeric">Ventas</th><th scope="col" className="cell-numeric">Compras</th></tr></thead>
            <tbody>{metrics.series.map((entry) => <tr key={entry.month}><td>{monthLabel(entry.month, locale)}</td><td className="cell-numeric">{amount(entry.sales) ?? "Pendiente"}</td><td className="cell-numeric">{amount(entry.purchases) ?? "Pendiente"}</td></tr>)}</tbody>
          </table></div></details>
        </> : <Empty icon={ChartNoAxesCombined} title="Todavía no hay datos para graficar" text="Importá comprobantes del período para consultar su evolución." />}
      </section>
      <section className="panel">
        <SectionHeading title="Control del período" icon={ShieldAlert} />
        <ul className="data-list">
          <li className="data-row"><span className="data-main"><strong>IVA de ventas</strong><small>Informado en comprobantes emitidos</small></span><Badge>{amount(metrics.vatDebit) ?? "Pendiente"}</Badge></li>
          <li className="data-row"><span className="data-main"><strong>Costos y gastos imputados</strong><small>Compras aprobadas en cuentas de costos o gastos</small></span><Badge>{amount(metrics.classifiedExpenses) ?? "Pendiente"}</Badge></li>
          <li className="data-row"><span className="data-main"><strong>Comprobantes por revisar</strong><small>Revisión contable del mes</small></span><Badge tone={metrics.reviewCount ? "warning" : "neutral"}>{metrics.reviewCount}</Badge></li>
          <li className="data-row"><span className="data-main"><strong>Resultado económico</strong><small>Requiere registraciones y ajustes del período</small></span><Badge>Pendiente</Badge></li>
        </ul>
        <Link className="text-button mt-4" href={href("comprobantes")}>Ver comprobantes</Link>
      </section>
    </div>
  </>;
}
