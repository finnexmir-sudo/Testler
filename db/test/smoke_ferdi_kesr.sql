-- =====================================================================
--  smoke_ferdi_kesr.sql : ferdi oyrenme sinagi (db/944) - uydurma suallarla (bank metni YOX)
--   1 · pilotda olmayan sagird: on=false, oturum acilmir
--   2 · ilkin yoxlama: 9 sual, duz/sehv QAYTARILMIR, «Bilmirəm» -> jurnalda ok null, yarimciqdan eyni suallarla davam,
--       tekrar edilmir; netice bacariq-bacariq; 3/3 -> gozle (+2 gun), 0-1/3 -> on sert tovsiyesi
--   3 · ipucu yalniz mesqde; jurnalin help deyeri serverin qeydinden; dayanma qaydasi (5-den >= 4 duz, >= 4 ferqli,
--       >= 3 komeksiz duz) - komekli duzler ugur saymir
--   4 · on sert: S2/S3 -> P2 + S1, S1 ilkin 3/3 idise yalniz P2
--   5 · gecikmis yoxlama: vaxtindan evvel acilmir; test vaxti yalniz test siyahisi; gorulmemis (sual + eyni: ailesi);
--       2/3 -> 4-cu sual; A5 v2 hokmleri (kecdi_3, kecdi_4, yeniden, aydin_deyil, cetin); ikinci tur C2-den; sual yoxdursa hokm yox
--   6 · ehtiyat: pilot hesabda generate_pick / daily_pool / practice_pool / mesq_pool C/C2/P secmir, basqa hesabda secir
--   7 · valideyn karti: eyni veziyyet, oturum ve sual getmir;  8 · jurnal: her cavab bir setir;  9 · huquq
--  11 · 947: sablon yeni reqemle bir aile, P yoxlama/mesq hovuzu ayri, sual_yox bayragi yeni materialla acilir
--  13 · 949: ehtiyat tukenmesi -> yeni material sinagi yalniz test sagirdi ucun (tarixce deyismir)
--  12 · 948: gecikmis yoxlama gunun 00:00-da (Baki); «yeni yoxlama suali yoxdur» bacarigi yeni materialla yeniden acilir
--  10 · cetin yol (946): on sertden sonra yoxlamani baslatmis esas bacarigin mesqine qayidis, bos on sert yoxlamasi xetasiz, valideyn next = sagird next
-- =====================================================================
\set ON_ERROR_STOP on
set client_min_messages = warning;

delete from public.ferdi_session; delete from public.ferdi_progress;
delete from public.ferdi_hint where bac like 'smk-%'; delete from public.ferdi_skill where ders like 'smk-%';
delete from public.answer_log; delete from public.answer_log_errors;
delete from public.mesq_assignments; delete from public.daily_packs; delete from public.practice; delete from public.mistakes;
delete from public.parent_sessions; delete from public.student_sessions;
delete from public.attempt_answers; delete from public.attempts; delete from public.assignments;
delete from public.students; delete from public.classes;
delete from public.subscriptions; delete from public.account_members; delete from public.accounts;
delete from public.user_roles; delete from public.profiles; delete from auth.users;
delete from public.questions where ext_key like 'smkfer-%';
delete from public.topics where slug like 'smk-fer-%';

insert into auth.users (id, email) values ('11110000-0000-0000-0000-000000000944','fer@t.az');
insert into public.accounts (id, type, name, owner_id) values
  ('aaaa0000-0000-0000-0000-000000000944','tutor','Ferdi','11110000-0000-0000-0000-000000000944'),
  ('aaaa0000-0000-0000-0000-000000009440','tutor','Diger','11110000-0000-0000-0000-000000000944');
insert into public.account_members values ('aaaa0000-0000-0000-0000-000000000944','11110000-0000-0000-0000-000000000944',true);
insert into public.subscriptions (account_id, plan_id, status, current_period_end)
select a, p.id, 'active', now() + interval '30 days' from public.plans p,
       unnest(array['aaaa0000-0000-0000-0000-000000000944','aaaa0000-0000-0000-0000-000000009440']::uuid[]) a
 where p.slug = 'repetitor-25';
insert into public.classes (id, account_id, teacher_id, kind, name, join_code, level_id) values
  ('cccc0000-0000-0000-0000-000000000944','aaaa0000-0000-0000-0000-000000000944','11110000-0000-0000-0000-000000000944',
   'tutor_group','Ferdi qrupu','FERQRP44', (select id from public.levels where code = '5' order by sort limit 1));
insert into public.students (id, account_id, class_id, created_by, full_name, display_name, login_code, parent_code) values
  ('dddd0000-0000-0000-0000-000000000944','aaaa0000-0000-0000-0000-000000000944','cccc0000-0000-0000-0000-000000000944',
   '11110000-0000-0000-0000-000000000944','Test Bir','Test B.','FERTST01','VFERTST1'),
  ('dddd0000-0000-0000-0000-000000009440','aaaa0000-0000-0000-0000-000000000944','cccc0000-0000-0000-0000-000000000944',
   '11110000-0000-0000-0000-000000000944','Test Iki','Test I.','FERTST02','VFERTST2'),
  ('dddd0000-0000-0000-0000-000000009441','aaaa0000-0000-0000-0000-000000000944','cccc0000-0000-0000-0000-000000000944',
   '11110000-0000-0000-0000-000000000944','Pilotsuz','Pilotsuz P.','FERTST03','VFERTST3'),
  ('dddd0000-0000-0000-0000-000000009442','aaaa0000-0000-0000-0000-000000000944','cccc0000-0000-0000-0000-000000000944',
   '11110000-0000-0000-0000-000000000944','Test Dord','Test D.','FERTST04','VFERTST4');

--  fesil + ders; bacariqlar s1-s3 (esas), p1-p2 (on sert)
insert into public.topics (id, subject_id, level_id, slug, name, sort)
select 'eeee0000-0000-0000-0000-000000000944', s.id, l.id, 'smk-fer-fesil', 'Ferdi fesli', 9992
  from public.subjects s, public.levels l where s.slug = 'riyaziyyat' and l.code = '5';
insert into public.topics (id, subject_id, level_id, parent_id, slug, name, sort)
select 'eeee0000-0000-0000-0000-000000009440', s.id, l.id, 'eeee0000-0000-0000-0000-000000000944', 'smk-fer-ders', 'Ferdi dersi', 1
  from public.subjects s, public.levels l where s.slug = 'riyaziyyat' and l.code = '5';
insert into public.ferdi_skill (ders, bac, rol, sira, ad, izah, numune, onsert) values
  ('smk-fer-ders', 'smk-s1', 'esas', 1, 'Bacariq bir', 'izah bir', 'numune bir', array['smk-p1', 'smk-p2']),
  ('smk-fer-ders', 'smk-s2', 'esas', 2, 'Bacariq iki', 'izah iki', 'numune iki', array['smk-p2', 'smk-s1']),
  ('smk-fer-ders', 'smk-s3', 'esas', 3, 'Bacariq uc', null, null, array['smk-p2', 'smk-s1']),
  ('smk-fer-ders', 'smk-p1', 'onsert', 1, 'On sert bir', null, null, '{}'),
  ('smk-fer-ders', 'smk-p2', 'onsert', 2, 'On sert iki', null, null, '{}');
insert into public.ferdi_hint (bac, pille, metn)
select b, p, 'ipucu ' || b || ' ' || p from unnest(array['smk-s1','smk-s2','smk-s3','smk-p1','smk-p2']) b, generate_series(1, 2) p;

--  suallar: ext smkfer-<hovuz>-<bacariq>-<n>.  A 3 / B 4 + 1 sablon / C 4 / C2 3 (her esas bacariq);
--  P 3 (yoxlama, published) + 1 sablon + 4 adi mesq (947).  B-s1-1 ile C-s1-1 eyni ailededir (eyni:smk-e1) - mesqde gorulen C-s1-1 yoxlamaya dusmemelidir.
insert into public.questions (owner_type, subject_id, level_id, topic_id, tags, kind, body, explanation, difficulty, status, ext_key, params)
select 'platform', s.id, l.id, 'eeee0000-0000-0000-0000-000000000944',
       array['ders:smk-fer-ders', 'bac:' || x.b, 'hovuz:smk-fer-ders:' || x.h]
         || case when x.h in ('B') and x.b = 'smk-s1' and x.n = 1 then array['eyni:smk-e1']
                 when x.h = 'C' and x.b = 'smk-s1' and x.n = 1 then array['eyni:smk-e1'] else '{}'::text[] end
         || case when x.st = 'mesq' then array['mesq'] else '{}'::text[] end,
       --  metnler bir-birinden FERQLI olsun (generator oxsar govdeleri atir - pg_trgm)
       'single', case when x.tpl then 'ferdi {a} ' || x.h || ' ' || x.b else 'ferdi ' || x.h || ' ' || x.b || ' ' || x.n end
                 || ' ' || md5(x.h || x.b || x.n) || ' ' || md5(x.b || x.n || x.h),
       'izah ' || x.h, (1 + x.n % 2)::smallint, x.st::public.content_status,
       'smkfer-' || x.h || '-' || x.b || '-' || x.n || case when x.tpl then 't' else '' end,
       case when x.tpl then '{"vars": {"a": [10, 99]}}'::jsonb end
  from public.subjects s, public.levels l,
       (select b, h, n, st, tpl from
          (select b, 'A' h, n, 'published' st, false tpl from unnest(array['smk-s1','smk-s2','smk-s3']) b, generate_series(1, 3) n
           union all select b, 'B', n, 'mesq', false from unnest(array['smk-s1','smk-s2','smk-s3']) b, generate_series(1, 4) n
           union all select b, 'B', 5, 'mesq', true from unnest(array['smk-s1','smk-s2','smk-s3']) b
           union all select b, 'C', n, case when n = 4 then 'mesq' else 'published' end, false
                       from unnest(array['smk-s1','smk-s2','smk-s3']) b, generate_series(1, 4) n
           union all select b, 'C2', n, 'published', false from unnest(array['smk-s1','smk-s2','smk-s3']) b, generate_series(1, 3) n
           union all select 'smk-p1', 'P1', n, 'published', false from generate_series(1, 3) n
           union all select 'smk-p1', 'P1', 4, 'mesq', true
           union all select 'smk-p2', 'P2', n, 'published', false from generate_series(1, 3) n
           union all select 'smk-p2', 'P2', 4, 'mesq', true
           --  947: P mesq hovuzu - status mesq (adi suallar); published P yalniz yoxlama ehtiyatidir
           union all select 'smk-p1', 'P1', n, 'mesq', false from generate_series(5, 8) n
           union all select 'smk-p2', 'P2', n, 'mesq', false from generate_series(5, 8) n) z) x
 where s.slug = 'riyaziyyat' and l.code = '5';
insert into public.question_options (question_id, ord, body, is_correct)
select q.id, o.ord, case when q.params is null then o.b else o.tb end, o.ok
  from public.questions q,
       (values (1, 'duz', '{a}', true), (2, 'sehv-1', '{a+1}', false), (3, 'sehv-2', '{a+2}', false)) o(ord, b, tb, ok)
 where q.ext_key like 'smkfer-%';
--  948: gecikmis yoxlama bu gunun 00:00-i (Baki) + 2 gun
create or replace function pg_temp.gun2() returns timestamptz language sql as $$
  select (date_trunc('day', now() at time zone 'Asia/Baku') + interval '2 days') at time zone 'Asia/Baku' $$;
create or replace function pg_temp.duz(p_q uuid) returns uuid language sql as $$
  select o.id from public.question_options o where o.question_id = p_q and o.is_correct limit 1 $$;
create or replace function pg_temp.sehv(p_q uuid) returns uuid language sql as $$
  select o.id from public.question_options o where o.question_id = p_q and not o.is_correct order by o.ord limit 1 $$;
create or replace function pg_temp.ext(p_q uuid) returns text language sql as $$
  select ext_key from public.questions where id = p_q $$;
create or replace function pg_temp.nx(p_tok text) returns text language sql as $f$
  select concat_ws(':', public.rpc_ferdi_state(p_tok)->'next'->>'kind', public.rpc_ferdi_state(p_tok)->'next'->>'bac') $f$;
create table pg_temp.netice (n int, ad text, ok boolean);

--  pilot: 1-ci ve 2-ci sagird (ikisi de test siyahisinda); 3-cu pilotda deyil
update public.app_state set val = jsonb_build_object('ders', 'smk-fer-ders', 'gecikme_gun', 2,
    'students', jsonb_build_array('dddd0000-0000-0000-0000-000000000944', 'dddd0000-0000-0000-0000-000000009440',
                                  'dddd0000-0000-0000-0000-000000009442'),
    'test', jsonb_build_array('dddd0000-0000-0000-0000-000000000944', 'dddd0000-0000-0000-0000-000000009440',
                              'dddd0000-0000-0000-0000-000000009442'))
 where key = 'ferdi';
select set_config('f.t1', public.rpc_student_login('FERTST01')->>'token', false) \g /dev/null
select set_config('f.t2', public.rpc_student_login('FERTST02')->>'token', false) \g /dev/null
select set_config('f.t3', public.rpc_student_login('FERTST03')->>'token', false) \g /dev/null
select set_config('f.t4', public.rpc_student_login('FERTST04')->>'token', false) \g /dev/null

-- ---------------------------------------------------------------- 1. pilotsuz
do $$
declare r jsonb; err text;
begin
  r := public.rpc_ferdi_state(current_setting('f.t3'));
  begin perform public.rpc_ferdi_start(current_setting('f.t3'), 'ilk'); exception when others then err := sqlerrm; end;
  insert into pg_temp.netice values (1, 'pilotda olmayan sagird: on=false, oturum acilmir',
    r->>'on' = 'false' and err is not null and not exists (select 1 from public.ferdi_session));
end $$;

-- ---------------------------------------------------------------- 2. ilkin yoxlama
--  t1: s1 3/3 (biri «əmin deyiləm»), s2 2/3, s3 0/3 («Bilmirəm»).  4 cavabdan sonra yeniden acir - eyni oturum.
do $$
declare tok text := current_setting('f.t1'); r jsonb; sid uuid; q uuid; b text; c jsonb := '{}'; i int;
        leak boolean := false; resumed boolean; again text; v_ids uuid[];
begin
  r := public.rpc_ferdi_start(tok, 'ilk');
  sid := (r->>'id')::uuid;
  select qids into v_ids from public.ferdi_session where id = sid;
  for i in 1 .. 9 loop
    if i = 5 then
      r := public.rpc_ferdi_start(tok, 'ilk');
      resumed := (r->>'id')::uuid = sid and (r->>'pos')::int = 4 and (r->'question'->>'id')::uuid = v_ids[5];
    end if;
    q := (r->'question'->>'id')::uuid; b := r->'question'->>'bac';
    leak := leak or exists (select 1 from jsonb_array_elements(r->'question'->'options') o where o ? 'is_correct' or o ? 'duz');
    c := c || jsonb_build_object(b, coalesce((c->>b)::int, 0) + 1);
    r := public.rpc_ferdi_answer(tok, sid, q,
           case b when 'smk-s1' then pg_temp.duz(q)
                  when 'smk-s2' then case when (c->>b)::int <= 2 then pg_temp.duz(q) else pg_temp.sehv(q) end
                  else null end,
           not (b = 'smk-s1' and (c->>b)::int = 1));
    leak := leak or r ? 'correct' or r ? 'duz';
    exit when r->>'done' = 'true';
    r := public.rpc_ferdi_next(tok, sid);
  end loop;
  insert into pg_temp.netice values (2, 'ilkin: 9 sual, 3 bacariq x 3', cardinality(v_ids) = 9
    and (select count(distinct x) from unnest((select qbac from public.ferdi_session where id = sid)) x) = 3);
  insert into pg_temp.netice values (3, 'ilkin: duz/sehv ve duz variant cavabdan sonra QAYTARILMIR', not leak);
  insert into pg_temp.netice values (4, 'ilkin: yarimciqdan eyni oturum, eyni sual ile davam', resumed);
  insert into pg_temp.netice values (5, 'ilkin netice: s1 3/3 (1 emin deyil), s2 2/3, s3 0/3; baxis 9 sual',
    r->>'done' = 'true'
    and (select (x->>'ok')::int = 3 and (x->>'emin_deyil')::int = 1 from jsonb_array_elements(r->'result'->'skills') x where x->>'bac' = 'smk-s1')
    and (select (x->>'ok')::int = 2 from jsonb_array_elements(r->'result'->'skills') x where x->>'bac' = 'smk-s2')
    and (select (x->>'ok')::int = 0 from jsonb_array_elements(r->'result'->'skills') x where x->>'bac' = 'smk-s3')
    and jsonb_array_length(r->'result'->'baxis') = 9);
  insert into pg_temp.netice values (6, 'ilkin -> veziyyet: s1 gozle (+2 gun, 00:00 Baki), s2 mesq, s3 mesq + on sert',
    (select phase = 'gozle' and due_at = pg_temp.gun2()
       from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000000944' and bac = 'smk-s1')
    and (select phase = 'mesq' and not onsert from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000000944' and bac = 'smk-s2')
    and (select phase = 'mesq' and onsert from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000000944' and bac = 'smk-s3'));
  begin again := null; perform public.rpc_ferdi_start(tok, 'ilk'); exception when others then again := sqlerrm; end;
  insert into pg_temp.netice values (7, 'ilkin yoxlama tekrar edilmir', again is not null);
  insert into pg_temp.netice values (8, 'jurnal: 9 setir ferdi_ilk, «Bilmirəm» -> ok null (3), «əmin deyiləm» sure=false (1), help 0',
    (select count(*) = 9 and count(*) filter (where ok is null) = 3 and count(*) filter (where sure = false) = 1
            and bool_and(help = 0) and count(distinct ref) = 9
       from public.answer_log where src = 'ferdi_ilk' and student_id = 'dddd0000-0000-0000-0000-000000000944'));
end $$;

-- ---------------------------------------------------------------- 3. on sert (s3, s1 ilkin 3/3 -> yalniz p2)
do $$
declare tok text := current_setting('f.t1'); r jsonb; sid uuid; q uuid; i int; bacs text[]; n0 text; n1 text;
begin
  r := public.rpc_ferdi_start(tok, 'onsert', 'smk-s3');
  sid := (r->>'id')::uuid;
  select array_agg(distinct x) into bacs from unnest((select qbac from public.ferdi_session where id = sid)) x;
  for i in 1 .. 3 loop
    q := (r->'question'->>'id')::uuid;
    r := public.rpc_ferdi_answer(tok, sid, q, case when i = 1 then pg_temp.sehv(q) else pg_temp.duz(q) end);
    exit when r->>'done' = 'true';
    r := public.rpc_ferdi_next(tok, sid);
  end loop;
  insert into pg_temp.netice values (9, 'on sert s3: yalniz p2 (s1 ilkin 3/3), 3 sual, adi (sablonsuz) suallar',
    bacs = array['smk-p2'] and (select bool_and(pg_temp.ext(x) not like '%t') from unnest((select qids from public.ferdi_session where id = sid)) x));
  insert into pg_temp.netice values (10, 'on sert neticesi 2/3 -> «boşluq ola bilər», p2 mesqde; s3 on sert tovsiyesi bagli',
    (select x->>'hokm' = 'onsert_bosluq' from jsonb_array_elements(r->'result'->'skills') x where x->>'bac' = 'smk-p2')
    and (select phase = 'mesq' from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000000944' and bac = 'smk-p2')
    and (select not onsert from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000000944' and bac = 'smk-s3'));
  --  946: on sert mesqi (p2) evvel; p2 bitende yoxlamani baslatmis s3-e qayidis - SIRA ile s2 yox (geri alinan blokda)
  n0 := pg_temp.nx(tok);
  begin
    update public.ferdi_progress set phase = 'ok' where student_id = 'dddd0000-0000-0000-0000-000000000944' and bac = 'smk-p2';
    n1 := pg_temp.nx(tok);
    raise exception 'geri al';
  exception when raise_exception then null;
  end;
  insert into pg_temp.netice values (38, 'on sertden sonra: evvel p2 mesqi, sonra yoxlamani baslatmis s3 mesqi (s2 yox)',
    n0 = 'mesq:smk-p2' and n1 = 'mesq:smk-s3');
end $$;

-- ---------------------------------------------------------------- 4. mesq: ipucu, help, dayanma
do $$
declare tok text := current_setting('f.t1'); r jsonb; sid uuid; q uuid; i int; err text; h jsonb;
        early boolean := false; ugur_at int;
begin
  --  ilkin yoxlamada ipucu yoxdur
  begin perform public.rpc_ferdi_hint(tok, (select id from public.ferdi_session where kind = 'ilk' limit 1));
  exception when others then err := sqlerrm; end;
  insert into pg_temp.netice values (11, 'ipucu yoxlamada verilmir', err is not null);

  r := public.rpc_ferdi_start(tok, 'mesq', 'smk-s2');
  sid := (r->>'id')::uuid;
  --  1-4: duz, amma ipucu ile (1-2: iki pille, 3-4: bir pille) -> 4 duz, 0 komeksiz; 5: duz komeksiz -> ugur YOX
  for i in 1 .. 12 loop
    q := (r->'question'->>'id')::uuid;
    if i <= 2 then perform public.rpc_ferdi_hint(tok, sid); perform public.rpc_ferdi_hint(tok, sid); h := public.rpc_ferdi_hint(tok, sid);
    elsif i <= 4 then h := public.rpc_ferdi_hint(tok, sid); end if;
    r := public.rpc_ferdi_answer(tok, sid, q, case when i = 6 then pg_temp.sehv(q) else pg_temp.duz(q) end);
    if i = 5 then early := r->>'ugur' = 'true'; end if;
    if r->>'ugur' = 'true' then ugur_at := i; exit; end if;
    r := public.rpc_ferdi_next(tok, sid);
  end loop;
  insert into pg_temp.netice values (12, 'ipucu: 2 pilleden cox acilmir; mesq cavabi duz variant + izah qaytarir',
    jsonb_array_length(h->'hints') >= 1 and (h->>'hint_max')::int = 2 and r ? 'duz' and r ? 'explanation');
  insert into pg_temp.netice values (13, 'jurnal help serverden: 2,2,1,1, sonra 0',
    (select array_agg(help order by (split_part(ref, '|', 2))::int) from public.answer_log
      where src = 'ferdi_mesq' and ref like sid::text || '|%')::int[]
      = array[2, 2, 1, 1] || array_fill(0, array[ugur_at - 4]));
  --  5-ci cavab: 5 duz, 1 komeksiz -> yox;  7-ci: son 5 (3..7) 4 duz, 2 komeksiz -> yox;
  --  8-ci: son 5 (4..8) = komekli duz, duz, sehv, duz, duz -> 4 duz, 3 komeksiz, 5 ferqli (sablon yeni deyerle) -> ugur
  insert into pg_temp.netice values (14, 'dayanma: komekli duzler ugur saymir (5-de, 7-de yox), 8-de ugur',
    not early and ugur_at = 8);
  insert into pg_temp.netice values (15, 'mesq ugur -> s2 gozle (+2 gun, 00:00 Baki), oturum bitdi',
    (select phase = 'gozle' and result = 'mesq_ok' and due_at = pg_temp.gun2()
       from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000000944' and bac = 'smk-s2')
    and (select finished_at is not null from public.ferdi_session where id = sid));
end $$;

-- ---------------------------------------------------------------- 5. gecikmis yoxlama
do $$
declare tok text := current_setting('f.t1'); r jsonb; sid uuid; q uuid; b text; c jsonb := '{}'; i int;
        err text; err2 text; seen boolean; n0 int; n1 int; fourth text;
begin
  begin perform public.rpc_ferdi_start(tok, 'gec'); exception when others then err := sqlerrm; end;
  begin perform app.ferdi_test_vaxt('dddd0000-0000-0000-0000-000000009441'); exception when others then err2 := sqlerrm; end;
  insert into pg_temp.netice values (16, 'gecikmis yoxlama vaxtindan evvel acilmir; test vaxti yalniz test siyahisi',
    err is not null and err2 is not null);
  --  mesqde C-s1-1 ile eyni ailede olan B-s1-1 gorulsun (jurnala dussun)
  perform app.answer_log_write('dddd0000-0000-0000-0000-000000000944',
            (select id from public.questions where ext_key = 'smkfer-B-smk-s1-1'), 'ders_mesq', 'smk-gorulen-1', true, 0::smallint);
  perform app.ferdi_test_vaxt('dddd0000-0000-0000-0000-000000000944');
  r := public.rpc_ferdi_start(tok, 'gec');
  sid := (r->>'id')::uuid;
  n0 := (r->>'n')::int;
  select bool_or(pg_temp.ext(x) = 'smkfer-C-smk-s1-1') into seen from unnest((select qids from public.ferdi_session where id = sid)) x;
  --  s1: duz, duz, sehv -> 2/3 -> 4-cu duz (kecdi_4);  s2: duz x3 (kecdi_3)
  for i in 1 .. 20 loop
    q := (r->'question'->>'id')::uuid; b := r->'question'->>'bac';
    c := c || jsonb_build_object(b, coalesce((c->>b)::int, 0) + 1);
    if (c->>b)::int = 4 then fourth := pg_temp.ext(q); end if;
    r := public.rpc_ferdi_answer(tok, sid, q, case when b = 'smk-s1' and (c->>b)::int = 3 then pg_temp.sehv(q) else pg_temp.duz(q) end);
    exit when r->>'done' = 'true';
    r := public.rpc_ferdi_next(tok, sid);
  end loop;
  select cardinality(qids) into n1 from public.ferdi_session where id = sid;
  insert into pg_temp.netice values (17, 'gecikmis: yalniz vaxti catan s1, s2 (6 sual); eyni ailesi gorulen C-s1-1 dusmur',
    n0 = 6 and not seen);
  --  s1-in C-si: C-s1-1 (eyni ailesi gorulub) cixir, 2-4 secilir -> 4-cu C2-den
  insert into pg_temp.netice values (18, 'gecikmis: 2/3 -> derhal 4-cu sual (C qurtarib -> C2), sual sayi 7',
    n1 = 7 and fourth like 'smkfer-C2-smk-s1-%');
  insert into pg_temp.netice values (19, 'A5 v2: s1 kecdi_4 (3/4), s2 kecdi_3; ikisi kecdi',
    (select x->>'hokm' = 'kecdi_4' from jsonb_array_elements(r->'result'->'skills') x where x->>'bac' = 'smk-s1')
    and (select x->>'hokm' = 'kecdi_3' from jsonb_array_elements(r->'result'->'skills') x where x->>'bac' = 'smk-s2')
    and (select count(*) = 2 from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000000944' and phase = 'kecdi'));
  insert into pg_temp.netice values (20, 'gecikmis yoxlamada duz/sehv qaytarilmir; jurnal ferdi_gec 7 setir',
    not (r ? 'correct') and (select count(*) = 7 from public.answer_log where src = 'ferdi_gec'));
end $$;

--  t2: hokmler yeniden / cetin / aydin_deyil + ikinci tur C2-den + sual yox
do $$
declare tok text := current_setting('f.t2'); r jsonb; sid uuid; q uuid; b text; c jsonb := '{}'; i int; k int;
        h1 jsonb; pools2 text[]; v_err text; ok45 boolean;
begin
  --  ilkin: hamisi duz (3 bacariq gozle)
  r := public.rpc_ferdi_start(tok, 'ilk'); sid := (r->>'id')::uuid;
  for i in 1 .. 9 loop
    q := (r->'question'->>'id')::uuid;
    r := public.rpc_ferdi_answer(tok, sid, q, pg_temp.duz(q));
    exit when r->>'done' = 'true';
    r := public.rpc_ferdi_next(tok, sid);
  end loop;
  --  4-cu sualin ehtiyati qalmasin: s3-un C-artigi (C-s3-4) ve C2-leri evvelceden gorulsun -> aydin_deyil
  perform app.answer_log_write('dddd0000-0000-0000-0000-000000009440', id, 'ders_mesq', 'smk-g2-' || ext_key, true, 0::smallint)
     from public.questions where ext_key in ('smkfer-C-smk-s3-4', 'smkfer-C2-smk-s3-1', 'smkfer-C2-smk-s3-2', 'smkfer-C2-smk-s3-3');
  perform app.ferdi_test_vaxt('dddd0000-0000-0000-0000-000000009440');
  r := public.rpc_ferdi_start(tok, 'gec'); sid := (r->>'id')::uuid;
  --  s1: duz, sehv, duz -> 2/3, 4-cu sehv -> yeniden;  s2: sehv, sehv, duz -> cetin;  s3: duz, sehv, duz, 4-cu yox -> aydin_deyil
  for i in 1 .. 20 loop
    q := (r->'question'->>'id')::uuid; b := r->'question'->>'bac';
    c := c || jsonb_build_object(b, coalesce((c->>b)::int, 0) + 1); k := (c->>b)::int;
    r := public.rpc_ferdi_answer(tok, sid, q,
           case when b = 'smk-s1' and k in (2, 4) then pg_temp.sehv(q)
                when b = 'smk-s2' and k <= 2 then pg_temp.sehv(q)
                when b = 'smk-s3' and k = 2 then pg_temp.sehv(q)
                else pg_temp.duz(q) end);
    exit when r->>'done' = 'true';
    r := public.rpc_ferdi_next(tok, sid);
  end loop;
  h1 := r->'result'->'skills';
  insert into pg_temp.netice values (21, 'A5 v2: s1 yeniden (2/4), s2 cetin (1/3) + on sert, s3 aydin_deyil (2/3, yeni sual yox)',
    (select x->>'hokm' = 'yeniden' and (x->>'n')::int = 4 from jsonb_array_elements(h1) x where x->>'bac' = 'smk-s1')
    and (select x->>'hokm' = 'cetin' from jsonb_array_elements(h1) x where x->>'bac' = 'smk-s2')
    and (select x->>'hokm' = 'aydin_deyil' and (x->>'n')::int = 3 from jsonb_array_elements(h1) x where x->>'bac' = 'smk-s3')
    and (select onsert from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000009440' and bac = 'smk-s2')
    and (select count(*) = 3 from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000009440' and phase = 'mesq'));
  --  ikinci tur: s1 mesqi ugurla bitir -> vaxt -> C2-den
  r := public.rpc_ferdi_start(tok, 'mesq', 'smk-s1'); sid := (r->>'id')::uuid;
  for i in 1 .. 15 loop
    q := (r->'question'->>'id')::uuid;
    r := public.rpc_ferdi_answer(tok, sid, q, pg_temp.duz(q));
    exit when r->>'ugur' = 'true';
    r := public.rpc_ferdi_next(tok, sid);
  end loop;
  perform app.ferdi_test_vaxt('dddd0000-0000-0000-0000-000000009440');
  r := public.rpc_ferdi_start(tok, 'gec'); sid := (r->>'id')::uuid;
  select array_agg(split_part(pg_temp.ext(x), '-', 2)) into pools2 from unnest((select qids from public.ferdi_session where id = sid)) x;
  insert into pg_temp.netice values (22, 'ikinci gecikmis yoxlama C2-den (yalniz s1, 3 sual)',
    pools2 = array['C2', 'C2', 'C2'] and (select bool_and(x = 'smk-s1') from unnest((select qbac from public.ferdi_session where id = sid)) x));
  update public.ferdi_session set finished_at = now() where id = sid;   -- (test: yarimciq saxlanmir)
  --  s3: butun C/C2 gorulub -> mesq ugur -> vaxt -> «yeni sual yoxdur», hokm yox
  r := public.rpc_ferdi_start(tok, 'mesq', 'smk-s3'); sid := (r->>'id')::uuid;
  for i in 1 .. 15 loop
    q := (r->'question'->>'id')::uuid;
    r := public.rpc_ferdi_answer(tok, sid, q, pg_temp.duz(q));
    exit when r->>'ugur' = 'true';
    r := public.rpc_ferdi_next(tok, sid);
  end loop;
  perform app.ferdi_test_vaxt('dddd0000-0000-0000-0000-000000009440');
  r := public.rpc_ferdi_start(tok, 'gec');
  insert into pg_temp.netice values (23, 'gorulmemis sual qalmayanda «yeni sual yoxdur»: s3 hokmsuz, tarixi silinir; s1 yoxlanir',
    (select result->'sual_yox' = '["smk-s3"]' from public.ferdi_session where id = (r->>'id')::uuid)
    and (select result = 'sual_yox' and due_at is null and phase = 'gozle' from public.ferdi_progress
          where student_id = 'dddd0000-0000-0000-0000-000000009440' and bac = 'smk-s3')
    and (select bool_and(x = 'smk-s1') from unnest((select qbac from public.ferdi_session where id = (r->>'id')::uuid)) x));
  --  yarimciq yoxlama varken basqa oturum acilmir
  begin perform public.rpc_ferdi_start(tok, 'mesq', 'smk-s2'); exception when others then v_err := sqlerrm; end;
  insert into pg_temp.netice values (24, 'yarimciq yoxlama varken mesq acilmir', v_err is not null);
  --  948 (2): s3 «sual yoxdur» - material gelmeyibse acilmir ve tekrar setir yox; bank sual elave edende ozu acilir
  update public.ferdi_session set finished_at = now() where student_id = 'dddd0000-0000-0000-0000-000000009440' and finished_at is null;
  update public.ferdi_progress set due_at = now() + interval '1 day'
   where student_id = 'dddd0000-0000-0000-0000-000000009440' and phase = 'gozle' and due_at is not null;
  v_err := null;
  begin perform public.rpc_ferdi_start(tok, 'gec'); exception when others then v_err := sqlerrm; end;
  ok45 := v_err = 'Yoxlama vaxtı hələ çatmayıb.'
    and (select x->>'gec_yeni' = 'false' from jsonb_array_elements(public.rpc_ferdi_state(tok)->'skills') x where x->>'bac' = 'smk-s3')
    and not (public.rpc_ferdi_state(tok)->>'gec_hazir')::boolean
    and public.rpc_ferdi_state(tok)->'next'->>'kind' is distinct from 'gec';
  insert into public.questions (owner_type, subject_id, level_id, topic_id, tags, kind, body, explanation, difficulty, status, ext_key)
  select 'platform', s.id, l.id, 'eeee0000-0000-0000-0000-000000000944',
         array['ders:smk-fer-ders', 'bac:smk-s3', 'hovuz:smk-fer-ders:C2'], 'single',
         'ferdi yeni C2 smk-s3 ' || n || ' ' || md5('yeni' || n) || ' ' || md5(n || 'yeni'), 'izah C2', 1::smallint, 'published', 'smkfer-C2-smk-s3-' || (90 + n)
    from public.subjects s, public.levels l, generate_series(1, 3) n where s.slug = 'riyaziyyat' and l.code = '5';
  insert into public.question_options (question_id, ord, body, is_correct)
  select q.id, o.ord, o.b, o.ok from public.questions q, (values (1, 'duz', true), (2, 'sehv-1', false), (3, 'sehv-2', false)) o(ord, b, ok)
   where q.ext_key like 'smkfer-C2-smk-s3-9_';
  ok45 := ok45 and (public.rpc_ferdi_state(tok)->>'gec_hazir')::boolean
    and public.rpc_ferdi_state(tok)->'next' = '{"kind": "gec"}'
    and public.rpc_parent_ferdi(public.rpc_parent_login('VFERTST2')->>'token')->'next' = '{"kind": "gec"}'
    and (select (x->>'gec_yeni')::boolean from jsonb_array_elements(public.rpc_parent_ferdi(public.rpc_parent_login('VFERTST2')->>'token')->'skills') x
          where x->>'bac' = 'smk-s3');
  r := public.rpc_ferdi_start(tok, 'gec'); sid := (r->>'id')::uuid;
  insert into pg_temp.netice values (45, '948: «sual yoxdur» qalan s3 - material yoxsa acilmir/tekrar yazilmir, yeni C2 gelende novbeti = gecikmis (valideyn de)',
    ok45 and (select bool_and(x = 'smk-s3') and cardinality(qbac) = 3 from public.ferdi_session, unnest(qbac) x where id = sid group by qbac)
    and (select bool_and(pg_temp.ext(x) like 'smkfer-C2-smk-s3-9_') from unnest((select qids from public.ferdi_session where id = sid)) x));
  update public.ferdi_session set finished_at = now() where id = sid;
  insert into pg_temp.netice values (46, '948: gecikme - acilma vaxti gunun 00:00-i (Baki), saat deyil',
    now() + app.ferdi_gecikme() = pg_temp.gun2()
    and extract(hour from (now() + app.ferdi_gecikme()) at time zone 'Asia/Baku') = 0);
end $$;

-- ---------------------------------------------------------------- 6. ehtiyatin qorunmasi
do $$
declare v_l uuid := (select id from public.levels where code = '5' order by sort limit 1);
        pil text[]; dig text[]; rule jsonb; ids_p uuid[] := '{}'; ids_d uuid[] := '{}'; i int;
begin
  rule := jsonb_build_object('subject', 'riyaziyyat', 'topics', jsonb_build_array('eeee0000-0000-0000-0000-000000000944'), 'count', 100);
  --  generator bir testde az sual verir (eyni duz cavab heddi) ve tesadufi secir - 12 cagirisin birlesmesi
  --  (dovrde: funksiya STABLE-dir, bir sorguda bir defe hesablanardi)
  for i in 1 .. 12 loop
    ids_p := ids_p || app.generate_pick(rule, 'aaaa0000-0000-0000-0000-000000000944');
    ids_d := ids_d || app.generate_pick(rule, 'aaaa0000-0000-0000-0000-000000009440');
  end loop;
  select array_agg(distinct split_part(ext_key, '-', 2)) into pil from public.questions where id = any(ids_p);
  select array_agg(distinct split_part(ext_key, '-', 2)) into dig from public.questions where id = any(ids_d);
  insert into pg_temp.netice values (25, 'test generatoru: pilot hesabda C/C2/P yox (yalniz A), basqa hesabda var',
    pil = array['A'] and dig @> array['A', 'C', 'C2', 'P1', 'P2']);
  select array_agg(distinct split_part(q.ext_key, '-', 2)) into pil
    from app.daily_pool('eeee0000-0000-0000-0000-000000000944', v_l, 'aaaa0000-0000-0000-0000-000000000944') d join public.questions q on q.id = d.id;
  select array_agg(distinct split_part(q.ext_key, '-', 2)) into dig
    from app.daily_pool('eeee0000-0000-0000-0000-000000000944', v_l, 'aaaa0000-0000-0000-0000-000000009440') d join public.questions q on q.id = d.id;
  insert into pg_temp.netice values (26, 'gundelik paket hovuzu: pilot hesabda ehtiyat yox, basqa hesabda var',
    pil = array['A'] and dig @> array['C', 'C2', 'P1', 'P2']);
  select array_agg(distinct split_part(q.ext_key, '-', 2)) into pil
    from app.practice_pool('eeee0000-0000-0000-0000-000000000944', v_l, 'aaaa0000-0000-0000-0000-000000000944') d join public.questions q on q.id = d.id;
  insert into pg_temp.netice values (27, 'movzu mesqi hovuzu: pilot hesabda ehtiyat yox', not (pil && array['C', 'C2', 'P1', 'P2']));
  select array_agg(distinct split_part(q.ext_key, '-', 2)) into pil
    from app.mesq_pool('eeee0000-0000-0000-0000-000000009440', 'aaaa0000-0000-0000-0000-000000000944') d join public.questions q on q.id = d.id;
  select array_agg(distinct split_part(q.ext_key, '-', 2)) into dig
    from app.mesq_pool('eeee0000-0000-0000-0000-000000009440') d join public.questions q on q.id = d.id;
  insert into pg_temp.netice values (28, 'ders mesqi hovuzu: pilot hesabda C-mesq/P-sablon yox, hesabsiz cagiris deyismir',
    not (pil && array['C', 'P1', 'P2']) and dig @> array['B', 'C', 'P1', 'P2']);
end $$;

-- ---------------------------------------------------------------- 7. valideyn karti
do $$
declare tok text := public.rpc_parent_login('VFERTST1')->>'token'; v jsonb; s jsonb;
begin
  v := public.rpc_parent_ferdi(tok);
  s := public.rpc_ferdi_state(current_setting('f.t1'));
  insert into pg_temp.netice values (29, 'valideyn: 3 esas bacariq, veziyyet sagirdinki ile eyni; oturum / son 5 / izah getmir',
    v->>'on' = 'true' and jsonb_array_length(v->'skills') = 3
    and (select bool_and(x->>'phase' is not distinct from (select y->>'phase' from jsonb_array_elements(s->'skills') y where y->>'bac' = x->>'bac')
                     and not (x ? 'last5') and not (x ? 'izah'))
           from jsonb_array_elements(v->'skills') x)
    and not (v ? 'session'));
  v := public.rpc_parent_ferdi(public.rpc_parent_login('VFERTST3')->>'token');
  insert into pg_temp.netice values (30, 'valideyn: pilotsuz usaqda kart yoxdur (on=false)', v->>'on' = 'false');
end $$;

-- ---------------------------------------------------------------- 8. jurnal
insert into pg_temp.netice
select 31, 'jurnal: her ferdi cavab bir setir (oturum cavablari = jurnal setirleri), menbe novu duz',
  (select count(*) from public.ferdi_session s, jsonb_array_elements(s.ans))
  = (select count(*) from public.answer_log where src like 'ferdi_%')
  and not exists (select 1 from public.ferdi_session s, jsonb_array_elements(s.ans) with ordinality e(e, i)
                   where not exists (select 1 from public.answer_log l where l.src = 'ferdi_' || s.kind
                                       and l.ref = s.id::text || '|' || (e.i - 1) and l.question_id = (e.e->>'q')::uuid
                                       and l.help = (e.e->>'help')::int and l.detail = e.e->>'bac'))
  and not exists (select 1 from public.answer_log_errors);

-- ---------------------------------------------------------------- 8b. sablon deyerleri
--  mesqde sablon sual yeni deyerlerle verilende eyni deyerler tekrar olunmur ("ferqli sual" qaydasi).
--  Dar aralig (1..5), oturumda 1..4 verilib -> her defe yalniz a = 5 qalir.
do $$
declare s public.ferdi_session; t uuid; ok boolean := true; r record;
begin
  select id into t from public.questions where ext_key = 'smkfer-P2-smk-p2-4t';
  update public.questions set params = '{"vars": {"a": [1, 5]}}' where id = t;
  s.id := gen_random_uuid(); s.student_id := 'dddd0000-0000-0000-0000-000000009441';
  s.ders := 'smk-fer-ders'; s.bac := 'smk-p2'; s.kind := 'mesq'; s.idx := 4; s.ans := '[]';
  s.qids := array[t, t, t, t];
  s.params := '{"0": {"a": 1}, "1": {"a": 2}, "2": {"a": 3}, "3": {"a": 4}}';
  for i in 1..15 loop
    select * into r from app.ferdi_mesq_sec(s) limit 1;
    ok := ok and r.q = t and r.par = '{"a": 5}'::jsonb;
  end loop;
  update public.questions set params = '{"vars": {"a": [10, 99]}}' where id = t;
  insert into pg_temp.netice values (33, 'mesq: sablon sual tekrar deyerle verilmir (son 5 "ferqli sual")', ok);
end $$;

--  947: (a) sablon yeni reqemle EYNI sual (bir aile); P yoxlamasi yalniz published, P mesqi status mesq
do $$
declare t uuid; f int; chk text[]; sec text; s public.ferdi_session;
begin
  select id into t from public.questions where ext_key = 'smkfer-P2-smk-p2-4t';
  begin
    insert into public.ferdi_session (student_id, ders, kind, bac, qids, qbac, ans, finished_at)
    values ('dddd0000-0000-0000-0000-000000009441', 'smk-fer-ders', 'mesq', 'smk-p2', array[t, t, t], array['smk-p2', 'smk-p2', 'smk-p2'],
            jsonb_build_array(jsonb_build_object('q', t, 'p', '{"a": 11}'::jsonb, 'ok', true, 'help', 0, 'bac', 'smk-p2', 'at', now() - interval '2 min'),
                              jsonb_build_object('q', t, 'p', '{"a": 12}'::jsonb, 'ok', true, 'help', 0, 'bac', 'smk-p2', 'at', now() - interval '1 min'),
                              jsonb_build_object('q', t, 'p', '{"a": 13}'::jsonb, 'ok', true, 'help', 0, 'bac', 'smk-p2', 'at', now())), now());
    f := (app.ferdi_last5('dddd0000-0000-0000-0000-000000009441', 'smk-fer-ders', 'smk-p2', null)->>'ferqli')::int;
    raise exception 'geri al';
  exception when raise_exception then null;
  end;
  insert into pg_temp.netice values (42, 'son 5: sablon 3 ferqli reqemle = 1 ferqli sual (variant a)', f = 1);
  select array_agg(distinct q.status::text) into chk from public.questions q
   where q.id = any(app.ferdi_sec('dddd0000-0000-0000-0000-000000009441', 'smk-fer-ders', 'smk-p2', array['P1', 'P2'], 10));
  s.id := gen_random_uuid(); s.student_id := 'dddd0000-0000-0000-0000-000000009441'; s.ders := 'smk-fer-ders';
  s.bac := 'smk-p2'; s.kind := 'mesq'; s.idx := 0; s.ans := '[]'; s.qids := '{}'; s.params := '{}';
  select q.status::text into sec from app.ferdi_mesq_sec(s) m join public.questions q on q.id = m.q;
  insert into pg_temp.netice values (43, 'P yoxlamasi yalniz published, P mesqi status mesq suallardan; P mesq hovuzu 5 aile',
    chk = array['published'] and sec = 'mesq' and app.ferdi_mesq_aile('smk-fer-ders', 'smk-p2') = 5);
end $$;

-- ---------------------------------------------------------------- 8c. cetin yol (946): on sertden esas mesqe qayidis
--  t4: ilkinde hamisi «Bilmirəm» -> s1 on sert -> p1, p2 bosluq -> p1, p2 mesqi -> NOVBETI s1 MESQI (s2 on serti yox);
--  s1 ugur -> s2-nin yoxlanacaq on serti qalmir -> s2 mesqi; bos on sert yoxlamasi xeta vermir (cixilmaz dovre yox);
--  valideyn karti her addimda sagirdinki ile eyni 'next'.
create or replace function pg_temp.mesq_ugur(p_tok text, p_bac text) returns boolean language plpgsql as $f$
declare r jsonb; sid uuid; q uuid; i int;
begin
  r := public.rpc_ferdi_start(p_tok, 'mesq', p_bac); sid := (r->>'id')::uuid;
  for i in 1 .. 15 loop
    q := (r->'question'->>'id')::uuid;
    r := public.rpc_ferdi_answer(p_tok, sid, q, pg_temp.duz(q));
    if r->>'ugur' = 'true' then return true; end if;
    r := public.rpc_ferdi_next(p_tok, sid);
  end loop;
  return false;
end $f$;
do $$
declare tok text := current_setting('f.t4'); ptok text := public.rpc_parent_login('VFERTST4')->>'token';
        r jsonb; sid uuid; q uuid; i int; n jsonb := '[]'; eyni boolean := true; ok1 boolean; ok2 boolean; ok3 boolean;
        bos jsonb; err text; g0 text; g1 text; m0 boolean; m1 text; m2 int; m3 text; m4 boolean; m5 text;
begin
  r := public.rpc_ferdi_start(tok, 'ilk'); sid := (r->>'id')::uuid;
  for i in 1 .. 9 loop
    q := (r->'question'->>'id')::uuid;
    r := public.rpc_ferdi_answer(tok, sid, q, null);
    exit when r->>'done' = 'true';
    r := public.rpc_ferdi_next(tok, sid);
  end loop;
  --  (geri alinan blok) S2-nin on sertinde S1 boslugu: «əvvəl onu məşq edək» -> p2 mesqi, sonra S1 (S2 yox)
  begin
    r := public.rpc_ferdi_start(tok, 'onsert', 'smk-s2'); sid := (r->>'id')::uuid;
    for i in 1 .. 10 loop
      q := (r->'question'->>'id')::uuid;
      r := public.rpc_ferdi_answer(tok, sid, q, pg_temp.sehv(q));
      exit when r->>'done' = 'true';
      r := public.rpc_ferdi_next(tok, sid);
    end loop;
    g0 := pg_temp.nx(tok);
    update public.ferdi_progress set phase = 'ok' where student_id = 'dddd0000-0000-0000-0000-000000009442' and bac = 'smk-p2';
    g1 := pg_temp.nx(tok);
    raise exception 'geri al';
  exception when raise_exception then null;
  end;
  insert into pg_temp.netice values (39, 'S2 on sertinde S1 boslugu: evvel p2 mesqi, sonra S1 (S2-ye qayitmir)',
    g0 = 'mesq:smk-p2' and g1 like '%:smk-s1');
  n := n || to_jsonb(pg_temp.nx(tok));                                         -- 0: onsert:s1
  eyni := eyni and public.rpc_parent_ferdi(ptok)->'next' = public.rpc_ferdi_state(tok)->'next';
  r := public.rpc_ferdi_start(tok, 'onsert', 'smk-s1'); sid := (r->>'id')::uuid;
  for i in 1 .. 10 loop
    q := (r->'question'->>'id')::uuid;
    r := public.rpc_ferdi_answer(tok, sid, q, pg_temp.sehv(q));
    exit when r->>'done' = 'true';
    r := public.rpc_ferdi_next(tok, sid);
  end loop;
  n := n || to_jsonb(pg_temp.nx(tok));                                         -- 1: mesq:p1
  eyni := eyni and public.rpc_parent_ferdi(ptok)->'next' = public.rpc_ferdi_state(tok)->'next';
  ok1 := pg_temp.mesq_ugur(tok, 'smk-p1');
  n := n || to_jsonb(pg_temp.nx(tok));                                         -- 2: mesq:p2
  ok1 := ok1 and pg_temp.mesq_ugur(tok, 'smk-p2');
  n := n || to_jsonb(pg_temp.nx(tok));                                         -- 3: mesq:s1  (GPT bloku: evvel onsert:s2 idi)
  eyni := eyni and public.rpc_parent_ferdi(ptok)->'next' = public.rpc_ferdi_state(tok)->'next';
  insert into pg_temp.netice values (34, 'cetin yol: ilkin hamisi «Bilmirəm» -> s1 on sert -> p1, p2 mesqi -> s1 MESQINE qayidis',
    n = '["onsert:smk-s1", "mesq:smk-p1", "mesq:smk-p2", "mesq:smk-s1"]' and ok1
    and (select bool_and(phase = 'ok') from public.ferdi_progress
          where student_id = 'dddd0000-0000-0000-0000-000000009442' and bac in ('smk-p1', 'smk-p2')));
  ok2 := pg_temp.mesq_ugur(tok, 'smk-s1');
  n := n || to_jsonb(pg_temp.nx(tok));                                         -- 4: mesq:s2 (p2 + s1 artiq yoxlanib)
  eyni := eyni and public.rpc_parent_ferdi(ptok)->'next' = public.rpc_ferdi_state(tok)->'next';
  insert into pg_temp.netice values (35, 'cetin yol: s1 ugur -> s2-de yoxlanacaq on sert qalmir (onsert_qalan bos) -> s2 mesqi',
    ok2 and n->>4 = 'mesq:smk-s2'
    and (select x->'onsert_qalan' = '[]' from jsonb_array_elements(public.rpc_ferdi_state(tok)->'skills') x where x->>'bac' = 'smk-s2'));
  --  kohne klient (ve ya ikinci sekme) bos on sert yoxlamasini acsa: xeta yox, done + bayraq silinir
  begin bos := public.rpc_ferdi_start(tok, 'onsert', 'smk-s2'); exception when others then err := sqlerrm; end;
  insert into pg_temp.netice values (36, 'on sert ucun yoxlanacaq bacariq qalmayanda xeta yox: done, sual_yox [], bayraq silinir, oturum acilmir',
    err is null and bos->>'done' = 'true' and bos->'result'->'skills' = '[]' and bos->'result'->'sual_yox' = '[]'
    and (select not onsert from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000009442' and bac = 'smk-s2')
    and not exists (select 1 from public.ferdi_session where student_id = 'dddd0000-0000-0000-0000-000000009442' and finished_at is null)
    and pg_temp.nx(tok) = 'mesq:smk-s2');
  --  (geri alinan blok) mesq suali qurtaranda: xeta yox, done + sual_yox, bacariq novbeti addimda kecilir
  begin
    update public.questions set status = 'archived' where ext_key like 'smkfer-B-smk-s2-%';
    r := public.rpc_ferdi_start(tok, 'mesq', 'smk-s2');
    m0 := r->>'done' = 'true' and r->'result'->>'sual_yox' = 'true'
          and (select result = 'mesq_sual_yox' and phase = 'mesq' from public.ferdi_progress
                where student_id = 'dddd0000-0000-0000-0000-000000009442' and bac = 'smk-s2')
          and not exists (select 1 from public.ferdi_session where student_id = 'dddd0000-0000-0000-0000-000000009442' and finished_at is null);
    m1 := pg_temp.nx(tok);
    raise exception 'geri al';
  exception when raise_exception then null;
  end;
  insert into pg_temp.netice values (40, 'mesq suali qurtaranda xeta yox: done + sual_yox, oturum baglanir, s2 kecilir (novbeti s3)',
    m0 and m1 = 'mesq:smk-s3');
  --  A5: eyni: ailesi bir sual - B-s1-1 ve C-s1-1 (eyni:smk-e1) son 5-de 1 ferqli
  begin
    insert into public.ferdi_session (student_id, ders, kind, bac, qids, qbac, ans, finished_at)
    select 'dddd0000-0000-0000-0000-000000009441', 'smk-fer-ders', 'mesq', 'smk-s1', array[a.id, c.id], array['smk-s1', 'smk-s1'],
           jsonb_build_array(jsonb_build_object('q', a.id, 'ok', true, 'help', 0, 'bac', 'smk-s1', 'at', now()),
                             jsonb_build_object('q', c.id, 'ok', true, 'help', 0, 'bac', 'smk-s1', 'at', now())), now()
      from public.questions a, public.questions c where a.ext_key = 'smkfer-B-smk-s1-1' and c.ext_key = 'smkfer-C-smk-s1-1';
    m2 := (app.ferdi_last5('dddd0000-0000-0000-0000-000000009441', 'smk-fer-ders', 'smk-s1', null)->>'ferqli')::int;
    raise exception 'geri al';
  exception when raise_exception then null;
  end;
  insert into pg_temp.netice values (41, 'son 5: eyni: ailesi bir sual sayilir (A5)', m2 = 1);
  --  947: «sual qalmayib» bayragi - hovuzda >= 4 aile varsa kecilmir, mesq baslayanda silinir; < 4 ailede kecilir
  begin
    update public.ferdi_progress set result = 'mesq_sual_yox' where student_id = 'dddd0000-0000-0000-0000-000000009442' and bac = 'smk-s2';
    m3 := pg_temp.nx(tok);
    perform public.rpc_ferdi_start(tok, 'mesq', 'smk-s2');
    m4 := (select result is null from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-000000009442' and bac = 'smk-s2');
    update public.ferdi_session set finished_at = now() where student_id = 'dddd0000-0000-0000-0000-000000009442' and finished_at is null;
    update public.ferdi_progress set result = 'mesq_sual_yox' where student_id = 'dddd0000-0000-0000-0000-000000009442' and bac = 'smk-s2';
    update public.questions set status = 'archived' where ext_key like 'smkfer-B-smk-s2-%' and ext_key not like '%-1';
    m5 := pg_temp.nx(tok);
    raise exception 'geri al';
  exception when raise_exception then null;
  end;
  insert into pg_temp.netice values (44, 'sual_yox bayragi: yeni materialla (>= 4 aile) s2 yene novbeti, mesq bayragi silir; 1 ailede kecilir',
    m3 = 'mesq:smk-s2' and m4 and m5 = 'mesq:smk-s3');
  --  aciq mesq oturumu: next davam
  r := public.rpc_ferdi_start(tok, 'mesq', 'smk-s2');
  ok3 := public.rpc_ferdi_state(tok)->'next' @> '{"kind": "mesq", "bac": "smk-s2", "davam": true}';
  eyni := eyni and public.rpc_parent_ferdi(ptok)->'next' = public.rpc_ferdi_state(tok)->'next';
  insert into pg_temp.netice values (37, 'valideyn karti her addimda sagirdinki ile eyni next (ilk -> on sert -> mesq -> davam)',
    eyni and ok3);
end $$;

-- ---------------------------------------------------------------- 12. 949: ehtiyat tukenmesi -> yeni material sinagi (yalniz test sagirdi)
do $$
declare st uuid := 'dddd0000-0000-0000-0000-000000009442'; tok text := public.rpc_student_login('FERTST04')->>'token';
        ptok text := public.rpc_parent_login('VFERTST4')->>'token'; r jsonb; sid uuid; n0 bigint; ng int; na int;
        gz text[]; ok1 boolean; ok2 boolean; err text;
begin
  update public.ferdi_session set finished_at = now() where student_id = st and finished_at is null;
  insert into public.ferdi_progress (student_id, ders, bac, phase, result, due_at, gec_round)
  values (st, 'smk-fer-ders', 'smk-s3', 'gozle', 'mesq_ok', now() - interval '1 second', 0)
  on conflict (student_id, ders, bac) do update set phase = 'gozle', result = 'mesq_ok', due_at = now() - interval '1 second', gec_round = 0;
  update public.ferdi_progress set phase = 'mesq', due_at = null where student_id = st and bac <> 'smk-s3' and phase = 'gozle';
  n0 := (select count(*) from public.answer_log where student_id = st);
  ng := app.ferdi_test_gizle(st, 'smk-s3');
  select array_agg(e) into gz from jsonb_array_elements_text(app.ferdi_cfg()->'test_gizli'->st::text) e;
  r := public.rpc_ferdi_start(tok, 'gec');
  ok1 := ng >= 3 and r->>'done' = 'true' and r->'result'->'sual_yox' = '["smk-s3"]'
    and (select result = 'sual_yox' and due_at is null from public.ferdi_progress where student_id = st and bac = 'smk-s3')
    and public.rpc_ferdi_state(tok)->'next'->>'kind' is distinct from 'gec'
    and (select x->>'gec_yeni' = 'false' from jsonb_array_elements(public.rpc_parent_ferdi(ptok)->'skills') x where x->>'bac' = 'smk-s3');
  na := app.ferdi_test_ac(st);
  ok2 := na = ng and app.ferdi_cfg()->'test_gizli'->st::text is null
    and public.rpc_ferdi_state(tok)->'next' = '{"kind": "gec"}' and public.rpc_parent_ferdi(ptok)->'next' = '{"kind": "gec"}'
    and (select (x->>'gec_yeni')::boolean from jsonb_array_elements(public.rpc_parent_ferdi(ptok)->'skills') x where x->>'bac' = 'smk-s3');
  r := public.rpc_ferdi_start(tok, 'gec'); sid := (r->>'id')::uuid;
  begin perform app.ferdi_test_gizle('dddd0000-0000-0000-0000-000000009441', 'smk-s3'); exception when others then err := sqlerrm; end;
  insert into pg_temp.netice values (47, '949: test sagirdi - gizle -> «sual yoxdur», ac -> yoxlama yeniden (sagird + valideyn), suallar gizledilenlerden; jurnal deyismir; pilotsuz sagirde qadagan',
    ok1 and ok2
    and (select cardinality(qids) = 3 and qids <@ gz::uuid[] and qbac <@ array['smk-s3'] from public.ferdi_session where id = sid)
    and (select count(*) from public.answer_log where student_id = st) = n0
    and err = 'Bu sagird test siyahisinda deyil.');
  update public.ferdi_session set finished_at = now() where id = sid;
end $$;

-- ---------------------------------------------------------------- 9. huquq
do $$
declare a boolean; b boolean; c boolean;
begin
  set local role anon;
  begin perform 1 from public.ferdi_session limit 1; a := false; exception when others then a := true; end;
  begin perform 1 from public.ferdi_hint limit 1; b := false; exception when others then b := true; end;
  begin perform app.ferdi_test_vaxt('dddd0000-0000-0000-0000-000000000944'); c := false; exception when others then c := true; end;
  begin perform app.ferdi_test_gizle('dddd0000-0000-0000-0000-000000000944', 'smk-s3'); c := false; exception when others then c := c and true; end;
  begin perform app.ferdi_test_ac('dddd0000-0000-0000-0000-000000000944'); c := false; exception when others then c := c and true; end;
  reset role;
  insert into pg_temp.netice values (32, 'huquq: anon ferdi cedvellerini oxuya, test vaxtini deyise bilmir', a and b and c);
end $$;

select n, case when ok then 'OK  ' else 'XETA' end as hal, ad from pg_temp.netice order by n;
do $$ begin
  if exists (select 1 from pg_temp.netice where not ok) or (select count(*) from pg_temp.netice) <> 47 then
    raise exception 'smoke_ferdi_kesr: XETA var';
  end if;
end $$;
