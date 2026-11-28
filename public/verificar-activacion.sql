-- Solo lectura. Usar en el proyecto identificado por NEXT_PUBLIC_SUPABASE_URL de Vercel.
select to_regclass('public.book_records') as libro_operativo,
 to_regprocedure('public.save_book_record(uuid,jsonb,uuid)') as guardar_operacion,
 to_regprocedure('public.save_book_batch(uuid,jsonb)') as lote,
 to_regprocedure('public.accounting_capabilities(uuid)') as version_propuestas,
 to_regclass('public.accounting_journal_entries') as nucleo_relacional;
select pg_get_constraintdef(oid) as tolerancia_de_comprobantes
from pg_constraint where conrelid=to_regclass('public.vouchers') and conname='vouchers_total_matches_components';
select pg_get_functiondef(oid) like '%annual_month%' as frecuencia_anual,
 pg_get_functiondef(oid) like '%voucher_proposal_lines%' as control_origen_exacto
from pg_proc where oid=to_regprocedure('public.save_book_record(uuid,jsonb,uuid)');
-- Con una sesión autorizada, la aplicación consulta accounting_capabilities(empresa_id): operating_version = 2.
-- Si una tabla ya existe, revisar su definición/versiones antes de repetir una migración CREATE TABLE.
