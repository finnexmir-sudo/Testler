-- =====================================================================
--  956 : SEHV DEFTERI CEHDI QALAN TESTIN SUALLARINI GIZLEDIR  (K-14, 2026-12-26, Sahibin qerari)
--
--  953/954 cehd qalanda duzgun varianti ve izahi gizledir.  Amma testde sehv edilen sual
--  derhal sehv defterine dusurdu: «Səhvini bağla» onu cavab yoxlamasi + izahla verirdi,
--  sagird acari oradan oyrenib ikinci cehdi ede bilirdi.
--  Sahib: «Bəli gizlətsin» - cehdi qalan testin suallari sehv defterinde cehdler bitene
--  (ve ya tapsiriq baglanana) qeder gorunmur.  Sonra ozu qayidir: defter setri silinmir,
--  next_at deyismir - yalniz oxuyanda suzulur.
--
--  Qayda 953-un v_reveal-i ile EYNI: aciq tapsiriq (ferdi ustundur) var ve
--  (max_attempts = 0 ve ya gonderilmis cehd < max_attempts) -> gizli.
--  app.sehv_gizli_suallar(sagird) - hemin testlerin suallari (sagirdin gonderdiyi cehdi olan).
--  Suzulen yerler: rpc_student_mistakes (saylar, movzular, suallar), rpc_student_mistake_answer
--  (gizli suala cavab - «defterde gozlemir»; 'due'), gundelik paketin butun yerleri
--  (daily_build_classic / daily_build_family: v_used gizli suallarla baslayir).  Yazma (mistake_note), muellim hesabati DEYISMIR.
--
--  Govdeler canlidaki halindan (955-e qeder) HERFEN, yalniz 956 setirleri.
--  Tekrar isledile biler.   Supabase: temp / begin yoxdur.
-- =====================================================================

create or replace function app.sehv_gizli_suallar(p_student uuid)
returns uuid[]
language sql stable security definer
set search_path = public, pg_temp
as $$
  select coalesce(array_agg(distinct tq.question_id), '{}')
    from (select distinct at.test_id, at.class_id from public.attempts at
           where at.student_id = p_student and at.status = 'submitted') t
    cross join lateral (select a.max_attempts from public.assignments a
                         where a.class_id = t.class_id and a.test_id = t.test_id
                           and (a.student_id is null or a.student_id = p_student)
                           and app.assignment_open(a.*)
                         order by a.student_id nulls last limit 1) a
    join public.test_questions tq on tq.test_id = t.test_id
   where not coalesce(a.max_attempts > 0 and
               (select count(*) from public.attempts a2
                 where a2.student_id = p_student and a2.test_id = t.test_id and a2.status = 'submitted') >= a.max_attempts,
             false)
$$;
revoke all on function app.sehv_gizli_suallar(uuid) from public, anon, authenticated;

create or replace function app.daily_build_classic(p_student uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  v_acc  uuid;
  v_lvl  uuid;
  v_cov  uuid[];
  v_new  uuid;
  --  956 (K-14): cehdi qalan aciq tapsiriqin suallari paketin HEC BIR yerine dusmur (acar sizmasin) -
  --  v_used-den baslayir, butun yerler onu suzur
  v_used uuid[] := app.sehv_gizli_suallar(p_student);
  v_it   jsonb  := '[]'::jsonb;
  v_q    uuid;
  v_t    uuid;
begin
  select s.account_id, c.level_id into v_acc, v_lvl
    from public.students s
    left join public.classes c on c.id = s.class_id
   where s.id = p_student;

  select array_agg(z.topic_id order by z.at desc nulls last)
    into v_cov from app.daily_topics(p_student) z;
  if v_cov is null or cardinality(v_cov) = 0 then
    return '[]'::jsonb;
  end if;
  v_new := v_cov[1];

  -- 1) BILDIYI: evvel duz cavabladigi, defterde acıq olmayan sual
  select x.id into v_q
    from unnest(v_cov) with ordinality as c(tid, ord)
    join lateral app.daily_pool(c.tid, v_lvl, v_acc) x on true
   where exists (select 1 from public.attempt_answers aa
                   join public.attempts a on a.id = aa.attempt_id
                  where a.student_id = p_student and a.status = 'submitted'
                    and aa.question_id = x.id and aa.is_correct)
     and not exists (select 1 from public.mistakes m
                      where m.student_id = p_student and m.question_id = x.id
                        and m.status <> 'closed')
     and not (x.id = any(v_used))
   order by x.difficulty, c.ord, random() limit 1;
  if v_q is null then
    --  hele duz cavabi yoxdur - en son dersin EN ASAN sualı
    select x.id into v_q from app.daily_pool(v_new, v_lvl, v_acc) x
     where not (x.id = any(v_used))
     order by x.difficulty, random() limit 1;
  end if;
  if v_q is not null then
    v_it := v_it || app.daily_item(v_q, 'bilirem');
    v_used := v_used || v_q;
  end if;

  -- 2) SEHV: en kohne, hele baglanmamis sehv (yalniz kecilmis movzudan)
  v_q := null;
  select m.question_id, q.topic_id into v_q, v_t
    from public.mistakes m
    join public.questions q on q.id = m.question_id
                           and q.status = 'published' and q.kind = 'single'
   where m.student_id = p_student and m.status <> 'closed' and m.next_at <= now()
     and q.topic_id = any(v_cov)
     and not (m.question_id = any(v_used))
   order by (m.status = 'open') desc, m.first_at limit 1;
  if v_q is not null then
    v_it := v_it || app.daily_item(v_q, 'sehv');
    v_used := v_used || v_q;
  else
    v_t := null;
  end if;

  -- 3) EYNI MOVZU: ayni bacarigin basqa sualı
  if v_t is not null then
    v_q := null;
    select x.id into v_q from app.daily_pool(v_t, v_lvl, v_acc) x
     where not (x.id = any(v_used))
     order by x.difficulty, random() limit 1;
    if v_q is not null then
      v_it := v_it || app.daily_item(v_q, 'eyni');
      v_used := v_used || v_q;
    end if;
  end if;

  -- 4) TEKRAR: 5-60 gun evvel duz cavabladigi sual («yadinda qalib?»)
  v_q := null;
  select aa.question_id into v_q
    from public.attempt_answers aa
    join public.attempts a on a.id = aa.attempt_id
    join public.questions q on q.id = aa.question_id
                           and q.status = 'published' and q.kind = 'single'
   where a.student_id = p_student and a.status = 'submitted' and aa.is_correct
     and aa.answered_at <  now() - interval '5 days'
     and aa.answered_at >= now() - interval '60 days'
     and q.topic_id = any(v_cov)
     and not (aa.question_id = any(v_used))
     and not exists (select 1 from public.mistakes m
                      where m.student_id = p_student and m.question_id = aa.question_id
                        and m.status <> 'closed')
   order by aa.answered_at limit 1;
  if v_q is not null then
    v_it := v_it || app.daily_item(v_q, 'tekrar');
    v_used := v_used || v_q;
  end if;

  -- 5) YENI: en son «kecildi» movzusundan hele gormediyi sual
  v_q := null;
  select x.id into v_q from app.daily_pool(v_new, v_lvl, v_acc) x
   where not (x.id = any(v_used))
     and not exists (select 1 from public.attempt_answers aa
                       join public.attempts a on a.id = aa.attempt_id
                      where a.student_id = p_student and aa.question_id = x.id)
   order by x.difficulty, random() limit 1;
  if v_q is null then
    select x.id into v_q from app.daily_pool(v_new, v_lvl, v_acc) x
     where not (x.id = any(v_used))
     order by x.difficulty, random() limit 1;
  end if;
  if v_q is not null then
    v_it := v_it || app.daily_item(v_q, 'yeni');
    v_used := v_used || v_q;
  end if;

  -- Bese kimi doldur: en yeni kecilen movzular evvel
  while jsonb_array_length(v_it) < 5 loop
    v_q := null;
    select x.id into v_q
      from unnest(v_cov) with ordinality as c(tid, ord)
      join lateral app.daily_pool(c.tid, v_lvl, v_acc) x on true
     where not (x.id = any(v_used))
     order by c.ord, x.difficulty, random() limit 1;
    exit when v_q is null;
    v_it := v_it || app.daily_item(v_q, 'elave');
    v_used := v_used || v_q;
  end loop;

  --  «Gundelik 5 sual» adi ile 1-2 sual gostermek sozu pozur
  if jsonb_array_length(v_it) < 3 then
    return '[]'::jsonb;
  end if;
  return v_it;
end $function$;

create or replace function app.daily_build_family(p_student uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  v_min  int;
  v_n    int;
  v_acc  uuid;
  v_lvl  uuid;
  v_cov  uuid[];
  v_cur  uuid[];
  v_it   jsonb  := '[]'::jsonb;
  --  956 (K-14): cehdi qalan aciq tapsiriqin suallari paketin HEC BIR yerine dusmur (acar sizmasin) -
  --  v_used-den baslayir, butun yerler onu suzur
  v_used uuid[] := app.sehv_gizli_suallar(p_student);
  v_q    uuid;
  v_t    uuid;
  r      record;
  k      int;
  v_e    int;
  v_tg   int;
begin
  select fk.minutes into v_min from public.family_kids fk where fk.student_id = p_student;
  v_n := case v_min when 5 then 5 when 10 then 10 when 15 then 14 when 20 then 18 when 30 then 24 else 10 end;
  select s.account_id, c.level_id into v_acc, v_lvl
    from public.students s left join public.classes c on c.id = s.class_id
   where s.id = p_student;

  v_cov := array(select z.topic_id from app.daily_topics(p_student) z);
  if coalesce(cardinality(v_cov), 0) = 0 then
    return '[]'::jsonb;
  end if;
  --  her fennin cari fesli: planda en son kecilmis movzunun fesli
  v_cur := array(select distinct on (p.id) coalesce(t.parent_id, t.id)
                   from public.class_plan_items i
                   join public.class_plans p on p.id = i.plan_id
                   join public.students st on st.class_id = p.class_id and st.id = p_student
                   join public.topics t on t.id = i.topic_id
                  where i.done_at is not null
                  order by p.id, i.ord desc);

  -- 1) TEKRAR: vaxti catan menimsenilmis movzular (movzu basina 2 sual)
  for r in select m.topic_id from public.topic_mastery m
            where m.student_id = p_student and m.state = 'mastered' and m.due_at <= now()
              and m.topic_id = any(v_cov)
            order by m.due_at limit greatest(1, v_n / 4) loop
    for k in 1..2 loop
      v_q := null;
      select x.id into v_q from app.daily_pool(r.topic_id, v_lvl, v_acc) x
       where not (x.id = any(v_used)) order by random() limit 1;
      exit when v_q is null;
      v_it := v_it || (app.daily_item(v_q, 'tekrar') || jsonb_build_object('tid', r.topic_id));
      v_used := v_used || v_q;
    end loop;
  end loop;

  -- 2) SEHV defteri: en cox 2 (kecilmis movzulardan)
  for k in 1..2 loop
    exit when jsonb_array_length(v_it) >= v_n;
    v_q := null; v_t := null;
    select m.question_id, q.topic_id into v_q, v_t
      from public.mistakes m
      join public.questions q on q.id = m.question_id and q.status = 'published' and q.kind = 'single'
     where m.student_id = p_student and m.status <> 'closed' and m.next_at <= now()
       and q.topic_id = any(v_cov) and not (m.question_id = any(v_used))
     order by (m.status = 'open') desc, m.first_at limit 1;
    exit when v_q is null;
    v_it := v_it || (app.daily_item(v_q, 'sehv') || jsonb_build_object('tid', v_t));
    v_used := v_used || v_q;
  end loop;

  -- 3) OYRENILEN movzular: cari fesil evvel, sonra en az calisilan; bir movzudan <=3 sual
  while jsonb_array_length(v_it) < v_n loop
    v_t := null;
    select c.tid into v_t
      from unnest(v_cov) as c(tid)
      left join public.topic_mastery m on m.student_id = p_student and m.topic_id = c.tid
     where coalesce(m.state, 'learning') = 'learning'
       and (select count(*) from jsonb_array_elements(v_it) e where e->>'tid' = c.tid::text) < 3
       and exists (select 1 from app.daily_pool(c.tid, v_lvl, v_acc) x where not (x.id = any(v_used)))
     order by (select count(*) from jsonb_array_elements(v_it) e where e->>'tid' = c.tid::text),
              (c.tid = any(v_cur)) desc,
              (select max(ev.at) from public.topic_events ev where ev.student_id = p_student and ev.topic_id = c.tid) asc nulls first,
              random()
     limit 1;
    exit when v_t is null;
    select count(*) into v_e from public.topic_events ev where ev.student_id = p_student and ev.topic_id = v_t;
    v_tg := case when v_e < 4 then 1 when v_e < 8 then 2 else 3 end;
    v_q := null;
    select x.id into v_q from app.daily_pool(v_t, v_lvl, v_acc) x
     where not (x.id = any(v_used))
     order by exists (select 1 from public.topic_events ev where ev.student_id = p_student and ev.question_id = x.id),
              abs(x.difficulty - v_tg), random()
     limit 1;
    exit when v_q is null;
    v_it := v_it || (app.daily_item(v_q, case when v_t = any(v_cur) then 'cari' else 'mesq' end) || jsonb_build_object('tid', v_t));
    v_used := v_used || v_q;
  end loop;

  -- 4) hele bosdursa: menimsenilmis movzulardan elave (tekrar sayilmir)
  while jsonb_array_length(v_it) < v_n loop
    v_q := null; v_t := null;
    select x.id, c.tid into v_q, v_t
      from unnest(v_cov) as c(tid)
      join lateral app.daily_pool(c.tid, v_lvl, v_acc) x on true
     where not (x.id = any(v_used))
     order by random() limit 1;
    exit when v_q is null;
    v_it := v_it || (app.daily_item(v_q, 'elave') || jsonb_build_object('tid', v_t));
    v_used := v_used || v_q;
  end loop;

  if jsonb_array_length(v_it) < 3 then
    return '[]'::jsonb;
  end if;
  return v_it;
end $function$;

create or replace function public.rpc_student_mistake_answer(p_token text, p_question_id uuid, p_option_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_st  uuid := app.session_student(p_token);
  v_ok  boolean;
  v_exp text;
  v_m   public.mistakes%rowtype;
begin
  if v_st is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;
  --  211: sehv defteri abune paketine daxildir
  if not app.has_active_subscription(
       (select account_id from public.students where id = v_st)) then
    raise exception 'Səhv dəftəri abunə paketinə daxildir.' using errcode = '42501';
  end if;
  select * into v_m from public.mistakes where student_id = v_st and question_id = p_question_id;
  --  956 (K-14): cehdi qalan aciq tapsiriqin suali defterde gozlemir (cavab acari sizmasin)
  if v_m.student_id is null or v_m.status = 'closed' or v_m.next_at > now()
     or p_question_id = any(app.sehv_gizli_suallar(v_st)) then
    raise exception 'Bu sual defterde gozlemir.' using errcode = '22023';
  end if;
  select o.is_correct into v_ok from public.question_options o
   where o.id = p_option_id and o.question_id = p_question_id;
  if v_ok is null then
    raise exception 'Variant tapilmadi.' using errcode = '22023';
  end if;
  select coalesce(q.explanation, '') into v_exp from public.questions q where q.id = p_question_id;
  --  943: ortaq cavab jurnali.  Acar: sagird + sual + defterin cavabdan EVVELKI merhelesi (last_at).
  perform app.answer_log_write(v_st, p_question_id, 'sehv',
            v_st::text || '|' || p_question_id::text || '|' || coalesce(v_m.last_at::text, ''),
            v_ok, 0::smallint, null, null, null, v_m.status);
  perform app.mistake_note(v_st, p_question_id, v_ok, true);
  select * into v_m from public.mistakes where student_id = v_st and question_id = p_question_id;
  return jsonb_build_object('correct', v_ok, 'explanation', v_exp, 'status', v_m.status,
                            'next_at', v_m.next_at,
                            'due', (select count(*) from public.mistakes
                                     where student_id = v_st and status <> 'closed' and next_at <= now()
                                       and not (question_id = any(app.sehv_gizli_suallar(v_st)))));
end $function$;

create or replace function public.rpc_student_mistakes(p_token text, p_topic uuid DEFAULT NULL::uuid, p_limit integer DEFAULT 10)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_st   uuid := app.session_student(p_token);
  v_n    int  := least(greatest(coalesce(p_limit, 10), 1), 20);
  v_acc  uuid;
  v_paid boolean;
  v_gz   uuid[];
begin
  if v_st is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;
  select account_id into v_acc from public.students where id = v_st;
  v_paid := app.has_active_subscription(v_acc);
  --  956 (K-14): cehdi qalan aciq tapsiriqin suallari defterde gorunmur - cehd bitende / tapsiriq baglananda qayidir
  v_gz := app.sehv_gizli_suallar(v_st);

  return jsonb_build_object(
    --  211: usaq gorur ki, nese var - amma acmaq muellimin abunesi ilədir
    'paid',   v_paid,
    'open',   (select count(*) from public.mistakes where student_id = v_st and status = 'open'
                and not (question_id = any(v_gz))),
    'review', (select count(*) from public.mistakes where student_id = v_st and status = 'review'
                and not (question_id = any(v_gz))),
    'closed', (select count(*) from public.mistakes where student_id = v_st and status = 'closed'),
    'due',    (select count(*) from public.mistakes
                where student_id = v_st and status <> 'closed' and next_at <= now()
                  and not (question_id = any(v_gz))),
    'topics', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', x.tid, 'name', coalesce(x.tname, 'Digər'), 'due', x.n)
             order by x.n desc, x.tname)
        from (select t.id tid, t.name tname, count(*) n
                from public.mistakes m
                join public.questions q on q.id = m.question_id and q.status = 'published'
                left join public.topics t on t.id = q.topic_id
               where m.student_id = v_st and m.status <> 'closed' and m.next_at <= now()
                 and not (m.question_id = any(v_gz))
               group by t.id, t.name) x), '[]'::jsonb),
    --  211: suallar YALNIZ abune ile - siyahi bos gelir, sayğaclar qalir
    'items', case when not v_paid then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object(
               'qid', q.id, 'body', app.pq_render(q.body, pv.v), 'kind', q.kind, 'media_url', q.media_url,
               'topic', t.name, 'status', m.status, 'wrong_n', m.wrong_n,
               'options', coalesce((
                 select jsonb_agg(jsonb_build_object('id', o.id, 'body', app.pq_render(o.body, pv.v)) order by md5(o.id::text || v_st::text || (now() at time zone 'Asia/Baku')::date::text))   -- 940: variantlar qarisdirilir
                   from public.question_options o where o.question_id = q.id), '[]'::jsonb))
             order by (m.status = 'open') desc, m.next_at, m.last_at)
        from (select m2.* from public.mistakes m2
               join public.questions q2 on q2.id = m2.question_id and q2.status = 'published'
               where m2.student_id = v_st and m2.status <> 'closed' and m2.next_at <= now()
                 and not (m2.question_id = any(v_gz))
                 and (p_topic is null or q2.topic_id is not distinct from p_topic)
               order by (m2.status = 'open') desc, m2.next_at, m2.last_at limit v_n) m
        join public.questions q on q.id = m.question_id
        left join public.topics t on t.id = q.topic_id
        cross join lateral (select app.pq_seed(q.params, q.id) as v) pv), '[]'::jsonb) end);
end $function$;

revoke all on function app.daily_build_classic(uuid) from public, anon, authenticated;
revoke all on function app.daily_build_family(uuid) from public, anon, authenticated;
revoke all on function public.rpc_student_mistakes(text, uuid, integer) from public;
grant execute on function public.rpc_student_mistakes(text, uuid, integer) to anon, authenticated;
revoke all on function public.rpc_student_mistake_answer(text, uuid, uuid) from public;
grant execute on function public.rpc_student_mistake_answer(text, uuid, uuid) to anon, authenticated;

--  Hazirliq yoxlamasi - Supabase SQL Editor-da son setir: hazir_956 = t
select to_regprocedure('app.sehv_gizli_suallar(uuid)') is not null
   and position('sehv_gizli_suallar' in pg_get_functiondef('public.rpc_student_mistakes(text,uuid,integer)'::regprocedure)) > 0
   and position('sehv_gizli_suallar' in pg_get_functiondef('public.rpc_student_mistake_answer(text,uuid,uuid)'::regprocedure)) > 0
   and position('sehv_gizli_suallar' in pg_get_functiondef('app.daily_build_classic(uuid)'::regprocedure)) > 0
   and position('sehv_gizli_suallar' in pg_get_functiondef('app.daily_build_family(uuid)'::regprocedure)) > 0 as hazir_956;
