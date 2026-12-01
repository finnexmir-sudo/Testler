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

(aşağıda — inventar hazırlanır)
