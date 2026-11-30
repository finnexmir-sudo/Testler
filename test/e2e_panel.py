#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Muellim panelini real brauzerde, real sxem uzerinde surur."""
import re, sys, time
import psycopg2, psycopg2.extras
from playwright.sync_api import sync_playwright
from _qurulum import qrup_yarat, qrup_formu, ana_ekran, sagird_formu

DSN = "host=/tmp port=55432 user=postgres dbname=panel_e2e"


def db(sql, args=None, one=False):
    """Bazani BIRBASA oxumaq - ekranin dedikleri ile uzlasirmi.
       Ekran duz gostere biler, altda melumat yanlis yazilmis ola
       biler (proqram/sinif uygunsuzlugu mehz bele gizlenirdi)."""
    with psycopg2.connect(DSN, cursor_factory=psycopg2.extras.RealDictCursor) as c, c.cursor() as cur:
        cur.execute(sql, args or ())
        if cur.description:
            return cur.fetchone() if one else cur.fetchall()

PANEL = "http://127.0.0.1:8010/muellim/index.html?yeni=0"
#  kohne muellim ekrani (?yeni=0): test o ekran ucun yazilib; yeni dizayni e2e_qrup_sekme, e2e_kecid, e2e_sira* yoxlayir
# Tehlukesizlik kilidi: yoxlama YALNIZ yerli mock-a getmelidir.
# Bir defe ?v=N nisani route qalibini pozdu ve test heqiqi layiheye getdi.
BLOCK = "**://*.supabase.co/**"
CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
TEST_CFG = """window.CFG = {
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_ANON_KEY: "test-anon-key",
  STUDENT_URL: "https://example.test/Testler/",
  CONTACT_WHATSAPP: "+994501234567"
};"""

def empty_icons(pg):
    """Terif olunmayan ikon: <svg> var, icinde hec ne yoxdur."""
    return pg.evaluate(
        "() => [...document.querySelectorAll('svg')]"
        ".filter(s => s.innerHTML.trim() === '').length")

fails = []
def ok(cond, label, extra=""):
    print(("  OK   " if cond else "  FAIL ") + label + (("  " + str(extra)) if extra else ""), flush=True)
    if not cond: fails.append(label)

def db_nick(full):
    """Bazadan qisa formani oxuyur - lovhede gorunen addir."""
    import psycopg2, psycopg2.extras
    with psycopg2.connect("host=/tmp port=55432 user=postgres dbname=panel_e2e",
                          cursor_factory=psycopg2.extras.RealDictCursor) as c, c.cursor() as cur:
        cur.execute("select display_name d from public.students where full_name = %s", (full,))
        r = cur.fetchone()
        return r["d"] if r else None


def new_page(ctx):
    pg = ctx.new_page()
    pg.route("**/config.js*", lambda r: r.fulfill(
        status=200, content_type="application/javascript", body=TEST_CFG))
    pg.on("pageerror", lambda e: fails.append("JS xetasi: " + str(e)))
    pg.route(BLOCK, lambda r: (fails.append("XARICI SORGU: " + r.request.url), r.abort()))
    return pg

def signup(pg, email, name, pw="parol1234"):
    pg.goto(PANEL); pg.wait_for_timeout(300)
    pg.click("#btnSwap")
    pg.fill("#fname", name); pg.fill("#email", email); pg.fill("#pass", pw)
    pg.click("#btnAuth")

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    #  Ziyaret saygaci robotlari saymir (assets/visit.js).  Playwright
    #  hem "HeadlessChrome" adi ilə gəlir, hem de navigator.webdriver
    #  qoyur - yəni suzgec bizi de kesir.  Sayğacı yoxlaya bilmək üçün
    #  burada ADI insan brauzeri kimi gosteririk; "robot sayilmir"
    #  qaydasi asagida AYRICA yoxlanilir.
    INSAN_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
    ctx = br.new_context(viewport={"width": 430, "height": 900},
                         user_agent=INSAN_UA,
                         permissions=["clipboard-read", "clipboard-write"])
    ctx.add_init_script("Object.defineProperty(navigator,'webdriver',{get:()=>undefined})")
    pg = new_page(ctx)

    print("0 · İlk səhifə")
    # Iki defe CSS sinif adi toqqusdu (.mark, .top) - ikisi de yalniz
    # gozle goruldu.  Ilk sehife artiq YOXLANILIR.
    for w, h, lbl in ((1280, 900, "masaustu"), (390, 844, "telefon")):
        pg.set_viewport_size({"width": w, "height": h})
        pg.goto("http://127.0.0.1:8010/index.html"); pg.wait_for_timeout(400)
        ok(not pg.evaluate("document.documentElement.scrollWidth > window.innerWidth+1"),
           "ilk sehife " + lbl + ": yana surusme yoxdur")
        ok(pg.evaluate("[...document.querySelectorAll('svg')]"
                       ".filter(s=>!s.innerHTML.trim()).length") == 0,
           "ilk sehife " + lbl + ": bos ikon yoxdur")
        ok(pg.evaluate("""() => {
             const h = document.querySelector('.site'), r = h.getBoundingClientRect();
             const l = document.querySelector('.logo').getBoundingClientRect();
             return r.width > window.innerWidth * 0.5 && l.left < window.innerWidth * 0.4;
           }"""), "ilk sehife " + lbl + ": ustluk duzgun yerlesir")
    # Telefonda dikine bosluq.  Masaustu ucun secilmis olculer oldugu kimi
    # qalanda sehife "bos" gorunurdu: hero-nun alti (76px) bolmenin ustu
    # (64px) ile toplanib 140px bosluq verirdi.  Yan bosluq sutunlar
    # birlesende gedir, dikine ise ozu-ozune azalmir - olculmelidir.
    pg.set_viewport_size({"width": 360, "height": 740})
    pg.goto("http://127.0.0.1:8010/index.html"); pg.wait_for_timeout(400)
    #  Olcu SON hero elementinden gedir: qapilardan sonra valideyn
    #  sətri de var.  Yoxlamanin meqsedi "olu bosluq olmasin"dir -
    #  MEZMUN elave etmek onu pozmamalidir, bosluq buraxmaq pozmalidir.
    ara = pg.evaluate("""() => {
        const last = document.querySelector('.under2') ||
                     document.querySelector('.pdoor') ||
                     document.querySelector('.doors');
        const d = last.getBoundingClientRect();
        const s = document.querySelector('.stitle').getBoundingClientRect();
        return Math.round(s.top - d.bottom);
      }""")
    ok(ara <= 80, "telefonda bolmeler arasi bosluq olculudur", "%dpx" % ara)
    #  Valideyn zolagi: kecid olmalidir (evvel cilpaq <p> idi) ve
    #  kartlarla eyni enle durmalidir - iki seliqeli kartin altinda
    #  yarimciq gorunmesin.
    #  15.09: bir alici - muellim.  Sagird/valideyn qapilari yoxdur,
    #  kodu olanlara kicik setir var.
    ok(pg.locator("a.pdoor").count() == 0, "sagird/valideyn qapilari yoxdur")
    #  «Kodun var?» blokunda (.codein) iki kicik duyme - sagird / valideyn
    ok(pg.locator(".codein a[href='sagird/']").count() == 1 and pg.locator(".codein a[href='valideyn/']").count() == 1,
       "kodla giris kicik setirdedir («Kodun var?»)")

    ok(pg.locator('a[href="muellim/"]').count() >= 1, "muellim kecidi var")
    ok(pg.locator('a[href="sagird/"]').count() >= 1, "sagird kecidi var")
    ok("Bil10" in pg.inner_text(".logo"), "ad gorunur", pg.inner_text(".logo").replace("\n"," "))
    #  161: ziyaret saygaci - ana sehife acilanda mock-a "view" gedir, demo linkinde hadise
    pg.wait_for_timeout(600)
    vz = db("select count(*) c from public.visits where page='home' and ev='view'", one=True)["c"]
    ok(vz >= 1, "ana sehife baxisi sayildi", vz)
    #  klik saygaca getsin, amma sehife kecmesin (link muellim/#/demo-ya aparir)
    pg.evaluate("(function(){var a=document.querySelector('.doors a[data-ev=demo_muellim]');"
                "a.addEventListener('click', function(e){e.preventDefault();}, {once:true});"
                "a.dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true}));})()")
    pg.wait_for_timeout(600)
    ok(db("select count(*) c from public.visits where ev='demo_muellim'", one=True)["c"] >= 1, "demo kliki sayildi")
    #  195: menbe - ?src=wa ile gelen baxis src ile yazilir; pis deyer
    #  atilir (sessiyada evvelki 'wa' qalir, yeni pis deyer yazilmir)
    pg.goto("http://127.0.0.1:8010/index.html?src=wa"); pg.wait_for_timeout(700)
    ok(db("select count(*) c from public.visits where src='wa' and ev='view'", one=True)["c"] >= 1, "menbe ?src=wa yazildi")
    pg.goto("http://127.0.0.1:8010/index.html?src=%3Cb%3Ex"); pg.wait_for_timeout(700)
    ok(db("select count(*) c from public.visits where src is not null and src <> 'wa'", one=True)["c"] == 0, "pis menbe atilir")
    #  ilk ekran (14.09): uc qapi numuneye aparir, hesab kecidleri kicikdir
    ok(pg.locator(".doors a[href='muellim/#/demo']").count() == 1 and
       pg.locator(".doors a[href='muellim/#/qeyd']").count() == 1 and pg.locator(".doors a").count() == 2,
       "ilk ekranda iki qapi: numune + hesab yarat")
    ok(pg.locator(".hlinks a[href='muellim/']").count() == 1, "«Hesabınıza keçin» kicik kecid kimi qalir")

    #  ROBOT SAYILMIR.  Olcu (2026-09-11): Search Console-da sitemap
    #  verdiyimiz DEQIQEDE panelde dord teze "ziyaretci" cixdi - Googlebot
    #  sehifeni acib JavaScript-i islətmisdi.  Rəqəm real adam rəqəmi
    #  olmalidir, yoxsa oz hərəkətimizi böyümə kimi oxuyuruq.
    bot = br.new_context(viewport={"width": 1280, "height": 900},
                         user_agent="Mozilla/5.0 (compatible; Googlebot/2.1; "
                                    "+http://www.google.com/bot.html)")
    bp = new_page(bot)
    evvel = db("select count(*) c from public.visits", one=True)["c"]
    bp.goto("http://127.0.0.1:8010/index.html"); bp.wait_for_timeout(900)
    sonra = db("select count(*) c from public.visits", one=True)["c"]
    ok(sonra == evvel, "robot sayilmir", str(evvel) + " -> " + str(sonra))
    bot.close()

    #  0b · (164) Qurulmus tetbiq tanitim sehifesini acmir
    #  Ana sehifeden qurulan tetbiqin start_url-i kokdur; acilanda
    #  tanitim gorunurdu ve sagird her defe "Sagird girisi"ne basirdi.
    #  Indi: standalone pencerede, giris varsa - birbasa oz bolmesine.
    #  ADI BRAUZERDE hec ne deyismir (sayti gostermek isteyene mane
    #  olmuruq) - asagidaki ilk yoxlama mehz onu qoruyur.
    def pwa_yeniden(sehife):
        pg.goto("http://127.0.0.1:8010/" + sehife); pg.wait_for_timeout(300)
        pg.evaluate("() => { const mm = window.matchMedia;"
                    " window.matchMedia = q => q.indexOf('standalone') >= 0"
                    " ? {matches: true} : mm(q); }")
        pg.evaluate("() => new Promise(r => { const s = document.createElement('script');"
                    " s.src = 'assets/pwa.js?rerun=' + Math.random();"
                    " s.onload = r; document.body.appendChild(s); })")
        pg.wait_for_timeout(700)
        return pg.url

    pg.evaluate("localStorage.setItem('sagird_ses', JSON.stringify({t: 'yoxlama'}))")
    pg.goto("http://127.0.0.1:8010/index.html"); pg.wait_for_timeout(700)
    ok(pg.url.endswith("index.html"), "brauzerde ana sehife yerinde qalir", pg.url)
    ok(pwa_yeniden("index.html").endswith("/sagird/"),
       "qurulmus tetbiq sagird bolmesini acir", pg.url)
    pg.evaluate("localStorage.setItem('valideyn_ses', JSON.stringify({cur: 'yox'}))")
    pg.evaluate("localStorage.removeItem('sagird_ses')")
    ok(pwa_yeniden("index.html").endswith("/valideyn/"),
       "valideyn sessiyasi valideyn bolmesini acir", pg.url)
    pg.evaluate("localStorage.clear()")
    ok(pwa_yeniden("index.html").endswith("index.html"),
       "giris yoxdursa tanitim yerinde qalir", pg.url)
    pg.set_viewport_size({"width": 430, "height": 900})

    print("A · Qeydiyyat və hesab quraşdırması")
    pg.goto(PANEL); pg.wait_for_timeout(400)
    ok(pg.is_visible("#btnAuth"), "giris ekrani acilir")
    ok("Daxil ol" in pg.inner_text("#main"), "basliq duzgun")

    #  160: hediyye paket ayari yerli bazada baglidir - bu addim ucun acilir
    db("update public.app_state set val = val || jsonb_build_object('on', true) where key = 'hediyye'")
    #  204: ana sehifedeki ?src=wa nisani (visit.js sessiyada saxlayir)
    #  qeydiyyatla profiles.src-e dusur
    pg.goto(PANEL); pg.wait_for_timeout(200)
    pg.evaluate("sessionStorage.setItem('bil10_src', 'wa')")
    signup(pg, "leyla@test.az", "Leyla Muellim")
    pg.wait_for_selector("#btnSetup", timeout=8000)
    ok(db("select src from public.profiles p join auth.users u on u.id = p.id where u.email = 'leyla@test.az'",
          one=True)["src"] == "wa", "qeydiyyatda menbe (?src=wa) profile yazilir (204)")
    #  202: e-poct tesdiqsiz panele dusur, sari zolaq xatirladir
    pg.wait_for_selector("#mailBar", timeout=8000)
    ok("təsdiqlənməyib" in pg.inner_text("#mailBar"), "e-poct tesdiq zolagi cixir (202)")
    pg.click("#mailResend"); pg.wait_for_function("document.querySelector('#mailMsg') && document.querySelector('#mailMsg').textContent.indexOf('Göndərildi') >= 0", timeout=6000)
    ok(True, "tesdiq mektubu yeniden gonderildi")
    pg.click("#mailLater"); pg.wait_for_timeout(200)
    ok(pg.locator("#mailBar").count() == 0, "«Sonra» zolagi gizledir")
    ok(True, "qeydiyyatdan sonra quraşdirma ekrani acilir")

    pg.fill("#aname", "Leyla muellim - riyaziyyat")
    pg.click("#btnSetup")
    pg.wait_for_selector("#btnGroup", timeout=8000)
    ok(True, "hesab yaranir, esas ekran acilir")
    #  209: «Bu gün» karti - sagirdsiz hesabda GORUNMUR (yeni muellimi
    #  casdirmasin); sagird elave olunandan sonra asagida yoxlanilir.
    ok(pg.locator(".card.bugun").count() == 0, "sagirdsiz hesabda «Bu gün» karti yoxdur (209)")

    print("A1 · (160) Hədiyyə paket kartı")
    ok(pg.locator("#giftCard").count() == 1 and "hədiyyədir" in pg.inner_text("#giftCard"),
       "qeydiyyatdan sonra hediyye karti", pg.inner_text("#giftCard")[:60].replace("\n", " "))
    #  174: «Bitmə: 3 okt (24 gün)» -> «3 okt-dək (24 gün) hər şey açıqdır»
    gc0 = pg.inner_text("#giftCard").replace("\n", " ")
    ok("qədər" in gc0 and "gün)" in gc0, "kartda bitme tarixi ve gun sayi", gc0[:80])
    #  30.09: Bil10-da pulsuz paket yoxdur - kart «pulsuz hedd» demir, muddet bitende bize yazmagi deyir
    ok("pulsuz" not in gc0.lower() and "Müddəti uzatmaq istəsəniz" in gc0, "kartda «pulsuz hedd» yoxdur, uzatmaq ucun bize yazmaq deyilir", gc0[-120:])
    #  169: hediyye = odenisli mehsulun ozu - LIMITSIZ.  Evvel 'repetitor-25'
    #  verilirdi ("0 / 25"), yeni pulsuz ay odenislinin eynisidir, ona gore
    #  kart doluluq xetti yox, aktiv sagird sayini ve tarifi gosterir.
    bseat = pg.inner_text("#band .bseat").replace("\n", " ")
    ok("aktiv şagird" in bseat and "Hər şagird üçün" in bseat,
       "hediyye ile limitsiz plan, pill plan adi", bseat[:70])
    #  30.09: qiymet yazilmir - «Sonra: hər şagird üçün X / ay» sətri çıxdı
    ok("/ ay" not in bseat and "₼" not in bseat and "ödəniş" not in bseat.lower(),
       "zolaqdaki kartda qiymet / odenis sozu yoxdur", bseat[-90:])
    ok(pg.locator("#giftCard a[href*='wa.me/994501234567']").count() == 1, "kartda WhatsApp duymesi")
    #  16.09: ilk qrup formasi BASLANGIC kartinin 1-ci addimindadir
    #  (#onb), hediyye karti onun USTUNDE qalir; qruplar asinxron gelir -
    #  forma kocurulene qeder gozle
    pg.wait_for_selector("#onb #gForm", timeout=8000)
    ok(pg.evaluate("(function(){var g=document.querySelector('#giftCard'),o=document.querySelector('#onb');"
                   "return !!(g&&o)&&(g.compareDocumentPosition(o)&Node.DOCUMENT_POSITION_FOLLOWING)>0;})()"),
       "ilk qrup formasi baslangic kartinda, hediyye karti ustundedir")
    #  17.09: 1-ci addim «ilk testini yığ» (qrupsuz), qrup formasi 2-ci addimdadir
    ok(pg.locator("#onb .ost.cur").count() == 1 and "İlk testinizi yığın" in pg.inner_text("#onb .ost.cur"),
       "baslangic: 1-ci addim «ilk testini yığ» aktivdir")
    ok(pg.locator("#onbGen").count() == 1 and pg.locator("#onb #onbNames").count() == 1,
       "test duymesi + adlar sahesi kartdadir")
    #  qalan yoxlamalar pulsuz hedd ucundur - hediyye silinir, ayar baglanir
    db("update public.app_state set val = val || jsonb_build_object('on', false) where key = 'hediyye'; delete from public.subscriptions")
    pg.reload(); pg.wait_for_selector("#btnGroup", timeout=8000)
    ok(pg.locator("#giftCard").count() == 0, "abune olmayanda kart yoxdur")
    fc0 = pg.inner_text("#freeCard").replace("\n", " ") if pg.locator("#freeCard").count() else ""
    ok(fc0 and "pulsuz" not in fc0.lower() and "bizə yazın" in fc0, "paketsiz hesab: «pulsuz hedd» yoxdur, bize yazmaq deyilir", fc0[:90])
    ok("0 / 5" in pg.inner_text(".seat"), "yer gostericisi 0 / 5", pg.inner_text(".seat").replace("\n"," "))
    ok("Leyla Muellim" in pg.inner_text("#topWho"), "ustlukde ad gorunur")

    ok(empty_icons(pg) == 0, "esas ekranda bos ikon yoxdur", empty_icons(pg))

    #  Paket gizlidir (SHOW_PLANS = false) - uc kart qalir
    ok(pg.locator(".qact").count() == 3, "suretli emeliyyatlar 3 kartdir",
       pg.locator(".qact").count())
    #  telefonda (430px) kart gizlidir - alt menyu eyni uc duymeni dasiyir
    ok(not pg.locator(".quick").is_visible(), "telefonda suretli emeliyyatlar gizlidir (alt menyu var)")
    ok(pg.locator("#btnMe").count() == 1, "profil qisayolu var")
    ok(pg.locator("#bnav a").count() == 4, "alt naviqasiya 4 bendlidir",
       pg.locator("#bnav a").count())
    #  PWA: manifest, tema rengi, ikonlar, qurasdirma skripti
    ok(pg.locator('link[rel="manifest"]').count() == 1, "manifest baglanib")
    mf = pg.evaluate("""async () => {
        const r = await fetch('manifest.json');
        if (!r.ok) return null;
        return await r.json();
    }""")
    ok(mf is not None, "manifest.json yuklenir")
    ok(mf and mf.get("display") == "standalone", "standalone rejimi",
       mf and mf.get("display"))
    ok(mf and mf.get("start_url") == "./", "start_url duzgun")
    ok(mf and len(mf.get("icons") or []) == 4, "dord ikon var",
       mf and len(mf.get("icons") or []))
    ok(any(i.get("purpose") == "maskable" for i in (mf or {}).get("icons", [])),
       "maskable ikon var")
    ok(pg.locator('meta[name="theme-color"]').count() == 1, "tema rengi var")
    ico = pg.evaluate("""async () => {
        const r = await fetch('../assets/icons/icon-512.png');
        return r.ok ? r.headers.get('content-type') : null;
    }""")
    ok(ico is not None and "image" in ico, "ikon fayli acilir", ico)
    #  http-de service worker QURULMAMALIDIR - yoxlamalar deterministik qalsin
    swn = pg.evaluate("""async () => {
        if (!('serviceWorker' in navigator)) return 0;
        const r = await navigator.serviceWorker.getRegistrations();
        return r.length;
    }""")
    ok(swn == 0, "http-de service worker qurulmur", swn)

    nvt = " | ".join(pg.locator("#bnav a").all_inner_texts())
    ok("Paket" not in nvt, "alt menyuda Paket yoxdur", nvt)
    #  16.09: Suallar -> Qruplar
    ok("Qruplar" in nvt and "Suallar" not in nvt, "alt menyuda Qruplar var, Suallar yoxdur", nvt)
    #  bu hesabda hele qrup yoxdur - ekranda bos kart + forma
    pg.click("#bnav a[href='#/gs']"); pg.wait_for_selector("#groups .empty", timeout=8000)
    ok(pg.locator("#gForm").count() == 1 and "Qruplarınız" in pg.inner_text("#band"),
       "Qruplar ekrani: bos kart + forma")
    pg.click("#btnBack"); pg.wait_for_selector("#onb #gForm", timeout=8000)
    ok(pg.locator("#btnPkt").count() == 0, "suretli emeliyyatlarda Paket yoxdur")
    #  unvanla da acilmir - ana sehifeye qaytarir
    pg.goto(PANEL + "#/p"); pg.wait_for_timeout(700)
    ok("Paketlər" not in pg.inner_text("#main"), "unvanla da Paket acilmir")
    pg.goto(PANEL + "#/"); pg.wait_for_selector("#gForm", timeout=8000)
    # kontekst 430px-dedir - dar ekranda panel gorunur, masaustunde yox
    ok(pg.locator("#bnav").is_visible(), "dar ekranda alt panel gorunur")
    pg.set_viewport_size({"width": 1280, "height": 900})
    pg.wait_for_timeout(200)
    ok(not pg.locator("#bnav").is_visible(), "masaustunde alt panel gizlidir")
    pg.set_viewport_size({"width": 430, "height": 900})
    pg.wait_for_timeout(200)
    pg.locator("#bnav a", has_text="Profil").click()
    pg.wait_for_selector("#meSubs", timeout=8000)
    ok(True, "alt paneldan profil acilir")
    pg.locator("#btnBack").click()
    pg.wait_for_selector("#btnGroup", timeout=8000)

    ok(pg.locator("#btnBell").count() == 1, "ustlukde zeng duymesi var")
    pg.click("#btnBell")
    pg.wait_for_selector("#btnBack", timeout=8000)
    # h2 CSS ile boyudulur - metn yox, unvan yoxlanilir
    ok(pg.evaluate("location.hash") == "#/n", "bildirisler ekrani acilir",
       pg.evaluate("location.hash"))
    ok("abunə paketi ilə" in pg.inner_text("#main"),
       "paketsiz hesabda siqnal upsell gorunur")
    pg.locator("#btnBack").click()
    pg.wait_for_selector("#btnGroup", timeout=8000)

    print("B · Qrup yaratmaq")
    # siniflər ayrıca sorğu ilə gəlir - dolmasını gözləyirik
    pg.wait_for_function("document.querySelectorAll('#glevel option').length > 1",
                         timeout=8000)
    ok(pg.locator("#glevel option").count() >= 5, "sinif siyahisi dolur",
       pg.locator("#glevel option").count())
    pg.fill("#gname", "Cume qrupu")
    pg.select_option("#glevel", "3")
    pg.click("#btnGroup")
    pg.wait_for_selector("#groups .gcard", timeout=8000)
    txt = pg.inner_text("#groups")
    ok("Cume qrupu" in txt, "qrup siyahida gorunur")
    ok("3-cü sinif" in txt, "SINIF siyahida gorunur", txt.replace("\n", " ")[:70])
    ok("0 şagird" in txt, "sagird sayi 0")
    # qosulma kodu sagird axininda istifade olunmur - UI-da gosterilmir
    code = re.search(r"\b([A-Z2-9]{8})\b", txt.replace("\n", " "))
    ok(code is None, "qosulma kodu siyahida GORUNMUR",
       code.group(1) if code else "")

    #  YUXARI SINIF.  Panel evvel hemise p_program_slug="ibtidai"
    #  gonderirdi, server ise sinfi HEMIN proqramin icinde axtarirdi -
    #  8-ci sinif orada olmadigi ucun qrup SINIFSIZ yaranirdi.
    #  Sessizce: xeta yox, sadece sinif itirdi.  1-4 islerdi, 5-11 yox.
    pg.fill("#gname", "Sekkizinci qrup")
    pg.select_option("#glevel", "8")
    pg.click("#btnGroup")
    pg.wait_for_function(
        "document.querySelector('#groups') && "
        "document.querySelector('#groups').innerText.indexOf('Sekkizinci qrup') >= 0",
        timeout=8000)
    t8 = pg.inner_text("#groups")
    ok("8-ci sinif" in t8, "YUXARI sinif (8) itmir - qrup sinifli yaranir",
       [x for x in t8.split("\n") if "Sekkizinci" in x or "sinif" in x][:3])
    row = db("""select l.code as sinif, p.slug as program
                  from public.classes c
                  left join public.levels   l on l.id = c.level_id
                  left join public.programs p on p.id = c.program_id
                 where c.name = 'Sekkizinci qrup'""", one=True)
    ok(row is not None and row["sinif"] == "8", "bazada sinif 8-dir",
       row and row["sinif"])
    #  Proqram GONDERILENDEN yox, SINIFDEN toremelidir
    ok(row is not None and row["program"] not in (None, "ibtidai"),
       "proqram sinifden toreyib (ibtidai qalmayib)", row and row["program"])

    print("C · Şagird əlavə etmək")
    pg.click("#groups .gcard")
    pg.wait_for_selector("#gTabs", timeout=8000)
    ok("Cume qrupu" in pg.inner_text("h1"), "qrup ekrani acilir")
    ok("3-cü sinif" in pg.inner_text("#gMeta"), "sinif qrup ekraninda da gorunur",
       pg.inner_text("#gMeta").replace("\n", " "))

    try: pg.wait_for_selector("#sname", state="visible", timeout=3000)   # 0 sagirdde forma ozu acilir

    except Exception: pg.click("#btnStuOpen")
    pg.fill("#sname", "Aysu Məmmədova")
    pg.click("#btnStu")
    pg.wait_for_selector(".stu", timeout=8000)
    s = pg.inner_text(".stu")
    ok("Aysu Məmmədova" in s, "sagird siyahiya dusur")
    ok("Aysu M." not in s, "muellim yalniz tam adi gorur", s.replace("\n", " ")[:60])
    scode = re.search(r"\b([A-Z2-9]{8})\b", s)
    ok(scode is not None, "giris kodu gorunur", scode.group(1) if scode else s[:60])
    first_code = scode.group(1) if scode else None

    ok(pg.locator("#snick").count() == 0,
       "leqeb sahesi yoxdur - qisa forma avtomatik yaranir")
    sagird_formu(pg)
    pg.fill("#sname", "Kənan Əliyev")
    pg.click("#btnStu"); pg.wait_for_timeout(900)
    ok(pg.locator(".stu").count() == 2, "ikinci sagird elave olunur")
    ok("Kənan Əliyev" in pg.inner_text("#stu"), "siyahida TAM ad gorunur")
    ok("Kənan Ə." not in pg.inner_text("#stu"),
       "qisa forma siyahida gorunmur - muellim ancaq tam adi gorur")

    print("D · WhatsApp və kopyalama")
    pg.evaluate("window.__opened=null; window.open = (u)=>{ window.__opened=u; return null; }")
    pg.locator("[data-wa]").first.click(); pg.wait_for_timeout(200)
    wa = pg.evaluate("window.__opened")
    ok(wa and wa.startswith("https://wa.me/?text="), "wa.me linki acilir", (wa or "")[:45])
    ok(wa and "example.test" in wa, "linkde sagird tetbiqinin unvani var")
    ok(wa and first_code and first_code in wa, "linkde giris kodu var")

    pg.locator("[data-copy]").first.click(); pg.wait_for_timeout(400)
    #  Ikon duymede yazi sigmirdi (29.09) - teqdiq indi yalniz ✓ isaresidir
    ok("M4 10l3.6 3.6" in pg.locator("[data-copy]").first.inner_html(),
       "kopyala duymesi teqdiq verir (✓ isaresi)")
    ok(pg.evaluate("navigator.clipboard.readText()") == first_code,
       "kod lovheye kopyalanir")

    print("E · Paket limiti panel içində")
    for nm in ["Sagird 3", "Sagird 4", "Sagird 5"]:
        sagird_formu(pg)
        pg.fill("#sname", nm)
        pg.click("#btnStu"); pg.wait_for_timeout(700)
    ok(pg.locator(".stu").count() == 5, "5 sagird elave olundu",
       pg.locator(".stu").count())

    try: pg.wait_for_selector("#sname", state="visible", timeout=3000)   # 0 sagirdde forma ozu acilir

    except Exception: pg.click("#btnStuOpen")
    pg.fill("#sname", "Altinci Sagird")
    pg.click("#btnStu"); pg.wait_for_timeout(900)
    err = pg.inner_text("#sErr")
    ok("limit" in err.lower() or "dolub" in err.lower(),
       "6-ci sagirdde limit mesaji cixir", err.strip()[:70])
    ok(pg.locator(".stu").count() == 5, "limit asilmadi - hele de 5 sagird")
    ok(pg.is_visible("#btnStu"), "xetadan sonra panel cokmur")

    #  Qrup zolagindaki kart da .seat sinfindedir - ana ekrani
    #  gozlemesek onu oxuyuruq (yaris).  #hTiles yalniz Icmaldadir.
    pg.click("#btnBack"); pg.wait_for_selector("#hTiles", timeout=8000)
    pg.wait_for_selector(".bseat .seat", timeout=8000)
    ok("5 / 5" in pg.inner_text(".seat"), "yer gostericisi 5 / 5 gosterir",
       pg.inner_text(".seat").replace("\n", " "))
    ok("dolub" in pg.inner_text("#main").lower(), "limit xeberdarligi gorunur")

    print("F · Kodu yeniləmək")
    pg.click("#groups .gcard"); pg.wait_for_selector(".stu", timeout=8000)
    pg.on("dialog", lambda d: d.accept())
    # Kod yenilemek siyahida yox, qelemin altindadir (nadir + geri donusu yox)
    ok(pg.locator(".stu [data-reset]").count() == 0,
       "kod yenileme siyahini doldurmur")
    pg.locator("[data-edit]").first.click()
    pg.wait_for_selector(".edit [data-reset]", timeout=8000)
    ok(True, "kod yenileme redakte panelindedir")
    pg.locator(".edit [data-reset]").first.click(); pg.wait_for_timeout(1000)
    new_code = re.search(r"\b([A-Z2-9]{8})\b", pg.inner_text(".stu"))
    ok(new_code and new_code.group(1) != first_code, "kod deyisdi",
       (first_code or "?") + " -> " + (new_code.group(1) if new_code else "?"))

    print("F2 · Telefonda şagird sətri")
    pg.set_viewport_size({"width": 360, "height": 780})
    pg.click("#groups .gcard") if pg.locator("#groups .gcard").count() else None
    pg.wait_for_selector(".stu", timeout=8000)
    h = pg.locator(".stu").first.evaluate("e => e.getBoundingClientRect().height")
    #  HEDD 120 -> 145 (db/182).  Valideyn girisi susmaya gore aciq
    #  oldu, setirde artiq IKI kod xetti var: sagird ve valideyn.
    #  Hedd «reqem uygunlassin» deye qaldirilmayib - CSS-de bosluqlar
    #  yigildi, sonra qalan hundurluk olculdu ve gozle yoxlanildi.
    #  Bu, informasiyanin artmasinin dogru qiymetidir; kodlari
    #  gizletmek «Gonder»i bir toxunus uzaqlasdirardi.
    #  HEDD 145 -> 160 (205).  Setirde artiq NETICE xetti var («hələ
    #  girməyib · test verilməyib»); girmeyen sagirdde iki kod xetti de
    #  aciqdir.  Olculdu: 153px (bosluqlar 8->6, padding 12->11).
    ok(h <= 160, "sagird setri telefonda yigcamdir", str(round(h)) + "px")
    ok(pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"),
       "telefonda yana surusme yoxdur")
    pg.set_viewport_size({"width": 430, "height": 900})

    print("G · Çıxış və yenidən giriş")
    pg.click("#btnOut"); pg.wait_for_selector("#btnAuth", timeout=8000)
    ok(True, "cixis isleyir")
    pg.fill("#email", "leyla@test.az"); pg.fill("#pass", "parol1234")
    pg.click("#btnAuth")
    pg.wait_for_selector(".seat", timeout=8000)
    ok("5 / 5" in pg.inner_text(".seat"), "yenidən girişdə melumat yerindedir")

    pg.reload(); pg.wait_for_selector("#groups .gcard", timeout=8000)
    ok("Cume qrupu" in pg.inner_text("#groups"), "sessiya sehife yenilenmesinden sonra qalir",
       pg.inner_text("#groups").replace("\n", " ")[:50])

    print("H · Ad dəyişmək")
    pg.click("#groups .gcard"); pg.wait_for_selector("#btnRen", timeout=8000)
    pg.click("#btnRen"); pg.wait_for_selector("#gNew", timeout=8000)
    ok(pg.input_value("#gNew") == "Cume qrupu", "hazirki ad forma dolur",
       pg.input_value("#gNew"))
    pg.fill("#gNew", "   "); pg.click("#gSave"); pg.wait_for_timeout(400)
    ok("boş ola bilməz" in pg.inner_text("#gRenErr"), "bos ad qebul edilmir")
    ok(pg.locator("#gLev").count() == 1, "ad formasinda sinif secimi de var")
    ok(pg.input_value("#gLev") == "3", "hazirki sinif secili gelir",
       pg.input_value("#gLev"))
    pg.fill("#gNew", "Bazar ertəsi qrupu")
    pg.select_option("#gLev", "4")
    pg.click("#gSave"); pg.wait_for_timeout(900)
    ok(pg.locator("#gRen").count() == 0, "yadda saxlayandan sonra forma baglanir")
    ok("Bazar ertəsi qrupu" in pg.inner_text("#gName"), "yeni ad ekranda",
       pg.inner_text("#gName"))
    ok("Bazar ertəsi qrupu" in pg.inner_text("#topTitle"), "ustlukde de yenilenir")
    ok("4-cü sinif" in pg.inner_text("#gMeta"), "sinif derhal yenilenir",
       pg.inner_text("#gMeta").replace("\n", " "))
    pg.reload(); pg.wait_for_selector("#gName", timeout=10000)
    ok("Bazar ertəsi qrupu" in pg.inner_text("#gName"), "ad bazada saxlanildi")
    ok("4-cü sinif" in pg.inner_text("#gMeta"), "sinif de bazada saxlanildi")

    # Sagirdin adi
    pg.locator("[data-edit]").first.click(); pg.wait_for_selector(".edit", timeout=8000)
    ok(pg.locator(".eName").first.input_value() == "Aysu Məmmədova",
       "sagirdin hazirki adi forma dolur")
    ok(pg.locator(".eNick").count() == 0, "redaktede de leqeb sahesi yoxdur")
    pg.locator(".eName").first.fill("Aysel Məmmədova")
    pg.locator(".eSave").first.click(); pg.wait_for_timeout(1000)
    t = pg.inner_text("#stu")
    ok("Aysel Məmmədova" in t, "sagirdin adi deyisdi")
    ok("Aysu Məmmədova" not in t, "kohne ad qalmadi")
    # Qisa forma da OZU yenilenmelidir - lovhede o gorunur
    nick = db_nick("Aysel Məmmədova")
    ok(nick == "Aysel M.", "qisa forma avtomatik yenilendi", nick)

    print("I · Hesabat və marşrut")
    pg.click("#btnRep"); pg.wait_for_selector(".stats", timeout=8000)
    ok("#/r/" in pg.url, "hesabat unvanda gorunur", pg.url.split("#")[-1])
    ok(pg.is_visible("#btnRef"), "'Yenile' duymesi var")
    ok("Son yenilənmə" in pg.inner_text("#main"), "son yenilenme vaxti yazilir")
    ok("5 / 5" in pg.inner_text(".stats") or "0 / 5" in pg.inner_text(".stats"),
       "xulase kartlari dolur", pg.inner_text(".stats").replace("\n", " ")[:40])
    # Menimseme zolagi GORUNUR olmalidir: "ok" sinfi base.css-in mesaj
    # qutusu ile toqqusub zolagi gizledirdi (ucuncu bele toqqusma) -
    # meter artiq m-ok/m-mid/m-low isledir, kohne adlar qayitmasin
    ok(pg.evaluate(
        "!document.querySelector('.meter.ok') && !document.querySelector('.meter.mid')"
        " && !document.querySelector('.meter.low')"),
       "meter koehne toqqusan sinifleri islemir")

    # Sehife yenilenende muellim yerini itirmemelidir
    url = pg.url
    pg.reload(); pg.wait_for_selector(".stats", timeout=10000)
    ok(pg.url == url, "sehife yenilendikde HESABATDA qalir", pg.url.split("#")[-1])
    ok("Son yenilənmə" in pg.inner_text("#main"), "hesabat yeniden yuklendi")

    # "Yenile" sehifeni yeniden yuklemeden melumati getirir
    pg.click("#btnRef"); pg.wait_for_timeout(900)
    ok(pg.url == url, "'Yenile' unvani deyismir")
    ok(pg.is_visible(".stats"), "'Yenile'-den sonra hesabat yerindedir")

    # Sagird hesabatina kecid ve geri
    pg.locator("[data-s]").first.click(); pg.wait_for_selector(".stats", timeout=8000)
    ok("#/s/" in pg.url, "sagird hesabati unvanda", pg.url.split("#")[-1])
    pg.go_back(); pg.wait_for_selector("#btnRef", timeout=8000)
    ok("#/r/" in pg.url, "brauzerin 'geri' duymesi isleyir", pg.url.split("#")[-1])
    pg.click("#btnB"); pg.wait_for_selector("#gTabs", timeout=8000)
    #  «Geri» GELDIYI yere qaytarir (hesabat) - sonraki addim ana ekrani ozu acir
    pg.click("#btnBack"); pg.wait_for_function("location.hash.indexOf('#/g/') !== 0", timeout=8000)

    print("I2 · Şagirdi dayandırmaq — yer azad olur")
    #  Yer limiti "is_active"e baxir, amma panelde sagirdi deaktiv
    #  etmek yolu YOX idi: yer bir defe tutulurdu ve geri qayitmirdi.
    #  Kecen ilin sagirdi bu ilin yerini yeyirdi.
    pg.goto(PANEL + "#/"); pg.reload()
    pg.wait_for_selector("#groups .gcard", timeout=8000)
    used0 = pg.inner_text(".seat .num").split("/")[0].strip()
    pg.locator("#groups .gcard").first.click()
    pg.wait_for_selector(".stu", timeout=8000)
    n0 = pg.locator(".stu").count()
    #  «Dayandır» setirde deyil, qelemin altindadir (nadir emeliyyat)
    ok(pg.locator("[data-arch]").count() == 0, "setirde «Dayandır» yoxdur (redakte panelindedir)")
    ok(pg.locator("details.arxiv").count() == 0, "dayandirilmis bolmesi hele yoxdur")

    ad = pg.locator(".stu b").first.inner_text()
    pg.locator(".stu [data-edit]").first.click(); pg.wait_for_selector(".stu .edit [data-arch]", timeout=8000)
    ok(pg.locator("[data-arch]").count() == 1, "redakte panelinde «Dayandır» var")
    pg.locator("[data-arch]").first.click()
    pg.wait_for_selector("details.arxiv", timeout=8000)
    ok(pg.locator("details.arxiv").count() == 1, "dayandirilmis bolmesi cixir")
    ok(pg.locator(".stu.off").count() == 1, "sagird dayandirilmis gorunusune kecir",
       pg.locator(".stu.off").count())
    #  DIQQET: bolme YIGILMIS gelir - inner_text bagli <details>-in
    #  icini QAYTARMIR.  Acib oxuyuruq (istifadeci de bele edir).
    pg.locator("details.arxiv summary").click()
    pg.wait_for_selector("details.arxiv[open]", timeout=8000)
    ok(ad in pg.inner_text("details.arxiv"), "bolmede DUZ sagird var", ad)
    ok("Dayandırılıb" in pg.inner_text(".stu.off"), "sebeb yazilir",
       pg.inner_text(".stu.off").replace("\n", " ")[:70])
    #  arxivdeki setirde kod/gonder duymeleri OLMAMALIDIR - kod onsuz
    #  da islemir, gostermek aldadici olardi
    ok(pg.locator(".stu.off [data-wa]").count() == 0,
       "dayandirilmisda «Göndər» duymesi yoxdur")
    ok(pg.locator(".stu.off .code").count() == 0, "dayandirilmisda giris kodu gosterilmir")
    ok(pg.locator(".stu.off [data-rep]").count() == 1,
       "«Şagirdə bax» qalir - kecmis neticeler itmeyib")

    row = db("select is_active from public.students where full_name = %s",
             (ad,), one=True)
    ok(row is not None and row["is_active"] is False, "bazada dayandirilib",
       row and row["is_active"])

    #  yer sayğaci ASAGI dusmelidir - kes tezelenmelidir
    pg.goto(PANEL + "#/"); pg.reload()
    pg.wait_for_selector(".seat .num", timeout=8000)
    used1 = pg.inner_text(".seat .num").split("/")[0].strip()
    ok(int(used1) == int(used0) - 1, "yer sayğaci azalir",
       "%s -> %s" % (used0, used1))
    #  qrup setrindeki sagird sayi da azalmalidir
    pg.wait_for_function(
        "!/Yüklənir/.test(document.getElementById('groups').textContent)",
        timeout=8000)
    ok("%d şagird" % (n0 - 1) in pg.inner_text("#groups"),
       "qrup setrinde de dayandirilmis sayilmir",
       pg.inner_text("#groups").replace("\n", " ")[:70])

    print("I3 · Davam etdirmək")
    pg.locator("#groups .gcard").first.click()
    pg.wait_for_selector("details.arxiv", timeout=8000)
    if pg.locator("details.arxiv:not([open])").count():
        pg.locator("details.arxiv summary").click()
    pg.locator("[data-unarch]").first.click()
    pg.wait_for_function(
        "n => document.querySelectorAll('.stu:not(.off)').length === n",
        arg=n0, timeout=8000)
    ok(pg.locator(".stu.off").count() == 0, "dayandirilmis siyahisi bosaldi")
    ok(pg.locator("details.arxiv").count() == 0, "bolme itir")
    row = db("select is_active from public.students where full_name = %s",
             (ad,), one=True)
    ok(row is not None and row["is_active"] is True, "bazada davam etdirilib",
       row and row["is_active"])

    print("J · Başqa müəllim heç nə görmür")
    pg2 = new_page(ctx)
    pg2.goto(PANEL)
    pg2.evaluate("localStorage.clear()")
    signup(pg2, "ozge@test.az", "Ozge Muellim")
    pg2.wait_for_selector("#btnSetup", timeout=8000)
    pg2.fill("#aname", "Ozge - 4B sinfi")
    pg2.click("#btnSetup")
    pg2.wait_for_selector("#btnGroup", timeout=8000)
    ok("0 / 5" in pg2.inner_text(".seat"), "yeni muellimde 0 sagird")
    #  16.09: bos hesabda #groups bosdur - BASLANGIC karti (1-ci addim) cixir
    pg2.wait_for_selector("#onb #gForm", timeout=8000)
    ok(pg2.locator("#groups .gcard").count() == 0 and pg2.locator("#onb .ost.cur").count() == 1,
       "yeni muellim basqasinin qrupunu gormur",
       pg2.inner_text("#onb .ost.cur")[:60])

    print("K · Yanlış parol")
    pg3 = new_page(ctx)
    pg3.goto(PANEL); pg3.evaluate("localStorage.clear()"); pg3.reload()
    pg3.wait_for_selector("#btnAuth", timeout=8000)
    pg3.fill("#email", "leyla@test.az"); pg3.fill("#pass", "sehvparol")
    pg3.click("#btnAuth"); pg3.wait_for_timeout(800)
    ok(pg3.is_visible("#authErr") and pg3.inner_text("#authErr").strip() != "",
       "yanlis parolda anlasilan xeta", pg3.inner_text("#authErr").strip()[:50])
    ok(pg3.is_visible("#btnAuth"), "xetadan sonra ekran qalir")

    ctx.close()
    br.close()

print()
if fails:
    print("UGURSUZ: %d" % len(fails))
    for f in fails: print("  - " + f)
    sys.exit(1)
print("PANEL: BUTUN YOXLAMALAR KECDI")
