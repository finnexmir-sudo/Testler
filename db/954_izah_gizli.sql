-- =====================================================================
--  954 : CEHD QALIRSA IZAH DA GIZLI  (2026-12-16, Sahibin qerari)
--
--  953 duzgun varianti yalniz cehd qalmayanda (ve ya tapsiriqsiz serbest testde) qaytarir.
--  Sahib: «Cəhd davam edirsə, həm düzgün variantı, həm də cavabı açıqlayan izahı gizlət.
--  Sonra açılsın.»  Izah cox vaxt cavabi deyir - ikinci cehd onunla edilmesin.
--  rpc_submit_attempt / rpc_test_result: 'explanation' yalniz v_reveal olanda; elave
--  'expl_hidden' (izah var, amma hele gizlidir).  Tapsiriq baglananda ve ya cehd limiti
--  dolanda sonraki baxisda (rpc_test_result) acilir.  Qiymetlendirme, attempt_answers-deki
--  suret, muellim terefi (rpc_attempt_sheet, vereq) DEYISMIR.
--
--  Govdeler 953-den (canlida isledilib, hazir_953 = t) HERFEN, yalniz 954 setirleri.
--  ON SERT: 953.   Tekrar isledile biler.   Supabase: temp / begin yoxdur.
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
                   --  954 (Sahib 16.12): cehd qalirsa cavabi aciqlayan IZAH da gizlidir - duzgun variantla birlikde acilir
                   'explanation', case when v_reveal then aa.question_explanation end,
                   'expl_hidden', not v_reveal and coalesce(btrim(aa.question_explanation), '') <> '',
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
                   --  954 (Sahib 16.12): cehd qalirsa cavabi aciqlayan IZAH da gizlidir - duzgun variantla birlikde acilir
                   'explanation', case when v_reveal then aa.question_explanation end,
                   'expl_hidden', not v_reveal and coalesce(btrim(aa.question_explanation), '') <> '',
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

revoke all on function public.rpc_submit_attempt(text, uuid, jsonb) from public;
grant execute on function public.rpc_submit_attempt(text, uuid, jsonb) to anon, authenticated;
revoke all on function public.rpc_test_result(text, uuid) from public;
grant execute on function public.rpc_test_result(text, uuid) to anon, authenticated;

--  Hazirliq yoxlamasi - Supabase SQL Editor-da son setir: hazir_954 = t
select position('expl_hidden' in pg_get_functiondef('public.rpc_submit_attempt(text,uuid,jsonb)'::regprocedure)) > 0
   and position('expl_hidden' in pg_get_functiondef('public.rpc_test_result(text,uuid)'::regprocedure)) > 0
   and position('v_reveal' in pg_get_functiondef('public.rpc_submit_attempt(text,uuid,jsonb)'::regprocedure)) > 0
   and position('diag_student_map' in pg_get_functiondef('public.rpc_test_result(text,uuid)'::regprocedure)) > 0 as hazir_954;
