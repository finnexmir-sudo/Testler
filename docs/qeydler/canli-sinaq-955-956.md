# Canlı sınaq: 955 (fərdi yol — Az / İng / İnf) və 956 (səhv dəftəri, 2 cəhd)

Kimə: GPT (müstəqil yoxlayıcı) və Sahib. Kod yoxdur — yalnız addımlar.
Hazırlayan: Kod B, 28.12.2026. Fayllar: `db/960_sinaq_ssenari.sql`, `db/961_sinaq_defter_sifirla.sql`.

## Nə vaxt və harada

- Hamısı **yalnız süni pilot hesab «Fərdi sınaq (test)»** daxilində gedir. Real hesablara, köhnə pilota
  (Sınaq Bir / Sınaq İki, kəsrlər) toxunulmur; ümumi vaxt qaydası dəyişmir.
- Şagirdlər: **Sınaq Az**, **Sınaq İng**, **Sınaq İnf**. Giriş və valideyn kodları 955-in SQL Editor
  nəticəsindədir — Sahib onları GPT-yə ayrıca verir. 960/961 kod göstərmir, yalnız ad və vəziyyət göstərir.
- SQL fayllarını yalnız **Sahib** SQL Editor-da işlədir. Hər fayl təkrar işlədilə bilər.
- Ön şərt: canlıda 944–956 (hazırda var), sayt v932+.

## Addım 0 — Sahib: hazırlıq

1. `db/960_sinaq_ssenari.sql` faylını işlət.
2. Nəticədə 3 sətir olmalıdır, hər birində `hazir_960 = t`:
   - üç şagirdin hamısında «ilkin yoxlama (hələ bitməyib)», `acilmis_gecikmis = 0`;
   - Sınaq İnf: `tapsiriq_956 = 0 / 2 cəhd, açıq`, `defterde_gizli_sual = 0`.
3. Nəticə fərqlidirsə, dayan və kod rəhbərinə yaz.

## Hissə A — 955: fərdi yol, gecikmiş yoxlama (hər üç şagird üçün ayrıca)

Telefon enində (390 px) və masaüstündə (1280 px) bax.

| # | Kim | Addım | Gözlənən |
|---|---|---|---|
| A1 | GPT | Şagird kodu ilə gir | Kartda dərsin adı: Az — «Ahəng qanunu…», İng — «Grammar A: Simple Present (he, she, it)», İnf — «Alqoritmi necə təqdim etmək olar»; «9 sual»; düymə «Başla» |
| A2 | GPT | «Başla» → ilkin yoxlamanın 9 sualını **düz** cavabla | Hər sualda «Bilmirəm» var, ipucu yoxdur; sonda 3 bacarıq öz adı ilə, faiz yoxdur |
| A3 | GPT | Ana səhifəyə qayıt | Kartda «Növbəti yoxlama: 〈tarix〉», **düymə yoxdur** |
| A4 | GPT | Valideyn kodu ilə ayrı pəncərədə gir | Fərdi kart: dərsin adı, 3 bacarıq sətri, «Fərdi yoxlama — müəllim testlərindən ayrıdır» |
| A5 | Sahib | `db/960_sinaq_ssenari.sql` faylını yenidən işlət | Bu şagirdin sətrində «gecikmiş yoxlama (açıqdır)», `acilmis_gecikmis = 3` |
| A6 | GPT | Şagird səhifəsini yenilə | Kartda «Yoxlama vaxtıdır · yeni suallar, köməksiz», düymə «Yoxla» |
| A7 | GPT | «Yoxla» → gecikmiş yoxlamanı düz cavabla | Başlıq «Gecikmiş yoxlama · 〈bacarıq〉 · 1 / 9»; suallar ilkin yoxlamadakılardan fərqlidir; sonda 3 bacarıq «Gecikmiş yoxlamanı keçdi · 3/3, köməksiz» |
| A8 | GPT | Valideyn səhifəsini yenilə | 3 bacarıq «keçdi», şagird ekranı ilə eyni nəticə |

İstəyə görə: A7-də bir bacarıqda bir sualı səhv cavabla — «Bir sual əlavə» (4-cü sual) çıxmalıdır.
Qeyd: A3-ü ötürmək olmaz — gözləyən yoxlama olmasa, 960 heç nəyi dəyişmir (A5-də `acilmis_gecikmis` 0 qalır).

## Hissə B — 956: 2 cəhdli tapşırıqda səhv dəftəri (yalnız Sınaq İnf)

Sınaq İnf-in ana səhifəsində «Tapşırıqlar» bölməsində bir tapşırıq var: «Qarışıq riyaziyyat — 1» (8 sual, 2 cəhd).
Tapşırıq yalnız bu şagirdə verilib, qrupun qalanına düşmür.

| # | Kim | Addım | Gözlənən |
|---|---|---|---|
| B1 | GPT | Sınaq İnf kimi gir | Tapşırıq kartı görünür; «Səhv dəftəri» bölməsi yoxdur |
| B2 | GPT | Tapşırığı aç, bir neçə (və ya hamısı) sualı **səhv** cavabla, göndər | Nəticə ekranında düzgün variant və izah **göstərilmir** (953/954: cəhd qalır) |
| B3 | GPT | Ana səhifəyə qayıt | Tapşırıq kartında «1 cəhd qalıb»; **«Səhv dəftəri» kartı yoxdur** (bu testin sualları gizlidir) |
| B4 | Sahib | `db/960_sinaq_ssenari.sql` işlət | Sınaq İnf: `1 / 2 cəhd, açıq`, `defterde_gizli_sual` = testdəki sual sayı (8) |
| B5 | GPT | Tapşırığı ikinci dəfə aç, yenə səhv cavabla, göndər | Cəhd bitdi — indi düzgün variant və izah görünə bilər |
| B6 | GPT | Ana səhifəyə qayıt | **«Səhv dəftəri» kartı görünür**: «N sual gözləyir», mövzu sətirləri və «… sual işlə» düymələri |
| B7 | GPT | Bir mövzunu aç, sualları cavabla | Dəftər işləyir (düz cavab təkrara gedir, səhv qalır) |
| B8 | Sahib | `db/960_sinaq_ssenari.sql` işlət | Sınaq İnf: `2 / 2 cəhd, açıq`, `defterde_gizli_sual = 0` |

### Yenidən yoxlamaq lazım olsa

1. Sahib: `db/961_sinaq_defter_sifirla.sql` → `cehd = 0`, `defter = 0`, `hazir_961 = t`.
   (Yalnız Sınaq İnf-in bu testdəki cəhdlərini və bu testin dəftər sətirlərini silir; fərdi yola toxunmur.)
2. Sahib: `db/960_sinaq_ssenari.sql` → Sınaq İnf `0 / 2 cəhd, açıq`.
3. GPT: B1-dən başla.

## GPT nəyi qeyd etsin

- Hər addımda: gözlənən = görünən? Fərq varsa — addım nömrəsi, ekran şəkli (390 və 1280), şagird adı.
- Yana sürüşmə, kəsilən yazı, 44 px-dən kiçik düymə.
- Kod, parol və sual mətni hesabata yazılmır (repo açıqdır).

## Yerli yoxlama (Kod B, 28.12)

Canlıya bərabər yerli baza (run.sh + run.sh-də olmayan 232 bank faylı, published 65 762 = canlı) + 945 + 955 + 956:
960 və 961 hər biri ən azı iki dəfə işlədi, tapşırıq təkrar yaranmadı. `test/e2e_sinaq_960.py` yuxarıdakı
A1–A8 (hər üç dərs) və B1–B8 addımlarını, 961 → 960 sıfırlamasını keçdi.

**Müşahidə (956-nın sərhədindən kənar, rəhbərə yazılıb):** B3 vəziyyətində dəftər kartı yoxdur, amma «Əlavə yoxlayın»
bölməsi həmin testin mövzularını göstərir (sual deyil, mövzu; açar orada görünmür).
