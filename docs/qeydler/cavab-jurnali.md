# Ortaq cavab jurnalı — layihə (02.12.2026, rəylərdən sonra v2)

Sahib qərarı (02.12, «keçək»): sıra 2 — ortaq cavab jurnalı, **əvvəl layihə, sonra tətbiq və yoxlama**.
Şərtlər (ortaq plan, GPT və bank rəyi ilə razılaşdırılıb): yalnız əlavə yazılır; bir yazı funksiyası; unikal mənbə
açarı (eyni cavab iki dəfə düşmür); cəhd və göstərilən kömək məlumatı; 942 test göstəriciləri dəyişmir; köhnə
tarixçə köçürülmür və təxminlə doldurulmur. **Bu sənəd layihədir — kod yazılmayıb.**

## 1. Bu gün cavab harada yazılır (yoxlanıb, 02.12, kod budağı)

| Yol | RPC | Harada saxlanır | Bir cavab = bir sətir? | Mənbə açarı (təbii) |
|---|---|---|---|---|
| Test (diaqnostika daxil) | `rpc_submit_attempt`, nümunə üçün `app.demo_attempt` | `attempt_answers` (+ trigger `trg_mistake` → səhv dəftəri) | bəli | `attempt_answers.id` |
| Gündəlik paket | `rpc_student_daily_answer` | `daily_packs.answers` (jsonb massiv); ailə uşağında + `topic_events` | massiv elementi | şagird + gün + sual (`daily_packs` açarı `student_id, day`) |
| Mövzu məşqi | `rpc_student_practice_answer` | `practice` — yalnız cəm (`answered`, `correct`, `seen`) | **yox** — cavab itir | şagird + sual + göstərilmə vaxtı (`practice.cur->>'at'`) |
| Səhv dəftəri | `rpc_student_mistake_answer` | yalnız vəziyyət (`mistakes`: open/review/closed) | **yox** — cavab itir | şagird + sual + dəftər mərhələsi (`mistakes.last_at` cavabdan əvvəl) |
| Dərs məşqi | `rpc_student_mesq_answer` | `mesq_answers` | bəli | `assignment_id, student_id, question_id` (PK) |

Hər yolda sual **bir dəfə** cavablanır — təkrar göndərişi RPC özü rədd edir («artıq cavablanıb»). Heç bir yolda
cavabdan **əvvəl** kömək göstərilmir: düz cavab və izah cavabdan sonra çıxır. Yəni bu gün yazılan hər cavab
«köməksiz»dir; ipucu (Sahib qərarı: kəsrlər dərsində 6 + 4) gələndə kömək sahəsi dolacaq.

## 2. Cədvəl (təklif)

`public.answer_log` — yalnız əlavə (insert); yeniləmə və silmə yoxdur (şagird silinəndə cascade).

| Sahə | Tip | Məna |
|---|---|---|
| `id` | bigserial | |
| `student_id` | uuid not null → `students` on delete cascade | |
| `question_id` | uuid not null | |
| `topic_id` | uuid | sualın fəsli (cavab anında `questions.topic_id`) |
| `ders` | text | sualın `ders:` nişanı (birinci); yoxdursa null |
| `skills` | text[] | sualın bacarıq nişanları (`bac:` prefiksi — bank sonra əlavə edir; indi boş) |
| `eyni` | text[] | sualın «eyni ailə» qrupu (`eyni:` nişanı, bank 1611). Fərqli sual ID-si, amma eyni quruluş — «yeni vəziyyət» sayılmır (GPT, 02.12). «Əvvəl görülüb» iki ayrı sual: eyni sual (`try_no`) və eyni ailə (`eyni` üzrə) |
| `src` | text not null | `test`, `diag`, `gundelik`, `mesq` (mövzu məşqi), `ders_mesq`, `sehv` (səhv dəftəri), `tekrar` (gündəlik paketin təkrar slotu) |
| `ref` | text not null | mənbə açarı (1-ci cədvəldəki sütun) — `unique (src, ref)` |
| `ok` | boolean | null = «Bilmirəm» / cavabsız |
| `help` | smallint (null ola bilər, default YOXDUR) | cavabdan ƏVVƏL göstərilən kömək: 0 yox, 1 ipucu-1, 2 ipucu-2, 3 izah / həll, 4 düz cavab göstərilib. **null = bilinmir** — bilinməyən hal «köməksiz» yazılmır (GPT). İndiki 5 yolda kömək cavabdan sonra gəlir → açıq 0 yazılır |
| `try_no` | smallint not null | bu şagirdin bu suala neçənci cavabı (jurnal + köhnə mənbələr, bax §4) |
| `first_seen` | boolean not null | `try_no = 1`. İndiki bütün yollarda cavabdan sonra düz cavab/izah göstərilir — yəni əvvəl görülmüş sualın növbəti cavabı «həllini görüb» sayılır, köməksiz təsdiqə **yeni sual** kimi düşmür (GPT) |
| `seconds`, `sure` | int, boolean | yalnız test yolunda (bu gün `attempt_answers`-də var). `sure` (əminlik) kömək DEYİL: «əmin deyiləm» ilə düz cavab sübutdan çıxarılmır, əlavə yoxlama siqnalıdır (GPT + claude.ai, A5) |
| `params` | jsonb | şablon sualın dəyərləri (dərs məşqi, mövzu məşqi) — «eyni sual» yox, «eyni şablon» ayırd edilsin |
| `class_id` | uuid | cavab anında şagirdin qrupu (müəllimə qoşulma modeli üçün, A6) |
| `demo` | boolean not null | cavab anında hesab nümunə hesabdırmı (`accounts.is_demo`) — nümunə cavabları saxlanır, real statistikadan bu sahə ilə çıxarılır (GPT) |
| `at` | timestamptz not null default now() | |

İndekslər: `(student_id, at)`, `(student_id, question_id)`, `(student_id, ders)`.
Hüquq: cədvəl `05_grants`-da heç kimə açılmır; yalnız `security definer` funksiyalar yazır və oxuyur.

## 3a. Tətbiq (db/943, 02.12) — layihədən fərqlər

- **Bir yazı funksiyası toplu işləyir:** `app.answer_log_put(jsonb massiv)`. Tək cavab (4 RPC) `app.answer_log_write(...)`
  ilə bir elementli massiv kimi ona gedir; test trigger-i **əmr səviyyəlidir** (`referencing new table`) — bir əmrin
  bütün cavabları bir massivdə. Yazan funksiya yenə birdir.
- **Nümunə hesab qurulması:** `app.demo_build` cavabları bir-bir yazır (1 745 cavab). Sətir-sətir jurnal qurulmanı
  0,31 → 1,2–2,0 san yavaşladırdı. İndi qurulma boyu trigger gözləyir (`app.answer_log_defer`, tranzaksiya daxili),
  sonda bütün cavablar eyni funksiyaya bir dəfə ötürülür: 0,31 → 0,41 san (yerli ölçmə).
- **Cəhd sayı** hər (şagird, sual) üçün indeksli alt sorğu ilə (attempts → attempt_answers), bütün cədvəl skan olunmur.
- Jurnalın başlama anı `app_state['answer_log'].start` — köhnə mənbələrdən yalnız bundan əvvəlki cavablar sayılır.

## 3. Bir yazı funksiyası (layihə)

`app.answer_log_write(student, question, src, ref, ok, help default 0, seconds, sure, params)`:
- `topic_id`, `ders`, `skills` sualdan, `class_id` şagirddən özü götürür (çağıran ötürmür — səhv ötürülə bilməz);
- `insert … on conflict (src, ref) do nothing` — eyni cavab ikinci dəfə düşmür;
- jurnal yazılmasa (xəta) — **cavab rədd olunmur**: yazı `begin … exception` blokundadır, xəta sayğacı ayrıca
  kiçik cədvələ (`app_state`-də açar və ya yeni `answer_log_errors`) düşür, şagirdin cavabı keçir. Bazada hazır xəta
  jurnalı yoxdur (yoxlanıb). Səbəb: jurnal köməkçidir, şagird yolunu sındırmamalıdır. **İtki səssiz qalmır:**
  xəta cədvəlində mənbə, açar və xəta mətni saxlanır; canlı tutuşdurma sorğusu (§5) mənbə cədvəlinin sayını
  jurnalla müqayisə edir — fərq varsa görünür (GPT).

Çağırış yerləri: test — `attempt_answers` üzərində ikinci trigger (`trg_mistake` kimi; `rpc_submit_attempt` və
`demo_attempt` dəyişmir); qalan 4 yol — RPC-nin içində, mövcud yazıdan dərhal sonra bir sətir.
`topic_events` / `app.mastery_note` toxunulmur (ailə mənimsəməsi indiki kimi işləyir; sonra jurnaldan oxumağa keçir).

## 4. Cəhd sayı — köhnə tarixçəni doldurmadan

Jurnal boş başlayır, köhnə cavablar ora **köçürülmür**. Amma `try_no` yazılan anda köhnə mənbələrə **baxır**
(oxuyur, yazmır): `attempt_answers`-də bu sual neçə dəfə, `mistakes`-də sətir varmı, `practice.seen`-də varmı,
`mesq_answers`-də varmı, üstəgəl jurnalın özü. Beləliklə «bu sualı əvvəl görüb» düz olur, köhnə cavab isə uydurulmur.
Məhdudiyyət (açıq yazılır): gündəlik paketin köhnə cavabları (jsonb) və mövzu məşqinin köhnə cavabları `try_no`-da
dəqiq sayılmır — `practice.seen` yalnız «görüb» deyir, neçə dəfə yox. Ona görə köhnə tarixçəli suallarda `try_no` ≥ 2
«ən azı» mənasındadır.

## 5. Yoxlama (tətbiqdən əvvəl, yerli)

`smoke_cavab_jurnali.sql`:
1. Hər yol bir cavab → jurnalda **düz bir** sətir; yalnız say yox, **məzmun** da tutuşdurulur: sual, `ok`, `src`, `ref`,
   `help`, `sure`, `params` mənbə cədvəlindəki dəyərlə eyni (GPT); test yolunda 10 cavab → 10 sətir.
2. Təkrar göndəriş (RPC rədd edir) → yeni sətir yoxdur; eyni `ref` ilə ikinci yazı → `on conflict`, yeni sətir yoxdur.
3. İtən yoxdur: bir şagird bütün 5 yolu keçir → hər mənbənin sayı jurnaldakı sayla eynidir (mənbə uyğunluğu).
4. `try_no` / `first_seen`: eyni sual testdə, sonra səhv dəftərində → 1, sonra 2; köhnə `attempt_answers` cavabı olan sual → ilk jurnal yazısında 2.
5. Jurnal xətası cavabı sındırmır (yazı funksiyası məcburi xəta ilə) — cavab keçir, xəta jurnalda.
6. 942 dəyişmir: `smoke_gostericiler` olduğu kimi keçir; tam smoke və e2e dəstləri.
7. Hüquq: `anon` / `authenticated` cədvəli birbaşa oxuya və yaza bilmir.

Canlıda (Sahib SQL-i işlədəndən sonra): `canli_yoxla.sql` sətri + bir uyğunluq sorğusu — tətbiq vaxtından sonrakı
`attempt_answers` və `mesq_answers` sayı jurnaldakı `test`/`diag` və `ders_mesq` sayı ilə eynidir.

## 6. Nə dəyişmir

942 göstəriciləri (`app.v_test_neticesi`, `app.m_movzu_neticesi`) — yalnız testləri oxumağa davam edir; şagird, müəllim,
valideyn ekranları; mövcud RPC-lərin cavabı (yeni sahə qaytarılmır); ailə mənimsəməsi; səhv dəftərinin qaydası.

## 7. Açıq (Sahib / ortaq qərar)

- `ders_mesq` və `mesq` cavabları da sonra bacarıq hökmünə (A5) girəcək, amma **test göstəricilərinə qarışmır** (ortaq plan).
- Nümunə (demo) hesabların cavabları: yazılır, `demo` sahəsi ilə işarələnir və real statistikadan çıxarılır (GPT rəyi ilə; Sahib təsdiqi gözlənilir).
- Fayl nömrəsi: `db/943_cavab_jurnali.sql`; canlıya Sahib işlədir, sonra `05_grants.sql`.
