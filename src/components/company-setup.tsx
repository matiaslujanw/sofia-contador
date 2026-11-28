"use client";
import {useEffect,useEffectEvent,useState} from 'react';
import {z} from 'zod';
import Link from 'next/link';
import {companySetupName,defaultSetup,partySchema,readSetup,setupFile,setupSchema,type CompanySetup} from '@/lib/accounting/company-setup';
import {newestWork} from '@/lib/accounting/work-archive';
import {readSource} from '@/lib/imports';
import {worksheetCsv} from '@/lib/workspace/monthly-control';
import {downloadBook} from './workspace-book';
import {useWorkspace} from './workspace-context';
import {CompanyRequired} from './workspace-operations';
import {Badge,Field,Heading,Input,SectionHeading} from './workspace-ui';

export function CompanySetupPage(){
 const {state,company,canEdit,upload,currentDocuments,readDocument,href}=useWorkspace();
 const [setup,setSetup]=useState<CompanySetup>(defaultSetup),[baseId,setBaseId]=useState<string|null|undefined>(),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [editing,setEditing]=useState<string|null>(null);
 async function recover(){if(!company)return;setBusy(true);setError('');try{const doc=newestWork(await currentDocuments(true),companySetupName);setSetup(doc?await readSetup(await readDocument(doc),company):structuredClone(defaultSetup));setBaseId(doc?.id??null);setDirty(false);setEditing(null);}catch(e){setBaseId(undefined);setError(e instanceof Error?e.message:'No se pudo recuperar la configuración.');}finally{setBusy(false);}}
 const recoverOnMount=useEffectEvent(recover);
 useEffect(()=>{const timer=setTimeout(()=>void recoverOnMount(),0);return()=>clearTimeout(timer);},[]);
 if(!company)return <><Heading title="Configuración de empresa"/><CompanyRequired/></>;
 const editable=canEdit&&company.status==='active'&&!busy&&baseId!==undefined;
 function change(next:CompanySetup){setSetup(next);setDirty(true);setNotice('');}
 return <>
 <Heading title="Configuración de empresa" description={`${company.trade_name||company.legal_name} · Datos permanentes, independientes del mes`}/>
 {error&&<p className="notice notice-error" role="alert">{error}</p>}{notice&&<p className="notice notice-success" role="status">{notice}</p>}
 {!state.periods.some(p=>p.company_id===company.id&&p.status==='open')&&<p className="notice notice-warning">Para archivar esta configuración necesitás iniciar el primer período de respaldo de la empresa. La configuración se conservará entre meses. <Link className="text-button" href={href('cierre')}>Iniciar período</Link></p>}
 {dirty&&<p className="notice notice-warning">Hay cambios sin guardar en la configuración.</p>}
 <section className="panel"><SectionHeading title="Plan de cuentas" subtitle="Se importa una vez por empresa y se modifica cuando sea necesario."/><p className="mb-3">{state.accounts.filter(a=>a.company_id===company.id&&a.status==='active').length} cuentas activas</p><Link className="button button-secondary" href={href('cuentas')}>Ver o modificar plan de cuentas</Link></section>
 <section className="panel"><SectionHeading title="Impuestos y jurisdicción" subtitle="Tucumán · régimen local. No se asignan alícuotas automáticamente."/>
 <div className="heading-actions mb-3">{(['iva','iibb','tem'] as const).map(t=><label className="check-field" key={t}><input type="checkbox" checked={setup[t]} disabled={!editable} onChange={e=>change({...setup,[t]:e.target.checked})}/>{t==='iibb'?'IIBB Tucumán':t.toUpperCase()}</label>)}</div>
 <Field label="Municipio de TEM"><Input value={setup.municipality} maxLength={120} disabled={!editable} placeholder="Indicar el municipio que corresponde" onChange={e=>change({...setup,municipality:e.target.value})}/></Field>
 </section>
 <section className="panel"><SectionHeading title="Clientes y proveedores permanentes" subtitle="Un registro por CUIT, con posibilidad de ser cliente y proveedor. Los saldos se calculan desde sus operaciones."/>
 <form className="form-grid mb-3" key={editing??'new'} onSubmit={e=>{e.preventDefault();setError('');try{const data=new FormData(e.currentTarget),cuit=String(data.get('cuit')).replace(/[\s-]/g,'');const next=partySchema.parse({cuit,name:String(data.get('name')),customer:data.get('customer')==='on',supplier:data.get('supplier')==='on',active:setup.parties.find(p=>p.cuit===editing)?.active??true});if(!editing&&setup.parties.some(p=>p.cuit===cuit))throw new Error('Ya existe ese CUIT. Editá el registro existente.');change(setupSchema.parse({...setup,parties:[...setup.parties.filter(p=>p.cuit!==editing),next]}));setEditing(null);e.currentTarget.reset();}catch(reason){setError(reason instanceof z.ZodError?reason.issues[0].message:reason instanceof Error?reason.message:'Revisá los datos de la contraparte.');}}}>
 <Field label="CUIT de cliente o proveedor"><Input name="cuit" required disabled={!editable||!!editing} defaultValue={editing??''}/>{editing&&<input type="hidden" name="cuit" value={editing}/>}</Field>
 <Field label="Razón social de cliente o proveedor"><Input name="name" required maxLength={180} disabled={!editable} defaultValue={setup.parties.find(p=>p.cuit===editing)?.name??''}/></Field>
 <label className="check-field"><input name="customer" type="checkbox" disabled={!editable} defaultChecked={setup.parties.find(p=>p.cuit===editing)?.customer}/>Cliente</label>
 <label className="check-field"><input name="supplier" type="checkbox" disabled={!editable} defaultChecked={setup.parties.find(p=>p.cuit===editing)?.supplier}/>Proveedor</label>
 <div className="heading-actions"><button className="button button-secondary" disabled={!editable} type="submit">{editing?'Aplicar edición':'Agregar al directorio'}</button>{editing&&<button type="button" className="text-button" onClick={()=>setEditing(null)}>Cancelar edición</button>}</div>
 </form>
 <details className="mb-3"><summary>Importar o exportar directorio</summary><p className="muted mt-3">Planilla con columnas CUIT, Nombre, Cliente y Proveedor (Sí/No). Agrega CUIT nuevos; los existentes se editan sin sobrescribirlos por importación.</p><div className="heading-actions mt-3"><button type="button" className="button button-secondary" onClick={()=>downloadBook(worksheetCsv([['CUIT','Nombre','Cliente','Proveedor'],...setup.parties.map(p=>[p.cuit,p.name,p.customer?'Sí':'No',p.supplier?'Sí':'No'])]),'directorio-clientes-proveedores.csv')}>Exportar directorio / modelo</button><Field label="Importar directorio"><Input type="file" accept=".csv,.xlsx,.xls" disabled={!editable} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setError('');setBusy(true);try{const table=await readSource(await file.arrayBuffer(),file.name);if(JSON.stringify(table.headers)!==JSON.stringify(['CUIT','Nombre','Cliente','Proveedor']))throw new Error('Usá las columnas del modelo descargable.');const yes=(v:string)=>{if(!['Sí','Si','No'].includes(v))throw new Error('Cliente y Proveedor deben indicar Sí o No.');return v!=='No';};const rows=table.rows.map(r=>partySchema.parse({cuit:r.cells[0].replace(/[\s-]/g,''),name:r.cells[1],customer:yes(r.cells[2]),supplier:yes(r.cells[3]),active:true}));if(new Set(rows.map(p=>p.cuit)).size!==rows.length)throw new Error('Hay CUIT repetidos en el archivo.');change(setupSchema.parse({...setup,parties:[...setup.parties,...rows.filter(p=>!setup.parties.some(existing=>existing.cuit===p.cuit))]}));}catch(reason){setError(reason instanceof Error?reason.message:'No se pudo importar.');}finally{setBusy(false);e.target.value='';}}}/></Field></div></details>
 <div className="table-wrap"><table aria-label="Directorio permanente"><thead><tr><th>CUIT</th><th>Nombre</th><th>Roles</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{setup.parties.map(p=><tr key={p.cuit}><td>{p.cuit}</td><td>{p.name}</td><td>{[p.customer?'Cliente':'',p.supplier?'Proveedor':''].filter(Boolean).join(' / ')}</td><td><Badge>{p.active?'Activo':'Inactivo'}</Badge></td><td>{editable&&<><button className="text-button" type="button" onClick={()=>setEditing(p.cuit)}>Editar {p.name}</button><button className="text-button" type="button" onClick={()=>change({...setup,parties:setup.parties.map(x=>x.cuit===p.cuit?{...x,active:!x.active}:x)})}>{p.active?'Inactivar':'Activar'}</button></>}</td></tr>)}</tbody></table></div>
 <Link className="text-button mt-3" href={href('contabilidad',{}, {tipo:'current'})}>Ver saldos iniciales y cuentas corrientes</Link>
 </section>
 <div className="heading-actions"><button className="button button-primary" type="button" disabled={!editable||!dirty||!!editing} onClick={async()=>{setBusy(true);setError('');try{if((newestWork(await currentDocuments(true),companySetupName)?.id??null)!==baseId)throw new Error('Otra persona guardó una configuración nueva. Recuperala antes de continuar.');const saved=await upload('Papeles de trabajo',setupFile(company,setup),{companyWide:true});setBaseId(saved.id);setDirty(false);setNotice('Configuración permanente guardada para esta empresa.');}catch(e){setError(e instanceof Error?e.message:'No se pudo guardar.');}finally{setBusy(false);}}}>{busy?'Procesando…':'Guardar configuración permanente'}</button><button className="button button-secondary" type="button" disabled={busy} onClick={()=>{if(!dirty||window.confirm('Se descartarán los cambios sin guardar. ¿Continuar?'))void recover();}}>Recuperar configuración guardada</button></div>
 </>;
}
