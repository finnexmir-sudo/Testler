-- =====================================================================
--  smoke_duzgun_variant.sql : 953 - sagird neticesinde duzgun variant ayrica
--    1. 1-ci cehd (2 cehdli tapsiriq): right VE izah gizli (954), skipped buraxilmisda, bal deyismir
--    2. rpc_test_result cehd qalanda - yene gizli
--    3. 2-ci cehd (limit doldu): right = duzgun variant(lar), menfi sualda secilmeli variant, multi-de ikisi
--    4. rpc_test_result - eyni
--    5. limitsiz tapsiriq gizli; tapsiriq baglananda baxisda acilir
--    6. is_correct acari hec yerde yoxdur
--  (kohne bash: smoke_netice_sekli.sql : 900 - sekil neticede ve hesabatda
--
--  Iddialar:
--    1. rpc_submit_attempt  -> sekilli sualda media_url gelir
--    2. rpc_submit_attempt  -> sekilsiz sualda media_url NULL (bos yer
--       yox: ekran fig() ile hec ne cizmir)
--    3. rpc_test_result     -> eyni ikisi (sonradan baxis)
--    4. rpc_student_report  -> 'weak' setrinde media_url
--    5. UCUNDE DE is_correct qaytarilmir - cavab hele de sizmir
--    6. rpc_test_preview (muellimin kagiz vereqi) - 224-de itmis
--       media_url setri qaytarilib; vaxt limiti de yerinde qalir
--
--  ISTIFADE:  psql -f db/test/smoke_netice_sekli.sql
--  Cedvelleri temizleyir (yerli sinaq bazasi ucundur).
-- =====================================================================
\set ON_ERROR_STOP on
set client_min_messages = notice;

delete from public.class_plan_items; delete from public.class_plans;
delete from public.attempt_answers;  delete from public.attempts;
delete from public.assignments;      delete from public.student_sessions;
delete from public.students;         delete from public.classes;
delete from public.subscriptions;
delete from public.account_members;  delete from public.accounts;
delete from public.user_roles;       delete from public.profiles;
delete from auth.users;

--  Oz sinaq movzusu/suallari/testi - tekrar isledilende qalmasin
--  (yuxaridaki silme yalniz hesab terefini temizleyir).
delete from public.test_questions
 where test_id in (select id from public.tests where slug = 'sm953-dv');
delete from public.tests where slug = 'sm953-dv';
delete from public.question_options
 where question_id in (select id from public.questions
                        where topic_id in (select id from public.topics where slug = 'sm953-top'));
delete from public.questions
 where topic_id in (select id from public.topics where slug = 'sm953-top');
delete from public.topics where slug = 'sm953-top';

insert into auth.users (id, email, raw_user_meta_data) values
  ('11110000-0000-0000-0000-0000000953f1','sek@t.az','{"full_name":"Dv Muellim"}');
insert into public.accounts (id, type, name, owner_id) values
  ('aaaa0000-0000-0000-0000-0000000953f1','tutor','Dv hesabi','11110000-0000-0000-0000-0000000953f1');
insert into public.account_members values
  ('aaaa0000-0000-0000-0000-0000000953f1','11110000-0000-0000-0000-0000000953f1',true);
--  'weak' ve 'topics' YALNIZ odenisli hesabda qayidir (133) - abune lazimdir
insert into public.subscriptions (account_id, plan_id, status, current_period_end)
select 'aaaa0000-0000-0000-0000-0000000953f1', p.id, 'active', now() + interval '30 days'
  from public.plans p where p.slug = 'repetitor-25';
insert into public.classes (id, account_id, teacher_id, kind, name, join_code) values
  ('cccc0000-0000-0000-0000-0000000953f1','aaaa0000-0000-0000-0000-0000000953f1',
   '11110000-0000-0000-0000-0000000953f1','tutor_group','Dv qrup','KODDV953');
insert into public.students (id, account_id, class_id, created_by, full_name, display_name, login_code) values
  ('5555000f-0000-0000-0000-0000000953f1','aaaa0000-0000-0000-0000-0000000953f1',
   'cccc0000-0000-0000-0000-0000000953f1','11110000-0000-0000-0000-0000000953f1',
   'Qrafik Sagird','Qrafik S.','DVAR0953');

--  ---- iki PLATFORMA suali: biri sekilli, biri sekilsiz.
--  media_url yalniz platforma sualinda ola biler (188-deki CHECK).
do $$
declare v_subj uuid; v_lev uuid; v_prg uuid; v_top uuid; v_q1 uuid; v_q2 uuid; v_q3 uuid; v_t uuid;
begin
  select id into v_subj from public.subjects where slug = 'riyaziyyat';
  select id into v_lev  from public.levels   limit 1;
  select id into v_prg  from public.programs where slug = 'orta';
  insert into public.topics (subject_id, level_id, parent_id, name, slug, sort)
       values (v_subj, v_lev, null, 'SINAQ duzgun variant 953', 'sm953-top', 994)
    returning id into v_top;

  insert into public.questions (owner_type, subject_id, level_id, topic_id, kind, body, points)
       values ('platform', v_subj, v_lev, v_top, 'single', 'Hansi cumle SEHVDIR?', 1) returning id into v_q1;
  update public.questions set explanation = 'Duzgun forma: Men mektebe gedirem.' where id = v_q1;
  insert into public.question_options (question_id, ord, body, is_correct) values
    (v_q1, 1, 'Men mektebe gedirem', false), (v_q1, 2, 'Mektebe men gedirem yox', true), (v_q1, 3, 'Biz oxuyuruq', false);
  insert into public.questions (owner_type, subject_id, level_id, topic_id, kind, body, points)
       values ('platform', v_subj, v_lev, v_top, 'single', 'Iki uste uc nece edir?', 1) returning id into v_q2;
  insert into public.question_options (question_id, ord, body, is_correct) values
    (v_q2, 1, 'Bes', true), (v_q2, 2, 'Dord', false);
  insert into public.questions (owner_type, subject_id, level_id, topic_id, kind, body, points)
       values ('platform', v_subj, v_lev, v_top, 'multi', 'Cut ededleri sec', 1) returning id into v_q3;
  insert into public.question_options (question_id, ord, body, is_correct) values
    (v_q3, 1, 'Iki', true), (v_q3, 2, 'Uc', false), (v_q3, 3, 'Dord', true);

  insert into public.tests (owner_type, owner_id, program_id, subject_id, level_id,
                            slug, title, status, pass_percent)
       values ('educator', '11110000-0000-0000-0000-0000000953f1', v_prg, v_subj, v_lev,
               'sm953-dv', 'Dv sinagi', 'published', 50)
    returning id into v_t;
  insert into public.test_questions (test_id, question_id, ord) values (v_t, v_q1, 1), (v_t, v_q2, 2), (v_t, v_q3, 3);

  insert into public.assignments (test_id, class_id, assigned_by, opens_at, max_attempts)
       values (v_t, 'cccc0000-0000-0000-0000-0000000953f1',
               '11110000-0000-0000-0000-0000000953f1', now() - interval '1 hour', 2);
end $$;

\echo '--- hazirliq tamam'

create or replace function pg_temp.ans(t uuid, mode text) returns jsonb language sql as $$
  --  mode 'w': q1 SEHV (duz olmayan ilk), q2 DUZ, q3 BURAXILIR
  select jsonb_agg(x) from (
    select jsonb_build_object('q', q.id, 'o',
      case when tq.ord = 1 then jsonb_build_array((select o.id from public.question_options o where o.question_id = q.id and not o.is_correct order by o.ord limit 1))
           when tq.ord = 2 then jsonb_build_array((select o.id from public.question_options o where o.question_id = q.id and o.is_correct limit 1))
           else '[]'::jsonb end) x
      from public.test_questions tq join public.questions q on q.id = tq.question_id
     where tq.test_id = t order by tq.ord) z
$$;

do $$
declare tok text; t1 uuid; att uuid; v jsonb; q jsonb;
begin
  select id into t1 from public.tests where slug = 'sm953-dv';
  tok := public.rpc_student_login('DVAR0953')->>'token';
  att := (public.rpc_start_attempt(tok, t1)->>'attempt_id')::uuid;
  v := public.rpc_submit_attempt(tok, att, pg_temp.ans(t1, 'w'));
  assert (v->>'score')::numeric = 1 and (v->>'max_score')::numeric = 3, 'SEHV 1: bal deyisib ' || v::text;
  assert (v->>'can_retry')::boolean, 'SEHV 1: 2-ci cehd olmali idi';
  for q in select * from jsonb_array_elements(v->'questions') loop
    assert q->'right' = 'null'::jsonb and (q->>'right_hidden')::boolean, 'SEHV 1: cehd qalanda acar gorundu ' || q::text;
  end loop;
  --  954: cehd qalanda izah da gizli
  assert v->'questions'->0->'explanation' = 'null'::jsonb and (v->'questions'->0->>'expl_hidden')::boolean,
    'SEHV 1b: cehd qalanda izah gorundu ' || (v->'questions'->0)::text;
  assert not (v->'questions'->1->>'expl_hidden')::boolean, 'SEHV 1b: izahsiz sualda expl_hidden';
  assert (v->'questions'->2->>'skipped')::boolean and jsonb_array_length(v->'questions'->2->'picked') = 0,
    'SEHV 1: buraxilmis sual skipped deyil';
  assert not (v->'questions'->0->>'skipped')::boolean, 'SEHV 1: cavablanan sual skipped';
  assert not (v::text like '%is_correct%'), 'SEHV 6: is_correct sizir';
  raise notice 'OK  1 · 1-ci cehd: duzgun variant VE izah gizli (cehd qalib), buraxilan skipped, bal 1/3';

  v := public.rpc_test_result(tok, t1);
  for q in select * from jsonb_array_elements(v->'questions') loop
    assert q->'right' = 'null'::jsonb and (q->>'right_hidden')::boolean, 'SEHV 2: baxisda acar gorundu';
  end loop;
  assert v->'questions'->0->'explanation' = 'null'::jsonb, 'SEHV 2: baxisda izah gorundu';
  raise notice 'OK  2 · rpc_test_result cehd qalanda da gizli';

  att := (public.rpc_start_attempt(tok, t1)->>'attempt_id')::uuid;
  v := public.rpc_submit_attempt(tok, att, pg_temp.ans(t1, 'w'));
  assert not (v->>'can_retry')::boolean, 'SEHV 3: limit dolmali idi';
  assert v->'questions'->0->'right' = '["Mektebe men gedirem yox"]'::jsonb, 'SEHV 3: menfi sualin acari ' || (v->'questions'->0)::text;
  assert v->'questions'->0->'picked' = '["Men mektebe gedirem"]'::jsonb, 'SEHV 3: secilen';
  assert v->'questions'->1->'right' = '["Bes"]'::jsonb and (v->'questions'->1->>'correct')::boolean, 'SEHV 3: duz sual';
  assert v->'questions'->2->'right' = '["Iki","Dord"]'::jsonb, 'SEHV 3: multi ' || (v->'questions'->2)::text;
  assert not (v->'questions'->0->>'right_hidden')::boolean, 'SEHV 3: right_hidden';
  assert v->'questions'->0->>'explanation' = 'Duzgun forma: Men mektebe gedirem.' and not (v->'questions'->0->>'expl_hidden')::boolean,
    'SEHV 3: limit dolanda izah acilmadi';
  assert not (v::text like '%is_correct%'), 'SEHV 6: is_correct sizir';
  raise notice 'OK  3 · limit dolanda: menfi sualda secilmeli variant, multi-de ikisi, buraxilanda da';

  v := public.rpc_test_result(tok, t1);
  assert v->'questions'->2->'right' = '["Iki","Dord"]'::jsonb and (v->'questions'->2->>'skipped')::boolean, 'SEHV 4: baxis';
  raise notice 'OK  4 · rpc_test_result sonradan baxis - eyni';
end $$;

--  5. limitsiz tapsiriq: gizli; baglananda acilir
do $$
declare tok text; t1 uuid; att uuid; v jsonb;
begin
  select id into t1 from public.tests where slug = 'sm953-dv';
  delete from public.attempt_answers where attempt_id in (select id from public.attempts where test_id = t1);
  delete from public.attempts where test_id = t1;
  update public.assignments set max_attempts = 0 where test_id = t1;
  tok := public.rpc_student_login('DVAR0953')->>'token';
  att := (public.rpc_start_attempt(tok, t1)->>'attempt_id')::uuid;
  v := public.rpc_submit_attempt(tok, att, pg_temp.ans(t1, 'w'));
  assert v->'questions'->0->'right' = 'null'::jsonb and (v->'questions'->0->>'right_hidden')::boolean, 'SEHV 5: limitsizde acar';
  update public.assignments set closes_at = now() - interval '1 minute' where test_id = t1;
  v := public.rpc_test_result(tok, t1);
  assert v->'questions'->0->'right' = '["Mektebe men gedirem yox"]'::jsonb, 'SEHV 5: baglananda acilmadi ' || (v->'questions'->0)::text;
  assert v->'questions'->0->>'explanation' is not null, 'SEHV 5: baglananda izah acilmadi';
  raise notice 'OK  5 · limitsiz tapsiriq gizli, baglanandan sonra baxisda acilir';
end $$;

--  6. rpc_test_preview: hazir test - verilibse ve ya abune varsa OXUNUR ('own' = false); yad / abunesiz - yox
insert into auth.users (id, email, raw_user_meta_data) values
  ('11110000-0000-0000-0000-0000000953f9','yad953@t.az','{"full_name":"Yad Muellim"}');
insert into public.accounts (id, type, name, owner_id) values
  ('aaaa0000-0000-0000-0000-0000000953f9','tutor','Yad hesabi','11110000-0000-0000-0000-0000000953f9');
insert into public.account_members values
  ('aaaa0000-0000-0000-0000-0000000953f9','11110000-0000-0000-0000-0000000953f9',true);
do $$
declare pt uuid; v jsonb; tq int;
begin
  select id into pt from public.tests where owner_type = 'platform' and status = 'published' order by slug limit 1;
  perform set_config('smoke.pt', pt::text, false);
  insert into public.assignments (test_id, class_id, assigned_by)
       values (pt, 'cccc0000-0000-0000-0000-0000000953f1', '11110000-0000-0000-0000-0000000953f1');
end $$;
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-0000000953f1';
do $$
declare v jsonb;
begin
  v := public.rpc_test_preview(current_setting('smoke.pt')::uuid);
  assert jsonb_array_length(v->'questions') > 0 and not (v->>'own')::boolean, 'SEHV 6: verilmis hazir test acilmadi';
  v := public.rpc_test_preview((select id from public.tests where slug = 'sm953-dv'));
  assert (v->>'own')::boolean, 'SEHV 6: oz test own=false';
  begin
    perform public.rpc_test_time_limit(current_setting('smoke.pt')::uuid, 5);
    raise exception 'SEHV 6: hazir testin muddeti deyisdi';
  exception when sqlstate '42501' then null;
  end;
  raise notice 'OK  6a · verilmis hazir test oxunur (own=false), idare olunmur';
end $$;
set request.jwt.claim.sub = '11110000-0000-0000-0000-0000000953f9';
do $$
begin
  begin
    perform public.rpc_test_preview(current_setting('smoke.pt')::uuid);
    raise exception 'SEHV 6: abunesiz yad muellim hazir testi gordu';
  exception when sqlstate '42501' then null;
  end;
  begin
    perform public.rpc_test_preview((select id from public.tests where slug = 'sm953-dv'));
    raise exception 'SEHV 6: yad muellim oz testimizi gordu';
  exception when sqlstate '42501' then null;
  end;
  raise notice 'OK  6b · abunesiz yad muellim: hazir test de, basqasinin testi de baglidir';
end $$;
reset role; reset request.jwt.claim.sub;
