-- =====================================================================
--  canli_yoxla.sql : CANLI bazada hansi miqrasiyalar var / yoxdur
--
--  NIYE LAZIMDIR
--  Miqrasiyalar Supabase SQL Editor-a EL ILE yapisdirilir.  Bir fayl
--  atlanirsa hec bir xeta cixmir - sadece hemin imkan islemir ve biz
--  bunu aylar sonra, tesadufen goruruk.  2026-09-18-de mehz bele oldu:
--  210 ve 211 atlanmisdi, sagird «Səhv dəftəri»ndeki 17 sualı isləyə
--  bilmirdi, ekranda ise «Mövzunu seç» yazirdi.
--
--  ISTIFADE:  Supabase -> SQL Editor -> bunu yapisdir -> Run.
--  «var_mi = false» olan HER SETIR isledilmemis fayldir.
--  Yeni miqrasiya yazanda buraya BIR SETIR elave et (barmaq izi:
--  funksiyanin govdesinde YALNIZ hemin faylda olan bir soz, ve ya yeni
--  sutun/cedvel).  Reqem sirasi ile isled: kicikden boyuye.
-- =====================================================================
with f as (
  select p.proname, pg_get_functiondef(p.oid) def
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public','app')
)
select * from (values
 ('196 məşq həddi 5',
    (select exists (select 1 from f where proname='practice_daily_limit' and def like '%select 5%'))),
 ('197 demo reset where true',
    --  901 rpc_demo_reset-i yenidən yazdı (silmə demo_gc-yə keçdi) - «where true» artıq gövdədə yoxdur,
    --  ona görə 197 YA öz gövdəsi, YA 901 ilə örtülür
    (select exists (select 1 from f where proname='rpc_demo_reset'
                      and (def like '%where true%' or def like '%statement_timeout%')))),
 ('198 nümunə «Bizə yaz» yetim',
    (select exists (select 1 from f where proname='feedback_is_demo'))),
 ('200 İcmal həftə',
    (select exists (select 1 from f where proname='rpc_home' and def like '%attempts_w%'))),
 ('201 Diqqət mövzu',
    (select exists (select 1 from f where proname='rpc_home' and def like '%weak_n%'))),
 ('202 Huni',
    (select exists (select 1 from f where proname='rpc_admin_huni'))),
 ('203 anonim hesab',
    (select exists (select 1 from f where proname='rpc_demo_start' and def like '%advisory%'))),
 ('204 mənbə (src)',
    (select exists (select 1 from information_schema.columns
                     where table_schema='public' and table_name='profiles' and column_name='src'))),
 ('205 şagird siyahısı',
    (select exists (select 1 from f where proname='rpc_class_students'))),
 ('206 indi saytda',
    (select exists (select 1 from f where proname='rpc_seen' and def like '%2 minutes%'))),
 ('207 keyfiyyət köhnə sətir',
    (select exists (select 1 from f where proname='qstat_refresh' and def like '%qs_new%'))),
 ('208 cavab şagirdə',
    (select exists (select 1 from information_schema.columns
                     where table_schema='public' and table_name='feedback' and column_name='reply_seen_at'))),
 ('209 «Bu gün» kartı',
    (select exists (select 1 from f where proname='rpc_quick_assign'))),
 ('210 səhvini bağla',
    (select exists (select 1 from f where proname='rpc_student_mistakes' and def like '%topics%'))),
 ('211 səhv abunə',
    (select exists (select 1 from f where proname='rpc_student_mistakes' and def like '%has_active_subscription%'))),
 ('212 gündəlik 5 sual',
    (select to_regclass('public.daily_packs') is not null)),
 ('213 təkrar itələməsi',
    (select exists (select 1 from f where proname='rpc_home' and def like '%tekrar_plansiz%'))),
 ('215 girən müəllim sayğacı',
    (select exists (select 1 from f where proname='rpc_admin_stats' and def like '%215b: IKI MENBE MOTERIZEDE%'))),
 ('222 dərs testi (nişanlı hovuz)',
    (select exists (select 1 from f where proname='ders_sual_sayi')
        and exists (select 1 from f where proname='rpc_plan_test' and def like '%ders_min%'))),
 ('223 işlənmiş sual növbədə geri qalır',
    (select exists (select 1 from f where proname='generate_pick' and def like '%exclude%')
        and exists (select 1 from f where proname='rpc_plan_test' and def like '%exclude%'))),
 ('903 dərs qapısı dərs-dərs',
    (select exists (select 1 from f where proname='rpc_plan_get' and def like '%ders_hazir%')
        and exists (select 1 from f where proname='rpc_plan_test' and def like '%p_scope%')
        and exists (select 1 from information_schema.columns
                     where table_schema='public' and table_name='class_plan_items' and column_name='fesil_test_id')
        and (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
              where n.nspname='public' and p.proname='rpc_plan_test') = 1)),
 ('904 şagird girişi = son aktivlik',
    (select exists (select 1 from f where proname='rpc_admin_accounts' and def like '%904: «sagird girisi»%'))),
 ('905 hesab bağlıdır (sınaq bitəndə)',
    (select exists (select 1 from f where proname='account_locked')
        and exists (select 1 from f where proname='rpc_account_lock')
        and exists (select 1 from public.app_state where key='hesab_bagli'))),
 ('906 cəhd vərəqində sualın şəkli (rpc_attempt_sheet)',
    (select exists (select 1 from f where proname='rpc_attempt_sheet' and def like '%media_url%'))),
 ('906b şəkil BÜTÜN səkkiz yerdə (şagird: start/daily/mistakes/practice_next; müəllim: preview/submit/result/sheet)',
    (select count(distinct proname) = 8 from f
      where proname in ('rpc_start_attempt','rpc_student_daily','rpc_student_mistakes','rpc_student_practice_next',
                        'rpc_test_preview','rpc_submit_attempt','rpc_test_result','rpc_attempt_sheet')
        and def like '%media_url%')),
 ('907 bank axtarışı mövzu adına da baxır (rpc_bank_list: topics.name + ders: alt mövzu)',
    (select exists (select 1 from f where proname='rpc_bank_list' and def like '%ders:%%' and def like '%parent_id%'))),
 ('908 mövzu axtarışı (rpc_topic_search)',
    (select exists (select 1 from f where proname='rpc_topic_search'))),
 ('909 vaxtı keçmiş active + sınaq = trialing (rpc_admin_grant)',
    (select exists (select 1 from f where proname='rpc_admin_grant' and def like '%v_expired%'))),
 ('910 push bildirişlər (abunəlik, növbə, göndərici RPC-ləri, push ayarı)',
    (select exists (select 1 from f where proname='rpc_push_subscribe')
        and exists (select 1 from f where proname='rpc_push_claim')
        and exists (select 1 from f where proname='rpc_push_done')
        and exists (select 1 from public.app_state where key='push'))),
 ('911 yeni test bildirişi (assignments trigger-i)',
    (select exists (select 1 from f where proname='trg_asg_push')
        and exists (select 1 from pg_trigger where tgname='trg_asg_push' and not tgisinternal))),
 ('912 push xatırlatmalar (son tarix, gündəlik 5 sual, saatlıq planlayıcı)',
    (select exists (select 1 from f where proname='push_tick')
        and exists (select 1 from f where proname='push_scan_deadlines')
        and exists (select 1 from f where proname='push_scan_daily'))),
 ('913 ailə yolu (valideyn hesabı, uşaq əlavə, Ailəm)',
    (select exists (select 1 from f where proname='rpc_family_add_child')
        and exists (select 1 from f where proname='rpc_family_children')
        and exists (select 1 from public.app_state where key='family')
        and exists (select 1 from public.plans where slug='aile-usaq'))),
 ('914 ailə yolu: bütün fənlər + yoxlamanın mərhələli verilməsi',
    (select exists (select 1 from f where proname='rpc_family_diag')
        and exists (select 1 from f where proname='rpc_family_children' and def like '%subject_diag%'))),
 ('915 ailə yolu: valideyn xülasəsi + silmə',
    (select exists (select 1 from f where proname='rpc_family_summary')
        and exists (select 1 from f where proname='rpc_family_delete_child')
        and exists (select 1 from f where proname='rpc_family_delete_account'))),
 ('916 ailə yolu: cari fəsil',
    (select exists (select 1 from f where proname='rpc_family_chapters')
        and exists (select 1 from f where proname='rpc_family_set_current'))),
 ('917 ailə yolu: gündəlik məşq + mənimsəmə',
    (select exists (select 1 from f where proname='daily_build_family')
        and exists (select 1 from f where proname='mastery_note')
        and exists (select 1 from f where proname='rpc_family_progress'))),
 ('918 ailə yolu: «Afərin» + həftəlik xülasə push',
    (select exists (select 1 from f where proname='rpc_family_praise')
        and exists (select 1 from f where proname='push_scan_weekly')
        and exists (select 1 from f where proname='rpc_family_push_subscribe'))),
 ('919 ailə yolu: seanslı başlanğıc yoxlama',
    (select exists (select 1 from f where proname='family_diag_session')
        and exists (select 1 from f where proname='family_diag_state')
        and exists (select 1 from f where proname='rpc_family_children' and def like '%family_diag_state%'))),
 ('920 ailə yolu: uşağın öz səhifəsi',
    (select exists (select 1 from f where proname='rpc_student_family'))),
 ('921 ailə yolu: həftəlik hədəf',
    (select exists (select 1 from f where proname='rpc_family_set_plan')
        and exists (select 1 from f where proname='family_goal'))),
 ('922 ailə yolu: «Afərin» gündə 3',
    (select exists (select 1 from f where proname='rpc_family_praise' and def like '%limiti doldu%'))),
 ('923 ailə yolu: «bu gün çalışmayıb» + hədəf bildirişi',
    (select exists (select 1 from f where proname='push_scan_family_nostudy')
        and exists (select 1 from f where proname='push_scan_family_goal')
        and exists (select 1 from f where proname='rpc_family_push_prefs_set'))),
 ('924 ailə yolu: personaj + zəncir + nişanlar + mükafat',
    (select exists (select 1 from f where proname='rpc_family_set_reward')
        and exists (select 1 from f where proname='rpc_student_family' and def like '%badges%'))),
 ('925 ailə yolu: yoxlama ölçüsü + «Bilmirəm»',
    (select exists (select 1 from f where proname='family_diag_session' and def like '%c_per%')
        and exists (select 1 from f where proname='rpc_family_summary' and def like '%skipped_topics%'))),
 ('926 şablon rəqəmi: 3,5 (vergül), −3, sonsuz kəsr rədd',
    (select exists (select 1 from f where proname='pq_eval' and def like '%round(v, 4)%')
        and exists (select 1 from f where proname='pq_num' and def like '%''.'', '',''%'))),
 ('926 şablon sual dərs qapısında 2 sayılır',
    (select exists (select 1 from f where proname='ders_sual_sayi' and def like '%params is not null%')
        and exists (select 1 from f where proname='ders_sual_setir')
        and exists (select 1 from f where proname='rpc_plan_test' and def like '%ders_sual_setir%'))),
 ('927 pq_seed 200 cəhd',
    (select exists (select 1 from f where proname='pq_seed' and def like '%1..200%'))),
 ('928 plan: keçilən dərslərdən test (fəsil hovuzu yox)',
    (select exists (select 1 from f where proname='rpc_plan_test_done' and def like '%ders_tag%'))),
 ('929 generator: çox sinif süzgəci (levels) qayıdır',
    (select exists (select 1 from f where proname='generate_pick' and def like '%929: sinif suzgeci%'))),
 ('944 fərdi öyrənmə sınağı (kəsrlər): cədvəllər, RPC, ehtiyatın qorunması',
    (select exists (select 1 from pg_tables where schemaname = 'public' and tablename = 'ferdi_session')
        and exists (select 1 from pg_tables where schemaname = 'public' and tablename = 'ferdi_progress')
        and (select count(*) from f where proname like 'rpc_ferdi_%') = 7
        and exists (select 1 from f where proname = 'rpc_parent_ferdi')
        and (select count(*) from f where proname in ('generate_pick','daily_pool','practice_pool','mesq_pool')
               and def like '%ferdi_ehtiyat%') = 4
        and has_function_privilege('anon', 'public.rpc_ferdi_state(text)', 'EXECUTE'))),
 ('956 səhv dəftəri cəhdi qalan testin suallarını gizlədir (K-14)',
    (select exists (select 1 from f where proname = 'sehv_gizli_suallar')
        and exists (select 1 from f where proname = 'rpc_student_mistakes' and def like '%sehv_gizli_suallar%')
        and exists (select 1 from f where proname = 'daily_build_family' and def like '%sehv_gizli_suallar%'))),
 ('955 fərdi öyrənmə: çox dərsli pilot bayrağı (Az 5 / İng 5 / İnf 5)',
    (select exists (select 1 from f where proname = 'ferdi_ders' and def like '%sagird_ders%')
        and exists (select 1 from f where proname = 'ferdi_ehtiyat' and def like '%array_agg%')
        and exists (select 1 from f where proname = 'ferdi_sagird_ders'))),
 ('954 cəhd qalanda izah da gizli (düzgün variantla birlikdə açılır)',
    (select exists (select 1 from f where proname = 'rpc_submit_attempt' and def like '%expl_hidden%')
        and exists (select 1 from f where proname = 'rpc_test_result' and def like '%expl_hidden%'))),
 ('953 şagird nəticəsində düzgün variant (cəhd qalmayanda) + hazır testin vərəqi oxunur',
    (select exists (select 1 from f where proname = 'rpc_submit_attempt' and def like '%v_reveal%')
        and exists (select 1 from f where proname = 'rpc_test_result' and def like '%v_reveal%')
        and exists (select 1 from f where proname = 'rpc_test_preview' and def like '%v_own%')
        and not has_function_privilege('anon', 'public.rpc_test_preview(uuid)', 'EXECUTE'))),
 ('952 test yığ: dəqiq çətinlik bölgüsü (asan + orta + çətin)',
    (select exists (select 1 from f where proname = 'generate_pick' and def like '%v_split%' and def like '%ferdi_ehtiyat%')
        and exists (select 1 from f where proname = 'rpc_generate_test' and def like '%gen_short%')
        and exists (select 1 from f where proname = 'rpc_generate_preview' and def like '%gen_short%')
        and not has_function_privilege('anon', 'public.rpc_generate_preview(jsonb,uuid)', 'EXECUTE'))),
 ('951 tapşırıq nəticələri bir yerdən + verilmiş test seçimdə qalır (mövzu sahələri) + gözləyən testlərin adı',
    (select exists (select 1 from f where proname = 'rpc_assignment_results')
        and exists (select 1 from f where proname = 'rpc_available_tests' and def like '%subject_slug%')
        and exists (select 1 from f where proname = 'rpc_lesson_prep' and def like '%''items''%')
        and not has_function_privilege('anon', 'public.rpc_assignment_results(uuid[])', 'EXECUTE'))),
 ('950 fərdi sınaq: yoxlama sualı seçimi sürətli (görülənlər bir dəfə)',
    (select exists (select 1 from f where proname = 'ferdi_sec' and def like '%v_gr%')
        and exists (select 1 from f where proname = 'ferdi_gorulen' and def like '%e::uuid%'))),
 ('949 fərdi sınaq: ehtiyat tükənməsi sınağı yalnız test şagirdi üçün (gizlə / aç)',
    (select exists (select 1 from f where proname = 'ferdi_test_gizle')
        and exists (select 1 from f where proname = 'ferdi_test_ac')
        and exists (select 1 from f where proname = 'ferdi_gorulen' and def like '%test_gizli%'))),
 ('948 fərdi sınaq: gecikmiş yoxlama günün 00:00-da (Bakı), «sual yoxdur» yeni materialla yenidən açılır',
    (select exists (select 1 from f where proname = 'ferdi_gec_yeni')
        and exists (select 1 from f where proname = 'ferdi_gecikme' and def like '%Asia/Baku%')
        and exists (select 1 from f where proname = 'ferdi_state' and def like '%ferdi_gec_yeni%'))),
 ('947 fərdi sınaq: fərqli sual = ailə (şablon bir), P yoxlama/məşq hovuzu ayrı',
    (select exists (select 1 from f where proname = 'ferdi_mesq_aile')
        and exists (select 1 from f where proname = 'ferdi_last5' and def like '%count(distinct q)%')
        and exists (select 1 from f where proname = 'ferdi_sec' and def like '%947%'))),
 ('946 fərdi sınaq düzəlişi: növbəti addım serverdə, ön şərtdən qayıdış, sual qurtarması xətasız',
    (select exists (select 1 from f where proname = 'ferdi_onsert_qalan')
        and exists (select 1 from f where proname = 'rpc_ferdi_start' and def like '%ferdi_onsert_qalan%')
        and exists (select 1 from f where proname = 'rpc_ferdi_next' and def like '%mesq_sual_yox%')
        and exists (select 1 from f where proname = 'rpc_parent_ferdi' and def like '%''next''%'))),
 ('943 ortaq cavab jurnalı: 5 yol bir funksiya ilə (answer_log)',
    (select exists (select 1 from pg_tables where schemaname = 'public' and tablename = 'answer_log')
        and exists (select 1 from pg_trigger where tgname = 'trg_answer_log')
        and (select count(*) from f where proname in ('rpc_student_daily_answer','rpc_student_practice_answer',
               'rpc_student_mistake_answer','rpc_student_mesq_answer') and def like '%answer_log_write%') = 4)),
 ('942 göstəricilər bir qaydada: test sayı, ilk cəhd ortası, zəif mövzu ≥ 6 cavab, tapşırıq vəziyyəti',
    (select exists (select 1 from pg_views where schemaname = 'app' and viewname = 'v_test_neticesi')
        and exists (select 1 from f where proname='m_test_xulase')
        and exists (select 1 from f where proname='m_zeif_movzular')
        and exists (select 1 from f where proname='tapsiriq_hali')
        and (select count(*) from f where proname in ('rpc_student_report','rpc_student_tests','rpc_parent_home',
               'rpc_class_report','rpc_class_students','rpc_class_alerts','rpc_home','rpc_groups_summary',
               'rpc_class_assignments','rpc_homework_list','rpc_student_homework') and def like '%942%') = 11)),
 ('941 sayğaclar: şagird «işlənmiş test», müəllim kartında bütün yazılı tapşırıqlar, valideyn ilkin',
    (select exists (select 1 from f where proname='rpc_student_homework')
        and exists (select 1 from f where proname='rpc_student_tests' and def like '%941:%')
        --  942 rpc_parent_home-u yeniden yazir (941 nisani qalmir) - 942 varsa 941 de var sayilir
        and exists (select 1 from f where proname='rpc_parent_home' and (def like '%941:%' or def like '%942%')))),
 ('940 variantlar qarışdırılır: gündəlik, səhv dəftəri, mövzu/dərs məşqi, vərəq',
    (select count(*) = 5 from f where proname in ('rpc_student_daily', 'rpc_student_mistakes', 'rpc_student_practice_next',
                                                  'rpc_student_mesq_next', 'rpc_test_preview') and def like '%940:%')),
 ('939 müəllimin öz sualına şəkil (Storage: sual-sekil, 3 siyasət)',
    (select exists (select 1 from f where proname='rpc_bank_question_media')
        and exists (select 1 from storage.buckets where id = 'sual-sekil' and public)
        and (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects'
               and policyname like 'sual_sekil_%') = 3)),
 ('934 hədəfli tapşırıq: qrupun seçilmiş şagirdlərinə',
    (select exists (select 1 from f where proname='rpc_assign_test_many'))),
 ('933 siqnallar: növün içində ən ağır birinci',
    (select exists (select 1 from f where proname='rpc_home' and def like '%933:%')
        and exists (select 1 from f where proname='rpc_class_alerts' and def like '%933:%'))),
 ('932 gedişat: Siqnallar, şagird kartı, valideyn bir düstur',
    (select exists (select 1 from f where proname='student_trend')
        and exists (select 1 from f where proname='rpc_student_report' and def like '%932:%')
        and exists (select 1 from f where proname='rpc_parent_home' and def like '%932:%')
        and exists (select 1 from f where proname='rpc_student_report' and def like '%firm_answers%'))),
 ('931 zəif mövzu: İcmal, «Nə etməli», #/zm bir qayda',
    (select exists (select 1 from f where proname='rpc_home' and def like '%931:%')
        and exists (select 1 from f where proname='rpc_class_report' and def like '%931:%'))),
 ('930 sinif adlarının şəkilçisi (3-cü, 4-cü, 6-cı, 9-cu)',
    (select not exists (select 1 from public.levels
                         where code ~ '^[0-9]{1,2}$' and name ~ '^[0-9]{1,2}-c[iıuü] sinif$'
                           and name <> app.ordinal_az(code::int) || ' sinif'))),
 ('900 nəticə ekranında sualın şəkli',
    (select exists (select 1 from f where proname='rpc_test_result' and def like '%media_url%')
        and exists (select 1 from f where proname='rpc_submit_attempt' and def like '%media_url%')
        and exists (select 1 from f where proname='rpc_student_report' and def like '%media_url%')
        and exists (select 1 from f where proname='rpc_test_preview' and def like '%media_url%'))),
 ('901 nümunə nüsxələrinin yığışdırılması',
    (select exists (select 1 from f where proname='demo_gc')
        and exists (select 1 from f where proname='rpc_demo_gc')
        and exists (select 1 from f where proname='rpc_demo_reset'
                      and def like '%statement_timeout%')))
) as t(miqrasiya, var_mi)
order by var_mi, miqrasiya;
