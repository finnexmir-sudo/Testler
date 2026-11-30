-- =====================================================================
--  smoke_variant_qarisdir.sql : duz cavab artiq hemise «A» deyil (db/940)
--
--  Fikstur: 1-ci varianti duz olan 10 platforma suali (bankin 98,8%-i beledir).
--   1 · sehv defteri: 10 sualin sirasi md5(variant || sagird || gun); duz cavab
--       10-un hamisinda birinci DEYIL
--   2 · «Bu günün 5 sualı»: sira md5(variant || sagird || gun); tekrar cagiris eyni sira
--   3 · movzu mesqi: sira md5(variant || sagird || gun); duz variantin ID-si ile cavab - duz sayilir
--   4 · ders mesqi: sira md5(variant || sagird || mesq)
--   5 · muellimin vereqi: «variantları qarışdır» testde md5(variant || test), cavab acari
--       eyni elementde; qarisdirmasiz testde o.ord
-- =====================================================================
\set ON_ERROR_STOP on
set client_min_messages = warning;
delete from public.daily_packs; delete from public.mistakes; delete from public.mesq_answers; delete from public.mesq_assignments;
delete from public.student_sessions;
delete from public.attempt_answers; delete from public.attempts; delete from public.assignments;
delete from public.test_questions tq using public.tests t where t.id = tq.test_id and t.owner_type = 'educator';
delete from public.tests where owner_type = 'educator';
delete from public.students; delete from public.classes; delete from public.subscriptions;
delete from public.account_members; delete from public.accounts; delete from public.user_roles; delete from public.profiles; delete from auth.users;
insert into auth.users (id, email) values ('11110000-0000-0000-0000-000000000940','vq@t.az');
insert into public.accounts (id, type, name, owner_id) values ('aaaa0000-0000-0000-0000-000000000940','tutor','VQ','11110000-0000-0000-0000-000000000940');
insert into public.account_members values ('aaaa0000-0000-0000-0000-000000000940','11110000-0000-0000-0000-000000000940',true);
insert into public.subscriptions (account_id, plan_id, status, current_period_end)
select 'aaaa0000-0000-0000-0000-000000000940', p.id, 'active', now() + interval '30 days' from public.plans p where p.slug = 'repetitor-25';
do $$
declare v_t uuid; v_l uuid;
begin
  select q.topic_id into v_t from public.questions q
   where q.status = 'published' and q.kind = 'single' and q.owner_type = 'platform' and q.topic_id is not null and q.params is null
     and (select count(*) from public.question_options o where o.question_id = q.id) >= 3
   group by q.topic_id having count(*) >= 12 order by count(*) desc limit 1;
  select level_id into v_l from public.questions where topic_id = v_t and level_id is not null limit 1;
  perform set_config('vq.t', v_t::text, false);
  insert into public.classes (id, account_id, teacher_id, kind, name, join_code, level_id)
  values ('cccc0000-0000-0000-0000-000000000940','aaaa0000-0000-0000-0000-000000000940','11110000-0000-0000-0000-000000000940','tutor_group','VQ qrup','VQQRUP40', v_l);
  insert into public.students (id, account_id, class_id, created_by, full_name, display_name, login_code)
  values ('dddd0000-0000-0000-0000-000000000940','aaaa0000-0000-0000-0000-000000000940','cccc0000-0000-0000-0000-000000000940',
          '11110000-0000-0000-0000-000000000940','Vuqar Qarisiq','Vuqar Q.','VQKOD940');
end $$;

--  10 sual: sagirdin sinfindeki movzudan, 3+ variant, 1-ci variant duz
do $$
declare v_q uuid[];
begin
  select array_agg(id) into v_q from (
    select q.id from public.questions q
      join public.classes c on c.id = 'cccc0000-0000-0000-0000-000000000940' and q.level_id = c.level_id
     where q.status = 'published' and q.kind = 'single' and q.owner_type = 'platform' and q.params is null
       and (select count(*) from public.question_options o where o.question_id = q.id) >= 3
       and exists (select 1 from public.question_options o where o.question_id = q.id and o.ord = 1 and o.is_correct)
     order by q.id limit 10) x;
  if coalesce(array_length(v_q, 1), 0) < 10 then raise exception 'fikstur: 10 sual tapilmadi'; end if;
  perform set_config('vq.q', array_to_string(v_q, ','), false);
  perform set_config('vq.tok', public.rpc_student_login('VQKOD940')->>'token', false);
end $$;

--  variantlarin sirasi gozlenen md5 sirasidirmi
create or replace function pg_temp.sira(p_opts jsonb, p_seed text) returns boolean language sql as $$
  select coalesce((select array_agg((e->>'id')::uuid order by k) from jsonb_array_elements(p_opts) with ordinality x(e, k))
         = (select array_agg(o.id order by md5(o.id::text || p_seed))
              from public.question_options o where o.id in (select (e->>'id')::uuid from jsonb_array_elements(p_opts) e)), false)
$$;
create or replace function pg_temp.birinci_duz(p_opts jsonb) returns boolean language sql as $$
  select coalesce((select o.is_correct from public.question_options o where o.id = (p_opts->0->>'id')::uuid), false)
$$;
\echo '--- hazirliq tamam'

--  1. sehv defteri
do $$
declare v jsonb; it jsonb; n int := 0; a int := 0;
  st constant text := 'dddd0000-0000-0000-0000-000000000940';
  dg constant text := (now() at time zone 'Asia/Baku')::date::text;
begin
  insert into public.mistakes (student_id, question_id)
  select st::uuid, unnest(string_to_array(current_setting('vq.q'), ',')::uuid[]);
  v := public.rpc_student_mistakes(current_setting('vq.tok'), null, 20);
  for it in select * from jsonb_array_elements(v->'items') loop
    n := n + 1;
    assert pg_temp.sira(it->'options', st || dg), '1 sehv defteri sirasi: ' || (it->>'qid');
    if pg_temp.birinci_duz(it->'options') then a := a + 1; end if;
  end loop;
  assert n = 10, '1 sehv defteri 10 sual qaytarmadi: ' || n;
  assert a < 10, '1 duz cavab 10 sualin hamisinda birincidir';
  raise notice '1: duz cavab birinci yerde % / 10 sualda', a;
end $$;
\echo 'OK  1 · sehv defteri: sira md5(variant || sagird || gun); duz cavab hamisinda birinci deyil'

--  2. gundelik 5 sual
do $$
declare v jsonb; v2 jsonb;
  st constant text := 'dddd0000-0000-0000-0000-000000000940';
  dg constant date := (now() at time zone 'Asia/Baku')::date;
begin
  insert into public.daily_packs (student_id, day, items, answers)
  select st::uuid, dg, jsonb_agg(jsonb_build_object('q', q, 'src', 'plan', 'topic', 'x')), '[]'::jsonb
    from unnest((string_to_array(current_setting('vq.q'), ','))[1:5]) q;
  v := public.rpc_student_daily(current_setting('vq.tok'));
  assert v->'question' is not null, '2 gundelik sual gelmedi';
  assert pg_temp.sira(v->'question'->'options', st || dg::text), '2 gundelik sirasi';
  v2 := public.rpc_student_daily(current_setting('vq.tok'));
  assert v2->'question'->'options' = v->'question'->'options', '2 tekrar cagirista sira deyisdi';
end $$;
\echo 'OK  2 · gundelik: sira md5(variant || sagird || gun), gun icinde sabit'

--  3. movzu mesqi + cavab ID ile
do $$
declare v jsonb; r jsonb; v_t uuid; v_ok uuid;
  st constant text := 'dddd0000-0000-0000-0000-000000000940';
  dg constant text := (now() at time zone 'Asia/Baku')::date::text;
begin
  select topic_id into v_t from public.questions where id = (string_to_array(current_setting('vq.q'), ','))[1]::uuid;
  v := public.rpc_student_practice_next(current_setting('vq.tok'), v_t);
  assert v->'question' is not null, '3 movzu mesqi suali gelmedi';
  assert pg_temp.sira(v->'question'->'options', st || dg), '3 movzu mesqi sirasi';
  select o.id into v_ok from public.question_options o where o.question_id = (v->'question'->>'id')::uuid and o.is_correct limit 1;
  r := public.rpc_student_practice_answer(current_setting('vq.tok'), v_t, (v->'question'->>'id')::uuid, array[v_ok], null);
  assert (r->>'correct')::boolean or (r->>'ok')::boolean, '3 duz variant ID-si ile cavab duz sayilmadi: ' || r::text;
end $$;
\echo 'OK  3 · movzu mesqi: sira md5(variant || sagird || gun); cavab ID ile duz sayilir'

--  4. ders mesqi
do $$
declare v jsonb; v_id uuid; v_t uuid;
  st constant text := 'dddd0000-0000-0000-0000-000000000940';
begin
  select topic_id into v_t from public.questions where id = (string_to_array(current_setting('vq.q'), ','))[1]::uuid;
  insert into public.mesq_assignments (class_id, student_id, topic_id, qids, created_by)
  values ('cccc0000-0000-0000-0000-000000000940', st::uuid, v_t,
          (string_to_array(current_setting('vq.q'), ','))[6:8]::uuid[], '11110000-0000-0000-0000-000000000940')
  returning id into v_id;
  v := public.rpc_student_mesq_next(current_setting('vq.tok'), v_id);
  assert v->'question' is not null, '4 ders mesqi suali gelmedi';
  assert pg_temp.sira(v->'question'->'options', st || v_id::text), '4 ders mesqi sirasi';
end $$;
\echo 'OK  4 · ders mesqi: sira md5(variant || sagird || mesq)'

--  5. muellimin vereqi
do $$
declare v_t1 uuid; v_t2 uuid;
begin
  insert into public.tests (owner_type, owner_id, program_id, subject_id, title, status, shuffle_options)
  select 'educator', '11110000-0000-0000-0000-000000000940', p.id, s.id, 'Qarisiq', 'published', true
    from public.programs p, public.subjects s where p.slug = 'ibtidai' and s.slug = 'riyaziyyat' returning id into v_t1;
  insert into public.tests (owner_type, owner_id, program_id, subject_id, title, status, shuffle_options)
  select 'educator', '11110000-0000-0000-0000-000000000940', p.id, s.id, 'Sirali', 'published', false
    from public.programs p, public.subjects s where p.slug = 'ibtidai' and s.slug = 'riyaziyyat' returning id into v_t2;
  insert into public.test_questions (test_id, question_id, ord)
  select t, q, k from unnest(string_to_array(current_setting('vq.q'), ',')::uuid[]) with ordinality x(q, k), unnest(array[v_t1, v_t2]) t;
  perform set_config('vq.t1', v_t1::text, false); perform set_config('vq.t2', v_t2::text, false);
end $$;
--  vereqi MUELLIM alir (authenticated); yoxlama postgres-de - authenticated platforma variantlarini oxuya bilmir (RLS)
set role authenticated;
set request.jwt.claim.sub = '11110000-0000-0000-0000-000000000940';
select set_config('vq.p1', public.rpc_test_preview(current_setting('vq.t1')::uuid)::text, false),
       set_config('vq.p2', public.rpc_test_preview(current_setting('vq.t2')::uuid)::text, false) \gset
reset role; reset request.jwt.claim.sub;
do $$
declare v jsonb; it jsonb; n int := 0; a int := 0; v_t1 uuid := current_setting('vq.t1')::uuid;
begin
  v := current_setting('vq.p1')::jsonb;
  for it in select * from jsonb_array_elements(v->'questions') loop
    n := n + 1;
    --  vereqde variant ID-si getmir - metn ve «correct» birlikde md5 sirasi ile olmalidir
    assert (select array_agg((e->>'body') || '|' || (e->>'correct') order by k) from jsonb_array_elements(it->'options') with ordinality x(e, k))
         = (select array_agg(o.body || '|' || o.is_correct::text order by md5(o.id::text || v_t1::text))
              from public.question_options o where o.question_id = (it->>'id')::uuid),
           '5 vereq sirasi / cavab acari: ' || (it->>'id');
    if ((it->'options'->0->>'correct'))::boolean then a := a + 1; end if;
  end loop;
  assert n = 10, '5 vereqde 10 sual yoxdur: ' || n;
  assert a < 10, '5 vereqde duz cavab hamisinda birincidir';
  v := current_setting('vq.p2')::jsonb;
  assert (select bool_and(((qq->'options'->0->>'correct'))::boolean) from jsonb_array_elements(v->'questions') qq),
         '5 qarisdirmasiz testde sira o.ord deyil';
end $$;
\echo 'OK  5 · vereq: qarisiq testde md5(variant || test), cavab acari yerinde; qarisdirmasiz testde o.ord'

delete from public.daily_packs; delete from public.mistakes; delete from public.mesq_answers; delete from public.mesq_assignments;
\echo 'VARIANT QARISDIRMA: HAMISI KECDI'
