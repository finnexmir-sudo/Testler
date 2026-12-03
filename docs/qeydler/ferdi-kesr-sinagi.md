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
- **Məşqdə «fərqli sual»**: şablon sual yeni rəqəmlərlə fərqli sayılır (sual + dəyərlər). B hovuzu bacarıq başına 8–11 sualdır;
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

## Yoxlama

- `db/test/smoke_ferdi_kesr.sql` — 33 bənd (uydurma suallar).
- `test/e2e_ferdi_kesr.py` — tam yol, 390 / 1280 şəkillər (`SHOT_DIR`).
- `db/test/canli_yoxla.sql` sətri «944 …».

## Qeyd (köhnə, 944-ə aid deyil)

- Şagird ana ekranında «Bizə yaz» başlığı (`details.more summary`) 36 px-dir (< 44). e2e onu yoxlamadan çıxarır (`#fbBox`).
- Məşqdə səhv seçilmiş variantın kəsri teal rəngdə qalır (`.opt.sel` rəngi) — mövcud dərs məşqində də eynidir.

## Canlıya (Sahib)

1. SQL Editor: `db/944_ferdi_kesr.sql`, sonra `db/05_grants.sql`. `canli_yoxla.sql` → «944» sətri `true`.
2. Bank faylı (sual bankı sessiyası): `ferdi_skill` + `ferdi_hint` doldurulması (`plan/ferdi/kesr_metn.json`-dan).
   Doldurulmayana qədər pilot bayrağı olsa belə heç kim kartı görmür (`ferdi_ders` bacarıq tələb edir).
3. Müəllim panelində süni test qrupu və 1–2 süni şagird; id-lərini bayrağa yazmaq:
   `update public.app_state set val = val || jsonb_build_object('students', jsonb_build_array('<id1>', '<id2>'), 'test', jsonb_build_array('<id1>', '<id2>')) where key = 'ferdi';`
4. Vaxtı irəli çəkmək (yalnız test şagirdi): `select app.ferdi_test_vaxt('<id>');`
5. Söndürmək: `update public.app_state set val = val || '{"students": []}' where key = 'ferdi';`
