# -*- coding: utf-8 -*-
"""e2e testleri ucun ortaq hazirliq addimlari.

Niye: yeni Icmalda (YENI dizayn) qrup formasi ana ekranda BIRBASA yoxdur - «Qrup yarat»
(#yFirstG / #yNewG) onu acir (#/gs), qrup yaranan kimi ise qrupun ICI acilir (#/g/<id>).
25 test kohne axini (#btnGroup ana ekranda, sonra «#groups .gcard» siyahisi) gozleyirdi
ve hazirliqda yixilirdi (30.11).  Axin bir de deyisse, yalniz bu fayl deyisir.
"""

def gorunur(pg, sels, t=15000):
    """Siyahidaki seciciLERDEN HER HANSI BIRI gorunene qeder gozle.
    wait_for_selector("a, b") ilk tapilan elementi gozleyir - o gizlidirse vaxt bitir."""
    pg.wait_for_function(
        "(ss) => ss.some(s => Array.from(document.querySelectorAll(s)).some(e => e.offsetParent !== null))",
        arg=sels, timeout=t)


def ana_ekran(pg, t=15000):
    """Muellim paneli acildi (qeydiyyatdan / girisden sonra)."""
    gorunur(pg, ["#btnGroup", "#yFirstG", "#yNewG"], t)


def qrup_formu(pg, t=15000):
    """Qrup yaratma formasini ac (#btnGroup gorunsun)."""
    ana_ekran(pg, t)
    if not (pg.locator("#btnGroup").count() and pg.locator("#btnGroup").first.is_visible()):
        pg.locator("#yFirstG, #yNewG").first.click()
    pg.wait_for_selector("#btnGroup", state="visible", timeout=t)


def qrup_yarat(pg, ad, sinif=None, t=15000):
    """Qrup yarat ve icine kec (#gTabs)."""
    qrup_formu(pg, t)
    pg.fill("#gname", ad)
    if sinif:
        pg.select_option("#glevel", sinif)
    pg.click("#btnGroup")
    #  yeni ekran qrupun icine ozu kecir (#gSek); kohne ekran siyahida saxlayir - karta basilir
    gorunur(pg, ["#gTabs", "#gSek", "#groups .gcard"], t)
    if not pg.locator("#gTabs, #gSek").count():
        pg.locator("#groups .gcard").last.click()
    gorunur(pg, ["#gTabs", "#gSek"], t)


def sagird_formu(pg, t=15000):
    """Qrupun icinde «yeni sagird» formasini ac (#sname gorunsun).
    Yeni qrup ekrani «Şagirdlər» sekmesinde acilmir - #/g/<id>/s-e kecilir."""
    import re
    if pg.locator("#sname").count() and pg.locator("#sname").first.is_visible():
        return
    if pg.locator("#gSek").count():
        h = pg.evaluate("location.hash")
        m = re.match(r"#/g/([0-9a-f-]{36})", h or "")
        if m and not h.endswith("/s"):
            pg.evaluate("(g) => { location.hash = '#/g/' + g + '/s'; }", m.group(1))
        gorunur(pg, ["#btnStuOpen", "#sname"], t)
    try:
        pg.wait_for_selector("#sname", state="visible", timeout=3000)
    except Exception:
        pg.click("#btnStuOpen")
        pg.wait_for_selector("#sname", state="visible", timeout=t)


def ac_bolmeler(pg):
    """Test yiğ ekraninda «Əlavə seçimlər» (#gMore), «Mövzu» (#gTopD) ve vereqde «Digər əməliyyatlar» (#pMore) bukulu gelir
    («növbəti işi asanlaşdır»).  Kohne testler #gPool, #gCnt, #gTop-u birbasa gorunen gozleyir -
    bolme ekrana gelen kimi BIR DEFE acilir (yeniden cizilende yenisi de acilir).
    Sehife yaranan kimi, naviqasiyadan ONCE cagirilir."""
    pg.add_init_script("""(() => {
      const ids = ['gMore', 'gTopD', 'pMore'];
      const f = () => ids.forEach(id => {
        const d = document.getElementById(id);
        if (d && !d.open && !d.dataset.e2e) { d.open = true; d.dataset.e2e = '1'; }
      });
      new MutationObserver(f).observe(document, { childList: true, subtree: true });
    })()""")


def gen_sinif(pg, kod, t=15000):
    """Test yığ: sinif secilmeyibse test YIGILMIR (#btnMake sonukdur) - kohne testler yalniz
    fenni secirdi.  Sinif cipini sec ve duymenin acilmasini gozle."""
    pg.wait_for_selector('#gLevs .chip[data-l="%s"]' % kod, timeout=t)
    if "on" not in (pg.locator('#gLevs .chip[data-l="%s"]' % kod).get_attribute("class") or ""):
        pg.click('#gLevs .chip[data-l="%s"]' % kod)
    pg.wait_for_function("() => { const b = document.getElementById('btnMake'); return b && !b.disabled; }", timeout=t)
