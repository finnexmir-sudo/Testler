# Məşq standartı v1 — işçi versiya: kod tələbləri (fərdi dərs paketi)

**Vəziyyət:** işçi versiya (2026-12-28, kod sessiyası «Kod A»). Tam təsdiqlənməyib — bank rəhbəri öz standartına birləşdirəcək; **canlı qəbul açıq qalır** (canlı bazada heç nə işlədilməyib).
Mənbə: mühərrik `db/944`–`950`, `955` (bu sənəd mühərriki dəyişmir — onun paketdən nə gözlədiyini yazır).
Qəbul alətləri: `db/test/ferdi_paket_qebul.sql` (bazada, dinamik) · `test/ferdi_paket_yoxla.py` (statik, SQL-siz).

Sözlər: **XƏTA** — mühərrik paketlə işləmir və ya qayda pozulur (canlıya verilmir). **QEYD** — mühərrik işləyir, amma standartdan aşağıdır və ya material heç vaxt verilmir (rəhbər qərar verir).

---

## 1. Paketin bazadakı izi (yeni DB sahəsi yoxdur)

| Yer | Nə | Kim yazır |
|---|---|---|
| `questions.tags` | `bac:<kod>`, `eyni:<ailə>`, `hovuz:<ders>:<X>` (+ adi `ders:<slug>`) | bank nişan faylı |
| `questions.status` | `published` və ya `mesq` | bank sual faylı |
| `ferdi_skill` | dərsin bacarıqları (əsas + ön şərt), ad, izah, nümunə, `onsert` | bank mətn faylı (qəlib 1613) |
| `ferdi_hint` | ipucu pillələri | bank mətn faylı |
| `app_state['ferdi']` | pilot: `students`, `test`, `sagird_ders` | kod / Sahib (`app.ferdi_sagird_ders`) |

## 2. Nişan formatları

- **`bac:<kod>`** — sualın yoxladığı bacarıq. Kod `ferdi_skill.bac` ilə eynidir (orada `bac:` prefiksi YOXDUR). Format: `<fənn><sinif>-<ad>` (`az5-ahenk-tabe`, `inf4-budaqlanma`). Sualda bir neçə `bac:` ola bilər — mühərrik əsas bacarıqları `sira` ilə yoxlayır, ilk uyğun gələn götürülür.
- **`hovuz:<ders>:<X>`** — `<ders>` = dərsin `topics.slug`-ı, `X ∈ {A, B, C, C2, P1, P2}`. Sualda **bu dərsin yalnız bir** `hovuz:` nişanı (mühərrik `limit 1` oxuyur — iki nişan gizli seçim verir). Başqa dərsin nişanı eyni sualda ola bilər.
- **`eyni:<ailə>`** — mahiyyətcə eyni suallar. Nişansız sual = öz ailəsi. Mühərrik ailəni hər yerdə bir sual sayır: «son 5»-də fərqli sual, gecikmiş yoxlamada «görülməmiş» (görülmüş ailə bütün mənbələrdən — jurnal, açıq oturum — çıxır).

| Hovuz | Mühərrikdə nə edir | Status |
|---|---|---|
| A | ilkin yoxlama — **bütün** A sualları verilir (seçim yox), köməksiz | published / mesq |
| B | əsas bacarığın məşqi (ipucu, izah), ailə növbəsi ilə | published / mesq |
| C, C2 | gecikmiş yoxlama: 1-ci raund C→C2, sonrakı C2→C; hər bacarığa 3 sual (+2/3 olsa 4-cü) | published / mesq (yeni ehtiyat `mesq`) |
| P1, P2 | ön şərt: **yoxlama** yalnız `published`, **məşq** yalnız `mesq` | yoxlama `published`, məşq `mesq` |

Ön şərt əsas bacarıqdırsa (`onsert`-də başqa əsasın kodu), onun yoxlaması həmin bacarığın **B**-sindən gəlir.

## 3. `ferdi_skill` və `ferdi_hint`

- Dərsdə **1–3 əsas** bacarıq (`rol = 'esas'`, `sira` 1..N, boşluqsuz); `ad`, `izah`, `numune` boş deyil (E3 ekranı, `rpc_ferdi_izah`).
  **01.01 (bankın sualına cavab):** mühərrik və ekranlar bacarıq sayından asılı deyil — hamısı əsas bacarıqların siyahısını gəzir; «3» yalnız bacarıq başına sual sayıdır (3 sual, 2/3-də 4-cü). Şagird kartı və valideyn kartındakı bərkidilmiş «9 sual» mətni 3 × N oldu. Yerli sınaq: bankın 5 ədəd 2 bacarıqlı dərsi (AZ5 1–3, İNF5 1, 3) tam dövrə keçdi, süni 1 bacarıqlı dərs də keçdi. Hökm hədləri dəyişmədi.
  Ön şərti olmayan dərs (heç bir əsasın `onsert`-i yoxdur) xəta deyil — ön şərt yolu tətbiq olunmur (QEYD).
- Ön şərt sətri `rol = 'onsert'`, `ad` boş deyil (`izah`/`numune` null ola bilər). Hər ön şərt ən azı bir əsasın `onsert` massivindədir (yoxsa istifadəsizdir — QEYD).
- `onsert` massivindəki hər kod bu dərsin `ferdi_skill`-ində var (sıra = yoxlama sırası).
- `ferdi_hint`: dərsin **hər bacarığına** (ön şərt daxil) pillə 1 və 2, boş deyil, ən çoxu 3. Pillə 1 — istiqamət, pillə 2 — bir addım; cavabı və ya rəqəmi demir.
- **Diqqət:** `ferdi_hint`-in açarı yalnız `bac`-dır (dərs yoxdur). Bacarıq kodu iki dərsdə işlənirsə ipucu ortaqdır — ikisinə də uyğun yazılmalıdır (alət QEYD verir).

## 4. Minimum saylar (bacarıq başına; ailə ilə sayılır)

| Hovuz | Mühərrik minimumu (XƏTA) | Standart (QEYD) | Niyə |
|---|---|---|---|
| A | **tam 3 sual, 3 ailə** hər əsasda (dərsdə 3 × N: 9 / 6 / 3) | — | ilkin yoxlama bütün A-nı verir; 3/3, 2/3, 0–1/3 hökmü 3 sual üzərində qurulub |
| B | **≥ 4 ailə** | ≥ 7 ailə | uğur: son 5 cavabda ≥ 4 düz, **≥ 4 fərqli ailə**, ≥ 3 köməksiz; 4-dən az ailə — uğur mümkün deyil (`mesq_sual_yox`) |
| C + C2 | **≥ 3 ailə** (bir raund) | C ≥ 3, C2 ≥ 5 ailə | raund 3 sual (+4-cü); ikinci raund və «yenidən» üçün ehtiyat |
| P yoxlama (`published`) | **≥ 1** | ≥ 3 | yoxlama ön şərt başına 3-ə qədər götürür |
| P məşq (`mesq`) | **≥ 4 ailə** | ≥ 7 ailə | B ilə eyni dayanma qaydası |

Qaydalar material azlığına görə yumşaldılmır: mühərrik minimumu ödənmirsə paket canlıya getmir.

## 5. Ailə təcridi və sual keyfiyyəti

- Bir ailə **B, C, C2-dən yalnız birində**; **A ilə C/C2 kəsişmir** (A ∩ B icazəlidir — ilkin məşqdən əvvəldir). Pozuntu = XƏTA (gecikmiş yoxlama görülmüş ailəni atır, ehtiyat gizlicə azalır).
- Hovuz sualı: `kind = 'single'`, ≥ 2 variant, **tam 1 düz**, `explanation` boş deyil (məşqdə cavabdan sonra göstərilir). `archived`/`draft` və ya `single` olmayan sual seçilmir — saylara girmir (QEYD).
- `bac:`-ı dərsin bacarıqlarından olmayan hovuz sualı **heç vaxt verilmir** (ölü material, QEYD). Mühərrikdə «istəyə bağlı sonluq» kimi imkan yoxdur.
- Şəkil/səs istinadı varsa fayl Testler-də mövcud olmalıdır (indiki 4 dərsdə istinad yoxdur).

## 6. Ehtiyatın qorunması

Pilot hesabında (`app.ferdi_ehtiyat(hesab)`) dərsin `C`, `C2`, `P1`, `P2` nişanlı sualları `generate_pick`, `daily_pool`, `practice_pool`, `mesq_pool` tərəfindən **seçilmir**; başqa hesablarda seçim dəyişmir. Paketdən tələb: ehtiyat sualı mütləq bu 4 nişandan biri ilə işarələnsin (nişansız ehtiyat qorunmur). Yeni ehtiyat sualı `mesq` statusda yazılır (adi testə düşmür).

## 7. Qəbul addımları (canlıya verməzdən əvvəl, yerli surətdə)

1. **Statik:** `python3 test/ferdi_paket_yoxla.py --ders <slug>` (bank `db/` fayllarından; status təxminidir) → XƏTA 0.
2. **Baza:** canlıya bərabər yerli surət — `db/run.sh` + run.sh-də olmayan bank faylları (`sort -V`), sonra 945 (saxta admin lazımdır), 955, 956.
3. **Dinamik:** `psql -d <baza> -v ders=<slug> -f db/test/ferdi_paket_qebul.sql` → «HAMISI KECDI». Alət öz müvəqqəti hesabını, qrupunu və iki süni şagirdi yaradır (`app.ferdi_sagird_ders`), sonda **rollback** edir. Dövrə: ilkin (3 × N A; s1 3/3, s2 2/3, s3 Bilmirəm — olan bacarıqlar) → ön şərt yoxlaması → məşq (B / P məşq, ipucu 2 pillə, izah) → gecikmiş (C/C2, görülməmiş sual və ailə) → N bacarıq keçdi → valideyn kartı → jurnal → ehtiyat (pilot hesabda seçim yollarına düşmür, pilotsuzda düşür). İkinci şagird: ilkin hamısı «Bilmirəm» → ön şərt səhv → ön şərt məşqi (dərsdə ön şərt yoxdursa QEYD).
   Statik yoxlayıcı (01.01): `with d (ext, t, p)` və `with d (ext, b, h)` nişan formalarını da oxuyur — hər `update` özündən əvvəlki bloku işlədir.
4. Regressiya: `ferdi_ders_qebul.sql`, `smoke_ferdi_kesr`, `smoke_ferdi_cox_ders` yaşıl.
5. Canlı: bank faylları → Sahib işlədir → `app.ferdi_sagird_ders(<süni şagird>, <slug>)` → GPT/e2e ekran yoxlaması. **Bu addım bu sənədlə təsdiqlənmir.**

## 8. Baza xətti (2026-12-28, yerli, published 65 762)

| Dərs | Statik | Dinamik | QEYD |
|---|---|---|---|
| `riy-5-adi-kesrler-mexrecleri-muxtelif` | XƏTA 0 | keçdi | 9 B sualı `bac:`-sız (ölü): `riy5mesq-kmexrec#006, #011, #031–#037`; S2 C2 = 3 ailə (< 5) |
| `az-5-soz-qurulusu-ahenk` | XƏTA 0 | keçdi | K13: 1 ipucu–variant təsadüfü |
| `ing-5-school-present-he-she` | XƏTA 0 | keçdi | K13: 8 təsadüf |
| `inf-5-alqoritm-nece-teqdim` | XƏTA 0 | keçdi | B 6 ailə (< 7) hər üç əsasda; K13: 12 təsadüf |

K13 = ipucu mətnində həmin bacarığın sualının düz variantı (≥ 4 hərf) sözbəsöz var — ipucu cavabı aça bilər; mexaniki siqnaldır, rəyçi baxır.

## Açıq qalanlar

- Canlı qəbul (yeni paket canlıda + ekran) — açıq.
- «İstəyə bağlı sonluq» (olimpiada B) mühərrikdə yoxdur — ya `bac:` verilir (adi B olur), ya hovuzdan çıxır: bank qərarı.
- Statusun statik təyini təxminidir (`mesq-` açarı və ya faylda `'mesq'`); dəqiq ölçü bazadadır (K11, D3, D4, D12).
