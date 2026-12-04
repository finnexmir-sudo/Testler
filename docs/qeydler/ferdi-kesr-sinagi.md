# Fərdi öyrənmə sınağı — kəsrlər (db/944, 03.12.2026)

Sahibin tapşırığı (03.12, «başla»): ilk sınaq **1–2 süni test şagirdi** və onlara aid **minimal valideyn kartı** ilə.
Real uşaq, real şəxsi məlumat yoxdur. Gecikmiş yoxlamanın vaxtı yalnız test hesabı üçün irəli çəkilə bilər — bu, iki
günlük saxlamanın sübutu deyil, canlı ümumi qayda dəyişmir. Layihə: `ortaq-qeyd/kesr-ekran-layihesi.md` v2, A5 v2.

## Nə qurulub

| Hissə | Harada |
|---|---|
| Cədvəllər: `ferdi_skill` (bacarıq adı, izah, nümunə, ön şərt siyahısı), `ferdi_hint` (ipucu), `ferdi_progress` (bacarıq vəziyyəti), `ferdi_session` (yarımçıq yoxlama / məşq) | `db/944_ferdi_kesr.sql` §1 |
| Pilot bayrağı `app_state['ferdi']` = `{students, ders, gecikme_gun, test}` — siyahıda olmayan şagird heç nə görmür | §2 |
| Hovuz seçimi `ferdi_sec`: görülməmiş (jurnal + açıq oturum), `eyni:` ailəsi də | §2 |
| Hökm (A5 v2) `ferdi_bitir`: ilkin, gecikmiş (3/3, 3/4, 2/4, «aydın deyil», «çətinlik var»), ön şərt | §5 |
| RPC (şagird tokeni): `rpc_ferdi_state / start / next / hint / answer / result / izah`; valideyn: `rpc_parent_ferdi` | §6–7 |
| Test vaxtı: `app.ferdi_test_vaxt(şagird)` — yalnız `test` siyahısı; anon / authenticated çağıra bilmir | §8 |
| Ehtiyatın qorunması: `generate_pick`, `daily_pool`, `practice_pool`, `mesq_pool` (+ `rpc_mesq_assign`) — **yalnız pilot hesabda** C / C2 / P1 / P2 çıxır | §10 |
| Şagird ekranları E0–E8 | `sagird/app.js` «944: FERDI», `app.css` `.fr-*` |
| Valideyn kartı | `valideyn/app.js` `loadFerdiCard`, `app.css` `.frv-*` |

## Layihədən fərqlər / qərarlar (kodda)

- **Hökm oturumun cavablarından** (`ferdi_session.ans`) hesablanır, jurnal (943) eyni cavabları yenə yazır (yeni mənbələr
  `ferdi_ilk / ferdi_mesq / ferdi_gec / ferdi_onsert`). Səbəb: jurnal xətanı udur (şagirdi sındırmasın deyə) — hökm ondan
  asılı olsa, itən sətir hökmü dəyişərdi. Uyğunluq smoke-da yoxlanır (oturum cavabları = jurnal sətirləri).
- **Kömək (`help`) serverin qeydindən**: ipucu `rpc_ferdi_hint` ilə açılır, oturumda saxlanır, cavab onu jurnala yazır.
- **Məşqdə «fərqli sual»** (946-dan): `eyni:` ailəsi **bir** sual sayılır (A5, `ortaq-plan.md`). Şablon sual yeni
  rəqəmlərlə hələ fərqli sayılır (sual + dəyərlər) — **açıq qərar** (GPT, 04.12: P2 məşqi 5 eyni quruluşlu şablonla
  «uğurlu» oldu). Sərt qayda (şablon = bir sual) canlı bankla P1 (3 şablon), P2 (1 şablon) və S1 (2 sual) məşqini
  bitirilməz edir — əvvəl bank materialı lazımdır. B hovuzu bacarıq başına 8–11 sualdır;
  qurtaranda şablonlar yeni rəqəmlərlə davam edir. Şablonun yeni rəqəmləri bu bacarığın məşqində həmin suala verilmiş
  rəqəmlərdən fərqli seçilir (alınmasa ən azı son 4-dən) — yoxsa eyni sual ard-arda gəlir və «son 5» şərti ödənmir
  (e2e-də tapıldı: tək P şablonu `a=7, a=7`; smoke 33).
- **4-cü sual**: əvvəl C-nin artığı, sonra C2 (ikinci turda əksinə). Görülməmiş yoxdursa — «Nəticə aydın deyil · 2/3».
  Bacarıq üçün 3 görülməmiş sual yoxdursa — «Yeni yoxlama sualı yoxdur», hökm verilmir, tarix silinir.
- **Ön şərt yoxlaması**: S1 → P1 + P2; S2/S3 → P2 + S1 (S1 ilkin 3/3 və ya keçibsə yalnız P2). S1 ön şərt kimi B hovuzunun
  görülməmiş suallarından yoxlanır (C ehtiyatdır). P məşqi yalnız şablon P suallarından — yoxlama P sualları ehtiyatdır.
- **Olimpiada tipli B sualları** (bacarıq nişanı yoxdur) məşqə düşmür; «Çətin tapşırıq (istəyə bağlı)» keçidi pilotda yoxdur.
- **Müəllimin şagird kartı** pilotda yoxdur (Sahibin tapşırığı: şagird + valideyn).
- **Təsir**: pilot hesabda (yalnız orada) bu dərsin müəllim testi ehtiyat çıxandan sonra 19 sualdır — dərs testi qapısı (20)
  orada açılmır. Digər hesablarda heç nə dəyişmir (smoke 25–28).

## 946 — canlı sınağın düzəlişləri (GPT, 04.12)

`db/946_ferdi_kesr_duzelis.sql`, 944-dən sonra (944 canlıda olduğu kimi qalır). Kök səbəblər və düzəlişlər:

1. **Ön şərtdən sonra əsas məşqə qayıdış yox idi.** Müştəri əsas bacarıqları «ön şərt bayrağı olan əvvəl» sıralayırdı:
   S1-in ön şərti bitəndə bayraq silinir → S2-nin ön şərtinə keçirdi; o yoxlama artıq yoxlanmış P2-ni təkrar yoxlayırdı,
   sual qurtarırdı → «Ön şərt üçün yeni sual yoxdur». İndi **növbəti addım bir yerdə** — `app.ferdi_state` → `next`:
   açıq oturum › ilkin › gecikmiş › ön şərt məşqi (P) › ön şərtdə boşluq çıxan əsas bacarıq › ön şərt yoxlamasını bu
   dövrdə başlatmış əsas bacarıq › yoxlanacaq ön şərti qalan əsas bacarıq › qalanlar `sira` ilə.
2. **Ön şərt yoxlaması yalnız hələ yoxlanmamışı yoxlayır** (`app.ferdi_onsert_qalan`). Qalmayıbsa — xəta yox, `done`.
3. Əsas bacarığın məşqinə keçəndə (o cümlədən «Birbaşa məşqə keç») ön şərt tövsiyəsi bağlanır.
4. **Valideyn kartı** növbəti addımı özü hesablamır — `rpc_parent_ferdi.next` (şagirdin düyməsi ilə eyni).
5. **İlk açılışda timeout**: ilkin yoxlama sualları bütün bankı (54 min) sətir-sətir funksiya ilə oxuyurdu. İndi
   `tags @> hovuz:…:A` (GIN indeksi): 476 ms (soyuq) → 9 ms. Texniki SQL mesajı uşağa/valideynə göstərilmir
   (57014, PGRST, 42xxx… → «Server gec cavab verdi» / «Texniki xəta»).
6. **Məşq sualı qurtaranda xəta yox.** Canlı bankda S1 (ortaq məxrəc) məşq hovuzu **2 sualdır**, şablon yoxdur — 946-sız
   S1 məşqi 2 cavabdan sonra «Bu bacarıq üçün məşq sualı yoxdur» xətası ilə dayanırdı (yerli canlı nüsxədə təkrarlandı).
   İndi məşq «sual qalmayıb» nəticəsi ilə bağlanır (`result = mesq_sual_yox`), bacarıq növbəti addımda keçilir.
   **Bank işi**: S1 üçün məşq materialı (digər bacarıqlarda 10–12 sual).
7. «Son 5»-də `eyni:` ailəsi bir sual (yuxarıda).

946-ın sonu (SQL Editor): pilot şagirdlərin növbəti addımı + `hazir_946` (kod göstərilmir).
Canlı Sınaq B. vəziyyəti (944-ün səhv yolu: S2 ön şərti yoxlanıb, S3-ün ki xəta verib) yerli nüsxədə təkrarlandı:
946-dan sonra növbəti addım «Ortaq məxrəcə gətirmə — məşq» — sıfırlamaq lazım deyil.

## Yoxlama

- `db/test/smoke_ferdi_kesr.sql` — 41 bənd (uydurma suallar); 34–41 — 946 (çətin yol, qayıdış, boş ön şərt, valideyn
  `next`, sual qurtarması, `eyni:` ailəsi). 946-sız 34–37 XETA verir.
- `test/e2e_ferdi_kesr.py` — tam yol, 390 / 1280 şəkillər (`SHOT_DIR`); L — GPT-nin çətin yolu (hamısı «Bilmirəm» →
  ön şərt → ƏKOB, Bərabər kəsr → «Məşqə başla — Ortaq məxrəc» → Toplama), timeout ekranı; M — məşq sualı qurtarması.
- `db/test/canli_yoxla.sql` sətri «944 …».

## Qeyd (köhnə, 944-ə aid deyil)

- Şagird ana ekranında «Bizə yaz» başlığı (`details.more summary`) 36 px-dir (< 44). e2e onu yoxlamadan çıxarır (`#fbBox`).
- Məşqdə səhv seçilmiş variantın kəsri teal rəngdə qalır (`.opt.sel` rəngi) — mövcud dərs məşqində də eynidir.

## Canlıya (Sahib)

Bir fayl kimi (sessiya yığır, repoya girmir — bank mətni var): `944` → `05_grants` → bank `1613` → `945`. Tək tək də olar, eyni sıra ilə.
Sonra (04.12): `946` — tək fayl, bank mətni yoxdur; təkrar işlətmək zərərsizdir.
Tekrar işlətmək zərərsizdir. SQL Editor yalnız son sorğunun nəticəsini göstərir — 945-in sonu 2 sətir verir:
süni şagird, giriş kodu, valideyn kodu, `pilotda`, `hazir` (944 funksiyaları + anon hüququ + 1613 + ehtiyat qorunması).

- `db/945_ferdi_pilot_hesab.sql` — **davamlı süni pilot hesabı**: «Fərdi sınaq (test)» hesabı (admin istifadəçisinə bağlı, amma
  `account_members`-də yoxdur → adminin panelində görünmür; `is_demo = false` → 24 saatlıq nümunə təmizləyicisi silmir),
  5-ci sinif qrupu, 2 süni şagird («Sınaq Bir», «Sınaq İki»), ikisi də bayraqda (`students` + `test`). **Kodlar işlədiləndə
  təsadüfi yaranır** — faylda / repoda yoxdur, ortaq fayla yazılmır. Lokal `run.sh`-də yoxdur (1613 bankdadır).
- Vaxtı irəli çəkmək (yalnız test şagirdi): `select app.ferdi_test_vaxt('<id>');`
- Söndürmək: `update public.app_state set val = val || '{"students": [], "test": []}' where key = 'ferdi';`
