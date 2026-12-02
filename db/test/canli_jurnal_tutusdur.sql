-- =====================================================================
--  canli_jurnal_tutusdur.sql : 943 cavab jurnali - menbe ile tutusdurma (canlida, Sahib isledir)
--  Jurnalin baslama anindan sonraki cavablar: menbe cedvelindeki say = jurnaldaki say.
--  Nümunə hesablar her iki terefde cixarilir.  «ferq» 0 olmalidir, «xeta» 0 olmalidir.
--  Movzu mesqi ve sehv defteri cavabi menbede saxlanmir - onlar ucun yalniz jurnal sayi gorunur.
--  «bacariqsiz yazi»: bacariq nisanli dersin suali jurnala bacariqsiz dusub.  Sebebi iki ola biler: bank o suali
--  qesden nisansiz saxlayib (hovuzdan kenar) ve ya nisan itib (ders fayli yeniden emit olunub, 1611 tekrar
--  isledilmeyib).  Reqem bankin nisansiz sual siyahisi ile tutusdurulur; artirsa - nisan itib.
-- =====================================================================
with t0 as (select (val->>'start')::timestamptz s from public.app_state where key = 'answer_log'),
real_st as (select s.id from public.students s join public.accounts a on a.id = s.account_id where not a.is_demo),
m_test as (select count(*) n from public.attempt_answers aa join public.attempts a on a.id = aa.attempt_id
            where a.student_id in (select id from real_st)
              and coalesce(aa.answered_at, a.finished_at, a.started_at) >= (select s from t0)),
m_mesq as (select count(*) n from public.mesq_answers m
            where m.student_id in (select id from real_st) and m.is_correct is not null
              and m.answered_at >= (select s from t0)),
m_daily as (select count(*) n from public.daily_packs d, jsonb_array_elements(d.answers) x
             where d.student_id in (select id from real_st) and d.day >= ((select s from t0) at time zone 'Asia/Baku')::date),
j as (select src, count(*) n from public.answer_log where not demo group by src)
select 'test + diaqnostika' as yol, (select n from m_test) as menbe,
       (select coalesce(sum(n), 0) from j where src in ('test', 'diag')) as jurnal,
       (select n from m_test) - (select coalesce(sum(n), 0) from j where src in ('test', 'diag')) as ferq
union all
select 'ders mesqi', (select n from m_mesq), (select coalesce(sum(n), 0) from j where src = 'ders_mesq'),
       (select n from m_mesq) - (select coalesce(sum(n), 0) from j where src = 'ders_mesq')
union all
select 'gundelik paket (baslama gununden)', (select n from m_daily), (select coalesce(sum(n), 0) from j where src in ('gundelik', 'tekrar')),
       null
union all
select 'movzu mesqi (menbede yoxdur)', null, (select coalesce(sum(n), 0) from j where src = 'mesq'), null
union all
select 'sehv defteri (menbede yoxdur)', null, (select coalesce(sum(n), 0) from j where src = 'sehv'), null
union all
select 'jurnal xetalari', null, (select count(*) from public.answer_log_errors), null
union all
select 'bacariqsiz yazi (nisanli dersde)', null,
       (select count(*) from public.answer_log l
         where not l.demo and l.skills = '{}' and l.ders in (
               select substr(t, 6) from public.questions q, unnest(q.tags) t
                where t like 'ders:%' and exists (select 1 from unnest(q.tags) b where b like 'bac:%'))), null;
