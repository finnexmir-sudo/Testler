-- =====================================================================
--  smoke_reyler_sayqaclar.sql : 30.11 reylerinden sayqac duzelisleri (db/941)
--   1 · rpc_student_tests 'stats': BUTUN tehvil verilmis cehdler (n, avg); yarimciq cehd sayilmir
--   2 · rpc_student_homework: sagirdin butun aciq yazili tapsiriqlari - en son tapsiriq
--       basqasina ferdi olsa da kohne umumi tapsiriq gorunur; basqa muellim aca bilmir
--   3 · valideyn zeif movzulari: esasli (>= alert_weak_min) evvel, ilkin sonra; firm ve last_at
-- =====================================================================
\set ON_ERROR_STOP on
set client_min_messages = warning;

delete from public.homework_done; delete from public.homework;
delete from public.attempt_answers; delete from public.attempts; delete from public.assignments;
delete from public.student_sessions; delete from public.parent_sessions;
delete from public.test_questions tq using public.tests t where t.id = tq.test_id and t.owner_type = 'educator';
delete from public.tests where owner_type = 'educator';
delete from public.students; delete from public.classes; delete from public.subscriptions;
delete from public.account_members; delete from public.accounts; delete from public.user_roles;
delete from public.profiles; delete from auth.users;

insert into auth.users (id, email) values
  ('11110000-0000-0000-0000-000000000941','rs@t.az'), ('11110000-0000-0000-0000-000000000942','rs2@t.az');
insert into public.accounts (id, type, name, owner_id) values
  ('aaaa0000-0000-0000-0000-000000000941','tutor','RS','11110000-0000-0000-0000-000000000941'),
  ('aaaa0000-0000-0000-0000-000000000942','tutor','RS2','11110000-0000-0000-0000-000000000942');
insert into public.account_members values
  ('aaaa0000-0000-0000-0000-000000000941','11110000-0000-0000-0000-000000000941',true),
  ('aaaa0000-0000-0000-0000-000000000942','11110000-0000-0000-0000-000000000942',true);
insert into public.subscriptions (account_id, plan_id, status, current_period_end)
select 'aaaa0000-0000-0000-0000-000000000941', p.id, 'active', now() + interval '30 days' from public.plans p where p.slug = 'repetitor-25';
insert into public.classes (id, account_id, teacher_id, kind, name, join_code, level_id)
values ('cccc0000-0000-0000-0000-000000000941','aaaa0000-0000-0000-0000-000000000941','11110000-0000-0000-0000-000000000941',
        'tutor_group','RS qrup','RSQRUP41', (select id from public.levels where code = '5' order by sort limit 1));
insert into public.students (id, account_id, class_id, created_by, full_name, display_name, login_code, parent_code) values
  ('dddd0000-0000-0000-0000-000000000941','aaaa0000-0000-0000-0000-000000000941','cccc0000-0000-0000-0000-000000000941',
   '11110000-0000-0000-0000-000000000941','Ayan Sayqac','Ayan S.','RSAYAN41','VRSAYAN1'),
  ('dddd0000-0000-0000-0000-000000000942','aaaa0000-0000-0000-0000-000000000941','cccc0000-0000-0000-0000-000000000941',
   '11110000-0000-0000-0000-000000000941','Orxan Sayqac','Orxan S.','RSORXA41','VRSORXA1');

do $$
declare v_t uuid; v_q uuid[]; tA uuid; tB uuid; a1 uuid; i int;
begin
  insert into public.tests (owner_type, owner_id, program_id, subject_id, title, status)
  select 'educator', '11110000-0000-0000-0000-000000000941', p.id, s.id, 'RS test', 'published'
    from public.programs p, public.subjects s where p.slug = 'ibtidai' and s.slug = 'riyaziyyat' returning id into v_t;
  select array_agg(id) into v_q from (select id from public.questions where owner_type = 'platform' and status = 'published' order by id limit 13) x;
  select id into tA from public.topics where parent_id is null order by slug limit 1;
  select id into tB from public.topics where parent_id is null and id <> tA order by slug limit 1;
  perform set_config('rs.tA', tA::text, false); perform set_config('rs.tB', tB::text, false);
  --  1: uc tehvil verilmis cehd (60, 80, 100) + bir yarimciq
  insert into public.attempts (student_id, test_id, class_id, status, finished_at, percent, score, max_score)
  values ('dddd0000-0000-0000-0000-000000000941', v_t, 'cccc0000-0000-0000-0000-000000000941', 'submitted', now() - interval '3 days', 60, 6, 10),
         ('dddd0000-0000-0000-0000-000000000941', v_t, 'cccc0000-0000-0000-0000-000000000941', 'submitted', now() - interval '2 days', 80, 8, 10),
         ('dddd0000-0000-0000-0000-000000000941', v_t, 'cccc0000-0000-0000-0000-000000000941', 'submitted', now() - interval '1 day', 100, 10, 10);
  insert into public.attempts (student_id, test_id, class_id, status)
  values ('dddd0000-0000-0000-0000-000000000941', v_t, 'cccc0000-0000-0000-0000-000000000941', 'in_progress');
  --  3: movzu A - 3 cavab, hamisi sehv (ilkin); movzu B - 10 cavab, 4 duz = 40% (esasli)
  select id into a1 from public.attempts where student_id = 'dddd0000-0000-0000-0000-000000000941' and percent = 100;
  for i in 1..3 loop
    insert into public.attempt_answers (attempt_id, question_id, topic_id, is_correct) values (a1, v_q[i], tA, false);
  end loop;
  for i in 1..10 loop
    insert into public.attempt_answers (attempt_id, question_id, topic_id, is_correct) values (a1, v_q[3 + i], tB, i <= 4);
  end loop;
  --  2: kohne UMUMI yazili tapsiriq (Ayan etmeyib) + EN SON tapsiriq Orxana FERDI
  insert into public.homework (class_id, created_by, body, created_at)
  values ('cccc0000-0000-0000-0000-000000000941', '11110000-0000-0000-0000-000000000941', 'Kohne umumi: 12-ci sehife', now() - interval '2 days');
  insert into public.homework (class_id, created_by, body, student_id, created_at)
  values ('cccc0000-0000-0000-0000-000000000941', '11110000-0000-0000-0000-000000000941', 'Orxana ferdi', 'dddd0000-0000-0000-0000-000000000942', now());
end $$;
\echo '--- hazirliq tamam'

--  1
do $$
declare v jsonb;
begin
  v := public.rpc_student_tests(public.rpc_student_login('RSAYAN41')->>'token');
  --  942 (B7): uc cehd EYNI testdedir -> 1 test, 2 tekrar cehd, orta = ilk cehd (60)
  assert (v->'stats'->>'n')::int = 1 and (v->'stats'->>'repeats')::int = 2 and (v->'stats'->>'avg')::int = 60,
         '1 stats: ' || coalesce(v->>'stats', 'yox');
end $$;
\echo 'OK  1 · stats: eyni testde 3 cehd = 1 test + 2 tekrar, orta ilk cehd (942); yarimciq sayilmir'

--  2
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-000000000941';
do $$
declare v jsonb; p jsonb;
begin
  p := public.rpc_lesson_prep('cccc0000-0000-0000-0000-000000000941');
  assert p->'hw'->>'body' = 'Orxana ferdi', '2 hazirliq: kohne kart yalniz en son tapsirigi gorur';
  v := public.rpc_student_homework('dddd0000-0000-0000-0000-000000000941');
  assert jsonb_array_length(v) = 1 and v->0->>'body' = 'Kohne umumi: 12-ci sehife' and not (v->0->>'done')::boolean,
         '2 Ayan: kohne umumi tapsiriq gorunmeli, Orxanin ferdisi yox: ' || v::text;
  v := public.rpc_student_homework('dddd0000-0000-0000-0000-000000000942');
  assert jsonb_array_length(v) = 2, '2 Orxan: umumi + ferdi: ' || v::text;
end $$;
reset role; reset request.jwt.claim.sub;
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-000000000942';
do $$
declare bad boolean := false;
begin
  begin perform public.rpc_student_homework('dddd0000-0000-0000-0000-000000000941');
  exception when insufficient_privilege then bad := true; end;
  assert bad, '2 basqa muellim sagirdin tapsiriqlarini acdi';
  assert not has_function_privilege('anon', 'public.rpc_student_homework(uuid)', 'EXECUTE'), '2 anon';
end $$;
reset role; reset request.jwt.claim.sub;
\echo 'OK  2 · rpc_student_homework: kohne umumi tapsiriq gorunur (en son basqasina ferdi olsa da); basqa muellim, anon - yox'

--  3
do $$
declare v jsonb; w jsonb; tok text;
begin
  --  ayri ifade: rpc_parent_home STABLE-dir, eyni ifadede yaranan sessiyani gormur
  tok := public.rpc_parent_login('VRSAYAN1')->>'token';
  v := public.rpc_parent_home(tok);
  w := v->'weak';
  assert jsonb_array_length(w) = 2, '3 iki zeif movzu: ' || coalesce(w::text, 'null');
  assert (w->0->>'firm')::boolean and (w->0->>'answers')::int = 10 and (w->0->>'percent')::int = 40,
         '3 birinci esasli movzu (10 cavab, 40%): ' || w->>0;
  --  942 (B8): az cavabli movzu valideyne FAIZSIZ gelir («Əlavə yoxlayın»)
  assert not (w->1->>'firm')::boolean and (w->1->>'answers')::int = 3 and w->1->'percent' = 'null'::jsonb
         and w->1->>'last_at' is not null, '3 ikinci az cavabli (3 cavab, faizsiz), last_at var: ' || w->>1;
end $$;
\echo 'OK  3 · valideyn: esasli 40% (10 cavab) ilkin 0%-den (3 cavab) evvel; firm, last_at'
\echo 'REYLER SAYQACLAR: HAMISI KECDI'
