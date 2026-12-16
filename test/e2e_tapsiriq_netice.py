#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tapşırığın nəticələri bir yerdən (#/ar/<tapşırıq>) — db/951, GPT 08.12 1-ci bənd.

Əvvəl: Tapşırıqlar sətrində «N/M bitirib · orta X%», test adı vərəqə aparırdı.

  A  sətirdə «Nəticələrə bax» və ad -> #/ar/<id>; sətirdəki say = səhifədəki say
  B  alıcılar: bitirən (1-ci cəhd, cəhd sayı, ən yaxşısı), başlayıb-bitirməyən,
     başlamayan — işləməyənə 0% yazılmır; qrupdan çıxan bitirən «(qrupdan çıxıb)»
  C  sətir açılır: cavab vərəqi, cəhd seçimi, şagirdin hesabatına keçid
  D  hədəfli tapşırıq: yalnız seçilən 2 şagird, bütün qrup qatılmır
  E  «Geri» düyməsi və brauzerin geri düyməsi Tapşırıqlara qaytarır; vərəq keçidi
  F  boş hal: qrupda heç kim işləməyib — hamısı «Hələ başlamayıb», orta «—»
  G  telefon 390 / masaüstü 1280: yana sürüşmə yoxdur, ekran şəkli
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

T = int(time.time()); MAIL = "tn%d@t.az" % T

def context(br, w, h):
    ctx = br.new_context(viewport={"width": w, "height": h})
    pg = ctx.new_page()
    pg.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
    pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)[:140]))
    return ctx, pg

def daxil(pg):
    pg.goto(PANEL); pg.wait_for_timeout(700)
    pg.fill("#email", MAIL); pg.fill("#pass", "tnparol123"); pg.click("#btnAuth")
    pg.wait_for_timeout(3000)

def scroll_x(pg):
    return pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")

def att(sid, tid, pct, ago, n_ok=None, status="submitted"):
    a = db("""insert into public.attempts (test_id, student_id, status, percent, started_at, finished_at)
              values (%s, %s, %s, %s, now() - %s::interval, case when %s = 'submitted' then now() - %s::interval end)
              returning id::text i""", (tid, sid, status, pct, ago, status, ago), one=True)["i"]
    if n_ok is not None:
        db("""insert into public.attempt_answers (attempt_id, question_id, topic_id, is_correct, question_body)
              select %s, q.id, q.topic_id, row_number() over (order by tq.ord) <= %s, q.body
                from public.test_questions tq join public.questions q on q.id = tq.question_id
               where tq.test_id = %s""", (a, n_ok, tid))
    return a

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

    print("0 · Hazırlıq")
    ctx0, pg0 = context(br, 1280, 1000)
    pg0.goto(PANEL); pg0.wait_for_timeout(600); pg0.click("#btnSwap")
    pg0.fill("#fname", "Netice Muellim"); pg0.fill("#email", MAIL)
    pg0.fill("#pass", "tnparol123"); pg0.click("#btnAuth")
    pg0.wait_for_selector("#btnSetup", timeout=20000)
    pg0.fill("#aname", "Netice hesabi")
    pg0.click("#btnSetup"); pg0.wait_for_timeout(4500)
    ctx0.close()
    uid = db("select id::text i from auth.users where email=%s", (MAIL,), one=True)["i"]
    acc = db("select id::text i from public.accounts where owner_id=%s::uuid", (uid,), one=True)["i"]
    db("""insert into public.subscriptions (account_id, plan_id, status, current_period_end)
          select %s::uuid, p.id, 'active', now() + interval '30 days' from public.plans p where p.slug = 'repetitor-25'""", (acc,))
    G = db("""insert into public.classes (account_id, teacher_id, kind, name, join_code, level_id)
              select %s::uuid, %s::uuid, 'tutor_group', 'Netice qrupu', 'TNKOD003', l.id
                from public.levels l where l.code='3' returning id::text i""", (acc, uid), one=True)["i"]
    G2 = db("""insert into public.classes (account_id, teacher_id, kind, name, join_code, level_id)
               select %s::uuid, %s::uuid, 'tutor_group', 'Bos qrup', 'TNKOD004', l.id
                 from public.levels l where l.code='3' returning id::text i""", (acc, uid), one=True)["i"]
    S = {}
    for k, ad in [("A", "Aysel Bir"), ("B", "Babək Iki"), ("D", "Dəniz Dord"), ("E", "Elvin Bes"), ("Z", "Zaur Bos")]:
        S[k] = db("""insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code)
                     values (%s::uuid, %s::uuid, %s::uuid, %s, %s, %s) returning id::text i""",
                  (acc, G2 if k == "Z" else G, uid, ad, ad.split()[0] + " " + ad.split()[1][0] + ".",
                   "TN%s%d" % (k, T % 10000)), one=True)["i"]
    T1 = db("select id::text i from public.tests where slug='riy-3-vurma-1'", one=True)["i"]
    T2 = db("select id::text i from public.tests where slug='riy-3-qarisiq-1'", one=True)["i"]
    N1 = db("select count(*) n from public.test_questions where test_id=%s", (T1,), one=True)["n"]
    A1 = db("""insert into public.assignments (class_id, test_id, assigned_by, closes_at, max_attempts)
               values (%s, %s, %s, now() + interval '5 days', 0) returning id::text i""", (G, T1, uid), one=True)["i"]
    B1 = db("""insert into public.assignments (class_id, test_id, assigned_by, closes_at, max_attempts, student_id)
               values (%s, %s, %s, now() + interval '5 days', 1, %s), (%s, %s, %s, now() + interval '5 days', 1, %s)
               returning id::text i""", (G, T2, uid, S["A"], G, T2, uid, S["D"]))
    A3 = db("""insert into public.assignments (class_id, test_id, assigned_by, closes_at)
               values (%s, %s, %s, now() + interval '5 days') returning id::text i""", (G2, T1, uid), one=True)["i"]
    a1 = att(S["A"], T1, 60, "2 days", n_ok=2)
    a2 = att(S["A"], T1, 90, "1 day", n_ok=N1)
    att(S["B"], T1, None, "1 hour", status="in_progress")
    att(S["E"], T1, 50, "3 days", n_ok=1)
    db("update public.students set is_active=false where id=%s", (S["E"],))
    att(S["D"], T2, 40, "1 hour", n_ok=1)
    ok(True, "hazırlıq: qrup tapşırığı + hədəfli tapşırıq + boş qrup")

    for W, H in [(1280, 1000), (390, 844)]:
        print("— en %d" % W)
        ctx, pg = context(br, W, H)
        daxil(pg)

        print("A · Tapşırıqlar sətri")
        pg.goto(PANEL + "#/a/" + G); pg.wait_for_selector("#asgList .asg", timeout=15000); pg.wait_for_timeout(600)
        row = pg.locator("#asgList .asg").filter(has_text="Vurma")
        if row.count() == 0:
            row = pg.locator("#asgList .asg").filter(has=pg.locator('a[href="#/ar/%s"]' % A1))
        ok(row.count() == 1, "qrup tapşırığının sətri var")
        lnk = row.locator("a.asgres")
        ok(lnk.count() == 1 and lnk.inner_text().strip() == "Nəticələrə bax", "«Nəticələrə bax» keçidi", lnk.count())
        ok(lnk.get_attribute("href") == "#/ar/" + A1, "keçid ünvanı #/ar/<id>", lnk.get_attribute("href"))
        ok(row.locator("a.asgt").get_attribute("href") == "#/ar/" + A1, "test adı da nəticələrə aparır")
        h = lnk.bounding_box()["height"]
        ok(h >= 44, "keçidin toxunma hündürlüyü >= 44", h)
        l2 = row.inner_text()
        ok("2/3 şagird bitirib" in l2 and "orta 55%" in l2, "sətir: 2/3 bitirib, orta 55% (ilk cəhdlər 60 və 50)", l2.replace("\n", " | "))
        lnk.click(); pg.wait_for_selector("#arList", timeout=15000); pg.wait_for_timeout(500)
        ok(pg.evaluate("location.hash") == "#/ar/" + A1, "basanda #/ar açılır")

        print("B · Alıcılar")
        ok(pg.inner_text("#arDone").strip() == "2 / 3", "bitirib 2 / 3 — sətirlə eyni", pg.inner_text("#arDone"))
        ok(pg.inner_text("#arAvg").strip() == "55%", "orta 55% — sətirlə eyni", pg.inner_text("#arAvg"))
        ok(pg.inner_text("#arStarted").strip() == "1", "başlayıb, bitirməyib 1")
        rows = pg.locator("#arList .arr")
        ok(rows.count() == 4, "4 sətir (3 aktiv + qrupdan çıxan bitirən)", rows.count())
        ra = rows.filter(has_text="Aysel Bir")
        ta = ra.inner_text()
        ok(("2 / %d düz" % N1) in ta and "2 cəhd, ən yaxşısı 90%" in ta and "60%" in ta,
           "Aysel: 1-ci cəhd 60%, 2/N düz, 2 cəhd, ən yaxşısı 90%", ta.replace("\n", " | "))
        rb = rows.filter(has_text="Babək Iki").inner_text()
        ok("Başlayıb, bitirməyib" in rb and "%" not in rb and "—" in rb, "Babək: başlayıb, faiz yox", rb.replace("\n", " | "))
        rd = rows.filter(has_text="Dəniz Dord").inner_text()
        ok("Hələ başlamayıb" in rd and "0%" not in rd and "—" in rd, "Dəniz: başlamayıb, 0% yazılmır", rd.replace("\n", " | "))
        re_ = rows.filter(has_text="Elvin Bes").inner_text()
        ok("(qrupdan çıxıb)" in re_ and "50%" in re_, "Elvin: qrupdan çıxıb, 50%", re_.replace("\n", " | "))
        ok(pg.locator(".arnote").count() == 1 and "1-ci cəhd" in pg.inner_text(".arnote"), "qeyd: faiz 1-ci cəhddir")
        ok(pg.locator("#arList").filter(has_text="Zaur").count() == 0, "başqa qrupun şagirdi yoxdur")
        if W == 390: pg.screenshot(path=SHOT + "/tn_390.png", full_page=True)
        else: pg.screenshot(path=SHOT + "/tn_1280.png", full_page=True)
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur", scroll_x(pg))

        print("C · Cavab vərəqi")
        ra.click(); pg.wait_for_selector("#arsh-%s .shq" % S["A"], timeout=15000); pg.wait_for_timeout(300)
        ok(pg.locator("#arsh-%s .shq" % S["A"]).count() == N1, "vərəq: N sual", pg.locator("#arsh-%s .shq" % S["A"]).count())
        ok(pg.locator("#arsh-%s .shq .sw" % S["A"]).count() == N1 - 2, "1-ci cəhd: N-2 səhv")
        chips = pg.locator("#arsh-%s .arc" % S["A"])
        ok(chips.count() == 2 and "1-ci cəhd · 60%" in chips.nth(0).inner_text() and "2-ci cəhd · 90%" in chips.nth(1).inner_text(),
           "cəhd seçimi: 1-ci 60%, 2-ci 90%", [chips.nth(i).inner_text() for i in range(chips.count())])
        ok(chips.nth(0).bounding_box()["height"] >= 44, "cəhd düyməsi >= 44")
        chips.nth(1).click(); pg.wait_for_timeout(1200)
        ok(pg.locator("#arsh-%s .shq .sw" % S["A"]).count() == 0 and pg.locator("#arsh-%s .shq" % S["A"]).count() == N1,
           "2-ci cəhd: səhv yoxdur")
        if W == 390: pg.screenshot(path=SHOT + "/tn_390_acik.png", full_page=True)
        else: pg.screenshot(path=SHOT + "/tn_1280_acik.png", full_page=True)
        ok(scroll_x(pg) <= 0, "açıq vərəqdə yana sürüşmə yoxdur", scroll_x(pg))
        stu = pg.locator("#arsh-%s a.arstu" % S["A"])
        ok(stu.get_attribute("href") == "#/s/%s/%s" % (S["A"], G), "şagirdin hesabatı keçidi", stu.get_attribute("href"))
        stu.click(); pg.wait_for_timeout(1500)
        ok(pg.evaluate("location.hash").startswith("#/s/" + S["A"]), "hesabat açılır")
        pg.go_back(); pg.wait_for_selector("#arList", timeout=15000); pg.wait_for_timeout(400)
        ok(pg.evaluate("location.hash") == "#/ar/" + A1, "brauzerin geri düyməsi nəticələrə qaytarır")

        print("E · Geri və vərəq")
        pg.click("#btnBack"); pg.wait_for_timeout(1200)
        ok(pg.evaluate("location.hash") == "#/a/" + G, "«Geri» düyməsi Tapşırıqlara", pg.evaluate("location.hash"))
        pg.goto(PANEL + "#/ar/" + A1); pg.wait_for_selector("#arPaper", timeout=15000)
        pg.click("#arPaper"); pg.wait_for_timeout(1500)
        ok(pg.evaluate("location.hash") == "#/t/" + T1, "«Suallar və bütün variantlar» vərəqi açır")
        #  GPT 10.12: keçid yuxarıdadır (Şagirdlər başlığından əvvəl), vərəqdə suallar açıq gəlir
        ok(pg.evaluate("document.getElementById('qFold') && document.getElementById('qFold').open") is True,
           "vərəqdə suallar açıq gəlir")
        pg.go_back(); pg.wait_for_selector("#arList", timeout=15000)
        ok(pg.evaluate("location.hash") == "#/ar/" + A1, "vərəqdən brauzer geri -> nəticələr")

        print("D · Hədəfli tapşırıq")
        pg.goto(PANEL + "#/a/" + G); pg.wait_for_selector("#asgList .asg", timeout=15000); pg.wait_for_timeout(500)
        trow = pg.locator("#asgList .asg").filter(has_text="2 şagirdə")
        ok(trow.count() == 1, "hədəfli sətir «2 şagirdə»")
        href = trow.locator("a.asgres").get_attribute("href") or ""
        ids = sorted(href.replace("#/ar/", "").split(","))
        ok(ids == sorted([r["i"] for r in B1]), "keçid iki fərdi sətrin id-si ilə", href)
        tl2 = trow.inner_text()
        trow.locator("a.asgres").click(); pg.wait_for_selector("#arList", timeout=15000); pg.wait_for_timeout(400)
        names = pg.locator("#arList .arr .g b").all_inner_texts()
        ok(sorted(n.strip() for n in names) == ["Aysel Bir", "Dəniz Dord"], "yalnız seçilən iki şagird", names)
        ok(pg.inner_text("#arDone").strip() == "1 / 2" and "1/2 şagird bitirib" in tl2, "say 1/2 — sətirlə eyni", tl2.replace("\n", " | "))

        print("F · Boş hal")
        pg.goto(PANEL + "#/ar/" + A3); pg.wait_for_selector("#arList", timeout=15000); pg.wait_for_timeout(400)
        ok(pg.inner_text("#arDone").strip() == "0 / 1" and pg.inner_text("#arAvg").strip() == "—", "boş: 0 / 1, orta —")
        ok("Hələ başlamayıb" in pg.inner_text("#arList") and "0%" not in pg.inner_text("#arList"), "boş: başlamayıb, 0% yox")
        ok(pg.locator(".arnote").count() == 0, "boş: cəhd qeydi yoxdur")
        if W == 390: pg.screenshot(path=SHOT + "/tn_390_bos.png", full_page=True)
        else: pg.screenshot(path=SHOT + "/tn_1280_bos.png", full_page=True)
        pg.goto(PANEL + "#/ar/" + G); pg.wait_for_timeout(2000)
        ok(pg.locator(".err, .msg.err").count() >= 1 or "tapılmadı" in pg.inner_text("body").lower(), "səhv id: xəta mesajı")
        ctx.close()

    br.close()

print("\nNETICE: " + ("HAMISI KECDI" if not fails else "%d XETA: %s" % (len(fails), "; ".join(fails))))
sys.exit(1 if fails else 0)
