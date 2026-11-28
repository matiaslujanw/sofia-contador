import {expect,test} from 'vitest';
import {utils,write} from 'xlsx';
import {readSource,suggestMapping,previewImport} from './index';

async function workbook(rows:(string|number)[][]){const book=utils.book_new();utils.book_append_sheet(book,utils.aoa_to_sheet(rows),'Datos');return readSource(write(book,{type:'array',bookType:'xlsx',compression:true}),'sintetico.xlsx');}

test('Xubio conserva códigos y nombres; deriva rubro de Categoría y alerta por códigos faltantes',async()=>{
 const rows=[['Código','Nombre','Rama','Categoría','CBU','Tipo de Cuenta','Banco Asociado','Activo'],['01','Caja de prueba','Sin rama','Activo Corriente > Caja','','Cuenta Corriente','','Si'],['','Comisiones sintéticas','Sin rama','Egresos > Gastos bancarios','','','','No'],['02','Costo de prueba','Sin rama','Egresos > Costo de los Bienes Vendidos y servicios Prestados','','','','Si']];
 const table=await workbook(rows),preview=previewImport('accounts',table,suggestMapping('accounts',table.headers),{month:'2026-10'});
 expect(preview.issues.filter(i=>i.severity==='error')).toEqual([]);
 expect(preview.issues.filter(i=>i.severity==='warning')).toHaveLength(1);
 expect(preview.accounts[0]).toMatchObject({code:'01',name:'Caja de prueba',kind:'asset',status:'active'});
 expect(preview.accounts[1]).toMatchObject({code:expect.stringMatching(/^SIN-CODIGO-[0-9a-f]{16}$/),kind:'expense',status:'inactive'});
 expect(preview.accounts[2].kind).toBe('cost');
 const again=await workbook([rows[0],rows[2]]);
 expect(again.rows[0].cells[0]).toBe(preview.accounts[1].code);
});

test('ARCA reconoce título, CUIT propietario, tipos numéricos e IVA y bloquea dirección incorrecta',async()=>{
 const table=await workbook([
 ['Mis Comprobantes Recibidos - CUIT 30700000001'],
 ['Fecha','Tipo','Punto de Venta','Número Desde','Número Hasta','Nro. Doc. Emisor','Denominación Emisor','Tipo Cambio','Moneda','Neto Gravado Total','Neto No Gravado','Op. Exentas','Otros Tributos','Total IVA','IVA 21%','Imp. Total'],
 ['05/10/2026','1 - Factura A',1,10,10,'30711111111','Proveedor sintético',1,'$',100,0,0,0,21,21,121],
 ]);
 expect(table).toMatchObject({source:'arca',owner_cuit:'30700000001',direction:'purchases'});
 const preview=previewImport('purchases',table,suggestMapping('purchases',table.headers),{month:'2026-10'});
 expect(preview.issues).toEqual([]);
 expect(preview.vouchers[0]).toMatchObject({receipt_type:'001',currency:'ARS',taxable:'100.00',vat:'21.00',total:'121.00',vat_breakdown:{'21':'21.00'}});
 expect(table.rows[0].row).toBe(3);
 const wrong=previewImport('sales',table,suggestMapping('sales',table.headers),{month:'2026-10'});
 expect(wrong.issues).toContainEqual(expect.objectContaining({field:'direction',severity:'error'}));
 expect(wrong.vouchers).toEqual([]);
});

test('ARCA suma importes de IVA 21 y 10,5 por fila cuando el archivo no trae total IVA',async()=>{
 const table=await workbook([
 ['Mis Comprobantes Recibidos - CUIT 30719990017'],
 ['Fecha','Tipo','Punto de Venta','Número Desde','Número Hasta','Nro. Doc. Emisor','Denominación Emisor','Tipo Cambio','Moneda','Neto Gravado Total','Neto No Gravado','Op. Exentas','Otros Tributos','IVA 21%','IVA al 10,5%','Imp. Total'],
 ['05/07/2026','1 - Factura A',1,101,101,'30711111111','Proveedor A',1,'$',100,0,0,0,21,0,121],
 ['06/07/2026','1 - Factura A',1,102,102,'30711111111','Proveedor A',1,'$',200,0,0,0,42,0,242],
 ['07/07/2026','1 - Factura A',1,103,103,'30711111111','Proveedor A',1,'$',100,0,0,0,0,10.5,110.5],
 ]);
 const mapping=suggestMapping('purchases',table.headers);expect(mapping.vat).toBe(-1);
 const result=previewImport('purchases',table,mapping,{month:'2026-07'});expect(result.issues).toEqual([]);expect(result.vouchers.map(v=>v.vat)).toEqual(['21.00','42.00','10.50']);expect(result.vouchers[2].vat_breakdown).toEqual({'21':'0.00','10.5':'10.50'});
 table.rows[2].cells[15]='110.52';const invalid=previewImport('purchases',table,mapping,{month:'2026-07'});expect(invalid.vouchers).toHaveLength(2);expect(invalid.issues).toContainEqual(expect.objectContaining({field:'total',message:expect.stringContaining('diferencia: 0.02')}));
});

test('una factura puede informar varias alícuotas y la suma no reemplaza un total IVA contradictorio',async()=>{
 const table=await workbook([
 ['Mis Comprobantes Recibidos - CUIT 30719990017'],
 ['Fecha','Tipo','Punto de Venta','Número Desde','Número Hasta','Nro. Doc. Emisor','Denominación Emisor','Tipo Cambio','Moneda','Neto Gravado Total','Neto No Gravado','Op. Exentas','Otros Tributos','IVA 21%','IVA 10,50%','Imp. Total','Imp. IVA'],
 ['05/07/2026','1 - Factura A',1,101,101,'30711111111','Proveedor A',1,'$',200,0,0,0,21,10.5,231.5,31.5],
 ]);
 const mapping=suggestMapping('purchases',table.headers);expect(mapping.vat).toBe(16);
 expect(previewImport('purchases',table,mapping,{month:'2026-07'}).vouchers[0].vat).toBe('31.50');
 const sum={...mapping,vat:-1};expect(previewImport('purchases',table,sum,{month:'2026-07'}).issues).toEqual([]);
 table.rows[0].cells[16]='21';expect(previewImport('purchases',table,sum,{month:'2026-07'}).issues).toContainEqual(expect.objectContaining({field:'vat',message:expect.stringContaining('IVA total informado')}));
 const noRates:Record<string,number>={...sum};delete noRates.vat_rate_21;delete noRates.vat_rate_10_5;expect(previewImport('purchases',table,noRates).issues).toContainEqual(expect.objectContaining({field:'vat',row:0,severity:'error'}));
});

test('suma las bases de 21 y 10,5 sin tomar únicamente el neto de IVA 21',async()=>{
 const table=await workbook([
 ['Mis Comprobantes Recibidos - CUIT 30719990017'],
 ['Fecha','Tipo','Punto de Venta','Número Desde','Número Hasta','Nro. Doc. Emisor','Denominación Emisor','Tipo Cambio','Moneda','Neto Gravado IVA 21%','Neto Gravado IVA 10,5%','Neto No Gravado','Op. Exentas','Otros Tributos','IVA 21%','IVA 10,5%','Imp. Total'],
 ['05/07/2026','1 - Factura A',1,101,101,'30711111111','Proveedor mixto',1,'$',100,100,0,0,0,21,10.5,231.5],
 ]),mapping=suggestMapping('purchases',table.headers);
 expect(mapping.taxable).toBe(-1);expect(mapping.vat).toBe(-1);
 const preview=previewImport('purchases',table,mapping,{month:'2026-07'});expect(preview.issues).toEqual([]);expect(preview.vouchers[0]).toMatchObject({taxable:'200.00',vat:'31.50',total:'231.50'});
});
