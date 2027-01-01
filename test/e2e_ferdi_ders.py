#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""955 — çox dərsli fərdi axın, REAL bank materialı ilə ekranda (Az 5 ahəng, İng 5 he/she, İnf 5 alqoritm).

  Yalnız canlıya bərabər yerli bazanın surətində (bank 1610–1653 + 945 + 955):
      DB=fxui ./test/tek.sh e2e_ferdi_ders.py
  Adi dəstə (run_e2e.sh) DAXİL DEYİL - panel_e2e-də bank fərdi materialı yoxdur.

  Hər dərs, 390 px:
    S1  şagird kartı: dərsin adı, «3 × N sual» (N = əsas bacarıq sayı, 01.01), «Başla»
    S2  ilkin yoxlama: 3 × N sual, variantlar, «Bilmirəm»; bitəndə nəticə — N bacarıq öz adları ilə, faiz yox
    V1  valideyn kartı: dərsin adı, N bacarıq sətri, «Fərdi yoxlama — müəllim testlərindən ayrıdır»
"""
import os, sys
import psycopg2, psycopg2.extras
from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:8010/"
STUDENT, PARENT = ROOT + "sagird/index.html", ROOT + "valideyn/index.html"
CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
DSN = "host=/tmp port=55432 user=postgres dbname=" + os.environ.get("DB", "panel_e2e")
SHOT = os.environ.get("SHOT_DIR", "/tmp")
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

ROWS = db("""select s.full_name, s.login_code, s.parent_code, app.ferdi_ders(s.id) ders, t.name
               from public.students s join public.accounts a on a.id = s.account_id
               left join public.topics t on t.slug = app.ferdi_ders(s.id)
              where a.name = 'Fərdi sınaq (test)' and s.full_name in ('Sınaq Az', 'Sınaq İng', 'Sınaq İnf')
              order by s.full_name""")
if len(ROWS) != 3:
    print("Bu test canliya beraber bazada (945 + 955) isleyir: DB=... ./test/tek.sh e2e_ferdi_ders.py"); sys.exit(2)

def page(ctx):
    pg = ctx.new_page(); pg.set_viewport_size({"width": 390, "height": 844})
    pg.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
    pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)[:160]))
    return pg

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for r in ROWS:
        tag = r["ders"].split("-")[0]
        print("— %s (%s)" % (r["full_name"], r["ders"]))
        skills = [x["ad"] for x in db("select ad from public.ferdi_skill where ders=%s and rol='esas' order by sira", (r["ders"],))]
        ctx = br.new_context(); pg = page(ctx)
        pg.goto(STUDENT); pg.wait_for_selector("#code", timeout=20000)
        pg.fill("#code", r["login_code"]); pg.click("#btnIn"); pg.wait_for_selector("#btnFr", timeout=20000)
        NQ = 3 * len(skills)
        ok(r["name"] in pg.inner_text("#ferBox h2") and ("%d sual" % NQ) in pg.inner_text("#ferBox")
           and pg.inner_text("#btnFr").strip() == "Başla", "S1 kart: dərsin adı, «%d sual», «Başla»" % NQ,
           pg.inner_text("#ferBox").replace("\n", " ")[:120])
        pg.screenshot(path=SHOT + "/fd_%s_kart.png" % tag, full_page=True)
        pg.set_viewport_size({"width": 1280, "height": 900}); pg.wait_for_timeout(300)
        pg.screenshot(path=SHOT + "/fd_%s_kart_1280.png" % tag, full_page=False)
        pg.set_viewport_size({"width": 390, "height": 844}); pg.wait_for_timeout(300)
        #  V0 (01.01): ilkinden evvel valideyn «Növbəti addım: ilkin yoxlama (3 × N sual)»
        c0 = br.new_context(); v0 = page(c0); v0.goto(PARENT); v0.wait_for_selector("#code", timeout=15000)
        v0.fill("#code", r["parent_code"]); v0.click("#btnIn"); v0.wait_for_selector("#frCard .frv-row", timeout=20000)
        ok(("ilkin yoxlama (%d sual)" % NQ) in v0.inner_text("#frCard"), "V0 valideyn: «ilkin yoxlama (%d sual)»" % NQ,
           v0.inner_text("#frCard").replace("\n", " ")[-90:])
        c0.close()
        pg.click("#btnFr"); pg.wait_for_selector("#frO", timeout=15000)
        ok(pg.locator('#frO [data-fo=""]').count() == 1, "S2 «Bilmirəm» var")
        pg.screenshot(path=SHOT + "/fd_%s_sual.png" % tag, full_page=True)
        for i in range(NQ):
            st0 = pg.inner_text(".fr-step")
            ids = [x for x in pg.eval_on_selector_all("#frO [data-fo]", "els => els.map(e => e.getAttribute('data-fo'))") if x]
            pg.click('#frO [data-fo="%s"]' % ids[0])
            pg.click("#btnFrN")
            pg.wait_for_function("""(s) => { const e = document.querySelector('.fr-step'); return !e || e.innerText !== s ||
                                     document.querySelector('.fr-ttl'); }""", arg=st0, timeout=15000)
            pg.wait_for_timeout(150)
        pg.wait_for_selector(".fr-ttl", timeout=15000)
        rows = pg.eval_on_selector_all(".fr-row", "els => els.map(e => e.innerText.replace(/\\n/g, ' '))")
        t = pg.inner_text("#main")
        ok(len(rows) == len(skills) and all(any(s in x for x in rows) for s in skills) and "%" not in t,
           "S2 ilkin nəticə: %d bacarıq öz adları ilə, faiz yox" % len(skills), rows)
        pg.screenshot(path=SHOT + "/fd_%s_netice.png" % tag, full_page=True)
        ok(pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0, "yana sürüşmə yoxdur")
        vp = page(ctx)
        vp.goto(PARENT); vp.wait_for_selector("#code", timeout=15000)
        vp.fill("#code", r["parent_code"]); vp.click("#btnIn"); vp.wait_for_selector("#frCard .frv-row", timeout=20000)
        vt = vp.inner_text("#frCard")
        ok(r["name"] in vt and vp.locator("#frCard .frv-row").count() == len(skills) and "müəllim testlərindən ayrıdır" in vt,
           "V1 valideyn kartı: dərsin adı, %d bacarıq, əhatə sətri" % len(skills), vt[:80].replace("\n", " "))
        vp.locator("#frCard").scroll_into_view_if_needed(); vp.screenshot(path=SHOT + "/fd_%s_valideyn.png" % tag, full_page=True)
        ctx.close()
    br.close()

print("\nNETICE: " + ("HAMISI KECDI" if not fails else "%d XETA: %s" % (len(fails), "; ".join(fails))))
sys.exit(1 if fails else 0)
