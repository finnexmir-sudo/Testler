-- =====================================================================
--  smoke_tapsiriq_netice.sql : tapsiriq neticeleri bir yerden (db/951)
--  A, B, D, E - F qrupunda (E bitirib, sonra deaktiv); C - F ikinci qrupunda
-- =====================================================================
\set ON_ERROR_STOP on
set client_min_messages = warning;

delete from public.class_plan_items; delete from public.class_plans;
delete from public.question_reports;
delete from public.attempt_answers; delete from public.attempts;
delete from public.assignments;     delete from public.student_sessions;
delete from public.students;        delete from public.classes;
delete from public.subscriptions;
delete from public.test_questions tq using public.tests t
 where t.id = tq.test_id and t.owner_type = 'educator';
delete from public.tests where owner_type = 'educator';
delete from public.account_members; delete from public.accounts;
delete from public.user_roles;      delete from public.profiles;
delete from auth.users;

insert into auth.users (id, email, raw_user_meta_data) values
  ('11110000-0000-0000-0000-0000000000f1','f@t.az','{"full_name":"Ferdi Muellim"}');
insert into public.accounts (id, type, name, owner_id) values
  ('aaaa0000-0000-0000-0000-0000000000f1','tutor','F hesabi',
   '11110000-0000-0000-0000-0000000000f1');
insert into public.account_members values
  ('aaaa0000-0000-0000-0000-0000000000f1','11110000-0000-0000-0000-0000000000f1',true);
insert into public.classes (id, account_id, teacher_id, kind, name, join_code) values
  ('cccc0000-0000-0000-0000-0000000000f1','aaaa0000-0000-0000-0000-0000000000f1',
   '11110000-0000-0000-0000-0000000000f1','tutor_group','F qrupu','KODFER01'),
  ('cccc0000-0000-0000-0000-0000000000f2','aaaa0000-0000-0000-0000-0000000000f1',
   '11110000-0000-0000-0000-0000000000f1','tutor_group','F ikinci','KODFER02');
--  A ve B eyni qrupda, C basqa qrupda
insert into public.students (id, account_id, class_id, created_by,
                             full_name, display_name, login_code) values
  ('5555000f-0000-0000-0000-0000000000f1','aaaa0000-0000-0000-0000-0000000000f1',
   'cccc0000-0000-0000-0000-0000000000f1','11110000-0000-0000-0000-0000000000f1',
   'Ferdi Bir','Ferdi B.','FERD0001'),
  ('5555000f-0000-0000-0000-0000000000f2','aaaa0000-0000-0000-0000-0000000000f1',
   'cccc0000-0000-0000-0000-0000000000f1','11110000-0000-0000-0000-0000000000f1',
   'Ferdi Iki','Ferdi I.','FERD0002'),
  ('5555000f-0000-0000-0000-0000000000f3','aaaa0000-0000-0000-0000-0000000000f1',
   'cccc0000-0000-0000-0000-0000000000f2','11110000-0000-0000-0000-0000000000f1',
   'Ferdi Uc','Ferdi U.','FERD0003'),
  ('5555000f-0000-0000-0000-0000000000f4','aaaa0000-0000-0000-0000-0000000000f1',
   'cccc0000-0000-0000-0000-0000000000f1','11110000-0000-0000-0000-0000000000f1',
   'Ferdi Dord','Ferdi D.','FERD0004'),
  ('5555000f-0000-0000-0000-0000000000f5','aaaa0000-0000-0000-0000-0000000000f1',
   'cccc0000-0000-0000-0000-0000000000f1','11110000-0000-0000-0000-0000000000f1',
   'Ferdi Bes','Ferdi E.','FERD0005');
--  yad muellim (huquq yoxlamasi)
insert into auth.users (id, email, raw_user_meta_data) values
  ('11110000-0000-0000-0000-0000000000f9','y@t.az','{"full_name":"Yad Muellim"}');

insert into public.subscriptions (account_id, plan_id, status, current_period_end)
select 'aaaa0000-0000-0000-0000-0000000000f1', p.id, 'active', now() + interval '30 days'
  from public.plans p where p.slug = 'repetitor-25';


\echo '--- hazirliq tamam'

--  test ve suallar; tapsiriqlar muellim adindan
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-0000000000f1';
do $$
declare t1 uuid; t2 uuid; t3 uuid; v jsonb;
begin
  select id into t1 from public.tests where slug = 'riy-3-vurma-1';
  select id into t2 from public.tests where slug = 'riy-3-qarisiq-1';
  select id into t3 from public.tests where slug = 'riy-3-analiz';
  perform set_config('smoke.t1', t1::text, false);
  perform set_config('smoke.t2', t2::text, false);
  perform set_config('smoke.t3', t3::text, false);
  v := public.rpc_assign_test('cccc0000-0000-0000-0000-0000000000f1', t1, now() + interval '7 days', 0, null);
  v := public.rpc_assign_test_many('cccc0000-0000-0000-0000-0000000000f1', t2,
         array['5555000f-0000-0000-0000-0000000000f1','5555000f-0000-0000-0000-0000000000f4']::uuid[],
         now() + interval '7 days', 1);
  v := public.rpc_assign_test('cccc0000-0000-0000-0000-0000000000f1', t3, now() + interval '7 days', 1, null);
end $$;
reset role; reset request.jwt.claim.sub;

--  cehdler (birbasa): A iki cehd (60, 90), B yarimciq, D hec ne, E (sonra deaktiv) bitirib 50
do $$
declare t1 uuid := current_setting('smoke.t1')::uuid; t2 uuid := current_setting('smoke.t2')::uuid;
        a1 uuid; a2 uuid; e1 uuid; d2 uuid; n int;
begin
  n := (select count(*) from public.test_questions where test_id = t1);
  insert into public.attempts (student_id, test_id, class_id, status, started_at, finished_at, percent)
  values ('5555000f-0000-0000-0000-0000000000f1', t1, 'cccc0000-0000-0000-0000-0000000000f1', 'submitted',
          now() - interval '2 days', now() - interval '2 days', 60) returning id into a1;
  insert into public.attempts (student_id, test_id, class_id, status, started_at, finished_at, percent)
  values ('5555000f-0000-0000-0000-0000000000f1', t1, 'cccc0000-0000-0000-0000-0000000000f1', 'submitted',
          now() - interval '1 day', now() - interval '1 day', 90) returning id into a2;
  insert into public.attempts (student_id, test_id, class_id, status)
  values ('5555000f-0000-0000-0000-0000000000f2', t1, 'cccc0000-0000-0000-0000-0000000000f1', 'in_progress');
  insert into public.attempts (student_id, test_id, class_id, status, started_at, finished_at, percent)
  values ('5555000f-0000-0000-0000-0000000000f5', t1, 'cccc0000-0000-0000-0000-0000000000f1', 'submitted',
          now() - interval '3 days', now() - interval '3 days', 50) returning id into e1;
  --  A-nin ilk cehdinde 2 duz cavab, qalani sehv
  insert into public.attempt_answers (attempt_id, question_id, is_correct)
  select a1, tq.question_id, row_number() over (order by tq.ord) <= 2 from public.test_questions tq where tq.test_id = t1;
  insert into public.attempt_answers (attempt_id, question_id, is_correct)
  select a2, tq.question_id, true from public.test_questions tq where tq.test_id = t1;
  --  hedefli t2: D bitirib 40
  insert into public.attempts (student_id, test_id, class_id, status, started_at, finished_at, percent)
  values ('5555000f-0000-0000-0000-0000000000f4', t2, 'cccc0000-0000-0000-0000-0000000000f1', 'submitted',
          now() - interval '1 hour', now() - interval '1 hour', 40) returning id into d2;
  update public.students set is_active = false where id = '5555000f-0000-0000-0000-0000000000f5';
  perform set_config('smoke.a1', a1::text, false);
  perform set_config('smoke.n1', n::text, false);
end $$;

-- 1 · qrup tapsirigi: alicilar, ilk cehd, cehd sayi, en yaxsi, islemeyene faiz yox
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-0000000000f1';
do $$
declare t1 uuid := current_setting('smoke.t1')::uuid; aid uuid; v jsonb; r jsonb; li jsonb;
begin
  select id into aid from public.assignments where test_id = t1;
  v := public.rpc_assignment_results(array[aid]);
  assert (v->>'group')::boolean, 'qrup olmali idi';
  assert jsonb_array_length(v->'students') = 4, 'alici 4 (3 aktiv + bitiren deaktiv): ' || (v->'students')::text;
  assert (v->>'targets')::int = 3, 'targets 3: ' || (v->>'targets');
  assert (v->>'done')::int = 2, 'done 2: ' || (v->>'done');
  assert (v->>'questions')::int = current_setting('smoke.n1')::int, 'sual sayi';
  --  siyahidaki setirle eyni reqemler (CLAUDE.md: eyni reqem iki yerde - eyni menbe)
  select x into li from jsonb_array_elements(public.rpc_class_assignments('cccc0000-0000-0000-0000-0000000000f1')->'items') x
   where (x->>'id')::uuid = aid;
  assert (li->>'done')::int = (v->>'done')::int and (li->>'targets')::int = (v->>'targets')::int,
    'siyahi ile ferq: ' || li::text;
  assert (li->>'avg')::int = (v->>'avg')::int, 'orta ferq: ' || (li->>'avg') || ' / ' || (v->>'avg');
  select x into r from jsonb_array_elements(v->'students') x where x->>'name' = 'Ferdi Bir';
  assert r->>'hal' = 'bitirib' and (r->>'percent')::int = 60 and (r->>'attempts')::int = 2
     and (r->>'best')::int = 90 and (r->>'correct')::int = 2
     and (r->>'attempt_id')::uuid = current_setting('smoke.a1')::uuid
     and jsonb_array_length(r->'all') = 2, 'A: ' || r::text;
  select x into r from jsonb_array_elements(v->'students') x where x->>'name' = 'Ferdi Iki';
  assert r->>'hal' = 'davam' and r->'percent' = 'null'::jsonb and r->'correct' = 'null'::jsonb, 'B: ' || r::text;
  select x into r from jsonb_array_elements(v->'students') x where x->>'name' = 'Ferdi Dord';
  assert r->>'hal' = 'baslamayib' and r->'percent' = 'null'::jsonb and (r->>'attempts')::int = 0, 'D: ' || r::text;
  select x into r from jsonb_array_elements(v->'students') x where x->>'name' = 'Ferdi Bes';
  assert r->>'hal' = 'bitirib' and not (r->>'active')::boolean and r->'best' = 'null'::jsonb, 'E: ' || r::text;
  assert not exists (select 1 from jsonb_array_elements(v->'students') x where x->>'name' = 'Ferdi Uc'), 'basqa qrup dusdu';
end $$;
\echo 'OK  1 · qrup tapsirigi: alicilar, ilk cehd + cehd sayi + en yaxsi, islemeyene faiz yox, siyahi ile eyni reqem'

-- 2 · hedefli: yalniz secilenler, butun qrup qatilmir
do $$
declare t2 uuid := current_setting('smoke.t2')::uuid; ids uuid[]; v jsonb; li jsonb;
begin
  select array_agg(id) into ids from public.assignments where test_id = t2;
  v := public.rpc_assignment_results(ids);
  assert not (v->>'group')::boolean, 'qrup olmamali idi';
  assert (select array_agg(x->>'name' order by x->>'name') from jsonb_array_elements(v->'students') x)
         = array['Ferdi Bir', 'Ferdi Dord'], 'alicilar: ' || (v->'students')::text;
  assert (v->>'targets')::int = 2 and (v->>'done')::int = 1 and (v->>'avg')::int = 40, 'say: ' || v::text;
  --  tek ferdi setir de isleyir
  v := public.rpc_assignment_results(array[(select id from public.assignments where test_id = t2
                                               and student_id = '5555000f-0000-0000-0000-0000000000f1')]);
  assert jsonb_array_length(v->'students') = 1 and v->'students'->0->>'hal' = 'baslamayib', 'tek: ' || v::text;
end $$;
\echo 'OK  2 · hedefli tapsiriq: yalniz secilmis sagirdler, tek setir de isleyir'

-- 2b · UX-07: rpc_lesson_prep gozleyen testleri ayrica verir (ad, son tarix, tapsiriq id-si), say = siyahi
do $$
declare v jsonb; r jsonb; t1 uuid := current_setting('smoke.t1')::uuid; t3 uuid := current_setting('smoke.t3')::uuid;
begin
  v := public.rpc_lesson_prep('cccc0000-0000-0000-0000-0000000000f1');
  select x into r from jsonb_array_elements(v->'pending') x where x->>'student_id' = '5555000f-0000-0000-0000-0000000000f4';
  assert (r->>'n')::int = jsonb_array_length(r->'items'), 'say ve siyahi ferqli: ' || r::text;
  assert (select array_agg((i->>'test_id')::uuid order by i->>'title') from jsonb_array_elements(r->'items') i)
         @> array[t1, t3] and jsonb_array_length(r->'items') = 2, 'D: t1 + t3 olmali idi (t2 bitirib): ' || r::text;
  assert (select bool_and(i ? 'id' and i ? 'closes_at' and i->>'title' <> '') from jsonb_array_elements(r->'items') i), 'sahe yoxdur';
  assert (select bool_and(exists (select 1 from public.assignments a where a.id = (i->>'id')::uuid and a.test_id = (i->>'test_id')::uuid))
            from jsonb_array_elements(r->'items') i), 'id tapsiriga uygun deyil';
  --  A t1-i bitirib - siyahida yoxdur
  select x into r from jsonb_array_elements(v->'pending') x where x->>'student_id' = '5555000f-0000-0000-0000-0000000000f1';
  assert not exists (select 1 from jsonb_array_elements(r->'items') i where (i->>'test_id')::uuid = t1), 'A: bitirdiyi test gozleyir';
end $$;
\echo 'OK  2b · gozleyen testler: ad, son tarix, tapsiriq id-si; say = siyahi; bitirilen yoxdur'

-- 3 · son tarix kecib: islemeyen «kecib»
reset role; reset request.jwt.claim.sub;
update public.assignments set opens_at = now() - interval '9 days', closes_at = now() - interval '1 day'
 where test_id = current_setting('smoke.t1')::uuid;
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-0000000000f1';
do $$
declare v jsonb; r jsonb;
begin
  v := public.rpc_assignment_results(array[(select id from public.assignments where test_id = current_setting('smoke.t1')::uuid)]);
  assert not (v->>'open')::boolean, 'bagli olmali idi';
  select x into r from jsonb_array_elements(v->'students') x where x->>'name' = 'Ferdi Dord';
  assert r->>'hal' = 'kecib', 'D: ' || r::text;
  select x into r from jsonb_array_elements(v->'students') x where x->>'name' = 'Ferdi Bir';
  assert r->>'hal' = 'bitirib', 'A: ' || r::text;
end $$;
\echo 'OK  3 · son tarix kecende islemeyen «vaxti kecib», bitiren «bitirib» qalir'

-- 4 · ferqli testler / bos / movcud olmayan id - redd
do $$
begin
  begin
    perform public.rpc_assignment_results((select array_agg(id) from public.assignments
                                           where test_id in (current_setting('smoke.t1')::uuid, current_setting('smoke.t3')::uuid)));
    raise exception 'ferqli testler qebul olundu';
  exception when sqlstate '22023' then null; end;
  begin
    perform public.rpc_assignment_results('{}'::uuid[]);
    raise exception 'bos qebul olundu';
  exception when sqlstate '22023' then null; end;
  begin
    perform public.rpc_assignment_results(array[gen_random_uuid()]);
    raise exception 'yox id qebul olundu';
  exception when sqlstate '22023' then null; end;
end $$;
\echo 'OK  4 · ferqli testler, bos siyahi, olmayan id - redd'

-- 5 · yad muellim gormur
reset role; reset request.jwt.claim.sub;
select set_config('smoke.aid', (select id from public.assignments where test_id = current_setting('smoke.t1')::uuid)::text, false) \gset
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-0000000000f9';
do $$
begin
  perform public.rpc_assignment_results(array[current_setting('smoke.aid')::uuid]);
  raise exception 'yad muellim gordu';
exception when sqlstate '42501' then null;
end $$;
\echo 'OK  5 · yad muellim baxa bilmir'

-- 6 · anon cagira bilmir
reset role; reset request.jwt.claim.sub;
do $$ begin
  assert not has_function_privilege('anon', 'public.rpc_assignment_results(uuid[])', 'execute'), 'anon cagira bilir';
end $$;
\echo 'OK  6 · anon cagira bilmir'
\echo 'TAPSIRIQ NETICELERI: BUTUN YOXLAMALAR KECDI'
