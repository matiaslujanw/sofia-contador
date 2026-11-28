import {beforeEach,expect,test,vi} from 'vitest';
import {confirmWorkspaceImport,mutateWorkspace,uploadWorkspaceDocument,listWorkspaceDocuments} from './actions';
import {readSource,suggestMapping} from '@/lib/imports';
const mocks=vi.hoisted(()=>({access:vi.fn(),invalidate:vi.fn(),upload:vi.fn(),remove:vi.fn(),rpc:vi.fn(),fail:false,existingPlan:false,existingVouchers:false,deletionJob:null as Record<string,unknown>|null,filters:[] as {table:string;column:string;value:unknown}[]}));
vi.mock('next/cache',()=>({revalidatePath:mocks.invalidate}));
vi.mock('@/lib/supabase/access',()=>({getWorkspaceAccess:mocks.access}));
vi.mock('./queries',()=>({loadWorkspace:vi.fn()}));
const companyId='10000000-0000-4000-8000-000000000010',periodId='10000000-0000-4000-8000-000000000100',org='10000000-0000-4000-8000-000000000001';
beforeEach(()=>{
 vi.clearAllMocks();mocks.fail=false;mocks.existingPlan=false;mocks.existingVouchers=false;mocks.deletionJob=null;mocks.filters=[];
 mocks.upload.mockResolvedValue({error:null});mocks.remove.mockResolvedValue({error:null});
 mocks.rpc.mockResolvedValue({data:{row_count:1,duplicate_count:0,reused:false},error:null});
 mocks.access.mockResolvedValue({mode:'auth',userId:'user',supabase:{rpc:mocks.rpc,storage:{from:()=>({upload:mocks.upload,remove:mocks.remove})},from:(table:string)=>{
  const query={select:()=>query,eq:(column:string,value:unknown)=>{mocks.filters.push({table,column,value});return query;},limit:()=>query,insert:()=>query,update:()=>query,order:()=>query,range:async()=>({data:[],error:null}),
   single:async()=>({data:table==='company_deletions'?mocks.deletionJob:table==='periods'?{id:periodId,company_id:companyId,organization_id:org,status:'open',month:'2026-11-01'}:{id:companyId},error:mocks.fail?{message:'synthetic failure'}:null}),
   maybeSingle:async()=>({data:mocks.existingVouchers&&table==='vouchers'?{id:'voucher'}:mocks.existingPlan&&table==='imports'?{row_count:1,duplicate_count:0}:null,error:null})};return query;
 }}});
});
function documentForm(){const form=new FormData();form.set('file',new File(['%PDF-1.4\n%%EOF'],'synthetic.pdf',{type:'application/pdf'}));form.set('context',JSON.stringify({companyId,periodId,category:'Extractos bancarios'}));return form;}
test('una subida confirmada invalida todas las pantallas del workspace antes de devolver éxito',async()=>{
 expect((await uploadWorkspaceDocument(documentForm())).ok).toBe(true);
 expect(mocks.upload).toHaveBeenCalledOnce();expect(mocks.invalidate).toHaveBeenCalledExactlyOnceWith('/[section]','page');
});
test('un cambio confirmado también refresca las pantallas visitadas; el fallo no anuncia guardado',async()=>{
 expect((await mutateWorkspace({type:'company.status',id:companyId,status:'active'})).ok).toBe(true);
 expect(mocks.invalidate).toHaveBeenCalledExactlyOnceWith('/[section]','page');
 mocks.invalidate.mockClear();mocks.fail=true;
 expect((await uploadWorkspaceDocument(documentForm())).ok).toBe(false);expect(mocks.invalidate).not.toHaveBeenCalled();
});
test('compras se confirma mediante RPC y después se invalidan las otras vistas',async()=>{
 const csv='date;receipt_type;point_of_sale;receipt_number;counterparty_cuit;counterparty_name;currency;exchange_rate;taxable;untaxed;exempt;vat;other_taxes;total\n2026-11-05;001;1;100;30711111111;Proveedor sintetico;ARS;1;100;0;0;21;0;121';
 const file=new File([csv],'compras-sinteticas.csv',{type:'text/csv'}),table=await readSource(await file.arrayBuffer(),file.name);
 const form=new FormData();form.set('file',file);form.set('context',JSON.stringify({companyId,periodId,kind:'purchases',mapping:suggestMapping('purchases',table.headers),decimal:'point'}));
 const result=await confirmWorkspaceImport(form);expect(result.ok).toBe(true);
 expect(mocks.rpc).toHaveBeenCalledWith('confirm_import',expect.objectContaining({target_period:periodId,import_kind:'purchase'}));
 expect(mocks.invalidate).toHaveBeenCalledExactlyOnceWith('/[section]','page');
});

test('el mismo plan se reconoce por empresa aunque el archivo se haya archivado en otro mes',async()=>{
 mocks.existingPlan=true;
 const file=new File(['code;name;kind;status\n001;Caja sintetica;asset;active'],'plan.csv',{type:'text/csv'}),table=await readSource(await file.arrayBuffer(),file.name);
 const form=new FormData();form.set('file',file);form.set('context',JSON.stringify({companyId,periodId,kind:'accounts',mapping:suggestMapping('accounts',table.headers),decimal:'point'}));
 const result=await confirmWorkspaceImport(form);
 expect(result).toMatchObject({ok:true,data:{reused:true}});
 expect(mocks.filters).toContainEqual({table:'imports',column:'company_id',value:companyId});
 expect(mocks.filters.filter(f=>f.table==='imports'&&f.column==='period_id')).toEqual([]);
 expect(mocks.upload).not.toHaveBeenCalled();expect(mocks.rpc).not.toHaveBeenCalled();
});

test('la consulta fresca de respaldos rechaza una empresa distinta de la del período',async()=>{
 const result=await listWorkspaceDocuments('10000000-0000-4000-8000-000000000099',periodId);
 expect(result).toMatchObject({ok:false,message:'Empresa y período incompatibles.'});
 expect(mocks.filters.some(f=>f.table==='documents')).toBe(false);
});


test('la declaración sin compras consulta comprobantes del período antes de guardarse',async()=>{
 const command={type:'task.save' as const,periodId,id:'10000000-0000-4000-8000-000000001001',title:'Recepción de comprobantes recibidos',status:'not_applicable' as const,notes:'Sin compras declarado',documentId:null};
 expect((await mutateWorkspace(command)).ok).toBe(true);
 expect(mocks.filters).toContainEqual({table:'vouchers',column:'period_id',value:periodId});
 expect(mocks.filters).toContainEqual({table:'vouchers',column:'company_id',value:companyId});
 expect(mocks.filters).toContainEqual({table:'vouchers',column:'direction',value:'purchase'});
 mocks.existingVouchers=true;expect((await mutateWorkspace(command)).ok).toBe(false);
});


test('elimina archivos mediante Storage API solo después de la confirmación SQL',async()=>{
 const job='60000000-0000-4000-8000-000000000001',paths=[`${org}/${companyId}/${periodId}/60000000-0000-4000-8000-000000000002`];
 mocks.deletionJob={id:job,storage_paths:paths};mocks.rpc.mockResolvedValue({data:job,error:null});
 const result=await mutateWorkspace({type:'company.delete',companyId,cuit:'30719990017',signature:'a'.repeat(64)});
 expect(result.ok).toBe(true);expect(mocks.remove).toHaveBeenCalledWith(paths);
 expect(mocks.rpc).toHaveBeenCalledWith('complete_company_deletion',{target_deletion:job});
});
test('un fallo de Storage no oculta que la empresa fue eliminada y deja limpieza pendiente',async()=>{
 const job='60000000-0000-4000-8000-000000000001';mocks.deletionJob={id:job,storage_paths:['synthetic-path']};mocks.rpc.mockResolvedValue({data:job,error:null});mocks.remove.mockResolvedValue({error:{message:'synthetic cleanup failure'}});
 const result=await mutateWorkspace({type:'company.delete',companyId,cuit:'30719990017',signature:'a'.repeat(64)});
 expect(result).toMatchObject({ok:true,data:{id:job,notice:expect.stringContaining('Quedan archivos')}});expect(mocks.rpc).not.toHaveBeenCalledWith('complete_company_deletion',expect.anything());expect(mocks.invalidate).toHaveBeenCalled();
});
test('sin migración no elimina archivos ni anuncia éxito',async()=>{
 mocks.rpc.mockResolvedValue({data:null,error:{code:'PGRST202',message:'synthetic missing RPC'}});
 const result=await mutateWorkspace({type:'company.delete',companyId,cuit:'30719990017',signature:'a'.repeat(64)});
 expect(result).toMatchObject({ok:false,message:expect.stringContaining('activar')});expect(mocks.remove).not.toHaveBeenCalled();expect(mocks.invalidate).not.toHaveBeenCalled();
});

test('el archivo permanente consulta la empresa autorizada sin limitarse a un período',async()=>{
 expect(await listWorkspaceDocuments(companyId)).toEqual({ok:true,data:[]});
 expect(mocks.filters).toContainEqual({table:'companies',column:'id',value:companyId});
 expect(mocks.filters).toContainEqual({table:'documents',column:'company_id',value:companyId});
 expect(mocks.filters.some(f=>f.column==='period_id')).toBe(false);
});
test('sin acceso a la empresa no consulta ni ofrece respaldos permanentes',async()=>{
 mocks.fail=true;expect((await listWorkspaceDocuments(companyId)).ok).toBe(false);
 expect(mocks.filters.some(f=>f.table==='documents')).toBe(false);
});

test('el servidor valida y confirma IVA sumado por alícuotas con 10,5 %',async()=>{
 const file=new File(['date;receipt_type;point_of_sale;receipt_number;counterparty_cuit;counterparty_name;currency;exchange_rate;taxable;untaxed;exempt;other_taxes;IVA 21%;IVA 10,5%;total\n2026-11-05;001;1;705;30711111111;Proveedor sintetico;ARS;1;100;0;0;0;0;10.50;110.50'],'arca-alicuotas.csv',{type:'text/csv'}),table=await readSource(await file.arrayBuffer(),file.name),mapping=suggestMapping('purchases',table.headers);
 expect(mapping.vat).toBe(-1);const form=new FormData();form.set('file',file);form.set('context',JSON.stringify({companyId,periodId,kind:'purchases',mapping,decimal:'point'}));
 expect((await confirmWorkspaceImport(form)).ok).toBe(true);expect(mocks.rpc).toHaveBeenCalledWith('confirm_import',expect.objectContaining({normalized_rows:[expect.objectContaining({vat:'10.50',total:'110.50',vat_breakdown:{'21':'0.00','10.5':'10.50'}})]}));
});

function roundingForm(total='121.01'){
 const file=new File([`date;receipt_type;point_of_sale;receipt_number;counterparty_cuit;counterparty_name;currency;exchange_rate;taxable;untaxed;exempt;vat;other_taxes;total\n2026-11-05;001;1;801;30711111111;Proveedor sintetico;ARS;1;100;0;0;21;0;${total}`],'redondeo.csv',{type:'text/csv'});
 const form=new FormData();form.set('file',file);return {file,form};
}
test('confirmación conserva los importes con redondeo en el RPC y señala la migración ausente',async()=>{
 const {file,form}=roundingForm('120.99'),source=await readSource(await file.arrayBuffer(),file.name);form.set('context',JSON.stringify({companyId,periodId,kind:'purchases',mapping:suggestMapping('purchases',source.headers),decimal:'point'}));expect((await confirmWorkspaceImport(form)).ok).toBe(true);expect(mocks.rpc).toHaveBeenCalledWith('confirm_import',expect.objectContaining({normalized_rows:[expect.objectContaining({taxable:'100.00',vat:'21.00',total:'120.99',untaxed:'0.00',other_taxes:'0.00'})]}));
 mocks.invalidate.mockClear();mocks.rpc.mockResolvedValueOnce({data:null,error:{code:'23514',message:'new row violates check constraint "vouchers_total_matches_components"'}});const rejected=await confirmWorkspaceImport(form);expect(rejected).toMatchObject({ok:false,message:expect.stringContaining('activar la tolerancia')});expect(mocks.invalidate).not.toHaveBeenCalled();
});

test('el servidor relee el original, guarda la selección y envía solo la factura elegida',async()=>{
 const {file}=roundingForm('121.00'),content=await file.text(),second=content.split('\n')[1].replace(';801;',';802;').replace(';121.00',';200.00');
 const original=new File([content+'\n'+second],'seleccion.csv',{type:'text/csv'}),source=await readSource(await original.arrayBuffer(),original.name),bad=source.rows[1].row;
 const form=new FormData();form.set('file',original);const context={companyId,periodId,kind:'purchases',mapping:suggestMapping('purchases',source.headers),decimal:'point',excludedRows:[bad]};form.set('context',JSON.stringify(context));
 expect((await confirmWorkspaceImport(form)).ok).toBe(true);
 expect(mocks.rpc).toHaveBeenCalledWith('confirm_import',expect.objectContaining({normalized_rows:[expect.objectContaining({receipt_number:801,total:'121.00'})]}));
 expect(mocks.upload).toHaveBeenCalledTimes(2);
 const bytes=mocks.upload.mock.calls.map(call=>new TextDecoder().decode(call[1]));expect(bytes).toContain(await original.text());expect(bytes.some(text=>text.includes(`;${bad};Excluida`))).toBe(true);
 mocks.rpc.mockClear();mocks.upload.mockClear();form.set('context',JSON.stringify({...context,excludedRows:[]}));expect((await confirmWorkspaceImport(form)).ok).toBe(false);expect(mocks.rpc).not.toHaveBeenCalled();expect(mocks.upload).not.toHaveBeenCalled();
 for(const excludedRows of [[9999],[bad,bad],[source.rows[0].row,bad]]){form.set('context',JSON.stringify({...context,excludedRows}));expect((await confirmWorkspaceImport(form)).ok).toBe(false);}
 expect(mocks.rpc).not.toHaveBeenCalled();expect(mocks.upload).not.toHaveBeenCalled();
});
