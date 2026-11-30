#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kurikulum paketi - ucdan-uca (db/135, yol xeritesi 22.d).

Ders plani qurulur; "Ders paketi" ekraninda isinme (5 sual, dersden
evvel), ev tapsirigi (Kecildi-den sonra, 10 sual) ve rub sinagi (kecilmis
movzulardan 20 sual) bir toxunusla yigilib tapsirilir; "Bu gunun dersi"
kartinda isinme; sagird uc tapsirigi gorur."""
import time
import psycopg2, psycopg2.extras
from playwright.sync_api import sync_playwright
from _qurulum import qrup_yarat, qrup_formu, ana_ekran, sagird_formu

PANEL   = "http://127.0.0.1:8010/muellim/index.html?yeni=0"
#  kohne muellim ekrani (?yeni=0): test o ekran ucun yazilib; yeni dizayni e2e_qrup_sekme, e2e_kecid, e2e_sira* yoxlayir
STUDENT = "http://127.0.0.1:8010/sagird/index.html"
CHROME  = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
DSN     = "host=/tmp port=55432 user=postgres dbname=panel_e2e"
TEST_CFG = """window.CFG = {
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_ANON_KEY: "test-anon-key",
  STUDENT_URL: "http://127.0.0.1:8010/sagird/",
  PARENT_URL:  "http://127.0.0.1:8010/valideyn/",
  SHOW_PLANS: false
};"""
BLOCK = "**://*.supabase.co/**"

fails = []
def ok(cond, label, extra=""):
    print(("  OK   " if cond else "  FAIL ") + label + (("  " + str(extra)) if extra else ""), flush=True)
    if not cond: fails.append(label)

def db(sql, args=None, one=False):
    with psycopg2.connect(DSN, cursor_factory=psycopg2.extras.RealDictCursor) as c, c.cursor() as cur:
        cur.execute(sql, args or ())
        if cur.description:
            return cur.fetchone() if one else cur.fetchall()

db("""
delete from public.plan_exams; delete from public.question_stats; delete from public.practice; delete from public.mistakes;
delete from public.feedback; delete from public.question_reports; delete from public.parent_sessions;
delete from public.class_plan_items; delete from public.class_plans;
delete from public.attempt_answers; delete from public.attempts; delete from public.assignments;
delete from public.student_sessions; delete from public.students; delete from public.classes;
delete from public.test_questions tq using public.tests t where t.id = tq.test_id and t.owner_type = 'educator';
delete from public.tests where owner_type = 'educator'; delete from public.subscriptions;
delete from public.account_members; delete from public.accounts; delete from public.user_roles;
delete from public.profiles; delete from auth.users;""")

EMAIL = "paket%d@t.az" % int(time.time())

def page(ctx, w, h):
    pg = ctx.new_page(); pg.set_viewport_size({"width": w, "height": h})
    pg.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=TEST_CFG))
    pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)))
    pg.route(BLOCK, lambda r: (fails.append("XARICI SORGU: " + r.request.url), r.abort()))
    pg.on("dialog", lambda d: (fails.append("DIALOQ: " + d.message), d.dismiss()))
    return pg

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    ctx = br.new_context()
    pg = page(ctx, 430, 1000)

    print("A · Hazırlıq: müəllim (abunəli), qrup, şagird, dərs planı")
    pg.goto(PANEL); pg.wait_for_selector("#btnAuth", timeout=15000)
    pg.click("#btnSwap")
    pg.fill("#fname", "Paket Müəllim"); pg.fill("#email", EMAIL)
    pg.fill("#pass", "parol1234"); pg.click("#btnAuth")
    pg.wait_for_selector("#btnSetup", timeout=15000)
    pg.fill("#aname", "Paket hesabı"); pg.click("#btnSetup")
    qrup_yarat(pg, "3-cü sinif", "3", t=15000)
    sagird_formu(pg)
    pg.fill("#sname", "Ayan Bir"); pg.click("#btnStu"); pg.wait_for_selector(".stu", timeout=15000)
    GID  = db("select id::text i from public.classes limit 1", one=True)["i"]
    AID  = db("select id::text i from public.accounts limit 1", one=True)["i"]
    CODE = db("select login_code c from public.students limit 1", one=True)["c"]
    db("""insert into public.subscriptions (account_id, plan_id, status, current_period_end)
          select %s, p.id, 'active', now() + interval '30 days' from public.plans p where p.slug='repetitor-25'""", (AID,))
    pg.reload(); pg.wait_for_selector("#gTabs", timeout=15000); pg.click("#gTabs [data-v='p']")
    pg.wait_for_selector("#btnPlOpen", timeout=15000); pg.click("#btnPlOpen"); pg.wait_for_selector("#btnPlMk", timeout=8000)
    pg.wait_for_function("document.querySelectorAll('#plSub option').length > 1", timeout=8000)
    pg.select_option("#plSub", "riyaziyyat"); pg.select_option("#plLev", "3"); pg.click("#btnPlMk")
    pg.wait_for_selector(".plan .plhead", timeout=15000)
    PLAN = db("select id::text i from public.class_plans limit 1", one=True)["i"]
    NIT = db("select count(*) n from public.class_plan_items", one=True)["n"]
    ok(pg.locator(".plpack").count() == 1 and "Dərs paketi" in pg.locator(".plpack").inner_text(), "plan kartinda «Dərs paketi» linki")

    print("B · Paket ekranı: cədvəl (isinmə bağlıdır)")
    pg.locator(".plpack").click(); pg.wait_for_selector(".pktab", timeout=15000)
    ok(pg.locator(".pkr").count() == NIT, "her movzu bir setir", (pg.locator(".pkr").count(), NIT))
    #  30.09: ISINME BAGLIDIR (DERS_HAZIR = false) - rpc_pack_warm hele fesil hovuzundan yigir,
    #  ders nisanini oxumur.  Sutun gorunmur, duyme yoxdur.  Acilanda bu hisse geri yazilacaq.
    ok(pg.locator(".pkr [data-pkwarm]").count() == 0 and pg.locator(".pktab.nowarm").count() == 1,
       "isinme sutunu bagli (30.09, DERS_HAZIR)")
    ok(pg.locator(".pkr [data-pkhw]").count() == 0 and pg.locator(".pkr .pkc.no").count() == NIT, "kecilmemis movzuda ev tapsirigi yoxdur")
    ok(pg.locator("#pkExam").is_disabled(), "sinaq: kecilmis movzu yoxdur - duyme bagli")

    print("C · Keçildi → ev tapşırığı 10 sual; sınaq keçilmiş mövzulardan")
    pg.goto(PANEL + "#/g/" + GID); pg.reload(); pg.wait_for_selector("#gTabs", timeout=15000); pg.click("#gTabs [data-v='p']")
    pg.wait_for_selector("[data-pldone]", timeout=15000); pg.locator("[data-pldone]").click()
    pg.wait_for_selector("[data-plskip]", timeout=15000); pg.locator("[data-plskip]").click()
    pg.goto(PANEL + "#/pk/" + PLAN); pg.reload(); pg.wait_for_selector(".pktab", timeout=15000)
    fr = pg.locator(".pkr").first
    ok("done" in (fr.get_attribute("class") or "") and fr.locator("[data-pkhw]").count() == 1, "kecilmis movzuda ev tapsirigi duymesi")
    fr.locator("[data-pkhw]").click(); pg.wait_for_selector("#pkMsg .ok", timeout=20000)
    ok("Ev tapşırığı yığıldı" in pg.inner_text("#pkMsg"), "ev tapsirigi yigildi", pg.inner_text("#pkMsg"))
    H = db("select (select count(*) from public.test_questions tq where tq.test_id=i.test_id) n from public.class_plan_items i order by ord limit 1", one=True)
    ok(H["n"] == 10, "ev tapsirigi 10 sual", H)
    ok("son sınaqdan sonra 1 mövzu keçilib" in pg.inner_text(".pkexam") and not pg.locator("#pkExam").is_disabled(), "sinaq: 1 movzu gozleyir")
    pg.fill("#pkCnt", "12"); pg.click("#pkExam"); pg.wait_for_selector("#pkMsg .ok", timeout=25000)
    ok("Sınaq yığıldı" in pg.inner_text("#pkMsg") and "1 mövzu" in pg.inner_text("#pkMsg"), "sinaq yigildi", pg.inner_text("#pkMsg"))
    E = db("select t.title, (select count(*) from public.test_questions tq where tq.test_id=t.id) n, cardinality(e.item_ids) k from public.plan_exams e join public.tests t on t.id=e.test_id", one=True)
    ok(E and E["title"].startswith("Rüb sınağı") and E["n"] == 12 and E["k"] == 1, "sinaq bazada: 12 sual, 1 movzu", E)
    ok(pg.locator(".pkexr").count() == 1 and "hələ yazan yoxdur" in pg.inner_text(".pkexl"), "sinaq siyahida")
    ok(pg.locator(".pkr").first.locator(".pkex").count() == 1, "movzuda «sınaq» nisani")
    ok(pg.locator("#pkExam").is_disabled() and pg.locator("#pkExamAll").count() == 1, "sinaqdan sonra gozleyen 0, «Hamısından» var")

    print("D · Bu günün dərsi: isinmə bağlıdır (30.09)")
    pg.goto(PANEL + "#/g/" + GID); pg.reload(); pg.wait_for_selector("#prep", timeout=15000); pg.wait_for_timeout(800)
    ok(pg.locator("#prepWarm").count() == 0, "«isinmə 5 sual» duymesi yoxdur (DERS_HAZIR)")

    print("E · Şagird tapşırıqları görür")
    sp = page(ctx, 390, 844)
    sp.goto(STUDENT); sp.wait_for_selector("#btnIn", timeout=15000)
    sp.fill("#code", CODE); sp.click("#btnIn"); sp.wait_for_selector(".test", timeout=15000)
    st = sp.inner_text("body")
    #  isinme bagli oldugu ucun: ev tapsirigi + sinaq
    ok(sp.locator(".test.asg").count() == 2 and "İsinmə" not in st and "Rüb sınağı" in st, "ev tapsirigi ve sinaq tapsiriqlarda", sp.locator(".test.asg").count())

    br.close()

print()
if fails:
    print("XETA:", len(fails)); [print("  -", f) for f in fails]; raise SystemExit(1)
print("hamisi kecdi")
