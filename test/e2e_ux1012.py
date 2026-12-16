#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GPT 10.12 — bütöv istifadə yoxlamasının təsdiqlənmiş problemləri (kod).

  M1  vərəq: qrup + son tarix + cəhd seçilib → «Test müddəti» dəyişir → heç biri itmir (e2e_vaxt-da da);
      «Adı dəyiş» → saxla → forma (qrup, Kimə, tarix, cəhd) qalır
  M3  qrupun içindən ümumi menyu «Test yığ» → generator qrupun sinfi + alıcı həmin qrup;
      İcmaldan → «Heç kimə», köhnə qrup daşınmır
  M4  müəllim: şagird Xülasə «Son nəticələr» sətri → həmin cəhdin cavabları yerində açılır
  M8  şagird: 2 cəhdli tapşırıqda 1-ci cəhddən sonra düzgün variant VƏ izah gizli (953/954), 2-ci cəhddən sonra açılır
  M6  tapşırıq nəticələri: «Suallar və bütün variantlar» yuxarıda → vərəq suallar açıq
  390 / 1280 ekran şəkli, yana sürüşmə yoxdur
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

T = int(time.time()); MAIL = "ux1012%d@t.az" % T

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

def att(sid, tid, cid, pct, ago, n_ok):
    a = db("""insert into public.attempts (test_id, student_id, class_id, status, percent, score, max_score, started_at, finished_at)
              values (%s, %s, %s, 'submitted', %s, %s, 5, now() - %s::interval, now() - %s::interval)
              returning id::text i""", (tid, sid, cid, pct, n_ok, ago, ago), one=True)["i"]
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
    GA = klass(acc, uid, "A birinci qrup", "4", "UXK1012A")
    G3 = klass(acc, uid, "Ucuncu qrup", "3", "UXK1012B")
    stu(acc, G3, uid, "Neticeli Sagird", "UXN%d" % (T % 10000))
    SID = db("select id::text i from public.students where full_name='Neticeli Sagird'", one=True)["i"]
    T1 = db("select id::text i from public.tests where slug='riy-3-qarisiq-1'", one=True)["i"]
    T1N = db("select title from public.tests where id=%s", (T1,), one=True)["title"]
    db("insert into public.assignments (class_id, test_id, assigned_by) values (%s, %s, %s)", (G3, T1, uid))
    A1 = att(SID, T1, G3, 60, "2 days", 3)
    #  muellimin «Heç kimə» ile yigdigi test (vereq ucun)
    TV = db("""insert into public.tests (owner_type, owner_id, program_id, subject_id, level_id, title, status, is_free)
               select 'educator', %s, t.program_id, t.subject_id, t.level_id, 'Vereq yoxlama', 'published', true
                 from public.tests t where t.slug='riy-3-qarisiq-1' returning id::text i""", (uid,), one=True)["i"]
    db("""insert into public.test_questions (test_id, question_id, ord)
          select %s, question_id, ord from public.test_questions where test_id=%s""", (TV, T1))
    #  M8: 2 cehdli tapsiriq - cehd qalanda duzgun variant VE izah gizli (953/954)
    G4 = klass(acc, uid, "Dorduncu qrup", "3", "UXK1012C")
    db("insert into public.assignments (class_id, test_id, assigned_by, max_attempts) values (%s, %s, %s, 2)", (G4, T1, uid))
    NQ = db("select count(*) n from public.test_questions where test_id=%s", (T1,), one=True)["n"]
    NEX = db("""select count(*) n from public.test_questions tq join public.questions q on q.id = tq.question_id
                 where tq.test_id=%s and coalesce(btrim(q.explanation), '') <> ''""", (T1,), one=True)["n"]
    SCODE = {}
    for W0 in (1280, 390):
        kod = "UXS%d%d" % (W0 % 100, T % 10000)
        stu(acc, G4, uid, "Cehd Sagird%d" % W0, kod); SCODE[W0] = kod
    ok(NEX > 0, "hazırlıq: testdə izahlı sual var", NEX)
    ok(True, "hazırlıq")

    for W, H in [(1280, 1000), (390, 844)]:
        print("— en %d" % W)
        ctx, pg = context(br, W, H)
        daxil(pg)

        print("M3 · qrupun içindən ümumi «Test yığ»")
        pg.goto(PANEL + "#/g/" + G3); pg.wait_for_timeout(2500)
        menu = "#bnav a[href='#/gen']" if W < 900 else "#snav a[href='#/gen']"
        pg.click(menu); pg.wait_for_selector("#gsub", timeout=20000); pg.wait_for_timeout(2000)
        on_l = pg.eval_on_selector_all(".chip.on[data-l]", "l => l.map(e => e.getAttribute('data-l'))")
        ok(on_l == ["3"], "sinif qrupun sinfi (3)", on_l)
        ok(pg.eval_on_selector("#gAsg", "e => e.value") == G3, "Kimə: həmin qrup", pg.eval_on_selector("#gAsg", "e => e.value"))
        pg.screenshot(path=SHOT + "/m3_gen_%d.png" % W, full_page=True)
        pg.goto(PANEL + "#/"); pg.wait_for_timeout(2000)
        pg.click(menu); pg.wait_for_selector("#gsub", timeout=20000); pg.wait_for_timeout(1500)
        ok(pg.eval_on_selector("#gAsg", "e => e.value") == "", "İcmaldan: «Heç kimə» — köhnə qrup daşınmır",
           pg.eval_on_selector("#gAsg", "e => e.value"))

        print("M1 · «Adı dəyiş» formanı sıfırlamır")
        db("delete from public.assignments where test_id=%s", (TV,))
        pg.goto(PANEL + "#/t/" + TV); pg.wait_for_selector("#pCls", timeout=20000); pg.wait_for_timeout(800)
        day = (datetime.date.today() + datetime.timedelta(days=6)).isoformat()
        pg.select_option("#pCls", G3); pg.fill("#pDate", day); pg.select_option("#pTry", "2")
        pg.select_option("#pLimSel", "10"); pg.wait_for_timeout(1500)
        ok(pg.eval_on_selector("#pCls", "e => e.value") == G3 and pg.eval_on_selector("#pDate", "e => e.value") == day,
           "müddət dəyişəndə qrup və tarix qalır")
        hs = [pg.eval_on_selector(x, "e => e.getBoundingClientRect().height") for x in (".dfld", "#pTry", "#pLimSel")]
        ok(min(hs) >= 44, "tarix / cəhd / müddət ≥ 44 px", hs)
        pg.locator("#pLimSel").scroll_into_view_if_needed()
        pg.screenshot(path=SHOT + "/m1_form_%d.png" % W, full_page=True)
        pg.click("#pMore > summary"); pg.wait_for_timeout(300)
        ok(pg.locator("#pLim").count() == 0, "«Digər əməliyyatlar»da müddət təkrarlanmır")
        pg.click("#btnTRen"); pg.wait_for_selector("#tTitle", timeout=5000)
        pg.fill("#tTitle", "Vereq yoxlama %d" % W); pg.click("#btnTSave"); pg.wait_for_timeout(2500)
        ok(pg.eval_on_selector("#pCls", "e => e.value") == G3 and pg.eval_on_selector("#pDate", "e => e.value") == day
           and pg.eval_on_selector("#pTry", "e => e.value") == "2" and pg.eval_on_selector("#pLimSel", "e => e.value") == "10",
           "ad dəyişəndən sonra qrup, tarix, cəhd, müddət qalır")
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur (vərəq)", scroll_x(pg))

        print("M7 · «Test ver» ekranında son tarix sözlə")
        pg.goto(PANEL + "#/a/%s/t" % G3); pg.wait_for_selector("#aDateTxt", timeout=20000); pg.wait_for_timeout(500)
        ok("Seçilməyib" in pg.inner_text("#aDateTxt"), "boş tarix: «Seçilməyib — açıq qalır» (mm/dd/yyyy yox)")
        pg.fill("#aDate", day); pg.wait_for_timeout(200)
        ok(str(int(day[-2:])) + " " in pg.inner_text("#aDateTxt") and "2026" in pg.inner_text("#aDateTxt") or "2027" in pg.inner_text("#aDateTxt"),
           "seçilən tarix sözlə", pg.inner_text("#aDateTxt"))
        ok(pg.eval_on_selector("#aForm .dfld", "e => e.getBoundingClientRect().height") >= 44 if pg.locator("#aForm .dfld").count() else
           pg.eval_on_selector(".dfld", "e => e.getBoundingClientRect().height") >= 44, "tarix sahəsi ≥ 44 px")

        print("M4 · Xülasə «Son nəticələr» → cavablar")
        pg.goto(PANEL + "#/s/%s/%s" % (SID, G3)); pg.wait_for_selector("#stuSon", timeout=20000); pg.wait_for_timeout(1200)
        b = pg.locator('#stuSon [data-son="%s"]' % A1)
        ok(b.count() == 1 and b.evaluate("e => e.tagName") == "BUTTON", "sətir düymədir")
        ok(b.evaluate("e => e.getBoundingClientRect().height") >= 44, "sətir ≥ 44 px")
        b.click(); pg.wait_for_timeout(1800)
        sh = pg.locator("#son-" + A1)
        ok(sh.is_visible() and b.get_attribute("aria-expanded") == "true" and len(sh.inner_text()) > 20,
           "bir toxunuşla həmin cəhdin cavabları açılır", sh.inner_text()[:80].replace("\n", " "))
        pg.screenshot(path=SHOT + "/m4_son_%d.png" % W, full_page=True)
        b.click(); pg.wait_for_timeout(300)
        ok(not sh.is_visible(), "ikinci toxunuş bağlayır")
        ok(scroll_x(pg) <= 0, "yana sürüşmə yoxdur (şagird)", scroll_x(pg))

        print("M6 · nəticələrdə «Suallar və bütün variantlar»")
        aid = db("select id::text i from public.assignments where test_id=%s and class_id=%s", (T1, G3), one=True)["i"]
        pg.goto(PANEL + "#/ar/" + aid); pg.wait_for_selector("#arPaper", timeout=20000); pg.wait_for_timeout(800)
        top_link = pg.eval_on_selector("#arPaper", "e => e.getBoundingClientRect().top")
        top_list = pg.eval_on_selector("#arList", "e => e.getBoundingClientRect().top")
        ok(top_link < top_list and "Suallar və bütün variantlar" in pg.inner_text("#arPaper"), "keçid şagird siyahısından yuxarıdadır")
        pg.screenshot(path=SHOT + "/m6_ar_%d.png" % W, full_page=False)
        pg.click("#arPaper"); pg.wait_for_selector("#qFold", timeout=20000); pg.wait_for_timeout(800)
        ok(pg.eval_on_selector("#qFold", "e => e.open") is True and pg.locator(".paper .popt.ok").count() >= 1,
           "hazır testin vərəqi açılır (əvvəl «Bu test sizin deyil»), suallar açıq, düzgün variantlar işarəli")
        pg.click("#pMore > summary"); pg.wait_for_timeout(300)
        ok(pg.locator("#btnTRen").count() == 0 and pg.locator("#btnTDel").count() == 0 and pg.locator("#pLimSel").count() == 0,
           "hazır testdə ad / müddət / sil yoxdur (yalnız oxunur)")
        pg.screenshot(path=SHOT + "/m6_paper_%d.png" % W, full_page=True)
        print("M8 · şagird: cəhd qalanda düzgün variant və izah gizli, sonra açılır")
        sp = ctx.new_page()
        sp.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
        sp.on("pageerror", lambda e: fails.append("JS xetasi (sagird): " + str(e)[:140]))
        sp.set_viewport_size({"width": W, "height": H})
        def isle(sp):
            sp.wait_for_selector(".test.asg", timeout=15000)
            sp.locator(".test.asg").first.click()
            for i in range(NQ):
                sp.wait_for_selector(".opt", timeout=8000)
                sp.locator(".opt").first.click(); sp.wait_for_timeout(120)
                if i + 1 < NQ: sp.click("#btnNext")
                else: sp.click("#btnFinish")
                sp.wait_for_timeout(300)
            sp.wait_for_selector(".ring", timeout=15000); sp.wait_for_timeout(500)
        sp.goto(STUDENT_APP); sp.wait_for_selector("#btnIn", timeout=15000)
        sp.fill("#code", SCODE[W]); sp.click("#btnIn")
        isle(sp)
        nw = sp.locator(".wrong").count()
        ok(sp.locator(".ansl.ar").count() == 0 and sp.locator(".ansl.ae").count() == 0,
           "1-ci cəhd: düzgün variant da, izah da göstərilmir", (sp.locator(".ansl.ar").count(), sp.locator(".ansl.ae").count()))
        if nw:
            ok(sp.locator(".wrong .ansl.ah").count() == nw and "Düzgün variant və izah" in sp.inner_text(".wrong .ansl.ah >> nth=0")
               and "cəhdlərin bitəndə" in sp.inner_text(".wrong .ansl.ah >> nth=0"),
               "hər səhv sualda «Düzgün variant və izah — cəhdlərin bitəndə görünəcək»", nw)
        ok("Bir də cəhd edə bilərsən" in sp.inner_text("#main"), "nəticədə «bir də cəhd edə bilərsən»")
        sp.screenshot(path=SHOT + "/m8_gizli_%d.png" % W, full_page=True)
        if W == 1280:
            sp.click("#btnHome"); isle(sp)
            ok(sp.locator(".ansl.ah").count() == 0 and (nw == 0 or sp.locator(".wrong .ansl.ar").count() == sp.locator(".wrong").count()),
               "2-ci cəhd (limit doldu): düzgün variant açılır")
            ok(sp.locator(".ansl.ae").count() >= 1, "2-ci cəhd: izah açılır", sp.locator(".ansl.ae").count())
            sp.screenshot(path=SHOT + "/m8_acik_%d.png" % W, full_page=True)
        ctx.close()
    br.close()

print("\nNETICE: " + ("HAMISI KECDI" if not fails else "%d XETA: %s" % (len(fails), "; ".join(fails))))
sys.exit(1 if fails else 0)
