-- =====================================================================
--  942_gostericiler.sql — B7/B8: eyni gosterici her ekranda EYNI qayda ile
--  (Samir tesdiqi, 01.12; sened docs/qeydler/gostericiler-ve-ilkin-netice.md)
--
--  Evvel her RPC reqemi oz sorgusu ile sayirdi: muellim, sagird ve valideyn eyni
--  sagird ucun ferqli test sayi / orta / zeif movzu gorurdu.  Indi qaydalar bir yerdedir:
--
--  1. TEST SAYI = ferqli testler.  Eyni testin tekrar cehdi ayrica: «N test · M təkrar cəhd».
--  2. ORTA = her testin ILK cehdi.  En yaxsi netice testin oz setrinde (deyismir).
--  3. DIAQNOSTIKA orta ve test sayina dusmur (gundelik mesq, sehv defteri, mesq onsuz da
--     cehd yaratmir).  Cavablari movzu neticesine duser - diaqnostika xeritesi ayrica qalir.
--     1-3 -> app.v_test_neticesi (gorunus) + app.m_test_xulase + app.student_trend.
--  4. ZEIF MOVZU: < 60 % VE >= 6 cavab, butun ekranlarda.  6-dan az: sagird ve valideyn
--     faizsiz «Əlavə yoxlayın · N cavab əsasında», muellim faizi cavab sayi ile gorur.
--     min_topic_answers ve alert_weak_min BIR sabitdir: app.weak_min_answers() = 6.
--     Diaqnostikanin «movzuya 3 sual» ededi ayrica sabitdir (app.diag_per_topic) - o
--     zeif movzu heddi deyil, testin qurulusudur.
--  5. ABUNESIZ HESAB: beta dovrunde tarixce kesilmir (app.beta_full_history, bir acar).
--     Odenisden sonrakı qayda ayrica qerardir.  Abune QAPILARI (movzu analizi, gedisat,
--     siqnallar) DEYISMIR - yalniz tarix penceresi.
--  6. TAPSIRIQ VEZIYYETI: planlasdirilib / gozleyir / gecikib / edilib - app.tapsiriq_hali,
--     test, yazili tapsiriq; muellim, sagird, valideyn.  Siqnallarda «vaxtı çatmış» = gecikib.
--
--  Govdeler bazadan TAM goturulub (pg_get_functiondef), deyisen yerler «942» serhi ile.
--  CANLIDA: bu fayl, sonra 05_grants.sql.
-- =====================================================================

--  ---------------------------------------------------------------- 4. bir sabit
create or replace function app.weak_min_answers() returns int
language sql immutable as $$ select 6 $$;
--  kohne adlar eyni deyeri qaytarir - her cagiran eyni heddi gorur
create or replace function app.alert_weak_min() returns int
language sql immutable as $$ select app.weak_min_answers() $$;
create or replace function app.min_topic_answers() returns int
language sql immutable as $$ select app.weak_min_answers() $$;
--  diaqnostika: her movzuya 3 sual (testin qurulusu, hokm heddi deyil)
create or replace function app.diag_per_topic() returns int
language sql immutable as $$ select 3 $$;

--  ---------------------------------------------------------------- 5. tarixce penceresi
--  Beta: hamisi butun dovru gorur.  Odenis basladiqda bu acar false olur ve abunesiz
--  hesab ucun ayrica qerar verilmis dovr (free_history_days) isleyir.
create or replace function app.beta_full_history() returns boolean
language sql immutable as $$ select true $$;
create or replace function app.history_since(p_paid boolean) returns timestamptz
language sql stable as $$
  select case when p_paid or app.beta_full_history() then '-infinity'::timestamptz
              else now() - (app.free_history_days() || ' days')::interval end
$$;

--  ---------------------------------------------------------------- 1-3. test neticesi
--  Her (sagird, test) ucun ILK tehvil verilmis cehd; diaqnostik test yoxdur.
--  Butun «test sayi / orta / gedisat» reqemleri bundan oxunur.
create or replace view app.v_test_neticesi as
  select distinct on (a.student_id, a.test_id)
         a.student_id, a.test_id, a.id as attempt_id, a.percent, a.finished_at
    from public.attempts a
    join public.tests t on t.id = a.test_id
   where a.status = 'submitted' and not t.is_diagnostic
   order by a.student_id, a.test_id, a.finished_at, a.id;
revoke all on app.v_test_neticesi from public;

--  Sagirdin test xulasesi - muellim kartı, sagird ana ekrani, valideyn paneli EYNI funksiya.
--  n / tests / attempts = ferqli test sayi (attempts - kohne ekranlarin acari);
--  repeats = diaqnostik olmayan testlerde ilk cehdden sonraki cehdler.
create or replace function app.m_test_xulase(p_sid uuid, p_since timestamptz default '-infinity')
returns jsonb
language sql stable security definer set search_path = public, extensions, pg_temp as $$
  with n as (
    select v.attempt_id, v.percent, v.finished_at
      from app.v_test_neticesi v
     where v.student_id = p_sid and v.finished_at >= p_since
  ), r as (
    select count(*) k
      from public.attempts a
      join public.tests t on t.id = a.test_id and not t.is_diagnostic
     where a.student_id = p_sid and a.status = 'submitted' and a.finished_at >= p_since
       and not exists (select 1 from n where n.attempt_id = a.id)
  )
  select jsonb_build_object(
           'n',        (select count(*) from n),
           'tests',    (select count(*) from n),
           'attempts', (select count(*) from n),
           'repeats',  (select k from r),
           'avg',      (select round(avg(percent), 0) from n),
           'n30',      (select count(*) from n where finished_at >= now() - interval '30 days'),
           'avg30',    (select round(avg(percent), 0) from n where finished_at >= now() - interval '30 days'))
$$;

--  Gedisat - Siqnallar, muellim kartı, valideyn EYNI funksiya (932); 942: ilk cehd, diaqnostika yox
create or replace function app.student_trend(p_sid uuid, p_since timestamptz default '-infinity')
returns jsonb
language sql stable security definer set search_path = public, extensions, pg_temp as $$
  with att as (
    select v.percent, v.finished_at,
           row_number() over (order by v.finished_at desc) rn
      from app.v_test_neticesi v
     where v.student_id = p_sid and v.finished_at >= p_since
  )
  select jsonb_build_object(
           'n',      count(*),
           'last3',  round(avg(percent) filter (where rn <= 3), 1),
           'prev3',  round(avg(percent) filter (where rn between 4 and 6), 1),
           'prevn',  count(*) filter (where rn between 4 and 6),
           'avg30',  round(avg(percent) filter (where finished_at >= now() - interval '30 days'), 0),
           'n30',    count(*) filter (where finished_at >= now() - interval '30 days'),
           'drop',   app.alert_drop())
    from att
$$;

--  ---------------------------------------------------------------- 4. zeif movzu
--  Sagirdin movzu neticeleri - butun tehvil verilmis cehdlerin cavablari (diaqnostika daxil).
create or replace function app.m_movzu_neticesi(p_sid uuid, p_since timestamptz default '-infinity')
returns table (topic_id uuid, topic text, subject text, total int, correct int, ratio numeric, last_at timestamptz)
language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select t.id, t.name, sub.name, count(*)::int,
         (count(*) filter (where aa.is_correct))::int,
         round(count(*) filter (where aa.is_correct) * 100.0 / count(*), 1),
         max(a.finished_at)
    from public.attempt_answers aa
    join public.attempts a on a.id = aa.attempt_id
                          and a.student_id = p_sid
                          and a.status = 'submitted'
                          and a.finished_at >= p_since
    join public.topics t     on t.id = aa.topic_id
    join public.subjects sub on sub.id = t.subject_id
   group by t.id, t.name, sub.name
$$;

--  Zeif movzu siyahisi: < 60 %.  firm = >= 6 cavab.  Esaslilar evvel, sonra faize gore.
--  p_faiz = false (sagird, valideyn): az cavablida faiz QAYTARILMIR - ekran «Əlavə yoxlayın»
--  yazir; muellim ucun true.
create or replace function app.m_zeif_movzular(p_sid uuid, p_limit int default 3, p_faiz boolean default false)
returns jsonb
language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select coalesce(jsonb_agg(y order by o), '[]'::jsonb)
    from (
      select jsonb_build_object(
               'topic',   m.topic,
               'subject', m.subject,
               'answers', m.total,
               'firm',    m.total >= app.weak_min_answers(),
               'percent', case when p_faiz or m.total >= app.weak_min_answers() then round(m.ratio, 0) end,
               'last_at', m.last_at) y,
             row_number() over (order by m.total >= app.weak_min_answers() desc, m.ratio, m.total desc, m.topic) o
        from app.m_movzu_neticesi(p_sid) m
       where m.ratio < app.alert_weak_pct()
       order by o
       limit p_limit
    ) z
$$;

--  ---------------------------------------------------------------- 6. tapsiriq veziyyeti
--  Yazili tapsirigin son tarixi GUNdur: o gun bitene qeder (Baki) «gözləyir».
create or replace function app.gun_sonu(p_due date) returns timestamptz
language sql immutable as $$
  select case when p_due is null then null
              else ((p_due + 1)::timestamp at time zone 'Asia/Baku') end
$$;
create or replace function app.tapsiriq_hali(p_opens timestamptz, p_deadline timestamptz, p_done boolean)
returns text
language sql stable as $$
  select case when p_done                                          then 'edilib'
              when p_opens is not null and p_opens > now()          then 'planlasdirilib'
              when p_deadline is not null and p_deadline <= now()   then 'gecikib'
              else 'gozleyir' end
$$;

revoke all on function app.m_test_xulase(uuid, timestamptz)              from public;
revoke all on function app.m_movzu_neticesi(uuid, timestamptz)          from public;
revoke all on function app.m_zeif_movzular(uuid, int, boolean)           from public;

-- --------------------------------------------------------------------- rpc_student_report
CREATE OR REPLACE FUNCTION public.rpc_student_report(p_student_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_st    public.students%rowtype;
  v_paid  boolean;
  v_since timestamptz;
begin
  if not app.can_read_student(p_student_id) then
    raise exception 'Bu sagirdin hesabatina giris huququnuz yoxdur.' using errcode = '42501';
  end if;
  select * into v_st from public.students where id = p_student_id;

  v_paid  := app.has_active_subscription(v_st.account_id);
  --  942 (B7 qayda 5): beta dovrunde tarixce kesilmir - bir acar, app.history_since
  v_since := app.history_since(v_paid);

  return jsonb_build_object(
    'paid', v_paid,
    'since', case when v_since = '-infinity'::timestamptz then null else v_since end,
    'min_answers', app.min_topic_answers(),
    --  932: bu qederden az cavabli movzu «ilkin netice» kimi isarelenir (Siqnallarin heddi)
    'firm_answers', app.alert_weak_min(),
    'student', jsonb_build_object(
                 'id', v_st.id, 'full_name', v_st.full_name,
                 'display_name', v_st.display_name, 'login_code', v_st.login_code),

    --  129: sehv defteri sayğaclari
    'mistakes', (
      select jsonb_build_object(
               'open',   count(*) filter (where m.status = 'open'),
               'review', count(*) filter (where m.status = 'review'),
               'closed', count(*) filter (where m.status = 'closed'))
        from public.mistakes m where m.student_id = p_student_id),

    --  133: movzu mesqi - menimsenilib / davam edir, son 6 movzu
    'practice', (
      select jsonb_build_object(
               'mastered', count(*) filter (where p.mastered_at is not null),
               'active',   count(*) filter (where p.mastered_at is null and p.answered > 0),
               'answered', coalesce(sum(p.answered), 0),
               'items', coalesce((
                 select jsonb_agg(jsonb_build_object(
                          'topic', t.name, 'score', p2.score, 'answered', p2.answered,
                          'mastered', p2.mastered_at is not null, 'at', p2.updated_at)
                        order by p2.updated_at desc)
                   from (select * from public.practice p3
                          where p3.student_id = p_student_id and p3.answered > 0
                          order by p3.updated_at desc limit 6) p2
                   join public.topics t on t.id = p2.topic_id), '[]'::jsonb))
        from public.practice p where p.student_id = p_student_id),

    --  942 (B7 qayda 1-3): test sayi = FERQLI testler (+ tekrar cehd ayrica), orta = her testin
    --  ILK cehdi, diaqnostika yox - app.m_test_xulase (sagird ve valideyn ile EYNI funksiya).
    --  «attempts» acari = test sayi (kohne ekran oxuyur).  best / minutes evvelki kimi.
    'summary', app.m_test_xulase(p_student_id, v_since) || (
      select jsonb_build_object(
               'best',     round(coalesce(max(percent), 0), 1),
               'minutes',  round(coalesce(sum(duration_sec), 0) / 60.0, 0))
        from public.attempts
       where student_id = p_student_id and status = 'submitted'
         and finished_at >= v_since),

    --  128: cavab terzi.  Saniye ve "eminem" yalniz yeni tetbiqden gelir;
    --  melumat yoxdursa hamisi 0 - UI karti gizledir (n_meta = 0).
    'style', (
      select jsonb_build_object(
               'n_meta',     count(*) filter (where aa.seconds is not null),
               'hasty',      count(*) filter (where aa.is_correct is false
                                               and aa.seconds is not null and aa.seconds <= app.hasty_sec()),
               'guess_ok',   count(*) filter (where aa.is_correct is true and aa.sure is false),
               'sure_wrong', count(*) filter (where aa.is_correct is false and aa.sure is true),
               'n_sure',     count(*) filter (where aa.sure is not null))
        from public.attempt_answers aa
        join public.attempts a on a.id = aa.attempt_id
       where a.student_id = p_student_id and a.status = 'submitted'
         and a.finished_at >= v_since),

    --  932: gedisat - Siqnallar, valideyn ve sekil karti ile EYNI funksiya
    --  Abunesiz hesabda NULL: valideyn paneli de, Siqnallar da gedisati yalniz abune ile
    --  gosterir (174); abunesizde hesabat son 7 gundur - «son 30 gun» yalan olardi.
    'trend', case when v_paid then app.student_trend(p_student_id) end,

    'attempts', coalesce((
      select jsonb_agg(x order by x->>'at' desc)
      from (
        select jsonb_build_object(
                 'id',       a.id,
                 'at',       a.finished_at,
                 'test',     t.title,
                 'score',    a.score,
                 'max',      a.max_score,
                 'percent',  round(a.percent, 0),
                 'seconds',  a.duration_sec) as x
          from public.attempts a
          join public.tests t on t.id = a.test_id
         where a.student_id = p_student_id and a.status = 'submitted'
           and a.finished_at >= v_since
         order by a.finished_at desc
         limit 30
      ) z), '[]'::jsonb),

    -- Movzu uzre menimseme - YALNIZ odenisli.  Esik YOXDUR: 1 cavab da
    -- gorunur, "az melumat" qerarini UI min_answers ile verir.
    'topics', case when not v_paid then null else coalesce((
      select jsonb_agg(y order by (y->>'ratio')::numeric, y->>'name')
      from (
        select jsonb_build_object(
                 'id',      t.id,
                 'name',    t.name,
                 'subject', sub.name,
                 'subject_slug', sub.slug,
                 'level',   lv.code,
                 'total',   count(*),
                 'correct', count(*) filter (where aa.is_correct),
                 'ratio',   round(count(*) filter (where aa.is_correct) * 100.0 / count(*), 1),
                 --  932: son cavabin tarixi - «ilkin · 3 sual · 22 sen» ve valideyn metninin 30 gunu
                 'last_at', max(a.finished_at)) as y
          from public.attempt_answers aa
          join public.attempts a on a.id = aa.attempt_id
                                and a.student_id = p_student_id
                                and a.status = 'submitted'
                                and a.finished_at >= v_since
          join public.topics t   on t.id = aa.topic_id
          left join public.levels lv on lv.id = t.level_id
          join public.subjects sub on sub.id = t.subject_id
         group by t.id, t.name, sub.name, sub.slug, lv.code
      ) z), '[]'::jsonb) end,

    -- Tekrar sehv edilen suallar - YALNIZ odenisli
    'weak', case when not v_paid then null else coalesce((
      select jsonb_agg(y order by (y->>'wrong')::int desc)
      from (
        select jsonb_build_object(
                 'qid',         aa.question_id,
                 'body',        aa.question_body,
                 --  900: sekil sualdan gelir (nusxede saxlanmir).  Qruplasma
                 --  onsuz da question_id uzredir - min() tek deyeri qaytarir,
                 --  "group by"-a toxunmaq lazim deyil.
                 'media_url',   min(qq.media_url),
                 'explanation', aa.question_explanation,
                 'topic',       min(tp.name),
                 'wrong',       count(*),
                 --  128: bu sualdaki sehvlerin necesi telesik / emin idi
                 'hasty',       count(*) filter (where aa.seconds is not null and aa.seconds <= app.hasty_sec()),
                 'sure_wrong',  count(*) filter (where aa.sure is true)) as y
          from public.attempt_answers aa
          join public.attempts a on a.id = aa.attempt_id
                                and a.student_id = p_student_id
                                and a.status = 'submitted'
                                and a.finished_at >= v_since
          left join public.topics tp on tp.id = aa.topic_id
          left join public.questions qq on qq.id = aa.question_id
         where aa.is_correct is not true
         group by aa.question_id, aa.question_body, aa.question_explanation
         order by count(*) desc
         limit 10
      ) z), '[]'::jsonb) end
  );
end $function$;

-- --------------------------------------------------------------------- rpc_student_tests
CREATE OR REPLACE FUNCTION public.rpc_student_tests(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_student uuid := app.session_student(p_token);
  v_class   uuid;
  v_account uuid;
  v_paid    boolean;
  v_free    boolean;
  v_min     int := app.min_topic_answers();
begin
  if v_student is null then
    raise exception 'Sessiya bitib. Yeniden daxil ol.' using errcode = '28000';
  end if;
  select class_id, account_id into v_class, v_account
    from public.students where id = v_student;
  v_paid := app.has_active_subscription(v_account);

  select free_practice into v_free from public.classes where id = v_class;

  return jsonb_build_object(
    --  191: ev tapsirigi (metnle) - son 45 gun, qrupa ve ya mene verilen.
    --  Edilmeyenler evvel, sonra son tarixe gore.
    'homework', coalesce((
      select jsonb_agg(x order by (x->>'done')::boolean, x->>'due' nulls last, x->>'created_at' desc)
        from (select jsonb_build_object(
                       'id', h.id, 'body', h.body, 'due', h.due,
                       'personal', h.student_id is not null,
                       'created_at', h.created_at,
                       --  942 (B7 qayda 6): veziyyet - muellim ve valideyn ile EYNI funksiya
                       'hal', app.tapsiriq_hali(null, app.gun_sonu(h.due), exists (select 1 from public.homework_done hd where hd.homework_id = h.id and hd.student_id = v_student)),
                       'done', exists (select 1 from public.homework_done hd
                                        where hd.homework_id = h.id and hd.student_id = v_student)) as x
                from public.homework h
               where h.class_id = v_class
                 and (h.student_id is null or h.student_id = v_student)
                 and h.created_at > now() - interval '45 days') z), '[]'::jsonb),
    -- Muellimin teyin etdikleri
    'assigned', coalesce((
      select jsonb_agg(x order by (x->>'closes_at') nulls last, x->>'title')
      from (
        select jsonb_build_object(
                 'id',      t.id,
                 'title',   t.title,
                 'subject', sub.name,
                 'locked',  (not t.is_free and not v_paid),
                 'questions', (select count(*) from public.test_questions tq where tq.test_id = t.id),
                 'time_limit_sec', t.time_limit_sec,
                 'max_attempts',   a.max_attempts,
                 'closes_at',      a.closes_at,
                 --  942 (B7 qayda 6)
                 'hal', app.tapsiriq_hali(a.opens_at, a.closes_at,
                          exists (select 1 from public.attempts at
                                   where at.test_id = t.id and at.student_id = v_student
                                     and at.status = 'submitted')),
                 --  yalniz mene verilibse sagird de bilsin
                 'personal',       a.student_id is not null,
                 --  diaqnostik test - sagird ekraninda nisan
                 'diagnostic',     t.is_diagnostic,
                 'done', (select count(*) from public.attempts at
                           where at.test_id = t.id and at.student_id = v_student
                             and at.status = 'submitted'),
                 'best', (select round(max(at.percent), 0) from public.attempts at
                           where at.test_id = t.id and at.student_id = v_student
                             and at.status = 'submitted')
               ) as x
          from public.assignments a
          join public.tests t     on t.id = a.test_id and t.status = 'published'
          join public.subjects sub on sub.id = t.subject_id
         where a.class_id = v_class and app.assignment_open(a.*)
           --  ferdi teyinat basqasina gorunmur
           and (a.student_id is null or a.student_id = v_student)
      ) z), '[]'::jsonb),

    -- Serbest mesq: yalniz qrup ayari acıq olanda
    'practice', case when not coalesce(v_free, true) then '[]'::jsonb else coalesce((
      select jsonb_agg(x order by x->>'subject', x->>'title')
      from (
        select jsonb_build_object(
                 'id',      t.id,
                 'title',   t.title,
                 'subject', sub.name,
                 'locked',  (not t.is_free and not v_paid),
                 'questions', (select count(*) from public.test_questions tq where tq.test_id = t.id),
                 'time_limit_sec', t.time_limit_sec,
                 'max_attempts',   t.max_attempts,
                 'done', (select count(*) from public.attempts at
                           where at.test_id = t.id and at.student_id = v_student
                             and at.status = 'submitted'),
                 'best', (select round(max(at.percent), 0) from public.attempts at
                           where at.test_id = t.id and at.student_id = v_student
                             and at.status = 'submitted')
               ) as x
          from public.tests t
          join public.subjects sub on sub.id = t.subject_id
         where t.status = 'published' and t.owner_type = 'platform'
           -- Teyin olunmuşdursa "Tapsiriqlar"da gorunur, burada tekrarlanmasin.
           -- Basqasinin ferdi teyinati bu sagirde mane olmamalidir.
           and not exists (select 1 from public.assignments a
                            where a.class_id = v_class and a.test_id = t.id
                              and app.assignment_open(a.*)
                              and (a.student_id is null or a.student_id = v_student))
      ) z), '[]'::jsonb) end,

    --  941: «işlənmiş test · ortalama» - butun tehvil verilmis cehdler (muellim kartindaki
    --  «Bütün dövr» ile eyni dustur).  Evvel ekran cari tapsiriq siyahisindan sayirdi:
    --  «1 test · 70%», tarixcede ise 14 netice.
    --  942 (B7 qayda 1-3): FERQLI testler, ILK cehd, diaqnostika yox - muellim kartı ile EYNI funksiya
    'stats', app.m_test_xulase(v_student),

    -- ------------------------------------------------- en yaxsi netice
    'best', (select round(max(at.percent), 0) from public.attempts at
              where at.student_id = v_student and at.status = 'submitted'),

    -- --------------------------------------------------- dovamlilik
    --  Ne qeder gundur ARDICIL test yazir.  Bugun ve ya dunen bir sey
    --  yazilmayibsa zencir qirilib sayilir - "3 gun" gostermek yalan
    --  motivasiya olar.
    'streak', coalesce((
      with gunler as (
        select distinct at.finished_at::date as gun
          from public.attempts at
         where at.student_id = v_student and at.status = 'submitted'
      ),
      zencirler as (
        select gun,
               gun - (row_number() over (order by gun))::int * interval '1 day' as qrup
          from gunler
      ),
      son as (
        select max(gun) as son_gun, count(*) as uzunluq
          from zencirler
         group by qrup
         order by son_gun desc
         limit 1
      )
      select case when son_gun >= current_date - 1 then uzunluq else 0 end
        from son
    ), 0),

    -- ------------------------------------------------------ novbeti ders
    --  Muellim ekranindaki "NOVBETI DERS" karti ile eyni mentiq: ilk
    --  fenn plani (fenn.sort-a gore), ordakı ilk bitirilməmiş sətir.
    'next_lesson', (
      select jsonb_build_object('topic', t.name, 'subject', sub.name)
        from public.class_plan_items i
        join public.class_plans p on p.id = i.plan_id and p.class_id = v_class
        join public.topics   t   on t.id = i.topic_id
        join public.subjects sub on sub.id = p.subject_id
       where i.done_at is null
       order by sub.sort, i.ord
       limit 1
    ),

    -- --------------------------------------------------- zeif movzular
    --  Valideyn ekranindan ferqli olaraq ABUNƏ TELEB ETMIR: bu, sagirdin
    --  ozune aid tehsil melumatidir, muellimin satdigi analitika deyil.
    --  Ən çoxu 3, ən azı 3 cavab - az sualdan cixan "zeifsen" hokmu
    --  yalan xeberdarlik olar (eyni qayda hesabatda da var).
    --  942 (B8): bir qayda - < 60 % ve >= 6 cavab «zeif»; azdirsa faizsiz «Əlavə yoxlayın»
    'weak', app.m_zeif_movzular(v_student, 3, false),

    -- --------------------------------------------------- kecdiyi dersler
    --  "Novbeti ders" hara gedirik deyir, bu hardan geldik.  Valideyn
    --  ekranindaki eyni sorgu (110_valideyn_duzelis_nisani.sql) - en
    --  coxu 5, en yenisi evvel.
    'lessons', coalesce((
      select jsonb_agg(x order by x->>'at' desc)
        from (
          select jsonb_build_object(
                   'topic',   t.name,
                   'subject', sub.name,
                   'at',      i.done_at) as x
            from public.class_plan_items i
            join public.class_plans p on p.id = i.plan_id and p.class_id = v_class
            join public.topics   t   on t.id = i.topic_id
            join public.subjects sub on sub.id = p.subject_id
           where i.done_at is not null
           order by i.done_at desc limit 5
        ) z), '[]'::jsonb)
  );
end $function$;

-- --------------------------------------------------------------------- rpc_parent_home
CREATE OR REPLACE FUNCTION public.rpc_parent_home(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_sid   uuid := app.session_parent(p_token);
  v_st    public.students%rowtype;
  v_class public.classes%rowtype;
  v_paid  boolean;
  v_min   int := app.min_topic_answers();
  v_now   numeric;
  v_prev  numeric;
begin
  if v_sid is null then
    raise exception 'Sessiya bitib. Kodu yeniden yaz.' using errcode = '28000';
  end if;
  select * into v_st from public.students where id = v_sid;
  select * into v_class from public.classes where id = v_st.class_id;
  v_paid := app.has_active_subscription(v_st.account_id);

  --  Meyl: son 30 gun ve ondan EVVELKI 30 gun.  Cilpaq faiz valideyne
  --  hec ne demir - "8% yaxsilasib" deyir.
  --  942 (B7): ferqli test, ilk cehd, diaqnostika yox (app.v_test_neticesi)
  select round(avg(a.percent), 0) into v_now from app.v_test_neticesi a
   where a.student_id = v_sid
     and a.finished_at >= now() - interval '30 days';
  select round(avg(a.percent), 0) into v_prev from app.v_test_neticesi a
   where a.student_id = v_sid
     and a.finished_at >= now() - interval '60 days'
     and a.finished_at <  now() - interval '30 days';

  return jsonb_build_object(
    --  191: ev tapsirigi (metnle) - valideyn "usaga ne deyilib" gorur
    'homework', coalesce((
      select jsonb_agg(x order by (x->>'done')::boolean, x->>'due' nulls last, x->>'created_at' desc)
        from (select jsonb_build_object(
                       'id', h.id, 'body', h.body, 'due', h.due,
                       'personal', h.student_id is not null,
                       'created_at', h.created_at,
                       --  942 (B7 qayda 6)
                       'hal', app.tapsiriq_hali(null, app.gun_sonu(h.due), exists (select 1 from public.homework_done hd where hd.homework_id = h.id and hd.student_id = v_sid)),
                       'done', exists (select 1 from public.homework_done hd
                                        where hd.homework_id = h.id and hd.student_id = v_sid)) as x
                from public.homework h
               where h.class_id = v_st.class_id
                 and (h.student_id is null or h.student_id = v_sid)
                 and h.created_at > now() - interval '45 days') z), '[]'::jsonb),
    'paid', v_paid,
    --  Tam ad DEYIL - gorunen ad.  Kod yayilsa yad adam usagin tam
    --  adini oyrenmesin.
    'child', jsonb_build_object(
               'name',  v_st.display_name,
               'class', v_class.name),
    'teacher', (select p.full_name from public.profiles p
                 where p.id = v_class.teacher_id),

    -- ------------------------------------------------------ veziyyet
    --  942 (B7 qayda 1-3, 5): test sayi / tekrar cehd / orta - sagird ve muellim ile EYNI funksiya,
    --  butun dovr.  Orta evvelki kimi abune ile (174: «necedir» hissesi).
    'summary', (select case when v_paid then x else x - 'avg' - 'avg30' end
                  from app.m_test_xulase(v_sid) x) || jsonb_build_object(
      --  932: gedisat - muellimin sagird kartindaki ve Siqnallardaki ile EYNI funksiya
      --  (son 3 test / evvelki 3 test).  «delta» (son 30 gun / evvelki 30 gun) qalir -
      --  kohne tetbiq versiyasi onu oxuyur.
      'trend', case when v_paid then app.student_trend(v_sid) end,
      'attempts30', (select count(*) from app.v_test_neticesi a
                      where a.student_id = v_sid
                        and a.finished_at >= now() - interval '30 days'),
      --  174: NE BAS VERIB - pulsuz; NECEDIR (tehlil) - abune ile.
      --  Valideyn «Son nəticələr» siyahisini ve tapsiriqlari HEMISE
      --  gorur; ortalama, meyl ve en yaxsi netice muellimin abunesi
      --  ile acilir.  Sebeb (istifadeci qerari): muellimi valideyne
      --  hesabat vermek eziyyetinden qurtaran hisse elə budur.
      'avg30',  case when v_paid then v_now end,
      'prev30', case when v_paid then v_prev end,
      'delta',  case when v_paid and v_now is not null and v_prev is not null
                     then v_now - v_prev end,
      'best',   case when v_paid then
                  (select round(max(a.percent), 0) from public.attempts a
                    where a.student_id = v_sid and a.status = 'submitted') end),

    -- -------------------------------------------- gozleyen tapsiriq
    --  Ekranin en vacib hissesi: valideyni geri qaytaran yeganə sey.
    'pending', coalesce((
      select jsonb_agg(x order by x->>'closes_at' nulls last)
        from (
          select jsonb_build_object(
                   'title',     t.title,
                   'subject',   sub.name,
                   'closes_at', a.closes_at,
                   --  942 (B7 qayda 6)
                   'hal', app.tapsiriq_hali(a.opens_at, a.closes_at, false),
                   'questions', (select count(*) from public.test_questions tq
                                  where tq.test_id = t.id),
                   'fix', t.is_remedial, 'diag', t.is_diagnostic) as x
            from public.assignments a
            join public.tests t on t.id = a.test_id and t.status = 'published'
            left join public.subjects sub on sub.id = t.subject_id
           where a.class_id = v_st.class_id
             and app.assignment_open(a.*)
             --  bu usaq hele yazmayib
             and not exists (select 1 from public.attempts at
                              where at.test_id = t.id and at.student_id = v_sid
                                and at.status = 'submitted')
             --  ferdi tapsiriqsa YALNIZ bu usaga aiddirsa
             and (a.student_id is null or a.student_id = v_sid)
        ) z), '[]'::jsonb),

    -- --------------------------------------------------- neticeler
    'results', coalesce((
      select jsonb_agg(x order by x->>'at' desc)
        from (
          select jsonb_build_object(
                   'at',      a.finished_at,
                   'test',    t.title,
                   'subject', sub.name,
                   'percent', round(a.percent, 0),
                   --  DUZELIS testi - sutundan gelir, tehmin yox.
                   'fix', t.is_remedial, 'diag', t.is_diagnostic) as x
            from public.attempts a
            join public.tests t on t.id = a.test_id
            left join public.subjects sub on sub.id = t.subject_id
           where a.student_id = v_sid and a.status = 'submitted'
           order by a.finished_at desc limit 10
        ) z), '[]'::jsonb),

    -- ------------------------------------------------ zeif movzular
    --  En coxu 3.  Az cavab varsa GOSTERILMIR - uc sualdan cixarilan
    --  "zeifdir" hokmu valideyni nahaq yere hemlə edir.
    --  942 (B8): sagird ekrani ile EYNI qayda ve sira; az cavabli movzu faizsiz
    'weak', case when not v_paid then null else app.m_zeif_movzular(v_sid, 3, false) end,

    -- --------------------------------------------- kecilen dersler
    --  "Bunu kecdim" - muellimin valideyne dediyi cumle.
    --  131: ferdi plan irelileyisi
    'plan', (select case when count(*) = 0 then null else
               jsonb_build_object('total', count(*), 'done', count(*) filter (where i.done_at is not null)) end
               from public.student_plan_items i
               join public.student_plans p on p.id = i.plan_id
              where p.student_id = v_sid),

    --  133: movzu mesqi
    'practice', (select jsonb_build_object(
                   'mastered', count(*) filter (where p.mastered_at is not null),
                   'active',   count(*) filter (where p.mastered_at is null and p.answered > 0))
                   from public.practice p where p.student_id = v_sid),

    --  177: BU HEFTENIN DERSLERI.  Cedvel qurulmayibsa acar NULL
    --  qayidir - valideyn ekraninda bos «Cədvəl» karti CIXMAMALIDIR
    --  (istifadeci qaydasi: qurulmayan funksiya gorunmur).
    --  PULSUZDUR - abune qapisi yoxdur: «nə baş verir» hissesidir.
    --  Valideyn ekraninda «bu gün» BAKI gunu ile isaretlenir.  Brauzerin
    --  oz tarixi ile hesablansaydi, saat 00:00-04:00 araliginda telefonu
    --  basqa vaxt zonasinda olan valideyn sehv gun gorerdi.
    'today', app.baki_bugun(),
    'week', (select case when count(*) = 0 then null else
               jsonb_agg(jsonb_build_object(
                 'date', w.on_date, 'time', to_char(w.starts_at, 'HH24:MI'),
                 'mins', w.mins, 'hal', w.hal, 'other', w.other)
                 order by w.on_date, w.starts_at) end
               from app.cedvel_araliq(v_st.account_id,
                      (app.baki_bugun() - (extract(isodow from app.baki_bugun())::int - 1))::date,
                      7) w
              where w.class_id = v_st.class_id),

    --  130: davamiyyet ve odenis - bu ay
    'attendance', (
      select jsonb_build_object(
               'month',    to_char(date_trunc('month', now()), 'YYYY-MM-DD'),
               'lessons',  (select count(*) from public.lessons l
                             where l.class_id = v_st.class_id
                               and l.held_on >= date_trunc('month', now())::date
                               and l.held_on <  (date_trunc('month', now()) + interval '1 month')::date),
               'attended', (select count(*) from public.attendance at
                             join public.lessons l on l.id = at.lesson_id
                            where at.student_id = v_sid and at.present
                              and l.held_on >= date_trunc('month', now())::date
                              and l.held_on <  (date_trunc('month', now()) + interval '1 month')::date),
               'paid',     (select p.paid from public.fee_payments p
                             where p.student_id = v_sid
                               and p.month = date_trunc('month', now())::date))),

    'lessons', coalesce((
      select jsonb_agg(x order by x->>'at' desc)
        from (
          select jsonb_build_object(
                   'topic',   t.name,
                   'subject', sub.name,
                   'at',      i.done_at) as x
            from public.class_plan_items i
            join public.class_plans p on p.id = i.plan_id
                                     and p.class_id = v_st.class_id
            join public.topics t     on t.id = i.topic_id
            join public.subjects sub on sub.id = p.subject_id
           where i.done_at is not null
           order by i.done_at desc limit 5
        ) z), '[]'::jsonb));
end $function$;

-- --------------------------------------------------------------------- rpc_student_homework
CREATE OR REPLACE FUNCTION public.rpc_student_homework(p_student_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_class uuid;
begin
  if not app.can_read_student(p_student_id) then
    raise exception 'Bu sagirdin hesabatina giris huququnuz yoxdur.' using errcode = '42501';
  end if;
  select class_id into v_class from public.students where id = p_student_id;
  --  rpc_student_tests / rpc_parent_home-dakı 'homework' ile EYNI suzgec
  return coalesce((
    select jsonb_agg(x order by (x->>'done')::boolean, x->>'due' nulls last, x->>'created_at' desc)
      from (select jsonb_build_object(
                     'id', h.id, 'body', h.body, 'due', h.due,
                     'personal', h.student_id is not null,
                     'created_at', h.created_at,
                     --  942 (B7 qayda 6)
                     'hal', app.tapsiriq_hali(null, app.gun_sonu(h.due), exists (select 1 from public.homework_done hd where hd.homework_id = h.id and hd.student_id = p_student_id)),
                     'done', exists (select 1 from public.homework_done hd
                                      where hd.homework_id = h.id and hd.student_id = p_student_id)) as x
              from public.homework h
             where h.class_id = v_class
               and (h.student_id is null or h.student_id = p_student_id)
               and h.created_at > now() - interval '45 days') z), '[]'::jsonb);
end $function$;

-- --------------------------------------------------------------------- rpc_homework_list
CREATE OR REPLACE FUNCTION public.rpc_homework_list(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
begin
  if not app.homework_class_ok(p_class_id) then
    raise exception 'Bu qrupa baxa bilməzsiniz.' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(x order by x->>'created_at' desc)
      from (select jsonb_build_object(
                     'id', h.id, 'body', h.body, 'due', h.due, 'created_at', h.created_at,
                     'student_id', h.student_id,
                     --  942 (B7 qayda 6): qrup tapsirigi «edilib» - hamisi edende; son tarix kecib,
                     --  eden hamisi deyil - «gecikib» (Siqnallarla eyni)
                     'hal', app.tapsiriq_hali(null, app.gun_sonu(h.due), not exists (
                              select 1 from public.students s
                               where s.class_id = h.class_id and s.is_active
                                 and (h.student_id is null or h.student_id = s.id)
                                 and not exists (select 1 from public.homework_done hd
                                                  where hd.homework_id = h.id and hd.student_id = s.id))),
                     'student', (select s.full_name from public.students s where s.id = h.student_id),
                     --  nece nefer etdi / nece nefere aiddir
                     'done', (select count(*) from public.homework_done hd where hd.homework_id = h.id),
                     'total', case when h.student_id is not null then 1
                              else (select count(*) from public.students s
                                     where s.class_id = h.class_id and s.is_active) end,
                     'done_names', coalesce((select jsonb_agg(s.full_name order by hd.done_at)
                                              from public.homework_done hd
                                              join public.students s on s.id = hd.student_id
                                             where hd.homework_id = h.id), '[]'::jsonb)) as x
              from public.homework h
             where h.class_id = p_class_id
               and h.created_at > now() - interval '90 days'
             limit 60) z), '[]'::jsonb);
end $function$;

-- --------------------------------------------------------------------- rpc_class_assignments
CREATE OR REPLACE FUNCTION public.rpc_class_assignments(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_uid   uuid := auth.uid();
  v_class public.classes%rowtype;
  v_total int;
begin
  select * into v_class from public.classes where id = p_class_id;
  if not found or (v_class.teacher_id <> v_uid
                   and not app.is_account_member(v_class.account_id)) then
    raise exception 'Bu qrupa giris huququnuz yoxdur.' using errcode = '42501';
  end if;

  select count(*) into v_total from public.students
   where class_id = p_class_id and is_active;

  return jsonb_build_object(
    'free_practice', v_class.free_practice,
    'students', v_total,
    'items', coalesce((
      select jsonb_agg(x order by (x->>'open')::boolean desc, x->>'closes_at')
      from (
        select jsonb_build_object(
                 'id',        a.id,
                 'test_id',   t.id,
                 'title',     t.title,
                 'subject',   sub.name,
                 'questions', (select count(*) from public.test_questions tq where tq.test_id = t.id),
                 'closes_at', a.closes_at,
                 'max_attempts', a.max_attempts,
                 'open',      app.assignment_open(a.*),
                 --  942 (B7 qayda 6): planlasdirilib yalniz muellimde gorunur
                 'hal', app.tapsiriq_hali(a.opens_at, a.closes_at, not exists (
                          select 1 from public.students s
                           where s.class_id = p_class_id and s.is_active
                             and (a.student_id is null or s.id = a.student_id)
                             and not exists (select 1 from public.attempts at
                                              where at.test_id = t.id and at.student_id = s.id
                                                and at.status = 'submitted'))),
                 --  kime verilib: bos = butun qrup
                 'student_id',   a.student_id,
                 'student',      st.display_name,
                 --  ferdi teyinatda mexrec 1-dir, qrupda butun sagirdler
                 'targets',   case when a.student_id is null then v_total else 1 end,
                 'done',      (select count(distinct at.student_id)
                                 from public.attempts at
                                 join public.students s on s.id = at.student_id
                                where at.test_id = t.id and s.class_id = p_class_id
                                  and at.status = 'submitted'
                                  and (a.student_id is null
                                       or at.student_id = a.student_id)),
                 --  942 (B7 qayda 2): orta = her sagirdin ILK cehdi (evvel en yaxsi cehd idi);
                 --  en yaxsi netice testin oz sehifesinde qalir
                 'avg',       (select round(avg(first_pct), 0) from (
                                 select distinct on (at.student_id) at.percent first_pct
                                   from public.attempts at
                                   join public.students s on s.id = at.student_id
                                  where at.test_id = t.id and s.class_id = p_class_id
                                    and at.status = 'submitted'
                                    and (a.student_id is null
                                         or at.student_id = a.student_id)
                                  order by at.student_id, at.finished_at, at.id) b)
               ) as x
          from public.assignments a
          join public.tests t on t.id = a.test_id
          join public.subjects sub on sub.id = t.subject_id
          left join public.students st on st.id = a.student_id
         where a.class_id = p_class_id
      ) z), '[]'::jsonb)
  );
end $function$;

-- --------------------------------------------------------------------- rpc_class_report
CREATE OR REPLACE FUNCTION public.rpc_class_report(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_uid   uuid := auth.uid();
  v_class public.classes%rowtype;
  v_paid  boolean;
  v_since timestamptz;
begin
  if v_uid is null then
    raise exception 'Daxil olmamisiniz.' using errcode = '28000';
  end if;

  select * into v_class from public.classes where id = p_class_id;
  if not found then
    raise exception 'Qrup tapilmadi.' using errcode = '22023';
  end if;
  if v_class.teacher_id <> v_uid
     and not app.is_account_member(v_class.account_id)
     and not app.is_admin() then
    raise exception 'Bu qrupun hesabatina giris huququnuz yoxdur.' using errcode = '42501';
  end if;

  v_paid  := app.has_active_subscription(v_class.account_id);
  --  942 (B7 qayda 5): beta dovrunde tarixce kesilmir - bir acar, app.history_since
  v_since := app.history_since(v_paid);

  return jsonb_build_object(
    'paid',  v_paid,
    'since', case when v_since = '-infinity'::timestamptz then null else v_since end,
    'class', jsonb_build_object('id', v_class.id, 'name', v_class.name),

    -- Umumi gostericiler
    'summary', (
      select jsonb_build_object(
               'students',  (select count(*) from public.students s
                              where s.class_id = p_class_id and s.is_active),
               --  942 (B7): ferqli testler ve ilk cehd, diaqnostika yox; yalniz AKTIV sagirdler
               'attempts',  count(*),
               'avg',       round(coalesce(avg(a.percent), 0), 0),
               'active',    count(distinct a.student_id))
        from app.v_test_neticesi a
        join public.students s on s.id = a.student_id
       where s.class_id = p_class_id and s.is_active
         and a.finished_at >= v_since),

    -- Sagird uzre xulase
    'students', coalesce((
      select jsonb_agg(x order by x->>'full_name')
      from (
        select jsonb_build_object(
                 'id',           s.id,
                 'full_name',    s.full_name,
                 'display_name', s.display_name,
                 --  942 (B7): sagird kartı ile EYNI qayda (app.v_test_neticesi)
                 'attempts',     count(a.attempt_id),
                 'avg',          round(coalesce(avg(a.percent), 0), 0),
                 'best',         round(coalesce(max(a.percent), 0), 1),
                 'last_at',      (select max(a2.finished_at) from public.attempts a2
                                   where a2.student_id = s.id and a2.status = 'submitted')
               ) as x
          from public.students s
          left join app.v_test_neticesi a
                 on a.student_id = s.id and a.finished_at >= v_since
         where s.class_id = p_class_id and s.is_active
         group by s.id, s.full_name, s.display_name
      ) z), '[]'::jsonb),

    -- Movzu analizi - YALNIZ odenisli
    'topics', case when not v_paid then null else coalesce((
      select jsonb_agg(y order by (y->>'ratio')::numeric, y->>'name')
      from (
        --  subject_slug ve level "duzelis testi" duymesi ucundur:
        --  generator fenn+sinifi avtomatik doldursun, muellim yalniz
        --  "Testi yig" bassin.
        select jsonb_build_object(
                 'id',      t.id,
                 'name',    t.name,
                 'subject', sub.name,
                 'subject_slug', sub.slug,
                 'level',   lv.code,
                 'total',   count(*),
                 'correct', count(*) filter (where aa.is_correct),
                 'ratio',   round(count(*) filter (where aa.is_correct) * 100.0 / count(*), 1),
                 --  128: "ne edim" setri ucun - bu movzuda zeif sagirdler
                 --  (her biri ucun >= min cavab, < 60%)
                 'weak_students', coalesce((
                    select jsonb_agg(jsonb_build_object('id', w.id, 'name', w.full_name)
                                     order by w.ratio, w.full_name)
                      from (
                        select s2.id, s2.full_name,
                               count(*) filter (where aa2.is_correct) * 100.0 / count(*) ratio
                          from public.attempt_answers aa2
                          join public.attempts a2 on a2.id = aa2.attempt_id and a2.status = 'submitted'
                                                 and a2.finished_at >= v_since
                          join public.students s2 on s2.id = a2.student_id
                                                 and s2.class_id = p_class_id and s2.is_active
                         where aa2.topic_id = t.id
                         group by s2.id, s2.full_name
                        --  931: zeif sagird = Icmal / Siqnallar / #/zm ile EYNI qayda
                        --  (>= alert_weak_min cavab, < alert_weak_pct).  Evvel >= 3 cavab idi:
                        --  «Ne etmeli» «Paralellik - 7 sagird», Icmal «Statistika - 5» deyirdi.
                        having count(*) >= app.alert_weak_min()
                           and count(*) filter (where aa2.is_correct) * 100.0 / count(*) < app.alert_weak_pct()
                      ) w), '[]'::jsonb)
               ) as y
          from public.attempt_answers aa
          join public.attempts a  on a.id = aa.attempt_id and a.status = 'submitted'
                                 and a.finished_at >= v_since
          --  931: yalniz AKTIV sagirdler - #/zm-in qrup faizi ile eyni
          join public.students s  on s.id = a.student_id and s.class_id = p_class_id and s.is_active
          join public.topics   t  on t.id = aa.topic_id
          left join public.levels lv on lv.id = t.level_id
          join public.subjects sub on sub.id = t.subject_id
         group by t.id, t.name, sub.name, sub.slug, lv.code
        having count(*) >= app.min_topic_answers()
      ) z), '[]'::jsonb) end,

    -- Son fealiyyet
    'recent', coalesce((
      select jsonb_agg(r order by r->>'at' desc)
      from (
        select jsonb_build_object(
                 'at',      a.finished_at,
                 'student', s.display_name,
                 'test',    t.title,
                 'percent', round(a.percent, 0)) as r
          from public.attempts a
          join public.students s on s.id = a.student_id and s.class_id = p_class_id
          join public.tests    t on t.id = a.test_id
         where a.status = 'submitted' and a.finished_at >= v_since
         order by a.finished_at desc
         limit 15
      ) z), '[]'::jsonb)
  );
end $function$;

-- --------------------------------------------------------------------- rpc_class_students
CREATE OR REPLACE FUNCTION public.rpc_class_students(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_uid   uuid := auth.uid();
  v_class public.classes%rowtype;
  v_paid  boolean;
  v_since timestamptz;
begin
  if v_uid is null then
    raise exception 'Daxil olmamisiniz.' using errcode = '28000';
  end if;
  select * into v_class from public.classes where id = p_class_id;
  if not found then
    raise exception 'Qrup tapilmadi.' using errcode = '22023';
  end if;
  if v_class.teacher_id <> v_uid
     and not app.is_account_member(v_class.account_id)
     and not app.is_admin() then
    raise exception 'Bu qrupa giris huququnuz yoxdur.' using errcode = '42501';
  end if;
  v_paid  := app.has_active_subscription(v_class.account_id);
  --  942 (B7 qayda 5): beta dovrunde tarixce kesilmir - bir acar, app.history_since
  v_since := app.history_since(v_paid);

  return jsonb_build_object(
    'paid', v_paid,
    'since', case when v_since = '-infinity'::timestamptz then null else v_since end,
    --  qrupa verilmis tapsiriqlar (aciq olanlar): «isleyib N/M»-in M-i
    'assigned', (select count(*) from public.assignments asg
                  where asg.class_id = p_class_id and asg.student_id is null
                    and asg.opens_at <= now()),
    'students', coalesce((
      select jsonb_agg(x order by (x->>'is_active') desc, x->>'full_name')
      from (
        select jsonb_build_object(
                 'id',           s.id,
                 'full_name',    s.full_name,
                 'display_name', s.display_name,
                 'login_code',   s.login_code,
                 'parent_code',  s.parent_code,
                 'is_active',    s.is_active,
                 --  942 (B7): sagird kartı ile EYNI qayda (ferqli test, ilk cehd, diaqnostika yox)
                 'attempts',     (select count(*) from app.v_test_neticesi a
                                   where a.student_id = s.id and a.finished_at >= v_since),
                 'avg',          (select round(avg(a.percent)) from app.v_test_neticesi a
                                   where a.student_id = s.id and a.finished_at >= v_since),
                 'last_pct',     (select a.percent from public.attempts a
                                   where a.student_id = s.id and a.status = 'submitted'
                                     and a.finished_at >= v_since
                                   order by a.finished_at desc limit 1),
                 'last_at',      (select max(a.finished_at) from public.attempts a
                                   where a.student_id = s.id and a.status = 'submitted'),
                 --  tek sagirde verilmis tapsiriqlar da sayilir
                 'assigned_own', (select count(*) from public.assignments asg
                                   where asg.student_id = s.id and asg.opens_at <= now()),
                 'seen_at',      (select max(ss.created_at) from public.student_sessions ss
                                   where ss.student_id = s.id),
                 'parent_seen_at', (select max(ps.created_at) from public.parent_sessions ps
                                     where ps.student_id = s.id)
               ) as x
          from public.students s
         where s.class_id = p_class_id
      ) z), '[]'::jsonb)
  );
end $function$;

-- --------------------------------------------------------------------- rpc_class_alerts
CREATE OR REPLACE FUNCTION public.rpc_class_alerts(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_uid   uuid := auth.uid();
  v_class public.classes%rowtype;
begin
  if v_uid is null then
    raise exception 'Daxil olmamisiniz.' using errcode = '28000';
  end if;
  select * into v_class from public.classes where id = p_class_id;
  if not found then
    raise exception 'Qrup tapilmadi.' using errcode = '22023';
  end if;
  if v_class.teacher_id <> v_uid
     and not app.is_account_member(v_class.account_id)
     and not app.is_admin() then
    raise exception 'Bu qrupun hesabatina giris huququnuz yoxdur.' using errcode = '42501';
  end if;

  if not app.has_active_subscription(v_class.account_id) then
    return jsonb_build_object('paid', false, 'alerts', null);
  end if;

  return jsonb_build_object('paid', true, 'alerts', coalesce((
    with att as (
      --  942 (B7): gedisat app.student_trend ile EYNI cokluqdan - her testin ilk cehdi, diaqnostika yox
      select a.student_id, a.percent,
             row_number() over (partition by a.student_id
                                order by a.finished_at desc) rn
        from app.v_test_neticesi a
        join public.students s on s.id = a.student_id
       where s.class_id = p_class_id and s.is_active
    ),
    st as (
      select student_id,
             count(*)                                              n,
             round(avg(percent) filter (where rn <= 3), 1)         last3,
             min(percent)       filter (where rn <= 3)             last3min,
             round(avg(percent) filter (where rn between 4 and 6), 1) prev3,
             count(*)           filter (where rn between 4 and 6)  prevn
        from att group by student_id
    ),
    --  Her sagirdin EN ZEIF movzusu (sagird uzre bir setir)
    wt as (
      select distinct on (x.student_id) x.*
        from (
          select a.student_id, t.id topic_id, t.name topic,
                 round(count(*) filter (where aa.is_correct) * 100.0
                       / count(*), 0) ratio
            from public.attempt_answers aa
            join public.attempts a  on a.id = aa.attempt_id
                                   and a.status = 'submitted'
            join public.students s2 on s2.id = a.student_id
                                   and s2.class_id = p_class_id and s2.is_active
            join public.topics t    on t.id = aa.topic_id
           group by a.student_id, t.id, t.name
          having count(*) >= app.alert_weak_min()
             and count(*) filter (where aa.is_correct) * 100.0
                 / count(*) < app.alert_weak_pct()
        ) x
       order by x.student_id, x.ratio
    ),
    j as (
      select s.id, s.full_name,
             case
               when st.n >= app.alert_min_n() and st.prevn >= 2
                    and st.prev3 - st.last3 >= app.alert_drop() then 'risk'
               when wt.topic_id is not null                     then 'weak'
               when st.n >= 3 and st.last3min >= app.alert_star() then 'star'
             end kind,
             st.last3, st.prev3, wt.topic_id, wt.topic, wt.ratio
        from public.students s
        join st on st.student_id = s.id
        left join wt on wt.student_id = s.id
       where s.class_id = p_class_id and s.is_active
    )
    select jsonb_agg(jsonb_build_object(
             'kind', kind, 'student_id', id, 'name', full_name,
             'last3', last3, 'prev3', prev3,
             'topic_id', topic_id, 'topic', topic, 'topic_ratio', ratio)
           order by case kind when 'risk' then 1 when 'weak' then 2 else 3 end,
                    --  933: novun icinde EN AGIR birinci: en boyuk dusus, en asagi movzu faizi,
                    --  «əla gedir»de en yuksek netice.  Evvel ad ile idi - 25%-li sagird sonda qalirdi.
                    case when kind = 'risk' then prev3 - last3 end desc nulls last,
                    case when kind = 'weak' then ratio end asc nulls last,
                    case when kind = 'star' then last3 end desc nulls last,
                    full_name)
      from j where kind is not null), '[]'::jsonb));
end $function$;

-- --------------------------------------------------------------------- rpc_home
CREATE OR REPLACE FUNCTION public.rpc_home(p_account uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_acc  uuid := app.pick_account(p_account);
  v_paid boolean := app.has_active_subscription(v_acc);
begin
  return jsonb_build_object(
    --  194: ev tapsirigi siqnallari - son tarixi bu gun ve ya kecmis, hele
    --  etmeyen var.  Abuneden asili DEYIL (ev tapsirigi pulsuzdur).
    'hw_alerts', coalesce((
      select jsonb_agg(x order by x->>'due', x->>'class')
        from (select jsonb_build_object(
                       'id', h.id, 'body', h.body, 'due', h.due,
                       'class_id', h.class_id, 'class', c.name,
                       'personal', h.student_id is not null,
                       'undone', (select count(*) from public.students s
                                   where s.class_id = h.class_id and s.is_active
                                     and (h.student_id is null or h.student_id = s.id)
                                     and not exists (select 1 from public.homework_done hd
                                                      where hd.homework_id = h.id and hd.student_id = s.id)),
                       'total', case when h.student_id is not null then 1
                                else (select count(*) from public.students s where s.class_id = h.class_id and s.is_active) end) as x
                from public.homework h
                join public.classes c on c.id = h.class_id
               where c.account_id = v_acc
                 and h.due is not null
                 --  942 (B7 qayda 6): «vaxtı çatmış» = «gecikib» (son tarix kecib) - tapsiriq
                 --  siyahilari ile EYNI funksiya.  Evvel son tarix BU GUN olan da dusurdu.
                 and app.tapsiriq_hali(null, app.gun_sonu(h.due), false) = 'gecikib'
                 and h.due >= (now() at time zone 'Asia/Baku')::date - 14
                 and exists (select 1 from public.students s
                              where s.class_id = h.class_id and s.is_active
                                and (h.student_id is null or h.student_id = s.id)
                                and not exists (select 1 from public.homework_done hd
                                                 where hd.homework_id = h.id and hd.student_id = s.id))
               limit 8) z), '[]'::jsonb),
    'paid', v_paid,
    'tekrar_plansiz', (
      --  213: plani olan, amma hec bir dersi «kecildi» isarelenmeyen
      --  qruplardaki aktiv sagird sayi - onlara gundelik tekrar
      --  hazirlana bilmir.
      select count(*) from public.students st
        join public.classes c on c.id = st.class_id and c.account_id = v_acc
       where st.is_active
         and exists (select 1 from public.class_plans cp where cp.class_id = c.id)
         and not exists (select 1 from public.class_plan_items i
                          join public.class_plans cp2 on cp2.id = i.plan_id
                         where cp2.class_id = c.id and i.done_at is not null)),
    'tekrar_qrup', (
      --  hansi qrup - kart birbasa ders plani sekmesine aparir
      select jsonb_build_object('id', c.id, 'name', c.name)
        from public.classes c
       where c.account_id = v_acc
         and exists (select 1 from public.students st
                      where st.class_id = c.id and st.is_active)
         and exists (select 1 from public.class_plans cp where cp.class_id = c.id)
         and not exists (select 1 from public.class_plan_items i
                          join public.class_plans cp2 on cp2.id = i.plan_id
                         where cp2.class_id = c.id and i.done_at is not null)
       order by c.created_at limit 1),
    'tekrar_hazir', (
      --  paketi qurula bilen sagird sayi (en azi bir «kecildi» ders)
      select count(*) from public.students st
        join public.classes c on c.id = st.class_id and c.account_id = v_acc
       where st.is_active
         and exists (select 1 from public.class_plan_items i
                       join public.class_plans cp on cp.id = i.plan_id
                      where cp.class_id = c.id and i.done_at is not null)),
    'bugun', (
      with gun as (
        select (now() at time zone 'Asia/Baku')::date d
      ),
      cehd as (
        select a.student_id,
               (a.finished_at at time zone 'Asia/Baku')::date d
          from public.attempts a
          join public.students s on s.id = a.student_id
         where s.account_id = v_acc and s.is_active and a.status = 'submitted'
           and a.finished_at >= now() - interval '30 days'
      )
      select jsonb_build_object(
        --  dunen / bu gun nece SAGIRD isledi (cehd sayi yox - adam sayi)
        'dunen',  (select count(distinct student_id) from cehd, gun where cehd.d = gun.d - 1),
        'bu_gun', (select count(distinct student_id) from cehd, gun where cehd.d = gun.d),
        --  7 gundur hec ne etmeyen aktiv sagird
        'susan', (select count(*) from public.students s
                     where s.account_id = v_acc and s.is_active
                       --  216: DUNEN elave olunan sagird «bir heftedir
                       --  susur» sayila bilmez - hele bir hefte olmayib
                       and s.created_at < now() - interval '7 days'
                       and not exists (select 1 from public.attempts a
                                        where a.student_id = s.id and a.status = 'submitted'
                                          and a.finished_at >= now() - interval '7 days')),
        'aktiv', (select count(*) from public.students s
                     where s.account_id = v_acc and s.is_active),
        --  bu gun tapsiriq verilibmi (kart «gonderdiniz» desin)
        'verdim', (select count(*) from public.assignments asg
                      join public.classes c on c.id = asg.class_id
                     where c.account_id = v_acc
                       and (asg.created_at at time zone 'Asia/Baku')::date
                           = (select d from gun)))
    ),
    'topics', case when not v_paid then null else coalesce((
      with per as (
        select a.student_id, s.class_id, s.full_name, t.id topic_id, t.name topic,
               t.subject_id, t.level_id,
               count(*) n, count(*) filter (where aa.is_correct) ok
          from public.attempt_answers aa
          join public.attempts a  on a.id = aa.attempt_id and a.status = 'submitted'
          join public.students s  on s.id = a.student_id
                                 and s.account_id = v_acc and s.is_active
          join public.topics t    on t.id = aa.topic_id
         group by a.student_id, s.class_id, s.full_name, t.id, t.name, t.subject_id, t.level_id
        having count(*) >= app.alert_weak_min()
      ),
      agg as (
        select class_id, topic_id, topic, subject_id, level_id,
               count(*) n_st,
               count(*) filter (where ok * 100.0 / n < app.alert_weak_pct()) n_weak,
               round(avg(ok * 100.0 / n), 0) avg_ratio,
               (select jsonb_agg(jsonb_build_object('id', p2.student_id, 'name', p2.full_name)
                                 order by p2.ok * 100.0 / p2.n)
                  from per p2
                 where p2.class_id = per.class_id and p2.topic_id = per.topic_id
                   and p2.ok * 100.0 / p2.n < app.alert_weak_pct()) weak
          from per
         group by class_id, topic_id, topic, subject_id, level_id
        having count(*) filter (where ok * 100.0 / n < app.alert_weak_pct()) >= 2
            or count(*) filter (where ok * 100.0 / n < app.alert_weak_pct()) * 2 >= count(*)
      )
      select jsonb_agg(jsonb_build_object(
               'class_id', c.id, 'class', c.name,
               'id', g.topic_id, 'name', g.topic,
               'subject_slug', sub.slug, 'level', lv.code,
               'n', g.n_st, 'weak_n', g.n_weak,
               --  931: «avg» = movzunun QRUP faizi, #/zm (rpc_topic_weak.ratio) ile EYNI dusturla:
               --  aktiv sagirdlerin butun cavablari.  Evvel sagird faizlerinin ortasi idi -
               --  Icmal 65%, acilan #/zm 66% yazirdi.
               'avg', (select round(count(*) filter (where aa9.is_correct) * 100.0 / nullif(count(*), 0), 0)
                         from public.attempt_answers aa9
                         join public.attempts a9 on a9.id = aa9.attempt_id and a9.status = 'submitted'
                         join public.students s9 on s9.id = a9.student_id
                                                and s9.class_id = g.class_id and s9.is_active
                        where aa9.topic_id = g.topic_id),
               'weak', g.weak)
             order by g.n_weak desc, g.avg_ratio, c.name, g.topic)
        from (select * from agg order by n_weak desc, avg_ratio limit 6) g
        join public.classes c on c.id = g.class_id
        left join public.subjects sub on sub.id = g.subject_id
        left join public.levels lv on lv.id = g.level_id
    ), '[]'::jsonb) end,

    'stats', jsonb_build_object(
      'tests_w',    (select count(*) from public.tests t
                        where t.owner_type = 'educator'
                          and not t.is_diagnostic
                          and t.created_at >= now() - interval '7 days'
                          and t.owner_id in (select user_id from public.account_members
                                              where account_id = v_acc)),
      'students_w', (select count(*) from public.students s
                        where s.account_id = v_acc and s.is_active
                          and s.created_at >= now() - interval '7 days'),
      --  942 (B7): butun «test / orta» reqemleri app.v_test_neticesi-den (ferqli test, ilk cehd,
      --  diaqnostika yox) - sagird kartı, qrup ve valideyn ile eyni
      'attempts_w', (select count(*) from app.v_test_neticesi a
                        join public.students s on s.id = a.student_id
                       where s.account_id = v_acc
                         and a.finished_at >= now() - interval '7 days'),
      'avg_w',      (select round(avg(a.percent), 0)
                         from app.v_test_neticesi a
                         join public.students s on s.id = a.student_id
                        where s.account_id = v_acc
                          and a.finished_at >= now() - interval '7 days'),
      'avg_pw',     (select round(avg(a.percent), 0)
                         from app.v_test_neticesi a
                         join public.students s on s.id = a.student_id
                        where s.account_id = v_acc
                          and a.finished_at >= now() - interval '14 days'
                          and a.finished_at <  now() - interval '7 days'),
      'groups',   (select count(*) from public.classes c
                    where c.account_id = v_acc),
      --  diaqnostik testler (118) sayilmir: onlari sistem yigir,
      --  "oz testiniz" kartinda muellimi casdirirdi
      'tests',    (select count(*) from public.tests t
                    where t.owner_type = 'educator'
                      and not t.is_diagnostic
                      and t.owner_id in (select user_id from public.account_members
                                          where account_id = v_acc)),
      'students', (select count(*) from public.students s
                    where s.account_id = v_acc and s.is_active),
      'attempts', (select count(*) from app.v_test_neticesi a
                    join public.students s on s.id = a.student_id
                   where s.account_id = v_acc),
      'avg',      (select round(coalesce(avg(a.percent), 0), 0)
                     from app.v_test_neticesi a
                     join public.students s on s.id = a.student_id
                    where s.account_id = v_acc)),

    --  Tehluke zonasi - hesabin BUTUN qruplari uzre, risk birinci.
    --  Qaydalar 18_siqnal.sql-dekiler ile eynidir.
    'alerts', case when not v_paid then null else coalesce((
      with att as (
        --  942 (B7): gedisat app.student_trend ile EYNI cokluqdan
        select a.student_id, a.percent,
               row_number() over (partition by a.student_id
                                  order by a.finished_at desc) rn
          from app.v_test_neticesi a
          join public.students s on s.id = a.student_id
         where s.account_id = v_acc and s.is_active
      ),
      st as (
        select student_id, count(*) n,
               round(avg(percent) filter (where rn <= 3), 1)          last3,
               min(percent)       filter (where rn <= 3)              last3min,
               round(avg(percent) filter (where rn between 4 and 6), 1) prev3,
               count(*)           filter (where rn between 4 and 6)   prevn
          from att group by student_id
      ),
      wt as (
        select distinct on (x.student_id) x.*
          from (
            select a.student_id, t.id topic_id, t.name topic,
                   round(count(*) filter (where aa.is_correct) * 100.0
                         / count(*), 0) ratio
              from public.attempt_answers aa
              join public.attempts a  on a.id = aa.attempt_id
                                     and a.status = 'submitted'
              join public.students s2 on s2.id = a.student_id
                                     and s2.account_id = v_acc and s2.is_active
              join public.topics t    on t.id = aa.topic_id
             group by a.student_id, t.id, t.name
            having count(*) >= app.alert_weak_min()
               and count(*) filter (where aa.is_correct) * 100.0
                   / count(*) < app.alert_weak_pct()
          ) x
         order by x.student_id, x.ratio
      ),
      j as (
        select s.id, s.full_name, s.class_id, c.name class_name,
               case
                 when st.n >= app.alert_min_n() and st.prevn >= 2
                      and st.prev3 - st.last3 >= app.alert_drop() then 'risk'
                 when wt.topic_id is not null                     then 'weak'
                 when st.n >= 3 and st.last3min >= app.alert_star() then 'star'
               end kind,
               st.last3, st.prev3, wt.topic_id, wt.topic, wt.ratio
          from public.students s
          join public.classes c on c.id = s.class_id
          join st on st.student_id = s.id
          left join wt on wt.student_id = s.id
         where s.account_id = v_acc and s.is_active
      )
      select jsonb_agg(jsonb_build_object(
               'kind', kind, 'student_id', id, 'name', full_name,
               'class_id', class_id, 'class', class_name,
               'last3', last3, 'prev3', prev3,
               'topic_id', topic_id, 'topic', topic, 'topic_ratio', ratio)
             order by case kind when 'risk' then 1 when 'weak' then 2 else 3 end,
                      --  933: novun icinde EN AGIR birinci: en boyuk dusus, en asagi movzu faizi,
                      --  «əla gedir»de en yuksek netice.  Evvel ad ile idi - 25%-li sagird sonda qalirdi.
                      case when kind = 'risk' then prev3 - last3 end desc nulls last,
                      case when kind = 'weak' then ratio end asc nulls last,
                      case when kind = 'star' then last3 end desc nulls last,
                      full_name)
        --  933: «ilk 8» de EYNI sira ile secilir (evvel sirasiz limit idi - en vacib siqnal
        --  siyahiya dusmeye bilerdi)
        from (select * from j where kind is not null
               order by case kind when 'risk' then 1 when 'weak' then 2 else 3 end,
                        --  933: novun icinde EN AGIR birinci: en boyuk dusus, en asagi movzu faizi,
                        --  «əla gedir»de en yuksek netice.  Evvel ad ile idi - 25%-li sagird sonda qalirdi.
                        case when kind = 'risk' then prev3 - last3 end desc nulls last,
                        case when kind = 'weak' then ratio end asc nulls last,
                        case when kind = 'star' then last3 end desc nulls last,
                        full_name
               limit 8) z), '[]'::jsonb) end,

    --  En yaxsi sagirdler (163): orta bala gore ilk 5.
    --  EN AZI 3 test sertdir - bir defe 100% yazan sagird siyahini
    --  basina kecib yalan siralama vermesin.  Dayandirilmis sagird
    --  sayilmir.  Abunesiz hesabda da gorunur (siqnallardan ferqli):
    --  burada gizli analiz yoxdur, sadece oz sagirdlerinin balidir.
    --  167: siralama HER QRUPUN ICINDE.  Evvel butun hesab uzre tek
    --  siyahi idi - 3-cu sinif qrupu ile 11-ci sinif DIM qrupu yan-yana
    --  dusurdu.  Onlar ferqli test yazir, ona gore "89% vs 77%"
    --  riyazi duzgun, MENACA bos idi (istifadeci).  Indi her qrupun
    --  oz ilk 5-i qaytarilir, panel cip ile birini gosterir.
    --  Qrupsuz sagird siyahida yoxdur - muqayise uchun konteksti yoxdur.
    'top', coalesce((
      select jsonb_agg(jsonb_build_object(
               'student_id', id, 'name', full_name,
               'class_id', class_id, 'class', class_name,
               'attempts', n, 'avg', avg_pct)
             order by class_name, avg_pct desc, n desc, full_name)
        from (
          select s.id, s.full_name, s.class_id, c.name class_name,
                 count(*) n, round(avg(a.percent), 0) avg_pct,
                 row_number() over (
                   partition by s.class_id
                   order by round(avg(a.percent), 0) desc,
                            count(*) desc, s.full_name) rn
            --  942 (B7): ferqli test, ilk cehd, diaqnostika yox
            from app.v_test_neticesi a
            join public.students s on s.id = a.student_id
            join public.classes c on c.id = s.class_id
           where s.account_id = v_acc and s.is_active
           group by s.id, s.full_name, s.class_id, c.name
          having count(*) >= 3
        ) z
       where rn <= 5), '[]'::jsonb),

    --  Son neticeler lenti
    'recent', coalesce((
      select jsonb_agg(r order by r->>'at' desc)
      from (
        select jsonb_build_object(
                 'at',      a.finished_at,
                 --  219: setir sagirdin ADINI yazir - basilanda da SAGIRDIN
                 --  hesabati acilmalidir.  Evvel yalniz qrupa aparirdi.
                 'student_id', s.id,
                 'student', s.display_name,
                 'test',    t.title,
                 'class',   c.name,
                 'class_id', c.id,
                 'percent', round(a.percent, 0)) as r
          from public.attempts a
          join public.students s on s.id = a.student_id
                                and s.account_id = v_acc
          left join public.classes c on c.id = s.class_id
          join public.tests t on t.id = a.test_id
         where a.status = 'submitted'
         order by a.finished_at desc
         --  qrup cipleri ile suzulur - suzgecden sonra da dolu qalsin
         limit 20
      ) z), '[]'::jsonb));
end $function$;

-- --------------------------------------------------------------------- rpc_groups_summary
CREATE OR REPLACE FUNCTION public.rpc_groups_summary(p_account uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_acc uuid := app.pick_account(p_account);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id',       c.id,
             'name',     c.name,
             'level',    lv.code,
             'students', (select count(*) from public.students s
                           where s.class_id = c.id and s.is_active),
             'attempts', coalesce(z.n, 0),
             'avg',      z.avg,
             'avg_w',    z.avg_w,
             'active',   coalesce(z.active, 0),
             'last_at',  z.last_at)
           order by c.name)
      from public.classes c
      left join public.levels lv on lv.id = c.level_id
      left join lateral (
        select count(*) n,
               round(avg(a.percent), 0) avg,
               round(avg(a.percent) filter (
                 where a.finished_at >= now() - interval '7 days'), 0) avg_w,
               count(distinct a.student_id) active,
               max(a.finished_at) last_at
          --  942 (B7): ferqli test, ilk cehd, diaqnostika yox - qrup hesabati ile eyni
          from app.v_test_neticesi a
          join public.students s on s.id = a.student_id
         where s.class_id = c.id and s.is_active
      ) z on true
     where c.account_id = v_acc), '[]'::jsonb);
end $function$;

-- --------------------------------------------------------------------- app_diag_topics
CREATE OR REPLACE FUNCTION app.diag_topics(p_subject uuid, p_level uuid)
 RETURNS TABLE(topic_id uuid, name text, sort integer, n integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
  select t.id, t.name, t.sort::int, count(q.id)::int
    from public.topics t
    join public.questions q
      on q.topic_id = t.id and q.status = 'published' and q.owner_type = 'platform'
     and exists (select 1 from public.question_options o
                  where o.question_id = q.id and o.is_correct)
   where t.subject_id = p_subject and t.level_id = p_level and t.parent_id is null
   group by t.id, t.name, t.sort
  having count(q.id) >= app.diag_per_topic()   --  942: zeif movzu heddinden AYRI (6 deyil, 3)
   order by t.sort, t.name
$function$;

-- --------------------------------------------------------------------- rpc_diagnostic_options
CREATE OR REPLACE FUNCTION public.rpc_diagnostic_options(p_student_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_st    public.students%rowtype;
  v_class public.classes%rowtype;
  v_lev   public.levels%rowtype;
  v_paid  boolean;
begin
  if not app.can_read_student(p_student_id) then
    raise exception 'Bu sagirde giris huququnuz yoxdur.' using errcode = '42501';
  end if;
  select * into v_st from public.students where id = p_student_id;
  v_paid := app.has_active_subscription(v_st.account_id);
  if v_st.class_id is null then
    return jsonb_build_object('paid', v_paid, 'level', null, 'subjects', '[]'::jsonb,
                              'reason', 'Şagird heç bir qrupda deyil.');
  end if;
  select * into v_class from public.classes where id = v_st.class_id;
  if v_class.level_id is null then
    return jsonb_build_object('paid', v_paid, 'level', null, 'subjects', '[]'::jsonb,
                              'reason', 'Sinif seçilməyib — diaqnostika və şagirdin sərbəst məşqi bağlıdır.');
  end if;
  select * into v_lev from public.levels where id = v_class.level_id;

  return jsonb_build_object(
    'paid',  v_paid,
    'level', jsonb_build_object('code', v_lev.code, 'name', v_lev.name),
    'subjects', coalesce((
      select jsonb_agg(x order by (x->>'sort')::int, x->>'name')
        from (
          select jsonb_build_object(
                   'slug', s.slug, 'name', s.name, 'sort', s.sort,
                   'topics', (select count(*) from app.diag_topics(s.id, v_lev.id)),
                   'questions', (select count(*) from app.diag_topics(s.id, v_lev.id)) * app.diag_per_topic(),
                   --  bu fennde son diaqnostika (varsa)
                   'last', (
                     select jsonb_build_object(
                              'test_id',   t.id,
                              'assigned_at', a.created_at,
                              'closes_at', a.closes_at,
                              'open',      app.assignment_open(a.*),
                              'taken',     exists (select 1 from public.attempts at
                                                    where at.test_id = t.id and at.student_id = v_st.id
                                                      and at.status = 'submitted'),
                              'percent',   (select round(max(at.percent), 0) from public.attempts at
                                             where at.test_id = t.id and at.student_id = v_st.id
                                               and at.status = 'submitted'))
                       from public.assignments a
                       join public.tests t on t.id = a.test_id and t.is_diagnostic
                      where a.student_id = v_st.id and t.subject_id = s.id
                      order by a.created_at desc limit 1)) as x
            from public.subjects s
           where exists (select 1 from app.diag_topics(s.id, v_lev.id))
        ) z), '[]'::jsonb));
end $function$;

--  ---------------------------------------------------------------- yoxlama
do $$
declare v text;
begin
  if app.weak_min_answers() <> 6 or app.alert_weak_min() <> 6 or app.min_topic_answers() <> 6
     or app.diag_per_topic() <> 3 then
    raise exception '942: sabitler sehvdir';
  end if;
  foreach v in array array['rpc_student_report','rpc_student_tests','rpc_parent_home','rpc_class_report',
                           'rpc_class_students','rpc_class_alerts','rpc_home','rpc_groups_summary',
                           'rpc_class_assignments','rpc_homework_list','rpc_student_homework'] loop
    if not exists (select 1 from pg_proc where proname = v and pg_get_functiondef(oid) like '%942%') then
      raise exception '942: % yenilenmedi', v;
    end if;
  end loop;
  raise notice '942 OK - gostericiler bir qaydada (test sayi, orta, zeif movzu, veziyyet, tarixce)';
end $$;
