#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""960 / 961 — canlı sınaq ssenarisi GPT-nin addımları ilə (docs/qeydler/canli-sinaq-955-956.md).

  YALNIZ canlıya bərabər yerli bazanın SURƏTİNDƏ (run.sh + run.sh-də olmayan bank faylları + 945 + 955 + 956):
      createdb -T canli0 canli_e2e && DB=canli_e2e ./test/tek.sh e2e_sinaq_960.py
  Adi dəstə (run_e2e.sh) DAXİL DEYİL - panel_e2e-də pilot hesab və fərdi bank materialı yoxdur.
  Giriş kodları yalnız yerli bazadan oxunur, heç yerə yazılmır / çap olunmur.

  A  960 birinci dəfə: «Sınaq İnf»-ə 2 cəhdli tapşırıq, gözləyən yoxlama yoxdur - heç nə dəyişmir
  B  955, hər dərs (Az / İng / İnf), 390 px: ilkin 9 sual düz → «Növbəti yoxlama: <tarix>», düymə yox →
     960 → kart «Yoxlama vaxtıdır» + «Yoxla» → gecikmiş yoxlama düz → nəticə → valideyn kartı
  C  956 («Sınaq İnf»): 1-ci cəhd səhv → dəftər kartı YOXDUR (bazada sətirlər var, 960 «gizli N» (N = testin sual sayı)) →
     2-ci cəhd → dəftər kartı görünür; 960 təkrar: tapşırıq təkrar yaranmır, «2 / 2 cəhd»
  D  961 → iz silinir → 960 → «0 / 2 cəhd», kəsrlər pilotu (Sınaq B./İ.) toxunulmayıb
"""
import os, sys, subprocess, datetime
import psycopg2, psycopg2.extras
from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:8010/"
STUDENT, PARENT = ROOT + "sagird/index.html", ROOT + "valideyn/index.html"
CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
DBN = os.environ.get("DB", "panel_e2e")
DSN = "host=/tmp port=55432 user=postgres dbname=" + DBN
SHOT = os.environ.get("SHOT_DIR", "/tmp/sinaq960")
os.makedirs(SHOT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
CFG = """window.CFG = {SUPABASE_URL:"http://127.0.0.1:54321",
  SUPABASE_ANON_KEY:"test-anon-key", STUDENT_URL:"http://127.0.0.1:8010/sagird/",
  PARENT_URL:"http://127.0.0.1:8010/valideyn/", SHOW_PLANS:false};"""

fails = []
def ok(cond, label, extra=""):
    print(("  OK   " if cond else "  FAIL ") + label + (("  " + str(extra)) if extra else ""), flush=True)
    if not cond: fails.append(label)

def db(sql, args=None, one=False):
    with psycopg2.connect(DSN, cursor_factory=psycopg2.extras.RealDictCursor) as c, c.cursor() as cur:
        cur.execute(sql, args or ())
        if cur.description:
            r = cur.fetchall(); return (r[0] if r else None) if one else r

def run_sql(name):
    """Sahibin SQL Editor-da edəcəyi kimi: faylı bütöv işlət, SON sorğunun nəticəsini qaytar."""
    p = subprocess.run(["psql", "-h", "/tmp", "-p", "55432", "-U", "postgres", "-d", DBN, "-v", "ON_ERROR_STOP=1",
                        "-A", "-F", "\t", "-P", "footer=off", "-f", os.path.join(HERE, "..", "db", name)],
                       capture_output=True, text=True)
    if p.returncode != 0:
        ok(False, name + " işlədi", p.stderr[-300:]); return []
    lines = [l for l in p.stdout.splitlines() if "\t" in l]
    #  son netice: basliq + setirler (evvelki DO-larin cixisi tab-siz)
    i = max(i for i, l in enumerate(lines) if l.split("\t")[0] == "sagird")
    hdr = lines[i].split("\t")
    return [dict(zip(hdr, l.split("\t"))) for l in lines[i + 1:]]

ACC = db("select id from public.accounts where name = 'Fərdi sınaq (test)' and not is_demo", one=True)
if not ACC:
    print("Bu test canliya beraber bazanin surətində isleyir (945 + 955): DB=... ./test/tek.sh e2e_sinaq_960.py"); sys.exit(2)
STU = {r["full_name"]: r for r in db("""select s.id::text id, s.full_name, s.login_code, s.parent_code, app.ferdi_ders(s.id) ders,
                                             (select t.name from public.topics t where t.slug = app.ferdi_ders(s.id) limit 1) tname
                                        from public.students s where s.account_id = %s""", (ACC["id"],))}
KESR0 = db("""select count(*) n from public.ferdi_session where student_id in (
                select id from public.students where account_id = %s and full_name in ('Sınaq Bir', 'Sınaq İki'))""", (ACC["id"],), one=True)["n"]

def page(ctx, w=390, h=844):
    pg = ctx.new_page(); pg.set_viewport_size({"width": w, "height": h})
    pg.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
    pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)[:160]))
    return pg
def shot(pg, name):
    pg.wait_for_timeout(250)
    w = pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
    ok(w[0] <= w[1], name + ": 390 px yana sürüşmə yoxdur", w)
    pg.screenshot(path="%s/%s_390.png" % (SHOT, name), full_page=True)
    pg.set_viewport_size({"width": 1280, "height": 900}); pg.wait_for_timeout(250)
    pg.screenshot(path="%s/%s_1280.png" % (SHOT, name), full_page=True)
    pg.set_viewport_size({"width": 390, "height": 844}); pg.wait_for_timeout(150)
def correct(opt_id):
    return db("select is_correct c from public.question_options where id = %s", (opt_id,), one=True)["c"]
def fr_answer_all(pg, limit=14):
    """yoxlama (ilkin / gecikmiş): hər suala düz cavab, nəticəyə qədər"""
    for _ in range(limit):
        if pg.locator(".fr-ttl").count(): return
        ids = [x for x in pg.eval_on_selector_all("#frO [data-fo]", "els => els.map(e => e.getAttribute('data-fo'))") if x]
        good = next(i for i in ids if correct(i))
        st0 = pg.inner_text(".fr-step")
        pg.click('#frO [data-fo="%s"]' % good); pg.click("#btnFrN")
        pg.wait_for_function("""(s) => { const e = document.querySelector('.fr-step'); return !e || e.innerText !== s ||
                                 document.querySelector('.fr-ttl'); }""", arg=st0, timeout=15000)
        pg.wait_for_timeout(150)
    pg.wait_for_selector(".fr-ttl", timeout=15000)
def home(pg):
    pg.goto(STUDENT); pg.wait_for_selector("#ferBox", state="attached", timeout=20000)
    pg.wait_for_function("document.querySelector('#ferBox') && document.querySelector('#ferBox').innerHTML.length > 0", timeout=15000)
    pg.wait_for_timeout(600)

AY = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"]

print("A · 960 birinci dəfə")
r = {x["sagird"]: x for x in run_sql("960_sinaq_ssenari.sql")}
ok(len(r) == 3 and all(x["hazir_960"] == "t" for x in r.values()), "960: 3 sətir, hazir_960 = t", list(r))
ok(r.get("Sınaq İnf", {}).get("tapsiriq_956", "").endswith("» 0 / 2 cəhd, açıq"), "960: «Sınaq İnf» 0 / 2 cəhd, açıq", r.get("Sınaq İnf"))
ok(all(x["acilmis_gecikmis"] == "0" and x["novbeti_addim"].startswith("ilkin") for x in r.values()), "960: hələ ilkin, açılmış yoxlama 0")
ok(not any(k in str(r) for s in STU.values() for k in (s["login_code"], s["parent_code"])), "960 nəticəsində kod YOXDUR")

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for name in ("Sınaq Az", "Sınaq İng", "Sınaq İnf"):
        s = STU[name]; tag = s["ders"].split("-")[0]
        print("B · 955 %s (%s)" % (name, s["ders"]))
        ctx = br.new_context(); pg = page(ctx)
        pg.goto(STUDENT); pg.wait_for_selector("#code", timeout=20000)
        pg.fill("#code", s["login_code"]); pg.click("#btnIn"); pg.wait_for_selector("#btnFr", timeout=20000)
        ok(s["tname"] in pg.inner_text("#ferBox h2") and pg.inner_text("#btnFr").strip() == "Başla", "kart: dərsin adı, «Başla»")
        pg.click("#btnFr"); pg.wait_for_selector("#frO", timeout=15000)
        fr_answer_all(pg)
        ok(pg.locator(".fr-row").count() == 3, "ilkin nəticə: 3 bacarıq")
        home(pg)
        due = db("select min(due_at) d from public.ferdi_progress where student_id = %s and phase = 'gozle'", (s["id"],), one=True)["d"]
        ft = pg.inner_text("#ferBox").replace("\n", " ")
        if due:
            dl = due.astimezone(datetime.timezone(datetime.timedelta(hours=4)))
            want = "%d %s" % (dl.day, AY[dl.month - 1])
            ok(("Növbəti yoxlama: " + want) in ft and pg.locator("#btnFr").count() == 0,
               "kart: «Növbəti yoxlama: %s», düymə yox" % want, ft[:120])
        else:
            ok(False, "ilkin hamısı düz → gözləyən yoxlama yaranmalı idi", ft[:120])
        shot(pg, "s960_%s_gozle" % tag)
        r = {x["sagird"]: x for x in run_sql("960_sinaq_ssenari.sql")}
        ok(r[name]["novbeti_addim"] == "gecikmiş yoxlama (açıqdır)" and int(r[name]["acilmis_gecikmis"]) >= 1,
           "960 → «gecikmiş yoxlama (açıqdır)»", r[name])
        home(pg)
        ok("Yoxlama vaxtıdır" in pg.inner_text("#ferBox") and pg.inner_text("#btnFr").strip() == "Yoxla", "kart: «Yoxlama vaxtıdır», «Yoxla»",
           pg.inner_text("#ferBox").replace("\n", " ")[:100])
        shot(pg, "s960_%s_gec_hazir" % tag)
        pg.click("#btnFr"); pg.wait_for_selector("#frO", timeout=15000)
        ok(pg.inner_text(".fr-step").startswith("Gecikmiş yoxlama"), "gecikmiş yoxlama başladı", pg.inner_text(".fr-step"))
        fr_answer_all(pg)
        rows = pg.eval_on_selector_all(".fr-row", "els => els.map(e => e.innerText.replace(/\\n/g, ' '))")
        ok(len(rows) == 3 and all("keçdi" in x for x in rows), "gecikmiş nəticə: 3 bacarıq keçdi", rows)
        shot(pg, "s960_%s_gec_netice" % tag)
        vp = page(ctx)
        vp.goto(PARENT); vp.wait_for_selector("#code", timeout=15000)
        vp.fill("#code", s["parent_code"]); vp.click("#btnIn"); vp.wait_for_selector("#frCard .frv-row", timeout=20000)
        vt = vp.inner_text("#frCard")
        ok(s["tname"] in vt and vp.locator("#frCard .frv-row").count() == 3, "valideyn kartı: dərsin adı, 3 bacarıq", vt[:90].replace("\n", " "))
        vp.locator("#frCard").scroll_into_view_if_needed(); shot(vp, "s960_%s_valideyn" % tag)
        ctx.close()

    print("C · 956 «Sınaq İnf»: 2 cəhdli tapşırıq")
    s = STU["Sınaq İnf"]
    TID = db("select a.test_id::text i from public.assignments a join public.students st on st.id = a.student_id where st.full_name = 'Sınaq İnf' and a.note = 'Sınaq: səhv dəftəri (956)'", one=True)["i"]
    KEY = {x["q"]: x["o"] for x in db("""select tq.question_id::text q, o.id::text o from public.test_questions tq
                                          join public.question_options o on o.question_id = tq.question_id and o.is_correct
                                         where tq.test_id = %s""", (TID,))}
    NQ = len(KEY)
    ctx = br.new_context(); sp = page(ctx)
    sp.goto(STUDENT); sp.wait_for_selector("#code", timeout=20000)
    sp.fill("#code", s["login_code"]); sp.click("#btnIn"); sp.wait_for_selector(".test.asg", timeout=20000)
    ok(sp.locator(".test.asg").count() == 1, "ana ekranda bir tapşırıq", sp.locator(".test.asg").count())
    shot(sp, "s960_956_tapsiriq")
    def attempt(n):
        sp.locator(".test.asg").first.click(); sp.wait_for_selector(".opt", timeout=15000)
        for i in range(NQ):
            ids = sp.locator(".opt").evaluate_all("els => els.map(e => e.getAttribute('data-o'))")
            wrong = next(o for o in ids if o not in KEY.values())
            sp.locator("[data-o='%s']" % wrong).click(); sp.wait_for_timeout(80)
            if i + 1 < NQ: sp.click("#btnNext")
            else:
                sp.once("dialog", lambda d: d.accept()); sp.click("#btnFinish")
            sp.wait_for_timeout(120)
        sp.wait_for_selector(".ring", timeout=15000)
        ok(True, "%d-ci cəhd göndərildi (hamısı səhv)" % n)
    attempt(1)
    nm = db("select count(*) n from public.mistakes where student_id = %s and status = 'open'", (s["id"],), one=True)["n"]
    ok(nm == NQ, "bazada dəftər sətirləri yazılıb (%d)" % NQ, nm)
    home(sp); sp.wait_for_selector("#mistBox", state="attached", timeout=15000); sp.wait_for_timeout(1200)
    ok(sp.locator("#mistBox [data-mt]").count() == 0 and "gözləyir" not in sp.inner_text("#mistBox"),
       "1 cəhd qalıb: dəftər kartında bu testin sualı YOXDUR", sp.inner_text("#mistBox").replace("\n", " ")[:80])
    shot(sp, "s960_956_gizli")
    r = {x["sagird"]: x for x in run_sql("960_sinaq_ssenari.sql")}
    ok(r["Sınaq İnf"]["tapsiriq_956"].endswith("» 1 / 2 cəhd, açıq") and r["Sınaq İnf"]["defterde_gizli_sual"] == str(NQ),
       "960 təkrar: «1 / 2 cəhd», gizli %d" % NQ, r["Sınaq İnf"])
    attempt(2)
    home(sp); sp.wait_for_selector("#mistBox [data-mt]", timeout=15000)
    mt = sp.inner_text("#mistBox").replace("\n", " ")
    ok("gözləyir" in mt, "limit doldu: dəftər kartı görünür", mt[:90])
    shot(sp, "s960_956_gorunur")
    r = {x["sagird"]: x for x in run_sql("960_sinaq_ssenari.sql")}
    ok(r["Sınaq İnf"]["tapsiriq_956"].endswith("» 2 / 2 cəhd, açıq") and r["Sınaq İnf"]["defterde_gizli_sual"] == "0",
       "960 təkrar: «2 / 2 cəhd», gizli 0", r["Sınaq İnf"])
    ok(db("select count(*) n from public.assignments where student_id = %s", (s["id"],), one=True)["n"] == 1, "tapşırıq təkrar yaranmadı")
    ctx.close()
    br.close()

print("D · 961 sıfırla")
r = run_sql("961_sinaq_defter_sifirla.sql")
ok(len(r) == 1 and r[0]["hazir_961"] == "t" and r[0]["cehd"] == "0", "961: cəhd 0, dəftər 0", r)
r = {x["sagird"]: x for x in run_sql("960_sinaq_ssenari.sql")}
ok(r["Sınaq İnf"]["tapsiriq_956"].endswith("» 0 / 2 cəhd, açıq"), "961 → 960: «0 / 2 cəhd, açıq»", r["Sınaq İnf"])
ok(r["Sınaq İnf"]["novbeti_addim"] != "ilkin yoxlama (hələ bitməyib)", "961 fərdi yola toxunmadı", r["Sınaq İnf"]["novbeti_addim"])
KESR1 = db("""select count(*) n from public.ferdi_session where student_id in (
                select id from public.students where account_id = %s and full_name in ('Sınaq Bir', 'Sınaq İki'))""", (ACC["id"],), one=True)["n"]
ok(KESR0 == KESR1, "kəsrlər pilotu (Sınaq B./İ.) toxunulmayıb", (KESR0, KESR1))

print("\nNETICE: " + ("HAMISI KECDI" if not fails else "%d XETA: %s" % (len(fails), "; ".join(fails))))
sys.exit(1 if fails else 0)
