import {expect,test} from 'vitest';
import {parseXubioReport,type AuditResult} from './xubio-audit';
import {verifyBatchImport,batchReceipt,readBatchReceipt} from './batch-confirmation';
import {vigiaAcceptanceFixture} from './acceptance.fixture';
const report=parseXubioReport('diario',{headers:['Fecha','Documento','Cuenta','Debe','Haber'],rows:[{row:2,cells:['2026-10-05','Asiento 1','Gastos','100.00','0.00']},{row:3,cells:['2026-10-05','Asiento 1','Banco','0.00','100.00']}]},'diario.csv','a'.repeat(64));
test('una descarga no confirma importación: requiere coincidencias únicas y cantidades/totales antes-después',async()=>{
 const audit={ready:true,findings:[{candidate:{id:'uno'},status:'matched'}],groups:[],issues:[]} as unknown as AuditResult,stats={beforeCount:0,beforeDebit:'0.00',batchCount:1,batchDebit:'100.00'},after=verifyBatchImport(['uno'],stats,report,audit);expect(after).toEqual({afterCount:1,afterDebit:'100.00'});
 expect(()=>verifyBatchImport(['otro'],stats,report,audit)).toThrow('coincidencia');expect(()=>verifyBatchImport(['uno'],{...stats,batchDebit:'99.99'},report,audit)).toThrow('cantidad o total');expect(()=>verifyBatchImport(['uno'],{...stats,beforeCount:1},report,audit)).toThrow('cantidad o total');expect(()=>verifyBatchImport(['uno'],stats,report,{...audit,ready:false})).toThrow('auditoría');
 const f=vigiaAcceptanceFixture(),file=await batchReceipt(f.company,f.month,'xubio-asientos-2026-10-aaaaaaaaaaaaaaaa.xls','b'.repeat(64),report,stats,after,'f'.repeat(64));expect((await readBatchReceipt(file,f.company,f.month)).state).toBe('import-confirmed-by-reviewed-diario');await expect(readBatchReceipt(file,f.state.companies[1],f.month)).rejects.toThrow('empresa');
});
