"use client";

import * as Dialog from "@radix-ui/react-dialog";
import clsx from "clsx";
import {
  Building2, CalendarDays, ChevronDown, ClipboardCheck, Compass, FileText, FlaskConical, House,
  LayoutList, ListTree, LogOut, Menu, ReceiptText, Settings, ShieldCheck, X, ChartNoAxesCombined,
} from "lucide-react";
import Image from "next/image";
import {brand} from "@/lib/brand";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type MouseEventHandler } from "react";
import { signOut } from "@/lib/supabase/auth-actions";
import { confirmWorkspaceImport, downloadWorkspaceDocument, mutateWorkspace, uploadWorkspaceDocument, listWorkspaceDocuments } from "@/lib/workspace/actions";
import { demoTourCompanyId, demoTourPeriodId, demoTourTaskId } from "@/lib/workspace/demo";
import { companyName, initials, monthLabel, shiftMonth } from "@/lib/workspace/format";
import { confirmLocalImport, decodeLocal, downloadLocalDocument, readLocalDocument, emptyLocalSnapshot, localSnapshot, mutateLocal, deleteLocalCompany, cleanupLocalCompanyDeletion, subscribeLocal, uploadLocalDocument } from "@/lib/workspace/local";
import type { WorkspaceState } from "@/lib/workspace/model";
import { maxDocumentBytes, verifyDocument } from "@/lib/workspace/documents";
import { getOnboarding } from "@/lib/workspace/onboarding";
import {sectionAvailable} from "@/lib/workspace/availability";
import { sections, workspaceHref, type Section, type Selection } from "@/lib/workspace/routes";
import { monthSchema } from "@/lib/workspace/validation";
import { AuditPage, CalendarPage, SettingsPage } from "./workspace-admin";
import { WorkspaceContext, type Context } from "./workspace-context";
import { CompanyDashboard, CompanyHome, StudyDashboard } from "./workspace-dashboard";
import { AccountsPage, DocumentsPage, VouchersPage } from "./workspace-records";
import { WorkspaceGuide } from "./workspace-onboarding";
import {CompanySetupPage} from "./company-setup";
import {PortalIvaPage} from "./portal-iva";
import {DirectExportPage} from "./direct-export";
import {FiscalWorkPage} from "./fiscal-work";
import {IvaExamplePage} from "./iva-example";
import {MonthWorkflow} from "./month-workflow";
import {IvaCrosscheckPage} from "./iva-crosscheck";
import {CompanyTaxesPage} from "./company-taxes";
import { BookPage } from "./workspace-book";
import { XubioAuditPage } from "./workspace-xubio-audit";
import {CorePage,PendingCoreModule} from "./workspace-core";
import { PreparationPage } from "./workspace-preparation";
import { MonthlyControlPage } from "./workspace-monthly";
import { ClosingPage, CompaniesPage } from "./workspace-operations";
import { Field, Input, Modal, Select } from "./workspace-ui";
import { TourEntry, WorkspaceTour } from "./workspace-tour";

// Keep occasional tools reachable without competing with the monthly workflow.
const monthlyNav = [
  {id: 'inicio', label: 'Mes de trabajo', icon: House},
  {id: 'preparacion', label: 'Documentación', icon: FileText},
  {id: 'impuestos', label: 'Impuestos', icon: ReceiptText},
  {id: 'contabilidad', label: 'Contabilidad', icon: LayoutList},
  {id: 'cierre', label: 'Revisión y cierre', icon: ClipboardCheck},
] as const;
const companyNav = [
  {id:'xubio',label:'Comparación histórica (opcional)',icon:ShieldCheck},
  {id: 'control', label: 'Controles complementarios', icon: ClipboardCheck},
  {id: 'calendario', label: 'Vencimientos fiscales', icon: CalendarDays},
  {id: 'documentacion', label: 'Archivos guardados', icon: FileText},
  {id: 'nucleo', label: 'Contabilidad propia', icon: House},
  {id: 'diario', label: 'Libro Diario', icon: LayoutList},
  {id: 'mayor', label: 'Libro Mayor', icon: ListTree},
  {id: 'balance', label: 'Sumas y saldos', icon: ChartNoAxesCombined},
  {id: 'informes', label: 'Informes financieros', icon: ChartNoAxesCombined},
  {id: 'auditoria', label: 'Historial y controles', icon: ShieldCheck},
] as const;

type Props = {
  initial: WorkspaceState; section: Section; mode: "auth" | "demo"; email: string | null;
  month: string; today: string; companyId?: string; purpose?: string; tourStep?: number | null; portable?: boolean;
};

const roleLabels = { owner: "Propietaria", editor: "Edición", viewer: "Consulta" } as const;
const noLocalSubscribe = () => () => undefined;

export function Workspace({ initial, section, mode, email, month, today, companyId, purpose, tourStep = null, portable = false }: Props) {
  const router = useRouter();
  const stored = useSyncExternalStore(mode === "demo" ? subscribeLocal : noLocalSubscribe, mode === "demo" ? localSnapshot : emptyLocalSnapshot, emptyLocalSnapshot);
  const state = mode === "demo" ? decodeLocal(stored, initial) : initial;
  const activeSection=sectionAvailable(state,section)?section:'inicio';
  const [drawer, setDrawer] = useState(false);
  const [monthPicker, setMonthPicker] = useState(false);
  const [message, setMessage] = useState("");
  const [guideOpen, setGuideOpen] = useState(false);
  const guideTrigger = useRef<HTMLButtonElement>(null);
  const openGuide: MouseEventHandler<HTMLButtonElement> = (event) => {
    guideTrigger.current = event.currentTarget;
    setGuideOpen(true);
  };
  const company = state.companies.find((company) => company.id === companyId);
  const period = state.periods.find((entry) => entry.company_id === company?.id && entry.month.slice(0, 7) === month);
  const organization = state.organization;
  const locale = organization?.locale ?? "es-AR";
  const canEdit = !!organization && organization.role !== "viewer";
  const selection = { organizationId: organization?.id, companyId: company?.id, month };
  const tourCompany = mode === "demo" ? state.companies.find((entry) => entry.id === demoTourCompanyId) : undefined;
  const tourPeriod = tourCompany ? state.periods.find((entry) => entry.id === demoTourPeriodId) : undefined;
  const tourTask = tourCompany ? state.tasks.find((entry) => entry.id === demoTourTaskId) : undefined;
  const sample = { ...selection, companyId: tourCompany?.id, month: tourPeriod?.month.slice(0, 7) ?? month };
  const sampleSelected = !!tourPeriod && tourPeriod.id === period?.id;
  const continuing: Record<string, string> = {};
  if (purpose && purpose !== "ejemplo") continuing.tipo = purpose;
  const scopeQuery = tourStep === null ? continuing : { ...continuing, recorrido: String(tourStep) };
  const href = (target: Section, override?: Partial<Selection>, extra?: Record<string, string>) =>
    workspaceHref(target, { ...selection, ...override }, extra);
  const guideProps = { steps: mode === "auth" ? getOnboarding(state, selection) : [], section:activeSection, selection, purpose, href };
  const months = [...new Set([month, ...Array.from({ length: 13 }, (_, index) => shiftMonth(today.slice(0, 7), 2 - index)), ...state.periods.map((record) => record.month.slice(0, 7))])].sort().reverse();

  function notify(value: string) {
    setMessage(value);
  }

  const context: Context = {
    state, company, period, month, mode, today, canEdit, locale, href,
    async mutate(command, success = "Cambios guardados.") {
      if (mode === "demo") {
        const result = command.type==='company.delete'?await deleteLocalCompany(initial,command.companyId,command.cuit,command.signature):command.type==='company.deletion.cleanup'?await cleanupLocalCompanyDeletion(initial,command.deletionId):mutateLocal(initial, command);
        notify('notice' in result?String(result.notice):success);
        return result;
      }
      const result = await mutateWorkspace(command);
      if (!result.ok) { router.refresh(); throw new Error(result.message); }
      router.refresh();
      notify(result.data.notice??success);
      return result.data;
    },
    async upload(category, file, options) {
      const archivePeriod=options?.companyWide?state.periods.filter(p=>p.company_id===company?.id&&p.status==='open').sort((a,b)=>b.month.localeCompare(a.month))[0]:period;
      if (!company || !archivePeriod) throw new Error(options?.companyWide?"Para guardar la configuración, iniciá un período de respaldo. No será necesario volver a cargarla cada mes.":"Seleccioná una empresa y un período.");
      let result:{id:string};
      if (mode === "demo") result=await uploadLocalDocument(initial, archivePeriod.id, category, file);
      else {
        const body = new FormData();
        body.set("file", file);
        body.set("context", JSON.stringify({ companyId: company.id, periodId: archivePeriod.id, category }));
        const response = await uploadWorkspaceDocument(body);
        if (!response.ok) throw new Error(response.message);
        result=response.data;
        router.refresh();
      }
      notify("Documento guardado.");
      return result;
    },
    async download(document) {
      const response = mode === "demo" ? { ok: true as const, data: { url: await downloadLocalDocument(document.id) } } : await downloadWorkspaceDocument(document.id);
      if (!response.ok) throw new Error(response.message);
      const anchor = window.document.createElement("a");
      anchor.href = response.data.url;
      anchor.download = document.name;
      anchor.rel = "noreferrer";
      window.document.body.append(anchor);
      anchor.click();
      anchor.remove();
      if (mode === "demo") window.setTimeout(() => URL.revokeObjectURL(response.data.url), 10000);
    },
    async readDocument(document) {
      if (document.organization_id!==organization?.id) throw new Error('El documento no pertenece al espacio de trabajo.');
      if (document.size_bytes>maxDocumentBytes) throw new Error('El archivo supera el límite de lectura.');
      if (mode==='demo') return readLocalDocument(document);
      const response=await downloadWorkspaceDocument(document.id);
      if(!response.ok)throw new Error(response.message);
      {
        const original=await fetch(response.data.url,{cache:'no-store'});
        if(!original.ok)throw new Error('No se pudo abrir el original guardado. Intentá de nuevo.');
        const bytes=await original.arrayBuffer();
        if(bytes.byteLength!==document.size_bytes)throw new Error('El original no coincide con el tamaño guardado.');
        const file=new File([bytes],document.name,{type:document.mime_type});
        await verifyDocument(file);
        return file;
      }
    },
    async currentDocuments(companyWide=false){
      if(!company||(!companyWide&&!period))throw new Error('Seleccioná empresa y período.');
      if(mode==='demo')return decodeLocal(localSnapshot(),initial).documents.filter(d=>d.company_id===company.id&&(companyWide||d.period_id===period?.id));
      const result=await listWorkspaceDocuments(company.id,companyWide?undefined:period?.id);if(!result.ok)throw new Error(result.message);return result.data;
    },
    async confirmImport({ file, kind, mapping, decimal, excludedRows }) {
      if (!company) throw new Error("Seleccioná una empresa.");
      // Accounts belong to the company. Only their original/history uses an open period in the legacy archive.
      const importPeriod=kind==='accounts'?state.periods.filter(p=>p.company_id===company.id&&p.status==='open').sort((a,b)=>b.month.localeCompare(a.month))[0]:period;
      if (!importPeriod) throw new Error(kind==='accounts'?"No hay un período abierto para archivar el original del plan. Podés editar las cuentas existentes; para importar abrí un período de respaldo.":"Seleccioná un período de la empresa.");
      if (mode === "demo") return confirmLocalImport(initial, importPeriod.id, { file, kind, mapping, decimal, excludedRows });
      const body = new FormData();
      body.set("file", file);
      body.set("context", JSON.stringify({ companyId: company.id, periodId: importPeriod.id, kind, mapping, decimal, excludedRows }));
      const response = await confirmWorkspaceImport(body);
      if (!response.ok) throw new Error(response.message);
      router.refresh();
      return response.data;
    },
  };

  function navigate(url: string) {
    setMessage("");
    router.push(url);
  }

  function sidebar(close?: () => void) {
    return <aside className="sidebar">
      <Link className="brand" href={href("inicio", { companyId: undefined })} onClick={close} aria-label="Contabilidad, inicio">
        <Image src="/sofia-mark.svg" alt="" width={37} height={37} unoptimized />
        <span className="brand-name"><strong>{brand.shortName}</strong><span>{brand.professional}</span><span>{brand.qualification}</span></span>
      </Link>
      <nav aria-label="Navegación principal" className="nav-groups">
        {company && <Link className="text-button" href={href("inicio", { companyId: undefined })} onClick={close}>← Todas las empresas</Link>}
        {company&&<div><p className="muted text-sm">Datos de la empresa</p><ul className="nav-list" aria-label="Datos de la empresa">
          <li><Link className="nav-link" aria-current={activeSection==='cuentas'?'page':undefined} href={href('cuentas')} onClick={close}><ListTree size={18}/>1. Plan de cuentas de Xubio</Link></li>
          <li><Link className="nav-link" aria-current={activeSection==='cartera'?'page':undefined} href={href('cartera')} onClick={close}><Building2 size={18}/>2. Clientes y proveedores</Link></li>
          <li><Link className="nav-link" aria-current={activeSection==='datos'?'page':undefined} href={href('datos')} onClick={close}><Settings size={18}/>Datos e impuestos</Link></li>
        </ul></div>}
        <ul className="nav-list" aria-label={company ? 'Trabajo mensual' : 'Estudio'}>
          {(company ? monthlyNav.filter(item=>sectionAvailable(state,item.id)) : [{id:'inicio' as const,label:'Empresas',icon:Building2}]).map(({id,label,icon:Icon}) =>
            <li key={id}><Link className="nav-link" aria-current={activeSection===id||(id==='impuestos'&&['fiscal','portal'].includes(activeSection))||(id==='preparacion'&&activeSection==='comprobantes')||(id==='cierre'&&activeSection==='exportar')?'page':undefined} href={href(id,{},id==='contabilidad'?{tipo:'cash'}:undefined)} onClick={close}>
              <Icon size={19} aria-hidden="true"/><span>{label}</span>
            </Link></li>)}
        </ul>
        {company && <details className="nav-more" key={section} open={companyNav.some(item=>item.id===activeSection&&sectionAvailable(state,item.id))||undefined}>
          <summary>Herramientas de la empresa<ChevronDown size={15} aria-hidden="true"/></summary>
          <ul className="nav-list">{companyNav.filter(item=>sectionAvailable(state,item.id)).map(({id,label,icon:Icon}) => <li key={id}>
            <Link className="nav-link" aria-current={activeSection===id?'page':undefined} href={href(id)} onClick={close}><Icon size={18} aria-hidden="true"/>{label}</Link>
          </li>)}</ul>
        </details>}
        <details className="nav-more" open={section==='empresas'||section==='configuracion'||undefined}>
          <summary>Administración<ChevronDown size={15} aria-hidden="true"/></summary>
          <ul className="nav-list">
            <li><Link className="nav-link" aria-current={section==='empresas'?'page':undefined} href={href('empresas',{companyId:undefined})} onClick={close}><Building2 size={18}/>Gestionar empresas</Link></li>
            <li><Link className="nav-link" aria-current={section==='configuracion'?'page':undefined} href={href('configuracion')} onClick={close}><Settings size={18}/>Configuración</Link></li>
          </ul>
        </details>
      </nav>
      <div className="sidebar-bottom"><div className="profile" aria-label="Perfil profesional">
        <span className="avatar" aria-hidden="true">{initials(brand.professional)}</span>
        <div className="profile-name"><strong>{brand.professional}</strong>
          <span>{mode === "demo" ? "Demostración" : organization ? roleLabels[organization.role] : email ?? "Acceso privado"}</span>
        </div>
        {mode === "auth" && <form action={signOut}><button type="submit" className="icon-button" aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={17} /></button></form>}
      </div></div>
    </aside>;
  }

  const guideExample = sampleSelected && purpose === "ejemplo" && (tourStep === 2 || tourStep === 3);
  const closeGuideExample = guideExample ? () => router.replace(href(section, {}, scopeQuery)) : undefined;

  const view = (() => {
    if (!organization) return <SettingsPage />;
    switch (activeSection) {
      case "exportar":return <DirectExportPage key={`${company?.id}-${month}`}/>;
      case "cartera":return <CompanySetupPage directoryOnly key={`${company?.id}-${month}`}/>;
      case "datos":return <CompanySetupPage key={company?.id}/>;
      case "portal":return <PortalIvaPage key={`${company?.id}-${month}`}/>;
      case "fiscal":return purpose==='ejemplo-iva'?<IvaExamplePage/>:<FiscalWorkPage focusTax={purpose==='iva'?'IVA':purpose==='iibb'?'IIBB':purpose==='tem'?'TEM':undefined} key={`${company?.id}-${month}-${purpose}`}/>;
      case 'nucleo':case 'diario':case 'mayor':case 'balance':return <CorePage view={activeSection} key={`${company?.id}-${month}-${section}`}/>;
      case 'compras':case 'ventas':return <VouchersPage initialDirection={section==='ventas'?'sale':'purchase'} key={`${company?.id}-${month}-${section}`}/>;
      case 'impuestos':return purpose==='control-iva'?<IvaCrosscheckPage key={`${company?.id}-${month}`}/>:<CompanyTaxesPage key={`${company?.id}-${month}`}/>;
      case 'bancos':case 'estados':return <PendingCoreModule name={section==='bancos'?'Bancos':'Estados contables'}/>;
      case "inicio": return company ? <CompanyHome /> : <StudyDashboard />;
      case "empresas": return <CompaniesPage key={purpose ?? "empresas"} openNew={purpose === "nueva"} />;
      case "cierre": return <ClosingPage key={period?.id ?? `${company?.id}-${month}`} guide={sampleSelected && tourStep === 2} closeGuide={tourStep === 2 ? closeGuideExample : undefined} />;
      case "contabilidad": return <BookPage initialTab={purpose} key={`${company?.id}-${month}-${purpose ?? "current"}`} />;
      case "preparacion": return <PreparationPage step={purpose} key={`${company?.id}-${month}-${purpose ?? "compras"}`} />;
      case "control": return <MonthlyControlPage key={`${company?.id}-${month}`} />;
      case "comprobantes": return <VouchersPage initialDirection={purpose === "ventas" ? "sale" : "purchase"} key={`${period?.id ?? company?.id}-${month}-${purpose}`} guide={sampleSelected && tourStep === 3} closeGuide={tourStep === 3 ? closeGuideExample : undefined} />;
      case "cuentas": return <AccountsPage initialImport={purpose==='importar'} key={company?.id} />;
      case "documentacion": return <DocumentsPage key={`${period?.id ?? company?.id}-${purpose}`} purpose={purpose} />;
      case "calendario": return <CalendarPage key={`${company?.id}-${month}`} />;
      case "informes": return <CompanyDashboard report />;
      case "auditoria": return <AuditPage />;
      case "xubio": return <XubioAuditPage exportRequested={purpose==='exportar'} key={`${company?.id}-${period?.id??month}`}/>;
      case "configuracion": return <SettingsPage />;
    }
  })();

  return <WorkspaceContext.Provider value={context}>
    <div className="workspace">
      <a href="#contenido" className="skip-link button button-primary" onClick={(event) => {
        event.preventDefault();
        document.getElementById("contenido")?.focus();
      }}>Ir al contenido</a>
      {sidebar()}
      <div className="workspace-body">
        <header className="topbar">
          <Dialog.Root open={drawer} onOpenChange={setDrawer}>
            <Dialog.Trigger asChild><button className="icon-button mobile-menu" type="button" aria-label="Abrir menú"><Menu size={20} /></button></Dialog.Trigger>
            <Dialog.Portal><Dialog.Overlay className="modal-overlay" /><Dialog.Content className="drawer">
              <Dialog.Title className="sr-only">Menú de navegación</Dialog.Title><Dialog.Description className="sr-only">Secciones de Sofía</Dialog.Description>
              {sidebar(() => setDrawer(false))}
              <Dialog.Close asChild><button type="button" className="icon-button close-nav" aria-label="Cerrar menú"><X size={18} /></button></Dialog.Close>
            </Dialog.Content></Dialog.Portal>
          </Dialog.Root>
          <div className="workspace-location">
            <span className="route-name">{sections[activeSection]}</span>
            <span className="mobile-brand" aria-hidden="true">Contabilidad</span>
            {mode === "demo" && <span className="demo-indicator" title="Datos ficticios. Usá archivos de prueba.">
              <FlaskConical size={14} aria-hidden="true" /> <span>Demo</span><span className="sr-only"> con datos ficticios</span>
            </span>}
          </div>
          {organization && <div className="top-controls">
            {state.organizations.length > 1 && <label><span className="sr-only">Organización</span><Select value={organization.id} onChange={(event) => navigate(href(section, { organizationId: event.target.value, companyId: undefined }))}>
              {state.organizations.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </Select></label>}
            {company && <label className="with-icon"><Building2 size={16} aria-hidden="true" /><span className="sr-only">Empresa</span>
              <Select value={company?.id ?? ""} onChange={(event) => navigate(href(section, { companyId: event.target.value || undefined }, scopeQuery))}>
                <option value="">Todas las empresas</option>
                {state.companies.filter((entry) => entry.status === "active" || entry.id === company?.id).map((entry) =>
                  <option key={entry.id} value={entry.id}>{companyName(entry)}</option>)}
              </Select>
            </label>}
            {company && section!=="cuentas" && section!=="datos" && section!=="cartera" && !(section==="documentacion"&&purpose==="cuentas") && <label className="with-icon"><CalendarDays size={16} aria-hidden="true" /><span className="sr-only">Período</span>
              <Select value={month} onChange={(event) => event.target.value === "otro" ? setMonthPicker(true) : navigate(href(section, { month: event.target.value }, scopeQuery))}>
                {months.map((item) => <option value={item} key={item}>{monthLabel(item, locale)}</option>)}<option value="otro">Otro período…</option>
              </Select>
            </label>}
          </div>}
          {mode === "demo" && tourCompany && tourStep === null && <TourEntry selection={sample} />}
          {mode === "auth" && <button type="button" className="tour-entry workspace-guide-entry" aria-haspopup="dialog" onClick={openGuide}>
            <Compass size={17} aria-hidden="true" /> Guía de Sofía
          </button>}
        </header>
        <main id="contenido" className="workspace-main" tabIndex={-1}>
          {mode === "demo" && tourCompany && tourStep !== null && <WorkspaceTour
            step={tourStep} sample={sample} current={selection} section={section} continuing={continuing} portable={portable}
            companyName={companyName(tourCompany)} taskTitle={tourTask?.title ?? "la tarea de ejemplo"} sampleSelected={sampleSelected}
            editable={canEdit && sampleSelected && period?.status === "open" && company?.status === "active"}
            close={navigate}
          />}
          {message && <div role="status" className={clsx("notice notice-success", "workspace-feedback")}>{message}<button type="button" className="icon-button" aria-label="Descartar mensaje" onClick={() => setMessage("")}><X size={16} /></button></div>}
          <MonthWorkflow section={activeSection}/>
          {view}
        </main>
      </div>
    </div>
    {mode === "auth" && guideOpen && <WorkspaceGuide {...guideProps} close={() => setGuideOpen(false)} restoreFocus={() => guideTrigger.current?.focus()} />}
    {monthPicker && <Modal title="Seleccionar período" description="Elegí el mes contable que querés consultar." close={() => setMonthPicker(false)}>
      <form onSubmit={(event) => {
        event.preventDefault();
        const parsed = monthSchema.safeParse(new FormData(event.currentTarget).get("month"));
        if (parsed.success) {
          setMonthPicker(false);
          navigate(href(section, { month: parsed.data }, scopeQuery));
        }
      }}>
        <Field label="Mes y año"><Input name="month" type="month" min="2000-01" max="2099-12" defaultValue={month} required /></Field>
        <div className="form-actions"><button className="button button-primary" type="submit">Aplicar período</button></div>
      </form>
    </Modal>}
  </WorkspaceContext.Provider>;
}
