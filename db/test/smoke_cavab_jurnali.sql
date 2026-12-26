-- =====================================================================
--  smoke_cavab_jurnali.sql : ortaq cavab jurnali (db/943)
--   1 · 5 yolun her biri (test, gundelik + tekrar slotu, movzu mesqi, sehv defteri, ders mesqi) bir cavaba
--       jurnalda DUZ BIR setir yazir; MEZMUN menbe ile eynidir (sual, ok, src, ref, komek, eminlik, saniye, params)
--   2 · tekrar gonderis (RPC redd edir) ve eyni acarla ikinci yazi - yeni setir yoxdur
--   3 · necenci cehd: jurnal + jurnaldan EVVELKI kohne cavab sayilir; kohne tarixce jurnala kocurulmur
--   4 · jurnal xetasi cavabi sindirmir, answer_log_errors-a yazilir (itki sessiz qalmir)
--   5 · nümunə hesab cavabi demo=true; ders / bacariq / fesil / qrup sualdan ve sagirdden doldurulur
--   6 · huquq: anon / authenticated jurnali birbase oxuya / yaza bilmir, yazi funksiyasini cagira bilmir
-- =====================================================================
\set ON_ERROR_STOP on
set client_min_messages = warning;

delete from public.answer_log; delete from public.answer_log_errors;
delete from public.mesq_assignments; delete from public.daily_packs; delete from public.practice; delete from public.mistakes;
delete from public.parent_sessions; delete from public.student_sessions;
delete from public.attempt_answers; delete from public.attempts; delete from public.assignments;
delete from public.students; delete from public.classes;
delete from public.test_questions tq using public.tests t where t.id = tq.test_id and t.owner_type = 'educator';
delete from public.tests where owner_type = 'educator';
delete from public.subscriptions; delete from public.account_members; delete from public.accounts;
delete from public.user_roles; delete from public.profiles; delete from auth.users;
delete from public.questions where ext_key like 'smkjur-%';
delete from public.topics where slug like 'smk-jur-%';

insert into auth.users (id, email) values ('11110000-0000-0000-0000-000000000943','jur@t.az'), ('11110000-0000-0000-0000-000000009430','jurdemo@t.az');
insert into public.accounts (id, type, name, owner_id, is_demo) values
  ('aaaa0000-0000-0000-0000-000000000943','tutor','Jurnal','11110000-0000-0000-0000-000000000943', false),
  ('aaaa0000-0000-0000-0000-000000009430','tutor','Jurnal demo','11110000-0000-0000-0000-000000009430', true);
insert into public.account_members values ('aaaa0000-0000-0000-0000-000000000943','11110000-0000-0000-0000-000000000943',true);
insert into public.subscriptions (account_id, plan_id, status, current_period_end)
select 'aaaa0000-0000-0000-0000-000000000943', p.id, 'active', now() + interval '30 days' from public.plans p where p.slug = 'repetitor-25';
insert into public.classes (id, account_id, teacher_id, kind, name, join_code, level_id) values
  ('cccc0000-0000-0000-0000-000000000943','aaaa0000-0000-0000-0000-000000000943','11110000-0000-0000-0000-000000000943',
   'tutor_group','Jurnal qrupu','JURQRP43', (select id from public.levels where code = '5' order by sort limit 1)),
  ('cccc0000-0000-0000-0000-000000009430','aaaa0000-0000-0000-0000-000000009430','11110000-0000-0000-0000-000000009430',
   'tutor_group','Demo qrupu','JURDEM43', (select id from public.levels where code = '5' order by sort limit 1));
insert into public.students (id, account_id, class_id, created_by, full_name, display_name, login_code, parent_code) values
  ('dddd0000-0000-0000-0000-000000000943','aaaa0000-0000-0000-0000-000000000943','cccc0000-0000-0000-0000-000000000943',
   '11110000-0000-0000-0000-000000000943','Nigar Jurnal','Nigar J.','JURNIG43','VJURNIG1'),
  ('dddd0000-0000-0000-0000-000000009430','aaaa0000-0000-0000-0000-000000009430','cccc0000-0000-0000-0000-000000009430',
   '11110000-0000-0000-0000-000000009430','Demo Jurnal','Demo J.','JURDEM01','VJURDEM1');

--  fesil + ders (yarpaq); 6 adi sual (q1-q6; q1 bacariq nisanli) + 2 mesq suali (m1, m2 - m2 sablon)
insert into public.topics (id, subject_id, level_id, slug, name, sort)
select 'eeee0000-0000-0000-0000-000000000940', s.id, l.id, 'smk-jur-fesil', 'Jurnal fesli', 9991
  from public.subjects s, public.levels l where s.slug = 'riyaziyyat' and l.code = '5';
insert into public.topics (id, subject_id, level_id, parent_id, slug, name, sort)
select 'eeee0000-0000-0000-0000-000000000941', s.id, l.id, 'eeee0000-0000-0000-0000-000000000940', 'smk-jur-ders1', 'Jurnal dersi', 1
  from public.subjects s, public.levels l where s.slug = 'riyaziyyat' and l.code = '5';
insert into public.questions (id, owner_type, subject_id, level_id, topic_id, tags, kind, body, explanation, difficulty, status, ext_key, params)
select x.id, 'platform', s.id, l.id, 'eeee0000-0000-0000-0000-000000000940', x.tags, 'single', x.body, 'izah', x.d,
       x.st::public.content_status, x.ek, x.par::jsonb
  from public.subjects s, public.levels l,
       (values
        ('ffff0000-0000-0000-0000-000000000941'::uuid, array['ders:smk-jur-ders1','bac:S1','eyni:G1'], 'jurnal sual 1', 1::smallint, 'published', 'smkjur-1', null),
        ('ffff0000-0000-0000-0000-000000000942'::uuid, array['ders:smk-jur-ders1'], 'jurnal sual 2', 1::smallint, 'published', 'smkjur-2', null),
        ('ffff0000-0000-0000-0000-000000000943'::uuid, array['ders:smk-jur-ders1'], 'jurnal sual 3', 2::smallint, 'published', 'smkjur-3', null),
        ('ffff0000-0000-0000-0000-000000000944'::uuid, array['ders:smk-jur-ders1'], 'jurnal sual 4', 2::smallint, 'published', 'smkjur-4', null),
        ('ffff0000-0000-0000-0000-000000000945'::uuid, array['ders:smk-jur-ders1'], 'jurnal sual 5', 1::smallint, 'published', 'smkjur-5', null),
        ('ffff0000-0000-0000-0000-000000000946'::uuid, array['ders:smk-jur-ders1'], 'jurnal sual 6', 1::smallint, 'published', 'smkjur-6', null),
        ('ffff0000-0000-0000-0000-000000000947'::uuid, array['ders:smk-jur-ders1','mesq'], 'jurnal mesq 1', 1::smallint, 'mesq', 'smkjur-m1', null),
        ('ffff0000-0000-0000-0000-000000000948'::uuid, array['ders:smk-jur-ders1','mesq'], 'jurnal {a} + {b}', 2::smallint, 'mesq', 'smkjur-m2',
         '{"vars": {"a": [100, 999], "b": [100, 999]}}')
       ) x(id, tags, body, d, st, ek, par)
 where s.slug = 'riyaziyyat' and l.code = '5';
insert into public.question_options (question_id, ord, body, is_correct)
select q.id, o.ord, case when q.params is null then o.b else o.tb end, o.ok
  from public.questions q,
       (values (1, 'duz', '{a+b}', true), (2, 'sehv-1', '{a+b+10}', false), (3, 'sehv-2', '{a+b-10}', false)) o(ord, b, tb, ok)
 where q.ext_key like 'smkjur-%';
create or replace function pg_temp.duz(p_q uuid) returns uuid language sql as $$
  select o.id from public.question_options o where o.question_id = p_q and o.is_correct limit 1 $$;
create or replace function pg_temp.sehv(p_q uuid) returns uuid language sql as $$
  select o.id from public.question_options o where o.question_id = p_q and not o.is_correct order by o.ord limit 1 $$;

--  muellim testi (q1-q4) + tapsiriq
insert into public.tests (id, owner_type, owner_id, program_id, subject_id, title, status)
select '77770000-0000-0000-0000-000000000943', 'educator', '11110000-0000-0000-0000-000000000943', p.id, s.id, 'Jurnal testi', 'published'
  from public.programs p, public.subjects s where p.slug = 'ibtidai' and s.slug = 'riyaziyyat';
insert into public.test_questions (test_id, question_id, ord)
select '77770000-0000-0000-0000-000000000943', id, row_number() over (order by ext_key)
  from public.questions where ext_key in ('smkjur-1','smkjur-2','smkjur-3','smkjur-4');
insert into public.assignments (class_id, test_id, assigned_by, opens_at, max_attempts)
values ('cccc0000-0000-0000-0000-000000000943', '77770000-0000-0000-0000-000000000943', '11110000-0000-0000-0000-000000000943', now() - interval '1 day', 3);

--  3: JURNALDAN EVVELKI kohne cavab - q3-e kecen ay (trigger sondurulur: jurnal yoxkenki hal)
update public.app_state set val = jsonb_build_object('start', now() - interval '1 minute') where key = 'answer_log';
alter table public.attempt_answers disable trigger trg_answer_log;
insert into public.attempts (id, student_id, test_id, class_id, status, finished_at, percent, score, max_score)
values ('88880000-0000-0000-0000-000000000943', 'dddd0000-0000-0000-0000-000000000943', '77770000-0000-0000-0000-000000000943',
        'cccc0000-0000-0000-0000-000000000943', 'submitted', now() - interval '30 days', 0, 0, 1);
insert into public.attempt_answers (attempt_id, question_id, topic_id, is_correct, answered_at)
values ('88880000-0000-0000-0000-000000000943', 'ffff0000-0000-0000-0000-000000000943', 'eeee0000-0000-0000-0000-000000000940', false, now() - interval '30 days');
alter table public.attempt_answers enable trigger trg_answer_log;
\echo '--- hazirliq tamam'

select set_config('j.tok', public.rpc_student_login('JURNIG43')->>'token', false) \g /dev/null

--  1a · test: q1 duz, q2 sehv, q3 duz, q4 sehv
do $$
declare tok text := current_setting('j.tok'); att uuid; ans jsonb := '[]'::jsonb; q uuid; n int;
begin
  att := (public.rpc_start_attempt(tok, '77770000-0000-0000-0000-000000000943')->>'attempt_id')::uuid;
  foreach q in array array['ffff0000-0000-0000-0000-000000000941','ffff0000-0000-0000-0000-000000000942',
                           'ffff0000-0000-0000-0000-000000000943','ffff0000-0000-0000-0000-000000000944']::uuid[] loop
    ans := ans || jsonb_build_array(jsonb_build_object('q', q, 'o', jsonb_build_array(
             case when q in ('ffff0000-0000-0000-0000-000000000941','ffff0000-0000-0000-0000-000000000943') then pg_temp.duz(q) else pg_temp.sehv(q) end)));
  end loop;
  perform public.rpc_submit_attempt(tok, att, ans);
  select count(*) into n from public.answer_log where src = 'test';
  assert n = 4, '1a test: 4 setir gozlenirdi, ' || n;
  --  mezmun = menbe (attempt_answers)
  assert not exists (
    select 1 from public.attempt_answers aa join public.attempts a on a.id = aa.attempt_id and a.id = att
      left join public.answer_log l on l.src = 'test' and l.ref = aa.id::text
     where l.id is null or l.question_id <> aa.question_id or l.ok is distinct from aa.is_correct
        or l.seconds is distinct from aa.seconds or l.sure is distinct from aa.sure
        or l.help <> 0 or l.student_id <> a.student_id), '1a test: mezmun menbe ile ferqlidir';
  assert (select ders = 'smk-jur-ders1' and skills = array['S1'] and eyni = array['G1'] and topic_id = 'eeee0000-0000-0000-0000-000000000940'
                 and class_id = 'cccc0000-0000-0000-0000-000000000943' and not demo
            from public.answer_log where src = 'test' and question_id = 'ffff0000-0000-0000-0000-000000000941'),
         '1a ders / bacariq / eyni ailesi / fesil / qrup / demo';
end $$;
\echo 'OK  1a · test: 4 cavab = 4 setir, mezmun attempt_answers ile eyni; ders, bacariq (bac:S1), eyni ailesi (eyni:G1), fesil, qrup'

--  3 · necenci cehd
do $$
begin
  assert (select try_no = 2 and not first_seen from public.answer_log where src = 'test' and question_id = 'ffff0000-0000-0000-0000-000000000943'),
         '3 q3: jurnaldan evvelki kohne cavab sayilmali idi (try_no 2)';
  assert (select try_no = 1 and first_seen from public.answer_log where src = 'test' and question_id = 'ffff0000-0000-0000-0000-000000000941'),
         '3 q1: ilk gorus';
  assert not exists (select 1 from public.answer_log where ref like '%' || '88880000-0000-0000-0000-000000000943' || '%')
     and (select count(*) from public.answer_log l join public.attempt_answers aa on aa.id::text = l.ref
           where aa.attempt_id = '88880000-0000-0000-0000-000000000943') = 0, '3 kohne cavab jurnala kocurulmeyib';
end $$;
\echo 'OK  3 · necenci cehd: kohne (jurnaldan evvelki) cavab sayilir, ozu jurnala kocurulmur'

--  1b · sehv defteri: q2 (testde sehv) -> duz
do $$
declare tok text := current_setting('j.tok'); r jsonb; l public.answer_log%rowtype; bad boolean := false;
begin
  --  956 (K-14): cehd qalan tapsiriqin suali defterde gizlidir - bundan sonra limit 1 (cehd bitib; yeni cehd yoxdur)
  update public.assignments set max_attempts = 1 where test_id = '77770000-0000-0000-0000-000000000943';
  r := public.rpc_student_mistake_answer(tok, 'ffff0000-0000-0000-0000-000000000942', pg_temp.duz('ffff0000-0000-0000-0000-000000000942'));
  select * into l from public.answer_log where src = 'sehv';
  assert l.id is not null and l.ok and l.question_id = 'ffff0000-0000-0000-0000-000000000942' and l.help = 0
     and l.try_no = 2 and not l.first_seen and l.detail = 'open', '1b sehv: ' || coalesce(row_to_json(l)::text, 'yox');
  --  ikinci defe (defter artiq gozlemir) - redd, yeni setir yox
  begin
    perform public.rpc_student_mistake_answer(tok, 'ffff0000-0000-0000-0000-000000000942', pg_temp.duz('ffff0000-0000-0000-0000-000000000942'));
  exception when others then bad := true; end;
  assert bad and (select count(*) from public.answer_log where src = 'sehv') = 1, '1b tekrar: yeni setir yazildi';
end $$;
\echo 'OK  1b · sehv defteri: 1 setir (2-ci cehd, ilk gorus deyil); tekrar gonderis - yeni setir yox'

--  1c · movzu mesqi
do $$
declare tok text := current_setting('j.tok'); r jsonb; q uuid; l public.answer_log%rowtype; bad boolean := false; at0 text;
begin
  r := public.rpc_student_practice_next(tok, 'eeee0000-0000-0000-0000-000000000940');
  q := (r->'question'->>'id')::uuid;
  assert q is not null, '1c movzu mesqi sual vermedi: ' || r::text;
  select cur->>'at' into at0 from public.practice where student_id = 'dddd0000-0000-0000-0000-000000000943';
  perform public.rpc_student_practice_answer(tok, 'eeee0000-0000-0000-0000-000000000940', q, array[pg_temp.duz(q)], null);
  select * into l from public.answer_log where src = 'mesq';
  assert l.id is not null and l.ok and l.question_id = q and l.help = 0
     and l.ref = 'dddd0000-0000-0000-0000-000000000943|eeee0000-0000-0000-0000-000000000940|' || q || '|' || at0,
     '1c mesq: ' || coalesce(row_to_json(l)::text, 'yox');
  begin
    perform public.rpc_student_practice_answer(tok, 'eeee0000-0000-0000-0000-000000000940', q, array[pg_temp.duz(q)], null);
  exception when others then bad := true; end;
  assert bad and (select count(*) from public.answer_log where src = 'mesq') = 1, '1c tekrar: yeni setir yazildi';
end $$;
\echo 'OK  1c · movzu mesqi: 1 setir, acar gosterilme anini daşıyır; tekrar gonderis - yeni setir yox'

--  1d · gundelik paket: q5 «yeni», q6 «tekrar» slotu
insert into public.daily_packs (student_id, day, items, answers)
values ('dddd0000-0000-0000-0000-000000000943', (now() at time zone 'Asia/Baku')::date,
        jsonb_build_array(app.daily_item('ffff0000-0000-0000-0000-000000000945', 'yeni'),
                          app.daily_item('ffff0000-0000-0000-0000-000000000946', 'tekrar')), '[]'::jsonb);
do $$
declare tok text := current_setting('j.tok'); bad boolean := false; d date := (now() at time zone 'Asia/Baku')::date;
begin
  perform public.rpc_student_daily_answer(tok, 'ffff0000-0000-0000-0000-000000000945', pg_temp.sehv('ffff0000-0000-0000-0000-000000000945'));
  begin
    perform public.rpc_student_daily_answer(tok, 'ffff0000-0000-0000-0000-000000000945', pg_temp.duz('ffff0000-0000-0000-0000-000000000945'));
  exception when others then bad := true; end;
  perform public.rpc_student_daily_answer(tok, 'ffff0000-0000-0000-0000-000000000946', pg_temp.duz('ffff0000-0000-0000-0000-000000000946'));
  assert bad, '1d tekrar gonderis redd olunmadi';
  assert (select count(*) from public.answer_log where src in ('gundelik', 'tekrar')) = 2, '1d: 2 setir gozlenirdi';
  assert (select src = 'gundelik' and detail = 'yeni' and ok = false and help = 0
                 and ref = 'dddd0000-0000-0000-0000-000000000943|' || d || '|ffff0000-0000-0000-0000-000000000945'
            from public.answer_log where question_id = 'ffff0000-0000-0000-0000-000000000945' and src in ('gundelik', 'tekrar')), '1d q5 mezmun';
  assert (select src = 'tekrar' and detail = 'tekrar' and ok from public.answer_log where question_id = 'ffff0000-0000-0000-0000-000000000946' and src in ('gundelik', 'tekrar')), '1d q6 mezmun';
  --  menbe ile mezmun: daily_packs.answers
  assert (select count(*) from public.daily_packs dp, jsonb_array_elements(dp.answers) a
            join public.answer_log l on l.question_id = (a->>'q')::uuid and l.src in ('gundelik', 'tekrar') and l.ok = (a->>'ok')::boolean
           where dp.student_id = 'dddd0000-0000-0000-0000-000000000943') = 2, '1d mezmun daily_packs ile ferqlidir';
end $$;
\echo 'OK  1d · gundelik paket: 2 cavab = 2 setir (yeni / tekrar slotu ayrilir), mezmun daily_packs ile eyni; tekrar - yeni setir yox'

--  1e · ders mesqi (muellim verir, sagird cavablayir; m2 sablon - params saxlanir)
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-000000000943';
select set_config('j.mq', (public.rpc_mesq_assign('cccc0000-0000-0000-0000-000000000943', 'eeee0000-0000-0000-0000-000000000941', null, null)->>'id'), false) \g /dev/null
reset role; reset request.jwt.claim.sub;
do $$
declare tok text := current_setting('j.tok'); mq uuid := current_setting('j.mq')::uuid; r jsonb; q uuid; i int; bad boolean := false;
begin
  for i in 1..2 loop
    r := public.rpc_student_mesq_next(tok, mq);
    q := (r->'question'->>'id')::uuid;
    exit when q is null;
    perform public.rpc_student_mesq_answer(tok, mq, q, array[pg_temp.duz(q)], null);
  end loop;
  assert (select count(*) from public.answer_log where src = 'ders_mesq') = 2, '1e: 2 setir gozlenirdi';
  assert not exists (
    select 1 from public.mesq_answers m
      left join public.answer_log l on l.src = 'ders_mesq' and l.ref = m.assignment_id || '|' || m.student_id || '|' || m.question_id
     where m.assignment_id = mq and m.is_correct is not null
       and (l.id is null or l.ok is distinct from m.is_correct or l.params is distinct from m.params or l.help <> 0)), '1e mezmun mesq_answers ile ferqlidir';
  assert (select params is not null from public.answer_log where src = 'ders_mesq' and question_id = 'ffff0000-0000-0000-0000-000000000948'),
         '1e sablon sualin reqemleri saxlanmayib';
  begin
    perform public.rpc_student_mesq_answer(tok, mq, q, array[pg_temp.duz(q)], null);
  exception when others then bad := true; end;
  assert bad and (select count(*) from public.answer_log where src = 'ders_mesq') = 2, '1e tekrar: yeni setir yazildi';
end $$;
\echo 'OK  1e · ders mesqi: 2 cavab = 2 setir, mezmun ve sablon reqemleri mesq_answers ile eyni; tekrar - yeni setir yox'

--  2 · eyni acarla ikinci yazi
do $$
declare n0 int := (select count(*) from public.answer_log); r text := (select ref from public.answer_log where src = 'test' limit 1);
begin
  perform app.answer_log_write('dddd0000-0000-0000-0000-000000000943', 'ffff0000-0000-0000-0000-000000000941', 'test', r, true, 0::smallint);
  assert (select count(*) from public.answer_log) = n0, '2 eyni acar ikinci defe yazildi';
  assert (select count(*) from public.answer_log where student_id = 'dddd0000-0000-0000-0000-000000000943') = 10, '2 cemi 10 setir gozlenirdi';
end $$;
\echo 'OK  2 · eyni (menbe, acar) ikinci defe yazilmir; cemi 10 cavab = 10 setir'

--  4 · jurnal xetasi cavabi sindirmir
alter table public.answer_log add constraint smk_jurnal_bagli check (false) not valid;
do $$
declare tok text := current_setting('j.tok'); r jsonb; e0 int := (select count(*) from public.answer_log_errors);
begin
  update public.mistakes set next_at = now() - interval '1 minute', status = 'open'
   where student_id = 'dddd0000-0000-0000-0000-000000000943' and question_id = 'ffff0000-0000-0000-0000-000000000944';
  r := public.rpc_student_mistake_answer(tok, 'ffff0000-0000-0000-0000-000000000944', pg_temp.duz('ffff0000-0000-0000-0000-000000000944'));
  assert (r->>'correct')::boolean, '4 cavab qebul olunmali idi: ' || r::text;
  assert (select count(*) from public.answer_log_errors) = e0 + 1, '4 xeta qeyd olunmadi';
  assert (select src = 'sehv' and err like '%smk_jurnal_bagli%' from public.answer_log_errors order by id desc limit 1), '4 xeta metni';
end $$;
alter table public.answer_log drop constraint smk_jurnal_bagli;
\echo 'OK  4 · jurnal yazilmayanda cavab qebul olunur, xeta answer_log_errors-da (itki gorunur)'

--  5 · nümunə hesab
do $$
begin
  perform app.answer_log_write('dddd0000-0000-0000-0000-000000009430', 'ffff0000-0000-0000-0000-000000000941', 'test', 'smk-demo-1', true, 0::smallint);
  assert (select demo from public.answer_log where ref = 'smk-demo-1'), '5 nümunə hesab cavabi demo=true olmali idi';
end $$;
--  5b · nümunə qurulusu: trigger gozleyir, sonda butun cavablar BIR defe jurnala (demo=true); bayraq sonda sonur
delete from public.app_state where key = 'demo_reset';
select (public.rpc_demo_reset())->>'ok' \g /dev/null
do $$
declare n_a int; n_l int;
begin
  select count(*) into n_a from public.attempt_answers aa join public.attempts a on a.id = aa.attempt_id
    join public.students s on s.id = a.student_id where s.account_id = app.demo_account();
  select count(*) into n_l from public.answer_log l join public.students s on s.id = l.student_id
   where s.account_id = app.demo_account() and l.demo;
  assert n_a > 100 and n_a = n_l, '5b nümunə: cavab ' || n_a || ', jurnal ' || n_l;
  assert coalesce(current_setting('app.answer_log_defer', true), '') <> 'on', '5b gozleme bayragi acıq qaldi';
end $$;
\echo 'OK  5 · nümunə hesab cavabi demo=true ile saxlanir; nümunə qurulusunun butun cavablari (bir defe) jurnalda'

--  6 · huquq
do $$
begin
  assert not has_table_privilege('anon', 'public.answer_log', 'SELECT') and not has_table_privilege('authenticated', 'public.answer_log', 'SELECT')
     and not has_table_privilege('anon', 'public.answer_log', 'INSERT') and not has_table_privilege('authenticated', 'public.answer_log', 'INSERT')
     and not has_table_privilege('authenticated', 'public.answer_log_errors', 'SELECT'), '6 jurnal cedveli acıqdir';
  assert not has_function_privilege('authenticated', 'app.answer_log_write(uuid, uuid, text, text, boolean, smallint, int, boolean, jsonb, text)', 'EXECUTE')
     and not has_function_privilege('anon', 'app.answer_log_write(uuid, uuid, text, text, boolean, smallint, int, boolean, jsonb, text)', 'EXECUTE'),
     '6 yazi funksiyasi acıqdir';
end $$;
\echo 'OK  6 · anon / authenticated jurnali oxuya, yaza, yazi funksiyasini cagira bilmir'
\echo 'CAVAB JURNALI: HAMISI KECDI'
