#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Ferdi oyrenme sinagi — kesrler axini (db/944), uçdan-uca.  Suallar UYDURMADIR (bank metni deyil).

  A  Pilotda olmayan şagirddə kart yoxdur
  B  Pilot şagird: ana ekranda «Özünü yoxla · 9 sual» kartı, «Başla»
  C  İlkin yoxlama: 1 / 9, «Bilmirəm», «Əmin deyiləm», seçmədən «Növbəti» bağlı; cavabdan sonra düz/səhv YOX;
     4 sualdan sonra ana ekran → «yarımçıqdır · 4 / 9» → «Davam et» → 5 / 9
  D  İlkin nəticə: «hökm deyil», 3/3 · 2/3 · 0/3, «əmin deyildin», əsas düymə ön şərt, «Birbaşa məşqə keç», «Cavablara bax» (9)
  E  Ön şərt (yalnız P2 — S1 ilkin 3/3): 3 sual → «Boşluq ola bilər · 2/3» → «… — məşq et»
  F  Məşq: «İpucu» → pillə 1, «İkinci ipucu» → pillə 2, üçüncü yoxdur; cavabdan sonra düz variant yaşıl + izah;
     «Son N cavab» xətti; uğur → «Məşqdə uğurlu» → nəticə ekranı (E5)
  G  10 sualdan sonra fasilə təklifi (kilid yox) → «Davam et»
  H  İzah (E3) yalnız izahı olan bacarıqda, bir dəfə → «Məşqə keç»
  I  Hamısı gözləyir: kartda «Növbəti yoxlama: <tarix>»; valideyn kartı 3 sətir «gözləyir», faiz yoxdur
  J  Test vaxtı irəli → «Yoxlama vaxtıdır» → gecikmiş yoxlama, 2/3 → «Bir sual əlavə», 4-cü sual →
     E7: «keçdi · 3/4», «keçdi · 3/3», «Çətinlik var · 0/3», əsas düymə ön şərt
  K  Valideyn kartı nəticə ilə eyni; «Növbəti addım»
  L  Brauzerin «geri» düyməsi ana ekrana qaytarır; 390 px-də yana sürüşmə yoxdur, düymələr ≥ 44 px
"""
import os, re, random
from math import gcd
import psycopg2, psycopg2.extras
from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:8010/"
STUDENT, PARENT = ROOT + "sagird/index.html", ROOT + "valideyn/index.html"
CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
DSN = "host=/tmp port=55432 user=postgres dbname=" + os.environ.get("DB", "panel_e2e")
SHOT = os.environ.get("SHOT_DIR")
CFG = """window.CFG = {SUPABASE_URL:"http://127.0.0.1:54321",
  SUPABASE_ANON_KEY:"test-anon-key", STUDENT_URL:"http://127.0.0.1:8010/sagird/",
  PARENT_URL:"http://127.0.0.1:8010/valideyn/", SHOW_PLANS:false};"""

fails = []
def ok(cond, label, extra=""):
    print(("  OK   " if cond else "  FAIL ") + label + (("  " + str(extra)) if extra != "" else ""), flush=True)
    if not cond: fails.append(label)

def db(sql, args=None, one=False):
    with psycopg2.connect(DSN, cursor_factory=psycopg2.extras.RealDictCursor) as c, c.cursor() as cur:
        cur.execute(sql, args or ())
        if cur.description:
            r = cur.fetchall(); return (r[0] if r else None) if one else r

# ---------------------------------------------------------------- hazirliq
D = "e2e-fer-ders"
S1, S2, S3, P1, P2 = "e2e-s1", "e2e-s2", "e2e-s3", "e2e-p1", "e2e-p2"
db("""
delete from public.ferdi_session; delete from public.ferdi_progress;
delete from public.ferdi_hint where bac like 'e2e-%%'; delete from public.ferdi_skill where ders like 'e2e-%%';
delete from public.answer_log where student_id in (select id from public.students where login_code like 'FRE2E%%');
delete from public.parent_sessions where student_id in (select id from public.students where login_code like 'FRE2E%%');
delete from public.student_sessions where student_id in (select id from public.students where login_code like 'FRE2E%%');
delete from public.students where login_code like 'FRE2E%%';
delete from public.classes where join_code = 'FRE2EGRP';
delete from public.subscriptions where account_id = 'aaaa0000-0000-0000-0000-00000000e944';
delete from public.account_members where account_id = 'aaaa0000-0000-0000-0000-00000000e944';
delete from public.accounts where id = 'aaaa0000-0000-0000-0000-00000000e944';
delete from auth.users where id = '11110000-0000-0000-0000-00000000e944';
delete from public.questions where ext_key like 'e2efer-%%';
delete from public.topics where slug like 'e2e-fer-%%';""")
db("""
insert into auth.users (id, email) values ('11110000-0000-0000-0000-00000000e944', 'fere2e@t.az');
insert into public.accounts (id, type, name, owner_id) values ('aaaa0000-0000-0000-0000-00000000e944', 'tutor', 'Ferdi e2e', '11110000-0000-0000-0000-00000000e944');
insert into public.account_members values ('aaaa0000-0000-0000-0000-00000000e944', '11110000-0000-0000-0000-00000000e944', true);
insert into public.classes (id, account_id, teacher_id, kind, name, join_code, level_id)
values ('cccc0000-0000-0000-0000-00000000e944', 'aaaa0000-0000-0000-0000-00000000e944', '11110000-0000-0000-0000-00000000e944',
        'tutor_group', 'Sınaq qrupu', 'FRE2EGRP', (select id from public.levels where code = '5' order by sort limit 1));
insert into public.students (id, account_id, class_id, created_by, full_name, display_name, login_code, parent_code) values
  ('dddd0000-0000-0000-0000-00000000e944', 'aaaa0000-0000-0000-0000-00000000e944', 'cccc0000-0000-0000-0000-00000000e944',
   '11110000-0000-0000-0000-00000000e944', 'Sınaq Şagird', 'Sınaq Ş.', 'FRE2E001', 'VFRE2E01'),
  ('dddd0000-0000-0000-0000-00000000e945', 'aaaa0000-0000-0000-0000-00000000e944', 'cccc0000-0000-0000-0000-00000000e944',
   '11110000-0000-0000-0000-00000000e944', 'Pilotsuz Şagird', 'Pilotsuz Ş.', 'FRE2E002', 'VFRE2E02'),
  ('dddd0000-0000-0000-0000-00000000e946', 'aaaa0000-0000-0000-0000-00000000e944', 'cccc0000-0000-0000-0000-00000000e944',
   '11110000-0000-0000-0000-00000000e944', 'Çətin Yol', 'Çətin Y.', 'FRE2E003', 'VFRE2E03');
insert into public.topics (id, subject_id, level_id, slug, name, sort)
select 'eeee0000-0000-0000-0000-00000000e944', s.id, l.id, 'e2e-fer-fesil', 'Kəsrlər (sınaq fəsli)', 9993
  from public.subjects s, public.levels l where s.slug = 'riyaziyyat' and l.code = '5';
insert into public.topics (id, subject_id, level_id, parent_id, slug, name, sort)
select 'eeee0000-0000-0000-0000-00000000e945', s.id, l.id, 'eeee0000-0000-0000-0000-00000000e944', %s,
       'Məxrəcləri müxtəlif kəsrlər (sınaq)', 1
  from public.subjects s, public.levels l where s.slug = 'riyaziyyat' and l.code = '5';
insert into public.ferdi_skill (ders, bac, rol, sira, ad, izah, numune, onsert) values
  (%s, %s, 'esas', 1, 'Ortaq məxrəc', 'Sınaq izahı: iki məxrəcə qalıqsız bölünən ən kiçik ədədi tap.', 'Sınaq nümunəsi: 2 və 3 → 6.', array[%s, %s]),
  (%s, %s, 'esas', 2, 'Toplama', 'Sınaq izahı: əvvəl ortaq məxrəcə gətir, sonra surətləri topla.', 'Sınaq nümunəsi: 1/2 + 1/3 = 3/6 + 2/6 = 5/6.', array[%s, %s]),
  (%s, %s, 'esas', 3, 'Çıxma', null, null, array[%s, %s]),
  (%s, %s, 'onsert', 1, 'ƏKOB', null, null, '{}'),
  (%s, %s, 'onsert', 2, 'Bərabər kəsr', null, null, '{}');
""", (D, D, S1, P1, P2, D, S2, P2, S1, D, S3, P2, S1, D, P1, D, P2))
for b in (S1, S2, S3, P1, P2):
    for p in (1, 2):
        db("insert into public.ferdi_hint (bac, pille, metn) values (%s, %s, %s)", (b, p, "Sınaq ipucusu %d (%s)" % (p, b)))

#  uydurma suallar: hovuz x bacariq x n
rnd = random.Random(944)
def lcm(a, b): return a * b // gcd(a, b)
def frac(a, b):
    g = gcd(a, b); return "%d/%d" % (a // g, b // g)
def make(bac):
    a, b = rnd.choice([(2, 3), (3, 4), (2, 5), (4, 6), (3, 5), (5, 6), (2, 7), (3, 8), (4, 5)])
    x, y = rnd.randint(1, a - 1) if a > 2 else 1, rnd.randint(1, b - 1)
    if bac == S1:
        m = lcm(a, b); return ("%d/%d və %d/%d kəsrlərinin ən kiçik ortaq məxrəci neçədir?" % (x, a, y, b), [str(m), str(a * b + 1), str(a + b)], "ƏKOB(%d, %d) = %d." % (a, b, m))
    if bac == S2:
        m = lcm(a, b); return ("%d/%d + %d/%d = ?" % (x, a, y, b), [frac(x * m // a + y * m // b, m), "%d/%d" % (x + y, a + b), "%d/%d" % (x + y, m + 1)], "Ortaq məxrəc %d." % m)
    if bac == S3:
        if x * b < y * a: x, a, y, b = y, b, x, a
        m = lcm(a, b); return ("%d/%d − %d/%d = ?" % (x, a, y, b), [frac(x * m // a - y * m // b, m) if x * m // a != y * m // b else "0", "%d/%d" % (abs(x - y) + 1, abs(a - b) + 1), "%d/%d" % (x + y, m + 2)], "Ortaq məxrəc %d." % m)
    if bac == P1:
        return ("ƏKOB(%d, %d) = ?" % (a, b), [str(lcm(a, b)), str(a * b + 2), str(a + b + 1)], "Ən kiçik ortaq bölünən.")
    k = rnd.randint(2, 4)
    return ("%d/%d kəsrinə bərabər kəsr hansıdır?" % (x, a), ["%d/%d" % (x * k, a * k), "%d/%d" % (x + k, a + k), "%d/%d" % (x * k, a + k)], "Surəti də, məxrəci də eyni ədədə vururuq.")
rows = []
for b in (S1, S2, S3):
    rows += [(b, "A", n, "published", False) for n in (1, 2, 3)]
    rows += [(b, "B", n, "mesq", False) for n in (1, 2, 3, 4)] + [(b, "B", 5, "mesq", True)]
    rows += [(b, "C", n, "published", False) for n in (1, 2, 3, 4)] + [(b, "C2", n, "published", False) for n in (1, 2, 3)]
rows += [(P1, "P1", n, "published", False) for n in (1, 2, 3)] + [(P1, "P1", 4, "mesq", True)]
rows += [(P2, "P2", n, "published", False) for n in (1, 2, 3)] + [(P2, "P2", 4, "mesq", True)]
#  947: P mesq hovuzu = status mesq (sablon + adi); published P yalniz on sert yoxlamasidir
rows += [(P1, "P1", n, "mesq", False) for n in (5, 6, 7, 8)] + [(P2, "P2", n, "mesq", False) for n in (5, 6, 7, 8)]
for (b, h, n, st, tpl) in rows:
    if tpl:
        body, opts, ex, par = "1/{a} + 1/{a} = ?", ["2/{a}", "2/{a+a}", "1/{a+a}"], "Məxrəclər eynidir: surətləri toplayırıq.", '{"vars": {"a": [3, 9]}}'
        if b == P2: body, opts, ex = "1/{a} kəsrinə bərabər kəsr hansıdır?", ["2/{a+a}", "2/{a+2}", "1/{a+a}"], "Surəti və məxrəci 2-yə vururuq."
    else:
        (body, opts, ex), par = make(b), None
    qid = db("""insert into public.questions (owner_type, subject_id, level_id, topic_id, tags, kind, body, explanation, difficulty, status, ext_key, params)
                select 'platform', s.id, l.id, 'eeee0000-0000-0000-0000-00000000e944', %s, 'single', %s, %s, %s, %s::public.content_status, %s, %s::jsonb
                  from public.subjects s, public.levels l where s.slug = 'riyaziyyat' and l.code = '5' returning id::text i""",
             (["ders:" + D, "bac:" + b, "hovuz:%s:%s" % (D, h)] + (["mesq"] if st == "mesq" else []), body, ex, 1 + n % 2, st,
              "e2efer-%s-%s-%d" % (h, b, n), par), one=True)["i"]
    for k, o in enumerate(opts):
        db("insert into public.question_options (question_id, ord, body, is_correct) values (%s, %s, %s, %s)", (qid, k + 1, o, k == 0))
OPT = {r["o"]: (r["ok"], r["bac"]) for r in db("""
  select o.id::text o, o.is_correct ok, substr((select t from unnest(q.tags) t where t like 'bac:%%' limit 1), 5) bac
    from public.question_options o join public.questions q on q.id = o.question_id where q.ext_key like 'e2efer-%%'""")}
db("""update public.app_state set val = jsonb_build_object('ders', %s, 'gecikme_gun', 2,
        'students', jsonb_build_array('dddd0000-0000-0000-0000-00000000e944', 'dddd0000-0000-0000-0000-00000000e946'),
        'test', jsonb_build_array('dddd0000-0000-0000-0000-00000000e944')) where key = 'ferdi'""", (D,))

def sw(pg): return pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
# #fbBox («Bizə yaz», 36 px) kohnedir, ferdi karta aid deyil - ayrica qeyd: docs/qeydler/ferdi-kesr-sinagi.md
def small(pg):
    return pg.evaluate("""Array.from(document.querySelectorAll('#main button, #main .btn, #main summary, #main label.fr-sure'))
      .filter(e => e.offsetParent !== null && e.checkVisibility() && !e.closest('#fbBox')).filter(e => e.getBoundingClientRect().height < 44)
      .map(e => (e.id || e.className) + ':' + Math.round(e.getBoundingClientRect().height))""")
SHOTS = []
def shot(pg, name):
    """390 + 1280 sekil; ekran 390-a qaytarilir.  Her defe: yana surusme yoxdur, duymeler >= 44 px."""
    pg.wait_for_timeout(250)
    w = sw(pg); ok(w[0] <= w[1], name + ": 390 px yana sürüşmə yoxdur", w)
    sm = small(pg); ok(not sm, name + ": düymələr ≥ 44 px", sm)
    if SHOT:
        pg.screenshot(path="%s/fr_%s_390.png" % (SHOT, name), full_page=True)
        pg.set_viewport_size({"width": 1280, "height": 900}); pg.wait_for_timeout(250)
        pg.screenshot(path="%s/fr_%s_1280.png" % (SHOT, name), full_page=True)
        pg.set_viewport_size({"width": 390, "height": 844}); pg.wait_for_timeout(150)
    SHOTS.append(name)
def page(ctx):
    pg = ctx.new_page(); pg.set_viewport_size({"width": 390, "height": 844})
    pg.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
    pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)[:160]))
    return pg
def opts(pg): return pg.eval_on_selector_all("#frO [data-fo]", "els => els.map(e => e.getAttribute('data-fo'))")
def qbac(pg):
    for o in opts(pg):
        if o in OPT: return OPT[o][1]
def pick(pg, right):
    os_ = [o for o in opts(pg) if o]
    want = [o for o in os_ if OPT[o][0]] if right else [o for o in os_ if not OPT[o][0]]
    pg.click('#frO [data-fo="%s"]' % want[0])
def idk(pg): pg.click('#frO [data-fo=""]')
def step(pg): return pg.inner_text(".fr-step")
def check_next(pg):
    """yoxlama: Novbeti/Bitir -> novbeti sual ve ya netice"""
    st0 = step(pg)
    pg.click("#btnFrN")
    pg.wait_for_function("""(s) => { const e = document.querySelector('.fr-step'); return !e || e.innerText !== s ||
                             document.querySelector('.fr-ttl'); }""", arg=st0, timeout=15000)
    pg.wait_for_timeout(150)
def mesq_answer(pg, right):
    pick(pg, right); pg.wait_for_selector("#btnFrNx", timeout=15000)
def mesq_next(pg):
    t = pg.inner_text("#btnFrNx"); pg.click("#btnFrNx"); pg.wait_for_timeout(200)
    if t.startswith("Nəticə"):
        pg.wait_for_selector(".fr-ttl", timeout=15000)
    else:
        pg.wait_for_selector("#frO, .fr-ttl", timeout=15000)
    pg.wait_for_timeout(150)
def home(pg):
    pg.goto(STUDENT); pg.wait_for_selector("#ferBox", state="attached", timeout=20000)
    pg.wait_for_function("document.querySelector('#ferBox') && document.querySelector('#ferBox').innerHTML.length > 0", timeout=15000)

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    print("A · Pilotsuz şagird")
    ctx0 = br.new_context(); p0 = page(ctx0)
    p0.goto(STUDENT); p0.wait_for_selector("#btnIn", timeout=15000)
    p0.fill("#code", "FRE2E002"); p0.click("#btnIn"); p0.wait_for_selector("#ferBox", state="attached", timeout=20000); p0.wait_for_timeout(1500)
    ok(p0.inner_html("#ferBox").strip() == "", "pilotda olmayan şagirddə kart yoxdur")
    ctx0.close()

    print("B · Kart")
    ctx = br.new_context(); pg = page(ctx)
    pg.goto(STUDENT); pg.wait_for_selector("#btnIn", timeout=15000)
    pg.fill("#code", "FRE2E001"); pg.click("#btnIn"); pg.wait_for_selector("#btnFr", timeout=20000)
    ok("Məxrəcləri müxtəlif kəsrlər (sınaq)" in pg.inner_text("#ferBox h2") and "9 sual" in pg.inner_text("#ferBox")
       and pg.inner_text("#btnFr").strip() == "Başla", "kart: dərsin adı, «9 sual», «Başla»", pg.inner_text("#ferBox").replace("\n", " "))
    shot(pg, "E0_basla")

    print("C · İlkin yoxlama")
    pg.click("#btnFr"); pg.wait_for_selector("#frO", timeout=15000)
    ok(step(pg) == "İlkin yoxlama · 1 / 9", "1 / 9", step(pg))
    ok(pg.locator('#frO [data-fo=""]').count() == 1 and pg.locator("#frSure").count() == 1, "«Bilmirəm» və «Əmin deyiləm» var")
    ok(pg.evaluate("document.getElementById('btnFrN').disabled"), "seçmədən «Növbəti» bağlı")
    ok(pg.locator("#btnFrHint").count() == 0, "yoxlamada ipucu yoxdur")
    shot(pg, "E1_ilk")
    cnt = {}
    def ilk_answer():
        b = qbac(pg); cnt[b] = cnt.get(b, 0) + 1
        if b == S1:
            pick(pg, True)
            if cnt[b] == 1: pg.check("#frSure")
        elif b == S2: pick(pg, cnt[b] <= 2)
        else: idk(pg)
        check_next(pg)
    for i in range(4):
        ilk_answer()
        if i == 0:
            ok(pg.locator("#frO .right, #frO .wrong").count() == 0 and pg.locator("#frFb .ok, #frFb .warn").count() == 0,
               "cavabdan sonra düz/səhv göstərilmir")
    home(pg)
    ok("yarımçıqdır · 4 / 9" in pg.inner_text("#ferBox") and pg.inner_text("#btnFr").strip() == "Davam et",
       "ana ekran: «Yoxlama yarımçıqdır · 4 / 9», «Davam et»", pg.inner_text("#ferBox").replace("\n", " "))
    pg.click("#btnFr"); pg.wait_for_selector("#frO", timeout=15000)
    ok(step(pg) == "İlkin yoxlama · 5 / 9", "davam: 5 / 9", step(pg))
    for i in range(5):
        if i == 4: ok(pg.inner_text("#btnFrN").strip() == "Bitir", "son sualda «Bitir»")
        ilk_answer()

    print("D · İlkin nəticə")
    pg.wait_for_selector(".fr-ttl", timeout=15000)
    t = pg.inner_text("#main")
    ok("İlkin yoxlama" in t and "hökm deyil" in t, "başlıq «İlkin yoxlama», «hökm deyil»")
    rows = pg.eval_on_selector_all(".fr-row", "els => els.map(e => e.innerText.replace(/\\n/g, ' '))")
    ok(len(rows) == 3 and "3 / 3" in rows[0] and "əmin deyildin" in rows[0] and "2 / 3" in rows[1] and "0 / 3" in rows[2],
       "3/3 (əmin deyildin), 2/3, 0/3", rows)
    ok("%" not in t, "faiz yoxdur")
    ok(pg.inner_text("#btnFrGo").strip() == "Çıxma: əvvəl ön şərti yoxlayaq" and pg.locator("#btnFrAlt").count() == 1,
       "əsas düymə ön şərt, «Birbaşa məşqə keç»", pg.inner_text("#btnFrGo"))
    pg.click(".fr-bax summary"); pg.wait_for_timeout(200)
    ok(pg.locator(".fr-bq").count() == 9 and pg.locator(".fr-bo.duz").count() == 9, "«Cavablara bax»: 9 sual, düz cavablar")
    shot(pg, "E2_ilk_netice")
    #  brauzerin geri duymesi -> ana ekran
    pg.go_back(); pg.wait_for_selector("#ferBox", state="attached", timeout=15000); pg.wait_for_timeout(800)
    ok(pg.locator("#btnFr").count() == 1 and "ön şərt" in pg.inner_text("#ferBox").lower(), "brauzerin «geri»si ana ekrana, kartda ön şərt", pg.inner_text("#ferBox").replace("\n", " "))

    print("E · Ön şərt")
    pg.click("#btnFr"); pg.wait_for_selector("#frO", timeout=15000)
    ok(step(pg) == "Ön şərt yoxlaması · Bərabər kəsr · 1 / 3", "yalnız bərabər kəsr (S1 ilkin 3/3), 3 sual", step(pg))
    for i in range(3):
        pick(pg, i > 0); check_next(pg)
    pg.wait_for_selector(".fr-ttl", timeout=15000)
    rows = pg.eval_on_selector_all(".fr-row", "els => els.map(e => e.innerText.replace(/\\n/g, ' '))")
    ok(len(rows) == 1 and "Boşluq ola bilər · 2/3" in rows[0], "«Boşluq ola bilər · 2/3»", rows)
    ok(pg.inner_text("#btnFrGo").strip() == "Bərabər kəsr — məşq et", "əsas düymə «Bərabər kəsr — məşq et»", pg.inner_text("#btnFrGo"))
    shot(pg, "E8_onsert")

    print("F · Məşq (ipucu)")
    pg.click("#btnFrGo"); pg.wait_for_selector("#frO", timeout=15000)
    ok(step(pg) == "Məşq · Bərabər kəsr", "məşq başlığı", step(pg))
    pg.click("#btnFrHint"); pg.wait_for_selector(".fr-hint", timeout=10000)
    ok(pg.locator(".fr-hint").count() == 1 and pg.inner_text("#btnFrHint").strip() == "İkinci ipucu", "ipucu 1 açıldı, «İkinci ipucu»")
    shot(pg, "E4_ipucu")
    pg.click("#btnFrHint"); pg.wait_for_function("document.querySelectorAll('.fr-hint').length === 2", timeout=10000)
    ok(pg.locator("#btnFrHint").count() == 0, "2 pillədən sonra ipucu düyməsi yoxdur")
    mesq_answer(pg, False)
    ok(pg.locator("#frO .right").count() == 1 and pg.locator("#frO .wrong").count() == 1 and "Səhvdir" in pg.inner_text("#frFb"),
       "səhv cavab: düz variant yaşıl, izah")
    shot(pg, "E4b_cavab")
    mesq_next(pg)
    hl = db("select help from public.answer_log where src = 'ferdi_mesq' order by id desc limit 1", one=True)
    ok(hl and hl["help"] == 2, "jurnal: kömək = 2 (server qeydi)", hl)
    for i in range(5):
        mesq_answer(pg, True)
        if "Nəticəyə bax" in pg.inner_text("#btnFrNx"): break
        mesq_next(pg)
    ok("Məşqdə uğurlu" in pg.inner_text("#frFb"), "5 cavabdan sonra «Məşqdə uğurlu»")
    l5 = pg.inner_text("#frL5")
    # 1 sehv (2 ipucu ile) + 4 duz: qayda (>=4 duz, >=3 komeksiz) 5-ci cavabda odenir
    ok(re.search(r"Son 5 cavab: 4 düz, 4-ü köməksiz", l5) is not None, "«Son 5 cavab: 4 düz, 4-ü köməksiz»", l5)
    mesq_next(pg)
    t = pg.inner_text("#main")
    ok("Ön şərt · məşqdə uğurlu" in t and pg.inner_text("#btnFrGo").strip() == "Məşqə başla — Çıxma", "E5: uğurlu + növbəti «Məşqə başla — Çıxma»",
       pg.inner_text("#btnFrGo"))
    shot(pg, "E5_mesq_netice")

    print("G · Fasilə (10 sual)")
    pg.click("#btnFrGo"); pg.wait_for_selector("#frO", timeout=15000)
    ok(step(pg) == "Məşq · Çıxma", "Çıxma məşqi (izah yoxdur → birbaşa)", step(pg))
    for i in range(10):
        mesq_answer(pg, False); mesq_next(pg)
    ok("10 sual həll etdin" in pg.inner_text("#main") and pg.locator("#btnFrOut").count() == 1, "10 sualdan sonra fasilə təklifi, «Sonra davam edərəm»")
    shot(pg, "E4c_fasile")
    pg.click("#btnFrGo"); pg.wait_for_selector("#frO", timeout=15000)
    for i in range(8):
        mesq_answer(pg, True)
        if "Nəticəyə bax" in pg.inner_text("#btnFrNx"): break
        mesq_next(pg)
    ok("Məşqdə uğurlu" in pg.inner_text("#frFb"), "Çıxma: məşqdə uğurlu")
    mesq_next(pg)

    print("H · İzah")
    nxt = pg.inner_text("#btnFrGo").strip()
    ok(nxt == "Məşqə başla — Toplama", "növbəti: Toplama", nxt)
    pg.click("#btnFrGo"); pg.wait_for_selector("#btnFrGo", timeout=15000); pg.wait_for_timeout(300)
    t = pg.inner_text("#main")
    ok("Qısa izah" in t and "Sınaq izahı" in t and "Nümunə." in t and pg.inner_text("#btnFrGo").strip() == "Məşqə keç", "E3: izah + nümunə, «Məşqə keç»")
    shot(pg, "E3_izah")
    pg.click("#btnFrGo"); pg.wait_for_selector("#frO", timeout=15000)
    for i in range(8):
        mesq_answer(pg, True)
        if "Nəticəyə bax" in pg.inner_text("#btnFrNx"): break
        mesq_next(pg)
    mesq_next(pg)
    ok(pg.inner_text("#btnFrGo").strip() == "Ana səhifəyə" and "Növbəti yoxlama" in pg.inner_text("#main"),
       "hamısı uğurlu: «Ana səhifəyə», növbəti yoxlama tarixi")

    print("I · Gözləyir + valideyn")
    home(pg)
    due = db("select min(due_at) d from public.ferdi_progress where student_id = 'dddd0000-0000-0000-0000-00000000e944' and phase = 'gozle'", one=True)["d"]
    ay = ["yanvar","fevral","mart","aprel","may","iyun","iyul","avqust","sentyabr","oktyabr","noyabr","dekabr"]
    import datetime
    dl = due.astimezone(datetime.timezone(datetime.timedelta(hours=4)))
    want = "%d %s" % (dl.day, ay[dl.month - 1])
    ok(("Növbəti yoxlama: " + want) in pg.inner_text("#ferBox") and pg.locator("#btnFr").count() == 0,
       "kart: «Növbəti yoxlama: %s», düymə yox" % want, pg.inner_text("#ferBox").replace("\n", " "))
    shot(pg, "E0_gozle")
    vctx = br.new_context(); vp = page(vctx)
    vp.goto(PARENT); vp.wait_for_selector("#code", timeout=15000)
    vp.fill("#code", "VFRE2E01"); vp.click("#btnIn"); vp.wait_for_selector("#frCard .frv-row", timeout=20000)
    vr = vp.eval_on_selector_all("#frCard .frv-row", "els => els.map(e => e.innerText.replace(/\\n/g, ' '))")
    vt = vp.inner_text("#frCard")
    ok(len(vr) == 3 and all("gözləyir" in r for r in vr) and "%" not in vt and ("Növbəti yoxlama:" in vt),
       "valideyn: 3 bacarıq «gözləyir», faiz yox, növbəti yoxlama", vr)
    ok("İlkin yoxlama 3/3 · hökm deyil" in vr[0] and "Məşqdə uğurlu" in vr[1], "valideyn: əhatə yazılır (ilkin 3/3 · hökm deyil; məşqdə uğurlu)", vr)
    w = sw(vp); ok(w[0] <= w[1], "valideyn 390 px yana sürüşmə yoxdur", w)
    if SHOT:
        vp.locator("#frCard").scroll_into_view_if_needed(); vp.screenshot(path=SHOT + "/fr_V_gozle_390.png", full_page=True)
        vp.set_viewport_size({"width": 1280, "height": 900}); vp.wait_for_timeout(200)
        vp.screenshot(path=SHOT + "/fr_V_gozle_1280.png", full_page=True); vp.set_viewport_size({"width": 390, "height": 844})

    print("J · Gecikmiş yoxlama")
    db("select app.ferdi_test_vaxt('dddd0000-0000-0000-0000-00000000e944')")
    home(pg)
    ok("Yoxlama vaxtıdır" in pg.inner_text("#ferBox") and pg.inner_text("#btnFr").strip() == "Yoxla", "kart: «Yoxlama vaxtıdır», «Yoxla»")
    shot(pg, "E0_gec_hazir")
    pg.click("#btnFr"); pg.wait_for_selector("#frO", timeout=15000)
    ok(step(pg).startswith("Gecikmiş yoxlama · Ortaq məxrəc · 1 / 9"), "gecikmiş: 1 / 9", step(pg))
    cnt = {}; extra_seen = False
    for i in range(12):
        if pg.locator(".fr-ttl").count(): break
        b = qbac(pg); cnt[b] = cnt.get(b, 0) + 1
        if cnt[b] == 4:
            extra_seen = "Bir sual əlavə" in pg.inner_text("#main")
            shot(pg, "E6_dorduncu")
        pick(pg, (b == S1 and cnt[b] != 2) or b == S2)
        check_next(pg)
    ok(extra_seen and cnt.get(S1) == 4, "S1 2/3 → «Bir sual əlavə», 4-cü sual", cnt)
    pg.wait_for_selector(".fr-ttl", timeout=15000)
    rows = pg.eval_on_selector_all(".fr-row", "els => els.map(e => e.innerText.replace(/\\n/g, ' '))")
    ok(len(rows) == 3 and "Gecikmiş yoxlamanı keçdi · 3/4, köməksiz" in rows[0] and "keçdi · 3/3, köməksiz" in rows[1]
       and "Çətinlik var · 0/3" in rows[2], "E7: 3/4 keçdi, 3/3 keçdi, çətinlik 0/3", rows)
    ok(pg.inner_text("#btnFrGo").strip() == "Çıxma: əvvəl ön şərti yoxlayaq", "əsas düymə: Çıxma ön şərt", pg.inner_text("#btnFrGo"))
    shot(pg, "E7_gec_netice")
    ok(db("select count(*) n from public.answer_log where src = 'ferdi_gec'", one=True)["n"] == 10, "jurnal: 10 gecikmiş cavab")

    print("K · Valideyn nəticə")
    vp.reload(); vp.wait_for_selector("#frCard .frv-row", timeout=20000)
    vr = vp.eval_on_selector_all("#frCard .frv-row", "els => els.map(e => e.innerText.replace(/\\n/g, ' '))")
    vt = vp.inner_text("#frCard")
    ok("Gecikmiş yoxlama · 3/4, köməksiz" in vr[0] and "keçdi" in vr[0] and "Gecikmiş yoxlama · 3/3" in vr[1]
       and "Çətinlik var · gecikmiş yoxlama 0/3" in vr[2], "valideyn: şagirdin nəticəsi ilə eyni", vr)
    #  946: valideyn novbeti addimi serverden alir - sagirdin esas duymesi ile eyni is («Çıxma: əvvəl ön şərti yoxlayaq»)
    ok("Növbəti addım: Çıxma — əvvəl ön şərt yoxlaması" in vt, "valideyn: «Növbəti addım: Çıxma — əvvəl ön şərt yoxlaması» (şagird düyməsi ilə eyni)",
       vt.replace("\n", " "))
    #  UX-10 (GPT 08.12): fərdi kartın əhatəsi açıq yazılır; müəllim test bloku «Hələ test yazılmayıb» demir
    ok("müəllim testlərindən ayrıdır" in vt, "valideyn: fərdi yoxlama müəllim testlərindən ayrıdır")
    ok("Hələ test yazılmayıb" not in vp.inner_text("#main"), "valideyn: köhnə «Hələ test yazılmayıb» yoxdur")
    if SHOT:
        vp.screenshot(path=SHOT + "/fr_V_netice_390.png", full_page=True)
        vp.set_viewport_size({"width": 1280, "height": 900}); vp.wait_for_timeout(200)
        vp.screenshot(path=SHOT + "/fr_V_netice_1280.png", full_page=True)
    #  UX-10: bütün əsas bacarıqlar keçibsə aydın yekun, saxta «Növbəti addım» yox (vəziyyət müvəqqəti, sonra qaytarılır)
    keep = db("""select bac, phase, result, due_at from public.ferdi_progress
                  where student_id = 'dddd0000-0000-0000-0000-00000000e944'""")
    db("""update public.ferdi_progress set phase = 'kecdi', result = 'kecdi_3', due_at = null
           where student_id = 'dddd0000-0000-0000-0000-00000000e944'""")
    vp.reload(); vp.wait_for_selector("#frCard .frv-row", timeout=20000)
    vt2 = vp.inner_text("#frCard")
    ok("Bu dövrə bitdi" in vt2 and "Növbəti addım" not in vt2, "valideyn: dövrə bitəndə yekun, növbəti addım vədi yox", vt2.replace("\n", " ")[-160:])
    if SHOT:
        vp.screenshot(path=SHOT + "/fr_V_bitdi_1280.png", full_page=True)
    for r in keep:
        db("""update public.ferdi_progress set phase = %s, result = %s, due_at = %s
               where student_id = 'dddd0000-0000-0000-0000-00000000e944' and bac = %s""",
           (r["phase"], r["result"], r["due_at"], r["bac"]))
    vctx.close(); ctx.close()

    print("L · Çətin yol (946): ilkin hamısı «Bilmirəm» → ön şərt → ƏKOB, Bərabər kəsr → əsas məşqə qayıdış")
    def parent_next(vp):
        vp.reload(); vp.wait_for_selector("#frCard .frv-row", timeout=20000)
        m = re.search(r"Növbəti addım:\s*([^\n.]+)", vp.inner_text("#frCard"))
        return m.group(1).strip().rstrip(".") if m else ""
    def mesq_until_ok(pg, n=10):
        for i in range(n):
            mesq_answer(pg, True)
            if "Nəticəyə bax" in pg.inner_text("#btnFrNx"): break
            mesq_next(pg)
        good = "Məşqdə uğurlu" in pg.inner_text("#frFb")
        mesq_next(pg)
        return good
    def go_mesq(pg):
        pg.click("#btnFrGo"); pg.wait_for_selector("#frO, #btnFrGo", timeout=15000); pg.wait_for_timeout(300)
        if pg.locator("#frO").count() == 0:                       # izah ekrani: «Məşqə keç»
            pg.click("#btnFrGo"); pg.wait_for_selector("#frO", timeout=15000)
    ctx = br.new_context(); pg = page(ctx)
    pg.goto(STUDENT); pg.wait_for_selector("#btnIn", timeout=15000)
    pg.fill("#code", "FRE2E003"); pg.click("#btnIn"); pg.wait_for_selector("#btnFr", timeout=20000)
    vctx = br.new_context(); vp = page(vctx)
    vp.goto(PARENT); vp.wait_for_selector("#code", timeout=15000)
    vp.fill("#code", "VFRE2E03"); vp.click("#btnIn"); vp.wait_for_selector("#frCard", timeout=20000)
    #  canli 04.12: ilk acilisda «canceling statement due to statement timeout» usaga gosterilirdi
    def tmo(route):
        route.fulfill(status=500, content_type="application/json",
                      body='{"code":"57014","message":"canceling statement due to statement timeout"}')
    pg.route("**/rpc/rpc_ferdi_start", tmo)
    pg.click("#btnFr"); pg.wait_for_selector("#btnRetry", timeout=15000)
    t = pg.inner_text("#main")
    ok("Server gec cavab verdi" in t and "statement" not in t, "timeout: uşağa texniki mesaj yox, «Server gec cavab verdi»", t.replace("\n", " ")[:120])
    pg.unroute("**/rpc/rpc_ferdi_start", tmo)
    pg.click("#btnRetry"); pg.wait_for_selector("#frO", timeout=15000)
    ok(step(pg) == "İlkin yoxlama · 1 / 9", "«Yenidən cəhd et» → ilkin yoxlama açılır", step(pg))
    for i in range(9):
        idk(pg); check_next(pg)
    pg.wait_for_selector(".fr-ttl", timeout=15000)
    g = pg.inner_text("#btnFrGo").strip()
    ok(g == "Ortaq məxrəc: əvvəl ön şərti yoxlayaq", "ilkin 0/3 × 3 → «Ortaq məxrəc: əvvəl ön şərti yoxlayaq»", g)
    pv = parent_next(vp)
    ok(pv == "Ortaq məxrəc — əvvəl ön şərt yoxlaması", "valideyn eyni addım: «Ortaq məxrəc — əvvəl ön şərt yoxlaması»", pv)
    pg.click("#btnFrGo"); pg.wait_for_selector("#frO", timeout=15000)
    ok(step(pg).startswith("Ön şərt yoxlaması"), "ön şərt yoxlaması açıldı", step(pg))
    for i in range(10):
        if pg.locator(".fr-ttl").count(): break
        pick(pg, False); check_next(pg)
    pg.wait_for_selector(".fr-ttl", timeout=15000)
    rows = pg.eval_on_selector_all(".fr-row", "els => els.map(e => e.innerText.replace(/\\n/g, ' '))")
    g = pg.inner_text("#btnFrGo").strip()
    ok(len(rows) == 2 and all("əvvəl onu məşq edək" in r for r in rows) and g == "ƏKOB — məşq et",
       "ön şərt: ƏKOB və Bərabər kəsr boşluq → «ƏKOB — məşq et»", [rows, g])
    shot(pg, "L1_onsert")
    go_mesq(pg); ok(step(pg) == "Məşq · ƏKOB", "ƏKOB məşqi", step(pg))
    ok(mesq_until_ok(pg), "ƏKOB: məşqdə uğurlu")
    g = pg.inner_text("#btnFrGo").strip()
    ok(g == "Bərabər kəsr — məşq et", "növbəti: «Bərabər kəsr — məşq et»", g)
    go_mesq(pg); ok(step(pg) == "Məşq · Bərabər kəsr", "Bərabər kəsr məşqi", step(pg))
    ok(mesq_until_ok(pg), "Bərabər kəsr: məşqdə uğurlu")
    g = pg.inner_text("#btnFrGo").strip()
    #  GPT bloku (04.12): burada «Toplama: əvvəl ön şərti yoxlayaq» -> tekrar yoxlama -> «yeni sual yoxdur» ilismesi idi
    ok(g == "Məşqə başla — Ortaq məxrəc", "ön şərtdən sonra yoxlamanı başladan bacarığa qayıdış: «Məşqə başla — Ortaq məxrəc»", g)
    shot(pg, "L2_qayidis")
    pv = parent_next(vp)
    ok(pv == "Ortaq məxrəc — məşq", "valideyn eyni addım: «Ortaq məxrəc — məşq»", pv)
    home(pg)
    ok(pg.inner_text("#btnFr").strip() == "Davam et" and "Ortaq məxrəc" in pg.inner_text("#ferBox"),
       "ana ekran kartı: «Davam et», Ortaq məxrəc", pg.inner_text("#ferBox").replace("\n", " "))
    pg.click("#btnFr"); pg.wait_for_selector("#frO, #btnFrGo", timeout=15000); pg.wait_for_timeout(300)
    if pg.locator("#frO").count() == 0: pg.click("#btnFrGo"); pg.wait_for_selector("#frO", timeout=15000)
    ok(step(pg) == "Məşq · Ortaq məxrəc", "düymə dediyini edir: Ortaq məxrəc məşqi açılır", step(pg))
    ok(mesq_until_ok(pg), "Ortaq məxrəc: məşqdə uğurlu")
    g = pg.inner_text("#btnFrGo").strip()
    ok(g == "Məşqə başla — Toplama", "sonra Toplama məşqi (ön şərtlər artıq yoxlanıb, təkrar yoxlama yox)", g)
    pv = parent_next(vp)
    ok(pv == "Toplama — məşq", "valideyn eyni addım: «Toplama — məşq»", pv)
    shot(pg, "L3_toplama")
    go_mesq(pg); ok(step(pg) == "Məşq · Toplama", "Toplama məşqi açılır", step(pg))

    print("M · Məşq sualı qurtaranda (946): xəta yox, növbəti addım")
    #  canli bankda S1-in mesq hovuzu 2 sualdir - evvel «Bu bacarıq üçün məşq sualı yoxdur» xetasinda qalirdi
    db("update public.questions set status = 'archived' where ext_key like 'e2efer-B-e2e-s2-%%'")
    mesq_answer(pg, True); mesq_next(pg)
    t = pg.inner_text("#main")
    g = pg.inner_text("#btnFrGo").strip() if pg.locator("#btnFrGo").count() else ""
    ok("yeni məşq sualı qalmayıb" in t and "xəta" not in t.lower() and pg.locator("#btnRetry").count() == 0,
       "«Bu bacarıq üçün yeni məşq sualı qalmayıb», xəta ekranı yox", t.replace("\n", " ")[:160])
    ok(g == "Məşqə başla — Çıxma", "növbəti addım: «Məşqə başla — Çıxma»", g)
    shot(pg, "M1_sual_yox")
    pv = parent_next(vp)
    vt = vp.inner_text("#frCard")
    ok(pv == "Çıxma — məşq" and "Məşq sualı qalmayıb" in vt, "valideyn: Toplama «Məşq sualı qalmayıb», növbəti «Çıxma — məşq»", vt.replace("\n", " "))
    db("update public.questions set status = 'mesq' where ext_key like 'e2efer-B-e2e-s2-%%'")   # B hovuzu hamisi mesq statusundadir
    vctx.close(); ctx.close(); br.close()

#  pilot bayragini bosalt (basqa testler ferdi axini gormesin)
db("update public.app_state set val = val || '{\"students\": [], \"test\": []}'::jsonb where key = 'ferdi'")
print()
print("NETICE:", "UGURLU" if not fails else "XETA: %d" % len(fails))
for f in fails: print("  -", f)
raise SystemExit(1 if fails else 0)
