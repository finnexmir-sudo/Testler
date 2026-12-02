-- =====================================================================
--  943_cavab_jurnali.sql — ortaq cavab jurnali (sira 2, Sahib tesdiqi 02.12)
--  Layihe: docs/qeydler/cavab-jurnali.md (v2).
--
--  Her cavab - hansi yoldan gelirse gelsin - bir cedvele (public.answer_log) BIR funksiya ile
--  (app.answer_log_write) yazilir:
--    test / diaqnostika  -> attempt_answers uzerinde trigger (rpc_submit_attempt, app.demo_attempt deyismir)
--    gundelik paket      -> rpc_student_daily_answer
--    movzu mesqi         -> rpc_student_practice_answer
--    sehv defteri        -> rpc_student_mistake_answer
--    ders mesqi          -> rpc_student_mesq_answer
--  Qaydalar: yalniz elave (update / delete yoxdur, sagird silinende cascade); unique (src, ref) -
--  eyni cavab iki defe dusmur; kohne tarixce KOCURULMUR ve texminle doldurulmur; jurnal xetasi
--  sagirdin cavabini SINDIRMIR - answer_log_errors-a yazilir (itki sessiz qalmir).
--  942 gostericileri, ekranlar, RPC cavablari, aile menimsemesi DEYISMIR.
--  CANLIDA: bu fayl, sonra 05_grants.sql.  Tekrar isledile biler.
-- =====================================================================

create table if not exists public.answer_log (
  id          bigserial primary key,
  student_id  uuid not null references public.students(id) on delete cascade,
  question_id uuid not null,
  topic_id    uuid,
  ders        text,
  skills      text[] not null default '{}',
  eyni        text[] not null default '{}',
  src         text not null check (src in ('test', 'diag', 'gundelik', 'tekrar', 'mesq', 'ders_mesq', 'sehv')),
  detail      text,
  ref         text not null,
  ok          boolean,
  help        smallint check (help between 0 and 4),
  try_no      smallint not null,
  first_seen  boolean not null,
  seconds     int,
  sure        boolean,
  params      jsonb,
  class_id    uuid,
  demo        boolean not null default false,
  at          timestamptz not null default now(),
  unique (src, ref)
);
comment on column public.answer_log.help is
  'cavabdan EVVEL gosterilen komek: 0 yox, 1 ipucu-1, 2 ipucu-2, 3 izah/hell, 4 duz cavab; null = bilinmir';
comment on column public.answer_log.eyni is
  'sualin «eyni» ailesi (bank nisani eyni:) - ferqli sual ID-si, amma eyni qurulus; «yeni veziyyet» sayilmir';
comment on column public.answer_log.detail is 'gundelik paketin slotu (yeni, tekrar, sehv, ...)';
create index if not exists answer_log_student_at on public.answer_log (student_id, at);
create index if not exists answer_log_student_q  on public.answer_log (student_id, question_id);
create index if not exists answer_log_student_d  on public.answer_log (student_id, ders);
alter table public.answer_log enable row level security;

create table if not exists public.answer_log_errors (
  id    bigserial primary key,
  src   text,
  ref   text,
  err   text,
  at    timestamptz not null default now()
);
alter table public.answer_log_errors enable row level security;

--  Jurnalin baslama ani (bir defe yazilir): kohne menbelerden «necenci cehd» yalniz bundan EVVELKI cavablari sayir -
--  sonrakilar onsuz da jurnaldadir (iki defe sayilmasin).
insert into public.app_state (key, val) values ('answer_log', jsonb_build_object('start', now()))
on conflict (key) do nothing;

--  BIR yazi funksiyasi (toplu): app.answer_log_put(jsonb massiv).  Tek cavab (4 RPC) app.answer_log_write ile
--  bir elementli massiv kimi, test cavablari trigger-de BUTUN setirler bir massiv kimi gelir - hamisi eyni sorgudan kecir.
--  Fesil, ders, bacariq sualdan; qrup ve nümunə işarəsi sagirdden - cagiran oturmur.
--  try_no = bu sagirdin bu suala NECENCI cavabi: jurnal + jurnaldan EVVELKI kohne cavablar (yalniz oxunur, kocurulmur)
--  + eyni topludaki evvelki setirler.  Gundelik paketin kohne cavablari (jsonb) sayilmir; movzu mesqinin kohne
--  tarixcesi yalniz «gorub» deyir - ona gore kohne tarixceli suallarda try_no «en azi» menasindadir.
--  Xeta cavabi sindirmir: answer_log_errors-a yazilir.
create or replace function app.answer_log_put(p jsonb)
returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_t0 timestamptz;
begin
  if p is null or jsonb_array_length(p) = 0 then return; end if;
  begin
    select coalesce((val->>'start')::timestamptz, now()) into v_t0 from public.app_state where key = 'answer_log';
    v_t0 := coalesce(v_t0, now());
    with inp as (
      select (e->>'student')::uuid st, (e->>'question')::uuid q, e->>'src' src, e->>'ref' ref,
             (e->>'ok')::boolean ok, (e->>'help')::smallint help, (e->>'seconds')::int sec, (e->>'sure')::boolean sure,
             nullif(e->'params', 'null'::jsonb) params, e->>'detail' detail, i
        from jsonb_array_elements(p) with ordinality x(e, i)
       where e->>'student' is not null and e->>'question' is not null and e->>'ref' is not null
         and not exists (select 1 from public.answer_log l where l.src = e->>'src' and l.ref = e->>'ref')
    ), k as (select distinct st, q from inp),
    --  her (sagird, sual) ucun indeksle (lateral): attempts(student_id) -> attempt_answers(attempt_id, question_id)
    c as (select k.st, k.q,
                 (select count(*) from public.answer_log l where l.student_id = k.st and l.question_id = k.q)
               + (select count(*) from public.attempts a join public.attempt_answers aa on aa.attempt_id = a.id and aa.question_id = k.q
                   where a.student_id = k.st and coalesce(aa.answered_at, a.finished_at, a.started_at) < v_t0)
               + (select count(*) from public.mesq_answers m
                   where m.student_id = k.st and m.question_id = k.q and m.is_correct is not null and m.answered_at < v_t0)
               + case when exists (select 1 from public.practice pr where pr.student_id = k.st and k.q = any(pr.seen))
                       and not exists (select 1 from public.answer_log l where l.student_id = k.st and l.question_id = k.q and l.src = 'mesq')
                      then 1 else 0 end as n
            from k),
    r as (select inp.*, (1 + c.n + row_number() over (partition by inp.st, inp.q order by inp.i) - 1)::smallint try_no
            from inp join c on c.st = inp.st and c.q = inp.q)
    insert into public.answer_log (student_id, question_id, topic_id, ders, skills, eyni, src, detail, ref, ok, help,
                                   try_no, first_seen, seconds, sure, params, class_id, demo)
    select r.st, r.q, qq.topic_id,
           (select substr(t, 6) from unnest(qq.tags) t where t like 'ders:%' order by t limit 1),
           coalesce((select array_agg(substr(t, 5) order by t) from unnest(qq.tags) t where t like 'bac:%'), '{}'),
           coalesce((select array_agg(substr(t, 6) order by t) from unnest(qq.tags) t where t like 'eyni:%'), '{}'),
           r.src, r.detail, r.ref, r.ok, r.help, r.try_no, r.try_no = 1, r.sec, r.sure, r.params,
           s.class_id, coalesce(acc.is_demo, false)
      from r
      join public.questions qq on qq.id = r.q
      join public.students s on s.id = r.st
      left join public.accounts acc on acc.id = s.account_id
     order by r.i
    on conflict (src, ref) do nothing;
  exception when others then
    begin
      insert into public.answer_log_errors (src, ref, err)
      values (p->0->>'src', (p->0->>'ref') || case when jsonb_array_length(p) > 1 then ' +' || (jsonb_array_length(p) - 1) else '' end,
              left(sqlerrm, 500));
    exception when others then null;
    end;
  end;
end $$;

--  Tek cavab (4 RPC): eyni funksiya, bir elementli massiv
create or replace function app.answer_log_write(
  p_student uuid, p_question uuid, p_src text, p_ref text, p_ok boolean, p_help smallint,
  p_seconds int default null, p_sure boolean default null, p_params jsonb default null, p_detail text default null)
returns void
language sql security definer set search_path = public, extensions, pg_temp as $$
  select app.answer_log_put(jsonb_build_array(jsonb_build_object(
           'student', p_student, 'question', p_question, 'src', p_src, 'ref', p_ref, 'ok', p_ok, 'help', p_help,
           'seconds', p_seconds, 'sure', p_sure, 'params', p_params, 'detail', p_detail)))
$$;

--  Test / diaqnostika: attempt_answers uzerinde EMR seviyyeli trigger - bir testin (ve ya nümunə qurulusunun)
--  butun cavablari bir massiv kimi.  Komek: test zamani yoxdur (0).
create or replace function app.trg_answer_log()
returns trigger
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  --  Nümunə qurulusu (app.demo_build) cavablari bir-bir yazir - orada trigger gozleyir, qurulusun sonunda
  --  butun cavablar EYNI funksiyaya bir defe oturulur (1 745 cagiris evezine 1).
  if coalesce(current_setting('app.answer_log_defer', true), '') = 'on' then return null; end if;
  perform app.answer_log_put((
    select jsonb_agg(jsonb_build_object(
             'student', a.student_id, 'question', n.question_id,
             'src', case when coalesce(t.is_diagnostic, false) then 'diag' else 'test' end,
             'ref', n.id::text, 'ok', n.is_correct, 'help', 0, 'seconds', n.seconds, 'sure', n.sure)
           order by n.answered_at, n.id)
      from nw n join public.attempts a on a.id = n.attempt_id
      left join public.tests t on t.id = a.test_id));
  return null;
end $$;
drop trigger if exists trg_answer_log on public.attempt_answers;
create trigger trg_answer_log after insert on public.attempt_answers
  referencing new table as nw for each statement execute function app.trg_answer_log();

drop function if exists app.answer_try_no(uuid, uuid);
revoke all on function app.answer_log_put(jsonb) from public;
revoke all on function app.answer_log_write(uuid, uuid, text, text, boolean, smallint, int, boolean, jsonb, text) from public;
revoke all on function app.trg_answer_log() from public;

-- --------------------------------------------------------------------- rpc_student_daily_answer
CREATE OR REPLACE FUNCTION public.rpc_student_daily_answer(p_token text, p_question_id uuid, p_option_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_st   uuid := app.session_student(p_token);
  v_day  date := (now() at time zone 'Asia/Baku')::date;
  p      public.daily_packs%rowtype;
  v_n    int;
  v_i    int;
  v_cur  jsonb;
  v_ok   boolean;
  v_exp  text;
  v_m    public.mistakes%rowtype;
begin
  if v_st is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;
  if not app.has_active_subscription(
       (select account_id from public.students where id = v_st)) then
    raise exception 'Gundelik tekrar abune paketine daxildir.' using errcode = '42501';
  end if;

  select * into p from public.daily_packs where student_id = v_st and day = v_day for update;
  v_n := coalesce(jsonb_array_length(p.items), 0);
  v_i := coalesce(jsonb_array_length(p.answers), 0);
  if v_n = 0 or v_i >= v_n then
    raise exception 'Bugünkü təkrar bitdi.' using errcode = '22023';
  end if;
  v_cur := p.items->v_i;
  if (v_cur->>'q')::uuid <> p_question_id then
    raise exception 'Bu sual artıq cavablanıb — səhifəni yenilə.' using errcode = '22023';
  end if;

  select o.is_correct into v_ok from public.question_options o
   where o.id = p_option_id and o.question_id = p_question_id;
  if v_ok is null then
    raise exception 'Variant tapilmadi.' using errcode = '22023';
  end if;
  select app.pq_render(coalesce(q.explanation, ''), v_cur->'params')
    into v_exp from public.questions q where q.id = p_question_id;

  --  Sehv defterine test kimi DEYIL, mesq kimi yazilir: sehv cavab
  --  SABAHA qalir, bu gunun paketinde bir de cixmir.
  perform app.mistake_note(v_st, p_question_id, v_ok, true);

  --  Ailə yolu: cavab mənimsəmə jurnalına da yazılır
  if exists (select 1 from public.family_kids fk where fk.student_id = v_st) then
    declare v_tp uuid;
    begin
      v_tp := coalesce(nullif(v_cur->>'tid', '')::uuid,
                       (select coalesce(t.parent_id, t.id) from public.questions q
                          join public.topics t on t.id = q.topic_id where q.id = p_question_id));
      if v_tp is not null then
        perform app.mastery_note(v_st, v_tp, p_question_id, v_ok, v_cur->>'src');
      end if;
    end;
  end if;
  select * into v_m from public.mistakes
   where student_id = v_st and question_id = p_question_id;

  --  943: ortaq cavab jurnali (bir funksiya; xeta cavabi sindirmir).  Komek cavabdan SONRA gelir -> 0.
  perform app.answer_log_write(v_st, p_question_id,
            case when v_cur->>'src' = 'tekrar' then 'tekrar' else 'gundelik' end,
            v_st::text || '|' || v_day::text || '|' || p_question_id::text,
            v_ok, 0::smallint, null, null, v_cur->'params', v_cur->>'src');

  update public.daily_packs
     set answers = p.answers || jsonb_build_object(
                     'q', p_question_id, 'ok', v_ok, 'topic', v_cur->>'topic'),
         done_at = case when v_i + 1 >= v_n then now() else done_at end
   where student_id = v_st and day = v_day;

  return jsonb_build_object(
    'correct', v_ok,
    'explanation', v_exp,
    'closed', v_m.status = 'closed',
    'i', v_i + 1, 'total', v_n,
    'done', v_i + 1 >= v_n,
    'ok', (select count(*) from public.daily_packs d,
                  jsonb_array_elements(d.answers) a
            where d.student_id = v_st and d.day = v_day and (a->>'ok')::boolean));
end $function$;

-- --------------------------------------------------------------------- rpc_student_practice_answer
CREATE OR REPLACE FUNCTION public.rpc_student_practice_answer(p_token text, p_topic_id uuid, p_question_id uuid, p_option_ids uuid[] DEFAULT NULL::uuid[], p_text text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_st   uuid := app.session_student(p_token);
  p      public.practice%rowtype;
  q      public.questions%rowtype;
  v_par  jsonb;
  v_ok   boolean;
  v_sel  uuid[] := coalesce(p_option_ids, '{}');
  v_cor  uuid[];
  v_txt  text := nullif(btrim(coalesce(p_text, '')), '');
  v_new  int;
  v_gain int;
  v_was  boolean;
begin
  if v_st is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;
  select * into p from public.practice where student_id = v_st and topic_id = p_topic_id;
  if p.student_id is null or p.cur is null or (p.cur->>'q')::uuid <> p_question_id then
    raise exception 'Bu sual artıq bağlanıb — «Növbəti» bas.' using errcode = '22023';
  end if;
  select * into q from public.questions where id = p_question_id;
  v_par := p.cur->'params';

  if q.kind = 'text' then
    v_ok := v_txt is not null and lower(v_txt) = any (
      select lower(btrim(app.pq_render(o.body, v_par))) from public.question_options o
       where o.question_id = q.id and o.is_correct);
  else
    select coalesce(array_agg(o.id order by o.id), '{}') into v_cor
      from public.question_options o where o.question_id = q.id and o.is_correct;
    select coalesce(array_agg(x order by x), '{}') into v_sel from unnest(v_sel) x;
    v_ok := array_length(v_cor, 1) is not null and v_sel @> v_cor and v_cor @> v_sel;
  end if;
  if not v_ok and v_txt is null and array_length(v_sel, 1) is null then
    raise exception 'Cavab seçilməyib.' using errcode = '22023';
  end if;

  if v_ok then
    v_gain := case when p.score < 80 then 8 + 4 * q.difficulty else 4 + 2 * q.difficulty end;
  else
    v_gain := case when p.score < 80 then -8 else -12 end;
  end if;
  v_new := least(100, greatest(0, p.score + v_gain));
  v_was := p.mastered_at is not null;

  update public.practice
     set score = v_new,
         streak = case when v_ok then p.streak + 1 else 0 end,
         answered = p.answered + 1,
         correct = p.correct + case when v_ok then 1 else 0 end,
         seen = (array_remove(p.seen, q.id) || q.id)[greatest(1, cardinality(array_remove(p.seen, q.id)) + 1 - 29):],
         cur = null,
         mastered_at = case when v_new = 100 and p.mastered_at is null then now() else p.mastered_at end,
         updated_at = now()
   where student_id = v_st and topic_id = p_topic_id;

  --  943: ortaq cavab jurnali.  Acar: sagird + movzu + sual + gosterilme ani (cur.at) - eyni sual sonra yeniden gele biler.
  perform app.answer_log_write(v_st, q.id, 'mesq',
            v_st::text || '|' || p_topic_id::text || '|' || q.id::text || '|' || coalesce(p.cur->>'at', ''),
            v_ok, 0::smallint, null, null, v_par, null);

  --  137: gundelik sayğac
  insert into public.practice_days (student_id, day, n) values (v_st, current_date, 1)
  on conflict (student_id, day) do update set n = public.practice_days.n + 1;

  --  sehv defteri: test kimi (sehv -> acıq, duz -> tekrar/baglanir)
  perform app.mistake_note(v_st, q.id, v_ok, false);

  return jsonb_build_object(
    'correct', v_ok, 'gain', v_new - p.score, 'score', v_new,
    'level', app.practice_level(v_new),
    'streak', case when v_ok then p.streak + 1 else 0 end,
    'mastered', v_new = 100 or v_was,
    'just_mastered', v_new = 100 and not v_was,
    'explanation', case when v_ok then '' else app.pq_render(coalesce(q.explanation, ''), v_par) end,
    'quota', (select jsonb_build_object('paid', qq.o_paid, 'used', qq.o_used, 'max', qq.o_max) from app.practice_quota(v_st) qq));
end $function$;

-- --------------------------------------------------------------------- rpc_student_mistake_answer
CREATE OR REPLACE FUNCTION public.rpc_student_mistake_answer(p_token text, p_question_id uuid, p_option_id uuid)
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
  if v_m.student_id is null or v_m.status = 'closed' or v_m.next_at > now() then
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
                                     where student_id = v_st and status <> 'closed' and next_at <= now()));
end $function$;

-- --------------------------------------------------------------------- rpc_student_mesq_answer
CREATE OR REPLACE FUNCTION public.rpc_student_mesq_answer(p_token text, p_id uuid, p_question_id uuid, p_option_ids uuid[] DEFAULT NULL::uuid[], p_text text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_st   uuid := app.session_student(p_token);
  a      public.mesq_answers%rowtype;
  q      public.questions%rowtype;
  v_ok   boolean;
  v_sel  uuid[] := coalesce(p_option_ids, '{}');
  v_cor  uuid[];
  v_txt  text := nullif(btrim(coalesce(p_text, '')), '');
  v_ch   text;
  v_n    int;
  v_ans  int;
  v_cnt  int;
begin
  if v_st is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;
  select * into a from public.mesq_answers
   where assignment_id = p_id and student_id = v_st and question_id = p_question_id;
  if a.assignment_id is null or a.is_correct is not null then
    raise exception 'Bu sual artıq cavablanıb — «Növbəti» bas.' using errcode = '22023';
  end if;
  select * into q from public.questions where id = p_question_id;

  if q.kind = 'text' then
    if v_txt is null then
      raise exception 'Cavab yazılmayıb.' using errcode = '22023';
    end if;
    v_ok := lower(v_txt) = any (
      select lower(btrim(app.pq_render(o.body, a.params))) from public.question_options o
       where o.question_id = q.id and o.is_correct);
    v_ch := v_txt;
  else
    select coalesce(array_agg(x order by x), '{}') into v_sel
      from unnest(v_sel) x
     where exists (select 1 from public.question_options o where o.id = x and o.question_id = q.id);
    if cardinality(v_sel) = 0 then
      raise exception 'Cavab seçilməyib.' using errcode = '22023';
    end if;
    select coalesce(array_agg(o.id order by o.id), '{}') into v_cor
      from public.question_options o where o.question_id = q.id and o.is_correct;
    v_ok := cardinality(v_cor) > 0 and v_sel @> v_cor and v_cor @> v_sel;
    select string_agg(app.pq_render(o.body, a.params), ' · ' order by o.ord) into v_ch
      from public.question_options o where o.id = any(v_sel);
  end if;

  update public.mesq_answers
     set is_correct = v_ok, chosen = left(v_ch, 300), answered_at = now()
   where assignment_id = p_id and student_id = v_st and question_id = p_question_id;

  --  943: ortaq cavab jurnali (ders mesqi).  Acar = mesq_answers acari.
  perform app.answer_log_write(v_st, p_question_id, 'ders_mesq',
            p_id::text || '|' || v_st::text || '|' || p_question_id::text,
            v_ok, 0::smallint, null, null, a.params, null);

  select count(*) into v_n
    from public.mesq_assignments m, unnest(m.qids) x
   where m.id = p_id and exists (select 1 from public.questions q2 where q2.id = x);
  select count(*) filter (where is_correct is not null), count(*) filter (where is_correct)
    into v_ans, v_cnt
    from public.mesq_answers where assignment_id = p_id and student_id = v_st;

  return jsonb_build_object(
    'correct', v_ok,
    'explanation', app.pq_render(coalesce(q.explanation, ''), a.params),
    'n', v_n, 'answered', v_ans, 'ok', v_cnt, 'done', v_ans >= v_n);
end $function$;

-- --------------------------------------------------------------------- app_demo_build
CREATE OR REPLACE FUNCTION app.demo_build(p_owner uuid, p_account uuid, p_fixed boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  v_riy  uuid; v_lm record; v_l3 record; v_l11 record;   -- esas qrup 7-ci sinif
  v_c1 uuid; v_c2 uuid;
  v_names1 text[] := array['Ayan Məmmədova','Murad Həsənov','Nigar Əliyeva','Tural Quliyev','Leyla Hüseynova',
                           'Elvin Rəhimov','Aysel Kərimova','Kənan İbrahimov','Zəhra Abbasova','Rəşad Nəbiyev',
                           'Fidan Səfərova','Orxan Mustafayev'];
  v_names2 text[] := array['Aytac Cəfərova','Nihad Vəliyev','Günel Əhmədova','Rauf Ağayev',
                           'Səbinə Qasımova','Tunar Bağırov','Lalə Hacıyeva','Ülvi Salmanov'];
  v_names3 text[] := array['Cavid Məmmədli','Nərmin Əsgərova','Emil Tağıyev','Aylin Şirinova','Fərid Zeynalov'];
  v_abil3 numeric[] := array[0.88,0.80,0.72,0.66,0.58];
  v_c3 uuid; v_stu3 uuid[] := '{}'; v_plan3 uuid;
  --  1-ci sagird (DEMO0001 / VDEMO001 - numune girisleri) ORTA seviyyeli:
  --  zeif movzu ve sehv defteri gorunsun.  Gucluler 3 ve 4-dur.
  --  Canli baxisdan sonra qaldirildi: orta 50% ve 7 nefer tehluke zonasinda
  --  hedden artiq zeif gorunurdu; hedef orta 60-65%, zonada 3-4 nefer.
  v_abil1 numeric[] := array[0.82,0.94,0.97,0.88,0.85,0.82,0.80,0.78,0.74,0.68,0.60,0.52];
  v_abil2 numeric[] := array[0.90,0.82,0.78,0.74,0.70,0.66,0.60,0.52];
  v_stu1 uuid[] := '{}'; v_stu2 uuid[] := '{}';
  v_sid uuid; v_code text; v_pcode text; i int; k int;
  v_plan uuid; v_plan2 uuid;
  v_items uuid[]; v_topics uuid[]; v_weak uuid[] := '{}';
  v_item uuid; v_topic uuid; v_tname text; v_test uuid; v_at timestamptz; v_days int[] := array[45,40,35,30,25,20,15,10,3];
  v_par record;
  v_exam uuid; v_diag uuid;
  v_month date := date_trunc('month', current_date)::date;
  v_les uuid; v_d date;
  v_q uuid;
  v_code1 text; v_pcode1 text;
begin
  --  943: cavab jurnali trigger-i quruluş boyu gozleyir; sonda butun cavablar bir defe (asagida)
  perform set_config('app.answer_log_defer', 'on', true);
  perform setseed(case when p_fixed then 0.4242 else random() end);

  -- ---- temizlik (numune hesabin oz melumati)
  delete from public.classes where account_id = p_account;
  delete from public.tests where owner_type = 'educator' and owner_id = p_owner;
  delete from public.feedback where account_id = p_account;
  delete from public.question_reports where account_id = p_account;
  delete from public.students where account_id = p_account;

  update public.accounts set subjects = '{riyaziyyat}', is_demo = true where id = p_account;
  update public.profiles set full_name = 'Nümunə Müəllim' where id = p_owner and coalesce(full_name, '') in ('', 'Nümunə Müəllim');
  --  183: 169-dan sonra 'repetitor-25' satisdan cixdi (25 yer limiti).
  --  Numunede o paket qalmisdi ve deqiq 25 sagirdle limit HEMISE dolu
  --  idi - gosterisde "Paketin limiti dolub" xeberdarligi cixirdi.
  --  Indi numune canli mehsulun ozunu gosterir: 'sagird-basi', limitsiz.
  delete from public.subscriptions s
   using public.plans p
   where s.account_id = p_account and p.id = s.plan_id and p.slug <> 'sagird-basi';
  if not app.has_active_subscription(p_account) then
    insert into public.subscriptions (account_id, plan_id, status, seats, current_period_end)
    select p_account, p.id, 'active', 1, now() + interval '30 days'
      from public.plans p where p.slug = 'sagird-basi';
  else
    --  Kohne nusxede muddet neceyse qalmisdisa taze yazilir: numune
    --  hemise "aylik abune, novbeti odenis bir aydan sonra" kimi
    --  gorunsun (evvel 365 gun yazilirdi - aylik mehsula uygun deyil).
    update public.subscriptions
       set status = 'active', current_period_end = now() + interval '30 days'
     where account_id = p_account;
  end if;

  select id into v_riy from public.subjects where slug = 'riyaziyyat';
  select l.* into v_lm  from public.levels l where l.code = '7'  order by l.sort limit 1;
  select l.* into v_l3  from public.levels l where l.code = '3'  order by l.sort limit 1;
  select l.* into v_l11 from public.levels l where l.code = '11' order by l.sort limit 1;

  -- ---- qrup 1 (esas, zengin): 7-ci sinif, 12 sagird
  insert into public.classes (account_id, teacher_id, kind, program_id, level_id, name, join_code)
  values (p_account, p_owner, 'tutor_group', v_lm.program_id, v_lm.id, '7-ci sinif — şənbə qrupu', app.gen_login_code(8))
  returning id into v_c1;
  for i in 1..12 loop
    v_code := case when p_fixed then 'DEMO' || lpad(i::text, 4, '0') else app.gen_login_code(8) end;
    v_pcode := case when i = 1 then (case when p_fixed then 'VDEMO001' else 'V' || app.gen_login_code(7) end) else null end;
    insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code, parent_code, created_at)
    values (p_account, v_c1, p_owner, v_names1[i], app.unique_display_name(v_c1, v_names1[i]), v_code, v_pcode,
            now() - interval '50 days' + make_interval(mins => i))
    returning id into v_sid;
    v_stu1 := v_stu1 || v_sid;
    if i = 1 then v_code1 := v_code; v_pcode1 := v_pcode; end if;
  end loop;

  -- ---- plan: riyaziyyat (esas sinif), yarpaqlar, ilk 9 kecilib
  insert into public.class_plans (class_id, subject_id, level_id, created_at)
  values (v_c1, v_riy, v_lm.id, now() - interval '48 days') returning id into v_plan;
  insert into public.class_plan_items (plan_id, topic_id, ord)
  select v_plan, t.id, row_number() over (order by coalesce(par.sort, t.sort), coalesce(par.name, t.name), t.sort, t.name)
    from public.topics t left join public.topics par on par.id = t.parent_id
   where t.subject_id = v_riy and t.level_id = v_lm.id
     and not exists (select 1 from public.topics c where c.parent_id = t.id);
  select array_agg(id order by ord) into v_items from public.class_plan_items where plan_id = v_plan;

  --  zeif movzu (diaqnostikada, hamiya): ilk 9 dersin fesillerinden OLMAYAN
  --  ilk fesil - hovuz ferqli olsun deye
  select t.id into v_topic from public.topics t
   where t.subject_id = v_riy and t.level_id = v_lm.id and t.parent_id is null
     and t.id not in (select tp.o_id from unnest(v_items[1:least(9, cardinality(v_items))]) x
                        join public.class_plan_items it on it.id = x
                        cross join lateral app.pack_topic(it.topic_id) tp)
   order by t.sort limit 1;
  if v_topic is null then
    select tp.o_id into v_topic from app.pack_topic((select topic_id from public.class_plan_items where id = v_items[cardinality(v_items)])) tp;
  end if;
  v_weak := array[v_topic];
  if cardinality(v_items) >= 6 then
    v_weak := v_weak || (select tp.o_id from app.pack_topic((select topic_id from public.class_plan_items where id = v_items[6])) tp);
  end if;

  for i in 1..least(9, cardinality(v_items)) loop
    v_item := v_items[i];
    v_at := now() - make_interval(days => v_days[i]);
    update public.class_plan_items set done_at = v_at where id = v_item;
    select * into v_par from app.pack_topic((select topic_id from public.class_plan_items where id = v_item));
    --  ev tapsirigi
    v_test := app.demo_test(p_owner, v_riy, v_lm.id, v_lm.program_id, array[v_par.o_id], 10,
                v_par.o_name || ' — yoxlama', jsonb_build_object('pack','hw','topics',jsonb_build_array(v_par.o_id::text)),
                '{1,2,3}', null, false, v_at);
    update public.class_plan_items set test_id = v_test where id = v_item;
    insert into public.assignments (class_id, test_id, assigned_by, opens_at, closes_at, max_attempts, created_at)
    values (v_c1, v_test, p_owner, v_at, case when i = 9 then now() + interval '4 days' else v_at + interval '7 days' end, 1, v_at);
    for k in 1..12 loop
      --  sonuncu (acıq) tapsiriq: 4 nefer hele etmeyib
      if i = 9 then
        if k in (3, 7, 10, 12) then continue; end if;
        perform app.demo_attempt(v_stu1[k], v_test, v_c1, v_abil1[k], case when k in (1, 7, 10, 11, 12) then v_weak else v_weak[1:1] end, now() - make_interval(hours => 6 + floor(random() * 60)::int));
      elsif random() < 0.86 then
        perform app.demo_attempt(v_stu1[k], v_test, v_c1, v_abil1[k], case when k in (1, 7, 10, 11, 12) then v_weak else v_weak[1:1] end, v_at + make_interval(hours => 20 + floor(random() * 96)::int));
      end if;
    end loop;
    --  isinme: son uc movzuda
    if i >= 7 then
      v_test := app.demo_test(p_owner, v_riy, v_lm.id, v_lm.program_id, array[v_par.o_id], 5,
                  'İsinmə — ' || v_par.o_name, jsonb_build_object('pack','warm','topics',jsonb_build_array(v_par.o_id::text)),
                  '{1,2}', null, false, v_at - interval '1 day');
      update public.class_plan_items set warm_test_id = v_test where id = v_item;
      insert into public.assignments (class_id, test_id, assigned_by, opens_at, closes_at, max_attempts, created_at)
      values (v_c1, v_test, p_owner, v_at - interval '1 day', v_at, 1, v_at - interval '1 day');
      for k in 1..12 loop
        if random() < 0.7 then
          perform app.demo_attempt(v_stu1[k], v_test, v_c1, v_abil1[k] + 0.1, case when k in (1, 7, 10, 11, 12) then v_weak else v_weak[1:1] end, v_at - make_interval(hours => 2 + floor(random() * 14)::int));
        end if;
      end loop;
    end if;
    --  rub sinagi: 6-ci movzudan sonra
    if i = 6 then
      select array_agg(distinct tp.o_id) into v_topics
        from unnest(v_items[1:6]) x join public.class_plan_items it on it.id = x
        cross join lateral app.pack_topic(it.topic_id) tp;
      v_exam := app.demo_test(p_owner, v_riy, v_lm.id, v_lm.program_id, v_topics, 20,
                  'Rüb sınağı — Riyaziyyat · 6 mövzu', jsonb_build_object('pack','exam','plan',v_plan::text,'topics',to_jsonb(v_topics)),
                  '{1,2,3}', null, false, v_at + interval '1 day');
      insert into public.plan_exams (plan_id, test_id, item_ids, created_at) values (v_plan, v_exam, v_items[1:6], v_at + interval '1 day');
      insert into public.assignments (class_id, test_id, assigned_by, opens_at, closes_at, max_attempts, created_at)
      values (v_c1, v_exam, p_owner, v_at + interval '1 day', v_at + interval '8 days', 1, v_at + interval '1 day');
      for k in 1..12 loop
        if k <> 6 and k <> 11 then
          perform app.demo_attempt(v_stu1[k], v_exam, v_c1, v_abil1[k], case when k in (1, 7, 10, 11, 12) then v_weak else v_weak[1:1] end, v_at + make_interval(days => 2, hours => floor(random() * 96)::int));
        end if;
      end loop;
    end if;
  end loop;

  -- ---- diaqnostika (35 gun evvel): her kok movzudan 3 sual
  select array_agg(t.id) into v_topics from public.topics t
   where t.subject_id = v_riy and t.level_id = v_lm.id and t.parent_id is null;
  v_at := now() - interval '35 days';
  v_diag := app.demo_test(p_owner, v_riy, v_lm.id, v_lm.program_id, v_topics, 3 * cardinality(v_topics),
              'Diaqnostika · Riyaziyyat · ' || v_lm.name,
              jsonb_build_object('kind','diagnostic','subject','riyaziyyat','level',v_lm.code,'per_topic',3),
              '{1,2,3}', 3, true, v_at);
  insert into public.assignments (class_id, test_id, assigned_by, opens_at, closes_at, max_attempts, created_at)
  values (v_c1, v_diag, p_owner, v_at, v_at + interval '7 days', 1, v_at);
  --  diaqnostika dersden EVVELdir: bacariq 0.12 asagi, Kesrler hamiya zeif
  --  (qrup hesabatinda "axsayan movzu" gorunsun)
  for k in 1..12 loop
    perform app.demo_attempt(v_stu1[k], v_diag, v_c1, v_abil1[k] - 0.12, v_weak, v_at + make_interval(hours => 10 + floor(random() * 100)::int));
  end loop;

  -- ---- movzu mesqi: uc sagird
  for k in 1..3 loop
    insert into public.practice (student_id, topic_id, score, streak, answered, correct, mastered_at, started_at, updated_at)
    select v_stu1[k], t.id, 100, 4, 9, 8, now() - interval '6 days', now() - interval '9 days', now() - interval '6 days'
      from public.topics t where t.id = v_topics[1];
    insert into public.practice (student_id, topic_id, score, streak, answered, correct, started_at, updated_at)
    select v_stu1[k], t.id, 40 + 12 * k, 1, 7, 5, now() - interval '2 days', now() - make_interval(hours => 5 * k)
      from public.topics t where t.id = v_weak[1];
  end loop;

  -- ---- davamiyyet: son 6 senbe; odenis: bu ay 8 odenib, kecen ay hamisi
  for k in 0..6 loop
    v_d := (date_trunc('week', current_date)::date + 5) - k * 7;   -- senbe
    if v_d > current_date then continue; end if;
    insert into public.lessons (class_id, held_on, created_by) values (v_c1, v_d, p_owner) returning id into v_les;
    insert into public.attendance (lesson_id, student_id, present)
    select v_les, s, random() > 0.12 from unnest(v_stu1) s;
  end loop;
  insert into public.fee_payments (student_id, month, paid, paid_at, updated_by)
  select v_stu1[g.n], v_month, g.n <= 8, case when g.n <= 8 then now() - make_interval(days => 2 + g.n) end, p_owner
    from generate_series(1, 12) as g(n);
  insert into public.fee_payments (student_id, month, paid, paid_at, updated_by)
  select v_stu1[g.n], (v_month - interval '1 month')::date, true, v_month - make_interval(days => 20 - g.n), p_owner
    from generate_series(1, 12) as g(n);

  -- ---- bize yaz + sual bildirisi
  insert into public.feedback (author_type, user_id, account_id, kind, page, body, created_at)
  values ('teacher', p_owner, p_account, 'teklif', 'hesabat',
          'Qrup hesabatında zəif mövzuların yanında «təkrar dərs» üçün hazır test düyməsi çox yaxşı olardı.',
          now() - interval '4 days');
  select tq.question_id into v_q from public.test_questions tq
   where tq.test_id = (select test_id from public.class_plan_items where id = v_items[2]) order by tq.ord limit 1;
  if v_q is not null then
    insert into public.question_reports (question_id, student_id, reason, note, created_at)
    values (v_q, v_stu1[4], 'yazi', 'Sualda «neçə edər» sözü iki dəfə yazılıb.', now() - interval '2 days');
  end if;

  -- ---- qrup 2: 3-cu sinif, 8 sagird, plan 2 movzu
  insert into public.classes (account_id, teacher_id, kind, program_id, level_id, name, join_code)
  values (p_account, p_owner, 'tutor_group', v_l3.program_id, v_l3.id, '3-cü sinif — ibtidai', app.gen_login_code(8))
  returning id into v_c2;
  for i in 1..8 loop
    v_code := case when p_fixed then 'DEMO' || lpad((12 + i)::text, 4, '0') else app.gen_login_code(8) end;
    insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code, created_at)
    values (p_account, v_c2, p_owner, v_names2[i], app.unique_display_name(v_c2, v_names2[i]), v_code,
            now() - interval '30 days' + make_interval(mins => i))
    returning id into v_sid;
    v_stu2 := v_stu2 || v_sid;
  end loop;
  insert into public.class_plans (class_id, subject_id, level_id, created_at)
  values (v_c2, v_riy, v_l3.id, now() - interval '28 days') returning id into v_plan2;
  insert into public.class_plan_items (plan_id, topic_id, ord)
  select v_plan2, t.id, row_number() over (order by coalesce(par.sort, t.sort), coalesce(par.name, t.name), t.sort, t.name)
    from public.topics t left join public.topics par on par.id = t.parent_id
   where t.subject_id = v_riy and t.level_id = v_l3.id
     and not exists (select 1 from public.topics c where c.parent_id = t.id);
  select array_agg(id order by ord) into v_items from public.class_plan_items where plan_id = v_plan2;
  if cardinality(v_items) >= 2 then
    update public.class_plan_items set done_at = now() - interval '20 days' where id = v_items[1];
    update public.class_plan_items set done_at = now() - interval '12 days' where id = v_items[2];
    --  183: birinci movzunun testini HAMI edib.  Evvel yalniz bir test
    --  var idi ve 5-ci ile 8-ci sagird hec ne etmemis qalirdi - numunede
    --  bos hesabat acilirdi.  "Kim etmeyib" yene isleyir: o iki nefer
    --  ASAGIDAKI (son) tapsirigi etmeyib.
    select * into v_par from app.pack_topic((select topic_id from public.class_plan_items where id = v_items[1]));
    select t.name into v_tname from public.topics t
     where t.id = (select topic_id from public.class_plan_items where id = v_items[1]);
    v_at := now() - interval '20 days';
    v_test := app.demo_test(p_owner, v_riy, v_l3.id, v_l3.program_id, array[v_par.o_id], 10,
                v_tname || ' — yoxlama', jsonb_build_object('pack','hw','topics',jsonb_build_array(v_par.o_id::text)),
                '{1,2,3}', null, false, v_at);
    update public.class_plan_items set test_id = v_test where id = v_items[1];
    insert into public.assignments (class_id, test_id, assigned_by, opens_at, closes_at, max_attempts, created_at)
    values (v_c2, v_test, p_owner, v_at, v_at + interval '7 days', 1, v_at);
    for k in 1..8 loop
      perform app.demo_attempt(v_stu2[k], v_test, v_c2, v_abil2[k], '{}', v_at + make_interval(hours => 20 + floor(random() * 96)::int));
    end loop;
    select * into v_par from app.pack_topic((select topic_id from public.class_plan_items where id = v_items[2]));
    v_at := now() - interval '12 days';
    v_test := app.demo_test(p_owner, v_riy, v_l3.id, v_l3.program_id, array[v_par.o_id], 10,
                v_par.o_name || ' — yoxlama', jsonb_build_object('pack','hw','topics',jsonb_build_array(v_par.o_id::text)),
                '{1,2,3}', null, false, v_at);
    update public.class_plan_items set test_id = v_test where id = v_items[2];
    insert into public.assignments (class_id, test_id, assigned_by, opens_at, closes_at, max_attempts, created_at)
    values (v_c2, v_test, p_owner, v_at, v_at + interval '7 days', 1, v_at);
    for k in 1..8 loop
      if k <> 5 and k <> 8 then
        perform app.demo_attempt(v_stu2[k], v_test, v_c2, v_abil2[k], '{}', v_at + make_interval(hours => 20 + floor(random() * 96)::int));
      end if;
    end loop;
  end if;

  -- ---- qrup 3: 11-ci sinif DIM hazirliq, 5 sagird, 1 movzu kecilib
  insert into public.classes (account_id, teacher_id, kind, program_id, level_id, name, join_code)
  values (p_account, p_owner, 'tutor_group', v_l11.program_id, v_l11.id, '11-ci sinif — DİM hazırlıq', app.gen_login_code(8))
  returning id into v_c3;
  for i in 1..5 loop
    v_code := case when p_fixed then 'DEMO' || lpad((20 + i)::text, 4, '0') else app.gen_login_code(8) end;
    insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code, created_at)
    values (p_account, v_c3, p_owner, v_names3[i], app.unique_display_name(v_c3, v_names3[i]), v_code,
            now() - interval '20 days' + make_interval(mins => i))
    returning id into v_sid;
    v_stu3 := v_stu3 || v_sid;
  end loop;
  insert into public.class_plans (class_id, subject_id, level_id, created_at)
  values (v_c3, v_riy, v_l11.id, now() - interval '18 days') returning id into v_plan3;
  insert into public.class_plan_items (plan_id, topic_id, ord)
  select v_plan3, t.id, row_number() over (order by coalesce(par.sort, t.sort), coalesce(par.name, t.name), t.sort, t.name)
    from public.topics t left join public.topics par on par.id = t.parent_id
   where t.subject_id = v_riy and t.level_id = v_l11.id
     and not exists (select 1 from public.topics c where c.parent_id = t.id);
  select array_agg(id order by ord) into v_items from public.class_plan_items where plan_id = v_plan3;
  --  183: evvel BIR movzu, BIR test var idi ve 4-cu sagird onu da
  --  etmemisdi - numunede o sagirdin butun tablari bos acilirdi.
  --  Indi uc movzu kecilib, ucu de testli; 4-cu sagird yalniz SON
  --  tapsirigi etmeyib ("kim etmeyib" gorunsun deye).
  --  Basliqda YARPAG movzunun adi islenir: pack_topic FESIL adini
  --  qaytarir, uc test eyni adla cixirdi.
  if cardinality(v_items) >= 1 then
   for i in 1..least(3, cardinality(v_items)) loop
    v_at := now() - make_interval(days => 9 + (3 - i) * 7);
    update public.class_plan_items set done_at = v_at where id = v_items[i];
    select * into v_par from app.pack_topic((select topic_id from public.class_plan_items where id = v_items[i]));
    select t.name into v_tname from public.topics t
     where t.id = (select topic_id from public.class_plan_items where id = v_items[i]);
    v_test := app.demo_test(p_owner, v_riy, v_l11.id, v_l11.program_id, array[v_par.o_id], 10,
                v_tname || ' — yoxlama', jsonb_build_object('pack','hw','topics',jsonb_build_array(v_par.o_id::text)),
                '{1,2,3}', null, false, v_at);
    update public.class_plan_items set test_id = v_test where id = v_items[i];
    insert into public.assignments (class_id, test_id, assigned_by, opens_at, closes_at, max_attempts, created_at)
    values (v_c3, v_test, p_owner, v_at, v_at + interval '7 days', 1, v_at);
    for k in 1..5 loop
      if i = least(3, cardinality(v_items)) and k = 4 then continue; end if;
      perform app.demo_attempt(v_stu3[k], v_test, v_c3, v_abil3[k], '{}', v_at + make_interval(hours => 20 + floor(random() * 96)::int));
    end loop;
   end loop;
  end if;

  -- ---- 183: valideyn kodu HER sagirde.  182-den sonra yeni qrupda
  --  kodlar ozu yaranir; numunede yalniz bir sagirdde var idi ve
  --  gosterisde valideyn hissesi gorunmurdu.  Birinci sagirdin kodu
  --  (VDEMO001) toxunulmur - ana sehifedeki "Valideyn kimi bax" ona
  --  baglidir.
  --  Bir statement icinde tekrar yoxlamasi isini gormezdi (hele
  --  yazilmamis setirler gorunmur), ona gore bir-bir verilir -
  --  students_parent_code_key unikal indeksdir.
  for v_sid in select s.id from public.students s
                where s.account_id = p_account and s.parent_code is null
  loop
    update public.students set parent_code = app.parent_code_new() where id = v_sid;
  end loop;

  -- ---- 183: qrup 2 ve 3 ucun de davamiyyet, odenis defteri ve cedvel.
  --  Evvel yalniz 1-ci qrupda var idi - o biri iki qrupun «Davamiyyət»
  --  ve «Ödəniş» tablari numunede bos acilirdi.
  for k in 0..3 loop
    v_d := (date_trunc('week', current_date)::date + 4) - k * 7;    -- cume
    if v_d <= current_date then
      insert into public.lessons (class_id, held_on, created_by) values (v_c2, v_d, p_owner) returning id into v_les;
      insert into public.attendance (lesson_id, student_id, present)
      select v_les, s, random() > 0.1 from unnest(v_stu2) s;
    end if;
    v_d := (date_trunc('week', current_date)::date + 3) - k * 7;    -- cume axsami
    if v_d <= current_date then
      insert into public.lessons (class_id, held_on, created_by) values (v_c3, v_d, p_owner) returning id into v_les;
      insert into public.attendance (lesson_id, student_id, present)
      select v_les, s, random() > 0.1 from unnest(v_stu3) s;
    end if;
  end loop;
  insert into public.fee_payments (student_id, month, paid, paid_at, updated_by)
  select v_stu2[g.n], v_month, g.n <= 6, case when g.n <= 6 then now() - make_interval(days => 3 + g.n) end, p_owner
    from generate_series(1, 8) as g(n);
  insert into public.fee_payments (student_id, month, paid, paid_at, updated_by)
  select v_stu2[g.n], (v_month - interval '1 month')::date, true, v_month - make_interval(days => 18 - g.n), p_owner
    from generate_series(1, 8) as g(n);
  insert into public.fee_payments (student_id, month, paid, paid_at, updated_by)
  select v_stu3[g.n], v_month, g.n <= 4, case when g.n <= 4 then now() - make_interval(days => 4 + g.n) end, p_owner
    from generate_series(1, 5) as g(n);
  insert into public.fee_payments (student_id, month, paid, paid_at, updated_by)
  select v_stu3[g.n], (v_month - interval '1 month')::date, true, v_month - make_interval(days => 16 - g.n), p_owner
    from generate_series(1, 5) as g(n);

  --  Hefte cedveli (177).  Cedvel yoxdursa Icmalda «Bu gün dərs var»
  --  ve «Bütün həftə» kartlari hec vaxt gorunmurdu.  Ucuncu qrupa
  --  bugunku hefte gunu de elave olunur ki, numune hemise "canli" olsun.
  if to_regclass('public.class_schedule') is not null then
    delete from public.class_schedule cs using public.classes c
     where cs.class_id = c.id and c.account_id = p_account;
    insert into public.class_schedule (class_id, weekday, starts_at, mins) values
      (v_c1, 6, '11:00', 90),
      (v_c2, 2, '18:00', 60), (v_c2, 5, '18:00', 60),
      (v_c3, 1, '16:00', 90), (v_c3, 4, '16:00', 90)
    on conflict do nothing;
    insert into public.class_schedule (class_id, weekday, starts_at, mins)
    values (v_c3, extract(isodow from (now() at time zone 'Asia/Baku'))::int, '16:00', 90)
    on conflict do nothing;
  end if;

  --  191: numune ev tapsiriqlari - Tapsiriqlar ekrani bos gorunmesin
  perform app.demo_homework(p_owner, p_account);

  --  943: nümunə cavablari jurnala - EYNI yazi funksiyasi, bir cagiris (demo=true ozu dusur)
  perform set_config('app.answer_log_defer', 'off', true);
  perform app.answer_log_put((
    select jsonb_agg(jsonb_build_object(
             'student', a.student_id, 'question', aa.question_id,
             'src', case when coalesce(t.is_diagnostic, false) then 'diag' else 'test' end,
             'ref', aa.id::text, 'ok', aa.is_correct, 'help', 0, 'seconds', aa.seconds, 'sure', aa.sure)
           order by aa.answered_at, aa.id)
      from public.attempt_answers aa
      join public.attempts a on a.id = aa.attempt_id
      join public.students s on s.id = a.student_id and s.account_id = p_account
      left join public.tests t on t.id = a.test_id));

  return jsonb_build_object('ok', true, 'account_id', p_account, 'student_code', v_code1, 'parent_code', v_pcode1,
                            'classes', 3, 'students', 25);
end $function$;

--  ---------------------------------------------------------------- yoxlama
do $$
declare v text;
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_answer_log') then
    raise exception '943: trigger yoxdur';
  end if;
  if not exists (select 1 from pg_proc where proname = 'demo_build' and pg_get_functiondef(oid) like '%answer_log_put%') then
    raise exception '943: demo_build jurnala qosulmayib';
  end if;
  foreach v in array array['rpc_student_daily_answer','rpc_student_practice_answer',
                           'rpc_student_mistake_answer','rpc_student_mesq_answer'] loop
    if not exists (select 1 from pg_proc where proname = v and pg_get_functiondef(oid) like '%answer_log_write%') then
      raise exception '943: % jurnala qosulmayib', v;
    end if;
  end loop;
  raise notice '943 OK - cavab jurnali: 5 yol bir funksiya ile yazir';
end $$;
