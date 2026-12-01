-- =====================================================================
--  smoke_gostericiler.sql : «eyni gosterici = eyni deyer» (db/942, B7/B8 qerari 01.12)
--  Bir sagird ucun muellim, sagird ve valideyn RPC-leri EYNI reqemi qaytarmalidir:
--   1 · test sayi = ferqli testler, tekrar cehd ayrica; orta = her testin ILK cehdi;
--       diaqnostika ortaya ve saya dusmur  (rpc_student_tests, rpc_student_report,
--       rpc_parent_home, rpc_class_report, rpc_class_students, rpc_groups_summary, rpc_home)
--   2 · zeif movzu: < 60 % ve >= 6 cavab; azdirsa sagird/valideyn faizsiz, muellim faizli;
--       sagird ve valideyn EYNI siyahi ve sira; bir sabit (alert_weak_min = min_topic_answers = 6)
--   3 · abunesiz hesab (beta): tarixce kesilmir - muellim kartı sagird ekrani ile eyni
--   4 · tapsiriq veziyyeti: planlasdirilib / gozleyir / gecikib / edilib - muellim, sagird,
--       valideyn eyni qayda; Siqnallarda yalniz gecikmis yazili tapsiriq
--  Yeni RPC eyni gostericini qaytaranda bura elave olunur.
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

--  A = abuneli hesab, B = abunesiz hesab
insert into auth.users (id, email) values
  ('11110000-0000-0000-0000-0000000009a1','gA@t.az'), ('11110000-0000-0000-0000-0000000009b1','gB@t.az');
insert into public.accounts (id, type, name, owner_id) values
  ('aaaa0000-0000-0000-0000-0000000009a1','tutor','GA','11110000-0000-0000-0000-0000000009a1'),
  ('aaaa0000-0000-0000-0000-0000000009b1','tutor','GB','11110000-0000-0000-0000-0000000009b1');
insert into public.account_members values
  ('aaaa0000-0000-0000-0000-0000000009a1','11110000-0000-0000-0000-0000000009a1',true),
  ('aaaa0000-0000-0000-0000-0000000009b1','11110000-0000-0000-0000-0000000009b1',true);
insert into public.subscriptions (account_id, plan_id, status, current_period_end)
select 'aaaa0000-0000-0000-0000-0000000009a1', p.id, 'active', now() + interval '30 days' from public.plans p where p.slug = 'repetitor-25';
insert into public.classes (id, account_id, teacher_id, kind, name, join_code, level_id) values
  ('cccc0000-0000-0000-0000-0000000009a1','aaaa0000-0000-0000-0000-0000000009a1','11110000-0000-0000-0000-0000000009a1',
   'tutor_group','GA qrup','GAQRUP91', (select id from public.levels where code = '5' order by sort limit 1)),
  ('cccc0000-0000-0000-0000-0000000009b1','aaaa0000-0000-0000-0000-0000000009b1','11110000-0000-0000-0000-0000000009b1',
   'tutor_group','GB qrup','GBQRUP91', (select id from public.levels where code = '5' order by sort limit 1));
insert into public.students (id, account_id, class_id, created_by, full_name, display_name, login_code, parent_code) values
  ('dddd0000-0000-0000-0000-0000000009a1','aaaa0000-0000-0000-0000-0000000009a1','cccc0000-0000-0000-0000-0000000009a1',
   '11110000-0000-0000-0000-0000000009a1','Leyla Gosterici','Leyla G.','GALEYL91','VGALEYL1'),
  ('dddd0000-0000-0000-0000-0000000009b1','aaaa0000-0000-0000-0000-0000000009b1','cccc0000-0000-0000-0000-0000000009b1',
   '11110000-0000-0000-0000-0000000009b1','Tural Gosterici','Tural G.','GBTURA91','VGBTURA1');

do $$
declare v_q uuid[]; tA uuid; tB uuid; tC uuid; tD uuid; t1 uuid; t2 uuid; tdg uuid; tf uuid; tz uuid;
        a uuid; ad uuid; i int; L uuid := 'dddd0000-0000-0000-0000-0000000009a1'; c uuid := 'cccc0000-0000-0000-0000-0000000009a1';
begin
  select array_agg(id) into v_q from (select id from public.questions where owner_type = 'platform' and status = 'published' order by id limit 30) x;
  select id into tA from public.topics where parent_id is null order by slug limit 1;
  select id into tB from public.topics where parent_id is null order by slug offset 1 limit 1;
  select id into tC from public.topics where parent_id is null order by slug offset 2 limit 1;
  select id into tD from public.topics where parent_id is null order by slug offset 3 limit 1;
  perform set_config('g.tA', tA::text, false); perform set_config('g.tB', tB::text, false);
  perform set_config('g.tC', tC::text, false); perform set_config('g.tD', tD::text, false);

  insert into public.tests (owner_type, owner_id, program_id, subject_id, title, status)
  select 'educator', '11110000-0000-0000-0000-0000000009a1', p.id, s.id, 'G test 1', 'published'
    from public.programs p, public.subjects s where p.slug = 'ibtidai' and s.slug = 'riyaziyyat' returning id into t1;
  insert into public.tests (owner_type, owner_id, program_id, subject_id, title, status)
  select 'educator', '11110000-0000-0000-0000-0000000009a1', p.id, s.id, 'G test 2', 'published'
    from public.programs p, public.subjects s where p.slug = 'ibtidai' and s.slug = 'riyaziyyat' returning id into t2;
  insert into public.tests (owner_type, owner_id, program_id, subject_id, title, status, is_diagnostic)
  select 'educator', '11110000-0000-0000-0000-0000000009a1', p.id, s.id, 'G diaqnostika', 'published', true
    from public.programs p, public.subjects s where p.slug = 'ibtidai' and s.slug = 'riyaziyyat' returning id into tdg;
  --  tapsiriq ucun: gelecekde acilacaq (tf) ve bitmis (tz) testler
  insert into public.tests (owner_type, owner_id, program_id, subject_id, title, status)
  select 'educator', '11110000-0000-0000-0000-0000000009a1', p.id, s.id, 'G planli', 'published'
    from public.programs p, public.subjects s where p.slug = 'ibtidai' and s.slug = 'riyaziyyat' returning id into tf;
  insert into public.tests (owner_type, owner_id, program_id, subject_id, title, status)
  select 'educator', '11110000-0000-0000-0000-0000000009a1', p.id, s.id, 'G bitmis', 'published'
    from public.programs p, public.subjects s where p.slug = 'ibtidai' and s.slug = 'riyaziyyat' returning id into tz;
  perform set_config('g.t1', t1::text, false); perform set_config('g.t2', t2::text, false);

  --  1: test 1 - ilk cehd 60, tekrar 90; test 2 - 80; diaqnostika - 20.
  --     Gozlenen: 2 test · 1 tekrar cehd · orta 70 (60 ve 80); diaqnostika ve tekrar ortaya dusmur.
  insert into public.attempts (student_id, test_id, class_id, status, finished_at, percent, score, max_score) values
    (L, t1, c, 'submitted', now() - interval '5 days', 60, 6, 10),
    (L, t1, c, 'submitted', now() - interval '4 days', 90, 9, 10),
    (L, t2, c, 'submitted', now() - interval '3 days', 80, 8, 10);
  insert into public.attempts (student_id, test_id, class_id, status, finished_at, percent, score, max_score)
  values (L, tdg, c, 'submitted', now() - interval '6 days', 20, 2, 10) returning id into ad;
  select id into a from public.attempts where student_id = L and percent = 90;
  --  2: movzu A - 3 cavab, 0 duz (az cavab); B - 10 cavab, 4 duz = 40 % (esasli);
  --     C - 6 cavab, 3 duz = 50 % (tam heddde: esasli) - DIAQNOSTIKADAN (cavablari movzuya duser);
  --     D - 5 cavab, 0 duz (az cavab, heddden bir eksik)
  for i in 1..3  loop insert into public.attempt_answers (attempt_id, question_id, topic_id, is_correct) values (a,  v_q[i],      tA, false); end loop;
  for i in 1..10 loop insert into public.attempt_answers (attempt_id, question_id, topic_id, is_correct) values (a,  v_q[3 + i],  tB, i <= 4); end loop;
  for i in 1..6  loop insert into public.attempt_answers (attempt_id, question_id, topic_id, is_correct) values (ad, v_q[13 + i], tC, i <= 3); end loop;
  for i in 1..5  loop insert into public.attempt_answers (attempt_id, question_id, topic_id, is_correct) values (a,  v_q[19 + i], tD, false); end loop;

  --  4: tapsiriqlar.  t1 - acıq, edilib; tf - sabah acilir (planlasdirilib); tz - dunen baglanib, edilmeyib (gecikib);
  --     t2 - acıq, son tarix yoxdur ... edilib; ferdi yox.  Yazili: dunen son tarix (gecikib), bu gun (gozleyir), edilib.
  insert into public.assignments (class_id, test_id, assigned_by, opens_at, closes_at) values
    (c, t1, '11110000-0000-0000-0000-0000000009a1', now() - interval '7 days', null),
    (c, tf, '11110000-0000-0000-0000-0000000009a1', now() + interval '1 day', now() + interval '3 days'),
    (c, tz, '11110000-0000-0000-0000-0000000009a1', now() - interval '7 days', now() - interval '1 day');
  insert into public.homework (class_id, created_by, body, due) values
    (c, '11110000-0000-0000-0000-0000000009a1', 'G dunen', (now() at time zone 'Asia/Baku')::date - 1),
    (c, '11110000-0000-0000-0000-0000000009a1', 'G bu gun', (now() at time zone 'Asia/Baku')::date),
    (c, '11110000-0000-0000-0000-0000000009a1', 'G edilib', (now() at time zone 'Asia/Baku')::date - 1);
  insert into public.homework_done (homework_id, student_id)
  select id, L from public.homework where body = 'G edilib';

  --  3: abunesiz hesabin sagirdi - 10 gun evvelki test (kohne 7 gunluk pencereden kenar)
  insert into public.attempts (student_id, test_id, class_id, status, finished_at, percent, score, max_score) values
    ('dddd0000-0000-0000-0000-0000000009b1', t1, 'cccc0000-0000-0000-0000-0000000009b1', 'submitted', now() - interval '10 days', 50, 5, 10),
    ('dddd0000-0000-0000-0000-0000000009b1', t2, 'cccc0000-0000-0000-0000-0000000009b1', 'submitted', now() - interval '1 day', 70, 7, 10);
end $$;
\echo '--- hazirliq tamam'

\o /dev/null
--  sagird ve valideyn (ayri ifadeler: STABLE funksiya eyni ifadede yaranan sessiyani gormur)
select set_config('g.stok', public.rpc_student_login('GALEYL91')->>'token', false);
select set_config('g.ptok', public.rpc_parent_login('VGALEYL1')->>'token', false);
select set_config('g.stokb', public.rpc_student_login('GBTURA91')->>'token', false);
select set_config('g.st', public.rpc_student_tests(current_setting('g.stok'))::text, false);
select set_config('g.ph', public.rpc_parent_home(current_setting('g.ptok'))::text, false);
select set_config('g.stb', public.rpc_student_tests(current_setting('g.stokb'))::text, false);

--  muellim A
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-0000000009a1';
select set_config('g.sr', public.rpc_student_report('dddd0000-0000-0000-0000-0000000009a1')::text, false);
select set_config('g.cr', public.rpc_class_report('cccc0000-0000-0000-0000-0000000009a1')::text, false);
select set_config('g.cs', public.rpc_class_students('cccc0000-0000-0000-0000-0000000009a1')::text, false);
select set_config('g.gs', public.rpc_groups_summary(null)::text, false);
select set_config('g.hm', public.rpc_home(null)::text, false);
select set_config('g.ca', public.rpc_class_assignments('cccc0000-0000-0000-0000-0000000009a1')::text, false);
select set_config('g.hl', public.rpc_homework_list('cccc0000-0000-0000-0000-0000000009a1')::text, false);
select set_config('g.sh', public.rpc_student_homework('dddd0000-0000-0000-0000-0000000009a1')::text, false);
select set_config('g.al', public.rpc_class_alerts('cccc0000-0000-0000-0000-0000000009a1')::text, false);
reset role; reset request.jwt.claim.sub;
--  muellim B (abunesiz)
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-0000000009b1';
select set_config('g.srb', public.rpc_student_report('dddd0000-0000-0000-0000-0000000009b1')::text, false);
select set_config('g.crb', public.rpc_class_report('cccc0000-0000-0000-0000-0000000009b1')::text, false);
reset role; reset request.jwt.claim.sub;

\o
--  1
do $$
declare st jsonb := current_setting('g.st')::jsonb->'stats';
        sr jsonb := current_setting('g.sr')::jsonb->'summary';
        ps jsonb := current_setting('g.ph')::jsonb->'summary';
        crs jsonb := (select x from jsonb_array_elements(current_setting('g.cr')::jsonb->'students') x
                       where x->>'id' = 'dddd0000-0000-0000-0000-0000000009a1');
        csr jsonb := (select x from jsonb_array_elements(current_setting('g.cs')::jsonb->'students') x
                       where x->>'id' = 'dddd0000-0000-0000-0000-0000000009a1');
        gsr jsonb := (select x from jsonb_array_elements(current_setting('g.gs')::jsonb) x
                       where x->>'id' = 'cccc0000-0000-0000-0000-0000000009a1');
        hs jsonb := current_setting('g.hm')::jsonb->'stats';
        tr jsonb := (current_setting('g.sr')::jsonb)->'trend';
begin
  assert (st->>'n')::int = 2 and (st->>'repeats')::int = 1 and (st->>'avg')::int = 70,
         '1 sagird stats (2 test, 1 tekrar, 70): ' || st::text;
  assert (sr->>'attempts')::int = 2 and (sr->>'tests')::int = 2 and (sr->>'repeats')::int = 1 and (sr->>'avg')::int = 70,
         '1 muellim kartı: ' || sr::text;
  assert (ps->>'tests')::int = 2 and (ps->>'repeats')::int = 1 and (ps->>'avg')::int = 70,
         '1 valideyn: ' || ps::text;
  assert (crs->>'attempts')::int = 2 and (crs->>'avg')::numeric = 70, '1 qrup hesabati setri: ' || crs::text;
  assert ((current_setting('g.cr')::jsonb)->'summary'->>'attempts')::int = 2
     and ((current_setting('g.cr')::jsonb)->'summary'->>'avg')::numeric = 70, '1 qrup hesabati xulase';
  assert (csr->>'attempts')::int = 2 and (csr->>'avg')::numeric = 70, '1 sagird siyahisi: ' || csr::text;
  assert (gsr->>'attempts')::int = 2 and (gsr->>'avg')::numeric = 70, '1 Neticeler qrup setri: ' || gsr::text;
  assert (hs->>'attempts')::int = 2 and (hs->>'avg')::numeric = 70, '1 Icmal stats: ' || hs::text;
  assert (tr->>'n')::int = 2, '1 gedisat da ferqli testlerden: ' || tr::text;
  --  test setrinde en yaxsi netice qalir (B7 qayda 2)
  assert (select (x->>'best')::int from jsonb_array_elements(current_setting('g.st')::jsonb->'assigned') x
           where x->>'title' = 'G test 1') = 90, '1 test setri en yaxsi cehdi gosterir (90)';
end $$;
\echo 'OK  1 · 2 test · 1 tekrar cehd · orta 70: sagird = muellim kartı = valideyn = qrup hesabati = siyahi = Neticeler = Icmal; diaqnostika yox'

--  2
do $$
declare sw jsonb := current_setting('g.st')::jsonb->'weak';
        pw jsonb := current_setting('g.ph')::jsonb->'weak';
        sr jsonb := current_setting('g.sr')::jsonb;
        tD text := current_setting('g.tD');
        tp jsonb;
begin
  assert app.alert_weak_min() = 6 and app.min_topic_answers() = 6 and app.weak_min_answers() = 6, '2 bir sabit (6)';
  assert (sr->>'min_answers')::int = 6 and (sr->>'firm_answers')::int = 6, '2 muellim kartına gelen hedd 6';
  assert sw = pw, '2 sagird ve valideyn EYNI siyahi: ' || sw::text || ' / ' || pw::text;
  assert jsonb_array_length(sw) = 3, '2 uc movzu: ' || sw::text;
  assert (sw->0->>'firm')::boolean and (sw->0->>'answers')::int = 10 and (sw->0->>'percent')::int = 40, '2 birinci esasli 40 %: ' || (sw->0)::text;
  assert (sw->1->>'firm')::boolean and (sw->1->>'answers')::int = 6 and (sw->1->>'percent')::int = 50,
         '2 ikinci: diaqnostikadan 6 cavab, 50 % - esasli: ' || (sw->1)::text;
  assert not (sw->2->>'firm')::boolean and (sw->2->>'answers')::int = 5 and sw->2->'percent' = 'null'::jsonb,
         '2 ucuncu: 5 cavab - faizsiz «Əlavə yoxlayın»: ' || (sw->2)::text;
  --  muellim: az cavabli movzunun faizi ve cavab sayi var
  select x into tp from jsonb_array_elements(sr->'topics') x where x->>'id' = tD;
  assert (tp->>'total')::int = 5 and (tp->>'ratio')::numeric = 0, '2 muellim faizi cavab sayi ile gorur: ' || coalesce(tp::text, 'yox');
end $$;
\echo 'OK  2 · zeif movzu: < 60 % ve >= 6 cavab; 5 cavab faizsiz; sagird = valideyn; muellim faiz + say; bir sabit 6'

--  3
do $$
declare stb jsonb := current_setting('g.stb')::jsonb->'stats';
        srb jsonb := current_setting('g.srb')::jsonb;
        crb jsonb := current_setting('g.crb')::jsonb;
begin
  assert not (srb->>'paid')::boolean, '3 B abunesizdir';
  assert srb->'since' = 'null'::jsonb and crb->'since' = 'null'::jsonb, '3 beta: tarixce kesilmir (since null)';
  assert (srb->'summary'->>'attempts')::int = 2 and (srb->'summary'->>'avg')::int = 60
     and (stb->>'n')::int = 2 and (stb->>'avg')::int = 60, '3 abunesiz: muellim = sagird (2 test, 60): ' || (srb->'summary')::text || ' / ' || stb::text;
end $$;
\echo 'OK  3 · abunesiz (beta): muellim kartı 10 gunluk testi de sayir - sagird ekrani ile eyni'

--  4
do $$
declare st jsonb := current_setting('g.st')::jsonb;
        ph jsonb := current_setting('g.ph')::jsonb;
        ca jsonb := current_setting('g.ca')::jsonb->'items';
        hl jsonb := current_setting('g.hl')::jsonb;
        sh jsonb := current_setting('g.sh')::jsonb;
        hm jsonb := current_setting('g.hm')::jsonb;
        f  text;
begin
  --  test tapsiriqlari - muellim
  assert (select x->>'hal' from jsonb_array_elements(ca) x where x->>'title' = 'G test 1') = 'edilib', '4 muellim: edilib';
  --  tapsiriq setrinin «orta»si da ILK cehdden (60), en yaxsi (90) testin oz setrinde
  assert (select (x->>'avg')::int from jsonb_array_elements(ca) x where x->>'title' = 'G test 1') = 60, '4 tapsiriq ortasi ilk cehd (60)';
  assert (select x->>'hal' from jsonb_array_elements(ca) x where x->>'title' = 'G planli') = 'planlasdirilib', '4 muellim: planlasdirilib';
  assert (select x->>'hal' from jsonb_array_elements(ca) x where x->>'title' = 'G bitmis') = 'gecikib', '4 muellim: gecikib';
  --  sagird: planli test gorunmur (yalniz muellim), edilen «edilib»
  assert not exists (select 1 from jsonb_array_elements(st->'assigned') x where x->>'title' = 'G planli'), '4 sagird planlini gormur';
  assert (select x->>'hal' from jsonb_array_elements(st->'assigned') x where x->>'title' = 'G test 1') = 'edilib', '4 sagird: edilib';
  --  yazili tapsiriq - dord yerde eyni
  foreach f in array array['G dunen:gecikib', 'G bu gun:gozleyir', 'G edilib:edilib'] loop
    assert (select x->>'hal' from jsonb_array_elements(st->'homework') x where x->>'body' = split_part(f, ':', 1)) = split_part(f, ':', 2), '4 sagird ' || f;
    assert (select x->>'hal' from jsonb_array_elements(ph->'homework') x where x->>'body' = split_part(f, ':', 1)) = split_part(f, ':', 2), '4 valideyn ' || f;
    assert (select x->>'hal' from jsonb_array_elements(sh) x where x->>'body' = split_part(f, ':', 1)) = split_part(f, ':', 2), '4 muellim kartı ' || f;
    assert (select x->>'hal' from jsonb_array_elements(hl) x where x->>'body' = split_part(f, ':', 1)) = split_part(f, ':', 2), '4 muellim siyahisi ' || f;
  end loop;
  --  Siqnallar: yalniz gecikmis (dunen), bu gunku yox, edilmis yox
  assert (select count(*) from jsonb_array_elements(hm->'hw_alerts') x where x->>'body' like 'G %') = 1
     and (hm->'hw_alerts'->0->>'body') = 'G dunen', '4 Siqnallar yalniz gecikmisi gosterir: ' || (hm->'hw_alerts')::text;
end $$;
\echo 'OK  4 · tapsiriq veziyyeti: muellim / sagird / valideyn eyni (planlasdirilib yalniz muellimde); Siqnallar = gecikib'
\echo 'GOSTERICILER: HAMISI KECDI'
