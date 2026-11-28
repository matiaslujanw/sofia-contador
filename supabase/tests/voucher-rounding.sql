-- Disposable synthetic data only. No real company documents.
begin;
insert into auth.users(id) values('56000000-0000-4000-8000-000000000001'),('56000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','56000000-0000-4000-8000-000000000001',true);
do $$declare org uuid;co uuid;p uuid;doc uuid:=gen_random_uuid();path text;v jsonb;result jsonb;begin
 org:=(public.create_organization('Redondeo sintético')).id;
 insert into public.companies(organization_id,legal_name,cuit) values(org,'Empresa sintética de redondeo','30719990017') returning id into co;
 p:=(public.ensure_period(co,'2026-11-01')).id;
 path:=org::text||'/'||co::text||'/'||p::text||'/'||doc::text;
 insert into storage.objects(bucket_id,name,owner_id,metadata) values('accounting-documents',path,auth.uid()::text,'{"size":4,"mimetype":"text/csv"}');
 insert into public.documents(id,organization_id,company_id,period_id,name,category,storage_path,mime_type,size_bytes) values(doc,org,co,p,'original-sintetico.csv','Comprobantes',path,'text/csv',4);
 v:=jsonb_build_object('date','2026-11-05','receipt_type','001','point_of_sale',1,'receipt_number',1,'counterparty_cuit','30719990025','counterparty_name','Proveedor sintético','currency','ARS','exchange_rate','1','taxable','100.00','untaxed','0.00','exempt','0.00','vat','21.00','other_taxes','0.00','total','121.00','vat_breakdown',jsonb_build_object('21','21.00'));
 result:=public.confirm_import(p,doc,'purchase',repeat('a',64),jsonb_build_array(v||'{"total":"121.01"}',v||'{"receipt_number":2,"total":"120.99"}',v||'{"receipt_number":3,"receipt_type":"003","taxable":"-100.00","vat":"-21.00","total":"-121.01","vat_breakdown":{"21":"-21.00"}}',v||'{"receipt_number":4}'));
 if (result->>'row_count')::int<>4 then raise exception 'No se importaron los cuatro comprobantes';end if;
 if not exists(select 1 from public.vouchers where company_id=co and receipt_number=1 and total=121.01 and taxable=100 and vat=21 and untaxed=0 and other_taxes=0) then raise exception 'Se modificaron componentes para cuadrar';end if;
 if not exists(select 1 from public.vouchers where company_id=co and receipt_number=2 and total=120.99 and total-taxable-untaxed-exempt-vat-other_taxes=-0.01) then raise exception 'No conserva diferencia negativa';end if;
 if not exists(select 1 from public.vouchers where company_id=co and receipt_number=3 and total=-121.01 and vat=-21) then raise exception 'No conserva nota de crédito';end if;
 result:=public.confirm_import(p,doc,'purchase',repeat('a',64),jsonb_build_array(v));
 if not (result->>'reused')::boolean or (select count(*) from public.vouchers where company_id=co)<>4 then raise exception 'El reintento duplicó comprobantes';end if;
 begin
  perform public.confirm_import(p,doc,'purchase',repeat('b',64),jsonb_build_array(v||'{"receipt_number":5}',v||'{"receipt_number":6,"total":"121.02"}'));
  raise exception 'Aceptó diferencia de dos centavos';
 exception when check_violation then null;end;
 if exists(select 1 from public.vouchers where company_id=co and receipt_number in(5,6)) or exists(select 1 from public.imports where company_id=co and file_sha256=repeat('b',64)) then raise exception 'Se importó una parte de un lote inválido';end if;
 begin
  perform public.confirm_import(p,doc,'purchase',repeat('c',64),jsonb_build_array(v||'{"receipt_number":7,"vat":"21.01","total":"121.01"}'));
  raise exception 'Relajó el control de IVA por alícuota';
 exception when invalid_parameter_value then null;end;
 perform public.set_organization_member(org,'56000000-0000-4000-8000-000000000002','viewer');
 perform set_config('request.jwt.claim.sub','56000000-0000-4000-8000-000000000002',true);
 begin perform public.confirm_import(p,doc,'purchase',repeat('d',64),jsonb_build_array(v||'{"receipt_number":8,"total":"121.01"}'));raise exception 'Viewer pudo importar';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub','56000000-0000-4000-8000-000000000001',true);
 if (select count(*) from public.vouchers where company_id=co)<>4 then raise exception 'Se alteraron filas previas';end if;
 raise notice 'REDONDEO OK: ±0,01, originales preservados, NC, reintento, rechazo >0,01, rollback, IVA y permisos';
end $$;
rollback;
