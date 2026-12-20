'use client';
import Link from 'next/link';
import {availableFeatures} from '@/lib/workspace/availability';
import type {Section} from '@/lib/workspace/routes';
import {useWorkspace} from './workspace-context';
export function MonthWorkflow({section}:{section:Section}){
 const {state,company,href}=useWorkspace();
 if(!company||!['inicio','preparacion','comprobantes','impuestos','fiscal','portal','contabilidad','exportar','cierre'].includes(section))return null;
 const book=availableFeatures(state).book,steps=[{id:'preparacion' as const,label:'Documentación',active:['preparacion','comprobantes'].includes(section)},{id:'impuestos' as const,label:'Impuestos',active:['impuestos','fiscal','portal'].includes(section)},...(book?[{id:'contabilidad' as const,label:'Contabilidad',active:section==='contabilidad'}]:[]),{id:'cierre' as const,label:book?'Revisión y exportación':'Revisión y cierre',active:['cierre','exportar'].includes(section)}];
 return <nav className="month-roadmap" aria-label="Recorrido del mes">{steps.map((step,i)=><Link key={step.id} className="roadmap-step" href={href(step.id,{},step.id==='contabilidad'?{tipo:'cash'}:undefined)} aria-current={step.active?'step':undefined}><span aria-hidden="true">{i+1}</span><strong>{step.label}</strong></Link>)}</nav>;
}
