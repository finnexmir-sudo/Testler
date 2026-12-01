# Göstəricilər və az cavablı nəticə — qərar üçün sənəd (01.12)

Ortaq qərar (30.11), B bölməsi. **Kod yazılmayıb** — bu sənəd Samirin qərarı üçündür.

---

## B8 · Az cavaba əsaslanan nəticə

### Həddlər (serverdə)

| Hədd | Dəyər | Harada |
|---|---|---|
| `app.min_topic_answers()` | **3** cavab | mövzu siyahıya düşür (şagird hesabatı, valideyn, şagird ana ekranı, qrup hesabatının mövzuları) |
| `app.alert_weak_min()` | **5** cavab | «əsaslı» nəticə: Siqnallar, İcmal, «zəif mövzu» ekranı (#/zm), qrupdakı «zəif şagird» sayı; şagird hesabatında `firm_answers` |
| «zəif» | < 60 % | hamısında eyni |

Yəni 3–4 cavablıq mövzu bəzi yerlərdə **«zəif · 0 %»** kimi görünür, bəzi yerlərdə ümumiyyətlə görünmür.

### Hazırda harada necə göstərilir

| # | Ekran | Hədd | Necə görünür | «ilkin» işarəsi |
|---|---|---|---|---|
| 1 | Müəllim → şagird → **Növbəti addım** | ≥ 3 | «X mövzusunu təkrar edin · Mövzu üzrə nəticə: 0 % · 3 sual əsasında · ilkin nəticə» | var |
| 2 | Müəllim → şagird → **Mövzular** sekməsi | ≥ 3 | «Zəif mövzular · 60 %-dən aşağı» bölməsində, faiz zolağı; ilkinlər əsaslıların arxasında (941) | var («ilkin nəticə · 3 sual · tarix») |
| 3 | Müəllim → şagird → **Xülasə** («zəif: …» sətri) | ≥ 3 | «X (0 % · ilkin nəticə · 3 sual …)» | var |
| 4 | **Valideyn** → «Zəif mövzular» | ≥ 3 | qırmızı faiz + «3 cavab · ilkin nəticə · son yoxlama 29 okt»; əsaslılar əvvəl (941) | var |
| 5 | **Şagird ana ekranı** → «Zəif mövzular» | ≥ 3 | qırmızı faiz (0 %) | **YOX** |
| 6 | **Diaqnostika xəritəsi** (müəllim və şagird) | hər mövzuya 3 sual (dizayn) | «zəif / orta / yaxşı» nişanı; v=916-dan altında «İlkin yoxlama: hər mövzuya 3 sual…» izahı | izah var, nişanda yox |
| 7 | Müəllim → qrup → **Hesabat → Mövzular** | ≥ 3 (qrup cəmi) | faiz zolağı | yox — qrup cəmində adətən çox cavab olur |
| 8 | İcmal, Siqnallar, #/zm, «N şagird zəif» | ≥ 5 | — | lazım deyil (əsaslıdır) |

### Sıralama indi

Şagird hesabatında (1, 2) və valideyndə (4): **əvvəl əsaslı (≥ 5), sonra ilkin**, hər qrupun içində faizə görə.
Yəni sıra sual sayına görə **iki pilləlidir**, sual sayının özünə görə deyil. «Sıralama yalnız sual sayına görə dəyişməsin»
şərtini belə başa düşürük: 3 cavablıq 0 % 70 cavablıq 45 %-dən irəli keçməsin, amma 4 cavablıq 3 cavablıqdan
yalnız say çoxdur deyə irəli keçməsin — indiki qayda buna uyğundur.

### Variantlar

**V1 — iki ayrı bölmə, ilkində faiz yox (təklif olunan ifadə ilə).**
«Zəif mövzular» bölməsində yalnız ≥ 5 cavablılar (faizlə). Altında ayrıca «**Əlavə yoxlayın**» bölməsi:
«X · 3 cavab əsasında» — faiz, qırmızı rəng və «zəif» sözü yoxdur. Müəllimdə yanında «5 sual ver» (mövcud yol).
— Üstünlük: valideyn və şagird 3 sualdan «0 %» damğası görmür; «Növbəti addım» yalnız əsaslı zəifi tövsiyə edir
(əsaslı yoxdursa — «Əlavə yoxlayın»dakı birincini «yoxlama» kimi).
— Qiymət: 1, 2, 4, 5 yerlərində mətn və bölmə; server sahəsi artıq var (`firm`, `firm_answers`).

**V2 — indiki + qalan bir boşluq.**
Faiz qalır, «ilkin nəticə» nişanı hər yerdə; yalnız **5-ci yerə (şagird ana ekranı)** nişan əlavə olunur.
— Ən ucuz. Amma «0 %» qırmızı faiz yenə görünür.

**V3 — həddi 5-ə qaldırmaq** (3–4 cavablıları heç göstərməmək).
— Ən sadə, amma erkən siqnal itir: diaqnostikadan sonra (hər mövzuya 3 sual) müəllim heç nə görməz.

**Tövsiyə:** valideyn və şagird üçün **V1** (peşəkar olmayan oxucu faizi hökm kimi oxuyur), müəllim üçün V1-in
mətni («Əlavə yoxlayın · 3 cavab əsasında») + faiz kiçik boz yazı ilə qala bilər (müəllim üçün faydalı məlumatdır).
Diaqnostika xəritəsi (6) ayrıca: orada 3 sual dizaynın özüdür — izah artıq var, nişan sözü «zəif» → «çətinlik var» ola bilər.

---

## B7 · Göstərici lüğəti

Mənbə: üç tətbiqin kodu + bazadakı CARİ funksiya gövdələri (`pg_get_functiondef`), 01.12. Tam inventar ~50 göstəricidir;
burada **eyni ad daşıyan** göstəricilər qruplaşdırılıb.

**Ümumi faktlar** (hamısı yoxlanıb):
- «test» sayan hər rəqəm əslində **cəhd** sayır (`attempts.status='submitted'`), təkrar cəhdlər daxil.
- Diaqnostika, təkrar (remedial) və isinmə cəhdləri **bütün** orta, say, gedişat və zəif mövzu siyahılarına düşür.
- Gündəlik 5 sual, səhv dəftəri, mövzu məşqi, dərs məşqi cəhd yaratmır — heç bir test ortasına düşmür.
- `v_since` (müəllim hesabatı): abunəli hesabda «bütün dövr», abunəsizdə **son 7 gün** (`app.free_history_days()`).

### Lüğət (kanonik adlar)

| Göstərici | Tərif (olmalıdır) | Hazırda harada, necə |
|---|---|---|
| **Test sayı** | təhvil verilmiş cəhd, dövr yazılır | şagird ana «N işlənmiş test» — bütün dövr; müəllim «Bütün dövr / Son 7 gün» — `v_since`; müəllim/valideyn «Son 30 gün» — 30 gün; paylaşım kartı — müştəridə ≤ 30 cəhddən |
| **Orta nəticə** | cəhdlərin ortası, dövr yazılır | şagird ana — bütün dövr, 0 onluq; müəllim — `v_since`, 1 onluq → yuvarlaq (69,45 → müəllimdə 70, şagirddə 69); valideyn böyük rəqəm — son 30 gün |
| **Ən yüksək nəticə** | ən yüksək cəhd | şagird ana — bütün dövr; paylaşım kartı — ≤ 30 cəhd |
| **Testin nəticəsi** (sətirdə) | həmin testin ən yaxşı cəhdi | şagird test sətri, Lövhə; Tapşırıqlar «orta» = hər şagirdin ən yaxşısının ortası; plan çipi və isinmə = BÜTÜN cəhdlərin ortası (qrup/aktiv süzgəci yox) |
| **Gedişat** | son 3 testin ortası − əvvəlki ≤3 | bir funksiya (`app.student_trend`) ✓; amma hədd fərqli: Siqnallar ≥ 10 bənd, valideyn mətni ±5, müəllim kartı və valideyn paneli istənilən fərq |
| **Zəif mövzu** | < 60 %, ≥ 5 cavab = əsaslı, 3–4 = ilkin | **yeddi müxtəlif qayda** (aşağıda, 1) |
| **Gözləyən səhv** | dəftərdə bağlanmamış, vaxtı çatmış | şagird: açıq + təkrar, `next_at ≤ now`; müəllim Səhvlər: yalnız `open`, vaxta baxmır |
| **Ardıcıl gün** | — | şagird zolağı: yalnız test, ardıcıl, server tarixi; ailə kartı: test + gündəlik, 2 günlük boşluq, Bakı tarixi — ikisi də «🔥 N gün ardıcıl» |
| **Mənimsənilib** | — | ailə: `topic_mastery`; mövzu məşqi: `practice.mastered_at` |
| **Qrup ortası** | aktiv şagirdlər, dövr yazılır | Nəticələr başlığı və köhnə İcmal «orta bal» — dayandırılmışlar DAXİL; Nəticələr qrup sətri — aktivlər, bütün dövr; Hesabat xülasəsi — dayandırılmışlar daxil, `v_since`; köhnə Şagirdlər «orta bal» — ortaların ortası |

### Uyğunsuzluqlar — vaciblik sırası ilə

1. **«Zəif mövzu» yeddi qayda ilə:** şagird ana (≥ 3, < 60, ilkin işarəsi yox); valideyn (≥ 3, < 60, əsaslılar əvvəl);
   müəllim hesabatı (≥ 3, `v_since`, ilkin işarəsi); Siqnallar / İcmal / #/zm (≥ 5); müəllimin valideyn mətni (≥ 5, son 30 gün);
   ailə «Diqqət» (**< 70**, son 45 gün); diaqnostika xəritəsi (**< 50**). Şagird və valideyn fərqli «top 3» görə bilər.
2. **Abunəsiz hesabda** şagird ana «işlənmiş test · ortalama» bütün dövr, müəllim hesabatı **son 7 gün** — eyni şagird, iki rəqəm
   (db/941-in «eynidir» iddiası yalnız abunəli hesab üçün doğrudur). Şagird etiketində dövr yazılmır.
3. **«test» = cəhd:** təkrar cəhdlər test sayını artırır; Lövhə və test sətri isə ən yaxşı cəhdi göstərir.
4. **Diaqnostika ortalara düşür** və hər mövzuya 3 sual verdiyi üçün şagird ana ekranının zəif siyahısına **işarəsiz** düşür.
5. **«gözləyir» iki mənada** (şagird vs müəllim Səhvlər sekməsi) — eyni şagird, fərqli rəqəm.
6. **Gedişatın dörd həddi** — 8 bəndlik eniş valideynə və müəllim kartına görünür, Siqnallara yox.
7. **Qrup ortaları** dayandırılmış şagirdləri bəzən sayır, bəzən yox; «orta bal» kartında dövr yoxdur.
8. **Paylaşım kartı** «nəticə kartı · dekabr» yazır, amma son 30 gündür; sayı müştəridə ≤ 30 cəhddən sayılır.
9. **Siyahı limitləri:** Nəticələrim 20, müəllim Tarixçə 30, valideyn 10 — başlıqdakı say limitsizdir (siyahı «hamısı» kimi oxunur).
10. Ardıcıl gün (iki düstur), «mənimsənilib» (iki mənbə), yuvarlaqlaşdırma (69 / 70), abunə qapısı (şagird zəif mövzusu qapısız).

### Avtomatik yoxlama — təklif

**1 · Smoke «eyni göstərici = eyni dəyər»** (`smoke_gostericiler.sql`): bir fiksturda məlum şagird — 6 cəhd (1 diaqnostika,
1 təkrar cəhd), 3 və 6 cavablıq iki mövzu, səhv dəftərində vaxtı çatmış və çatmamış sual; həm **abunəli**, həm **abunəsiz**
hesab. Eyni göstəricini qaytaran bütün RPC-lər çağırılır və lüğətə görə müqayisə olunur:
`rpc_student_tests.stats` ↔ `rpc_student_report.summary` ↔ `rpc_parent_home.summary` (test sayı, orta — eyni dövrdə);
`.weak` (şagird) ↔ `rpc_parent_home.weak` ↔ `rpc_student_report.topics` (eyni qayda, eyni sıra);
`rpc_student_mistakes.due` ↔ müəllim «gözləyir». Uyğunsuzluq varsa smoke yıxılır — yeni RPC əlavə olunanda da.
Əvvəl hazırkı 10 uyğunsuzluq qərarla həll olunmalıdır, sonra smoke onları **qoruyur** (yoxsa ilk gündən qırmızı olar).

**2 · Ekranda müqayisə** (e2e): nümunə hesabda eyni şagird üçün müəllim kartı, şagird ana ekranı və valideyn paneli açılır,
etiketlə rəqəm cütləri oxunur («Bütün dövr 69% · 14» ↔ «14 işlənmiş test · 69%») — `e2e_sira2` bunu artıq «son 30 gün» və
gedişat üçün edir, genişləndirilir.

**3 · Uzunmüddətli:** hər göstərici üçün BİR SQL funksiyası (`app.m_test_sayi(student, dovr)`, `app.m_zeif_movzular(student)`…),
RPC-lər onu çağırır — iki yerdə ayrı düstur yazmaq mümkün olmur. Bu, kod işidir (yeni funksiya deyil, refaktor), qərardan sonra.

### Qərar üçün suallar (Samirə)

1. «Test sayı» cəhd saysın, yoxsa fərqli test? Diaqnostika ortaya düşsün?
2. Zəif mövzu: hamısı üçün bir qayda (≥ 5 = əsaslı, 3–4 = «Əlavə yoxlayın», < 60) — ailə «Diqqət» (< 70) və diaqnostika (< 50) də?
3. Abunəsiz hesabda şagird ana ekranı da son 7 günü göstərsin, yoxsa müəllim hesabatı da bütün dövrü (pulsuz tarixçə qərarı)?
4. «Gözləyir» hər yerdə «vaxtı çatmış» mənasında olsun?

---

## Claude-un təklifi (01.12) — Samir və GPT təsdiqini gözləyir

**Kod yazılmayıb.** Kod yalnız Samir və GPT təsdiqləyəndən sonra yazılır (istifadəçi, 01.12). Smoke «eyni göstərici = eyni dəyər»
(`smoke_gostericiler.sql`, yuxarıda) kodla birlikdə qoşulur və aşağıdakı qaydaları qoruyur.

### Altı qayda

| # | Qayda | Nə dəyişir (ekran · server) | Təsdiq üçün açıq sual |
|---|---|---|---|
| 1 | **Test sayı fərqli testləri sayır, cəhdləri yox.** Eyni testin 2-ci cəhdi sayı artırmır | Şagird ana «N işlənmiş test», müəllim kartı «Bütün dövr / Son 30 gün», valideyn, qrup hesabatı, paylaşım kartı. Server: `rpc_student_tests.stats`, `rpc_student_report`, `rpc_parent_home`, `rpc_class_report`, `rpc_class_students` | Səhvlərdən təkrar testi (`is_remedial`) və isinmə testi ayrıca test sayılsın? Təklif: **bəli, sayılır** (şagird həqiqətən ayrı test işləyib), diaqnostika sayılmır (qayda 3) |
| 2 | **Ortalama hər testin İLK cəhdi ilə.** Təkrar cəhd ortanı «şişirtmir» | Eyni ekranlar + qrup ortaları. Bu, uyğunsuzluq 7-ni də bağlayır, əgər qrup ortası da yalnız aktiv şagirdlərlə sayılsa | Test sətri, Lövhə və Tapşırıqlar «orta» indi **ən yaxşı** cəhdi göstərir. Saxlanılsın (təklif: bəli — sətir «ən yaxşı» kimi adlanır, orta «ilk cəhd» kimi), yoxsa onlar da ilk cəhdə keçsin? «Ən yüksək nəticə» dəyişmir |
| 3 | **Diaqnostika və gündəlik məşq ortalamaya düşmür.** Gündəlik 5 sual, səhv dəftəri, mövzu və dərs məşqi artıq düşmür (cəhd yaratmır); dəyişən yalnız diaqnostikadır (`tests.is_diagnostic`) | Orta, test sayı, gedişat (`app.student_trend`) | Diaqnostikanın **cavabları** mövzu siyahısına düşsün? Təklif: **bəli** — mövzu nəticəsinin mənbəyi odur; amma hər mövzuya 3 sual verdiyi üçün qayda 4-ə görə «Əlavə yoxlayın» kimi görünəcək, «zəif» kimi yox |
| 4 | **Zəif mövzu — bir qayda:** < 60 % **və** ≥ 6 cavab. Cavab azdırsa: «Əlavə yoxlayın · N cavab əsasında» — faiz, qırmızı rəng, «zəif» sözü yoxdur | Hədd iki deyil, bir olur: `min_topic_answers` (3) və `alert_weak_min` (5) → **6**. Yerlər: Növbəti addım, Mövzular sekməsi, Xülasə, valideyn, şagird ana (indi işarəsiz 0 % — canlıda görülüb), Siqnallar, İcmal, #/zm, «N şagird zəif». Siqnallar və İcmal 5-dən 6-ya keçir — bir az az siqnal | a) «Əlavə yoxlayın»ın aşağı həddi: 1 cavab da göstərilsin? Təklif: **≥ 3** (1–2 cavab heç nə demir). b) Ailə «Diqqət» (< 70 %) və diaqnostika xəritəsi (< 50 %) də bu qaydaya keçsin? Təklif: ailə — **bəli**; diaqnostika xəritəsi — öz «zəif / orta / yaxşı» nişanı qalsın, söz «çətinlik var» olsun (orada 3 sual dizayndır). c) Dövr: zəif mövzu bütün dövrdən (indiki kimi) |
| 5 | **Abunəsiz hesab: beta dövründə kəsinti yoxdur.** Ödəniş başlayandan sonra üç ekranda (müəllim, şagird, valideyn) eyni dövr — **son 30 gün**, dövr etiketdə yazılır | İndi abunəsiz (sınaq və ya admin abunəsi olmayan) hesabda müəllim hesabatı **son 7 gün** (`app.free_history_days()` = 7), şagird və valideyn bütün dövr. Beta: hamı bütün dövrü görür. Sonra: hamı 30 gün | **Bu, abunə qapısıdır** — «ödənişə toxunma» qaydasına yaxındır, ona görə ayrıca açıq «bəli» lazımdır. Ödəniş və məbləğ yoluna toxunulmur, yalnız tarix pəncərəsi. Betanın sonu necə bilinəcək — bir yerdə bir açar (məs. `app.free_history_days()` beta-da limitsiz qaytarır, ödəniş günü 30 olur)? |
| 6 | **Tapşırıq vəziyyətləri — dörd ad, üç ekranda eyni:** planlaşdırılıb / gözləyir / gecikib / edilib | Müəllim (Tapşırıqlar «Aktiv / Bağlı», qrup İcmalı), şagird, valideyn. Mənbələr: test tapşırığı (`opens_at`, `closes_at`), yazılı tapşırıq (`due`, şagird «etdim» qeyd edir), dərs məşqi (`due`) | a) **planlaşdırılıb** = `opens_at` gələcəkdə — yalnız testdə var; yazılı tapşırıq və məşqdə başlama tarixi yoxdur (yeni sahə = yeni funksiya, təklif etmirəm). b) **gecikib** — son tarix keçib, edilməyib. Yazılı tapşırıq və məşq sonra da edilə bilir; **test isə `closes_at`-dan sonra bağlanır** — onu «gecikib» yox, «**edilmədi**» adlandırmaq lazım ola bilər (5-ci ad). Təklif: testdə «gecikib» yalnız qapanmayıbsa; qapanıbsa «edilmədi». c) **edilib** = test: ən azı 1 təhvil verilmiş cəhd; yazılı: şagirdin «etdim» qeydi; məşq: bütün suallar cavablanıb |

### Bu qaydalar hansı uyğunsuzluqları bağlayır

| Uyğunsuzluq (yuxarıdakı sıra) | Bağlanır? |
|---|---|
| 1 · zəif mövzu yeddi qayda ilə | bəli (qayda 4; ailə və diaqnostika — 4b-yə görə) |
| 2 · abunəsiz 7 gün ↔ bütün dövr | bəli (qayda 5) |
| 3 · «test» = cəhd | bəli (qayda 1, 2) |
| 4 · diaqnostika ortalara düşür, işarəsiz zəif | bəli (qayda 3, 4) |
| 5 · «gözləyir» iki mənada (səhv dəftəri) | **yox** — qayda 6 tapşırıq üçündür; səhv dəftərində «gözləyir» ayrıca söz istəyir (təklif: müəllimdə «açıq», şagirddə «bu gün təkrar») |
| 6 · gedişatın dörd həddi | **yox** — ayrıca qərar (təklif: hamısı ±10 bənd) |
| 7 · qrup ortası dayandırılmışları sayır/saymır | qismən (qayda 2-yə «yalnız aktiv şagird» əlavə olunsa) |
| 8 · paylaşım kartı «dekabr» yazır, 30 gündür | **yox** — kiçik mətn düzəlişi |
| 9 · siyahı limitləri | **yox** — kiçik mətn düzəlişi («son 20») |
| 10 · ardıcıl gün, mənimsənilib, yuvarlaq | **yox** |

### Təsdiqdən sonra iş sırası (plan, kod deyil)

1. Hər göstərici üçün bir SQL funksiyası (`app.m_test_sayi`, `app.m_orta`, `app.m_zeif_movzular`, `app.m_tapsiriq_veziyyeti`) — RPC-lər onları çağırır. Yeni imkan yox, mövcud düsturların bir yerə yığılması.
2. `smoke_gostericiler.sql` — abunəli və abunəsiz fikstur, altı qaydanın hər biri üçün RPC-lər arası bərabərlik.
3. Üç tətbiqdə etiketlər: dövr yazılır («son 30 gün» / «bütün dövr»), «Əlavə yoxlayın · N cavab əsasında», dörd vəziyyət adı.
4. e2e: `e2e_sira2` genişlənir — eyni şagird üçün müəllim kartı, şagird ana ekranı və valideyn paneli eyni rəqəmi göstərir.
5. Canlı: db faylı + `canli_yoxla.sql` sətri, istifadəçi işlədir; sonra «canlıya at».

---

## Samir qərarı (01.12) və icra — db/942

Samir təsdiqlədi, GPT-nin cavabı gözlənilmir. Qərar:

1. **Test sayı** — fərqli testlər; təkrar cəhd ayrıca: «N test · M təkrar cəhd».
2. **Ortalama** — hər testin ilk cəhdi. Ən yaxşı nəticə testin öz sətrində/səhifəsində.
3. **Diaqnostika və gündəlik məşq** ortalamaya və test sayına düşmür, ayrıca blokda qalır.
4. **Zəif mövzu** — bütün ekranlarda: < 60 % və ≥ 6 cavab. Azdırsa: şagird və valideyn faizsiz «Əlavə yoxlayın · N cavab əsasında»; müəllim faizi cavab sayı ilə. `min_topic_answers` və `alert_weak_min` bir sabitdə.
5. **Abunəsiz hesab** — beta dövründə tarixçə kəsilmir, üç ekran bütün dövrü görür. Ödənişdən sonrakı qayda ayrıca qərardır.
6. **Tapşırıq vəziyyəti** — planlaşdırılıb (yalnız müəllim) / gözləyir / gecikib / edilib; müəllim, şagird, valideyn; yazılı tapşırıqlar daxil. Siqnallardakı «vaxtı çatmış» = «gecikib».

### Necə qurulub (bir qayda — bir funksiya)

| Qayda | Server | Kim oxuyur |
|---|---|---|
| 1–3 | `app.v_test_neticesi` (hər şagird+test üçün ilk təhvil verilmiş cəhd, diaqnostik test yox) → `app.m_test_xulase` (n/tests, repeats, avg, n30, avg30), `app.student_trend` | `rpc_student_tests.stats`, `rpc_student_report.summary/trend`, `rpc_parent_home.summary`, `rpc_class_report`, `rpc_class_students`, `rpc_groups_summary`, `rpc_home` (stats, top, alerts), `rpc_class_alerts`; tapşırıq sətrinin «orta»sı (`rpc_class_assignments`) da ilk cəhd |
| 4 | `app.weak_min_answers()` = 6; `alert_weak_min` və `min_topic_answers` onu qaytarır. `app.m_zeif_movzular(şagird, limit, faiz)` — əsaslılar əvvəl, az cavablıda faiz yalnız müəllimə | şagird ana ekranı, valideyn (eyni siyahı, eyni sıra); müəllim kartı (`topics` + `firm_answers`), Siqnallar/İcmal/#/zm (`alert_weak_min`) |
| 4 (ayrıca) | `app.diag_per_topic()` = 3 — diaqnostikanın «mövzuya 3 sual» quruluşu; zəif hökm həddi deyil | `app.diag_topics`, `rpc_diagnostic_options` |
| 5 | `app.beta_full_history()` = true (bir açar), `app.history_since(paid)` | `rpc_student_report`, `rpc_class_report`, `rpc_class_students`. Abunə **qapıları** (mövzu təhlili, gedişat, siqnallar) dəyişməyib |
| 6 | `app.tapsiriq_hali(açılır, son tarix, edilib)`; yazılı tapşırığın son tarixi gündür — `app.gun_sonu` (Bakı) | `rpc_student_tests`, `rpc_parent_home`, `rpc_student_homework`, `rpc_homework_list`, `rpc_class_assignments` (`hal`), `rpc_home.hw_alerts` |

Qoruyucu: `db/test/smoke_gostericiler.sql` — bir şagird (təkrar cəhd + diaqnostika, 3/5/6/10 cavablı mövzular, 3 test və 3 yazılı tapşırıq) üçün 10 RPC eyni rəqəmi qaytarmalıdır; abunəli və abunəsiz hesab. Yeni RPC eyni göstəricini qaytaranda bura əlavə olunur.

### Bilərəkdən toxunulmayanlar (açıq)

- **Ailə yolu (müəllimsiz) «Diqqət»** — `rpc_family_summary`: < 70 %, son 45 gün, gündəlik məşq cavabları daxil. Ayrı məhsul modelidir (mənimsəmə); bu qaydaya keçsinmi — ayrıca qərar.
- **Dərs məşqinin vəziyyəti** (`mesq_assignments`) — «Yazılı tapşırıqlar da daxildir» deyilib, məşq deyilməyib; dörd ad məşqə tətbiq olunmayıb.
- **Uyğunsuzluq 5, 6, 9, 10** (səhv dəftərində «gözləyir», gedişatın hədləri, siyahı limitləri, ardıcıl gün) — bu qərara daxil deyil. **8** (paylaşım kartı «dekabr») — kart indi «son 30 gün» / «bütün dövr» yazır.
