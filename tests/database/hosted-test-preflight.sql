\set ON_ERROR_STOP on
begin read only;

-- Inventory only. Return counts and schema metadata, never user or file rows.
select current_database() as database_name, current_setting('server_version') as postgres_version;
select 'auth.users' as relation, count(*) as total from auth.users
union all select 'storage.objects', count(*) from storage.objects
union all select 'storage.buckets', count(*) from storage.buckets;

select format(
  'select %L as relation, count(*) as total from %I.%I;',
  'public.' || c.relname, 'public', c.relname
)
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p')
  and not exists (
    select 1 from pg_inherits i where i.inhrelid = c.oid
  )
order by c.relname
\gexec

select c.relname as public_view
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('v', 'm')
order by c.relname;

select distinct p.proname as public_function
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and not exists (
    select 1 from pg_depend d
    where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e'
  )
order by p.proname;

select case when to_regclass('supabase_migrations.schema_migrations') is null
  then 'select ''No CLI migration history table'' as migration_history;'
  else 'select version, name from supabase_migrations.schema_migrations order by version;'
end
\gexec

select 'select count(*) as duplicate_active_atr_groups from (select grievance_id from public.atr_reports where status = ''draft'' group by grievance_id having count(*) > 1) duplicates;'
where to_regclass('public.atr_reports') is not null
\gexec

select 'select count(*) as duplicate_storage_path_groups from (select storage_path from public.attachments group by storage_path having count(*) > 1) duplicates;'
where to_regclass('public.attachments') is not null
\gexec

rollback;
