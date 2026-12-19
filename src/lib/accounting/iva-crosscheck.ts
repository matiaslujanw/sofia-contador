import {z} from 'zod';
import {cents,decimalFromCents} from '@/lib/workspace/format';
import {decimalValue,fullDate,suggestMapping,type SourceTable,type ColumnMapping,type DecimalFormat} from '@/lib/imports';
export const crossSlots=['bookPurchases','bookSales','received','issued'] as const;
export type CrossSlot=typeof crossSlots[number];
export const slotLabels:Record<CrossSlot,string>={bookPurchases:'Libro IVA · compras',bookSales:'Libro IVA · ventas',received:'Comprobantes recibidos',issued:'Comprobantes emitidos'};
export const crossFields=[['date','Fecha de emisión',true],['period','Período de registro',false],['type','Tipo de comprobante',true],['point','Punto de venta',true],['number','Número',true],['party','Código de contraparte',true],['currency','Moneda',true],['fx','Tipo de cambio',false],['net','Neto gravado',true],['vat','IVA informado',true],['total','Total',true],['rates','Alícuotas (%) separadas por |',false],['rateVat','IVA por alícuota (21=21,00|10,5=10,50)',false],['deductible','Crédito fiscal computado',false],['status','Estado (normal/anulado/NC total/aduana)',false]] as const;
const text=z.string().max(100),amount=/^-?\d{1,16}\.\d{2}$/;
export const crossRowSchema=z.object({line:z.number().int().positive(),date:text,period:text,type:text,point:text,number:text,party:text,currency:text,fx:text,net:text,vat:text,total:text,rates:z.array(text).max(10),rateVat:z.record(text,text),deductible:text,status:text,errors:z.array(z.string().max(350)).max(50)});
export type CrossRow=z.infer<typeof crossRowSchema>;
export const crossSourceSchema=z.object({hash:z.string().regex(/^[a-f0-9]{64}$/).nullable(),documentId:z.uuid().nullable(),confirmed:z.boolean(),empty:z.boolean(),rows:z.array(crossRowSchema).max(1000)}).refine(s=>s.empty?s.rows.length===0:s.rows.length>0,'Listado vacío o filas incompatibles.').refine(s=>new Set(s.rows.map(r=>r.line)).size===s.rows.length,'Filas repetidas en el respaldo.');
export type CrossSource=z.infer<typeof crossSourceSchema>;
export type CrossSources=Partial<Record<CrossSlot,CrossSource>>;
export const formatCrossAmount=(value:bigint)=>{const [whole,decimals]=decimalFromCents(value).split('.');return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g,'.')},${decimals}`;};
export const clientCodeSchema=z.string().trim().min(1).max(50).regex(/^[A-Za-zÁÉÍÓÚÑáéíóúñ][A-Za-zÁÉÍÓÚÑáéíóúñ0-9 _-]*$/,'Usá un código, por ejemplo Cliente A.');
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/[_\s.]+/g,' ');
const aliases:Record<string,string[]>={date:['fecha','fecha emision'],period:['periodo','periodo registro'],type:['tipo','tipo de comprobante'],point:['punto de venta','punto venta'],number:['numero','numero desde','numero de comprobante'],party:['codigo contraparte','contraparte codigo','nro doc emisor','nro doc receptor'],currency:['moneda'],fx:['tipo cambio','tipo de cambio','cotizacion'],net:['neto','neto gravado','neto gravado total'],vat:['iva','iva total','imp iva'],total:['importe total','imp total','total'],rates:['alicuotas','alicuota'],rateVat:['iva por alicuota'],deductible:['credito fiscal computado','iva computable'],status:['estado']};
export function crossMapping(headers:string[]):ColumnMapping{const result:ColumnMapping=Object.fromEntries(crossFields.flatMap(([key])=>{const matches=headers.flatMap((h,i)=>normalize(h)===normalize(key)||(aliases[key]??[]).includes(normalize(h))?[i]:[]);return matches.length===1?[[key,matches[0]]]:[];}));const hints=suggestMapping('purchases',headers);if(result.vat===undefined&&hints.vat===-1)result.vat=-1;if(result.net===undefined&&hints.taxable===-1)result.net=-1;return result;}
const rateCode=(value:string)=>{const n=value.trim().replace('%','').replace(',','.');if(!/^\d{1,3}(?:\.\d{1,4})?$/.test(n)||Number(n)>100)throw new Error('Alícuota inválida.');return String(Number(n));};
const direction=(s:CrossSlot)=>s==='bookPurchases'||s==='received'?'purchase':'sale';
export function normalizeCrossTable(table:SourceTable,slot:CrossSlot,month:string,mapping:ColumnMapping,decimal:DecimalFormat='auto'):CrossRow[]{
 if(table.rows.length>1000)throw new Error('Este control admite hasta 1.000 filas por listado; no se cargó ni recortó el archivo.');
 if(table.owner_cuit)throw new Error('Usá una copia anonimizada: reemplazá también el CUIT del encabezado por un código.');
 if(table.source==='arca'&&slot.startsWith('book'))throw new Error('Mis Comprobantes no es el Libro IVA Digital. Cargá el Libro exportado y usá esta descarga en emitidos o recibidos.');
 if(table.direction&&table.direction!==(direction(slot)==='purchase'?'purchases':'sales'))throw new Error('El archivo corresponde al otro circuito de compras/ventas. Elegí el listado correcto.');
 const hints=suggestMapping(direction(slot)==='purchase'?'purchases':'sales',table.headers);
 return table.rows.map(row=>{const errors:string[]=[],pick=(key:string)=>mapping[key]===undefined?'':(row.cells[mapping[key]]??'').trim(),num=(key:string,scale=2,required=false)=>{const v=pick(key);if(!v){if(required)errors.push(`${key}: falta importe o columna.`);return '';}try{return decimalValue(v,decimal,scale,!!row.numericCells?.includes(mapping[key]));}catch(e){errors.push(`${key}: ${(e as Error).message}`);return '';}};
  if(row.invalidCells?.length)errors.push('Hay fórmulas o celdas inválidas: convertí la copia a valores y volvé a cargarla.');
  const numericId=(key:string,width:number)=>{const v=pick(key).match(/^\d+/)?.[0]??'';if(!/^\d+$/.test(pick(key))||v.length>width){errors.push(`${key}: usá un código numérico de hasta ${width} posiciones.`);return '';}return v.replace(/^0+(?=\d)/,'');};
  const typeMatch=pick('type').match(/^(\d{1,3})(?:\s*[- ]|$)/),type=typeMatch?typeMatch[1].padStart(3,'0'):'';
  if(!type)errors.push('type: falta código numérico del tipo de comprobante.');
  if(row.numericCells?.includes(mapping.number)&&pick('number').length>15)errors.push('Número largo como celda numérica: volvé a exportarlo como texto para evitar pérdida de precisión.');
  const date=fullDate(pick('date'))??'';if(!date)errors.push('date: fecha inválida o columna sin asignar.');
  const party=pick('party').normalize('NFKC').replace(/\s+/g,' ').toUpperCase();if(!party)errors.push('party: falta código de contraparte.');if(/^\d{7,11}$/.test(party.replace(/\D/g,'')))throw new Error('El archivo contiene identificadores personales: reemplazá CUIT/DNI por códigos iguales en ambos listados antes de cargarlo.');
  let rates:string[]=[],rateVat:Record<string,string>={};try{if(pick('rates'))rates=pick('rates').split(/[|/]/).map(rateCode);if(pick('rateVat'))for(const part of pick('rateVat').split('|')){const [rate,value,...extra]=part.split('=');if(value===undefined||extra.length)throw new Error('Usá alícuota=importe, separadas por |.');const key=rateCode(rate);if(key in rateVat)throw new Error('Alícuota repetida en el desglose.');rateVat[key]=decimalValue(value,decimal,2,false);}
   if(!pick('rateVat'))for(const [key,column]of Object.entries(hints).filter(([k])=>k.startsWith('vat_rate_'))){const value=(row.cells[column]??'').trim();if(!value)continue;const n=decimalValue(value,decimal,2,!!row.numericCells?.includes(column));if(cents(n)!==0n||key==='vat_rate_0')rateVat[rateCode(key.slice(9).replace('_','.'))]=n;}
   if(!rates.length)rates=Object.keys(rateVat);rates=[...new Set(rates)].sort((a,b)=>Number(a)-Number(b));
  }catch(e){errors.push(`rates: ${(e as Error).message}`);}
  const componentTotal=(key:'net'|'vat')=>{if(mapping[key]!==-1)return num(key,2,true);try{const prefix=key==='net'?'taxable_rate_':'vat_rate_',values=Object.entries(hints).filter(([k])=>k.startsWith(prefix)).map(([,column])=>{const raw=(row.cells[column]??'').trim();return raw?decimalValue(raw,decimal,2,!!row.numericCells?.includes(column)):null;}).filter(v=>v!==null);if(!values.length)throw new Error('Faltan componentes informados por alícuota.');const sum=decimalFromCents(values.reduce((s,v)=>s+cents(v),0n)),aggregate=hints[key==='net'?'taxable':'vat'];if(aggregate!==undefined&&aggregate>=0&&row.cells[aggregate]?.trim()&&cents(decimalValue(row.cells[aggregate],decimal,2,!!row.numericCells?.includes(aggregate)))!==cents(sum))errors.push(`${key}: el total declarado contradice la suma por alícuota. Revisá el original.`);return sum;}catch(e){errors.push(`${key}: ${(e as Error).message}`);return '';}};
  const vat=componentTotal('vat');if(rates.length===1&&!Object.keys(rateVat).length&&amount.test(vat))rateVat={[rates[0]]:vat};
  return crossRowSchema.parse({line:row.row,date,period:pick('period')||month,type,point:numericId('point',5),number:numericId('number',20),party,currency:({'PES':'ARS','DOL':'USD','$':'ARS'} as Record<string,string>)[pick('currency').toUpperCase()]??pick('currency').toUpperCase(),fx:pick('fx')?num('fx',6):(['ARS','PES','$'].includes(pick('currency').toUpperCase())?'1.000000':''),net:componentTotal('net'),vat,total:num('total',2,true),rates,rateVat,deductible:num('deductible'),status:normalize(pick('status'))||'normal',errors});
 });
}
export const crossCategories={matched:'Coinciden',rounding:'Redondeo menor',bookOnly:'Solo en Libro IVA',receiptsOnly:'Solo en comprobantes',duplicate:'Duplicados',different:'Diferencias',review:'Revisión especial',invalid:'Datos incompletos'} as const;
export type CrossCategory=keyof typeof crossCategories;
export type CrossGroup={key:string;category:CrossCategory;book:CrossRow[];receipts:CrossRow[];direction:'purchase'|'sale';reasons:string[];action:string};
const abs=(n:bigint)=>n<0n?-n:n;
function identity(r:CrossRow){return JSON.stringify([r.type,r.point,r.number,r.party]);}
function rowErrors(r:CrossRow){return [...r.errors,...(!r.date||!fullDate(r.date)?['Fecha sin validar.']:[]),...(!/^\d{3}$/.test(r.type)||!/^\d{1,5}$/.test(r.point)||!/^\d{1,20}$/.test(r.number)||/^0+$/.test(r.number)||!r.party?['Identidad incompleta.']:[]),...(['net','vat','total'] as const).filter(k=>!amount.test(r[k])).map(k=>`${k}: importe sin validar.`),...(!/^[A-Z]{3}$/.test(r.currency)?['Moneda sin definir.']:[]),...(!/^\d{4}-(0[1-9]|1[0-2])$/.test(r.period)?['Período de registro inválido.']:[]),...(r.currency==='ARS'&&r.fx!=='1.000000'?['ARS: revisá el tipo de cambio.']:[])];}
function special(r:CrossRow,month:string,purchase:boolean){const out:string[]=[];
 if(r.period!==month||r.date.slice(0,7)!==month)out.push(`Emisión ${r.date}, registro ${r.period}: revisar imputación entre períodos.`);
 if(!['normal','vigente','activo'].includes(r.status))out.push(`Estado ${r.status}: verificar anulación, nota de crédito total o respaldo aduanero; no eliminar automáticamente.`);
 if(['066','067'].includes(r.type))out.push('Despacho/importación: verificar identificador aduanero y diseño específico, sin tratarlo como factura ordinaria.');
 if(!['001','002','003','006','007','008','011','012','013','201','202','203','206','207','208','211','212','213'].includes(r.type))out.push('Tipo especial: requiere verificar el diseño del comprobante.');
 if(['003','008','013','203','208','213'].includes(r.type)&&(['net','vat','total'] as const).some(k=>amount.test(r[k])&&cents(r[k])>0n))out.push('Nota de crédito con signo positivo: revisar la convención de la fuente; no se cambió el original.');
 if(purchase&&['006','007','008','011','012','013'].includes(r.type)&&((amount.test(r.deductible)&&cents(r.deductible)!==0n)||(amount.test(r.vat)&&cents(r.vat)!==0n)))out.push('Compra B/C con IVA o crédito informado: revisar que no se compute crédito fiscal improcedente.');
 if(r.currency!=='ARS'&&(!/^\d{1,16}\.\d{6}$/.test(r.fx)||BigInt(r.fx.replace('.',''))<=0n))out.push('Moneda extranjera: falta tipo de cambio válido; no se convirtió el importe.');
 if(!r.rates.length)out.push('Falta alícuota informada; no se infiere dividiendo IVA por neto.');
 if(r.rates.some(v=>!['0','10.5','21','27'].includes(v)))out.push('Alícuota distinta de las habituales del control: verificar tratamiento, sin declararla inválida por sí sola.');
 if(r.rates.length>1&&!r.rates.every(rate=>amount.test(r.rateVat[rate]??'')))out.push('IVA mixto: falta el importe de IVA discriminado por alícuota.');
 if(Object.keys(r.rateVat).length&&amount.test(r.vat)){if(Object.entries(r.rateVat).some(([rate,value])=>!r.rates.includes(rate)||!amount.test(value)))out.push('Desglose de IVA incompatible con las alícuotas informadas.');else if(abs(Object.values(r.rateVat).reduce((s,v)=>s+cents(v),0n)-cents(r.vat))>1n)out.push('La suma del IVA por alícuota difiere del IVA total.');}
 return out;
}
export function compareIvaSources(sources:CrossSources,month:string){
 const pending=crossSlots.filter(s=>!sources[s]?.confirmed),groups:CrossGroup[]=[],sourceIssues:string[]=[];
 for(const [a,b]of [['bookPurchases','received'],['bookSales','issued']] as const)if(sources[a]?.hash&&sources[a]?.hash===sources[b]?.hash)sourceIssues.push(`${slotLabels[a]} y ${slotLabels[b]} son el mismo archivo: verificá que provengan de dos fuentes independientes.`);
 const totals=crossSlots.flatMap(slot=>{const source=sources[slot];if(!source)return [];if(source.empty)return [{slot,currency:'SIN REGISTROS',count:0,net:{value:0n,unknown:0},vat:{value:0n,unknown:0},total:{value:0n,unknown:0}}];const currencies=[...new Set(source.rows.map(r=>r.currency||'SIN DEFINIR'))];return currencies.map(currency=>{const rows=source.rows.filter(r=>(r.currency||'SIN DEFINIR')===currency);return {slot,currency,count:rows.length,...Object.fromEntries((['net','vat','total'] as const).map(field=>[field,{value:rows.reduce((s,r)=>s+(amount.test(r[field])?cents(r[field]):0n),0n),unknown:rows.filter(r=>!amount.test(r[field])).length}]))} as {slot:CrossSlot;currency:string;count:number;net:{value:bigint;unknown:number};vat:{value:bigint;unknown:number};total:{value:bigint;unknown:number}};});});
 if(pending.length)return {pending,groups,totals,sourceIssues,counts:Object.fromEntries(Object.keys(crossCategories).map(k=>[k,0])) as Record<CrossCategory,number>,ready:false};
 for(const [bookSlot,receiptsSlot]of [['bookPurchases','received'],['bookSales','issued']] as const){const index=new Map<string,{book:CrossRow[];receipts:CrossRow[]}>();
  for(const [slot,side]of [[bookSlot,'book'],[receiptsSlot,'receipts']] as const)for(const r of sources[slot]!.rows){const key=r.type&&r.point&&r.number&&r.party?identity(r):`${slot}:fila:${r.line}`,g=index.get(key)??{book:[],receipts:[]};g[side].push(r);index.set(key,g);}
  for(const [key,{book,receipts}]of index){const rows=[...book,...receipts],errors=rows.flatMap(rowErrors),warnings=rows.flatMap(r=>special(r,month,direction(bookSlot)==='purchase'));let category:CrossCategory='matched',action='Sin diferencias detectadas en los campos informados. Revisar antes de presentar.',reasons:string[]=[];
   if(book.length>1||receipts.length>1){category='duplicate';reasons.push(`${book.length} fila(s) en Libro y ${receipts.length} en comprobantes para la misma identidad.`);action='Verificar el original; corregir o dar de baja únicamente la copia confirmada como duplicada, conservando trazabilidad.';}
   else if(errors.length){category='invalid';action='Completar columnas o corregir la copia de trabajo y volver a cargar; no se descartaron filas.';}
   else if(!book.length){category='receiptsOnly';action='Verificar respaldo y período; incorporar al Libro IVA si corresponde. No cargar nuevamente sin revisar su identidad.';}
   else if(!receipts.length){category='bookOnly';action='Pedir o localizar el comprobante y verificar si falta en la descarga; no darlo de baja solo por esta ausencia.';}
   else {const a=book[0],b=receipts[0],deltas=(['net','vat','total'] as const).map(field=>({field,value:cents(b[field])-cents(a[field])}));
    if(a.currency!==b.currency)reasons.push(`Monedas diferentes: ${a.currency} / ${b.currency}; no se comparan importes de distintas monedas.`);
    if(a.fx!==b.fx)reasons.push(`Tipo de cambio distinto: Libro ${a.fx||'pendiente'} / comprobante ${b.fx||'pendiente'}.`);
    if(a.date!==b.date)reasons.push(`Fecha distinta: ${a.date} / ${b.date}.`);
    if(JSON.stringify(a.rates)!==JSON.stringify(b.rates))reasons.push(`Alícuotas diferentes: ${a.rates.join(' / ')||'pendiente'} % / ${b.rates.join(' / ')||'pendiente'} %.`);
    if(a.currency===b.currency){for(const d of deltas.filter(d=>d.value!==0n))reasons.push(`${d.field}: comprobantes − Libro = ${formatCrossAmount(d.value)} ${a.currency}.`);for(const rate of new Set([...Object.keys(a.rateVat),...Object.keys(b.rateVat)])){const av=a.rateVat[rate],bv=b.rateVat[rate];if(amount.test(av??'')&&amount.test(bv??'')&&cents(bv)!==cents(av))reasons.push(`${abs(cents(bv)-cents(av))>1n?'IVA':'Redondeo IVA'} ${rate} %: Libro ${av} / comprobantes ${bv}.`);}}
    const material=a.currency!==b.currency||a.fx!==b.fx||a.date!==b.date||JSON.stringify(a.rates)!==JSON.stringify(b.rates)||deltas.some(d=>abs(d.value)>1n)||reasons.some(r=>r.startsWith('IVA '));
    if(material){category='different';action='Contrastar los originales y corregir importe, fecha, alícuota o cotización en la fuente que corresponda; no se modificaron valores.';}
    else if(warnings.length){category='review';action='Resolver el caso especial con su respaldo antes de considerar el comprobante conciliado.';}
    else if(deltas.some(d=>d.value!==0n)||reasons.some(r=>r.startsWith('Redondeo IVA'))){category='rounding';action='Revisar redondeo de hasta $0,01 por campo. Se conservan ambos importes, sin ajuste automático.';}
   }
   reasons=[...new Set([...reasons,...errors,...warnings])];groups.push({key:`${direction(bookSlot)}:${key}`,category,book,receipts,direction:direction(bookSlot),reasons,action});
  }
 }
 const counts=Object.fromEntries(Object.keys(crossCategories).map(k=>[k,groups.filter(g=>g.category===k).length])) as Record<CrossCategory,number>;
 return {pending,groups,totals,sourceIssues,counts,ready:sourceIssues.length===0&&groups.every(g=>g.category==='matched')};
}
export type CrossResult=ReturnType<typeof compareIvaSources>;
export function crossClientMessage(code:string,month:string,result:CrossResult){const requested=result.groups.filter(g=>g.category==='bookOnly'||g.category==='receiptsOnly');return `Hola. Estamos revisando el IVA de ${month} (${code}). Necesitamos confirmar y recibir el respaldo de los siguientes comprobantes que no coinciden entre el Libro y el listado:\n${requested.length?requested.map(g=>{const r=g.book[0]??g.receipts[0];return `• ${g.direction==='purchase'?'Compra':'Venta'} ${r.type} ${r.point}-${r.number}, contraparte ${r.party}, fecha ${r.date}: ${crossCategories[g.category]}.`;}).join('\n'):'No hay comprobantes faltantes identificados entre ambos listados.'}\nSi fueron anulados, corregidos con una nota de crédito o registrados en otro período, indicá cuál y adjuntá el respaldo. Gracias.`;}
