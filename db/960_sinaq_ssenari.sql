-- =====================================================================
--  960 : CANLI SINAQ SSENARISI - 955 (gecikmis yoxlama) + 956 (2 cehdli tapsiriq)  (2026-12-28, Kod B)
--
--  NE UCUNDUR
--  GPT canlida musteqil yoxlayir: 955 (Az / Ing / Inf ferdi yolu, gecikmis yoxlama, valideyn karti) ve
--  956 (cehdi qalan testin suallari sehv defterinde gizli, limit dolanda gorunur).  Gecikmis yoxlama
--  normalda N gun sonra acilir, 956 ucun ise sagirde 2 cehdli tapsiriq lazimdir - bu fayl ikisini de
--  YALNIZ suni pilot hesab «Fərdi sınaq (test)» (945/955) daxilinde hazirlayir.
--
--  NE EDIR (yalniz uc suni sagird: «Sınaq Az», «Sınaq İng», «Sınaq İnf»)
--    1. 956: «Sınaq İnf»-e FERDI tapsiriq (student_id dolu - qrupun qalanina dusmur):
--       platforma testi: evvel bu sagirdin movcud 956 tapsirigi (qeyd «Sınaq: səhv dəftəri (956)»),
--       yoxdursa canlida OLAN derc edilmis platforma testi - butun suallari tek secimli ve derc edilmis,
--       5-15 sual; sinfin seviyyesine uygun olan ustundur (29.12: canlida riy-3-qarisiq-1 yoxdur).
--       max_attempts = 2, 14 gun aciq.
--       Tapsiriq artiq varsa yeniden yaradilmir; yalniz 2 cehd ve aciq pencere berpa olunur
--       (gonderilmis cehdler SILINMIR - sifirlamaq ucun 961).
--    2. 955: uc sagirdin GOZLEYEN gecikmis yoxlamasi indiye cekilir - movcud sinaq vasitesi
--       app.ferdi_test_vaxt(sagird) ile (944; yalniz app_state['ferdi'].test siyahisindakilar).
--       Gozleyen bacariq yoxdursa hec ne deyismir (sagird hele ilkin yoxlamani bitirmeyib).
--
--  NE ETMIR
--    * Umumi vaxt qaydasi (app.ferdi_gecikme, gecikme_gun) DEYISMIR.
--    * Kohne pilot (Sınaq Bir / Sınaq İki, kesrler) ve real hesablar TOXUNULMUR.
--    * Giris kodu / valideyn kodu CAP OLUNMUR - netice yalniz ad + veziyyet.  (Kodlar 955-in
--      SQL Editor neticesindedir; Sahib onlari GPT-ye ayrica verir.)
--    * Ferdi muherrik funksiyalari, bank, sxem DEYISMIR - yeni funksiya / cedvel yoxdur.
--
--  ISTIFADE:  1) GPT ilkin yoxlamani bitirib «gecikmis yoxlama: <tarix>» gorende Sahib bu fayli isledir.
--             2) Netice: yalniz HEQIQETEN gozleyen bacariqlar acilir (sayi sagirde gore ferqlidir, 3 mecburi deyil);
--                bacariq_fazalari sutunu cari vaziyyeti gosterir.  hazir_960 = t.
--  Tekrar isledile biler (tapsiriq tekrar yaradilmir, vaxt yalniz gozleyen setirlere aiddir).
--  ON SERT: 944-956 canlida, 945 + 955 pilot hesabi.   Supabase: temp / begin yoxdur.
-- =====================================================================

do $$
declare
  v_acc  uuid;
  v_own  uuid;
  v_st   uuid;
  v_cls  uuid;
  v_test uuid;
  v_n    int;
  r      record;
begin
  select a.id, a.owner_id into v_acc, v_own
    from public.accounts a where a.name = 'Fərdi sınaq (test)' and not a.is_demo limit 1;
  if v_acc is null then
    raise exception '960: pilot hesab «Fərdi sınaq (test)» yoxdur - evvel 945 ve 955';
  end if;

  --  ---- 1. 956: «Sınaq İnf»-e 2 cehdli ferdi tapsiriq
  select s.id, s.class_id into v_st, v_cls
    from public.students s where s.account_id = v_acc and s.full_name = 'Sınaq İnf' and s.is_active limit 1;
  if v_st is null or v_cls is null then
    raise exception '960: «Sınaq İnf» tapilmadi (955 islenib?)';
  end if;
  --  29.12: sabit slug yox - evvel movcud 956 tapsirigi, sonra uygun platforma testi
  select a.test_id into v_test from public.assignments a
   where a.student_id = v_st and a.note = 'Sınaq: səhv dəftəri (956)' limit 1;
  if v_test is null then
    select t.id into v_test from public.tests t
     where t.owner_type = 'platform' and t.status = 'published'
       and (select count(*) from public.test_questions tq where tq.test_id = t.id) between 5 and 15
       and not exists (select 1 from public.test_questions tq join public.questions q on q.id = tq.question_id
                        where tq.test_id = t.id
                          and (q.kind <> 'single' or q.status <> 'published'
                               or (select count(*) from public.question_options o
                                    where o.question_id = q.id and o.is_correct) <> 1))
     order by (t.level_id = (select c.level_id from public.classes c where c.id = v_cls)) desc nulls last,
              abs((select count(*) from public.test_questions tq where tq.test_id = t.id) - 8), t.slug
     limit 1;
  end if;
  if v_test is null then
    raise exception '960: uygun platforma testi tapilmadi (5-15 tek secimli sual)';
  end if;
  insert into public.assignments (class_id, test_id, student_id, assigned_by, opens_at, closes_at, max_attempts, note)
  values (v_cls, v_test, v_st,
          (select p.id from public.profiles p where p.id = v_own),   -- profil yoxdursa null (FK)
          now() - interval '1 minute', now() + interval '14 days', 2, 'Sınaq: səhv dəftəri (956)')
  on conflict (class_id, test_id, student_id) do update
     set max_attempts = 2,
         opens_at  = least(public.assignments.opens_at, now() - interval '1 minute'),
         closes_at = greatest(coalesce(public.assignments.closes_at, now()), now() + interval '14 days');

  --  ---- 2. 955: gozleyen gecikmis yoxlama indiye (yalniz test siyahisi - ferdi_test_vaxt ozu yoxlayir)
  for r in select s.id, s.full_name from public.students s
            where s.account_id = v_acc and s.full_name in ('Sınaq Az', 'Sınaq İng', 'Sınaq İnf') and s.is_active
            order by s.full_name loop
    v_n := app.ferdi_test_vaxt(r.id);
    raise notice '960: % - indiye cekilen gozleyen bacariq: %', r.full_name, v_n;
  end loop;
end $$;

--  Netice (SQL Editor yalniz SON sorgunu gosterir).  Kod YOXDUR - yalniz ad + veziyyet.
--  hazir_960 = 3 suni sagird pilotda ve test siyahisinda + «Sınaq İnf»-in 2 cehdli aciq tapsirigi var
--              + 956 qaydasi (app.sehv_gizli_suallar) yerindedir.
with h as (
  select a.id acc from public.accounts a where a.name = 'Fərdi sınaq (test)' and not a.is_demo limit 1
), s as (
  select s.* from public.students s, h
   where s.account_id = h.acc and s.full_name in ('Sınaq Az', 'Sınaq İng', 'Sınaq İnf')
), t as (
  select a.max_attempts, a.student_id, app.assignment_open(a.*) as is_open, (select count(*) from public.attempts x
                where x.student_id = a.student_id and x.test_id = a.test_id and x.status = 'submitted') as used,
         (select tt.title from public.tests tt where tt.id = a.test_id) as test_adi
    from public.assignments a join s on s.id = a.student_id and s.full_name = 'Sınaq İnf'
   where a.note = 'Sınaq: səhv dəftəri (956)'
), y as (
  select (select count(*) from s
           where (app.ferdi_cfg()->'students') ? s.id::text and (app.ferdi_cfg()->'test') ? s.id::text) = 3
     and exists (select 1 from t where t.max_attempts = 2 and t.is_open)
     and to_regprocedure('app.sehv_gizli_suallar(uuid)') is not null
     and to_regprocedure('app.ferdi_test_vaxt(uuid)') is not null as ok
)
select s.full_name as sagird,
       app.ferdi_ders(s.id) as ders,
       case app.ferdi_state(s.id)->'next'->>'kind'
            when 'gec' then 'gecikmiş yoxlama (açıqdır)'
            when 'ilk' then 'ilkin yoxlama (hələ bitməyib)'
            when 'mesq' then 'məşq: ' || coalesce(app.ferdi_state(s.id)->'next'->>'ad', '')
            when 'onsert' then 'ön şərt yoxlaması: ' || coalesce(app.ferdi_state(s.id)->'next'->>'ad', '')
            else coalesce(app.ferdi_state(s.id)->'next'->>'kind', 'hamısı bitib')
       end as novbeti_addim,
       (select count(*) from public.ferdi_progress p
         where p.student_id = s.id and p.phase = 'gozle' and p.due_at <= now()) as acilmis_gecikmis,
       --  29.12 (GPT): cari vaziyyetden davam - her sagirdin bacariq fazalari (esas bacariqlar, ders uzre)
       (select coalesce(string_agg(x.phase || ' ' || x.n, ' · ' order by x.phase), 'ilkin yoxlama bitmeyib')
          from (select p.phase, count(*) n from public.ferdi_progress p
                  join public.ferdi_skill k on k.ders = p.ders and k.bac = p.bac and k.rol = 'esas'
                 where p.student_id = s.id and p.ders = app.ferdi_ders(s.id)
                 group by p.phase) x) as bacariq_fazalari,
       case when s.full_name = 'Sınaq İnf'
            then coalesce((select '«' || t.test_adi || '» ' || t.used || ' / ' || t.max_attempts || ' cəhd' ||
                                  case when t.is_open then ', açıq' else ', bağlı' end from t),
                          'tapşırıq yoxdur')
       end as tapsiriq_956,
       case when s.full_name = 'Sınaq İnf'
            then cardinality(app.sehv_gizli_suallar(s.id))
       end as defterde_gizli_sual,
       (select ok from y) as hazir_960
  from s
 order by s.full_name;
