-- =====================================================================
--  941_reyler_sayqaclar.sql — 30.11 reylerinden (GPT, Claude) tesdiqlenen sayqac xetalari
--
--  1. Sagirdin ana ekrani «1 işlənmiş test · 70%» yazirdi, tarixcede 14 netice var idi:
--     reqem CARI tapsiriq siyahisindan sayilirdi.  rpc_student_tests indi 'stats'
--     qaytarir - butun tehvil verilmis cehdler (muellim kartindaki «Bütün dövr» kimi).
--  2. Muellimin sagird kartinda «Gözləyən tapşırıq yoxdur», sagirdde ise yazili tapsiriq
--     gozleyirdi: kart qrupun YALNIZ EN SON yazili tapsirigina baxirdi (rpc_lesson_prep,
--     limit 1).  rpc_student_homework - sagirdin ozu ve valideyni ile EYNI suzgec
--     (qrupun umumi + ona ferdi, son 45 gun).
--  3. Valideyn zeif movzulari: 3 cavabliq «0%» esasli neticeni sixisdirirdi ve «ilkin»
--     isaresi yox idi.  'firm' (>= app.alert_weak_min) ve 'last_at' elave olundu, esasli
--     olanlar evvel secilir.
--  Govdeler bazadan TAM goturulub.  CANLIDA: bu fayl, sonra 05_grants.sql.
-- =====================================================================

--  ---- rpc_student_tests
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
    'stats', (select jsonb_build_object('n', count(*), 'avg', round(coalesce(avg(at.percent), 0), 0))
                from public.attempts at where at.student_id = v_student and at.status = 'submitted'),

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
    'weak', coalesce((
      select jsonb_agg(y order by (y->>'percent')::numeric)
        from (
          select jsonb_build_object(
                   'topic',   t.name,
                   'subject', sub.name,
                   'percent', round(count(*) filter (where aa.is_correct)
                                    * 100.0 / count(*), 0)) as y
            from public.attempt_answers aa
            join public.attempts a on a.id = aa.attempt_id
                                  and a.student_id = v_student
                                  and a.status = 'submitted'
            join public.topics t     on t.id = aa.topic_id
            join public.subjects sub on sub.id = t.subject_id
           group by t.id, t.name, sub.name
          having count(*) >= v_min
             and count(*) filter (where aa.is_correct) * 100.0 / count(*) < 60
           order by count(*) filter (where aa.is_correct) * 100.0 / count(*)
           limit 3
        ) z), '[]'::jsonb),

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

--  ---- rpc_parent_home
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
  select round(avg(a.percent), 0) into v_now from public.attempts a
   where a.student_id = v_sid and a.status = 'submitted'
     and a.finished_at >= now() - interval '30 days';
  select round(avg(a.percent), 0) into v_prev from public.attempts a
   where a.student_id = v_sid and a.status = 'submitted'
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
    'summary', jsonb_build_object(
      --  932: gedisat - muellimin sagird kartindaki ve Siqnallardaki ile EYNI funksiya
      --  (son 3 test / evvelki 3 test).  «delta» (son 30 gun / evvelki 30 gun) qalir -
      --  kohne tetbiq versiyasi onu oxuyur.
      'trend', case when v_paid then app.student_trend(v_sid) end,
      'attempts30', (select count(*) from public.attempts a
                      where a.student_id = v_sid and a.status = 'submitted'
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
    'weak', case when not v_paid then null else coalesce((
      --  941: az cavabli (ilkin) movzu esasli olanlarin ARXASINDA; son yoxlama tarixi
      select jsonb_agg(y order by (y->>'firm')::boolean desc, (y->>'percent')::numeric)
        from (
          select jsonb_build_object(
                   'topic',   t.name,
                   'subject', sub.name,
                   'answers', count(*),
                   'firm',    count(*) >= app.alert_weak_min(),
                   'last_at', max(a.finished_at),
                   'percent', round(count(*) filter (where aa.is_correct)
                                    * 100.0 / count(*), 0)) as y
            from public.attempt_answers aa
            join public.attempts a on a.id = aa.attempt_id
                                  and a.student_id = v_sid
                                  and a.status = 'submitted'
            join public.topics t     on t.id = aa.topic_id
            join public.subjects sub on sub.id = t.subject_id
           group by t.id, t.name, sub.name
          having count(*) >= v_min
             and count(*) filter (where aa.is_correct) * 100.0 / count(*) < 60
           order by count(*) >= app.alert_weak_min() desc,
                    count(*) filter (where aa.is_correct) * 100.0 / count(*)
           limit 3
        ) z), '[]'::jsonb) end,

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

--  ---- rpc_student_homework (muellim): sagirdin yazili tapsiriqlari
create or replace function public.rpc_student_homework(p_student_id uuid)
returns jsonb language plpgsql stable security definer
set search_path = public, extensions, pg_temp as $$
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
                     'done', exists (select 1 from public.homework_done hd
                                      where hd.homework_id = h.id and hd.student_id = p_student_id)) as x
              from public.homework h
             where h.class_id = v_class
               and (h.student_id is null or h.student_id = p_student_id)
               and h.created_at > now() - interval '45 days') z), '[]'::jsonb);
end $$;
revoke all on function public.rpc_student_homework(uuid) from public, anon;
grant execute on function public.rpc_student_homework(uuid) to authenticated;

do $$
begin
  if not exists (select 1 from pg_proc where proname = 'rpc_student_tests' and pg_get_functiondef(oid) like '%941:%')
     or not exists (select 1 from pg_proc where proname = 'rpc_parent_home' and pg_get_functiondef(oid) like '%941:%') then
    raise exception '941: funksiyalar yenilenmedi';
  end if;
  raise notice '941 OK - stats, rpc_student_homework, valideyn zeif movzu (firm, last_at)';
end $$;
