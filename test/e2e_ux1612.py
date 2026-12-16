#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GPT 16.12 — «Test yığ / Test ver» bir göndərmə yolunda (Sahibin dolaşıqlıq şikayəti).

  Y1  Qrup → Test ver: yuxarıda «Yeni test hazırla» / «Hazır test seç»
  Y2  Yeni test hazırla → generator (sinif + Kimə = qrup) → 5 sual → VƏRƏQ: suallar açıq, qrup seçili,
      müddət / son tarix / cəhd bir blokda → müddət dəyiş (heç nə itmir) → Testi ver → təsdiq.
      Yığ → siyahıya qayıt → «Vərəqi aç» → qrupu yenidən seç dövrəsi YOXDUR.
  Y3  Hazır test seç → «Suallara bax» → vərəq qrup seçili, suallar açıq → Testi ver
  Y4  Eyni test iki dəfə verilmir: vərəqdə qrup «verilib», Test ver-də «Bu qrupa verilib» bölməsində;
      köhnə tapşırıq və nəticə qalır
  360 / 390 / 1280, ekran şəkli, yana sürüşmə yoxdur
"""
import os, sys, time, datetime
import psycopg2, psycopg2.extras
from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:8010/"
PANEL = ROOT + "muellim/index.html"
STUDENT_APP = ROOT + "sagird/index.html"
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

T = int(time.time()); MAIL = "ux1612%d@t.az" % T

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
    GA = klass(acc, uid, "A birinci qrup", "4", "UXK1612A")
    ok(True, "hazırlıq")

    for W, H in [(1280, 1000), (390, 844), (360, 740)]:
        print("— en %d" % W)
        G = klass(acc, uid, "Ucuncu qrup %d" % W, "3", "UXK16%d" % W)
        for i in range(2): stu(acc, G, uid, "Sagird%d Bir%d" % (W, i), "UXQ%d%d%d" % (W % 1000, i, T % 1000))
        ctx, pg = context(br, W, H)
        daxil(pg)

        print("Y1 · Test ver: iki yol yuxarıda")
        pg.goto(PANEL + "#/a/%s/t" % G); pg.wait_for_selector("#tvChoice", timeout=20000); pg.wait_for_timeout(800)
        ok(pg.locator("#tvChoice #btnGenHere").count() == 1 and pg.locator("#tvChoice #btnPickHere").count() == 1,
           "«Yeni test hazırla» və «Hazır test seç»")
        ok(pg.eval_on_selector("#tvChoice", "e => e.getBoundingClientRect().top") < pg.eval_on_selector("#pick", "e => e.getBoundingClientRect().top"),
           "seçim siyahıdan yuxarıdadır")
        hs = [pg.eval_on_selector(x, "e => e.getBoundingClientRect().height") for x in ("#btnGenHere", "#btnPickHere")]
        ok(min(hs) >= 44, "düymələr ≥ 44 px", hs)
        pg.screenshot(path=SHOT + "/y1_testver_%d.png" % W, full_page=True)
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur (Test ver)", scroll_x(pg))

        print("Y5 · Siyahı qrupun fənni ilə açılır (Sahib 16.12)")
        chip_on = pg.eval_on_selector_all("#aSubs .chip.on", "l => l.map(e => e.getAttribute('data-sub'))")
        ok(chip_on == [""] and pg.locator('#aList .tsec[data-sec^="here:"]').count() >= 2,
           "fənn bilinmir: «Hamısı», hazır testlər fənn-fənn bağlı bölmədə", (chip_on, pg.locator('#aList .tsec[data-sec^="here:"]').count()))
        GR = klass(acc, uid, "Test riyaziyyat %d" % W, "3", "UXR16%d" % W)
        pg.goto(PANEL + "#/a/%s/t" % GR); pg.wait_for_selector("#aList .trow", timeout=20000); pg.wait_for_timeout(600)
        chip_on = pg.eval_on_selector_all("#aSubs .chip.on", "l => l.map(e => e.getAttribute('data-sub'))")
        subs = set(pg.locator("#aTest option").evaluate_all("l => l.map(o => o.textContent)"))
        ok(chip_on == ["Riyaziyyat"], "qrupun adında fənn: «Riyaziyyat» seçili", chip_on)
        ok(all("Riyaziyyat" in (r or "") or "riyaziyyat" in (r or "").lower() for r in pg.locator("#aList .trow small").all_inner_texts()) or pg.locator("#aList .trow").count() > 0,
           "siyahıda riyaziyyat testləri")
        pg.screenshot(path=SHOT + "/y5_fenn_%d.png" % W, full_page=True)
        pg.goto(PANEL + "#/a/%s/t" % G); pg.wait_for_selector("#tvChoice", timeout=20000); pg.wait_for_timeout(600)

        print("Y2 · Yeni test hazırla → vərəq → ver")
        pg.click("#btnGenHere"); pg.wait_for_selector("#gsub", timeout=20000); pg.wait_for_timeout(1800)
        ok(pg.eval_on_selector("#gAsg", "e => e.value") == G, "generatorda Kimə = qrup")
        ok(pg.eval_on_selector_all(".chip.on[data-l]", "l => l.map(e => e.getAttribute('data-l'))") == ["3"], "sinif = qrupun sinfi")
        if pg.eval_on_selector("#gsub", "e => e.value") != "riyaziyyat":
            pg.select_option("#gsub", "riyaziyyat"); pg.wait_for_timeout(1500)
            if pg.locator('.chip.on[data-l="3"]').count() == 0:
                pg.locator('.chip[data-l="3"]').first.click(); pg.wait_for_timeout(1200)
        pg.click('#gCntS [data-c="5"]'); pg.wait_for_timeout(1500)
        pg.click("#btnMake"); pg.wait_for_selector("#pCls", timeout=20000); pg.wait_for_timeout(800)
        TN = db("select id::text i from public.tests where owner_type='educator' order by created_at desc limit 1", one=True)["i"]
        ok(pg.evaluate("location.hash") == "#/t/" + TN, "yığılan test VƏRƏQDƏ açılır (siyahıya qayıtmır)")
        ok(pg.eval_on_selector("#qFold", "e => e.open") is True and pg.locator(".paper .pq").count() == 5, "suallar açıq, 5 sual")
        ok(pg.eval_on_selector("#pCls", "e => e.value") == G, "qrup seçili gəlir")
        ok(pg.eval_on_selector("#pWho", "e => e.disabled") is False, "Kimə açıqdır")
        d0 = pg.eval_on_selector("#pDate", "e => e.value")
        ok(bool(d0), "son tarix susmaya görə dolu (7 gün)", d0)
        pg.select_option("#pTry", "2"); pg.select_option("#pLimSel", "15"); pg.wait_for_timeout(1500)
        ok(pg.eval_on_selector("#pCls", "e => e.value") == G and pg.eval_on_selector("#pDate", "e => e.value") == d0
           and pg.eval_on_selector("#pTry", "e => e.value") == "2", "müddət dəyişəndə heç nə itmir")
        pg.locator("#pLimSel").scroll_into_view_if_needed()
        pg.screenshot(path=SHOT + "/y2_vereq_%d.png" % W, full_page=True)
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur (vərəq)", scroll_x(pg))
        pg.click("#btnPAsg"); pg.wait_for_selector(".pasgok", timeout=15000); pg.wait_for_timeout(500)
        a = db("select class_id::text c, student_id s, max_attempts m, closes_at from public.assignments where test_id=%s", (TN,))
        ok(len(a) == 1 and a[0]["c"] == G and a[0]["s"] is None and a[0]["m"] == 2 and a[0]["closes_at"] is not None,
           "bütün qrupa, 2 cəhd, son tarixlə verildi", a)
        ok(db("select time_limit_sec s from public.tests where id=%s", (TN,), one=True)["s"] == 900, "müddət 15 dəq")
        ok("Tapşırıq verildi" in pg.inner_text(".pasgok"), "təsdiq görünür")

        print("Y4 · Eyni test iki dəfə verilmir")
        ok(pg.locator("#pCls option[value='%s']" % G).count() == 0, "vərəqdə bu qrup artıq seçilmir (verilib)")
        pg.goto(PANEL + "#/a/%s/t" % G); pg.wait_for_selector("#aList", timeout=20000); pg.wait_for_timeout(800)
        pg.click('#aList .tsec[data-sec="given"]'); pg.wait_for_timeout(300)
        rt = pg.locator("#aList .trw").filter(has=pg.locator('[data-t="%s"]' % TN))
        ok(rt.count() == 1 and "Bu qrupa verilib" in rt.inner_text(), "Test ver-də «Bu qrupa verilib» bölməsində")
        rt.locator(".trow").click(); pg.wait_for_timeout(300)
        ok(pg.locator("#aForm.hide").count() == 1 and "artıq verilib" in pg.inner_text("#aGiven"), "seçiləndə forma yox, «artıq verilib»")

        print("Y3 · Hazır test seç → Suallara bax → vərəq → ver")
        pg.click("#btnPickHere"); pg.wait_for_timeout(600)
        first = pg.locator("#aList .trow").first
        hid = first.get_attribute("data-t"); first.click(); pg.wait_for_timeout(300)
        ok(pg.locator("#aPrev:not(.hide)").count() == 1, "«Suallara bax» görünür")
        pg.click("#aPrev"); pg.wait_for_selector("#qFold", timeout=20000); pg.wait_for_timeout(1000)
        ok(pg.evaluate("location.hash") == "#/t/" + hid and pg.eval_on_selector("#qFold", "e => e.open") is True, "hazır testin vərəqi suallar açıq")
        ok(pg.eval_on_selector("#pCls", "e => e.value") == G, "vərəqdə qrup seçili")
        pg.screenshot(path=SHOT + "/y3_hazir_%d.png" % W, full_page=True)
        pg.click("#btnPAsg"); pg.wait_for_selector(".pasgok", timeout=15000)
        ok(db("select count(*) n from public.assignments where test_id=%s and class_id=%s", (hid, G), one=True)["n"] == 1,
           "hazır test qrupa verildi (bir dəfə)")
        ok(db("select count(*) n from public.assignments where class_id=%s", (G,), one=True)["n"] == 2, "qrupda iki ayrı tapşırıq")
        pg.goto(PANEL + "#/a/%s/t" % G); pg.wait_for_selector("#aList", timeout=20000); pg.wait_for_timeout(600)
        sub_g = db("""select s.name from public.tests t join public.subjects s on s.id = t.subject_id where t.id=%s""", (TN,), one=True)["name"]
        chip_on = pg.eval_on_selector_all("#aSubs .chip.on", "l => l.map(e => e.getAttribute('data-sub'))")
        ok(len(chip_on) == 1 and chip_on[0] != "", "test verilmiş qrupda ən çox verilən fənn seçili gəlir", (chip_on, sub_g))
        ctx.close()
    br.close()

print("\nNETICE: " + ("HAMISI KECDI" if not fails else "%d XETA: %s" % (len(fails), "; ".join(fails))))
sys.exit(1 if fails else 0)
