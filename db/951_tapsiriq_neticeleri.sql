-- =====================================================================
--  951 : TAPSIRIQ NETICELERI - BIR YERDEN  (2026-12-08, GPT canli UI yoxlamasi 1-ci bend)
--
--  PROBLEM: qrupun «Tapşırıqlar» sehifesinde tamamlayan sayi ve orta faiz
--  gorunur, testin adina basanda ise test vereqi acilir - kim ne aldi, kim
--  islemedi, hec yerde bir cedvelde yoxdur.  Muellim her sagirdin profilini
--  ayrica acirdi.
--
--  rpc_assignment_results(p_ids uuid[]) - bir tapsiriq (ve ya hedefli
--  tapsiriqda eyni testin bir neçe ferdi setri) ucun ALICILAR cedveli:
--    * alici: setirlerden biri butun qrupdursa - qrupun aktiv sagirdleri;
--      yoxsa yalniz ferdi setirlerin sagirdleri (butun qrup qatilmir);
--      + testi bitirib sonradan deaktiv edilen sagird (qrup tapsirigi) -
--      «bitirib» sayi siyahidaki «N/M bitirib» ile EYNI qalsin
--      (rpc_class_assignments 'done' ile eyni sert);
--    * netice ILK cehddir (942, B7 qayda 2: orta da ilk cehddir) - cehd
--      sayi ve en yaxsi faiz ayrica verilir, hansi cehdin gosterildiyi aydin;
--    * islemeyen sagirde faiz YAZILMIR (null) - 0% deyil;
--    * hal: bitirib / davam edir / baslamayib / vaxti kecib.
--  Huquq: rpc_class_assignments ile eyni (qrupun muellimi ve ya hesab uzvu).
--  Butun id-ler eyni qrupa ve eyni teste aid olmalidir.
--
--  + rpc_available_tests: verilmis test secimde qalir (3-cu bend) - asagida.
--
--  + rpc_lesson_prep: gozleyen testler ad / son tarix / tapsiriq id-si ile (UX-07) - asagida.
--
--  ON SERT: 942 (rpc_class_assignments, tapsiriq_hali), 934 (hedefli tapsiriq), 112 (rpc_available_tests), 194 (rpc_lesson_prep).
-- =====================================================================

create or replace function public.rpc_assignment_results(p_ids uuid[])
returns jsonb
language plpgsql stable security definer
set search_path = public, extensions, pg_temp as $$
declare
  v_uid    uuid := auth.uid();
  v_class  public.classes%rowtype;
  v_test   uuid;
  v_group  boolean;
  v_open   boolean;
  v_closes timestamptz;
  v_n      int;
  v_cnt    int;
  v_tcnt   int;
begin
  if v_uid is null then
    raise exception 'Daxil olmamisiniz.' using errcode = '28000';
  end if;
  if p_ids is null or cardinality(p_ids) = 0 then
    raise exception 'Tapsiriq secilmeyib.' using errcode = '22023';
  end if;
  select count(*), count(distinct a.class_id), count(distinct a.test_id)
    into v_n, v_cnt, v_tcnt
    from public.assignments a where a.id = any(p_ids);
  if v_n <> (select count(distinct x) from unnest(p_ids) x) or v_cnt <> 1 or v_tcnt <> 1 then
    raise exception 'Tapsiriq tapilmadi.' using errcode = '22023';
  end if;

  select c.* into v_class from public.classes c
   where c.id = (select a.class_id from public.assignments a where a.id = p_ids[1]);
  if v_class.teacher_id <> v_uid and not app.is_account_member(v_class.account_id) then
    raise exception 'Bu qrupa giris huququnuz yoxdur.' using errcode = '42501';
  end if;

  select a.test_id, bool_or(a.student_id is null), bool_or(app.assignment_open(a.*)), max(a.closes_at)
    into v_test, v_group, v_open, v_closes
    from public.assignments a where a.id = any(p_ids)
   group by a.test_id;
  v_n := (select count(*) from public.test_questions tq where tq.test_id = v_test);

  return (
    with alici as (
      select s.id, s.full_name, s.is_active
        from public.students s
       where s.class_id = v_class.id
         and (case when v_group
                   then s.is_active
                        or exists (select 1 from public.attempts at
                                    where at.test_id = v_test and at.student_id = s.id
                                      and at.status = 'submitted')
                   else s.id in (select a.student_id from public.assignments a where a.id = any(p_ids)) end)
    ),
    cehd as (
      select al.id,
             (select at.id from public.attempts at
               where at.test_id = v_test and at.student_id = al.id and at.status = 'submitted'
               order by at.finished_at, at.id limit 1)                                   as ilk,
             (select count(*) from public.attempts at
               where at.test_id = v_test and at.student_id = al.id and at.status = 'submitted') as say,
             (select round(max(at.percent), 0) from public.attempts at
               where at.test_id = v_test and at.student_id = al.id and at.status = 'submitted') as en_yaxsi,
             exists (select 1 from public.attempts at
                      where at.test_id = v_test and at.student_id = al.id and at.status = 'in_progress') as davam
        from alici al
    ),
    setir as (
      select al.id, al.full_name, al.is_active, c.say, c.en_yaxsi, c.davam,
             f.id as att, f.finished_at, round(f.percent, 0) as pct,
             (select count(*) from public.attempt_answers aa where aa.attempt_id = f.id and aa.is_correct) as duz,
             (select coalesce(jsonb_agg(jsonb_build_object('id', at.id, 'pct', round(at.percent, 0), 'at', at.finished_at)
                                        order by at.finished_at, at.id), '[]')
                from public.attempts at
               where at.test_id = v_test and at.student_id = al.id and at.status = 'submitted') as cehdler
        from alici al join cehd c on c.id = al.id
        left join public.attempts f on f.id = c.ilk
    )
    select jsonb_build_object(
      'class_id',  v_class.id,
      'class',     v_class.name,
      'test_id',   v_test,
      'title',     (select t.title from public.tests t where t.id = v_test),
      'subject',   (select sub.name from public.tests t join public.subjects sub on sub.id = t.subject_id where t.id = v_test),
      'questions', v_n,
      'closes_at', v_closes,
      'open',      v_open,
      'group',     v_group,
      'targets',   (select count(*) from setir where is_active or not v_group),
      'done',      (select count(*) from setir where att is not null),
      'avg',       (select round(avg(pct), 0) from setir where att is not null),
      'students',  coalesce((select jsonb_agg(jsonb_build_object(
                       'id', s.id, 'name', s.full_name, 'active', s.is_active,
                       'hal', case when s.att is not null then 'bitirib'
                                   when s.davam then 'davam'
                                   when v_closes is not null and v_closes < now() then 'kecib'
                                   else 'baslamayib' end,
                       'attempt_id', s.att, 'finished_at', s.finished_at,
                       'correct', case when s.att is not null then s.duz end,
                       'percent', s.pct, 'attempts', s.say,
                       'best', case when s.say > 1 then s.en_yaxsi end,
                       'all', s.cehdler)
                     order by (s.att is null), s.full_name, s.id) from setir s), '[]')
    )
  );
end $$;

revoke all on function public.rpc_assignment_results(uuid[]) from public, anon;
grant execute on function public.rpc_assignment_results(uuid[]) to authenticated;


-- ---------------------------------------------------------------------------
--  rpc_available_tests (112-nin surəti + 3 sahe).  GPT 08.12, 3-cu bend: bu qrupa
--  verilmis test «Test ver» secimindən itirdi (panel «assigned» olanı atirdi) -
--  indi siyahida qalir, «Bu qrupa verilib» yazilir, yaninda neticeler ve «bu
--  movzudan yeni test yig».  Yeni test ucun generator suzgeci lazimdir: fenn
--  slug-i, sinif kodu, testin fesilleri (sual sayina gore, 5-e qeder).
--  Qalan her sey (huquq, asagi sinifler, assigned / assigned_n) 112 ile eynidir.
-- ---------------------------------------------------------------------------
create or replace function public.rpc_available_tests(p_class_id uuid)
returns jsonb
language plpgsql stable security definer
set search_path = public, extensions, pg_temp as $$
declare
  v_uid   uuid := auth.uid();
  v_class public.classes%rowtype;
begin
  select * into v_class from public.classes where id = p_class_id;
  if not found or (v_class.teacher_id <> v_uid
                   and not app.is_account_member(v_class.account_id)) then
    raise exception 'Bu qrupa giris huququnuz yoxdur.' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(x order by x->>'subject', x->>'title')
    from (
      select jsonb_build_object(
               'id',        t.id,
               'title',     t.title,
               'subject',   sub.name,
               'level',     lv.name,
               'is_free',   t.is_free,
               'mine',      t.owner_type = 'educator',
               'questions', (select count(*) from public.test_questions tq where tq.test_id = t.id),
               'assigned',  (select a.id from public.assignments a
                              where a.class_id = p_class_id and a.test_id = t.id
                                and a.student_id is null),
               'assigned_n',(select count(*) from public.assignments a
                              where a.class_id = p_class_id and a.test_id = t.id
                                and a.student_id is not null),
               --  951: «bu movzudan yeni test yig» ucun generatorun suzgeci (fenn, sinif, fesiller)
               'subject_slug', sub.slug,
               'level_code',   lv.code,
               'topics',    (select coalesce(jsonb_agg(z.topic_id order by z.n desc, z.topic_id), '[]')
                               from (select q.topic_id, count(*) n
                                       from public.test_questions tq join public.questions q on q.id = tq.question_id
                                      where tq.test_id = t.id and q.topic_id is not null
                                      group by q.topic_id order by count(*) desc, q.topic_id limit 5) z)
             ) as x
        from public.tests t
        join public.subjects sub on sub.id = t.subject_id
        left join public.levels lv on lv.id = t.level_id
       where t.status = 'published'
         and (t.owner_type = 'platform' or t.owner_id = v_uid)
         --  ASAGI SINIFLER DE OLAR.  Evvel DEQIQ beraberlik teleb
         --  olunurdu: generatorda 5-ci sinif secib test yigan muellim
         --  onu 8-ci sinif qrupuna VERE BILMIRDI - ekran "sinfi qrupun
         --  sinfinden ferqlidir" deyib kesirdi.  Halbuki tekrar ucun
         --  asagi sinif materiali vermek muellimin adi isidir.
         --  Yuxari sinif bagli qalir: 8-ci sinif qrupuna 9-cu sinif
         --  testi vermek sehv ehtimali daha yuksekdir, ustelik qrupun
         --  sinfini deyismek bir kliklikdir.
         and (v_class.level_id is null or t.level_id is null
              or (select lv2.sort from public.levels lv2 where lv2.id = t.level_id)
                 <= (select lv3.sort from public.levels lv3
                      where lv3.id = v_class.level_id))
    ) z
  ), '[]'::jsonb);
end $$;

revoke all on function public.rpc_available_tests(uuid) from public, anon;
grant execute on function public.rpc_available_tests(uuid) to authenticated;

-- ---------------------------------------------------------------------------
--  rpc_lesson_prep (194-un surəti + 'items').  GPT 08.12 ikinci yoxlama, UX-07: sagird
--  xulasesinde «2 test gözləyir / hələ işləməyib» - ad, son tarix, kecid yox idi (panel
--  adlari ozu ayri sorgudan tutusdururdu, say ferqli olanda atirdi).  Indi her gozleyen
--  test eyni sorgudan: pending[].items = [{id, test_id, title, closes_at}], say = items sayi.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rpc_lesson_prep(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_class public.classes%rowtype := app.plan_class(p_class_id);
  v_plan  public.class_plans%rowtype;
  v_next  jsonb;
  v_last  jsonb;
  v_pend  jsonb;
  v_open  int;
begin
  --  Qrupun plani (bir qrupda bir nece fenn plani ola biler - en son
  --  islenen: son "kecildi" tarixi, yoxsa yaranma tarixi)
  select p.* into v_plan
    from public.class_plans p
   where p.class_id = p_class_id
   order by (select max(i.done_at) from public.class_plan_items i
              where i.plan_id = p.id) desc nulls last,
            p.created_at desc
   limit 1;

  if v_plan.id is not null then
    --  novbeti = ilk kecilmemis ders
    select jsonb_build_object(
             'item_id',  i.id,
             'topic',    t.name,
             'topic_id', coalesce(par.id, t.id),
             'group',    par.name,
             --  135: isinme testi
             'warm_test_id', i.warm_test_id,
             'warm_avg', (select round(avg(a.percent)) from public.attempts a where a.test_id = i.warm_test_id and a.status = 'submitted'),
             'warm_takers', (select count(distinct a.student_id) from public.attempts a where a.test_id = i.warm_test_id and a.status = 'submitted'),
             'gpos', case when par.id is null then null else
                       (select count(*) from public.class_plan_items i2
                          join public.topics t2 on t2.id = i2.topic_id
                         where i2.plan_id = v_plan.id and t2.parent_id = par.id
                           and i2.ord <= i.ord) end,
             'gtotal', case when par.id is null then null else
                       (select count(*) from public.class_plan_items i2
                          join public.topics t2 on t2.id = i2.topic_id
                         where i2.plan_id = v_plan.id and t2.parent_id = par.id) end)
      into v_next
      from public.class_plan_items i
      join public.topics t on t.id = i.topic_id
      left join public.topics par on par.id = t.parent_id
     where i.plan_id = v_plan.id and i.done_at is null
     order by i.ord limit 1;

    --  son kecilen = done_at en boyuk; testi varsa ortalama
    select jsonb_build_object(
             'item_id',  i.id,
             'topic',    t.name,
             'topic_id', coalesce(par.id, t.id),
             'group',    par.name,
             'done_at',  i.done_at,
             'test_id',  i.test_id,
             'avg', (select round(avg(a.percent)) from public.attempts a
                      where a.test_id = i.test_id and a.status = 'submitted'),
             'takers', (select count(distinct a.student_id) from public.attempts a
                         where a.test_id = i.test_id and a.status = 'submitted'))
      into v_last
      from public.class_plan_items i
      join public.topics t on t.id = i.topic_id
      left join public.topics par on par.id = t.parent_id
     where i.plan_id = v_plan.id and i.done_at is not null
     order by i.done_at desc, i.ord desc limit 1;
  end if;

  --  Acıq teyinatlar: bu qrupa (hamiya ve ya ferdi) verilmis, vaxti
  --  bitmemis; sagird hele submit etmeyibse "etmeyib" sayilir
  select count(*) into v_open
    from public.assignments a
   where a.class_id = p_class_id and app.assignment_open(a.*);

  select coalesce(jsonb_agg(jsonb_build_object(
           'student_id', z.id, 'name', z.full_name, 'n', z.n,
           'tests', z.tests, 'items', z.items) order by z.n desc, z.full_name), '[]'::jsonb)
    into v_pend
    from (
      select s.id, s.full_name, count(*) n,
             jsonb_agg(t.title order by a.closes_at nulls last, t.title) tests,
             --  951 (UX-07): her gozleyen test ayrica - tapsiriq id-si (#/ar), ad, son tarix
             jsonb_agg(jsonb_build_object('id', a.id, 'test_id', t.id, 'title', t.title, 'closes_at', a.closes_at)
                       order by a.closes_at nulls last, t.title) items
        from public.students s
        join public.assignments a on a.class_id = s.class_id
                                 and (a.student_id is null or a.student_id = s.id)
                                 and app.assignment_open(a.*)
        join public.tests t on t.id = a.test_id
       where s.class_id = p_class_id and s.is_active
         and not exists (select 1 from public.attempts at
                          where at.student_id = s.id and at.test_id = a.test_id
                            and at.status = 'submitted')
       group by s.id, s.full_name
    ) z;

  return jsonb_build_object(
    --  194: son metnle ev tapsirigi - «Bu gunun dersi» kartinda kim etdi/etmedi
    'hw', (select jsonb_build_object(
             'id', h.id, 'body', h.body, 'due', h.due, 'created_at', h.created_at,
             'personal', h.student_id is not null,
             'student', (select s.full_name from public.students s where s.id = h.student_id),
             'done', (select count(*) from public.homework_done hd where hd.homework_id = h.id),
             'total', case when h.student_id is not null then 1
                      else (select count(*) from public.students s where s.class_id = h.class_id and s.is_active) end,
             'undone', coalesce((select jsonb_agg(s.full_name order by s.full_name)
                                   from public.students s
                                  where s.class_id = h.class_id and s.is_active
                                    and (h.student_id is null or h.student_id = s.id)
                                    and not exists (select 1 from public.homework_done hd
                                                     where hd.homework_id = h.id and hd.student_id = s.id)), '[]'::jsonb))
             from public.homework h
            where h.class_id = p_class_id and h.created_at > now() - interval '45 days'
            order by h.created_at desc, h.id desc limit 1),
    'paid',     app.has_active_subscription(v_class.account_id),
    'has_plan', v_plan.id is not null,
    'plan_id',  v_plan.id,
    'subject',  (select s.slug from public.subjects s where s.id = v_plan.subject_id),
    'level',    (select l.code from public.levels l where l.id = v_plan.level_id),
    'next',     v_next,
    'plan_id',  v_plan.id,
    'last',     v_last,
    'open',     v_open,
    'pending',  v_pend,
    'students', (select count(*) from public.students s
                  where s.class_id = p_class_id and s.is_active));
end $function$;

select 'rpc_assignment_results' as funksiya,
       exists (select 1 from pg_proc where proname = 'rpc_assignment_results')
       and pg_get_functiondef('public.rpc_available_tests(uuid)'::regprocedure) like '%subject_slug%'
       and pg_get_functiondef('public.rpc_lesson_prep(uuid)'::regprocedure) like '%''items''%' as hazir_951;
