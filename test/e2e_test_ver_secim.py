#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""«Test ver» seçimi — db/951, GPT 08.12 2-ci və 3-cü bənd.

  3-cü bənd — verilmiş test seçimdən itməsin:
  A  bu qrupa verilmiş test siyahıda qalır, «Bu qrupa verilib» yazılır, bölmənin sonundadır
  B  susmaya görə seçilən test verilməmiş testdir; verilmişi seçəndə forma gizlənir,
     «Nəticələrə bax» (#/ar/<tapşırıq>) və «Bu mövzudan yeni test yığ» görünür
  C  «Bu mövzudan yeni test yığ» generatoru həmin fənn və mövzu ilə açır
  D  yeni test verilir -> «Test ver» yenidən açılır -> həmin test yenə siyahıdadır («verilib»)
  2-ci bənd — siyahı qısa:
  E  ilk görünüş qrupun sinfi; «Öz testləriniz — digər siniflər» və «Digər siniflər» bağlıdır,
     basanda açılır / bağlanır
  F  axtarış bütün siniflərdə (bağlı bölmədəki test tapılır, bölmə özü açılır)
  G  390 / 1280: yana sürüşmə yoxdur, toxunma >= 44, ekran şəkli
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

CLEAN_PLAT = """delete from public.test_questions tq using public.tests t where t.id = tq.test_id and t.slug like 'e2e-tvs-%%';
                delete from public.tests where slug like 'e2e-tvs-%%';"""
db(CLEAN_PLAT)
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

T = int(time.time()); MAIL = "tv%d@t.az" % T

def context(br, w, h):
    ctx = br.new_context(viewport={"width": w, "height": h})
    pg = ctx.new_page()
    pg.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
    pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)[:140]))
    return ctx, pg

def daxil(pg):
    pg.goto(PANEL); pg.wait_for_timeout(700)
    pg.fill("#email", MAIL); pg.fill("#pass", "tvparol123"); pg.click("#btnAuth")
    pg.wait_for_timeout(3000)

def scroll_x(pg):
    return pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")

def copy_test(src_slug, title, level_code, owner=None, slug=None):
    tid = db("""insert into public.tests (owner_type, owner_id, program_id, subject_id, level_id, slug, title, status, is_free)
                select %s::test_owner, %s, t.program_id, t.subject_id, (select id from public.levels where code=%s),
                       %s, %s, 'published', true
                  from public.tests t where t.slug = %s returning id::text i""",
             ("educator" if owner else "platform", owner, level_code, slug, title, src_slug), one=True)["i"]
    db("""insert into public.test_questions (test_id, question_id, ord)
          select %s, question_id, ord from public.test_questions where test_id = (select id from public.tests where slug=%s)""",
       (tid, src_slug))
    return tid

def pick_open(pg, G):
    pg.goto(PANEL + "#/a/%s/t" % G)
    pg.wait_for_selector("#aList .trow", timeout=20000); pg.wait_for_timeout(500)

def row(pg, title):
    return pg.locator("#aList .trw").filter(has=pg.locator("b", has_text=title))

try:
  with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

    print("0 · Hazırlıq")
    ctx0, pg0 = context(br, 1280, 1000)
    pg0.goto(PANEL); pg0.wait_for_timeout(600); pg0.click("#btnSwap")
    pg0.fill("#fname", "Secim Muellim"); pg0.fill("#email", MAIL)
    pg0.fill("#pass", "tvparol123"); pg0.click("#btnAuth")
    pg0.wait_for_selector("#btnSetup", timeout=20000)
    pg0.fill("#aname", "Secim hesabi")
    pg0.click("#btnSetup"); pg0.wait_for_timeout(4500)
    ctx0.close()
    uid = db("select id::text i from auth.users where email=%s", (MAIL,), one=True)["i"]
    acc = db("select id::text i from public.accounts where owner_id=%s::uuid", (uid,), one=True)["i"]
    db("""insert into public.subscriptions (account_id, plan_id, status, current_period_end)
          select %s::uuid, p.id, 'active', now() + interval '30 days' from public.plans p where p.slug = 'repetitor-25'""", (acc,))
    G = db("""insert into public.classes (account_id, teacher_id, kind, name, join_code, level_id)
              select %s::uuid, %s::uuid, 'tutor_group', 'Secim qrupu', 'TVKOD003', l.id
                from public.levels l where l.code='3' returning id::text i""", (acc, uid), one=True)["i"]
    db("""insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code)
          values (%s, %s, %s, 'Sagird Bir', 'Sagird B.', %s)""", (acc, G, uid, "TVS%d" % (T % 10000)))
    #  asagi sinif platforma testleri (2-ci sinif) - «Digər siniflər» bolmesi ucun
    for i in range(1, 6):
        copy_test("riy-3-qarisiq-1", "Aşağı sinif testi %d" % i, "2", slug="e2e-tvs-%d" % i)
    copy_test("riy-3-qarisiq-1", "Öz testim üçüncü", "3", owner=uid)
    copy_test("riy-3-qarisiq-1", "Öz testim ikinci sinif", "2", owner=uid)
    T1 = db("select id::text i from public.tests where slug='riy-3-vurma-1'", one=True)["i"]
    TOP1 = db("""select q.topic_id::text i from public.test_questions tq join public.questions q on q.id=tq.question_id
                  where tq.test_id=%s group by q.topic_id order by count(*) desc limit 1""", (T1,), one=True)["i"]
    A1 = db("""insert into public.assignments (class_id, test_id, assigned_by, closes_at)
               values (%s, %s, %s, now() + interval '5 days') returning id::text i""", (G, T1, uid), one=True)["i"]
    ok(True, "hazırlıq: 3-cü sinif qrupu, verilmiş «Vurma cədvəli — 1», 5 aşağı sinif testi, 2 öz testi")

    for W, H in [(1280, 1000), (390, 844)]:
        print("— en %d" % W)
        ctx, pg = context(br, W, H)
        daxil(pg)
        pick_open(pg, G)

        print("E · İlk görünüş")
        heads = pg.eval_on_selector_all("#aList .tgh", "l => l.map(e => e.textContent)")
        ok(any("Hazır testlər" in h and "3-cü sinif" in h for h in heads), "başlıq «Hazır testlər · 3-cü sinif»", heads)
        #  GPT 16.12: ilk gorunusde yalniz bu sinfin VERILMEMIS hazir testleri; oz testleri ve verilmisler ayrica bagli
        secs = pg.locator("#aList .tsec")
        st = secs.all_inner_texts()
        keys = pg.eval_on_selector_all("#aList .tsec", "l => l.map(e => e.getAttribute('data-sec'))")
        #  1280-də D addımı «Öz testim üçüncü»nü verir - 390-da o artıq «Bu qrupa verilib»dədir
        exp = ["ownHere", "given", "ownOther", "lower"] if W == 1280 else ["given", "ownOther", "lower"]
        ok(keys == exp, "bağlı bölmələr: öz (bu sinif), Bu qrupa verilib, öz — digər, Digər siniflər", (keys, st))
        ok(row(pg, "Aşağı sinif testi").count() == 0 and row(pg, "Öz testim ikinci sinif").count() == 0
           and row(pg, "Öz testim üçüncü").count() == 0 and row(pg, "Vurma cədvəli — 1").count() == 0,
           "bağlı bölmələrin testləri ilk görünüşdə yoxdur")
        ok(pg.eval_on_selector("#aList", "e => e.classList.contains('scroll')") is False, "siyahıda daxili sürüşmə yoxdur")
        ok(pg.locator("#tvChoice #btnGenHere").count() == 1 and pg.locator("#tvChoice #btnPickHere").count() == 1,
           "yuxarıda «Yeni test hazırla» / «Hazır test seç»")
        ok(secs.nth(0).bounding_box()["height"] >= 44, "bölmə düyməsi >= 44")
        n0 = pg.locator("#aList .trow").count()

        print("A · Verilmiş test itmir - «Bu qrupa verilib» bölməsində")
        pg.click('#aList .tsec[data-sec="given"]'); pg.wait_for_timeout(300)
        rv = row(pg, "Vurma cədvəli — 1")
        ok(rv.count() == 1, "verilmiş test siyahıdadır (bölmə açılanda)")
        ok("Bu qrupa verilib" in rv.inner_text(), "«Bu qrupa verilib» yazılır", rv.inner_text().replace("\n", " | "))

        print("B · Seçim")
        ok(pg.locator("#aGiven.hide").count() == 1 and pg.locator("#aForm:not(.hide)").count() == 1,
           "susmaya görə verilməmiş test seçilib, forma görünür")
        sel = pg.eval_on_selector("#aTest", "e => e.value")
        ok(sel != T1, "seçilən test verilmiş deyil")
        rv.locator(".trow").click(); pg.wait_for_timeout(300)
        ok(pg.locator("#aGiven:not(.hide)").count() == 1 and pg.locator("#aForm.hide").count() == 1,
           "verilmiş test seçiləndə forma gizlənir, vəziyyət görünür")
        ok("artıq verilib" in pg.inner_text("#aGiven"), "mətn: bu qrupa artıq verilib")
        ok(pg.get_attribute("#aGivenRes", "href") == "#/ar/" + A1, "«Nəticələrə bax» -> #/ar/<tapşırıq>", pg.get_attribute("#aGivenRes", "href"))
        for b in ["#aGivenRes", "#aGivenGen"]:
            ok(pg.locator(b).bounding_box()["height"] >= 44, b + " >= 44")
        pg.screenshot(path=SHOT + "/tv_%d_verilib.png" % W, full_page=True)
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur (verilmiş seçili)", scroll_x(pg))
        pg.click("#aGivenRes"); pg.wait_for_selector("#arList", timeout=15000)
        ok(pg.evaluate("location.hash") == "#/ar/" + A1, "nəticələr açılır")
        pg.go_back(); pg.wait_for_selector("#aList .trow", timeout=15000); pg.wait_for_timeout(400)
        ok(pg.evaluate("location.hash") == "#/a/%s/t" % G, "brauzer geri -> Test ver")
        row(pg, "Qarışıq riyaziyyat — 1").locator(".trow").click(); pg.wait_for_timeout(200)
        ok(pg.locator("#aForm:not(.hide)").count() == 1 and pg.locator("#aGiven.hide").count() == 1, "başqa test seçəndə forma qayıdır")

        if pg.locator('#aList .tsec[data-sec="given"][aria-expanded="true"]').count():
            pg.click('#aList .tsec[data-sec="given"]'); pg.wait_for_timeout(200)
        print("G · «Suallara bax» vərəqi qrup seçili, suallar açıq açır")
        row(pg, "Qarışıq riyaziyyat — 1").locator(".trow").click(); pg.wait_for_timeout(200)
        ok(pg.locator("#aPrev:not(.hide)").count() == 1 and pg.locator("#aPrev").bounding_box()["height"] >= 44, "«Suallara bax» görünür, ≥ 44 px")
        pg.click("#aPrev"); pg.wait_for_selector("#qFold", timeout=20000); pg.wait_for_timeout(800)
        ok(pg.eval_on_selector("#qFold", "e => e.open") is True, "vərəqdə suallar açıq")
        ok(pg.eval_on_selector("#pCls", "e => e.value") == G, "vərəqdə qrup seçili gəlir")
        pg.go_back(); pg.wait_for_selector("#aList .trow", timeout=15000); pg.wait_for_timeout(400)

        print("E · Bölmələr açılır / bağlanır")
        pg.locator('#aList .tsec[data-sec="lower"]').click(); pg.wait_for_timeout(300)
        ok(row(pg, "Aşağı sinif testi").count() == 5, "«Digər siniflər» açılır (5 test)")
        ok(pg.locator('#aList .tsec[data-sec="lower"]').get_attribute("aria-expanded") == "true", "aria-expanded true")
        pg.screenshot(path=SHOT + "/tv_%d_acik.png" % W, full_page=True)
        pg.locator('#aList .tsec[data-sec="lower"]').click(); pg.wait_for_timeout(300)
        ok(row(pg, "Aşağı sinif testi").count() == 0, "yenidən basanda bağlanır")
        pg.locator('#aList .tsec[data-sec="ownOther"]').click(); pg.wait_for_timeout(300)
        ok(row(pg, "Öz testim ikinci sinif").count() == 1, "«Öz testləriniz — digər siniflər» açılır")
        pg.locator('#aList .tsec[data-sec="ownOther"]').click(); pg.wait_for_timeout(200)

        #  butun bolmeler baglidir - ilk gorunusle muqayise ucun
        for _ in range(5):
            op = pg.locator('#aList .tsec[aria-expanded="true"]')
            if not op.count(): break
            op.first.click(); pg.wait_for_timeout(200)
        print("F · Axtarış bütün siniflərdə")
        if pg.locator("#aQ").count():
            ok("bütün siniflərdə" in (pg.get_attribute("#aQ", "placeholder") or ""), "axtarışın əhatəsi yazılıb")
            pg.fill("#aQ", "Aşağı sinif testi 3"); pg.wait_for_timeout(300)
            ok(row(pg, "Aşağı sinif testi 3").count() == 1, "bağlı bölmədəki test tapılır")
            pg.fill("#aQ", "yoxdur-bele-test"); pg.wait_for_timeout(300)
            ok("Bütün siniflərdə axtarıldı" in pg.inner_text("#aList"), "tapılmayanda: bütün siniflərdə axtarıldı")
            pg.fill("#aQ", ""); pg.wait_for_timeout(300)
            ok(pg.locator("#aList .trow").count() == n0, "axtarış silinəndə ilk görünüş qayıdır")
        else:
            ok(False, "axtarış qutusu yoxdur")

        pg.screenshot(path=SHOT + "/tv_%d.png" % W, full_page=True)
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur", scroll_x(pg))

        if W == 1280:
            print("C · Bu mövzudan yeni test")
            if pg.locator('#aList .tsec[data-sec="given"][aria-expanded="false"]').count():
                pg.click('#aList .tsec[data-sec="given"]'); pg.wait_for_timeout(300)
            row(pg, "Vurma cədvəli — 1").locator(".trow").click(); pg.wait_for_timeout(200)
            pg.click("#aGivenGen"); pg.wait_for_selector("#gsub", timeout=20000); pg.wait_for_timeout(2500)
            ok(pg.evaluate("location.hash") == "#/gen", "generator açılır")
            ok(pg.eval_on_selector("#gsub", "e => e.value") == "riyaziyyat", "fənn riyaziyyat seçili")
            on_t = pg.eval_on_selector_all("#gTop .chip.on", "l => l.map(e => e.getAttribute('data-t'))")
            ok(TOP1 in on_t, "testin mövzusu seçili", on_t)

            print("D · Yeni test verilir, köhnəsi yenə görünür")
            pick_open(pg, G)
            pg.click('#aList .tsec[data-sec="ownHere"]'); pg.wait_for_timeout(300)
            row(pg, "Öz testim üçüncü").locator(".trow").click(); pg.wait_for_timeout(200)
            pg.click("#btnAsg"); pg.wait_for_timeout(2500)
            ok(pg.evaluate("location.hash") == "#/a/" + G, "verildi -> Tapşırıqlar")
            pick_open(pg, G)
            pg.click('#aList .tsec[data-sec="given"]'); pg.wait_for_timeout(300)
            r3 = row(pg, "Öz testim üçüncü")
            ok(r3.count() == 1 and "Bu qrupa verilib" in r3.inner_text(), "yeni verilən test seçimdə qalır, «verilib»")
            ok(row(pg, "Vurma cədvəli — 1").count() == 1, "köhnə verilmiş test də qalır")
            n_as = db("select count(*) n from public.assignments where class_id=%s", (G,), one=True)["n"]
            ok(n_as == 2, "iki ayrı tapşırıq (təkrar yox)", n_as)
        ctx.close()
    br.close()
finally:
    db(CLEAN_PLAT)

print("\nNETICE: " + ("HAMISI KECDI" if not fails else "%d XETA: %s" % (len(fails), "; ".join(fails))))
sys.exit(1 if fails else 0)
