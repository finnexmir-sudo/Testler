-- =====================================================================
--  953 : SAGIRD NETICESINDE DUZGUN VARIANT AYRICA  (2026-12-16, GPT 10.12 / Sahibin sekli)
--
--  PROBLEM
--  Sagird neticesinde yalniz «Sən yazdın» (secdiyi variant) ve izah var idi; duzgun variant
--  ayrica gorunmurdu - menfi tapsiriqda («sehv olani sec») izah duzeldilmis cumleni verirdi ve
--  hansi variantin secilmeli oldugu bilinmirdi.  Sebeb: rpc_submit_attempt / rpc_test_result
--  is_correct-i QESDEN qaytarmir (qayda 1 - acar sagirde getmir).
--
--  HELL
--  Her sual setrine 'right' (duzgun variant(lar)in metni, sagirdin gorduyu render ile),
--  'right_hidden' ve 'skipped' (cavab verilmeyib) elave olunur.  'right' YALNIZ v_reveal olanda:
--    * aciq tapsiriq yoxdur (serbest test - qiymet riski yoxdur), ve ya
--    * tapsiriqda cehd limiti dolub (yeniden islemek mumkun deyil).
--  Cehd qalibsa (limitsiz ve ya 2-ci cehd var) 'right' null, 'right_hidden' = true - panel
--  «Düzgün variant cəhdlərin bitəndə görünəcək» yazir.  Tapsiriq baglananda (son tarix kecib)
--  sonraki baxisda (rpc_test_result) acilir.  Qiymetlendirme, sira, diger sahələr DEYISMIR.
--
--  ELAVE (eyni tapsiriq, GPT 10.12): rpc_test_preview hazir (platforma) testi de OXUMAQ ucun acir -
--  muellim onu oz qrupuna veribse ve ya abunesi varsa.  'own' = muellimin oz testidir (idare duymeleri).
--
--  Govdeler canli versiyadan (192/900/940) HERFEN, yalniz 953 setirleri.   ON SERT: 192, 900, 940.
--  Tekrar isledile biler.   Supabase: temp / begin yoxdur.
-- =====================================================================

CREATE OR REPLACE FUNCTION public.rpc_submit_attempt(p_token text, p_attempt_id uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_student uuid := app.session_student(p_token);
  v_att     public.attempts%rowtype;
  v_test    public.tests%rowtype;
  v_score   numeric(7,2) := 0;
  v_max     numeric(7,2) := 0;
  v_timed_out boolean := false;   -- 192
  v_late      boolean := false;   -- 192: guzest de kecib - cavablar sayilmir
  v_limit   int;
  v_asg     boolean;   -- 953: aciq tapsiriq var
  v_reveal  boolean;   -- 953: duzgun variant gosterilir
  r         record;
begin
  if v_student is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;

  select * into v_att from public.attempts
   where id = p_attempt_id and student_id = v_student;
  if not found then
    raise exception 'Cehd tapilmadi.' using errcode = '22023';
  end if;
  if v_att.status <> 'in_progress' then
    raise exception 'Bu cehd artiq baglanib.' using errcode = '42501';
  end if;

  select * into v_test from public.tests where id = v_att.test_id;
  --  192: vaxt limiti SERVERDE. Limit kecibse cehd «vaxt bitdi» kimi
  --  isarelenir; limit + 60 s (sebeke guzesti) de kecibse cavablar
  --  SAYILMIR - sagird telefonun saatini deyise biler, server saatini yox.
  if v_test.time_limit_sec is not null then
    v_timed_out := now() > v_att.started_at + make_interval(secs => v_test.time_limit_sec);
    if now() > v_att.started_at + make_interval(secs => v_test.time_limit_sec + 60) then
      v_late := true;
      p_answers := '[]'::jsonb;
    end if;
  end if;
  -- Cehd limiti teyinatdan gelir; teyinat yoxdursa testin ozunden
  --  Qrup + ferdi teyinat eyni vaxtda acıq ola biler - "more than one
  --  row returned by a subquery" vermesin: ferdi olan ustundur, bir setir.
  select coalesce((select a.max_attempts from public.assignments a
                    where a.class_id = v_att.class_id and a.test_id = v_att.test_id
                      and (a.student_id is null or a.student_id = v_student)
                      and app.assignment_open(a.*)
                    order by a.student_id nulls last limit 1),
                  v_test.max_attempts) into v_limit;

  v_asg := exists (select 1 from public.assignments a
                    where a.class_id = v_att.class_id and a.test_id = v_att.test_id
                      and (a.student_id is null or a.student_id = v_student)
                      and app.assignment_open(a.*));

  -- Her sual uzre serverde yoxlanis
  for r in
    select q.id, q.kind, coalesce(tq.points, q.points) as points, q.topic_id,
           --  132: sagirdin GORDUYU (render olunmus) metn yazilir
           app.pq_render(q.body, v_att.params->(q.id::text)) as q_body,
           app.pq_render(q.explanation, v_att.params->(q.id::text)) as q_expl,
           coalesce((select array_agg(o.id order by o.id) from public.question_options o
                      where o.question_id = q.id and o.is_correct), '{}') as correct_ids,
           coalesce((select array_agg(lower(btrim(app.pq_render(o.body, v_att.params->(q.id::text)))))
                       from public.question_options o
                      where o.question_id = q.id and o.is_correct), '{}') as correct_texts,
           (select a from jsonb_array_elements(coalesce(p_answers,'[]'::jsonb)) a
             where a->>'q' = q.id::text limit 1) as ans
      from public.test_questions tq
      join public.questions q on q.id = tq.question_id
     where tq.test_id = v_att.test_id
  loop
    declare
      v_sel  uuid[] := '{}';
      v_txt  text;
      v_ok   boolean := false;   -- null = cavab verilmeyib
      v_sec  int;                -- sualda kecirilen saniye (tetbiq gonderir)
      v_sure boolean;            -- "eminem" (true) / "emin deyilem" (false)
    begin
      v_max := v_max + r.points;

      if r.ans is not null then
        --  128: cavab terzi.  Olmasa null - kohne tetbiq de isleyir.
        if (r.ans->>'s') ~ '^[0-9]+$' then
          v_sec := least(3600, (r.ans->>'s')::int);
        end if;
        if r.ans ? 'c' and jsonb_typeof(r.ans->'c') = 'boolean' then
          v_sure := (r.ans->>'c')::boolean;
        end if;
        if r.ans ? 'o' then
          select coalesce(array_agg((e)::uuid order by (e)::uuid), '{}') into v_sel
            from jsonb_array_elements_text(r.ans->'o') e
           where e ~ '^[0-9a-fA-F-]{36}$';
        end if;
        v_txt := nullif(btrim(coalesce(r.ans->>'t','')), '');
      end if;

      if r.ans is null or (array_length(v_sel,1) is null and v_txt is null) then
        --  Sagird bu suala HEC TOXUNMAYIB.  "Sehv cavab verdi" ile eyni
        --  sey deyil - hesabatda ayrilsin deye null yazilir.  Bal yene 0.
        v_ok := null;
      elsif r.kind = 'text' then
        v_ok := v_txt is not null and lower(v_txt) = any (r.correct_texts);
      else
        v_ok := array_length(r.correct_ids,1) is not null
                and v_sel @> r.correct_ids and r.correct_ids @> v_sel;
      end if;

      if v_ok is true then v_score := v_score + r.points; end if;

      --  Sualin metni de yazilir: muellim sonradan sual redakte etse,
      --  bu hesabat hele de sagirdin GORDUYU sual gosterecek.
      insert into public.attempt_answers
        (attempt_id, question_id, topic_id, selected_option_ids, text_answer,
         is_correct, points, question_body, question_explanation, seconds, sure)
      values
        (p_attempt_id, r.id, r.topic_id, v_sel, v_txt, v_ok,
         case when v_ok is true then r.points else 0 end, r.q_body, r.q_expl,
         v_sec, v_sure)
      on conflict (attempt_id, question_id) do update
        set selected_option_ids = excluded.selected_option_ids,
            text_answer         = excluded.text_answer,
            is_correct          = excluded.is_correct,
            points              = excluded.points,
            question_body        = excluded.question_body,
            question_explanation = excluded.question_explanation,
            seconds             = excluded.seconds,
            sure                = excluded.sure,
            answered_at         = now();
    end;
  end loop;

  update public.attempts
     set status       = 'submitted',
         timed_out    = v_timed_out,
         finished_at  = now(),
         duration_sec = greatest(0, extract(epoch from (now() - started_at))::int),
         score        = v_score,
         max_score    = v_max,
         percent      = case when v_max > 0 then round(v_score * 100 / v_max, 2) else 0 end
   where id = p_attempt_id
   returning * into v_att;

  --  953: duzgun variant yalniz yeniden islemek mumkun olmayanda (ve ya tapsiriqsiz serbest testde)
  v_reveal := not v_asg or (v_limit > 0 and
                (select count(*) from public.attempts a2
                  where a2.student_id = v_student and a2.test_id = v_att.test_id
                    and a2.status = 'submitted') >= v_limit);

  return jsonb_build_object(
    'attempt_id',   v_att.id,
    'timed_out',    v_att.timed_out,
    'late',         v_late,
    'score',        v_att.score,
    'max_score',    v_att.max_score,
    'percent',      v_att.percent,
    'passed',       v_att.percent >= v_test.pass_percent,
    'duration_sec', v_att.duration_sec,
    'diagnostic',   v_test.is_diagnostic,
    'topics',       app.diag_student_map(v_att.id, v_test.is_diagnostic),
    -- "Bir de cehd ede bilersen" yazisi ucun: hele cehd qalibmi?
    'can_retry',    v_limit = 0 or
                    (select count(*) from public.attempts a2
                      where a2.student_id = v_student and a2.test_id = v_att.test_id
                        and a2.status = 'submitted') < v_limit,
    'questions', coalesce((
      --  Suret: sagird hansi sual gorubse, onu gosteririk.
      --  Sual sonradan redakte olunsa da bu netice deyismir.
      --  "picked" - sagirdin sectiyi variantIN METNI (testi yazarken
      --  artiq gorub - yeni sizinti yoxdur).  Hansi variantin DOGRU
      --  oldugu (is_correct) heç vaxt qayıtmır - 116_sagird_tam_netice.sql-
      --  deki eyni qayda burada da isleyir.
      select jsonb_agg(x order by tq.ord)
        from public.attempt_answers aa
        join public.test_questions tq
          on tq.test_id = v_att.test_id and tq.question_id = aa.question_id
        --  900: sekil ANLIQ NUSXEDE yoxdur (attempt_answers yalniz metni
        --  saxlayir), ona gore suala qosuluruq.  left join - sual silinse
        --  de netice ekrani acilir, sadece sekilsiz.
        left join public.questions qq on qq.id = aa.question_id
        cross join lateral (
          select jsonb_build_object(
                   'question_id', aa.question_id,
                   'body',        aa.question_body,
                   'media_url',   qq.media_url,
                   'explanation', aa.question_explanation,
                   'correct',     aa.is_correct,
                   --  Metn tipli sual variant deyil, yazi qebul edir -
                   --  onda selected_option_ids bosdur, text_answer dolur.
                   --  953: DUZGUN VARIANT - yalniz v_reveal olanda (cehd qalmayib ve ya tapsiriqsiz serbest test).
                   --  Cehd qalibsa acar sizmasin: is_correct sagirde getmir (qayda 1), yalniz bitmis cehdin
                   --  neticesinde, yeniden islemek mumkun olmayanda.  Variant ID ile secilir - qarisdirma pozmur.
                   'right',       case when v_reveal then coalesce((
                       select jsonb_agg(app.pq_render(o.body, v_att.params->(aa.question_id::text)) order by o.ord)
                         from public.question_options o
                        where o.question_id = aa.question_id and o.is_correct), '[]'::jsonb) end,
                   'right_hidden', not v_reveal,
                   'skipped',     coalesce(cardinality(aa.selected_option_ids), 0) = 0
                                  and coalesce(btrim(aa.text_answer), '') = '',
                   'picked',      case
                     when aa.text_answer is not null and aa.text_answer <> ''
                       then jsonb_build_array(aa.text_answer)
                     else coalesce((
                       select jsonb_agg(app.pq_render(o.body, v_att.params->(aa.question_id::text)) order by o.ord)
                         from public.question_options o
                        where o.id = any(aa.selected_option_ids)), '[]'::jsonb)
                   end
                 ) as x
        ) q
       where aa.attempt_id = v_att.id), '[]'::jsonb)
  );
end $function$;

CREATE OR REPLACE FUNCTION public.rpc_test_result(p_token text, p_test_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_student uuid := app.session_student(p_token);
  v_att  public.attempts%rowtype;
  v_test public.tests%rowtype;
  v_limit int;
  v_asg   boolean;
  v_reveal boolean;
begin
  if v_student is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;

  select * into v_att from public.attempts
   where student_id = v_student and test_id = p_test_id and status = 'submitted'
   order by percent desc, finished_at desc
   limit 1;
  if not found then
    raise exception 'Bu testin neticesi tapilmadi.' using errcode = '22023';
  end if;

  select * into v_test from public.tests where id = p_test_id;

  --  953: duzgun variant - submit ile EYNI qayda: aciq tapsiriq yoxdursa ve ya cehd limiti dolubsa
  select a.max_attempts into v_limit from public.assignments a
   where a.class_id = v_att.class_id and a.test_id = p_test_id
     and (a.student_id is null or a.student_id = v_student)
     and app.assignment_open(a.*)
   order by a.student_id nulls last limit 1;
  v_asg := found;
  v_reveal := not v_asg or (v_limit > 0 and
                (select count(*) from public.attempts a2
                  where a2.student_id = v_student and a2.test_id = p_test_id
                    and a2.status = 'submitted') >= v_limit);

  return jsonb_build_object(
    'attempt_id',   v_att.id,
    'score',        v_att.score,
    'max_score',    v_att.max_score,
    'percent',      v_att.percent,
    'passed',       v_att.percent >= v_test.pass_percent,
    'duration_sec', v_att.duration_sec,
    'timed_out',    v_att.timed_out,
    'finished_at',  v_att.finished_at,
    'can_retry',    false,   -- baxis rejimi: cehd bitib
    'diagnostic',   v_test.is_diagnostic,
    'topics',       app.diag_student_map(v_att.id, v_test.is_diagnostic),
    'test', jsonb_build_object('id', v_test.id, 'title', v_test.title,
                               'pass_percent', v_test.pass_percent),
    'questions', coalesce((
      --  Suret: sagird hansi sual gorubse, onu gosteririk.
      --  Sual sonradan redakte olunsa da bu netice deyismir.
      --  "picked" - sagirdin sectiyi variantIN METNI, o cavabi
      --  testi yazarken artiq gorub - burda YENI heç nə sızmır.
      --  Hansi variantin DOGRU oldugu (is_correct) heç vaxt qayıtmır.
      select jsonb_agg(x order by tq.ord)
        from public.attempt_answers aa
        join public.test_questions tq
          on tq.test_id = v_att.test_id and tq.question_id = aa.question_id
        --  900: sekil ANLIQ NUSXEDE yoxdur (attempt_answers yalniz metni
        --  saxlayir), ona gore suala qosuluruq.  left join - sual silinse
        --  de netice ekrani acilir, sadece sekilsiz.
        left join public.questions qq on qq.id = aa.question_id
        cross join lateral (
          select jsonb_build_object(
                   'question_id', aa.question_id,
                   'body',        aa.question_body,
                   'media_url',   qq.media_url,
                   'explanation', aa.question_explanation,
                   'correct',     aa.is_correct,
                   --  Metn tipli sual variant deyil, yazi qebul edir -
                   --  onda selected_option_ids bosdur, text_answer dolur.
                   --  953: DUZGUN VARIANT - yalniz v_reveal olanda (cehd qalmayib ve ya tapsiriqsiz serbest test).
                   --  Cehd qalibsa acar sizmasin: is_correct sagirde getmir (qayda 1), yalniz bitmis cehdin
                   --  neticesinde, yeniden islemek mumkun olmayanda.  Variant ID ile secilir - qarisdirma pozmur.
                   'right',       case when v_reveal then coalesce((
                       select jsonb_agg(app.pq_render(o.body, v_att.params->(aa.question_id::text)) order by o.ord)
                         from public.question_options o
                        where o.question_id = aa.question_id and o.is_correct), '[]'::jsonb) end,
                   'right_hidden', not v_reveal,
                   'skipped',     coalesce(cardinality(aa.selected_option_ids), 0) = 0
                                  and coalesce(btrim(aa.text_answer), '') = '',
                   'picked',      case
                     when aa.text_answer is not null and aa.text_answer <> ''
                       then jsonb_build_array(aa.text_answer)
                     else coalesce((
                       select jsonb_agg(app.pq_render(o.body, v_att.params->(aa.question_id::text)) order by o.ord)
                         from public.question_options o
                        where o.id = any(aa.selected_option_ids)), '[]'::jsonb)
                   end
                 ) as x
        ) q
       where aa.attempt_id = v_att.id), '[]'::jsonb)
  );
end $function$;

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
  v_own    boolean := app.can_manage_test(p_test_id);
begin
  --  953 (GPT 10.12): HAZIR (platforma) testin vereqi yalniz OXUMAQ ucun acilir - muellim onu oz qrupuna
  --  veribse ve ya hesabin abunesi varsa (generatorda eyni suallari acarla onsuz da gorur).  Evvel
  --  neticeler sehifesinden «Testin vərəqinə bax» hazir testde «Bu test sizin deyil» verirdi.
  --  Idare (ad, muddet, yeniden yig, sil) ayri RPC-lerdedir ve can_manage_test ile qalir; 'own' paneli bildirir.
  if not v_own then
    v_acc := app.pick_account(null);
    if v_acc is null or not exists (
         select 1 from public.tests t
          where t.id = p_test_id and t.owner_type = 'platform' and t.status = 'published'
            and (app.has_active_subscription(v_acc)
                 or exists (select 1 from public.assignments a join public.classes c on c.id = a.class_id
                             where a.test_id = t.id and c.account_id = v_acc))) then
      raise exception 'Bu test sizin deyil.' using errcode = '42501';
    end if;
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
    'own', v_own,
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

revoke all on function public.rpc_test_preview(uuid) from public, anon;
grant execute on function public.rpc_test_preview(uuid) to authenticated;
revoke all on function public.rpc_submit_attempt(text, uuid, jsonb) from public;
grant execute on function public.rpc_submit_attempt(text, uuid, jsonb) to anon, authenticated;
revoke all on function public.rpc_test_result(text, uuid) from public;
grant execute on function public.rpc_test_result(text, uuid) to anon, authenticated;

--  Hazirliq yoxlamasi - Supabase SQL Editor-da son setir: hazir_953 = t
select position('v_reveal' in pg_get_functiondef('public.rpc_submit_attempt(text,uuid,jsonb)'::regprocedure)) > 0
   and position('v_reveal' in pg_get_functiondef('public.rpc_test_result(text,uuid)'::regprocedure)) > 0
   and position('question_body' in pg_get_functiondef('public.rpc_submit_attempt(text,uuid,jsonb)'::regprocedure)) > 0
   and position('diag_student_map' in pg_get_functiondef('public.rpc_test_result(text,uuid)'::regprocedure)) > 0
   and position('v_own' in pg_get_functiondef('public.rpc_test_preview(uuid)'::regprocedure)) > 0
   and position('md5(o.id' in pg_get_functiondef('public.rpc_test_preview(uuid)'::regprocedure)) > 0
   and not has_function_privilege('anon', 'public.rpc_test_preview(uuid)', 'execute') as hazir_953;
