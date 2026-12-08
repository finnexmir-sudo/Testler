#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GPT 08.12 ikinci UX yoxlaması — UX-05 və UX-06 (yanlış test / qrup riski).

  UX-05  generatorda 7-ci sinif + mövzu seçilib -> yeni 5-ci sinif qrupu -> İcmal «İlk testi verin»
         -> «Test yığ»: generatorda sinif 5, mövzu seçilməyib, alıcı həmin qrup
  UX-06  «Heç kimə» ilə yığılmış 7-ci sinif testinin vərəqi: Qrup seçilməyib gəlir, «Kimə» bağlı;
         7-ci sinif qrupu əvvəldə «test sinfinə uyğun»; qrupsuz «Testi ver» -> xəta, tapşırıq yazılmır;
         qrup seçiləndən sonra verilir (seçilən qrupa)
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

T = int(time.time()); MAIL = "ux%d@t.az" % T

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
    #  «A» ile baslayan 11-ci sinif qrupu - elifba ile ILK qrupdur (kohne davranisda sessiz secilirdi)
    G11 = klass(acc, uid, "A 11-ci sinif — DİM hazırlıq", "11", "UXKOD011")
    G7 = klass(acc, uid, "Yeddinci qrup", "7", "UXKOD007")
    for i in range(3): stu(acc, G11, uid, "Onbir Sagird%d" % i, "UXA%d%d" % (i, T % 1000))
    stu(acc, G7, uid, "Yeddi Sagird", "UXB%d" % (T % 1000))
    #  7-ci sinif riyaziyyat: muellimin «Heç kimə» ile yigdigi test (vereq ucun)
    TV = db("""insert into public.tests (owner_type, owner_id, program_id, subject_id, level_id, title, status, is_free)
               select 'educator', %s, t.program_id, t.subject_id, (select id from public.levels where code='7'),
                      'Riyaziyyat · 7-ci sinif · yoxlama', 'published', true
                 from public.tests t where t.slug='riy-3-qarisiq-1' returning id::text i""", (uid,), one=True)["i"]
    db("""insert into public.test_questions (test_id, question_id, ord)
          select %s, question_id, ord from public.test_questions where test_id=(select id from public.tests where slug='riy-3-qarisiq-1')""", (TV,))
    ok(True, "hazırlıq")

    for W, H in [(1280, 1000), (390, 844)]:
        print("— en %d" % W)
        ctx, pg = context(br, W, H)
        daxil(pg)

        print("UX-05 · köhnə sinif/mövzu yeni qrupa daşınmır")
        pg.goto(PANEL + "#/gen"); pg.wait_for_selector("#gsub", timeout=20000); pg.wait_for_timeout(1500)
        if pg.eval_on_selector("#gsub", "e => e.value") != "riyaziyyat":
            pg.select_option("#gsub", "riyaziyyat"); pg.wait_for_timeout(1500)
        if pg.locator('.chip[data-l="7"]').count():
            if pg.locator('.chip.on[data-l="7"]').count() == 0:
                pg.locator('.chip[data-l="7"]').first.click(); pg.wait_for_timeout(1500)
            if pg.locator("#gTopD summary").count() and not pg.eval_on_selector("#gTopD", "e => e.open"):
                pg.click("#gTopD summary"); pg.wait_for_timeout(800)
            pg.screenshot(path=SHOT + "/ux05_pre_%d.png" % W, full_page=True)
            pg.wait_for_selector("#gTop .chip", timeout=15000)
            pg.locator("#gTop .chip").first.click(); pg.wait_for_timeout(1000)
            on_t = pg.eval_on_selector_all("#gTop .chip.on", "l => l.length")
            on_l = pg.eval_on_selector_all(".chip.on[data-l]", "l => l.map(e => e.getAttribute('data-l'))")
            ok(on_t >= 1 and on_l == ["7"], "hazırlıq: generatorda 7-ci sinif + mövzu seçildi", (on_l, on_t))
        else:
            ok(False, "7-ci sinif çipi yoxdur")
        #  yeni 5-ci sinif qrupu + bir sagird (UI-dan evvelki secim yaddasda qalir - eyni sehife)
        G5 = klass(acc, uid, "Besinci qrup %d" % W, "5", "UXK5%d" % (W % 1000))
        stu(acc, G5, uid, "Bes Sagird%d" % W, "UXC%d%d" % (W % 100, T % 1000))
        pg.evaluate("location.hash = '#/g/%s'" % G5)
        pg.wait_for_selector("#gsGen", timeout=20000); pg.wait_for_timeout(500)
        pg.click("#gsGen"); pg.wait_for_selector("#gsub", timeout=20000); pg.wait_for_timeout(2000)
        on_l = pg.eval_on_selector_all(".chip.on[data-l]", "l => l.map(e => e.getAttribute('data-l'))")
        ok(on_l == ["5"], "generatorda sinif qrupun sinfi (5)", on_l)
        on_t = pg.eval_on_selector_all("#gTop .chip.on", "l => l.length")
        ok(on_t == 0, "köhnə mövzu təmizlənib", on_t)
        ok("Bütün mövzular" in (pg.inner_text("#gTopSum") if pg.locator("#gTopSum").count() else "Bütün mövzular"),
           "mövzu xülasəsi: Bütün mövzular")
        body = pg.inner_text("body")
        ok("Besinci qrup %d" % W in body, "alıcı həmin 5-ci sinif qrupu")
        pg.screenshot(path=SHOT + "/ux05_%d.png" % W, full_page=True)
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur (generator)", scroll_x(pg))

        print("UX-06 · vərəqdə qrup səssiz seçilmir")
        db("delete from public.assignments where test_id=%s", (TV,))
        pg.goto(PANEL + "#/t/" + TV); pg.wait_for_selector("#pCls", timeout=20000); pg.wait_for_timeout(800)
        ok(pg.eval_on_selector("#pCls", "e => e.value") == "", "Qrup seçilməyib gəlir")
        opts = pg.eval_on_selector_all("#pCls option", "l => l.map(e => e.textContent)")
        ok(opts and "Qrupu seçin" in opts[0], "ilk sətir «— Qrupu seçin —»", opts)
        ok(len(opts) > 1 and opts[1].startswith("Yeddinci qrup") and "test sinfinə uyğun" in opts[1],
           "7-ci sinif qrupu əvvəldə, «test sinfinə uyğun»", opts)
        ok(not any("A 11-ci" in o and "uyğun" in o for o in opts), "11-ci sinif qrupuna «uyğun» yazılmır")
        ok(pg.eval_on_selector("#pWho", "e => e.disabled") is True and "Əvvəl qrupu seçin" in pg.inner_text("#pWho"),
           "«Kimə» bağlıdır: Əvvəl qrupu seçin")
        pg.screenshot(path=SHOT + "/ux06_%d.png" % W, full_page=True)
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur (vərəq)", scroll_x(pg))
        pg.click("#btnPAsg"); pg.wait_for_timeout(1000)
        ok("Qrupu seçin" in pg.inner_text("#pAsgMsg"), "qrupsuz «Testi ver» -> xəta", pg.inner_text("#pAsgMsg"))
        n = db("select count(*) n from public.assignments where test_id=%s", (TV,), one=True)["n"]
        ok(n == 0, "tapşırıq yazılmayıb", n)
        if W == 1280:
            pg.select_option("#pCls", G7); pg.wait_for_timeout(300)
            ok(pg.eval_on_selector("#pWho", "e => e.disabled") is False and "Bütün qrup (1 şagird)" in pg.inner_text("#pWho"),
               "qrup seçiləndən sonra «Kimə» açılır (1 şagird)")
            ok(pg.inner_text("#pAsgMsg").strip() == "", "xəta silinir")
            pg.click("#btnPAsg"); pg.wait_for_timeout(2500)
            r = db("select class_id::text c from public.assignments where test_id=%s", (TV,))
            ok(len(r) == 1 and r[0]["c"] == G7, "test seçilən 7-ci sinif qrupuna verildi", r)
        ctx.close()
    br.close()

print("\nNETICE: " + ("HAMISI KECDI" if not fails else "%d XETA: %s" % (len(fails), "; ".join(fails))))
sys.exit(1 if fails else 0)
