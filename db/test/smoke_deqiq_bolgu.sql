-- =====================================================================
--  smoke_deqiq_bolgu.sql : test yig - deqiq cetinlik bolgusu (db/952)
--  1. 4+2+1: tam o terkib, cemi 7, movzular arasi balans
--  2. saxlanan test bolguye uygundur; «Yenidən yığ» eyni bolgu ile
--  3. catmayan seviyye: preview 'short' adla deyir, test YIGILMIR, nisbet deyismir
--  4. bos bolgu (0+0+0) redd olunur
--  5. sade rejim (count / level_mode) deyismeyib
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
  ('11110000-0000-0000-0000-0000000000d1','d@t.az','{"full_name":"Bolgu Muellim"}');
insert into public.accounts (id, type, name, owner_id) values
  ('aaaa0000-0000-0000-0000-0000000000d1','tutor','D hesabi',
   '11110000-0000-0000-0000-0000000000d1');
insert into public.account_members values
  ('aaaa0000-0000-0000-0000-0000000000d1','11110000-0000-0000-0000-0000000000d1',true);
insert into public.subscriptions (account_id, plan_id, status, current_period_end)
select 'aaaa0000-0000-0000-0000-0000000000d1', p.id, 'active', now() + interval '30 days'
  from public.plans p where p.slug = 'repetitor-25';
\echo '--- hazirliq tamam'

set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-0000000000d1';

--  1. 4 asan + 2 orta + 1 cetin
do $$
declare v jsonb; r jsonb := '{"pool":"platform","subject":"riyaziyyat","levels":["3"],
                             "split":{"easy":4,"mid":2,"hard":1}}';
begin
  v := public.rpc_generate_preview(r);
  if (v->>'want')::int <> 7 or (v->>'found')::int <> 7 or not (v->>'enough')::boolean
     or v->'mix' <> '{"hard":1,"mid":2,"easy":4}'::jsonb or v->'short' <> '[]'::jsonb then
    raise exception '1: 4+2+1 baxisi sehv: %', v;
  end if;
  --  her cagirisda eyni terkib (tesaduf yalniz seviyye daxilinde)
  for i in 1..5 loop
    v := public.rpc_generate_preview(r);
    if v->'mix' <> '{"hard":1,"mid":2,"easy":4}'::jsonb then raise exception '1: terkib deyisdi: %', v; end if;
  end loop;
end $$;
reset role; reset request.jwt.claim.sub;
--  boyuk bolgu: movzular arasi balans qalir (bir movzudan yigilmir) - app.* yalniz sahibde
do $$
begin
  if (select count(distinct q.topic_id) from public.questions q
       where q.id = any(app.generate_pick('{"pool":"platform","subject":"riyaziyyat","levels":["3"],
                                            "split":{"easy":8,"mid":8,"hard":4}}',
                                          'aaaa0000-0000-0000-0000-0000000000d1'))) < 4 then
    raise exception '1: 8+8+4 bir-iki movzudan yigildi';
  end if;
end $$;
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-0000000000d1';
\echo 'OK 1 - 4+2+1 baxisda tam 4 asan, 2 orta, 1 cetin; cemi 7; movzu balansi qalir'

--  2. saxlanan test + Yenidən yığ
do $$
declare v jsonb; t uuid; m jsonb;
        r jsonb := '{"pool":"platform","subject":"riyaziyyat","levels":["3"],
                     "split":{"easy":4,"mid":2,"hard":1}}';
begin
  v := public.rpc_generate_test(r, 'Bolgu testi');
  t := (v->>'test_id')::uuid;
  if (v->>'count')::int <> 7 or v->'mix' <> '{"hard":1,"mid":2,"easy":4}'::jsonb then
    raise exception '2: test cavabi sehv: %', v;
  end if;
  select jsonb_build_object('hard', count(*) filter (where q.difficulty = 3),
                            'mid',  count(*) filter (where q.difficulty = 2),
                            'easy', count(*) filter (where q.difficulty not in (2, 3)))
    into m from public.test_questions tq join public.questions q on q.id = tq.question_id
   where tq.test_id = t;
  if m <> '{"hard":1,"mid":2,"easy":4}'::jsonb then raise exception '2: bazadaki test: %', m; end if;
  if (select gen_rule->'split' from public.tests where id = t) is null then
    raise exception '2: gen_rule-da split saxlanmayib';
  end if;
  --  Yenidən yığ - panel saxlanmis gen_rule-u gonderir
  v := public.rpc_generate_test((select gen_rule from public.tests where id = t), '', t);
  select jsonb_build_object('hard', count(*) filter (where q.difficulty = 3),
                            'mid',  count(*) filter (where q.difficulty = 2),
                            'easy', count(*) filter (where q.difficulty not in (2, 3)))
    into m from public.test_questions tq join public.questions q on q.id = tq.question_id
   where tq.test_id = t;
  if m <> '{"hard":1,"mid":2,"easy":4}'::jsonb or not (v->>'regenerated')::boolean then
    raise exception '2: yeniden yigilan test: % %', m, v;
  end if;
end $$;
\echo 'OK 2 - saxlanan test bolguye uygundur, gen_rule split saxlayir, Yenidən yığ eyni bolgu'

--  3. catmayan seviyye
do $$
declare v jsonb; n int; e text; hard int; tp uuid;
        r jsonb;
begin
  --  cetin suali EN AZ olan movzu (>= 1): ondan 2 artiq cetin istenilir
  select q.topic_id, count(*) into tp, hard from public.questions q
    join public.subjects s on s.id = q.subject_id join public.levels l on l.id = q.level_id
   where q.status = 'published' and q.owner_type = 'platform' and s.slug = 'riyaziyyat'
     and l.code = '3' and q.difficulty = 3
   group by q.topic_id order by 2, 1 limit 1;
  r := jsonb_build_object('pool','platform','subject','riyaziyyat','levels',jsonb_build_array('3'),
                          'topics', jsonb_build_array(tp::text),
                          'split', jsonb_build_object('easy',2,'mid',2,'hard', hard + 2));
  v := public.rpc_generate_preview(r);
  if (v->>'enough')::boolean or jsonb_array_length(v->'short') <> 1
     or v->'short'->0->>'band' <> 'hard' or v->'short'->0->>'ad' <> 'çətin'
     or (v->'short'->0->>'want')::int <> hard + 2
     or (v->'short'->0->>'found')::int > hard then
    raise exception '3: short sehv: %', v;
  end if;
  --  bos yer basqa seviyye ile doldurulmur
  if (v->'mix'->>'easy')::int <> 2 or (v->'mix'->>'mid')::int <> 2 then
    raise exception '3: asan/orta bolgu deyisdi: %', v->'mix';
  end if;
  select count(*) into n from public.tests where owner_type = 'educator';
  begin
    v := public.rpc_generate_test(r, 'Catmir');
    raise exception '3: catmayan bolgu ile test yigildi';
  exception when sqlstate '22023' then
    get stacked diagnostics e = message_text;
    if position('çətin' in e) = 0 or position('istənilir' in e) = 0 then
      raise exception '3: xeta seviyyeni demir: %', e;
    end if;
  end;
  if (select count(*) from public.tests where owner_type = 'educator') <> n then
    raise exception '3: test yarandi';
  end if;
end $$;
\echo 'OK 3 - catmayan seviyye adla deyilir (want/found), test yigilmir, nisbet deyismir'

--  4. bos bolgu
do $$
begin
  begin
    perform public.rpc_generate_test('{"pool":"platform","subject":"riyaziyyat","levels":["3"],
                                       "split":{"easy":0,"mid":0,"hard":0}}', 'Bos');
    raise exception '4: bos bolgu qebul olundu';
  exception when sqlstate '22023' then null;
  end;
  begin
    perform public.rpc_generate_test('{"pool":"platform","subject":"riyaziyyat","levels":["3"],
                                       "split":{"easy":60,"mid":60,"hard":0}}', 'Cox');
    raise exception '4: 120 sual qebul olundu';
  exception when sqlstate '22023' then null;
  end;
  if (public.rpc_generate_preview('{"pool":"platform","subject":"riyaziyyat","levels":["3"],
                                    "split":{"easy":60,"mid":60,"hard":0}}')->>'enough')::boolean then
    raise exception '4: 120 suala baxis «kifayet» dedi';
  end if;
end $$;
\echo 'OK 4 - 0+0+0 ve cemi 100-den cox redd olunur (kesilmir)'

--  5. sade rejim deyismeyib
do $$
declare v jsonb;
begin
  v := public.rpc_generate_preview('{"pool":"platform","subject":"riyaziyyat","levels":["3"],"count":12}');
  if (v->>'want')::int <> 12 or (v->>'found')::int <> 12 or v->'short' <> '[]'::jsonb then
    raise exception '5: sade rejim: %', v;
  end if;
  v := public.rpc_generate_preview('{"pool":"platform","subject":"riyaziyyat","levels":["3"],"count":6,"level_mode":"harder"}');
  --  «Daha çətin» 937/938 siralamasidir (statistika ile) - filtr deyil; yalniz cetinler onde
  if (v->>'found')::int <> 6 or (v->'mix'->>'hard')::int < 4 or v->'short' <> '[]'::jsonb then
    raise exception '5: daha cetin: %', v;
  end if;
end $$;
\echo 'OK 5 - sade rejim (count, Daha çətin) deyismeyib'
reset role; reset request.jwt.claim.sub;

--  6. anon hec birini cagira bilmir
do $$
begin
  if app.gen_want('{}') <> 10 or app.gen_want('{"count":500}') <> 100 then
    raise exception '5: gen_want';
  end if;
  if has_function_privilege('anon', 'public.rpc_generate_preview(jsonb,uuid)', 'execute')
     or has_function_privilege('anon', 'public.rpc_generate_test(jsonb,text,uuid,uuid)', 'execute')
     or has_function_privilege('authenticated', 'app.gen_short(jsonb,uuid[])', 'execute') then
    raise exception '6: huquq aciqdir';
  end if;
end $$;
\echo 'OK 6 - anon ve app komekcileri bagli'
