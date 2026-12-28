#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""K-12 (toxunma sahəsi ≥ 44 px) və K-13 (telefonda alt menyunun seçili bəndi).

  K-12  Müəllim, şagird, valideyn səhifələri 390 və 1280 px-də: hər görünən toxunma elementinin
        EFFEKTİV toxunma sahəsi ölçülür - elementin mərkəzindən ±22 px (üfüqi və şaquli) nöqtələrdə
        document.elementFromPoint həmin elementi (və ya onun içini) tapmalıdır.  Beləliklə görünən ölçüsü
        kiçik qalıb toxunma sahəsi ::after ilə böyüdülən element də düz ölçülür, qonşu element üstünə
        düşürsə (sahələr örtüşür) - XƏTA sayılır.  Mətn içindəki link (display:inline), checkbox/radio sayılmır.
        Nəticə: $K12_OUT/k12.json + ekran şəkilləri (390 və 1280).
  K-13  Telefonda «Yeni sual» (#/q/new) açıqdır → alt menyuda «İcmal» seçili DEYİL (heç biri seçili deyil);
        ana ekranda «İcmal» seçili; masaüstündə yeni sual → sol menyuda «Sual bankı», «Bizə yazın» → öz bəndi.

  ./test/tek.sh e2e_k12_k13.py          (panel_e2e; bazanı özü təmizləyir)
  K12_REPORT=1 - yalnız ölçür, xəta ilə dayanmır (əvvəl/sonra cədvəli üçün).
"""
import os, sys, time, json
import psycopg2, psycopg2.extras
from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:8010/"
PANEL = ROOT + "muellim/index.html"; STU = ROOT + "sagird/index.html"; PAR = ROOT + "valideyn/index.html"
CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
DSN = "host=/tmp port=55432 user=postgres dbname=" + os.environ.get("DB", "panel_e2e")
OUT = os.environ.get("K12_OUT", "/tmp/k12")
REPORT = bool(os.environ.get("K12_REPORT"))
os.makedirs(OUT, exist_ok=True)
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

db("""
delete from public.class_plan_items; delete from public.class_plans;
delete from public.mistakes;         delete from public.daily_packs;
delete from public.attempt_answers;  delete from public.attempts;
delete from public.assignments;      delete from public.student_sessions;
delete from public.students;         delete from public.classes;
delete from public.test_questions tq using public.tests t where t.id = tq.test_id and t.owner_type = 'educator';
delete from public.tests where owner_type = 'educator';
delete from public.subscriptions;
delete from public.account_members;  delete from public.accounts;
delete from public.user_roles;       delete from auth.users;
""")
T = int(time.time()); MAIL = "k12m%d@t.az" % T

#  Effektiv toxunma sahesi.  Element gorunus sahesinin ortasina getirilir, sonra merkezden +-21.5 px
#  noqtelerde elementFromPoint yoxlanir.  ht / wt = hemin istiqametde toxunma sahesi >= 44-mu.
MEASURE = r"""
async () => {
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden]') &&
           e.checkVisibility({contentVisibilityAuto: true, visibilityProperty: true}); };
  const name = e => (e.getAttribute('aria-label') || e.getAttribute('title') || (e.innerText || '').trim() || e.value || '').replace(/\s+/g, ' ').slice(0, 30);
  const key = e => { const t = e.tagName.toLowerCase();
    return t + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : ''); };
  const hits = (e, x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === e || e.contains(h)); };
  const out = [];
  const els = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button]')];
  for (const e of els) {
    if (!vis(e) || e.closest('#printBox')) continue;
    const t = e.tagName.toLowerCase();
    if (t === 'a' && getComputedStyle(e).display === 'inline') continue;
    if (t === 'input' && (e.type === 'checkbox' || e.type === 'radio')) continue;
    if (e.disabled) continue;
    const r0 = e.getBoundingClientRect();
    if (r0.height >= 44 && (r0.width >= 44 || t === 'input')) continue;
    e.scrollIntoView({block: 'center', inline: 'center'});
    await new Promise(r => requestAnimationFrame(() => r()));
    const r = e.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const c = hits(e, cx, cy);
    const ht = c && hits(e, cx, cy - 21.5) && hits(e, cx, cy + 21.5);
    const wt = t === 'input' || (c && hits(e, cx - 21.5, cy) && hits(e, cx + 21.5, cy));
    let who = '';
    if (!(ht && wt)) { for (const [x, y] of [[cx, cy], [cx, cy - 21.5], [cx, cy + 21.5], [cx - 21.5, cy], [cx + 21.5, cy]]) {
      const h = document.elementFromPoint(x, y); if (h && h !== e && !e.contains(h)) { who = key(h); break; } } }
    let dbg = '';
    if (!(ht && wt)) { const a = getComputedStyle(e, '::after'), s = getComputedStyle(e), p = e.parentElement ? getComputedStyle(e.parentElement) : null;
      const pr = [[cx, cy], [cx, cy - 21.5], [cx, cy + 21.5], [cx - 21.5, cy], [cx + 21.5, cy]].map(([x, y]) => { const h = document.elementFromPoint(x, y);
        return h === e || (h && e.contains(h)) ? '+' : (h ? key(h) : '0'); }).join(',');
      dbg = 'probe=' + pr + ' after=' + a.content + ' ' + a.width + 'x' + a.height + ' pos=' + s.position + ' ov=' + s.overflow +
            (p ? ' par.ov=' + p.overflow + ' par.gap=' + p.rowGap + '/' + p.columnGap + ' par=' + key(e.parentElement) : ''); }
    out.push({k: key(e), n: name(e), w: Math.round(r.width), h: Math.round(r.height), ok: ht && wt, ht: ht, wt: wt, center: c, cover: who, dbg: dbg});
  }
  window.scrollTo(0, 0);
  return out;
}"""

res = []
def page(br, w, h):
    ctx = br.new_context(viewport={"width": w, "height": h})
    pg = ctx.new_page()
    pg.route("**/config.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=CFG))
    pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)[:160]))
    return ctx, pg

def measure(pg, role, name, W, opened=False):
    pg.wait_for_timeout(1200)
    rows = pg.evaluate(MEASURE)
    pg.wait_for_timeout(150)
    pg.screenshot(path="%s/%s_%s_%d.png" % (OUT, role, name, W), full_page=True)
    if not opened and pg.evaluate("document.querySelectorAll('details:not([open])').length"):
        #  bagli bolmelerin (Süzgəc, «Bizə yaz»...) ici de olculur: hamisi acilir, ikinci olcu
        pg.evaluate("document.querySelectorAll('details:not([open])').forEach(d => d.open = true)")
        pg.wait_for_timeout(300)
        seen = set((x["k"], x["n"]) for x in rows)
        rows += [x for x in pg.evaluate(MEASURE) if (x["k"], x["n"]) not in seen]
    over = pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    bad = [x for x in rows if not x["ok"]]
    res.append({"role": role, "page": name, "w": W, "rows": rows, "over": over})
    print("%-8s %-12s %4d  kicik(gorunen)=%-3d effektiv<44=%-3d over=%d" % (role, name, W, len(rows), len(bad), over), flush=True)
    for x in bad:
        print("         - %s [%dx%d] %s%s%s" % (x["k"], x["w"], x["h"], x["n"], ("  ortusur: " + x["cover"]) if x["cover"] else "",
              ("  {%s}" % x["dbg"]) if REPORT else ""), flush=True)
    if not REPORT:
        ok(not bad, "%s %s %d: effektiv toxunma sahəsi ≥ 44 px" % (role, name, W), len(bad))
        ok(over <= 0, "%s %s %d: yana sürüşmə yoxdur" % (role, name, W), over)

def bnav_on(pg):
    return pg.evaluate("[...document.querySelectorAll('#bnav a.on')].map(a => a.innerText.trim())")
def snav_on(pg):
    return pg.evaluate("[...document.querySelectorAll('#snav a.on')].map(a => a.innerText.trim())")

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    ctx, pg = page(br, 1280, 1000)
    pg.goto(PANEL); pg.wait_for_selector("#btnSwap", timeout=15000)
    measure(pg, "muellim", "giris", 1280)
    pg.click("#btnSwap"); pg.fill("#fname", "K12 Muellim"); pg.fill("#email", MAIL)
    pg.fill("#pass", "k12parol123"); pg.click("#btnAuth"); pg.wait_for_selector("#btnSetup", timeout=20000)
    pg.fill("#aname", "K12 hesabi"); pg.click("#btnSetup"); pg.wait_for_timeout(4000)
    ctx.close()
    uid = db("select id::text i from auth.users where email=%s", (MAIL,), one=True)["i"]
    acc = db("select id::text i from public.accounts where owner_id=%s::uuid", (uid,), one=True)["i"]
    db("""insert into public.subscriptions (account_id, plan_id, status, current_period_end)
          select %s::uuid, p.id, 'active', now() + interval '30 days' from public.plans p where p.slug = 'repetitor-25'""", (acc,))
    gid = db("""insert into public.classes (account_id, teacher_id, kind, name, join_code, level_id)
                select %s, %s, 'tutor_group', 'K12 qrupu 3', 'K12KOD03', l.id from public.levels l where l.code='3'
                returning id::text i""", (acc, uid), one=True)["i"]
    for i, ad in enumerate(["Aysu Məmmədova", "Murad Əliyev", "Leyla Hüseynova-Qasımova"]):
        db("""insert into public.students (account_id, class_id, created_by, full_name, display_name, login_code, parent_code)
              values (%s, %s, %s, %s, %s, %s, %s)""", (acc, gid, uid, ad, ad.split()[0] + " X.", "K12S%04d" % (T % 10000 + i), "K12V%04d" % (T % 10000 + i)))
    sids = [r["i"] for r in db("select id::text i from public.students where class_id=%s order by full_name", (gid,))]
    tid = db("select id::text i from public.tests where slug='riy-3-qarisiq-1'", one=True)["i"]
    aid = db("""insert into public.assignments (class_id, test_id, assigned_by, closes_at, max_attempts)
                values (%s, %s, %s, now() + interval '5 days', 2) returning id::text i""", (gid, tid, uid), one=True)["i"]
    sc = db("select login_code c, parent_code p from public.students where id=%s", (sids[0],), one=True)

    print("K-13 · alt menyu / sol menyu seçili bənd")
    ctx, pg = page(br, 390, 844)
    pg.goto(PANEL); pg.wait_for_selector("#email", timeout=15000)
    pg.fill("#email", MAIL); pg.fill("#pass", "k12parol123"); pg.click("#btnAuth"); pg.wait_for_selector("#bnav a", timeout=20000)
    pg.wait_for_timeout(800)
    ok(bnav_on(pg) == ["İcmal"], "390 ana ekran: «İcmal» seçili", bnav_on(pg))
    pg.goto(PANEL + "#/q/new"); pg.wait_for_selector("#qAdd", timeout=15000); pg.wait_for_timeout(400)
    ok(bnav_on(pg) == [], "390 «Yeni sual»: alt menyuda heç bir bənd seçili deyil («İcmal» yox)", bnav_on(pg))
    pg.screenshot(path=OUT + "/k13_yeni_sual_390.png", full_page=False)
    pg.goto(PANEL + "#/gs"); pg.wait_for_timeout(700)
    ok(bnav_on(pg) == ["Qruplar"], "390 Qruplar: «Qruplar» seçili", bnav_on(pg))
    pg.goto(PANEL + "#/n"); pg.wait_for_timeout(700)
    ok("İcmal" not in bnav_on(pg), "390 Siqnallar: «İcmal» seçili deyil", bnav_on(pg))
    #  Geri: duymedeki «Geri» geldiyi yere (Siqnallar), brauzerin geri / ireli - menyu her defe unvana uygun
    pg.goto(PANEL + "#/q/new"); pg.wait_for_selector("#qAdd", timeout=15000)
    pg.click("#btnBack"); pg.wait_for_timeout(800)
    ok(pg.evaluate("location.hash") == "#/n" and "İcmal" not in bnav_on(pg), "«Geri» düyməsi Siqnallara qaytarır", (pg.evaluate("location.hash"), bnav_on(pg)))
    pg.go_forward(); pg.wait_for_selector("#qAdd", timeout=15000); pg.wait_for_timeout(500)
    ok(bnav_on(pg) == [], "brauzerin «irəli»si yeni suala, menyu yenə boş", (pg.evaluate("location.hash"), bnav_on(pg)))
    pg.go_back(); pg.wait_for_timeout(800)
    ok(pg.evaluate("location.hash") == "#/n", "brauzerin «geri»si Siqnallara", pg.evaluate("location.hash"))
    pg.goto(PANEL + "#/"); pg.wait_for_timeout(800)
    ok(bnav_on(pg) == ["İcmal"], "ana ekrana qayıdanda «İcmal» yenə seçili", bnav_on(pg))
    ctx.close()
    ctx, pg = page(br, 1280, 1000)
    pg.goto(PANEL); pg.wait_for_selector("#email", timeout=15000)
    pg.fill("#email", MAIL); pg.fill("#pass", "k12parol123"); pg.click("#btnAuth"); pg.wait_for_selector("#snav a", timeout=20000)
    pg.goto(PANEL + "#/q/new"); pg.wait_for_selector("#qAdd", timeout=15000); pg.wait_for_timeout(400)
    ok(snav_on(pg) == ["Sual bankı"], "1280 «Yeni sual»: sol menyuda «Sual bankı»", snav_on(pg))
    pg.screenshot(path=OUT + "/k13_yeni_sual_1280.png", full_page=False)
    pg.goto(PANEL + "#/bize"); pg.wait_for_timeout(700)
    ok(snav_on(pg) == ["Bizə yazın"], "1280 «Bizə yazın»: öz bəndi seçili («İcmal» yox)", snav_on(pg))
    ctx.close()

    WS = [(390, 844), (1280, 1000)]
    if os.environ.get("K12_W") is not None: WS = [w for w in WS if str(w[0]) in os.environ["K12_W"].split(",")]
    for W, H in WS:
        print("— muellim %d" % W)
        ctx, pg = page(br, W, H)
        pg.goto(PANEL); pg.wait_for_selector("#email", timeout=15000)
        pg.fill("#email", MAIL); pg.fill("#pass", "k12parol123"); pg.click("#btnAuth"); pg.wait_for_timeout(3500)
        for name, h in [("icmal", ""), ("qruplar", "gs"), ("qrup", "g/" + gid), ("qrup_sagird", "g/" + gid + "/s"),
                        ("tapsiriqlar", "a/" + gid), ("test_ver", "a/" + gid + "/t"), ("netice", "ar/" + aid),
                        ("hesabat", "r/" + gid), ("sagird", "s/%s/%s" % (sids[0], gid)), ("test_yig", "gen"),
                        ("vereq", "t/" + tid), ("bank", "b"), ("yeni_sual", "q/new"), ("profil", "me"),
                        ("siqnallar", "n"), ("bize_yaz", "bize")]:
            pg.goto(PANEL + "#/" + h); pg.wait_for_timeout(700)
            measure(pg, "muellim", name, W)
        ctx.close()
        print("— sagird %d" % W)
        ctx, pg = page(br, W, H)
        pg.goto(STU); pg.wait_for_selector("#btnIn", timeout=15000)
        measure(pg, "sagird", "giris", W)
        pg.fill("#code", sc["c"]); pg.click("#btnIn"); pg.wait_for_selector(".test.asg", timeout=15000)
        measure(pg, "sagird", "testler", W)
        pg.locator(".test.asg").first.click(); pg.wait_for_selector(".opt", timeout=15000)
        measure(pg, "sagird", "test_ici", W)
        ctx.close()
        print("— valideyn %d" % W)
        ctx, pg = page(br, W, H)
        pg.goto(PAR); pg.wait_for_selector("#btnIn", timeout=15000)
        measure(pg, "valideyn", "giris", W)
        pg.fill("#code", sc["p"]); pg.click("#btnIn"); pg.wait_for_timeout(3000)
        measure(pg, "valideyn", "panel", W)
        ctx.close()
    br.close()

json.dump(res, open(OUT + "/k12.json", "w"), ensure_ascii=False, indent=1)
print("yazildi:", OUT + "/k12.json")
print("\nNETICE: " + ("HAMISI KECDI" if not fails else "%d XETA: %s" % (len(fails), "; ".join(fails[:12]))))
sys.exit(1 if fails and not REPORT else 0)
