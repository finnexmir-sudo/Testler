-- =====================================================================
--  smoke_sehv_gizli.sql : 956 (K-14) - sehv defteri cehdi qalan testin suallarini gizledir
--    1. 1-ci cehd (2 cehdli tapsiriq): sehv defterde YAZILIR, amma rpc_student_mistakes-de
--       gorunmur (open / due / movzular / suallar 0)
--    2. gizli suala rpc_student_mistake_answer - «defterde gozlemir» (acar / izah qaytarilmir)
--    3. gundelik paketde (hec bir yerde) gizli sual yoxdur (classic ve family)
--    4. limit dolanda (2-ci cehd) suallar defterde gorunur, cavab qebul olunur, paketde «sehv» yerinde
--    5. limitsiz tapsiriq: gizli; tapsiriq baglananda gorunur
--    6. app.sehv_gizli_suallar anon / authenticated ucun bagli
--  Cedvelleri temizleyir (yerli sinaq bazasi ucundur).
-- =====================================================================
\set ON_ERROR_STOP on
set client_min_messages = notice;

delete from public.class_plan_items; delete from public.class_plans;
delete from public.mistakes; delete from public.daily_packs;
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
 where test_id in (select id from public.tests where slug = 'sm956-dv');
delete from public.tests where slug = 'sm956-dv';
delete from public.question_options
 where question_id in (select id from public.questions
                        where topic_id in (select id from public.topics where slug = 'sm956-top'));
delete from public.questions
 where topic_id in (select id from public.topics where slug = 'sm956-top');
delete from public.topics where slug = 'sm956-top';

insert into auth.users (id, email, raw_user_meta_data) values
  ('11110000-0000-0000-0000-0000000956f1','sg956@t.az','{"full_name":"Sg Muellim"}');
insert into public.accounts (id, type, name, owner_id) values
  ('aaaa0000-0000-0000-0000-0000000956f1','tutor','Sg hesabi','11110000-0000-0000-0000-0000000956f1');
insert into public.account_members values
  ('aaaa0000-0000-0000-0000-0000000956f1','11110000-0000-0000-0000-0000000956f1',true);
--  'weak' ve 'topics' YALNIZ odenisli hesabda qayidir (133) - abune lazimdir
insert into public.subscriptions (account_id, plan_id, status, current_period_end)
select 'aaaa0000-0000-0000-0000-0000000956f1', p.id, 'active', now() + interval '30 days'
  from public.plans p where p.slug = 'repetitor-25';
insert into public.classes (id, account_id, teacher_id, kind, name, join_code) values
  ('cccc0000-0000-0000-0000-0000000956f1','aaaa0000-0000-0000-0000-0000000956f1',
   '11110000-0000-0000-0000-0000000956f1','tutor_group','Sg qrup','KODSG956');
insert into public.students (id, account_id, class_id, created_by, full_name, display_name, login_code) values
  ('5555000f-0000-0000-0000-0000000956f1','aaaa0000-0000-0000-0000-0000000956f1',
   'cccc0000-0000-0000-0000-0000000956f1','11110000-0000-0000-0000-0000000956f1',
   'Qrafik Sagird','Qrafik S.','SGIZ0956');

--  ---- iki PLATFORMA suali: biri sekilli, biri sekilsiz.
--  media_url yalniz platforma sualinda ola biler (188-deki CHECK).
do $$
declare v_subj uuid; v_lev uuid; v_prg uuid; v_top uuid; v_q1 uuid; v_q2 uuid; v_q3 uuid; v_t uuid;
begin
  select id into v_subj from public.subjects where slug = 'riyaziyyat';
  select id into v_lev  from public.levels   limit 1;
  select id into v_prg  from public.programs where slug = 'orta';
  insert into public.topics (subject_id, level_id, parent_id, name, slug, sort)
       values (v_subj, v_lev, null, 'SINAQ sehv gizli 956', 'sm956-top', 995)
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
       values ('educator', '11110000-0000-0000-0000-0000000956f1', v_prg, v_subj, v_lev,
               'sm956-dv', 'Sg sinagi', 'published', 50)
    returning id into v_t;
  insert into public.test_questions (test_id, question_id, ord) values (v_t, v_q1, 1), (v_t, v_q2, 2), (v_t, v_q3, 3);
  --  956: gundelik paket (>= 3 sual) qurulsun - sinfin seviyyesi + movzuda 3 elave sual
  update public.classes set level_id = v_lev where id = 'cccc0000-0000-0000-0000-0000000956f1';
  for i in 1..3 loop
    insert into public.questions (owner_type, subject_id, level_id, topic_id, kind, body, points)
         values ('platform', v_subj, v_lev, v_top, 'single', 'Elave sual ' || i, 1) returning id into v_q2;
    insert into public.question_options (question_id, ord, body, is_correct) values
      (v_q2, 1, 'Duz ' || i, true), (v_q2, 2, 'Sehv ' || i, false);
  end loop;

  insert into public.assignments (test_id, class_id, assigned_by, opens_at, max_attempts)
       values (v_t, 'cccc0000-0000-0000-0000-0000000956f1',
               '11110000-0000-0000-0000-0000000956f1', now() - interval '1 hour', 2);
end $$;

\echo '--- hazirliq tamam'


create or replace function pg_temp.ans(t uuid) returns jsonb language sql as $$
  --  q1 SEHV, q2 DUZ, q3 BURAXILIR
  select jsonb_agg(x) from (
    select jsonb_build_object('q', q.id, 'o',
      case when tq.ord = 1 then jsonb_build_array((select o.id from public.question_options o where o.question_id = q.id and not o.is_correct order by o.ord limit 1))
           when tq.ord = 2 then jsonb_build_array((select o.id from public.question_options o where o.question_id = q.id and o.is_correct limit 1))
           else '[]'::jsonb end) x
      from public.test_questions tq join public.questions q on q.id = tq.question_id
     where tq.test_id = t order by tq.ord) z
$$;
create or replace function pg_temp.q1() returns uuid language sql as $$
  select tq.question_id from public.test_questions tq join public.tests t on t.id = tq.test_id
   where t.slug = 'sm956-dv' and tq.ord = 1
$$;
--  gundelik paketde q1 varmi (classic / family, istenilen yerde)
create or replace function pg_temp.paketde(st uuid, fam boolean) returns boolean language sql as $$
  select exists (select 1 from jsonb_array_elements(case when fam then app.daily_build_family(st) else app.daily_build_classic(st) end) e
                  where e->>'q' = pg_temp.q1()::text)
$$;

do $$
declare tok text; t1 uuid; att uuid; v jsonb; e text;
  st uuid := '5555000f-0000-0000-0000-0000000956f1';
begin
  select id into t1 from public.tests where slug = 'sm956-dv';
  tok := public.rpc_student_login('SGIZ0956')->>'token';
  att := (public.rpc_start_attempt(tok, t1)->>'attempt_id')::uuid;
  v := public.rpc_submit_attempt(tok, att, pg_temp.ans(t1));
  assert (v->>'can_retry')::boolean, 'SEHV 1: 2-ci cehd olmali idi';
  assert exists (select 1 from public.mistakes where student_id = st and question_id = pg_temp.q1() and status <> 'closed'),
    'SEHV 1: sehv defterde yazilmadi';
  update public.mistakes set next_at = now() - interval '1 minute' where student_id = st;
  assert app.sehv_gizli_suallar(st) @> array[pg_temp.q1()], 'SEHV 1: gizli siyahida yoxdur';
  v := public.rpc_student_mistakes(tok, null, 10);
  assert (v->>'open')::int = 0 and (v->>'review')::int = 0 and (v->>'due')::int = 0
     and jsonb_array_length(v->'topics') = 0 and jsonb_array_length(v->'items') = 0,
    'SEHV 1: cehd qalanda defterde gorundu ' || v::text;
  raise notice 'OK  1 · 1-ci cehd: sehv yazildi, amma defterde gorunmur (open/due/movzu/sual 0)';

  begin
    v := public.rpc_student_mistake_answer(tok, pg_temp.q1(),
           (select o.id from public.question_options o where o.question_id = pg_temp.q1() and o.is_correct limit 1));
    raise exception 'SEHV 2: gizli suala cavab qebul olundu %', v;
  exception when sqlstate '22023' then
    get stacked diagnostics e = message_text;
    assert e like '%gozlemir%', 'SEHV 2: basqa xeta ' || e;
  end;
  raise notice 'OK  2 · gizli suala cavab: «defterde gozlemir», acar / izah qaytarilmir';

  --  paket qurulur (bos deyil) - yoxlama bos paketle «kecmesin»
  assert jsonb_array_length(app.daily_build_classic(st)) >= 3, 'SEHV 3: paket qurulmadi';
  for i in 1..5 loop
    assert not pg_temp.paketde(st, false) and not pg_temp.paketde(st, true), 'SEHV 3: gundelik paketde gizli sual';
  end loop;
  raise notice 'OK  3 · gundelik paketde gizli sual yoxdur (classic, family; 5 dəfə)';

  att := (public.rpc_start_attempt(tok, t1)->>'attempt_id')::uuid;
  v := public.rpc_submit_attempt(tok, att, pg_temp.ans(t1));
  assert not (v->>'can_retry')::boolean, 'SEHV 4: limit dolmali idi';
  update public.mistakes set next_at = now() - interval '1 minute' where student_id = st;
  assert cardinality(app.sehv_gizli_suallar(st)) = 0, 'SEHV 4: limit dolub, yene gizli';
  v := public.rpc_student_mistakes(tok, null, 10);
  assert (v->>'due')::int >= 1 and v->'items' @> jsonb_build_array(jsonb_build_object('qid', pg_temp.q1())),
    'SEHV 4: limit dolanda defterde gorunmedi ' || v::text;
  assert exists (select 1 from jsonb_array_elements(app.daily_build_classic(st)) pk
                  where pk->>'q' = pg_temp.q1()::text and pk->>'src' = 'sehv'), 'SEHV 4: paketde «sehv» yerinde gorunmedi (classic)';
  v := public.rpc_student_mistake_answer(tok, pg_temp.q1(),
         (select o.id from public.question_options o where o.question_id = pg_temp.q1() and o.is_correct limit 1));
  assert (v->>'correct')::boolean, 'SEHV 4: cavab qebul olunmadi ' || v::text;
  raise notice 'OK  4 · limit dolanda: defterde gorunur, paketde «sehv», cavab qebul olunur';
end $$;

do $$
declare tok text; t1 uuid; att uuid; v jsonb;
  st uuid := '5555000f-0000-0000-0000-0000000956f1';
begin
  select id into t1 from public.tests where slug = 'sm956-dv';
  delete from public.mistakes where student_id = st;
  delete from public.attempt_answers where attempt_id in (select id from public.attempts where test_id = t1);
  delete from public.attempts where test_id = t1;
  update public.assignments set max_attempts = 0 where test_id = t1;
  tok := public.rpc_student_login('SGIZ0956')->>'token';
  att := (public.rpc_start_attempt(tok, t1)->>'attempt_id')::uuid;
  v := public.rpc_submit_attempt(tok, att, pg_temp.ans(t1));
  update public.mistakes set next_at = now() - interval '1 minute' where student_id = st;
  v := public.rpc_student_mistakes(tok, null, 10);
  assert (v->>'due')::int = 0 and jsonb_array_length(v->'items') = 0, 'SEHV 5: limitsizde gorundu ' || v::text;
  update public.assignments set closes_at = now() - interval '1 minute' where test_id = t1;
  v := public.rpc_student_mistakes(tok, null, 10);
  assert (v->>'due')::int >= 1 and v->'items' @> jsonb_build_array(jsonb_build_object('qid', pg_temp.q1())),
    'SEHV 5: baglananda gorunmedi ' || v::text;
  raise notice 'OK  5 · limitsiz tapsiriq gizli, baglananda defterde gorunur';
  assert not has_function_privilege('anon', 'app.sehv_gizli_suallar(uuid)', 'execute')
     and not has_function_privilege('authenticated', 'app.sehv_gizli_suallar(uuid)', 'execute'), 'SEHV 6: huquq aciq';
  raise notice 'OK  6 · app.sehv_gizli_suallar anon / authenticated ucun bagli';
end $$;
