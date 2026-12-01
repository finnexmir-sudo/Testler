#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bitmis numune sessiyasi (ortaq qerar A2, 01.12).

Dunen «Müəllim kimi bax» acmis ziyaretci bu gun geri gelir: jeton kohnedir, yenileme jetonu
etibarsizdir.  Evvel «Sessiyanız bitdi — yenidən daxil olun» giris formasi cixirdi (numunenin
parolu yoxdur - dalan).  Indi:
  A  #/demo: kohne sessiya sessizce atilir, YENI numune acilir (giris formasi yox)
  B  real muellim sessiyasi bitende davranis DEYISMIR - «Sessiyanız bitdi» + giris formasi
"""
import sys, time
import psycopg2
from playwright.sync_api import sync_playwright

PANEL = "http://127.0.0.1:8010/muellim/index.html"
CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
DSN = "host=/tmp port=55432 user=postgres dbname=panel_e2e"
CFG = """window.CFG = {SUPABASE_URL:"http://127.0.0.1:54321", SUPABASE_ANON_KEY:"test-anon-key",
  STUDENT_URL:"x", PARENT_URL:"y", SHOW_PLANS:false};"""

fails = []
def ok(cond, label, extra=""):
    print(("  OK   " if cond else "  FAIL ") + label + (("  " + str(extra)) if extra != "" else ""), flush=True)
    if not cond: fails.append(label)

c = psycopg2.connect(DSN); c.autocommit = True
c.cursor().execute("delete from public.app_state where key = 'demo_reset'")
c.cursor().execute("select public.rpc_demo_reset()")

def kohnelt(p):
    """Sessiyani «dunenki» et: jeton ve yenileme jetonu etibarsiz, vaxti kecib."""
    p.evaluate("""() => { const s = JSON.parse(localStorage.getItem('panel_session'));
      s.access_token = 'bitmis-jeton'; s.refresh_token = 'bitmis-yenileme'; s.sb_exp = 1;
      localStorage.setItem('panel_session', JSON.stringify(s)); }""")

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

    print("A · Bitmiş nümunə sessiyası → yeni nümunə")
    p = br.new_page(viewport={"width": 390, "height": 844})
    p.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)[:160]))
    p.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
    p.goto(PANEL + "#/demo"); p.wait_for_selector("text=Qrupa keç", timeout=60000)
    kod1 = p.evaluate("JSON.parse(localStorage.getItem('panel_session')).user.id")
    kohnelt(p)
    p.goto("about:blank"); p.goto(PANEL + "#/demo")
    try: p.wait_for_selector("text=Qrupa keç", timeout=60000); acildi = True
    except Exception: acildi = False
    t = p.inner_text("body")
    ok(acildi and "Sessiyanız bitdi" not in t and p.locator("#btnAuth").count() == 0,
       "giris formasi yox - yeni numune acildi", t[:80].replace("\n", " "))
    kod2 = p.evaluate("(JSON.parse(localStorage.getItem('panel_session')) || {user:{}}).user.id")
    ok(kod2 and kod2 != kod1, "kohne sessiya atildi, yeni anonim sessiya", (kod1[:8], (kod2 or "")[:8]))

    print("B · Real müəllim sessiyası bitəndə — giriş forması (dəyişməyib)")
    q = br.new_page(viewport={"width": 390, "height": 844})
    q.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
    em = "db%d@t.az" % int(time.time())
    q.goto(PANEL); q.wait_for_selector("#btnAuth", timeout=20000)
    q.click("#btnSwap"); q.fill("#fname", "Bitmis Muellim"); q.fill("#email", em); q.fill("#pass", "parol1234")
    q.click("#btnAuth"); q.wait_for_selector("#btnSetup", timeout=20000)
    q.fill("#aname", "Bitmis hesab"); q.click("#btnSetup"); q.wait_for_timeout(2500)
    kohnelt(q)
    q.goto("about:blank"); q.goto(PANEL); q.wait_for_timeout(5000)
    t = q.inner_text("body")
    ok("Sessiyanız bitdi" in t and q.locator("#btnAuth").count() == 1, "real muellimde «Sessiyanız bitdi» + giris", t[:80].replace("\n", " "))
    br.close()

print("\n" + ("BUTUN YOXLAMALAR KECDI" if not fails else "SEHV (%d): %s" % (len(fails), " | ".join(fails))))
sys.exit(1 if fails else 0)
