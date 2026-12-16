#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bütöv istifadə yoxlaması (GPT 10.12) - avtomatik audit, TEST DEYIL (xeta ile dayanmir).

  Muellim, sagird, valideyn sehifeleri 360 / 390 / 1280 enlikde:
    - yana dasma (scrollWidth > clientWidth)
    - gorunen toxunma elementleri < 44 px (hundurluk ve ya en)
    - adsiz sahe (input/select/textarea: label, aria-label, title yoxdur)
    - adsiz duyme (metn, aria-label, title yoxdur)
    - klaviatura: ilk 25 Tab - fokus gorunurmu (outline / box-shadow)
  Netice: $AUDIT_OUT/audit.json + ekran sekilleri.  Kontrast, ekran oxuyucu, real telefon YOXLANMIR.
"""
import os, sys, json, time, datetime
import psycopg2, psycopg2.extras
from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:8010/"
PANEL = ROOT + "muellim/index.html"; STU = ROOT + "sagird/index.html"; PAR = ROOT + "valideyn/index.html"
CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
DSN = "host=/tmp port=55432 user=postgres dbname=panel_e2e"
OUT = os.environ.get("AUDIT_OUT", "/tmp/audit")
os.makedirs(OUT, exist_ok=True)
CFG = """window.CFG = {SUPABASE_URL:"http://127.0.0.1:54321",
  SUPABASE_ANON_KEY:"test-anon-key", STUDENT_URL:"http://127.0.0.1:8010/sagird/",
  PARENT_URL:"http://127.0.0.1:8010/valideyn/", SHOW_PLANS:false};"""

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
delete from public.test_questions tq using public.tests t where t.id = tq.test_id and t.owner_type = 'educator';
delete from public.tests where owner_type = 'educator';
delete from public.subscriptions;
delete from public.account_members;  delete from public.accounts;
delete from public.user_roles;       delete from auth.users;
""")
T = int(time.time()); MAIL = "audit%d@t.az" % T

JS = r"""
() => {
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden]'); };
  const name = e => (e.getAttribute('aria-label') || e.getAttribute('title') || (e.innerText || '').trim() || e.value || '').slice(0, 40);
  const small = [], nolab = [], nobtn = [];
  document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button]').forEach(e => {
    if (!vis(e)) return;
    if (e.closest('#printBox')) return;
    const r = e.getBoundingClientRect();
    const t = e.tagName.toLowerCase();
    //  metn icindeki link (cumlenin ortasinda) - toxunma qaydasi ayrica
    const inline = t === 'a' && getComputedStyle(e).display === 'inline';
    if (!inline && (r.height < 44 || (r.width < 44 && t !== 'input')) && !(t === 'input' && (e.type === 'checkbox' || e.type === 'radio')))
      small.push(t + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') + ' [' + Math.round(r.width) + 'x' + Math.round(r.height) + '] ' + name(e));
    if (['input','select','textarea'].includes(t) && !(e.type === 'date' && e.closest('.dfld'))) {
      const lab = (e.id && document.querySelector('label[for="' + CSS.escape(e.id) + '"]')) || e.closest('label') ||
                  e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.getAttribute('title');
      if (!lab) nolab.push(t + (e.id ? '#' + e.id : '') + ' ph=' + (e.placeholder || ''));
    }
    if ((t === 'button' || e.getAttribute('role') === 'button') && !name(e)) nobtn.push(t + (e.id ? '#' + e.id : '') + '.' + e.className + ' :: ' + e.outerHTML.slice(0, 140) + ' :: tc=' + (e.textContent || '').trim().slice(0, 20));
  });
  const img = [...document.querySelectorAll('img')].filter(vis).filter(i => !i.hasAttribute('alt')).length;
  return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
           small: small, nolab: nolab, nobtn: nobtn, img_noalt: img,
           h: document.documentElement.scrollHeight };
}"""
FOCUS = r"""
() => { const e = document.activeElement; if (!e || e === document.body) return null;
  const s = getComputedStyle(e); const vis = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none';
  return { tag: e.tagName.toLowerCase() + (e.id ? '#' + e.id : ''), vis: vis, txt: ((e.innerText || e.getAttribute('aria-label') || '') + '').trim().slice(0, 30) }; }"""

res = []
def page(br, w, h):
    ctx = br.new_context(viewport={"width": w, "height": h})
    pg = ctx.new_page()
    pg.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
    return ctx, pg, errs

def audit(pg, errs, role, name, W, keyboard=False):
    pg.wait_for_timeout(1500)
    r = pg.evaluate(JS)
    r.update(role=role, page=name, w=W, js_errors=list(errs), url=pg.url.split("#", 1)[-1])
    if keyboard:
        pg.evaluate("window.scrollTo(0,0); document.activeElement && document.activeElement.blur()")
        foc = []
        for i in range(25):
            pg.keyboard.press("Tab"); f = pg.evaluate(FOCUS)
            if f: foc.append(f)
        r["focus_total"] = len(foc); r["focus_invisible"] = [f["tag"] + " " + f["txt"] for f in foc if not f["vis"]]
    shot = "%s/%s_%s_%d.png" % (OUT, role, name, W)
    pg.screenshot(path=shot, full_page=True); r["shot"] = shot
    res.append(r); del errs[:]
    print("%-8s %-14s %4d  over=%d small=%d nolab=%d nobtn=%d js=%d%s" % (role, name, W, r["overflow"], len(r["small"]), len(r["nolab"]),
          len(r["nobtn"]), len(r["js_errors"]), ("  foc_invis=%d/%d" % (len(r["focus_invisible"]), r["focus_total"])) if keyboard else ""), flush=True)

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    #  hazirliq: muellim UI-dan qeydiyyat (bos hesab audit olunur), sonra melumat DB-den
    ctx, pg, errs = page(br, 1280, 1000)
    pg.goto(PANEL); pg.wait_for_timeout(700)
    audit(pg, errs, "muellim", "giris", 1280, keyboard=True)
    pg.click("#btnSwap"); pg.fill("#fname", "Audit Muellim"); pg.fill("#email", MAIL)
    pg.fill("#pass", "auditparol1"); pg.click("#btnAuth"); pg.wait_for_selector("#btnSetup", timeout=20000)
    audit(pg, errs, "muellim", "hesab_qur", 1280)
    pg.fill("#aname", "Audit hesabi"); pg.click("#btnSetup"); pg.wait_for_timeout(4500)
    audit(pg, errs, "muellim", "icmal_bos", 1280)
    ctx.close()
    uid = db("select id::text i from auth.users where email=%s", (MAIL,), one=True)["i"]
    acc = db("select id::text i from public.accounts where owner_id=%s::uuid", (uid,), one=True)["i"]
    db("""insert into public.subscriptions (account_id, plan_id, status, current_period_end)
          select %s::uuid, p.id, 'active', now() + interval '30 days' from public.plans p where p.slug = 'repetitor-25'""", (acc,))
    gid = db("""insert into public.classes (account_id, teacher_id, kind, name, join_code, level_id)
                select %s, %s, 'tutor_group', 'Audit qrupu 3', 'AUDKOD03', l.id from public.levels l where l.code='3'
                returning id::text i""", (acc, uid), one=True)["i"]
    for i, ad in enumerate(["Aysu Məmmədova", "Murad Əliyev", "Leyla Hüseynova-Qasımova"]):
        db("""insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code, parent_code)
              values (%s, %s, %s, %s, %s, %s, %s)""", (acc, gid, uid, ad, ad.split()[0] + " X.", "AUDS%04d" % (T % 10000 + i), "AUDV%04d" % (T % 10000 + i)))
    sids = [r["i"] for r in db("select id::text i from public.students where class_id=%s order by full_name", (gid,))]
    tid = db("select id::text i from public.tests where slug='riy-3-qarisiq-1'", one=True)["i"]
    aid = db("""insert into public.assignments (class_id, test_id, assigned_by, closes_at, max_attempts)
                values (%s, %s, %s, now() + interval '5 days', 2) returning id::text i""", (gid, tid, uid), one=True)["i"]
    scode = db("select login_code c, parent_code p from public.students where id=%s", (sids[0],), one=True)

    WS = [(1280, 1000), (390, 844), (360, 740)]
    if os.environ.get("AUDIT_W"): WS = [w for w in WS if str(w[0]) in os.environ["AUDIT_W"].split(",")]
    for W, H in WS:
        print("— muellim %d" % W)
        ctx, pg, errs = page(br, W, H)
        pg.goto(PANEL); pg.wait_for_timeout(700)
        pg.fill("#email", MAIL); pg.fill("#pass", "auditparol1"); pg.click("#btnAuth"); pg.wait_for_timeout(3500)
        for name, h in [("icmal", ""), ("qruplar", "gs"), ("qrup", "g/" + gid), ("qrup_sagird", "g/" + gid + "/s"),
                        ("tapsiriqlar", "a/" + gid), ("test_ver", "a/" + gid + "/t"), ("netice", "ar/" + aid),
                        ("hesabat", "r/" + gid), ("sagird", "s/%s/%s" % (sids[0], gid)), ("test_yig", "gen"),
                        ("vereq", "t/" + tid), ("bank", "b"), ("yeni_sual", "q/new"), ("profil", "me"),
                        ("siqnallar", "n"), ("bize_yaz", "bize")]:
            pg.goto(PANEL + "#/" + h); pg.wait_for_timeout(800)
            audit(pg, errs, "muellim", name, W, keyboard=(W == 1280 and name in ("icmal", "test_yig", "vereq", "sagird")))
        ctx.close()
        print("— sagird %d" % W)
        ctx, pg, errs = page(br, W, H)
        pg.goto(STU); pg.wait_for_selector("#btnIn", timeout=15000)
        audit(pg, errs, "sagird", "giris", W, keyboard=(W == 1280))
        pg.fill("#code", "YANLIS99"); pg.click("#btnIn"); pg.wait_for_timeout(1200)
        audit(pg, errs, "sagird", "giris_sehv", W)
        pg.fill("#code", scode["c"]); pg.click("#btnIn"); pg.wait_for_timeout(3000)
        audit(pg, errs, "sagird", "testler", W, keyboard=(W == 1280))
        if pg.locator(".test.asg").count():
            pg.locator(".test.asg").first.click(); pg.wait_for_timeout(2500)
            audit(pg, errs, "sagird", "test_ici", W, keyboard=(W == 1280))
        ctx.close()
        print("— valideyn %d" % W)
        ctx, pg, errs = page(br, W, H)
        pg.goto(PAR); pg.wait_for_selector("#btnIn", timeout=15000)
        audit(pg, errs, "valideyn", "giris", W)
        pg.fill("#code", scode["p"]); pg.click("#btnIn"); pg.wait_for_timeout(3000)
        audit(pg, errs, "valideyn", "panel", W, keyboard=(W == 1280))
        ctx.close()
    br.close()
json.dump(res, open(OUT + "/audit.json", "w"), ensure_ascii=False, indent=1)
print("yazildi:", OUT + "/audit.json")
