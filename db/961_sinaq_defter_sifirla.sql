-- =====================================================================
--  961 : CANLI SINAQ - 956 SSENARISINI SIFIRLA  (2026-12-28, Kod B)
--
--  960 «Sınaq İnf»-e 2 cehdli tapsiriq verir (qeyd «Sınaq: səhv dəftəri (956)»; test 960 secir).  GPT ssenarini bir defe kecdikden
--  sonra yeniden yoxlamaq isteyerse bu fayl YALNIZ hemin suni sagirdin YALNIZ hemin testdeki izini
--  silir: cehdler (cavablari ile, cascade) ve hemin testin suallarinin sehv defteri setirleri.
--  Sonra 960 yeniden islenir -> «0 / 2 cəhd, açıq».
--
--  TOXUNMUR: cavab jurnali (answer_log - tarixce), ferdi oturumlar / ferdi_progress (955 yolu),
--  diger sagirdler, kohne pilot (Sınaq Bir / İki), real hesablar.  Kod cap olunmur.
--  Pilot hesab yoxdursa hec ne etmir.  Tekrar isledile biler.   Supabase: temp / begin yoxdur.
-- =====================================================================

do $$
declare
  v_st   uuid;
  v_test uuid;
  v_a    int;
  v_m    int;
begin
  select s.id into v_st
    from public.students s join public.accounts a on a.id = s.account_id
   where a.name = 'Fərdi sınaq (test)' and not a.is_demo and s.full_name = 'Sınaq İnf' limit 1;
  select a.test_id into v_test from public.assignments a
   where a.student_id = v_st and a.note = 'Sınaq: səhv dəftəri (956)' limit 1;
  if v_st is null or v_test is null then
    raise notice '961: «Sınaq İnf» ve ya test yoxdur - hec ne edilmedi';
    return;
  end if;
  delete from public.mistakes m
   where m.student_id = v_st
     and m.question_id in (select tq.question_id from public.test_questions tq where tq.test_id = v_test);
  get diagnostics v_m = row_count;
  delete from public.attempts x where x.student_id = v_st and x.test_id = v_test;
  get diagnostics v_a = row_count;
  raise notice '961: silindi - cehd %, defter setri %', v_a, v_m;
end $$;

--  Netice: «Sınaq İnf»-in bu testde qalan izi (0 / 0 olmalidir, hazir_961 = t).  Kod yoxdur.
select x.*, (x.cehd = 0 and x.defter = 0) as hazir_961 from (
select s.full_name as sagird,
       (select count(*) from public.attempts x
         where x.student_id = s.id and x.test_id = (select a2.test_id from public.assignments a2 where a2.student_id = s.id and a2.note = 'Sınaq: səhv dəftəri (956)' limit 1)) as cehd,
       (select count(*) from public.mistakes m
         where m.student_id = s.id and m.question_id in (
               select tq.question_id from public.test_questions tq
                where tq.test_id = (select a2.test_id from public.assignments a2 where a2.student_id = s.id and a2.note = 'Sınaq: səhv dəftəri (956)' limit 1))) as defter
  from public.students s join public.accounts a on a.id = s.account_id
 where a.name = 'Fərdi sınaq (test)' and not a.is_demo and s.full_name = 'Sınaq İnf') x;
