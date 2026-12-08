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
--  ON SERT: 942 (rpc_class_assignments, tapsiriq_hali), 934 (hedefli tapsiriq), 112 (rpc_available_tests).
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

select 'rpc_assignment_results' as funksiya,
       exists (select 1 from pg_proc where proname = 'rpc_assignment_results')
       and pg_get_functiondef('public.rpc_available_tests(uuid)'::regprocedure) like '%subject_slug%' as hazir_951;
