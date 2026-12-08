#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GPT 08.12 — UX-07, UX-08, UX-09 və 4-cü bənd (dəqiq çətinlik bölgüsü).

  BOLGU  Test yığ -> Əlavə seçimlər -> «Dəqiq say» 4 asan + 2 orta + 1 çətin: cəmi 7, say düymələri
         bağlı, baxış «7 sual yığılacaq» + «Testdə: 1 çətin, 2 orta, 4 asan»; çətin çatmayanda nə
         çatmadığı yazılır, düymə bağlı; yığılan test bazada 4/2/1, gen_rule-da split
  UX-09  tək mövzudan, adsız yığılan testin adı mövzunun adıdır
  UX-08  yeni sualın mətni yazılıb çıxılır -> qayıdanda bərpa + «Təmizlə»; dəyişməmiş forma saxlanmır
  UX-07  şagird Xülasə -> Gözləyən tapşırıqlar: hər test ayrıca ad + son tarix + #/ar keçidi; say = siyahı
  390 / 1280 ekran şəkli, yana sürüşmə yoxdur
"""
import os, sys, time
import psycopg2, psycopg2.extras
from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:8010/"
PANEL = ROOT + "muellim/index.html"
CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
DSN = "host=/tmp port=55432 user=postgres dbname=panel_e2e"
SHOT = os.environ.get("SHOT_DIR", "/tmp")
CFG = """window.CFG = {SUPABASE_URL:"http://127.0.0.1:54321",
  SUPABASE_ANON_KEY:"test-anon-key", STUDENT_URL:"http://127.0.0.1:8010/sagird/",
  SHOW_PLANS:false};"""

fails = []
def ok(cond, label, extra=""):
    print(("  OK   " if cond else "  FAIL ") + label + (("  " + str(extra)) if extra else ""), flush=True)
    if not cond: fails.append(label)

def db(sql, args=None, one=False):
    with psycopg2.connect(DSN, cursor_factory=psycopg2.extras.RealDictCursor) as c, c.cursor() as cur:
        cur.execute(sql, args or ())
        if cur.description:
            r = cur.fetchall(); return (r[0] if r else None) if one else r

db("""
delete from public.class_plan_items; delete from public.class_plans;
delete from public.attempt_answers;  delete from public.attempts;
delete from public.assignments;      delete from public.student_sessions;
delete from public.students;         delete from public.classes;
delete from public.test_questions tq using public.tests t
 where t.id = tq.test_id and t.owner_type = 'educator';
delete from public.tests where owner_type = 'educator';
delete from public.subscriptions;
delete from public.account_members;  delete from public.accounts;
delete from public.user_roles;       delete from auth.users;
""")

T = int(time.time()); MAIL = "ux79%d@t.az" % T

def context(br, w, h):
    ctx = br.new_context(viewport={"width": w, "height": h})
    pg = ctx.new_page()
    pg.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
    pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)[:140]))
    return ctx, pg

def daxil(pg):
    pg.goto(PANEL); pg.wait_for_timeout(700)
    pg.fill("#email", MAIL); pg.fill("#pass", "uxparol123"); pg.click("#btnAuth")
    pg.wait_for_timeout(3000)

def scroll_x(pg):
    return pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")

def klass(acc, uid, name, code, kod):
    return db("""insert into public.classes (account_id, teacher_id, kind, name, join_code, level_id)
                 select %s::uuid, %s::uuid, 'tutor_group', %s, %s, l.id from public.levels l where l.code=%s
                 returning id::text i""", (acc, uid, name, kod, code), one=True)["i"]

def stu(acc, cid, uid, ad, kod):
    db("""insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code)
          values (%s, %s, %s, %s, %s, %s)""", (acc, cid, uid, ad, ad.split()[0] + " X.", kod))

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    print("0 · Hazırlıq")
    ctx0, pg0 = context(br, 1280, 1000)
    pg0.goto(PANEL); pg0.wait_for_timeout(600); pg0.click("#btnSwap")
    pg0.fill("#fname", "Ux Muellim"); pg0.fill("#email", MAIL)
    pg0.fill("#pass", "uxparol123"); pg0.click("#btnAuth")
    pg0.wait_for_selector("#btnSetup", timeout=20000)
    pg0.fill("#aname", "Ux hesabi")
    pg0.click("#btnSetup"); pg0.wait_for_timeout(4500)
    ctx0.close()
    uid = db("select id::text i from auth.users where email=%s", (MAIL,), one=True)["i"]
    acc = db("select id::text i from public.accounts where owner_id=%s::uuid", (uid,), one=True)["i"]
    db("""insert into public.subscriptions (account_id, plan_id, status, current_period_end)
          select %s::uuid, p.id, 'active', now() + interval '30 days' from public.plans p where p.slug = 'repetitor-25'""", (acc,))
    G3 = klass(acc, uid, "Ucuncu qrup", "3", "UXKOD903")
    stu(acc, G3, uid, "Gozleyen Sagird", "UXG%d" % (T % 10000))
    stu(acc, G3, uid, "Diger Sagird", "UXH%d" % (T % 10000))
    SID = db("select id::text i from public.students where full_name='Gozleyen Sagird'", one=True)["i"]
    #  UX-07: sagirde iki ferdi test - biri son tarixli, biri tarixsiz
    T1 = db("select id::text i from public.tests where slug='riy-3-qarisiq-1'", one=True)["i"]
    T2 = db("select id::text i from public.tests where slug='riy-3-vurma-1'", one=True)["i"]
    T1N = db("select title from public.tests where id=%s", (T1,), one=True)["title"]
    T2N = db("select title from public.tests where id=%s", (T2,), one=True)["title"]
    A1 = db("""insert into public.assignments (class_id, test_id, student_id, assigned_by, closes_at)
               values (%s, %s, %s, %s, now() + interval '5 days') returning id::text i""", (G3, T1, SID, uid), one=True)["i"]
    A2 = db("""insert into public.assignments (class_id, test_id, student_id, assigned_by)
               values (%s, %s, %s, %s) returning id::text i""", (G3, T2, SID, uid), one=True)["i"]
    #  BOLGU: 3-cu sinif riyaziyyatda cetin suali EN COX olan movzu
    TP = db("""select q.topic_id::text t, t.name, count(*) filter (where q.difficulty=3) h,
                      count(*) filter (where q.difficulty=2) m, count(*) filter (where q.difficulty not in (2,3)) e
                 from public.questions q join public.topics t on t.id=q.topic_id
                 join public.subjects s on s.id=q.subject_id join public.levels l on l.id=q.level_id
                where q.status='published' and q.owner_type='platform' and s.slug='riyaziyyat' and l.code='3'
                group by 1, 2 order by 3 desc limit 1""", one=True)
    ok(TP and TP["h"] >= 1 and TP["m"] >= 2 and TP["e"] >= 4, "hazırlıq: mövzu (çətin %s)" % (TP and TP["h"]))
    H = TP["h"]

    for W, Hh in [(1280, 1000), (390, 844)]:
        print("— en %d" % W)
        ctx, pg = context(br, W, Hh)
        daxil(pg)

        print("BOLGU · dəqiq çətinlik bölgüsü")
        pg.goto(PANEL + "#/gen"); pg.wait_for_selector("#gsub", timeout=20000); pg.wait_for_timeout(1500)
        if pg.eval_on_selector("#gsub", "e => e.value") != "riyaziyyat":
            pg.select_option("#gsub", "riyaziyyat"); pg.wait_for_timeout(1500)
        if pg.locator('.chip.on[data-l="3"]').count() == 0:
            pg.locator('.chip[data-l="3"]').first.click(); pg.wait_for_timeout(1500)
        if not pg.eval_on_selector("#gTopD", "e => e.open"):
            pg.click("#gTopD summary"); pg.wait_for_timeout(800)
        pg.wait_for_selector('#gTop .chip[data-t="%s"]' % TP["t"], timeout=15000)
        pg.click('#gTop .chip[data-t="%s"]' % TP["t"]); pg.wait_for_timeout(800)
        pg.click("#gTopD summary"); pg.wait_for_timeout(300)
        if not pg.eval_on_selector("#gMore", "e => e.open"):
            pg.click("#gMore summary"); pg.wait_for_timeout(300)
        ok(pg.locator("#gSplit").is_hidden(), "bölgü sahələri əvvəl gizlidir (sadə rejim)")
        pg.click('#gMode [data-v="exact"]'); pg.wait_for_timeout(500)
        ok(pg.locator("#gSplit").is_visible(), "«Dəqiq say» -> asan / orta / çətin sahələri")
        for k, v in (("easy", 4), ("mid", 2), ("hard", 1)):
            pg.fill("#gs_" + k, str(v))
        pg.wait_for_timeout(1800)
        ok("Cəmi: 7" in pg.inner_text("#gSplitSum"), "cəmi avtomatik: 7", pg.inner_text("#gSplitSum"))
        ok("4 asan + 2 orta + 1 çətin = 7 sual" in pg.inner_text("#gCntHint"), "Sual sayı sətrində bölgü", pg.inner_text("#gCntHint"))
        ok(pg.eval_on_selector_all("#gCntS [data-c]", "l => l.every(b => b.disabled)"), "say düymələri bağlıdır (ziddiyyət yoxdur)")
        pv = pg.inner_text("#gPrev")
        ok("7 sual yığılacaq" in pv and "1 çətin, 2 orta, 4 asan" in pv, "baxış: 7 sual, 1 çətin 2 orta 4 asan", pv)
        ok("dəqiq: 4 asan, 2 orta, 1 çətin" in pg.inner_text("#gMoreSum"), "Əlavə seçimlər xülasəsi")
        hs = [pg.eval_on_selector("#gs_" + k, "e => e.getBoundingClientRect().height") for k in ("easy", "mid", "hard")]
        ok(min(hs) >= 44, "sahələr ≥ 44 px", hs)
        pg.screenshot(path=SHOT + "/bolgu_%d.png" % W, full_page=True)
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur (generator)", scroll_x(pg))
        #  cetin catmir
        pg.fill("#gs_hard", str(H + 1)); pg.wait_for_timeout(1800)
        pv = pg.inner_text("#gPrev")
        ok("Dəqiq bölgü tutmur" in pv and "çətin — %d lazımdır, yalnız %d tapıldı" % (H + 1, H) in pv,
           "çatmayanda səviyyə adla deyilir", pv[:160])
        ok(pg.eval_on_selector("#btnMake", "e => e.disabled") is True, "çatmayanda «Suallara bax» bağlı")
        pg.screenshot(path=SHOT + "/bolgu_short_%d.png" % W, full_page=True)
        pg.fill("#gs_hard", "1"); pg.wait_for_timeout(1800)
        ok(pg.eval_on_selector("#btnMake", "e => e.disabled") is False, "düzələndə düymə açılır")
        if W == 1280:
            n0 = db("select count(*) n from public.tests where owner_type='educator'", one=True)["n"]
            pg.click("#btnMake"); pg.wait_for_timeout(3500)
            t = db("""select id::text i, title, gen_rule from public.tests where owner_type='educator'
                       order by created_at desc limit 1""", one=True)
            mx = db("""select count(*) filter (where q.difficulty=3) h, count(*) filter (where q.difficulty=2) m,
                              count(*) filter (where q.difficulty not in (2,3)) e
                         from public.test_questions tq join public.questions q on q.id=tq.question_id
                        where tq.test_id=%s""", (t["i"],), one=True)
            ok(db("select count(*) n from public.tests where owner_type='educator'", one=True)["n"] == n0 + 1,
               "test yığıldı")
            ok((mx["e"], mx["m"], mx["h"]) == (4, 2, 1), "saxlanmış test 4 / 2 / 1", mx)
            ok((t["gen_rule"] or {}).get("split") == {"easy": 4, "mid": 2, "hard": 1}, "gen_rule-da bölgü", t["gen_rule"])
            print("UX-09 · ad mövzunu göstərir")
            ok(t["title"].startswith(TP["name"] + " · "), "tək mövzu, ad boş -> testin adı mövzunun adı ilə başlayır", (t["title"], TP["name"]))
            ok("1 çətin" in pg.inner_text("#main") or "çətin" in pg.inner_text("#main"), "vərəqdə tərkib görünür")

        print("UX-08 · sual qaralaması")
        pg.goto(PANEL + "#/q/new"); pg.wait_for_selector("#qbody", timeout=20000); pg.wait_for_timeout(500)
        ok(pg.locator("#qDraftN").count() == 0, "ilk açılışda qaralama xəbəri yoxdur")
        pg.evaluate("location.hash = '#/b'"); pg.wait_for_timeout(1500)
        pg.evaluate("location.hash = '#/q/new'"); pg.wait_for_selector("#qbody", timeout=20000); pg.wait_for_timeout(500)
        ok(pg.locator("#qDraftN").count() == 0, "dəyişməmiş forma saxlanmır (xəbərdarlıq yoxdur)")
        TXT = "Qaralama sualı %d nə qədərdir?" % W
        pg.fill("#qbody", TXT)
        pg.fill('#qopts .obody[data-i="0"]', "12")
        pg.evaluate("location.hash = '#/b'"); pg.wait_for_timeout(1500)
        pg.evaluate("location.hash = '#/q/new'"); pg.wait_for_selector("#qbody", timeout=20000); pg.wait_for_timeout(500)
        ok(pg.eval_on_selector("#qbody", "e => e.value") == TXT, "qayıdanda mətn bərpa olunub")
        ok(pg.eval_on_selector('#qopts .obody[data-i="0"]', "e => e.value") == "12", "variant da bərpa olunub")
        ok(pg.locator("#qDraftN").count() == 1 and "qaralama bərpa olundu" in pg.inner_text("#qDraftN"),
           "üstdə «Saxlanmamış qaralama bərpa olundu»")
        ok(pg.eval_on_selector("#qDraftX", "e => e.getBoundingClientRect().height") >= 44, "«Təmizlə» ≥ 44 px")
        pg.screenshot(path=SHOT + "/ux08_%d.png" % W, full_page=True)
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur (sual)", scroll_x(pg))
        pg.click("#qDraftX"); pg.wait_for_selector("#qbody", timeout=20000); pg.wait_for_timeout(600)
        ok(pg.eval_on_selector("#qbody", "e => e.value") == "" and pg.locator("#qDraftN").count() == 0,
           "«Təmizlə» -> boş forma, xəbər yoxdur")
        pg.evaluate("location.hash = '#/b'"); pg.wait_for_timeout(1200)
        pg.evaluate("location.hash = '#/q/new'"); pg.wait_for_selector("#qbody", timeout=20000); pg.wait_for_timeout(500)
        ok(pg.eval_on_selector("#qbody", "e => e.value") == "", "təmizlənmiş qaralama qayıtmır")

        print("UX-07 · gözləyən testlər ad + son tarix + keçid")
        pg.goto(PANEL + "#/s/%s/%s" % (SID, G3)); pg.wait_for_selector("#stuDiq", timeout=20000); pg.wait_for_timeout(1500)
        pg.click("#stuDiq summary"); pg.wait_for_timeout(1500)
        rows = pg.eval_on_selector_all("#stuPend .stpr a.stpa", "l => l.map(e => [e.innerText, e.getAttribute('href')])")
        ok(len(rows) == 2, "iki test ayrıca sətir", rows)
        txt = " ".join(r[0] for r in rows)
        ok(T1N in txt and T2N in txt, "testlərin adı görünür", txt[:160])
        ok("son tarix yoxdur" in txt and txt.count("son tarix") == 2, "son tarix (biri tarixsiz)")
        hrefs = sorted(r[1] for r in rows)
        ok(hrefs == sorted(["#/ar/" + A1, "#/ar/" + A2]), "keçid tapşırığın nəticələrinə", hrefs)
        n = pg.inner_text("#stuPendN").strip()
        ok(n.replace("·", "").strip() == "2", "say = siyahı (2)", n)
        hh = pg.eval_on_selector_all("#stuPend .stpa", "l => l.map(e => e.getBoundingClientRect().height)")
        ok(hh and min(hh) >= 44, "sətir ≥ 44 px", hh)
        pg.screenshot(path=SHOT + "/ux07_%d.png" % W, full_page=True)
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur (şagird)", scroll_x(pg))
        pg.click('#stuPend a.stpa[href="#/ar/%s"]' % A1); pg.wait_for_timeout(3000)
        mt = pg.inner_text("body")
        ok("#/ar/" + A1 in pg.url and T1N in mt, "keçid nəticə səhifəsini açır", (pg.url[-12:], mt[:200]))
        ctx.close()
    br.close()

print("\nNETICE: " + ("HAMISI KECDI" if not fails else "%d XETA: %s" % (len(fails), "; ".join(fails))))
sys.exit(1 if fails else 0)
