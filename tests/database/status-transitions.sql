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

do $$
declare
  f public.grievance_status; t public.grievance_status; actor integer;
  expected boolean; accepted boolean; code text; before_logs bigint; after_logs bigint;
  current_status public.grievance_status; total integer := 0;
begin
  if has_function_privilege('anon', 'public.update_grievance_status(uuid,public.grievance_status,text,jsonb)', 'EXECUTE') then
    raise exception 'anon can execute the RPC';
  end if;
  if not has_function_privilege('authenticated', 'public.update_grievance_status(uuid,public.grievance_status,text,jsonb)', 'EXECUTE') then
    raise exception 'authenticated cannot execute the RPC';
  end if;
  foreach f in array enum_range(null::public.grievance_status) loop
    foreach t in array enum_range(null::public.grievance_status) loop
      for actor in 1..7 loop
        update public.grievances set status=f where id='40000000-0000-0000-0000-000000000001';
        select count(*) into before_logs from public.activity_logs;
        perform set_config('request.jwt.claim.sub', ('00000000-0000-0000-0000-' || lpad(actor::text,12,'0')), true);
        perform set_config('request.jwt.claim.role', 'authenticated', true);
        expected := (actor = 1 and ((f='assigned' and t='under_review') or (f='under_review' and t in ('awaiting_clarification','action_in_progress')) or (f='awaiting_clarification' and t='under_review') or (f='returned_for_action' and t='action_in_progress')))
          or (actor = 2 and f not in ('closed','transferred','escalated') and t in ('transferred','escalated'));
        accepted := false; code := null;
        execute 'set local role authenticated';
        begin
          perform public.update_grievance_status('40000000-0000-0000-0000-000000000001', t, 'Test reason', '{"destination":"Test office"}'::jsonb);
          accepted := true;
        exception when others then get stacked diagnostics code = returned_sqlstate;
        end;
        execute 'reset role';
        select status into current_status from public.grievances where id='40000000-0000-0000-0000-000000000001';
        select count(*) into after_logs from public.activity_logs;
        if accepted is distinct from expected then
          raise exception 'Unexpected result actor %, % -> %, expected %, accepted %, SQLSTATE %', actor, f, t, expected, accepted, code;
        end if;
        if current_status <> (case when expected then t else f end) or after_logs <> before_logs + (case when expected then 1 else 0 end) then
          raise exception 'Incorrect status or audit count for actor %, % -> %', actor, f, t;
        end if;
        if expected and not exists (select 1 from public.activity_logs where actor_id = ('00000000-0000-0000-0000-' || lpad(actor::text,12,'0'))::uuid and previous_status=f and new_status=t) then
          raise exception 'Missing authenticated actor in log';
        end if;
        total := total + 1;
      end loop;
    end loop;
  end loop;
  raise notice 'PASS: % status/role combinations, including direct closure and closed restrictions', total;
end $$;

-- Required fields, including whitespace and the legitimate clarification return.
do $$
declare test_case record; accepted boolean; actual_code text;
begin
  for test_case in select * from (values
    (1,'under_review','awaiting_clarification',null::text,'{}'::jsonb,false),
    (1,'under_review','awaiting_clarification','   ','{}'::jsonb,false),
    (1,'awaiting_clarification','under_review',null,'{}'::jsonb,false),
    (1,'awaiting_clarification','under_review','Received','{}'::jsonb,true),
    (2,'under_review','transferred',null,'{"destination":"Office"}'::jsonb,false),
    (2,'under_review','transferred','Reason','{}'::jsonb,false),
    (2,'under_review','transferred','Reason','{"destination":"   "}'::jsonb,false),
    (2,'under_review','transferred','Reason','{"destination":"Office"}'::jsonb,true),
    (2,'under_review','escalated','Reason','{"destination":"Office"}'::jsonb,true)
  ) as cases(actor,source,target,description,metadata,expected) loop
    update public.grievances set status=test_case.source::public.grievance_status where id='40000000-0000-0000-0000-000000000001';
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-' || lpad(test_case.actor::text,12,'0'), true);
    accepted := false;
    execute 'set local role authenticated';
    begin
      perform public.update_grievance_status('40000000-0000-0000-0000-000000000001',test_case.target::public.grievance_status,test_case.description,test_case.metadata);
      accepted := true;
    exception when others then get stacked diagnostics actual_code = returned_sqlstate;
    end;
    execute 'reset role';
    if accepted is distinct from test_case.expected then
      raise exception 'Required field test failed: %, SQLSTATE %', test_case, actual_code;
    end if;
  end loop;
  raise notice 'PASS: required descriptions and destinations';
end $$;

do $$
declare ok boolean := false;
begin
  -- Combined roles gain GRO authority only when the GRO's scope matches.
  update public.grievances set status='assigned', department_id='20000000-0000-0000-0000-000000000002' where id='40000000-0000-0000-0000-000000000001';
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000006',true);
  execute 'set local role authenticated';
  perform public.update_grievance_status('40000000-0000-0000-0000-000000000001','under_review',null,'{}');
  execute 'reset role';
  update public.grievances set status='assigned', department_id='20000000-0000-0000-0000-000000000001' where id='40000000-0000-0000-0000-000000000001';
  perform set_config('request.jwt.claim.sub','',true);
  execute 'set local role authenticated';
  begin
    perform public.update_grievance_status('40000000-0000-0000-0000-000000000001','under_review',null,'{}');
  exception when insufficient_privilege then ok := true;
  end;
  execute 'reset role';
  if not ok then raise exception 'Missing authenticated subject was accepted'; end if;
  raise notice 'PASS: combined-role in-scope transition and missing JWT subject';
end $$;

-- Exercise the dedicated RPCs for the actual happy-path lifecycle. Test-only
-- direct setup creates the draft, as the application does through RLS.
do $$
declare enquiry public.field_enquiries; atr public.atr_reports; atr_id uuid; final_status public.grievance_status;
begin
  update public.grievances set status='registered', assigned_gro_id=null where id='40000000-0000-0000-0000-000000000001';
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
  execute 'set local role authenticated';
  perform public.assign_grievance('40000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001',null,null);
  execute 'reset role';
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
  execute 'set local role authenticated';
  perform public.update_grievance_status('40000000-0000-0000-0000-000000000001','under_review',null,'{}');
  enquiry := public.create_field_enquiry('40000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','Test instructions');
  execute 'reset role';
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
  execute 'set local role authenticated';
  perform public.submit_field_visit(enquiry.id,current_date,'Test observations',null,null,null,null,false);
  execute 'reset role';
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
  execute 'set local role authenticated';
  atr := public.save_atr_draft('40000000-0000-0000-0000-000000000001','{"actions_taken_te":"Test action","resolution_outcome_te":"Test outcome"}',null);
  atr_id := atr.id;
  perform public.submit_atr_report(atr_id,atr.updated_at);
  execute 'reset role';
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',true);
  execute 'set local role authenticated';
  perform public.record_review_decision(atr_id,'approved',null,null);
  execute 'reset role';
  select status into final_status from public.grievances where id='40000000-0000-0000-0000-000000000001';
  if final_status <> 'closed' then raise exception 'Happy path did not close grievance'; end if;
  raise notice 'PASS: assignment, review, field enquiry, visit, ATR submission and review approval';
end $$;
rollback;
