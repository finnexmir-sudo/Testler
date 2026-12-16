#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tapsiriq axini: muellim test teyin edir, sagird onu gorur ve isleyir."""
import os, sys, datetime
import psycopg2, psycopg2.extras
from playwright.sync_api import sync_playwright
from _qurulum import qrup_yarat, qrup_formu, ana_ekran, sagird_formu

PANEL   = "http://127.0.0.1:8010/muellim/index.html?yeni=0"
#  kohne muellim ekrani (?yeni=0): test o ekran ucun yazilib; yeni dizayni e2e_qrup_sekme, e2e_kecid, e2e_sira* yoxlayir
STUDENT = "http://127.0.0.1:8010/sagird/index.html"
CHROME  = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
DSN     = "host=/tmp port=55432 user=postgres dbname=panel_e2e"
BLOCK   = "**://*.supabase.co/**"
TEST_CFG = """window.CFG = {
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_ANON_KEY: "test-anon-key",
  STUDENT_URL: "https://example.test/Testler/"
};"""

fails = []
def ok(cond, label, extra=""):
    print(("  OK   " if cond else "  FAIL ") + label + (("  " + str(extra)) if extra else ""),
          flush=True)
    if not cond: fails.append(label)

def db(sql, args=None, one=False):
    with psycopg2.connect(DSN, cursor_factory=psycopg2.extras.RealDictCursor) as c, c.cursor() as cur:
        cur.execute(sql, args or ())
        if cur.description:
            return cur.fetchone() if one else cur.fetchall()

# ------------------------------------------------ hazirliq
# Muellim UI-dan qeydiyyatdan kecir: mock-un parol yaddasi yalniz
# signup-la dolur, birbasa auth.users setri ile giris mumkun deyil.
db("""
delete from public.attempt_answers; delete from public.attempts;
delete from public.assignments;     delete from public.student_sessions;
delete from public.students;        delete from public.classes;
-- muellim testleri/suallari da silinir - suite sirasindan asililiq olmasin
delete from public.test_questions tq using public.tests t
 where t.id = tq.test_id and t.owner_type = 'educator';
delete from public.tests where owner_type = 'educator';
delete from public.question_options o using public.questions q
 where q.id = o.question_id and q.owner_type = 'educator';
delete from public.questions where owner_type = 'educator';
delete from public.account_members; delete from public.accounts;
delete from public.user_roles;      delete from auth.users;
""")
if not db("select 1 from public.tests where owner_type='platform' limit 1", one=True):
    db(open("db/07_seed_tests.sql", encoding="utf-8").read())

# Duzgun cavablar - test ozu ucun, imtiyazli rolda
KEY = {r["qid"]: r["oid"] for r in db("""
  select q.id::text qid, o.id::text oid
    from public.questions q
    join public.test_questions tq on tq.question_id = q.id
    join public.tests t on t.id = tq.test_id and t.slug = 'riy-3-vurma-1'
    join public.question_options o on o.question_id = q.id and o.is_correct""")}

with sync_playwright() as pw:
    br  = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 430, "height": 900})

    def new_ctx_page():
        '''Ayri kontekst: sagird sessiyasi localStorage-de saxlanir,
           eyni kontekstde ikinci sagird avtomatik birincinin
           sessiyasi ile acilirdi.'''
        c = br.new_context(viewport={"width": 430, "height": 900})
        pg = c.new_page()
        pg.route("**/config.js*", lambda r: r.fulfill(
            status=200, content_type="application/javascript", body=TEST_CFG))
        pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)))
        pg.route(BLOCK, lambda r: (fails.append("XARICI SORGU: " + r.request.url), r.abort()))
        return c, pg

    def new_page():
        pg = ctx.new_page()
        pg.route("**/config.js*", lambda r: r.fulfill(
            status=200, content_type="application/javascript", body=TEST_CFG))
        pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)))
        pg.route(BLOCK, lambda r: (fails.append("XARICI SORGU: " + r.request.url), r.abort()))
        return pg

    # ---------------------------------------------------- muellim
    pg = new_page()
    pg.goto(PANEL); pg.wait_for_timeout(400)
    pg.click("#btnSwap")
    pg.fill("#fname", "Muellim"); pg.fill("#email", "t@t.az")
    pg.fill("#pass", "parol1234"); pg.click("#btnAuth")
    pg.wait_for_selector("#btnSetup", timeout=8000)
    pg.fill("#aname", "Riyaziyyat qrupu"); pg.click("#btnSetup")
    qrup_yarat(pg, "3-B qrupu", "3", t=15000)
    sagird_formu(pg)
    pg.fill("#sname", "Aysu Məmmədova"); pg.click("#btnStu")
    pg.wait_for_selector(".stu", timeout=8000)

    GID  = db("select id::text i from public.classes", one=True)["i"]
    CODE = db("select login_code c from public.students", one=True)["c"]

    print("A · Tapşırıqlar ekranı")
    pg.wait_for_selector("#btnAsgs", timeout=8000)
    ok(True, "qrup ekraninda 'Tapsiriqlar' duymesi var")
    pg.click("#btnAsgs")
    pg.wait_for_selector("#asgList", state="attached", timeout=8000)   # 04.10: #fp gizlidir - yukleme gostericisi #asgList
    ok("/a/" + GID in pg.url, "tapsiriq ekraninin oz unvani var", pg.url.split("#")[-1])
    ok(pg.is_checked("#fp"), "serbest mesq bazada ilkin olaraq ACIQDIR (ayar gizlidir, deyer yerindedir)")
    ok("Hələ tapşırıq verilməyib" in pg.inner_text("#asgList"), "bos veziyyet aydindir")
    pg.wait_for_function("document.querySelectorAll('#aTest option').length > 0",
                         timeout=8000)
    n = pg.locator("#aTest option").count()
    ok(n >= 3, "teyin edile bilen testler yuklenir", n)
    labels = pg.locator("#aTest option").all_inner_texts()
    dup = [t for t in labels
           if t.count("Azərbaycan dili") > 1 or t.count("Riyaziyyat") > 1]
    ok(not dup, "fenn adi siyahida tekrarlanmir", dup[:1] or labels[0])

    #  Fenn dugmeleri ve axtaris siyahini suzur (canli sikayet: qarisiq).
    #  Secim <select> deyil - sehifenin icindeki setirlerdir (#aList).
    rows = pg.locator("#aList .trow")
    #  Sahib 16.12: qrupun fenni bilinmirse «Hamısı» - bu sinfin hazir testleri FENN-FENN bagli bolmede
    secs = pg.locator('#aList .tsec[data-sec^="here:"]')
    ok(secs.count() >= 2 and 0 < rows.count() < n, "Hamısı: hazır testlər fənn-fənn bağlı bölmədə (siyahı qısa)", (secs.count(), rows.count(), n))
    ok(pg.locator("#aList .trow.on").count() == 1, "ilk test secili gelir (bolmesi acıq)")
    ok("sual" in rows.first.inner_text(), "setirde sual sayi var", rows.first.inner_text())
    if pg.locator("#aSubs").count():
        chips = pg.locator("#aSubs .chip")
        ok(chips.count() >= 3, "fenn dugmeleri: Hamisi + fennler", chips.count())
        chips.nth(1).click()
        m = rows.count()
        ok(0 < m < n and pg.locator('#aList .tsec[data-sec^="here:"]').count() == 0, "fenn secilende yalniz o fennin testleri, bolmesiz", (m, n))
        ok(pg.locator("#aList .trow.on").count() == 1, "suzgecden sonra da bir test secilidir")
        ok(pg.input_value("#aTest") == pg.locator("#aList .trow.on").get_attribute("data-t"),
           "secili setir gizli select ile uygundur")
        chips.nth(0).click()
        ok(pg.locator('#aList .tsec[data-sec^="here:"]').count() >= 2, "Hamisi - fenn bolmeleri qayidir")
    if pg.locator("#aQ").count():
        pg.fill("#aQ", "vurma")
        vs = rows.all_inner_texts()
        ok(vs and all("Vurma" in v for v in vs), "axtaris yalniz uygun testleri saxlayir", vs[:2])
        pg.fill("#aQ", "")
        ok(pg.locator('#aList .tsec[data-sec^="here:"]').count() >= 2, "axtaris silinende ilk gorunus qayidir")

    print("B · Tapşırıq vermək")
    lbl = [t for t in pg.locator("#aTest option").all_inner_texts()
           if "Vurma cədvəli" in t][0]
    if pg.locator("#aQ").count(): pg.fill("#aQ", "Vurma cədvəli")
    elif pg.locator('#aSubs .chip[data-sub="Riyaziyyat"]').count(): pg.click('#aSubs .chip[data-sub="Riyaziyyat"]'); pg.wait_for_timeout(200)
    pg.click("#aList [data-t='" + pg.evaluate("l => Array.from(document.querySelectorAll('#aTest option')).filter(o => o.textContent === l)[0].value", lbl) + "']")
    day = (datetime.date.today() + datetime.timedelta(days=7)).isoformat()
    pg.fill("#aDate", day)
    pg.select_option("#aTry", "2")
    pg.click("#btnAsg")
    pg.wait_for_selector(".asg", timeout=8000)
    row = pg.inner_text(".asg").replace("\n", " ")
    ok("Vurma cədvəli" in row, "tapsiriq siyahiya dusdu", row[:60])
    #  942 (B7 qayda 6): vəziyyət sözü şagird və valideyn ilə eyni - «gözləyir»
    ok("gözləyir" in row, "gözləyir kimi isarelenir", row[:120])
    ok("2 cəhd" in row, "cehd sayi gorunur")
    ok("son tarix" in row, "son tarix gorunur")
    ok("0/1 şagird bitirib" in row, "gedisat gorunur")
    ok("Aktiv (1)" in pg.inner_text("#asgTabs"), "tablarda say gorunur",
       pg.inner_text("#asgTabs").replace("\n", " "))
    pg.locator("#asgTabs .seg", has_text="Bağlı").click()
    pg.wait_for_timeout(300)
    ok("Bağlı tapşırıq yoxdur" in pg.inner_text("#asgList"), "bagli tab bosdur")
    pg.locator("#asgTabs .seg", has_text="Aktiv").click()
    pg.wait_for_timeout(300)
    ok(pg.locator(".asg").count() == 1, "aktiv taba qayidir")
    a = db("select max_attempts m, closes_at c from public.assignments", one=True)
    ok(a is not None and a["m"] == 2, "bazada cehd sayi 2", a and a["m"])
    ok(a and a["c"] is not None, "bazada son tarix var")

    print("C · Keçmiş tarix qəbul edilmir")
    past = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()
    pg.wait_for_function("document.querySelectorAll('#aTest option').length > 0",
                         timeout=8000)
    pg.fill("#aDate", past)
    pg.click("#btnAsg"); pg.wait_for_timeout(500)
    ok(pg.is_visible("#aErr") and pg.inner_text("#aErr").strip() != "",
       "kecmis tarixde xeta gosterilir", pg.inner_text("#aErr").strip()[:45])
    ok(db("select count(*) n from public.assignments", one=True)["n"] == 1,
       "ikinci teyinat yaranmadi")

    # ---------------------------------------------------- sagird
    print("D · Şagird tapşırığı görür")
    sp = new_page()
    sp.goto(STUDENT); sp.wait_for_selector("#btnIn", timeout=8000)
    sp.fill("#code", CODE); sp.click("#btnIn")
    sp.wait_for_selector(".test", timeout=8000)
    heads = sp.locator("#main h2").evaluate_all("els => els.map(e => e.textContent)")
    ok("Tapşırıqlar" in heads, "'Tapsiriqlar' bolmesi var", heads)
    #  04.10: serbest mesq (test siyahisi) sagirde GIZLIDIR (SERBEST_TEST = false) - gelecekde odenisli mehsul
    ok("Sərbəst məşq" not in heads, "'Serbest mesq' bolmesi sagirde gizlidir", heads)
    ok(sp.locator(".test.asg").count() == 1, "bir tapsiriq gorunur",
       sp.locator(".test.asg").count())
    asg = sp.inner_text(".test.asg").replace("\n", " ")
    ok("Vurma cədvəli" in asg, "duzgun test", asg[:50])
    ok("son tarix" in asg, "sagird son tarixi gorur", asg[-40:])
    ok(sp.locator(".test:not(.asg)").count() == 0,
       "platforma test siyahisi sagirde yoxdur (yalniz muellimin tapsirigi)",
       sp.locator(".test:not(.asg)").count())

    print("E · Tapşırığı işləmək")
    sp.locator(".test.asg").first.click()
    sp.wait_for_selector(".opt", timeout=8000)
    nq = len(KEY)
    for i in range(nq):
        ids = sp.locator(".opt").evaluate_all("els => els.map(e => e.getAttribute('data-o'))")
        want = next((o for o in ids if o in KEY.values()), None)
        sp.locator("[data-o='%s']" % want).click()
        sp.wait_for_timeout(100)
        if i + 1 < nq: sp.click("#btnNext")
        else: sp.click("#btnFinish")
        sp.wait_for_timeout(300)
    sp.wait_for_selector(".ring", timeout=8000)
    ok("100" in sp.inner_text(".ring .val"), "netice 100%")
    ok("bir də cəhd edə bilərsən" in sp.inner_text("#main"),
       "teyinatda 2 cehd var -> ikinci cehd teklif olunur",
       sp.inner_text(".score .sub"))

    sp.click("#btnHome"); sp.wait_for_selector(".test", timeout=8000)
    asg = sp.inner_text(".test.asg").replace("\n", " ")
    ok("1 cəhd qalıb" in asg, "qalan cehd sayi gorunur", asg[-40:])

    print("F · Müəllim nəticəni görür")
    pg.reload(); pg.wait_for_selector(".asg", timeout=8000)
    row = pg.inner_text(".asg").replace("\n", " ")
    ok("1/1 şagird bitirib" in row, "bitiren sagird sayilir", row[-50:])
    ok("orta 100%" in row, "orta netice gorunur", row[-30:])

    print("G · Sərbəst məşq ayarı müəllimdə gizlidir (04.10: şagirdə sərbəst məşq verilmir)")
    ok(pg.locator("#fp").count() == 0 or not pg.locator("#fp").is_visible(),
       "«Sərbəst məşq» açarı müəllim ekranında görünmür")
    sp.reload(); sp.wait_for_selector(".test", timeout=8000)
    heads = sp.locator("#main h2").evaluate_all("els => els.map(e => e.textContent)")
    ok(sp.locator(".test").count() == 1, "şagirdə yalnız tapşırıq görünür", sp.locator(".test").count())
    ok("Sərbəst məşq" not in heads, "serbest mesq bolmesi yoxdur", heads)

    print("H · Testi olmayan sinif aydın izah olunur")
    # Test bazasinda yalniz 3-cu sinif var.
    # DIQQET: db/112-den sonra ASAGI sinif testleri de gorunur, ona gore
    # 4-cu sinif qrupu ARTIQ BOS DEYIL - 3-cu sinif testlerini gorur.
    # Bos hal indi yalniz movcud testlerden ASAGI sinifde olur: 2-ci
    # sinif qrupuna 3-cu sinif testi teklif olunmur (yuxaridir).
    pg.click("#btnBack"); pg.wait_for_selector("#btnRen", timeout=8000)
    pg.click("#btnRen"); pg.wait_for_selector("#gLev", timeout=8000)
    pg.select_option("#gLev", "4"); pg.click("#gSave")
    pg.wait_for_timeout(900)
    pg.click("#btnAsgs"); pg.wait_for_selector("#aList", timeout=8000)
    ok(pg.locator("#aTest option").count() >= 1,
       "4-cu sinif qrupu ASAGI sinif testlerini gorur",
       pg.locator("#aTest option").count())
    #  ayrica izah yoxdur (UX yoxlamasi) - asagi sinif testinin sinfi
    #  secim setrinin ozunde " · N-ci sinif" kimi yazilir
    ok(any("sinif" in o for o in pg.locator("#aTest option").all_inner_texts()),
       "asagi sinif testinin sinfi secim setrinde yazilir")

    pg.click("#btnBack"); pg.wait_for_selector("#btnRen", timeout=8000)
    pg.click("#btnRen"); pg.wait_for_selector("#gLev", timeout=8000)
    pg.select_option("#gLev", "2"); pg.click("#gSave")
    pg.wait_for_timeout(900)
    pg.click("#btnAsgs"); pg.wait_for_selector("#pick .empty", timeout=8000)
    t = pg.inner_text("#pick")
    #  Metn bdc2de0-de deyisdi: evvel «bu sinif ucun hele test yoxdur»
    #  deyirdik ve sinfi deyismeyi teklif edirdik - IKISI DE YANLIS idi
    #  (bankda sual var, hazir platforma testi ise hec vaxt olmayib).
    #  Indi dogru cixis gosterilir: generator.  Yoxlama da ona baxir.
    ok("Hələ test yığmamısınız" in t, "bos test bazasi duzgun izah olunur",
       t.replace("\n", " ")[:70])
    ok("Bütün testlər verilib" not in t, "yaniltici 'hamisi verilib' yazilmir")
    ok("Yeni test yığ" in t, "muellime dogru cixis (generator) gosterilir")
    ok("sinfi dəyiş" not in t.lower(), "sinfi deyismek teklif OLUNMUR")
    # geri qaytaririq
    pg.click("#btnBack"); pg.wait_for_selector("#btnRen", timeout=8000)
    pg.click("#btnRen"); pg.wait_for_selector("#gLev", timeout=8000)
    pg.select_option("#gLev", "3"); pg.click("#gSave")
    pg.wait_for_timeout(900)
    pg.click("#btnAsgs"); pg.wait_for_selector("#aList", timeout=8000)
    ok(pg.locator("#aTest option").count() >= 3,
       "sinif duzelende testler qayidir", pg.locator("#aTest option").count())

    print("I · Tapşırığı götürmək")
    pg.reload(); pg.wait_for_selector(".asg [data-del]", timeout=8000)
    pg.once("dialog", lambda d: d.accept())   #  08.10: götürmə təsdiqi
    pg.click(".asg [data-del]")
    pg.wait_for_selector("#asgList .empty", timeout=8000)
    ok(db("select count(*) n from public.assignments", one=True)["n"] == 0,
       "teyinat bazadan silindi")
    sp.reload(); sp.wait_for_selector(".empty", timeout=8000)
    ok(sp.locator(".test").count() == 0,
       "serbest mesq bagli + tapsiriq yox -> sagirde test qalmir")
    ok("Müəllim tapşırığı yoxdur" in sp.inner_text("#main") and "Müəllim test verəndə burada görünəcək" in sp.inner_text("#main"),
       "sagirde sebeb izah olunur (UX-10: muellim tapsirigi, vəd yox)")
    if os.environ.get("SHOT_DIR"):
        sp.screenshot(path=os.environ["SHOT_DIR"] + "/ux10_sagird_bos.png", full_page=True)

    print("F · Fərdi tapşırıq — yalnız bir şagirdə")
    #  ikinci sagird elave edilir ki, "yalniz o gorur" yoxlanila bilsin
    pg.goto(PANEL + "#/g/" + GID); pg.reload()
    pg.wait_for_selector("#gTabs", timeout=8000)
    sagird_formu(pg)
    pg.fill("#sname", "Ikinci Sagird"); pg.click("#btnStu")
    pg.wait_for_function("document.querySelectorAll('.stu').length >= 2", timeout=8000)
    SID1 = db("select id::text i from public.students where login_code = %s",
              (CODE,), one=True)["i"]
    KOD2 = db("""select login_code c from public.students
                  where full_name = 'Ikinci Sagird'""", one=True)["c"]

    pg.goto(PANEL + "#/a/" + GID); pg.reload()
    pg.wait_for_selector("#aWho", timeout=8000)
    whos = pg.locator("#aWho option").all_inner_texts()
    ok(len(whos) == 3, "kime siyahisi: butun qrup + 2 sagird", whos)
    ok("Bütün qrup" in whos[0], "ilk secim butun qrupdur", whos[0])
    ok(sum(1 for w in whos if "yalnız" in w) == 2, "her sagird 'yalniz' ile gelir")
    ok(any("Ikinci Sagird" in w for w in whos), "kime siyahisinda TAM ad gorunur (qisa 'Ikinci S.' yox)", whos)

    #  sagird hesabatindan "Test tapsir": tapsiriq ekrani hemin sagird secili acilir
    pg.goto(PANEL + "#/s/" + SID1 + "/" + GID); pg.reload()
    pg.wait_for_selector("#btnAsgStu", timeout=8000)
    pg.click("#btnAsgStu")
    pg.wait_for_selector("#aWho", timeout=8000)
    ok(pg.locator("#aWho").input_value() == SID1, "sagird hesabatindan gelende o secilidir")
    ok("Yalnız" in pg.inner_text("#aErr"), "ekranda 'yalniz ... ucun' yazisi", pg.inner_text("#aErr")[:50])
    pg.click("#btnBack"); pg.wait_for_selector("#btnAsgStu", timeout=8000)
    ok(True, "Geri sagird hesabatina qaytarir")
    #  Qrup ekranindan sagird hesabatina girib "Geri" - qrup ekranina (hesabata yox)
    pg.goto(PANEL + "#/g/" + GID); pg.wait_for_selector("#gTabs", timeout=8000)
    pg.locator("[data-rep]").first.click(); pg.wait_for_selector("#btnAsgStu", timeout=8000)
    pg.click("#btnB"); pg.wait_for_selector("#gTabs", timeout=8000)
    ok(pg.evaluate("location.hash") == "#/g/" + GID, "Geri qrup ekranina qaytarir", pg.evaluate("location.hash"))
    pg.goto(PANEL + "#/r/" + GID); pg.wait_for_selector("#rTabs", timeout=8000)
    pg.goto(PANEL + "#/s/" + SID1 + "/" + GID); pg.wait_for_selector("#btnAsgStu", timeout=8000)
    pg.click("#btnB"); pg.wait_for_timeout(600)
    ok(pg.evaluate("location.hash") == "#/r/" + GID, "hesabatdan gelende Geri hesabata qaytarir", pg.evaluate("location.hash"))
    pg.goto(PANEL + "#/a/" + GID); pg.reload()
    pg.wait_for_selector("#aWho", timeout=8000)
    ok(pg.locator("#aWho").input_value() == "", "adi girisde 'Butun qrup' secilidir")

    #  novbeti testi YALNIZ birinci sagirde veririk
    SOLO = pg.locator("#aTest option").first.get_attribute("value")
    TTL  = pg.locator("#aTest option").first.inner_text()
    pg.select_option("#aWho", SID1)
    pg.click("#btnAsg")
    pg.wait_for_selector(".asg .pill.solo", timeout=8000)
    ok("yalnız" in pg.inner_text(".asg .pill.solo"), "siyahida ferdi nisani var",
       pg.inner_text(".asg .pill.solo"))
    a = db("""select student_id::text s, test_id::text t from public.assignments
               where student_id is not null""", one=True)
    ok(a is not None and a["s"] == SID1 and a["t"] == SOLO,
       "bazada dogru sagirde / dogru testle yazilib")
    #  ferdi teyinat mexreci 1-dir - "0/2" yazilmamalidir
    ok("/1 şagird bitirib" in pg.inner_text("#asgList"),
       "ferdi setirde mexrec 1-dir")

    print("G · Şagird tərəfi: fərdi tapşırıq yalnız sahibinə")
    #  testin adi qrup teyinatlarindan ferqlenir - ada gore axtaririq
    ad = db("select title t from public.tests where id = %s", (SOLO,), one=True)["t"]
    c1, s1 = new_ctx_page(); s1.goto(STUDENT)
    s1.wait_for_selector("#code", timeout=8000)
    s1.fill("#code", CODE); s1.click("#btnIn")
    s1.wait_for_selector(".test", timeout=8000)
    ok(ad in s1.inner_text("#main"), "sahibi ferdi tapsirigi gorur", ad[:40])
    ok(s1.locator(".test .solo").count() == 1, "sahibinde 'sene' nisani var",
       s1.locator(".test .solo").count())

    c2, s2 = new_ctx_page(); s2.goto(STUDENT)
    s2.wait_for_selector("#code", timeout=8000)
    s2.fill("#code", KOD2); s2.click("#btnIn")
    s2.wait_for_selector(".shero", timeout=8000)
    ok(ad not in s2.inner_text("#main"),
       "BASQA sagird ferdi tapsirigi GORMUR - sizinti yoxdur")
    ok(s2.locator(".test .solo").count() == 0, "basqa sagirdde 'sene' nisani yoxdur")
    c1.close(); c2.close()

    ctx.close()
    br.close()

print()
if fails:
    print("UGURSUZ: %d" % len(fails))
    for f in fails: print("  - " + f)
    sys.exit(1)
print("TAPSIRIQLAR: BUTUN YOXLAMALAR KECDI")
