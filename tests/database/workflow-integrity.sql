-- Run only on a disposable database with postgres-supabase-stubs.sql and
-- migrations 0001-0015. All fixtures and writes are rolled back.
\set ON_ERROR_STOP on
begin;
insert into auth.users(id) select ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid from generate_series(1,7) n;
insert into public.mandals(id,name,district,code) values
 ('10000000-0000-0000-0000-000000000001','Test mandal','Test','T1'),
 ('10000000-0000-0000-0000-000000000002','Other mandal','Test','T2');
insert into public.departments(id,name,code) values
 ('20000000-0000-0000-0000-000000000001','Test department','D1'),
 ('20000000-0000-0000-0000-000000000002','Other department','D2');
insert into public.gram_panchayats(id,mandal_id,name,code) values
 ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Test GP','GP1');
insert into public.profiles(id,full_name,roles,mandal_id,department_id,gram_panchayat_id,is_active) values
 ('00000000-0000-0000-0000-000000000001','GRO',array['departmental_gro']::public.app_role[],'10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001',null,true),
 ('00000000-0000-0000-0000-000000000002','MPDO',array['mpdo']::public.app_role[],'10000000-0000-0000-0000-000000000001',null,null,true),
 ('00000000-0000-0000-0000-000000000003','Secretary',array['panchayat_secretary']::public.app_role[],'10000000-0000-0000-0000-000000000001',null,'30000000-0000-0000-0000-000000000001',true),
 ('00000000-0000-0000-0000-000000000004','Reviewer',array['reviewer']::public.app_role[],'10000000-0000-0000-0000-000000000001',null,null,true),
 ('00000000-0000-0000-0000-000000000005','Inactive GRO',array['departmental_gro']::public.app_role[],'10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001',null,false),
 ('00000000-0000-0000-0000-000000000006','Multi role',array['panchayat_secretary','departmental_gro']::public.app_role[],'10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000001',true),
 ('00000000-0000-0000-0000-000000000007','Out of scope',array['departmental_gro']::public.app_role[],'10000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002',null,true);
insert into public.grievances(id,reference_number,registered_at,applicant_name,original_complaint_te,mandal_id,gram_panchayat_id,department_id,assigned_gro_id,issue_category,status)
values ('40000000-0000-0000-0000-000000000001','TEST-001',now(),'Test applicant','Test complaint',
 '10000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','Test','assigned');

create function pg_temp.denied(command text, expected text) returns void language plpgsql as $$
declare actual text;
begin
 begin execute command;
 exception when others then get stacked diagnostics actual=returned_sqlstate;
 end;
 if actual is distinct from expected then raise exception 'Expected %, got %, command %',expected,actual,command; end if;
end; $$;

do $$
declare g uuid:='40000000-0000-0000-0000-000000000001';
 gro uuid:='00000000-0000-0000-0000-000000000001'; sec uuid:='00000000-0000-0000-0000-000000000003';
 rev uuid:='00000000-0000-0000-0000-000000000004';
 e public.field_enquiries; v public.field_visits; retry public.field_visits; a public.atr_reports; old public.atr_reports;
 evidence public.attachments; path text; content jsonb; logs bigint; result public.review_decisions; tbl text;
begin
 foreach tbl in array array['grievances','grievance_queue','grievance_assignments','field_enquiries','field_visits','action_records','atr_reports','review_decisions','activity_logs','attachments'] loop
   if has_table_privilege('authenticated','public.'||tbl,'INSERT') or has_table_privilege('authenticated','public.'||tbl,'UPDATE') or has_table_privilege('authenticated','public.'||tbl,'DELETE') then raise exception 'Unsafe write grant: %',tbl; end if;
 end loop;
 perform set_config('request.jwt.claim.sub',gro::text,true);
 perform set_config('request.jwt.claim.role','authenticated',true);
 execute 'set local role authenticated';
 perform pg_temp.denied('insert into public.activity_logs(grievance_id,actor_id,action_type) values (''40000000-0000-0000-0000-000000000001'',''00000000-0000-0000-0000-000000000004'',''forged'')','42501');
 perform public.update_grievance_status(g,'under_review',null,'{}');
 e := public.create_field_enquiry(g,sec,'Fictional drain inspection');
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',sec::text,true);
 execute 'set local role authenticated';
 perform pg_temp.denied(format('select public.submit_field_visit(%L,current_date+1,''Future visit'')',e.id),'P0001');
 v := public.submit_field_visit(e.id,current_date,'Fictional silt observed',null,null,'Silt','Desilt',true);
 retry := public.submit_field_visit(e.id,current_date,'Fictional silt observed',null,null,'Silt','Desilt',true);
 if retry.id<>v.id then raise exception 'Visit retry duplicated'; end if;
 execute 'reset role';
 path:=g::text||'/'||v.id::text||'/fixture.png';
 insert into storage.objects(bucket_id,name,owner_id,metadata) values('grievance-evidence',path,sec::text,'{"size":8,"mimetype":"image/png"}');
 content:=jsonb_build_object('entity_type','field_visit','entity_id',v.id,'grievance_id',g,'storage_path',path,'file_name','fictional.png','mime_type','image/png','file_size_bytes',8);
 execute 'set local role authenticated';
 evidence := public.record_evidence(content);
 perform public.record_evidence(content);
 perform pg_temp.denied(format('select public.record_evidence(%L::jsonb)',content||'{"file_size_bytes":9}'),'P0001');
 perform pg_temp.denied(format('select public.record_evidence(%L::jsonb)',content||'{"entity_id":"00000000-0000-0000-0000-000000000001"}'),'42501');
 execute 'reset role';
 if (select count(*) from public.attachments where storage_path=path)<>1 then raise exception 'Evidence duplicated'; end if;
 if (select count(*) from public.activity_logs where action_type='evidence_uploaded')<>1 then raise exception 'Evidence history duplicated'; end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000007',true);
 execute 'set local role authenticated';
 perform pg_temp.denied(format('select public.save_atr_draft(%L,''{}'',null)',g),'42501');
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',gro::text,true);
 execute 'set local role authenticated';
 perform public.record_department_action(g,'{"action_type":"action_taken","description_te":"Fictional desilting completed"}');
 a:=public.save_atr_draft(g,'{"actions_taken_te":"Desilted","resolution_outcome_te":"Flow restored"}',null);
 old:=a;
 a:=public.save_atr_draft(g,'{"actions_taken_te":"Desilted and checked","resolution_outcome_te":"Flow restored"}',a.updated_at);
 perform pg_temp.denied(format('select public.save_atr_draft(%L,''{}'',%L)',g,old.updated_at),'40001');
 perform pg_temp.denied(format('select public.submit_atr_report(%L,%L)',a.id,old.updated_at),'40001');
 perform public.submit_atr_report(a.id,a.updated_at);
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',rev::text,true);
 execute 'set local role authenticated';
 perform pg_temp.denied(format('select public.record_review_decision(%L,''returned_for_action'',null,null)',a.id),'P0001');
 result:=public.record_review_decision(a.id,'returned_for_action','Inspect downstream pooling',null);
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',gro::text,true);
 execute 'set local role authenticated';
 a:=public.save_atr_draft(g,'{"actions_taken_te":"Downstream checked","resolution_outcome_te":"Pooling cleared"}',null);
 perform public.submit_atr_report(a.id,a.updated_at);
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',rev::text,true);
 execute 'set local role authenticated';
 perform pg_temp.denied(format('select public.record_review_decision(%L,''approved'',null,null)',old.id),'P0001');
 result:=public.record_review_decision(a.id,'rejected','Insufficient verification',null);
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',gro::text,true);
 execute 'set local role authenticated';
 a:=public.save_atr_draft(g,'{"actions_taken_te":"Verified with resident","resolution_outcome_te":"Drain flowing"}',null);
 perform public.submit_atr_report(a.id,a.updated_at);
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',sec::text,true);
 execute 'set local role authenticated';
 perform pg_temp.denied(format('select public.record_review_decision(%L,''approved'',null,null)',a.id),'42501');
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',rev::text,true);
 execute 'set local role authenticated';
 result:=public.record_review_decision(a.id,'approved',null,null);
 perform pg_temp.denied(format('select public.record_review_decision(%L,''approved'',null,null)',a.id),'P0001');
 execute 'reset role';
 if (select status from public.grievances where id=g)<>'closed' then raise exception 'Not closed'; end if;
 if not exists(select 1 from public.activity_logs where action_type='action_taken' and actor_id=gro) then raise exception 'Missing action history'; end if;
 if (select count(*) from public.activity_logs where action_type='atr_created')<>3 then raise exception 'Missing ATR creation history'; end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000007',true);
 execute 'set local role authenticated';
 if (select count(*) from public.grievance_queue)<>0 then raise exception 'Queue view bypasses RLS'; end if;
 if (select count(*) from storage.objects)<>0 then raise exception 'Storage read bypasses RLS'; end if;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',rev::text,true);
 execute 'set local role authenticated';
 if (select count(*) from public.grievance_queue)<>1 then raise exception 'Reviewer queue missing record'; end if;
 if (select count(*) from storage.objects where name=path)<>1 then raise exception 'Evidence unavailable after closure'; end if;
 if public.workflow_schema_version()<>16 then raise exception 'Wrong schema version'; end if;
 execute 'reset role';
 raise notice 'PASS: blocked direct writes, scoped roles, future-date denial, idempotent visits/evidence, evidence ownership, optimistic saves/submission, return, rejection, resubmission, stale/repeated review denial, approval, history, queue-view RLS';
end $$;
rollback;
