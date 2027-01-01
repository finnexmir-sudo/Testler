#!/usr/bin/env python3
"""ferdi_paket_yoxla.py - ferdi ders paketinin STATIK yoxlamasi (SQL islətmədən).

Bankin (private bil10-bank) db/*.sql fayllarini oxuyur, nisan fayllarinin «tags» yenilemelerini
sira ile (sort -V) TEQLID edir ve her ders ucun yoxlayir:

  S1  ferdi_skill (metn fayli): 1-3 esas bacariq (sira 1..N, 01.01: say derse gore), ad / izah / numune dolu; onsert kodlari dersde var
  S2  ferdi_hint: dersin her bacariginda pille 1 ve 2 (dolu), en coxu 3
  S3  hovuz nisani: sualda bu dersin bir hovuz:<ders>:X nisani, X in A/B/C/C2/P1/P2
  S3b bac: nisani dersin bacariqlarindan (yoxsa sual hec vaxt verilmir - QEYD, olu material)
  S4  saylar (aile = eyni: ve ya tek sual):  A = 3 sual / 3 aile her esas bacariqda;  B >= 4 aile (standart 7);
      C + C2 >= 3 aile (standart C >= 3, C2 >= 5);  on sert: P yoxlama >= 1 (standart 3), P mesq >= 4 aile (standart 7)
  S5  aile tecridi: bir aile B, C, C2-den yalniz birinde; A ile C/C2 kesismir
  S6  hovuz suali bankda var (ext_key nisan / metn faylindan basqa bir faylda yazilib)
  S7  media: hovuz suallarinin metninde sekil / ses istinadi varsa, fayl Testler-de movcuddur

Statusu (published / mesq) statik bilmek tam mumkun deyil: «mesq» sayilir - ext_key «mesq-» saxlayirsa ve ya
sualin yazildigi faylda status 'mesq' varsa.  P yoxlama / P mesq saylari ona gore TEXMINIDIR - dəqiq olcu
db/test/ferdi_paket_qebul.sql (K11, D3, D4) - bazada.

Netice: XETA (muherrik islemez / qayda pozulur), QEYD (standartdan asagi, muherrik isleyir), OK.
Cixis kodu: XETA varsa 1.  Hesabatda yalniz ID, say, nisan - sual metni ve acar CIXMIR (Testler PUBLIC-dir).

Isledilme:
  python3 test/ferdi_paket_yoxla.py                      # ../bil10-bank, butun dersler
  python3 test/ferdi_paket_yoxla.py --bank /yol/bil10-bank --ders az-5-soz-qurulusu-ahenk
"""
import argparse
import os
import re
import sys
from collections import defaultdict

HOVUZLAR = ("A", "B", "C", "C2", "P1", "P2")
MEDIA_RE = re.compile(r"[\w./-]+\.(?:png|svg|jpe?g|webp|gif|mp3|ogg|wav|m4a)\b", re.I)


def sort_v(name):
    return [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", name)]


def sql_str(s):
    return s.replace("''", "'")


# --------------------------------------------------------------- SQL deyer tuple-lari
def tuples(text):
    """values (...) , (...) siyahisindaki tuple-lari Python siyahisina cevirir (string, reqem, null, array[...], '{..}')."""
    out = []
    i, n = 0, len(text)
    while i < n:
        if text[i] != "(":
            i += 1
            continue
        j, vals, ok = i + 1, [], True
        while j < n:
            while j < n and text[j] in " \t\r\n":
                j += 1
            if j >= n:
                ok = False
                break
            c = text[j]
            if c == "'":
                k = j + 1
                buf = []
                while k < n:
                    if text[k] == "'" and k + 1 < n and text[k + 1] == "'":
                        buf.append("'")
                        k += 2
                    elif text[k] == "'":
                        break
                    else:
                        buf.append(text[k])
                        k += 1
                v = "".join(buf)
                j = k + 1
                if v.startswith("{") and v.endswith("}"):
                    v = [x.strip().strip('"') for x in v[1:-1].split(",") if x.strip()]
                vals.append(v)
            elif text.startswith("array[", j) or text.startswith("ARRAY[", j):
                k = j + 6
                arr = []
                while k < n and text[k] != "]":
                    if text[k] == "'":
                        m = k + 1
                        buf = []
                        while m < n:
                            if text[m] == "'" and m + 1 < n and text[m + 1] == "'":
                                buf.append("'")
                                m += 2
                            elif text[m] == "'":
                                break
                            else:
                                buf.append(text[m])
                                m += 1
                        arr.append("".join(buf))
                        k = m + 1
                    else:
                        k += 1
                vals.append(arr)
                j = k + 1
            else:
                m = re.match(r"(null|true|false|-?\d+(?:\.\d+)?)", text[j:], re.I)
                if not m:
                    ok = False
                    break
                t = m.group(1).lower()
                vals.append(None if t == "null" else int(t) if t.lstrip("-").isdigit() else t)
                j += len(m.group(1))
            # tip cevirmesi (::text[], ::jsonb ...)
            m = re.match(r"\s*::\s*[\w\[\]]+", text[j:])
            if m:
                j += m.end()
            while j < n and text[j] in " \t\r\n":
                j += 1
            if j < n and text[j] == ",":
                j += 1
                continue
            if j < n and text[j] == ")":
                j += 1
                break
            ok = False
            break
        if ok and vals:
            out.append(vals)
            i = j
        else:
            i += 1
    return out


# --------------------------------------------------------------- nisan emulyasiyasi
UPD_RE = re.compile(r"update\s+public\.questions\s+q\s+set\s+tags\s*=(.*?);", re.I | re.S)
#  01.01: bankin AZ fayllari «with d (ext, t, p)» yazir (p - on sert setri: kohne eyni: saxlanir)
WITH_D_RE = re.compile(r"with\s+d\s*\(\s*ext\s*((?:,\s*\w+\s*)*)\)\s+as\s*\(\s*values(.*?)\n\s*\)\s*\n", re.I | re.S)
CASE_RE = re.compile(r"x\s*!~\s*\(\s*case\s+when\s+d\.(\w+)\s+then\s+'((?:[^']|'')*)'\s+else\s+'((?:[^']|'')*)'\s+end\s*\)", re.I)


def strip_fn(expr):
    """set tags = array(select x ... where <sertler>) - hansi nisanlar silinir."""
    m = re.search(r"where(.*?)\)\s*(\|\||,\s*updated_at|$)", expr, re.S | re.I)
    cond = m.group(1) if m else ""
    regs = [re.compile(sql_str(r)) for r in re.findall(r"x\s*!~\s*'((?:[^']|'')*)'", cond)]
    likes = [sql_str(l).replace("%", "") for l in re.findall(r"x\s+not\s+like\s+'((?:[^']|'')*)'", cond, re.I)]
    mc = CASE_RE.search(cond)
    r_yes = re.compile(sql_str(mc.group(2))) if mc else None
    r_no = re.compile(sql_str(mc.group(3))) if mc else None

    def f(tag, p=None):
        if mc and (r_yes if p else r_no).search(tag):
            return True
        return any(r.search(tag) for r in regs) or any(tag.startswith(l) for l in likes)
    return f


def emul(bank_db):
    """ext_key -> tags (bankin nisan fayllari sira ile).  Yalniz «update public.questions q set tags» setirleri."""
    tags = defaultdict(set)
    files = sorted((f for f in os.listdir(bank_db) if f.endswith(".sql")), key=sort_v)
    tagfiles = set()
    for f in files:
        txt = open(os.path.join(bank_db, f), encoding="utf-8", errors="replace").read()
        if "set tags" not in txt and "SET tags" not in txt:
            continue
        #  01.01: faylda bir nece «with d (...)» bloku ola biler (ferqli sutunlarla) - her update ozunden
        #  EVVELKI bloku isledir; sutunlar adla: t - elave olunan nisan(lar), p - on sert setri
        blocks = []
        for m in WITH_D_RE.finditer(txt):
            cols = ["ext"] + [c.strip() for c in m.group(1).split(",") if c.strip()]
            blocks.append((m.start(), cols, [t for t in tuples(m.group(2)) if t and isinstance(t[0], str)]))
        used = False
        for m in UPD_RE.finditer(txt):
            body = m.group(1)
            if "array(select x from unnest(q.tags) x" not in body.replace("\n", " "):
                continue
            strip = strip_fn(body)
            if re.search(r"q\.ext_key\s*=\s*d\.ext", body):
                #  sutunlar update-den: «|| d.X» / «|| array[d.X]» - elave olunan, «d.Y = any(q.tags)» - sert, case when d.P - on sert
                prev = [(cols, rows) for pos, cols, rows in blocks if pos < m.start()]
                targets = []
                ma = re.search(r"\|\|\s*(?:array\[\s*)?d\.(\w+)", body)
                #  1674 formasi: «|| array(select y from unnest(d.t) y where y like 'hovuz:%' or <sualda bac: yoxdur>)»
                mu = re.search(r"\|\|\s*array\(\s*select\s+y\s+from\s+unnest\(\s*d\.(\w+)\s*\)", body, re.I)
                yalniz_hovuz = bool(mu) and "y like 'hovuz:%'" in body
                ma = ma or mu
                if prev and ma and ma.group(1) in prev[-1][0]:
                    cols, rows = prev[-1]
                    ai = cols.index(ma.group(1))
                    mcnd = re.search(r"d\.(\w+)\s*=\s*any\s*\(\s*q\.tags\s*\)", body)
                    ci = cols.index(mcnd.group(1)) if mcnd and mcnd.group(1) in cols else None
                    mp = CASE_RE.search(body)
                    pi = cols.index(mp.group(1)) if mp and mp.group(1) in cols else None
                    for t in rows:
                        if len(t) <= ai:
                            continue
                        if ci is not None and (len(t) <= ci or t[ci] not in tags[t[0]]):
                            continue
                        add = t[ai] if isinstance(t[ai], list) else [t[ai]]
                        if yalniz_hovuz and any(x.startswith("bac:") for x in tags[t[0]]):
                            add = [y for y in add if y.startswith("hovuz:")]
                        targets.append((t[0], add,
                                        (str(t[pi]).lower() == "true") if pi is not None and len(t) > pi else None))
            else:
                mx = (re.search(r"ext_key\s+in\s*\((.*?)\)", body, re.S) or
                      re.search(r"ext_key\s*=\s*('(?:[^']|'')*')", body))
                exts = re.findall(r"'((?:[^']|'')*)'", mx.group(1)) if mx else []
                add = []
                ma = re.search(r"\|\|\s*array\[([^\]]*)\]", body)
                if ma and "d.t" not in ma.group(1):
                    add = re.findall(r"'((?:[^']|'')*)'", ma.group(1))
                targets = [(sql_str(e), add, None) for e in exts]
            if not targets:
                continue
            used = True
            for e, add, pp in targets:
                cur = {x for x in tags[e] if not strip(x, pp)}
                tags[e] = cur | set(add)
        if used:
            tagfiles.add(f)
    return tags, tagfiles, files


def metn(bank_db, files):
    """ferdi_skill / ferdi_hint setirleri (sonuncu fayl qalib - metn fayllari dersin setirlerini silib yazir)."""
    skill = {}   # ders -> list of rows
    hint = {}    # bac -> {pille: metn}
    mfiles = set()
    for f in files:
        txt = open(os.path.join(bank_db, f), encoding="utf-8", errors="replace").read()
        if "public.ferdi_skill" not in txt and "public.ferdi_hint" not in txt:
            continue
        for m in re.finditer(r"insert\s+into\s+public\.ferdi_skill\s*\(([^)]*)\)\s*values(.*?);\s*\n", txt, re.I | re.S):
            cols = [c.strip() for c in m.group(1).split(",")]
            rows = [dict(zip(cols, t)) for t in tuples(m.group(2)) if len(t) == len(cols)]
            for d in {r["ders"] for r in rows}:
                skill[d] = [r for r in rows if r["ders"] == d]
            mfiles.add(f)
        for m in re.finditer(r"insert\s+into\s+public\.ferdi_hint\s*\(([^)]*)\)\s*values(.*?);\s*\n", txt, re.I | re.S):
            cols = [c.strip() for c in m.group(1).split(",")]
            rows = [dict(zip(cols, t)) for t in tuples(m.group(2)) if len(t) == len(cols)]
            for b in {r["bac"] for r in rows}:
                hint[b] = {int(r["pille"]): r["metn"] for r in rows if r["bac"] == b}
            mfiles.add(f)
    return skill, hint, mfiles


# --------------------------------------------------------------- yoxlama
def aile(e, tg):
    ey = sorted(t[5:] for t in tg if t.startswith("eyni:"))
    return ey[0] if ey else "#" + e


def yoxla(ders, tags, skill, hint, mesq, defined, media_of, testler):
    res = []

    def yaz(n, ok, ad, info="", qeyd=False):
        res.append((n, "OK" if ok else ("QEYD" if qeyd else "XETA"), ad, info))

    rows = skill.get(ders, [])
    esas = sorted([r for r in rows if r.get("rol") == "esas"], key=lambda r: int(r.get("sira") or 0))
    ons = [r for r in rows if r.get("rol") == "onsert"]
    bacs = {r["bac"] for r in rows}
    yaz("S1", 1 <= len(esas) <= 3 and [int(r["sira"]) for r in esas] == list(range(1, len(esas) + 1))
        and all((r.get(k) or "").strip() for r in esas for k in ("ad", "izah", "numune")),
        "ferdi_skill: 1-3 esas (sira 1..N), ad/izah/numune dolu", f"{len(esas)} esas, {len(ons)} on sert")
    bad = sorted({o for r in esas for o in (r.get("onsert") or []) if o not in bacs})
    yaz("S1b", not bad and all((r.get("ad") or "").strip() for r in ons), "on sert kodlari dersde var, adi dolu",
        "olmayan: " + " ".join(bad) if bad else "")
    eks = sorted(b for b in bacs if not ({1, 2} <= set(hint.get(b, {})) and len(hint.get(b, {})) <= 3
                                        and all((v or "").strip() for v in hint.get(b, {}).values())))
    yaz("S2", not eks, "ipucu: her bacariqda pille 1 + 2 (dolu, <= 3)", "catmir: " + " ".join(eks) if eks else f"{len(bacs)} bacariq")

    pref = f"hovuz:{ders}:"
    hq = {}
    for e, tg in tags.items():
        hv = [t[len(pref):] for t in tg if t.startswith(pref)]
        if hv:
            hq[e] = (hv, tg)
    pozuntu = [e for e, (hv, tg) in hq.items() if len(hv) != 1 or hv[0] not in HOVUZLAR]
    yaz("S3", not pozuntu, "hovuz nisani: sualda bir dene, A/B/C/C2/P1/P2", f"{len(pozuntu)} pozuntu / {len(hq)} sual")

    def bac_of(tg):
        for r in esas + sorted(ons, key=lambda r: (int(r.get("sira") or 0), r["bac"])):
            if "bac:" + r["bac"] in tg:
                return r["bac"]
        return None
    nobac = [e for e, (hv, tg) in hq.items() if bac_of(tg) is None]
    yaz("S3b", not nobac, "hovuz sualinin bac: nisani dersin bacariqlarindandir (yoxsa sual hec vaxt verilmir - olu material)",
        f"{len(nobac)} sual bacariqsiz" + (": " + " ".join(sorted(nobac, key=sort_v)) if nobac else ""), True)

    def say(hvs, bac, st=None, fam=True):
        s = set()
        for e, (hv, tg) in hq.items():
            if hv[0] in hvs and "bac:" + bac in tg and (st is None or (e in mesq) == (st == "mesq")):
                s.add(aile(e, tg) if fam else e)
        return len(s)

    for r in esas:
        b, i = r["bac"], r["sira"]
        a_n = sum(1 for e, (hv, tg) in hq.items() if hv[0] == "A" and bac_of(tg) == b)
        a_a = len({aile(e, tg) for e, (hv, tg) in hq.items() if hv[0] == "A" and bac_of(tg) == b})
        bb, c, c2, cc = say(("B",), b), say(("C",), b), say(("C2",), b), say(("C", "C2"), b)
        yaz(f"S4.A{i}", a_n == 3 and a_a == 3, f"A {b}: 3 sual, 3 aile", f"{a_n} sual, {a_a} aile")
        yaz(f"S4.B{i}", bb >= 4, f"B {b}: >= 4 aile (muherrik)", f"{bb} aile")
        yaz(f"S4.Bs{i}", bb >= 7, f"B {b}: >= 7 aile (standart)", f"{bb} aile", True)
        yaz(f"S4.C{i}", cc >= 3, f"C+C2 {b}: >= 3 aile (muherrik)", f"{cc} aile")
        yaz(f"S4.Cs{i}", c >= 3 and c2 >= 5, f"C {b} >= 3, C2 >= 5 aile (standart)", f"C {c}, C2 {c2}", True)
    for r in sorted(ons, key=lambda r: (int(r.get("sira") or 0), r["bac"])):
        b = r["bac"]
        py, pm = say(("P1", "P2"), b, "published", fam=False), say(("P1", "P2"), b, "mesq")
        yaz(f"S4.P.{b}", py >= 1 and pm >= 4, f"on sert {b}: P yoxlama >= 1, P mesq >= 4 aile (texmini status)",
            f"yoxlama {py}, mesq {pm} aile")
        yaz(f"S4.Ps.{b}", py >= 3 and pm >= 7, f"on sert {b}: P yoxlama >= 3, P mesq >= 7 aile (standart)",
            f"yoxlama {py}, mesq {pm} aile", True)

    fam = defaultdict(set)
    for e, (hv, tg) in hq.items():
        fam[aile(e, tg)].add(hv[0])
    kes = sorted(f"{a}[{'+'.join(sorted(h))}]" for a, h in fam.items()
                 if len(h & {"B", "C", "C2"}) > 1 or ("A" in h and h & {"C", "C2"}))
    yaz("S5", not kes, "aile tecridi: B/C/C2-den birinde, A ile C/C2 kesismir", " ".join(kes) if kes else f"{len(fam)} aile")

    yox = sorted(e for e in hq if e not in defined)
    yaz("S6", not yox, "hovuz suali bankda yazilib (ext_key)", f"{len(yox)} tapilmadi" + (": " + " ".join(yox[:10]) if yox else ""))

    med = sorted({(e, m) for e in hq for m in media_of.get(e, ())})
    olmayan = [f"{e}:{os.path.basename(m)}" for e, m in med
               if not any(os.path.exists(os.path.join(testler, p, m.lstrip("/"))) for p in ("", "s", "assets", "sagird"))]
    yaz("S7", not olmayan, "media istinadi: fayl Testler-de var", f"{len(med)} istinad, {len(olmayan)} yox"
        + (": " + " ".join(olmayan[:10]) if olmayan else ""))
    return res


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    testler = os.path.dirname(here)
    ap = argparse.ArgumentParser()
    ap.add_argument("--bank", default=os.path.join(os.path.dirname(testler), "bil10-bank"))
    ap.add_argument("--ders", default="", help="vergulle; bos - hovuz nisani olan butun dersler")
    a = ap.parse_args()
    bank_db = os.path.join(a.bank, "db")
    if not os.path.isdir(bank_db):
        sys.exit(f"bank tapilmadi: {bank_db}")

    tags, tagfiles, files = emul(bank_db)
    skill, hint, mfiles = metn(bank_db, files)

    # sualin yazildigi fayl, status (mesq), media - nisan / metn fayllarindan basqa fayllarda «('ext',» kimi
    hov_ext = {e for e, tg in tags.items() if any(t.startswith("hovuz:") for t in tg)}
    defined, mesq, media_of = set(), set(), defaultdict(set)
    for f in files:
        if f in tagfiles or f in mfiles:
            continue
        txt = open(os.path.join(bank_db, f), encoding="utf-8", errors="replace").read()
        has_mesq = re.search(r"'mesq'", txt) is not None
        for m in re.finditer(r"\(\s*'([^']+#[^']+)'\s*,", txt):
            e = m.group(1)
            if e not in hov_ext:
                continue
            defined.add(e)
            if has_mesq:
                mesq.add(e)
            nxt = txt.find("\n  ('", m.end())
            seg = txt[m.end(): nxt if 0 < nxt - m.end() < 6000 else m.end() + 3000]
            for mm in MEDIA_RE.findall(seg):
                media_of[e].add(mm)
    mesq |= {e for e in hov_ext if "mesq-" in e}

    dersler = sorted({t.split(":")[1] for tg in tags.values() for t in tg if t.startswith("hovuz:")} | set(skill))
    if a.ders:
        dersler = [d.strip() for d in a.ders.split(",") if d.strip()]
    xeta = 0
    for d in dersler:
        res = yoxla(d, tags, skill, hint, mesq, defined, media_of, testler)
        print(f"\n== {d}")
        for n, hal, ad, info in res:
            print(f"  {hal:4}  {n:12} {ad}" + (f"  [{info}]" if info else ""))
        x = sum(1 for r in res if r[1] == "XETA")
        q = sum(1 for r in res if r[1] == "QEYD")
        print(f"  -> XETA {x}, QEYD {q}, OK {len(res) - x - q}")
        xeta += x
    print("\nHAMISI KECDI" if xeta == 0 else f"\n{xeta} XETA")
    sys.exit(1 if xeta else 0)


if __name__ == "__main__":
    main()
