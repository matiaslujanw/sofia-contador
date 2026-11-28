"use client";
import { useState } from "react";
import { cents, money } from "@/lib/workspace/format";
import { voucherTotalDifference } from '@/lib/workspace/voucher-totals';
import { voucherJournal } from "@/lib/accounting/engine";
import {accountProperties} from '@/lib/accounting/core/engine';
import { useWorkspace } from "./workspace-context";
import { ActionForm, Field, Modal, Select, Input } from "./workspace-ui";
import {AccountingActivation} from './accounting-activation';

export function VoucherJournal({close,initialVoucherId=''}:{close:()=>void;initialVoucherId?:string}) {
 const {state,company,period,mutate,canEdit,mode,download}=useWorkspace();
 const [voucherId,setVoucherId]=useState(initialVoucherId),[mapping,setMapping]=useState({control:'',vat:'',other:'',rounding:'',rounding_reason:''});
 if(!company||!period)return null;
 const accounts=state.accounts.filter(a=>a.company_id===company.id&&a.organization_id===company.organization_id&&a.status==='active'&&accountProperties(state,a).postable);
 const vouchers=state.vouchers.filter(v=>v.company_id===company.id&&v.period_id===period.id&&v.currency===company.currency&&v.review_status==='approved'&&v.account_id&&!(state.bookRecords??[]).some(r=>r.company_id===company.id&&r.payload.kind==='journal'&&r.payload.source_key===`voucher:${v.id}`));
 const voucher=vouchers.find(v=>v.id===voucherId),difference=voucher?voucherTotalDifference(voucher):0n;
 const enabled=state.accountingReady!==false&&(state.operatingVersion??(mode==='demo'?2:0))>=2&&canEdit&&period.status==='open';
 let proposal:ReturnType<typeof voucherJournal>|undefined,reason='Elegí un comprobante aprobado e imputado.';
 try{if(voucher){if(!accounts.some(a=>a.id===voucher.account_id))throw new Error('La cuenta imputada al comprobante es agrupadora, inactiva o no imputable. Volvé a Revisar y elegí una cuenta de detalle.');proposal=voucherJournal(voucher,mapping);reason='';}}catch(e){reason=e instanceof Error?e.message:'Revisá la propuesta.';}
 const field=(name:'control'|'vat'|'other'|'rounding',label:string)=><Field label={label}><Select value={mapping[name]} onChange={e=>setMapping({...mapping,[name]:e.target.value})} required><option value="">Elegí una cuenta</option>{accounts.map(a=><option value={a.id} key={a.id}>{a.code} · {a.name}</option>)}</Select></Field>;
 const doc=state.documents.find(d=>d.id===voucher?.document_id&&d.company_id===company.id);
 return <Modal title="Propuesta contable del comprobante" description="Revisá el respaldo, el IVA y las cuentas. La factura se reconoce a cuenta corriente; su cobro o pago se registra por separado." close={close}>
 <AccountingActivation/>
 {doc&&<button className="text-button mb-3" type="button" onClick={()=>void download(doc)}>Ver respaldo original</button>}
 <ActionForm close={close} label="Confirmar asiento balanceado" submit={async()=>{if(!enabled)throw new Error('Falta activar el libro y las propuestas en Supabase, o el período no admite registros.');if(!proposal)throw new Error(reason);await mutate({type:'book.save',periodId:period.id,values:proposal},'Asiento vinculado registrado.');}}>
 <Field label="Comprobante aprobado" span><Select value={voucherId} onChange={e=>setVoucherId(e.target.value)} required><option value="">Elegí un comprobante</option>{vouchers.map(v=><option value={v.id} key={v.id}>{v.direction==='sale'?'Venta':'Compra'} · {v.counterparty_name} · {v.receipt_number} · {v.total}</option>)}</Select></Field>
 {field('control',voucher?.direction==='sale'?'Clientes / créditos por ventas':'Proveedores / deudas comerciales')}
 {voucher&&cents(voucher.vat)!==0n&&field('vat',voucher.direction==='sale'?'IVA débito fiscal':'IVA crédito fiscal computable')}
 {voucher&&cents(voucher.other_taxes)!==0n&&field('other','Otros tributos · revisar desglose')}
 {difference!==0n&&<><p className="notice notice-warning field-wide">Redondeo original: {money(difference,voucher!.currency)}. Se conservan netos, IVA y total; elegí una cuenta y justificá la diferencia.</p>{field('rounding','Cuenta de redondeo')}<Field label="Criterio de redondeo" span><Input value={mapping.rounding_reason} onChange={e=>setMapping({...mapping,rounding_reason:e.target.value})} minLength={5} maxLength={500} required/></Field></>}
 {reason&&<p className="notice field-wide">{reason}</p>}
 {proposal?.kind==='journal'&&<div className="field-wide table-wrap" aria-label="Vista previa Debe y Haber"><table><thead><tr><th>Cuenta</th><th>Debe</th><th>Haber</th></tr></thead><tbody>{proposal.lines.map((l,i)=><tr key={i}><td>{accounts.find(a=>a.id===l.account_id)?.name??'Cuenta pendiente'}</td><td>{l.debit}</td><td>{l.credit}</td></tr>)}</tbody><tfoot><tr><th>Total balanceado</th><td>{money(proposal.lines.reduce((s,l)=>s+cents(l.debit),0n),proposal.currency)}</td><td>{money(proposal.lines.reduce((s,l)=>s+cents(l.credit),0n),proposal.currency)}</td></tr></tfoot></table></div>}
 <p className="muted field-wide">El IVA no computable se lleva a la cuenta de imputación. Para tributos con distintos destinos, discriminá el asiento antes de confirmarlo. No se generan pagos ni movimientos bancarios por registrar esta factura.</p>
 </ActionForm></Modal>;
}
