'use client';
import Link from 'next/link';
import {useEffect,useEffectEvent,useState} from 'react';
import {companySetupName,defaultSetup,readSetup,type CompanySetup} from '@/lib/accounting/company-setup';
import {computeFiscal,fiscalName,fiscalSourceHash,loadFiscalBanks,readFiscal,type TaxName} from '@/lib/accounting/fiscal-work';
import {newestWork} from '@/lib/accounting/work-archive';
import {companyName,monthLabel} from '@/lib/workspace/format';
import {useWorkspace} from './workspace-context';
import {CompanyRequired,PeriodRequired} from './workspace-operations';
import {Badge,Heading,SectionHeading} from './workspace-ui';
const taxes:{name:TaxName;title:string;description:string;purpose:string;key:'iva'|'iibb'|'tem'}[]=[
 {name:'IVA',title:'IVA mensual',description:'Débito y crédito fiscal, saldos anteriores, retenciones, percepciones y controles para preparar la DDJJ.',purpose:'iva',key:'iva'},
 {name:'IIBB',title:'IIBB Tucumán',description:'Liquidación local con base, alícuota y pagos a cuenta revisados. Sin alícuotas supuestas.',purpose:'iibb',key:'iibb'},
 {name:'TEM',title:'TEM',description:'Liquidación municipal según municipio y parámetros vigentes de esta empresa.',purpose:'tem',key:'tem'},
];
export function CompanyTaxesPage(){
 const {state,company,period,month,locale,href,currentDocuments,readDocument}=useWorkspace();
 const [setup,setSetup]=useState<CompanySetup|null>(null),[status,setStatus]=useState('Recuperando configuración y papel…'),[error,setError]=useState('');
 async function recover(){if(!company||!period)return;try{const all=await currentDocuments(true),config=newestWork(all,companySetupName),settings=config?await readSetup(await readDocument(config),company):structuredClone(defaultSetup);const docs=all.filter(d=>d.period_id===period.id),saved=newestWork(docs,fiscalName(month));let label='Sin papel guardado';if(saved){const paper=await readFiscal(await readDocument(saved),company,month),banks=await loadFiscalBanks(docs,company,month,readDocument),hash=await fiscalSourceHash(state,company,month,settings,banks);label=paper.meta.sourceHash!==hash?'Fuentes modificadas · requiere nueva revisión':paper.meta.approved&&paper.meta.ready&&computeFiscal(state,company,month,settings,paper.input,banks).ready?'Papel revisado · presentación pendiente':'Borrador guardado';}setSetup(settings);setStatus(label);}catch(e){setError(e instanceof Error?e.message:'No se pudo recuperar el módulo impositivo.');setStatus('No se pudo verificar el papel');}}
 const recoverOnMount=useEffectEvent(recover);useEffect(()=>{const timer=setTimeout(()=>void recoverOnMount(),0);return()=>clearTimeout(timer);},[]);
 if(!company)return <><Heading title="Impuestos"/><CompanyRequired/></>;
 if(!period)return <><Heading title="Impuestos" description={companyName(company)}/><PeriodRequired/></>;
 return <>
 <Heading title="Impuestos" description={`${companyName(company)} · ${monthLabel(month,locale)}`} actions={<Link className="button button-secondary" href={href('datos')}>Configurar impuestos de la empresa</Link>}/>
 <p className="muted">Prepará los impuestos con las compras, ventas y resúmenes del mes. La configuración es permanente; cada período conserva su propio papel de trabajo.</p>
 {period.status==='closed'&&<p className="notice">Período cerrado: consulta disponible. Para modificarlo, reabrilo desde Checklist y cierre.</p>}
 {error&&<p className="notice notice-error" role="alert">{error}</p>}
 <section className="panel"><SectionHeading title="Papel de trabajo del mes" action={<Badge>{status}</Badge>}/><p className="muted">Guardar o revisar el papel no presenta una DDJJ ni registra su pago.</p><div className="heading-actions mt-3"><Link className="button button-secondary" href={href('preparacion')}>Cargar compras, ventas y banco</Link><Link className="button button-secondary" href={href('fiscal')}>Abrir papel impositivo completo</Link></div></section>
 <div className="study-grid" aria-label="Impuestos de la empresa">{taxes.map(t=>{const configured=setup?.[t.key];return <section className="panel" key={t.name}><SectionHeading title={t.title}/><p className="muted">{t.description}</p><p className="mt-3"><Badge tone={configured?'positive':'warning'}>{!setup?'Configuración sin verificar':configured?'Activo · revisar liquidación': 'Pendiente de configuración'}</Badge></p><Link className="button button-primary mt-3" href={configured?href('fiscal',{}, {tipo:t.purpose}):href('datos')}>{configured?`Abrir papel de ${t.name}`:`Configurar ${t.name}`}</Link></section>;})}</div>
 <section className="panel"><SectionHeading title="Control previo del Libro IVA"/><p className="muted">Compará el Libro con emitidos y recibidos: faltantes, duplicados, importes, alícuotas y redondeos, con acciones sugeridas.</p><Link className="button button-primary mt-3" href={href('impuestos',{}, {tipo:'control-iva'})}>Cruzar Libro IVA y comprobantes</Link></section>
 <section className="panel"><SectionHeading title="Preparación de la declaración"/><p className="muted">Después de revisar el IVA, prepará la documentación para ARCA. IIBB se presenta en Rentas Tucumán y TEM en el municipio correspondiente.</p><div className="heading-actions mt-3"><Link className="button button-secondary" href={href('portal')}>Archivos para Portal IVA</Link><Link className="text-button" href={href('calendario')}>Vencimientos de la empresa</Link></div></section>
 <details className="panel"><summary>Ayuda: ejemplo de IVA con datos ficticios</summary><p className="muted mt-3">Caso de consulta Cliente A, octubre de 2026. No se incorpora a esta empresa.</p><Link className="text-button" href={href('fiscal',{}, {tipo:'ejemplo-iva'})}>Ver ejemplo ficticio de IVA</Link></details>
 </>;
}
