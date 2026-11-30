-- =====================================================================
--  940_variant_qarisdir.sql — DUZ CAVAB HEMISE «A» IDI (gundelik, sehv defteri, mesq, vereq)
--
--  TAPINTI (GPT reyi, 30.11; kodda olculdu): bankda tek cavabli platforma
--  suallarinin 98,8%-inde duz cavab 1-ci variantdir (50 603 sual).  Testde
--  variantlar qarisdirilir (rpc_start_attempt, md5(o.id || cehd)), amma bu BES
--  yolda sira o.ord ile verilirdi:
--     rpc_student_daily          «Bu günün 5 sualı»
--     rpc_student_mistakes       səhv dəftəri
--     rpc_student_practice_next  mövzu məşqi
--     rpc_student_mesq_next      dərs məşqi (936)
--     rpc_test_preview           müəllimin vərəqi və ÇAP (cavab açarı da)
--  Netice: sagird «A» basib duz cavab alirdi; cap olunan vereqde cavab hemise A idi.
--
--  INDI: sira sabit, amma qarisiq:
--     gundelik / sehv defteri / movzu mesqi - md5(variant || sagird || gun, Baki)
--        (gun icinde ekran yenilense sira deyismir, sabah yeni sira)
--     ders mesqi  - md5(variant || sagird || mesq)
--     vereq       - test «variantları qarışdır» ile qurulubsa md5(variant || test), yoxsa o.ord
--  Cavab variant ID-si ile yoxlanir - sira bala tesir etmir.
--  Netice ekranlari variantin METNINI gosterir (herf yox) - orada deyisiklik lazim deyil.
--
--  Govdeler bazadan (pg_get_functiondef) TAM goturulub, yalniz «order by» setri
--  deyisib (marker usulu canlida bir defe sinmisdi - texniki-teleler).
--  CANLIDA: bu fayl, sonra 05_grants.sql (huquqlar 'create or replace' ile qalir,
--  05 yalniz ehtiyat ucun).
-- =====================================================================

--  ---- rpc_student_daily
CREATE OR REPLACE FUNCTION public.rpc_student_daily(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_st   uuid := app.session_student(p_token);
  v_acc  uuid;
  v_paid boolean;
  v_day  date := (now() at time zone 'Asia/Baku')::date;
  p      public.daily_packs%rowtype;
  v_n    int;
  v_i    int;
  v_cur  jsonb;
begin
  if v_st is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;
  select account_id into v_acc from public.students where id = v_st;
  v_paid := app.has_active_subscription(v_acc);

  select * into p from public.daily_packs where student_id = v_st and day = v_day;
  if p.student_id is null then
    --  Abunesiz hesabda paket QURULMUR - sual sizmasin.  Sayğac ve
    --  movzu adlari asagida ayrica gelir (usaq ne itirdiyini gorur).
    insert into public.daily_packs (student_id, day, items)
    values (v_st, v_day, case when v_paid then app.daily_build(v_st) else '[]'::jsonb end)
    on conflict (student_id, day) do nothing;
    select * into p from public.daily_packs where student_id = v_st and day = v_day;
  elsif v_paid and jsonb_array_length(p.items) = 0 and p.done_at is null then
    --  abune gun icinde acildi - paketi indi qur
    update public.daily_packs set items = app.daily_build(v_st)
     where student_id = v_st and day = v_day and jsonb_array_length(items) = 0;
    select * into p from public.daily_packs where student_id = v_st and day = v_day;
  end if;

  v_n := jsonb_array_length(p.items);
  v_i := jsonb_array_length(p.answers);
  if v_n > 0 and v_i >= v_n and p.done_at is null then
    update public.daily_packs set done_at = now()
     where student_id = v_st and day = v_day;
    p.done_at := now();
  end if;
  v_cur := case when v_i < v_n then p.items->v_i else null end;

  return jsonb_build_object(
    'paid',  v_paid,
    'family', exists (select 1 from public.family_kids fk where fk.student_id = v_st),
    --  valideynin «Aferin»i (son 2 gun) - bildiris getmese de usaq gorsun
    'praise', (select fp.msg from public.family_praise fp
                where fp.student_id = v_st and fp.at > now() - interval '2 days'
                order by fp.at desc, fp.id desc limit 1),
    'day',   v_day,
    'total', v_n,
    'i',     v_i,
    'ok',    (select count(*) from jsonb_array_elements(p.answers) a
               where (a->>'ok')::boolean),
    'done',  v_n > 0 and v_i >= v_n,
    --  «Muellimin kecdiyi Kəsrlər və Faizlər uzre ferdi tekrar»
    'topics', coalesce((
      select jsonb_agg(y.name order by y.at desc)
        from (select t.name, z.at from app.daily_topics(v_st) z
                join public.topics t on t.id = z.topic_id
               order by z.at desc nulls last limit 2) y), '[]'::jsonb),
    --  plan hec isarelenmeyibse UI muellime isare eden setir yazir
    'src', (select z.src from app.daily_topics(v_st) z limit 1),
    --  «Dunen 3/5 -> bu gun 4/5» - sexsi irelileyis, reytinq yox
    'yesterday', (
      select case when jsonb_array_length(d.answers) = 0 then null else
               jsonb_build_object(
                 'total', jsonb_array_length(d.items),
                 'ok', (select count(*) from jsonb_array_elements(d.answers) a
                         where (a->>'ok')::boolean)) end
        from public.daily_packs d
       where d.student_id = v_st and d.day = v_day - 1),
    --  bitmis paketin movzu-movzu hesabati
    'result', case when not (v_n > 0 and v_i >= v_n) then null else coalesce((
      select jsonb_agg(jsonb_build_object('topic', x.tp, 'ok', x.ok, 'n', x.n)
                       order by x.n desc, x.tp)
        from (select coalesce(nullif(a->>'topic', ''), 'Digər') tp,
                     count(*) n,
                     count(*) filter (where (a->>'ok')::boolean) ok
                from jsonb_array_elements(p.answers) a
               group by 1) x), '[]'::jsonb) end,
    'question', case when v_cur is null then null else (
      select jsonb_build_object(
               'id',   q.id,
               'src',  v_cur->>'src',
               'topic', v_cur->>'topic',
               'body', app.pq_render(q.body, v_cur->'params'),
               'media_url', q.media_url,
               'options', coalesce((
                 select jsonb_agg(jsonb_build_object(
                          'id', o.id, 'body', app.pq_render(o.body, v_cur->'params'))
                        order by md5(o.id::text || v_st::text || v_day::text))   -- 940: variantlar qarisdirilir
                   from public.question_options o where o.question_id = q.id), '[]'::jsonb))
        from public.questions q where q.id = (v_cur->>'q')::uuid) end);
end $function$;

--  ---- rpc_student_mistakes
CREATE OR REPLACE FUNCTION public.rpc_student_mistakes(p_token text, p_topic uuid DEFAULT NULL::uuid, p_limit integer DEFAULT 10)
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
begin
  if v_st is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;
  select account_id into v_acc from public.students where id = v_st;
  v_paid := app.has_active_subscription(v_acc);

  return jsonb_build_object(
    --  211: usaq gorur ki, nese var - amma acmaq muellimin abunesi ilədir
    'paid',   v_paid,
    'open',   (select count(*) from public.mistakes where student_id = v_st and status = 'open'),
    'review', (select count(*) from public.mistakes where student_id = v_st and status = 'review'),
    'closed', (select count(*) from public.mistakes where student_id = v_st and status = 'closed'),
    'due',    (select count(*) from public.mistakes
                where student_id = v_st and status <> 'closed' and next_at <= now()),
    'topics', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', x.tid, 'name', coalesce(x.tname, 'Digər'), 'due', x.n)
             order by x.n desc, x.tname)
        from (select t.id tid, t.name tname, count(*) n
                from public.mistakes m
                join public.questions q on q.id = m.question_id and q.status = 'published'
                left join public.topics t on t.id = q.topic_id
               where m.student_id = v_st and m.status <> 'closed' and m.next_at <= now()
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
                 and (p_topic is null or q2.topic_id is not distinct from p_topic)
               order by (m2.status = 'open') desc, m2.next_at, m2.last_at limit v_n) m
        join public.questions q on q.id = m.question_id
        left join public.topics t on t.id = q.topic_id
        cross join lateral (select app.pq_seed(q.params, q.id) as v) pv), '[]'::jsonb) end);
end $function$;

--  ---- rpc_student_practice_next
CREATE OR REPLACE FUNCTION public.rpc_student_practice_next(p_token text, p_topic_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_st  uuid := app.session_student(p_token);
  sc    record;
  p     public.practice%rowtype;
  v_q   uuid;
  v_par jsonb;
  v_lvl int;
begin
  if v_st is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;
  select * into sc from app.practice_scope(v_st);
  if not sc.o_ok then
    raise exception '%', sc.o_reason using errcode = '42501';
  end if;
  if not exists (select 1 from public.topics t
                  where t.id = p_topic_id and t.parent_id is null and t.level_id = sc.o_level
                    and (coalesce(array_length(sc.o_subs, 1), 0) = 0
                         or exists (select 1 from public.subjects s where s.id = t.subject_id and s.slug = any(sc.o_subs)))) then
    raise exception 'Bu mövzu sənin sinfin üçün deyil.' using errcode = '22023';
  end if;

  --  137: abunesiz gundelik limit - verilmis (cavabsiz) sual varsa o qayidir
  declare q record; begin
    select * into q from app.practice_quota(v_st);
    if not q.o_paid and q.o_used >= q.o_max
       and not exists (select 1 from public.practice p2 where p2.student_id = v_st and p2.topic_id = p_topic_id
                         and p2.cur is not null and (p2.cur->>'at')::timestamptz > now() - interval '1 hour') then
      raise exception 'Bugünkü məşq limiti dolub: gündə % sual. Sabah davam et — müəllimin abunəsi ilə limitsizdir.', q.o_max
        using errcode = '42501';
    end if;
  end;
  insert into public.practice (student_id, topic_id) values (v_st, p_topic_id)
  on conflict (student_id, topic_id) do nothing;
  select * into p from public.practice where student_id = v_st and topic_id = p_topic_id;
  v_lvl := app.practice_level(p.score);

  --  verilmis sual hele cavabsizdir - eynisi (sehife yenilendi)
  if p.cur is not null and (p.cur->>'at')::timestamptz > now() - interval '1 hour'
     and exists (select 1 from app.practice_pool(p_topic_id, sc.o_level, sc.o_account) x where x.id = (p.cur->>'q')::uuid) then
    v_q := (p.cur->>'q')::uuid;
    v_par := p.cur->'params';
  else
    select x.id, app.pq_seed(x.params, x.id) into v_q, v_par
      from app.practice_pool(p_topic_id, sc.o_level, sc.o_account) x
     order by abs(x.difficulty - v_lvl),
              (x.id = any(p.seen)),                                -- gorulmemis evvel
              coalesce(array_position(p.seen, x.id), 0),           -- gorulubse en kohnesi
              random()
     limit 1;
    if v_q is null then
      raise exception 'Bu mövzuda hələ sual yoxdur.' using errcode = '22023';
    end if;
    update public.practice
       set cur = jsonb_strip_nulls(jsonb_build_object('q', v_q, 'params', v_par, 'at', now())),
           updated_at = now()
     where student_id = v_st and topic_id = p_topic_id;
  end if;

  return jsonb_build_object(
    'topic',    (select t.name from public.topics t where t.id = p_topic_id),
    'subject',  (select s.name from public.topics t join public.subjects s on s.id = t.subject_id where t.id = p_topic_id),
    'score',    p.score, 'level', v_lvl, 'streak', p.streak,
    'answered', p.answered, 'mastered', p.mastered_at is not null,
    'question', (
      select jsonb_build_object(
               'id', q.id, 'kind', q.kind,
               'body', app.pq_render(q.body, v_par),
               'media_url', q.media_url,
               'difficulty', q.difficulty,
               'options', coalesce((
                 select jsonb_agg(jsonb_build_object('id', o.id, 'body', app.pq_render(o.body, v_par)) order by md5(o.id::text || v_st::text || (now() at time zone 'Asia/Baku')::date::text))   -- 940: variantlar qarisdirilir
                   from public.question_options o where o.question_id = q.id), '[]'::jsonb))
        from public.questions q where q.id = v_q));
end $function$;

--  ---- rpc_student_mesq_next
CREATE OR REPLACE FUNCTION public.rpc_student_mesq_next(p_token text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_st   uuid := app.session_student(p_token);
  m      public.mesq_assignments%rowtype;
  v_q    uuid;
  v_par  jsonb;
  v_n    int;
  v_ans  int;
  v_ok   int;
begin
  if v_st is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;
  select ma.* into m from public.mesq_assignments ma
    join public.students s on s.id = v_st and s.class_id = ma.class_id
   where ma.id = p_id and (ma.student_id is null or ma.student_id = v_st);
  if m.id is null then
    raise exception 'Bu məşq sənin üçün deyil.' using errcode = '42501';
  end if;

  select count(*) into v_n from unnest(m.qids) x where exists (select 1 from public.questions q where q.id = x);
  select count(*) filter (where is_correct is not null), count(*) filter (where is_correct)
    into v_ans, v_ok
    from public.mesq_answers where assignment_id = m.id and student_id = v_st;

  --  gosterilib, cavabsiz (sehife yenilendi)
  select a.question_id, a.params into v_q, v_par
    from public.mesq_answers a
   where a.assignment_id = m.id and a.student_id = v_st and a.is_correct is null
     and exists (select 1 from public.questions q where q.id = a.question_id)
   limit 1;
  if v_q is null then
    select x.q into v_q
      from unnest(m.qids) with ordinality x(q, k)
     where exists (select 1 from public.questions q where q.id = x.q)
       and not exists (select 1 from public.mesq_answers a
                        where a.assignment_id = m.id and a.student_id = v_st and a.question_id = x.q)
     order by x.k limit 1;
    if v_q is not null then
      select app.pq_seed(q.params, q.id) into v_par from public.questions q where q.id = v_q;
      insert into public.mesq_answers (assignment_id, student_id, question_id, params)
      values (m.id, v_st, v_q, v_par)
      on conflict do nothing;
    end if;
  end if;

  return jsonb_build_object(
    'id', m.id,
    'lesson', (select d.name from public.topics d where d.id = m.topic_id),
    'subject', (select s.name from public.topics d join public.subjects s on s.id = d.subject_id where d.id = m.topic_id),
    'n', v_n, 'answered', v_ans, 'correct', v_ok, 'pos', v_ans + 1,
    'done', v_q is null,
    'question', case when v_q is null then null else (
      select jsonb_build_object(
               'id', q.id, 'kind', q.kind,
               'body', app.pq_render(q.body, v_par),
               'media_url', q.media_url,
               'difficulty', q.difficulty,
               'options', coalesce((
                 select jsonb_agg(jsonb_build_object('id', o.id, 'body', app.pq_render(o.body, v_par)) order by md5(o.id::text || v_st::text || p_id::text))   -- 940: variantlar qarisdirilir
                   from public.question_options o where o.question_id = q.id), '[]'::jsonb))
        from public.questions q where q.id = v_q) end);
end $function$;

--  ---- rpc_test_preview
CREATE OR REPLACE FUNCTION public.rpc_test_preview(p_test_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v jsonb;
  v_acc    uuid;
  v_class  uuid;
  v_wrongs text[] := null;
begin
  if not app.can_manage_test(p_test_id) then
    raise exception 'Bu test sizin deyil.' using errcode = '42501';
  end if;

  --  Test sehv-cutlesdirme ile yigilibsa, veraqda "sehve benzer"
  --  nisani gosterilir.  Qrup yeniden yoxlanir - qayda kohne ola biler.
  select nullif(t.gen_rule->>'class', '')::uuid into v_class
    from public.tests t where t.id = p_test_id;
  if v_class is not null then
    v_acc := app.pick_account(null);
    if exists (select 1 from public.classes c
                where c.id = v_class and c.account_id = v_acc) then
      select array_agg(w.b) into v_wrongs from (
        select distinct app.norm_body(coalesce(nullif(aa.question_body, ''), q.body)) b
          from public.attempt_answers aa
          join public.attempts a  on a.id = aa.attempt_id and a.status = 'submitted'
          join public.students st on st.id = a.student_id and st.class_id = v_class
          left join public.questions q on q.id = aa.question_id
         where aa.is_correct = false
         limit 300) w;
    end if;
  end if;

  select jsonb_build_object(
    'id', t.id, 'title', t.title, 'gen_rule', t.gen_rule,
    'subject', s.name, 'level', l.name,
    --  224: VAXT LIMITI.  192 bu imkani elave etdi, amma bu RPC-ye
    --  yazmadi - muellim 5 deq secirdi, baza yazirdi, ekran ise
    --  gostermirdi (sahe undefined idi).  Uc yer birden bos qalirdi:
    --  veraq basligi, «vaxtsiz» cipi, cap basligi.  Sagird terefi
    --  islyirdi, cunki o, sutunu cedvelden birbasa oxuyur.
    'time_limit_sec', t.time_limit_sec,
    'done', (select count(*) from public.attempts a
              where a.test_id = t.id and a.status = 'submitted'),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'ord',  tq.ord,
               'id',   q.id,
               'body', app.pq_render(q.body, pv.v),
               --  900: bu setir db/224-de ITMISDI (govde pg_get_functiondef-den
               --  goturulende sual sekli ile birlikde dusmusdu) - qaytarilir.
               'media_url', q.media_url,
               'tpl',  q.params is not null,
               'kind', q.kind,
               'difficulty', q.difficulty,
               'topic', tp.name,
               'explanation', app.pq_render(q.explanation, pv.v),
               'mine', q.owner_type = 'educator',
               'remedial', (v_wrongs is not null and exists (
                  select 1 from unnest(v_wrongs) w
                   where similarity(app.norm_body(q.body), w) >= app.rem_similarity())),
               'options', coalesce((
                  select jsonb_agg(jsonb_build_object(
                           'body', app.pq_render(o.body, pv.v), 'correct', o.is_correct)
                         order by case when (select t.shuffle_options from public.tests t where t.id = p_test_id)
                                       then md5(o.id::text || p_test_id::text)
                                       else lpad(o.ord::text, 4, '0') end)   -- 940: vereqde de variantlar qarisdirilir
                    from public.question_options o
                   where o.question_id = q.id), '[]'::jsonb)
             ) order by tq.ord)
        from public.test_questions tq
        join public.questions q on q.id = tq.question_id
        left join public.topics tp on tp.id = q.topic_id
        --  132: vereq bir variantdir - her acilisda teze qiymet
        cross join lateral (select app.pq_seed(q.params, q.id) as v) pv
       where tq.test_id = t.id), '[]'::jsonb)
  ) into v
   from public.tests t
   join public.subjects s on s.id = t.subject_id
   left join public.levels l on l.id = t.level_id
  where t.id = p_test_id;
  return v;
end $function$;

--  ------------------------------------------------------------ yoxlama
do $$
declare f text;
begin
  foreach f in array array['rpc_student_daily', 'rpc_student_mistakes', 'rpc_student_practice_next',
                           'rpc_student_mesq_next', 'rpc_test_preview'] loop
    if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                    where n.nspname = 'public' and p.proname = f and pg_get_functiondef(p.oid) like '%940:%') then
      raise exception '940: % yenilenmedi', f;
    end if;
  end loop;
  raise notice '940 OK - 5 yolda variantlar qarisdirilir';
end $$;
