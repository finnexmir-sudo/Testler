/* =====================================================================
   Sagird tetbiqi
   Axin: kod -> test siyahisi -> suallar -> netice -> muellime gonder

   Duzgun cavab bu kodda YOXDUR. Suallar rpc_start_attempt() ile
   cavabsiz gelir, bal rpc_submit_attempt() icinde SERVERDE hesablanir.
   Brauzerde saxtakarliq etmek mumkun deyil.
   ===================================================================== */
(function () {
  "use strict";

  var main = document.getElementById("main");
  var topBar = document.getElementById("topBar");
  var topTitle = document.getElementById("topTitle");
  var btnOut = document.getElementById("btnOut");
  var btnBack = document.getElementById("btnBack");   // ust zolaqda «Geri» - ev ekranindan basqa

  var TOKEN = null;     // sagird sessiya tokeni
  var ME = null;        // {id, display_name}
  var CLS = null;       // {id, name}
  var S = null;         // aktiv cehd
  var ON_HOME = true;   // brauzerin "geri" duymesi tetbiqden CIXMASIN
  var busy = false;
  /*  Numune sessiyasi (184: giris cavabinda demo=true).  Ziyaretci
      "Şagird kimi bax" ile gelir, baxir - sonra sayta qayitmaq ucun
      ACIQ bir duyme lazimdir.  Evvel «Çıxış» kod ekranini acirdi ve
      ziyaretci orada ilisib qalirdi.  */
  var DEMO = false;
  var FAM = null;       // 920: ailə yolu uşağı - {minutes, week, today_i, mastered, cur}; müəllim yolunda null

  var LS = "sagird_ses";

  /* ================================================================
     CAVAB QARALAMASI
     Internet kesilse, telefon sonse, brauzer sehifeni atsa - secilmis
     cavablar itmesin.  Her secimden sonra localStorage-e yazilir;
     eyni cehd yeniden acilanda geri qaytarilir.
     Server tərəfinde HEC NE deyismir - bu, yalniz brauzerdedir.
     Bal yene serverdə hesablanir, duzgun cavab burada yoxdur.
     ================================================================ */
  var LSD = "sagird_qaralama";
  var DGUN = 2;          // qaralama omru - gun
  var DMAX = 5;          // en cox saxlanilan cehd sayi

  function draftAll() {
    try {
      var o = JSON.parse(localStorage.getItem(LSD) || "{}");
      return (o && typeof o === "object" && !Array.isArray(o)) ? o : {};
    } catch (e) { return {}; }
  }

  //  Kohnelmis ve hedden artiq qaralamalar atilir - yer dolmasin
  function draftPrune(o) {
    var hedd = Date.now() - DGUN * 86400000;
    var k, list = [];
    for (k in o) {
      if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
      var d = o[k];
      if (!d || typeof d !== "object" || !(Number(d.at) > hedd)) { delete o[k]; continue; }
      list.push([k, Number(d.at)]);
    }
    if (list.length > DMAX) {
      list.sort(function (a, b) { return b[1] - a[1]; });
      list.slice(DMAX).forEach(function (x) { delete o[x[0]]; });
    }
    return o;
  }

  function draftSave() {
    if (!S || !S.attempt || S.done) return;
    try {
      var o = draftPrune(draftAll());
      o[S.attempt] = { i: S.i, ans: S.answers, sec: S.sec || {}, sure: S.sure || {}, at: Date.now() };
      localStorage.setItem(LSD, JSON.stringify(o));
    } catch (e) { /* yer yoxdursa sakit kec - test yene isleyir */ }
  }

  //  Qaralama YALNIZ eyni cehde aiddir (attempt id uuid-dir, qarismir)
  function draftLoad(attempt) {
    var d = draftAll()[attempt];
    if (!d || !d.ans || typeof d.ans !== "object") return null;
    return d;
  }

  function draftClear(attempt) {
    try {
      var o = draftAll();
      delete o[attempt];
      localStorage.setItem(LSD, JSON.stringify(o));
    } catch (e) {}
  }

  var ICON = {
    doc:   '<path d="M11 2.5H5.5A1.5 1.5 0 0 0 4 4v11a1.5 1.5 0 0 0 1.5 1.5h8A1.5 1.5 0 0 0 15 15V6.5L11 2.5z"/>' +
           '<path d="M11 2.5v4h4"/>',
    lock:  '<rect x="4.5" y="8.5" width="10" height="7" rx="1.6"/>' +
           '<path d="M7 8.5V6.4a2.5 2.5 0 0 1 5 0v2.1"/>',
    sound: '<path d="M4 7.5h2.5L10 4.5v10L6.5 11.5H4z"/><path d="M12.5 7a3.6 3.6 0 0 1 0 5"/>',
    check: '<path d="M4 10l3.6 3.6L15 5.8"/>',
    x:     '<path d="M5.5 5.5l8 8M13.5 5.5l-8 8"/>',
    info:  '<circle cx="9.5" cy="9.5" r="6.8"/><path d="M9.5 9v3.6"/><path d="M9.5 6.6h.01"/>',
    send:  '<path d="M16 3 8.5 10.5"/><path d="M16 3l-4.8 13-2.7-5.5L3 7.8 16 3z"/>',
    cup:   '<path d="M5.5 3.5h8v3a4 4 0 0 1-8 0v-3z"/><path d="M5.5 5H3.8v1.2A2.2 2.2 0 0 0 6 8.4"/>' +
           '<path d="M13.5 5h1.7v1.2A2.2 2.2 0 0 1 13 8.4"/><path d="M9.5 10.5v3"/><path d="M6.5 15.5h6"/>',
    back:  '<path d="M11.5 4.5 6 10l5.5 5.5"/>',
    right: '<path d="M7.5 4.5 13 10l-5.5 5.5"/>',
    //  936: ders mesqi - karandas (test kartinin «doc» ikonundan secilsin)
    pen:   '<path d="M12.5 3.5l3 3L7 15H4v-3l8.5-8.5z"/><path d="M10.8 5.2l3 3"/>'
  };
  function ic(n, cls) {
    return '<svg class="' + (cls || "") + '" viewBox="0 0 19 19" fill="none" ' +
      'stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + (ICON[n] || "") + "</svg>";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  //  KESR-BASLA
  /*  KESR: «3/4» ve «12 1/4» ekranda UST-ALT gosterilir (bazaya toxunmadan).
      Giris YALNIZ esc()-den kecmis metndir; cixisa yalniz reqemlerden
      qurulan <span> girir - suala yazilmis HEC BIR HTML kecmir.
      Cevrilir: iki tam eded arasindaki «/» (3/4, 17/12) ve tam + duzgun kesr
      (12 1/4).  Cevrilmir: zencir (2/3/4), onluq (0,5/2  3/4,5), hesli
      (x/6), vahid (km/saat, q/sm3).  Menfi isare ve sekilce kesrin xaricinde
      qalir (−3/7, 1/2-den).  Eyni funksiya sagird/app.js-de de var -
      test/kesr_vahid.js ikisinin EYNI oldugunu yoxlayir.  */
  function kesr(h) {
    function dig(c) { return c >= "0" && c <= "9"; }
    function fr(a, b, mix) {
      return '<span class="kesr" ' + (mix ? "" : 'role="math" aria-label="' + a + "/" + b + '"') + ">" +
        '<span class="kn" aria-hidden="true">' + a + "</span>" +
        '<span class="ks">/</span>' +
        '<span class="kd" aria-hidden="true">' + b + "</span></span>";
    }
    return String(h).replace(/(\d+) (\d+)\/(\d+)|(\d+)\/(\d+)/g, function (m) {
      var args = arguments, mix = args[1] !== undefined;
      var i = args[args.length - 2], s = args[args.length - 1];
      var a = mix ? args[2] : args[4], b = mix ? args[3] : args[5];
      var end = i + m.length;
      //  sag terefde: zencir (/) ve ya onluq hisse (,5 .5) olmamalidir
      var n1 = s.charAt(end), n2 = s.charAt(end + 1);
      var sagOk = n1 !== "/" && !((n1 === "," || n1 === ".") && dig(n2));
      if (mix) {
        var c1 = s.charAt(i - 1), c2 = s.charAt(i - 2);
        var solOk = c1 !== "/" && !((c1 === "," || c1 === ".") && dig(c2)) && c1 !== ",";
        var duz = Number(args[2]) < Number(args[3]);
        if (sagOk && solOk && duz) {
          return '<span class="kmix" role="math" aria-label="' + args[1] + " " + a + "/" + b + '">' +
            '<span class="kw" aria-hidden="true">' + args[1] + '</span><span class="ks"> </span>' + fr(a, b, true) + "</span>";
        }
        //  tam hisse kesre baglanmir - yalniz kesr ayrica yoxlanir
        return args[1] + " " + (sagOk ? fr(a, b) : a + "/" + b);
      }
      var d1 = s.charAt(i - 1), d2 = s.charAt(i - 2);
      var solOk2 = d1 !== "/" && !((d1 === "," || d1 === ".") && dig(d2));
      return sagOk && solOk2 ? fr(a, b) : m;
    });
  }
  function qt(s) { return kesr(esc(s)); }
  //  KESR-SON
  function $(id) { return document.getElementById(id); }

  /*  188: SUALIN SEKLI.  Bank sualina hendese cizgisi, elektrik
      dovresi, blok-sxem qosula bilir - o, 'media_url' sutununda SVG
      data-URI kimi gelir (baxin: db/188_sual_sekli.sql).

      NIYE <img>?  SVG-ni birbasa sehifeye yapisdirsaq (innerHTML),
      icindeki skript ISLEYERDI.  <img>-in icindeki SVG-de brauzer
      skript islETMIR - standart davranisdir.  Ona gore burada
      innerHTML yolu QESDLE secilmeyib.  Unvan suzgeci de var: yalniz
      data:image/svg+xml ve ya https - bazadaki CHECK-in eynisi
      (iki qat: server yazmaga qoymur, ekran cizmir).  */
  function fig(u) {
    if (!u) return "";
    //  939: muellimin oz sualinin sekli Storage-dedir, unvan NISBI saxlanir
    //  (/storage/v1/object/public/sual-sekil/<hesab>/<uuid>.webp) - host
    //  config-den qosulur.  Bazadaki CHECK-in eyni formasi.
    if (/^\/storage\/v1\/object\/public\/sual-sekil\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|jpg)$/.test(u)) {
      u = ((window.CFG && window.CFG.SUPABASE_URL) || "") + u;
    } else if (!/^data:image\/svg\+xml[,;]/.test(u) && !/^https:\/\//.test(u)) return "";
    return '<div class="qfig"><img src="' + esc(u) + '" alt="Sualın şəkli"></div>';
  }
  function show(html) {
    busy = false; stopSay(); main.innerHTML = html; window.scrollTo(0, 0);
    if (BAND_KEEP) BAND_KEEP = false; else setBand("");
  }
  /*  Marka zolagi (#band): ana ekranin salamlamasi.  show()-dan EVVEL
      cagirilir; bos verilende gizlenir, main adi yerine qayidir.  */
  var BAND_KEEP = false;
  function setBand(html) {
    var b = $("band");
    if (!b) return;
    b.innerHTML = html ? '<div class="bandin">' + html + "</div>" : "";
    b.classList.toggle("hide", !html);
    main.classList.toggle("over", !!html);
    BAND_KEEP = !!html;
  }
  function on(id, ev, fn) { var e = $(id); if (e) e.addEventListener(ev, fn); }
  function msg(kind, text) {
    var i = kind === "ok" ? "check" : "info";
    return '<div class="' + kind + '">' + ic(i) + "<span>" + esc(text) + "</span></div>";
  }
  function fail(e) {
    var t = (e && e.message) ? e.message : String(e);
    if (/failed to fetch|networkerror|load failed/i.test(t)) {
      return "İnternet bağlantısı yoxdur. Yenidən cəhd et.";
    }
    //  texniki baza mesaji usaga gosterilmir (canli: «canceling statement due to statement timeout», 04.12)
    var c = e && e.body && e.body.code ? String(e.body.code) : "";
    if (c === "57014" || /statement timeout|canceling statement/i.test(t)) return "Server gec cavab verdi. Yenidən cəhd et.";
    if (/^(PGRST|42|XX|53|58)/.test(c)) return "Texniki xəta baş verdi. Yenidən cəhd et.";
    return t.replace(/^.*?:\s*/, "");
  }

  /* Xeta ekrani: yeniden cehd + testlere qayit.
     Sebeke kesintisinde ekran dalana direnmemelidir. */
  function errScreen(e, retry) {
    show(msg("err", fail(e)) +
      '<button class="btn go wide" id="btnRetry">Yenidən cəhd et</button>' +
      '<div class="spacer"></div>' +
      '<button class="btn wide" id="btnHome2">Testlərə qayıt</button>');
    on("btnRetry", "click", function () { retry(); });
    on("btnHome2", "click", screenTests);
  }
  function setBusy(id, state, label) {
    var b = $(id);
    if (!b) return;
    busy = state;
    b.disabled = state;
    if (label) b.textContent = state ? "Gözləyin…" : label;
  }

  /* ------------------------------------------------------ seslendirme */
  /* Sual metni azerbaycancadir. Azerbaycan sesi nadir hallarda olur;
     turk sesi ingilis sesinden qat-qat anlasiqlidir - ona gore sira:
     az -> tr -> istenilen. */
  var VOICE = null;
  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    var v = [];
    try { v = speechSynthesis.getVoices() || []; } catch (e) { return; }
    var by = function (re) { return v.filter(function (x) { return re.test(x.lang || ""); })[0]; };
    /* YALNIZ az ve ya tr. Ingilis sesi azerbaycanca metni oxuyanda
       anlasilmaz cixir - o halda duyme umumiyyetle gosterilmir.
       Turk sesi az-a cox yaxindir, ona gore qebul edilir. */
    VOICE = by(/^az/i) || by(/^tr/i) || null;
    if (VOICE && document.getElementById("spk")) {
      document.getElementById("spk").classList.remove("hide");
    }
  }
  if ("speechSynthesis" in window) {
    pickVoice();
    /* Seslerin siyahisi gec yuklenir - hazir olanda duymeni acirig */
    speechSynthesis.onvoiceschanged = pickVoice;
  }
  function stopSay() { try { speechSynthesis.cancel(); } catch (e) {} }
  function say(text, btn) {
    if (!("speechSynthesis" in window) || !VOICE) return;
    stopSay();
    try {
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = VOICE ? VOICE.lang : "az-AZ";
      if (VOICE) u.voice = VOICE;
      u.rate = 0.92; u.volume = 1;
      if (btn) {
        btn.classList.add("on");
        u.onend = u.onerror = function () { btn.classList.remove("on"); };
      }
      setTimeout(function () { try { speechSynthesis.speak(u); } catch (e) {} }, 90);
    } catch (e) {}
  }

  /* ------------------------------------------------------ giris ekrani */
  function screenLogin(note) {
    markScreen(true);
    topBar.classList.add("hide");
    show(
      '<div class="hero"><div class="mark"><svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lgQ" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b4acb"/><stop offset="1" stop-color="#0e9384"/></linearGradient></defs><path d="M12.5 3.5 H18 A8.4 8.4 0 0 1 26.4 11.9 A8.4 8.4 0 0 1 18 20.3 H13.1 L8.3 24.6 Q7.1 25.6 7.1 24 V19.1 A8.4 8.4 0 0 1 4.1 11.9 A8.4 8.4 0 0 1 12.5 3.5 Z" fill="url(#lgQ)"/><g fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"><path d="M10.2 10.2 12.5 8.4 V16"/><ellipse cx="18.4" cy="12" rx="3.1" ry="4.1"/></g><path d="M22.5 19.5 h4.2 a3.6 3.6 0 0 1 3.6 3.6 a3.6 3.6 0 0 1-3.6 3.6 h-1 l2 3.4 -4.6-3.5 a3.6 3.6 0 0 1-4.2-3.5 a3.6 3.6 0 0 1 3.6-3.6 Z" fill="#ffc94d"/><path d="M23.4 23.2 l1.5 1.5 2.6-3" fill="none" stroke="#1a2233" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
        "<h1>Testə başla</h1>" +
        "<p>Müəllimin və ya valideynin verdiyi kodu yaz.</p></div>" +
      '<div class="card" style="margin-top:18px">' +
        (note || "") +
        '<div id="lErr"></div>' +
        '<label for="code">Giriş kodu</label>' +
        '<input id="code" maxlength="10" autocomplete="off" autocorrect="off" ' +
          'autocapitalize="characters" spellcheck="false" placeholder="ABCD1234" ' +
          'inputmode="text" enterkeyhint="go">' +
        '<button class="btn go wide" id="btnIn">Daxil ol</button>' +
      "</div>" +
      '<p class="note" style="text-align:center;margin-top:16px">' +
        "Kodu itirmisənsə müəllimindən yenisini istə.</p>" +
      //  Kod ekrani dalan olmasin: sayta qayidis KICIK KECID deyil,
      //  gorunen duymedir (numuneden cixan ziyaretci burada qalirdi).
      '<a class="btn wide ghost bak" href="../">← Bil10 ana səhifəsi</a>' +
      '<p class="note" style="text-align:center;margin-top:10px">' +
        '<a href="../komek/#sagird" class="helplink">Necə işləyir?</a></p>'
    );
    var inp = $("code");
    //  136: ana sehifedeki "Sagird/Valideyn kimi bax" - ?kod=DEMO0001
    var qk = (function () {
      try { return (new URLSearchParams(location.search).get("kod") || "").toUpperCase(); } catch (e) { return ""; }
    })();
    if (qk) {
      inp.value = qk.replace(/[^A-Z0-9]/g, "");
      try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
      setTimeout(go, 50);
    }
    inp.focus();
    inp.addEventListener("input", function () {
      inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    on("btnIn", "click", go);

    function go() {
      if (busy) return;
      var code = (inp.value || "").trim();
      if (code.length < 6) {
        $("lErr").innerHTML = msg("err", "Kod ən azı 6 simvoldur.");
        return;
      }
      $("lErr").innerHTML = "";
      setBusy("btnIn", true, "Daxil ol");
      sb.rpc("rpc_student_login", { p_code: code }).then(function (d) {
        if (!d || d.ok !== true) {
          setBusy("btnIn", false, "Daxil ol");
          $("lErr").innerHTML = msg("err", (d && d.error) || "Kod yanlışdır.");
          return;
        }
        TOKEN = d.token; ME = d.student; CLS = d.class; DEMO = d.demo === true;
        try { localStorage.setItem(LS, JSON.stringify({ t: TOKEN, m: ME, c: CLS, d: DEMO })); } catch (e) {}
        markDemo();
        screenTests();
      }).catch(function (e) {
        setBusy("btnIn", false, "Daxil ol");
        $("lErr").innerHTML = msg("err", fail(e));
      });
    }
  }

  /* --------------------------------------------------- test siyahisi */

  /* Bir test setri. isAsg = muellimin tapsirigidir (son tarix gorunur). */
  function testRow(t, isAsg) {
    var lock = !!t.locked;
    var done = Number(t.done) || 0;
    var lim  = Number(t.max_attempts) || 0;
    /* Cehd bitibse test acilmir - neticeye baxmaq olur.
       Serverde de eyni limit var; bura yalniz gorunusdur. */
    var over = !lock && done > 0 && lim > 0 && done >= lim;
    var left = !lock && !over && lim > 0 && done > 0 ? lim - done : 0;
    return '<button class="test' + (lock ? " lock" : "") + (over ? " done" : "") +
      (isAsg ? " asg" : "") +
      '" data-t="' + esc(t.id) + '" data-mode="' + (over ? "view" : "start") + '"' +
      (lock ? " disabled" : "") + ">" +
      '<div class="ic">' + ic(lock ? "lock" : (over ? "check" : "doc")) + "</div>" +
      '<div class="g"><b>' + esc(t.title) +
        //  Yalniz bu sagirde verilib - qrupun qalani gormur
        (t.personal ? '<span class="solo">sənə</span>' : "") +
        //  basliq onsuz da "Diaqnostika ·" ile baslayirsa cip tekrardir
        (t.diagnostic && String(t.title || "").indexOf("Diaqnostika") < 0
          ? '<span class="solo diag">diaqnostika</span>' : "") + "</b><i>" +
        "<span>" + esc(t.subject || "") + "</span><span>·</span>" +
        "<span>" + (t.questions || 0) + " sual</span>" +
        (t.time_limit_sec
          ? "<span>·</span><span>" + (t.diagnostic || String(t.title || "").indexOf("Diaqnostika") === 0
              ? "≈ " + Math.max(5, Math.round((t.questions || 0) * 0.8)) + " dəq"       // diaqnostikada 75 san/sual limiti yalniz yuxari hed - gozlenilen vaxt deyil
              : "⏱ " + Math.round(t.time_limit_sec / 60) + " dəq") + "</span>" : "") +
        //  cehdi bitmis testde "son tarix · N gun qaldi" menasizdir
        (isAsg && t.closes_at && !over ? dueSpan(t.closes_at) : "") +
        (left > 0 ? "<span>·</span><span>" + left + " cəhd qalıb</span>" : "") +
        (lock ? "<span>·</span><span>abunə lazımdır</span>" : "") +
        (over ? "<span>·</span><span>işlənib · nəticəyə bax</span>" : "") +
      "</i></div>" +
      (done ? '<span class="best ' + pctCls(t.best) + '">' +
        Math.round(t.best) + "%</span>" : "") +
      (lock ? "" : '<span class="arrow">' + ic("right") + "</span>") + "</button>";
  }

  /*  942 (B7 qayda 6): tapsiriq veziyyeti - muellim, sagird, valideyn EYNI sozler (server app.tapsiriq_hali) */
  var HAL = { planlasdirilib: "planlaşdırılıb", gozleyir: "gözləyir", gecikib: "gecikib", edilib: "edilib" };
  function halSoz(h, html) {
    if (!HAL[h]) return "";
    return html ? '<span class="hal ' + esc(h) + '">' + HAL[h] + "</span>" : HAL[h];
  }

  /* Diaqnostik testin MOVZU XERITESI - sagirdin ozune (pulsuz, 114-deki
     "oz zeif movzulari" qerari ile eyni).  Duz cavab yoxdur, yalniz say. */
  function diagMap(r) {
    if (!r || !r.diagnostic || !r.topics || !r.topics.topics) return "";
    var tp = r.topics.topics, st = r.topics.start || [];
    if (!tp.length) return "";
    var lbl = { ok: ["bh", "yaxşı"], mid: ["bm", "orta"], weak: ["bl", "zəif"] };
    return "<h2>Mövzu xəritən</h2>" +
      '<p class="muted" style="margin:-4px 0 10px">İlkin yoxlama: hər mövzuya 3 sual. ' +
        "«Zəif» o deməkdir ki, bu mövzu sənə hələ çətin gəlir — məşq etdikcə dəyişəcək.</p>" +
      (st.length
        ? '<div class="warn" style="margin-bottom:12px">' + ic("info") +
          "<span>Bundan başla: <b>" + st.map(esc).join(", ") + "</b></span></div>"
        : '<div class="ok" style="margin-bottom:12px">' + ic("check") +
          "<span>Bütün mövzular yaxşıdır — afərin!</span></div>") +
      (function () {
        function row(t) {
          var l = lbl[t.status] || lbl.weak;
          return '<div class="myr"><div class="g"><b>' + esc(t.name) + "</b>" +
            "<i>" + t.correct + " / " + t.total + " düzgün</i></div>" +
            '<span class="best ' + l[0] + '">' + l[1] + "</span></div>";
        }
        //  yaxsi movzular yigilmis - 12 setir sualların ustunde ekrani udurdu
        var need = tp.filter(function (t) { return t.status !== "ok"; });
        var good = tp.filter(function (t) { return t.status === "ok"; });
        return (need.length ? '<div class="card pad0">' + need.map(row).join("") + "</div>" : "") +
          (good.length
            ? '<details class="more"' + (need.length ? ' style="margin-top:10px"' : " open") + ">" +
              "<summary>Yaxşı mövzular <span class=\"fn\">" + good.length + "</span></summary>" +
              '<div class="card pad0" style="margin-top:10px">' + good.map(row).join("") + "</div></details>"
            : "");
      })();
  }

  /* Faiz uzre reng sinfi: >=80 yasil, >=60 narinci, alti qirmizi */
  function pctCls(p) {
    var n = Number(p) || 0;
    return n >= 80 ? "bh" : (n >= 60 ? "bm" : "bl");
  }

  /* Son tarix + qalan gun: yaxinlasanda qirmizi xeberdarliq */
  function dueSpan(iso) {
    var gun = Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5);
    var t = "son tarix " + esc(dateAz(iso));
    if (gun > 0 && gun <= 7) t += " · " + gun + " gün qaldı";
    return "<span>·</span><span" + (gun <= 2 ? ' class="due"' : "") + ">" +
      t + "</span>";
  }

  /* Son tarix: "4 okt" */
  function dateAz(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var ay = ["yan","fev","mar","apr","may","iyn","iyl","avq","sen","okt","noy","dek"];
    return d.getDate() + " " + ay[d.getMonth()];
  }

  //  «Yeni test» bildirisi: gorulen tapsiriq id-leri bu cihazda.  localStorage ola da bilmeyebilir
  //  (gizli pencere / bloklanib) - onda bildiris sadece cixmir, tetbiq isleyir.
  function seenKey() { return "b10_seen_asg_" + (ME ? ME.id : ""); }
  function seenGet() {
    try {
      var v = localStorage.getItem(seenKey());
      var a = v == null ? null : JSON.parse(v);
      return Array.isArray(a) ? a : null;
    } catch (e) { return null; }
  }
  function seenSet(ids) {
    try { localStorage.setItem(seenKey(), JSON.stringify(ids.slice(-200))); } catch (e) {}
  }
  function markSeen(list) {
    var seen = seenGet() || [];
    list.forEach(function (t) { if (seen.indexOf(t.id) < 0) seen.push(t.id); });
    seenSet(seen);
  }
  //  Yeni = muellimin verdiyi, acilmis (kilidsiz), hele islenmeyen ve bu cihazda gorulmeyen tapsiriq.
  function newAssignments(asg) {
    var seen = seenGet();
    if (seen === null) {                       // ilk acilis: movcudlari «gorulmus» say, bildiris yoxdur
      seenSet(asg.map(function (t) { return t.id; }));
      return [];
    }
    return asg.filter(function (t) {
      return !t.locked && !(Number(t.done) > 0) && seen.indexOf(t.id) < 0;
    });
  }

  /*  910: telefona bildiris.  Ortaq klient assets/push.js-dir; burada yalniz kart ve servere yazma.
      Abunelik sagirdin ozune baglidir (sessiya 12 saatdir, bildiris ise sessiyadan sonra da gelmelidir). */
  var autoChk = false;
  function pushCheck() {
    var m = document.getElementById("pushTest");
    if (!m || !window.B10Push) return;
    window.B10Push.test().then(function () {
      var m2 = document.getElementById("pushTest"); if (!m2) return;
      m2.innerHTML = '<div class="card pushcard"><div class="pc-t"><b>Sınaq bildirişi göndərildi</b>' +
        "<i>Telefonda «Bil10 · Sınaq» bildirişini gördün?</i></div>" +
        '<div class="pc-a"><button type="button" class="btn sm go" id="pushYes">Gördüm</button>' +
        '<button type="button" class="btn sm ghost" id="pushNo">Görmədim</button></div></div>';
      on("pushYes", "click", function () { var x = document.getElementById("pushTest"); if (x) x.innerHTML = '<p class="note pushon">Əla, bildirişlər işləyir ✓</p>'; });
      on("pushNo", "click", function () {
        var x = document.getElementById("pushTest");
        if (x) x.innerHTML = '<div class="card pushcard pushblk"><div class="pc-t"><b>Bildiriş görünmür</b>' +
          "<i>Brauzer icazə verib, amma telefonun özündə bildirişlər bağlı ola bilər. Yoxla:</i>" + window.B10Push.fixHelp(false) + "</div></div>";
      });
    }, function () {
      var x = document.getElementById("pushTest");
      if (x) x.innerHTML = '<div class="card pushcard pushblk"><div class="pc-t"><b>Sınaq göstərilə bilmədi</b>' +
        "<i>Səhifəni yeniləyib yenidən cəhd et.</i>" + window.B10Push.fixHelp(false) + "</div></div>";
    });
  }

  function drawPush() {
    var box = document.getElementById("pushBox");
    if (!box || !window.B10Push || DEMO || !ME) return;
    var scope = ME.id, tok = TOKEN;
    function reg(s) {
      return sb.rpc("rpc_push_subscribe", { p_token: tok, p_role: "student", p_endpoint: s.endpoint,
        p_p256dh: s.p256dh, p_auth: s.auth, p_ua: (navigator.userAgent || "").slice(0, 200) });
    }
    function unreg(ep) { return sb.rpc("rpc_push_unsubscribe", { p_token: tok, p_role: "student", p_endpoint: ep }); }
    window.B10Push.state("student", scope).then(function (st) {
      if (!document.getElementById("pushBox")) return;
      if (st === "off") { box.innerHTML = ""; return; }
      if (st === "on") {
        window.B10Push.sync("student", scope, reg);          // sessiya yenilenib - abuneni tazele
        box.innerHTML = '<p class="note pushon">🔔 Bildirişlər açıqdır · <button type="button" class="linkbtn" id="pushOff">Söndür</button> · ' +
          '<button type="button" class="linkbtn" id="pushChk">Gəlmir? Yoxla</button>' +
          '<small class="pc-n">«Çıxış» etsən, bu telefona bildiriş gəlməyəcək.</small></p><div id="pushTest"></div>';
        on("pushChk", "click", pushCheck);
        if (autoChk) { autoChk = false; pushCheck(); }
        on("pushOff", "click", function () {
          window.B10Push.disable("student", scope, unreg).then(drawPush, drawPush);
        });
        return;
      }
      if (st === "denied") {
        box.innerHTML = '<div class="card pushcard pushblk"><div class="pc-t"><b>Bildirişlər bloklanıb</b>' +
          "<i>Brauzer bu saytın bildirişini bağlayıb. Açmaq üçün:</i>" + window.B10Push.help(false) + "</div></div>";
        return;
      }
      if (st === "ios") {
        box.innerHTML = '<div class="card pushcard"><div class="pc-t"><b>Bildiriş almaq istəyirsən?</b>' +
          "<i>iPhone-da əvvəl tətbiqi ana ekrana əlavə et: «Paylaş» → «Ana ekrana əlavə et». Sonra buradan aça bilərsən.</i></div></div>";
        return;
      }
      box.innerHTML = '<div class="card pushcard"><div class="pc-t"><b>Yeni test gələndə xəbər tut</b>' +
        "<i>Telefonuna qısa bildiriş gələcək. İstəyəndə söndürə bilərsən.</i>" +
        '<i class="pc-h">Brauzer soruşanda «İcazə ver» seç.</i></div>' +
        '<div class="pc-a"><button type="button" class="btn sm go" id="pushOn">Bildirişləri aç</button></div></div>' +
        '<div id="pushMsg"></div>';
      on("pushOn", "click", function () {
        var b = document.getElementById("pushOn");
        if (b) { b.disabled = true; b.textContent = "Açılır…"; }
        window.B10Push.enable("student", scope, reg, function () {
          //  4 saniyedir cavab yoxdur: brauzer icaze penceresini gostermeyib ola biler
          var m0 = document.getElementById("pushMsg");
          if (m0 && !m0.innerHTML) m0.innerHTML = '<p class="note pushon">İcazə pəncərəsi görünmürsə:</p>' + window.B10Push.help(false);
        }).then(function () { autoChk = true; drawPush(); }, function (e) {
          if (e && e.message === "denied") { drawPush(); return; }     // artıq bloklanıb: addımlarla kart
          var m = document.getElementById("pushMsg");
          var t = e && e.message === "dismissed" ? "İcazə verilmədi. Yenidən basıb «İcazə ver» seç."
                : "Bildiriş açıla bilmədi (" + window.B10Push.why(e) + "). Bir az sonra yenidən yoxla.";
          if (m) m.innerHTML = msg("warn", t);
          if (b) { b.disabled = false; b.textContent = "Bildirişləri aç"; }
        });
      });
    });
  }

  var PSUB = "", PEXP = false;   // serbest mesq: fenn suzgeci, "daha" acildi
  var SERBEST_TEST = false;      // 04.10: serbest mesq (test siyahisi) gizli - gelecekde odenisli mehsul
  //  04.10 (sahibin qerari): «Movzu mesqi» (adaptiv, gunluk limitli) de sagirde GOSTERILMIR - sonra ozumuz
  //  «jest» (hediyye) kimi verecayik.  Kod ve server RPC-leri yerindedir; MOVZU_MESQ = true etmek kifayetdir.
  //  924: personaj «Tumurcuq» - cəmi çalışdığı günlərdən böyüyür, HEÇ VAXT geri getmir (cəza yoxdur)
  var PL_STAGES = [[0, "Toxum"], [3, "Cücərti"], [7, "Bitki"], [14, "Ağac"], [30, "Çiçəkli ağac"]];
  function plStage(days) {
    var i = 0;
    for (var k = 0; k < PL_STAGES.length; k++) if (days >= PL_STAGES[k][0]) i = k;
    return i;
  }
  function plantSvg(st) {
    var pot = '<path class="pl-pot" d="M26 60h28l-3 16H29z"/><rect class="pl-rim" x="23" y="56" width="34" height="6" rx="3"/>';
    var body = "";
    if (st === 0) body = '<ellipse class="pl-soil" cx="40" cy="55" rx="12" ry="3"/><ellipse class="pl-seed" cx="40" cy="51" rx="4" ry="5"/>';
    else if (st === 1) body = '<path class="pl-stem" d="M40 56V44"/><ellipse class="pl-leaf" cx="34" cy="44" rx="6" ry="3.4" transform="rotate(-25 34 44)"/><ellipse class="pl-leaf2" cx="46" cy="43" rx="6" ry="3.4" transform="rotate(25 46 43)"/>';
    else if (st === 2) body = '<path class="pl-stem" d="M40 56V30"/><ellipse class="pl-leaf" cx="32" cy="44" rx="8" ry="4" transform="rotate(-25 32 44)"/><ellipse class="pl-leaf2" cx="48" cy="40" rx="8" ry="4" transform="rotate(25 48 40)"/><ellipse class="pl-leaf" cx="33" cy="33" rx="7" ry="3.6" transform="rotate(-30 33 33)"/><ellipse class="pl-leaf2" cx="47" cy="29" rx="7" ry="3.6" transform="rotate(30 47 29)"/>';
    else body = '<rect class="pl-trunk" x="37" y="34" width="6" height="24" rx="2"/><circle class="pl-leaf" cx="40" cy="26" r="15"/><circle class="pl-leaf2" cx="29" cy="33" r="9"/><circle class="pl-leaf2" cx="51" cy="33" r="9"/>' +
      (st >= 4 ? '<circle class="pl-fl" cx="34" cy="22" r="2.6"/><circle class="pl-fl" cx="46" cy="20" r="2.6"/><circle class="pl-fl" cx="40" cy="30" r="2.6"/><circle class="pl-fl" cx="28" cy="34" r="2.4"/><circle class="pl-fl" cx="52" cy="33" r="2.4"/>' : "");
    return '<svg class="plant" viewBox="0 0 80 80" aria-hidden="true">' + pot + body + "</svg>";
  }
  var MOVZU_MESQ = false;
  function screenTests() {
    markScreen(true);
    stopTimer();
    topBar.classList.remove("hide");
    topTitle.textContent = ME ? ME.display_name : "Testlər";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');

    Promise.all([
      sb.rpc("rpc_student_tests", { p_token: TOKEN }),
      sb.rpc("rpc_student_family", { p_token: TOKEN }).catch(function () { return null; })   // 920 qurulmayıbsa adi ekran
    ]).then(function (r) {
      var d = r[0] || {};
      FAM = r[1] && r[1].family ? r[1] : null;
      var asg  = d.assigned || [];
      /*  04.10 (sahibin qerari): «Serbest mesq» - butun fennlerin test siyahisi - sagirde GOSTERILMIR.
          Gelecekde bizim oz mehsulumuz (odenisli) olacaq: SERBEST_TEST = true etmek kifayetdir, kod yerindedir.
          Gizli olsa da kecmis neticeler «ishlenmis test / ortalama» saylarina DAXILDIR (pracAll). */
      var pracAll = d.practice || [];
      var prac = SERBEST_TEST ? pracAll : [];

      /* Salamlama + kicik gostericiler - "ireliledigimi gorurem" hissi */
      var worked = asg.concat(pracAll).filter(function (t) {
        return Number(t.done) > 0;
      });
      var avg = 0;
      worked.forEach(function (t) { avg += Number(t.best) || 0; });
      avg = worked.length ? Math.round(avg / worked.length) : 0;
      /*  941: sayi ve ortani server verir - BUTUN tehvil verilmis cehdler (muellimin «Bütün dövr»u
          ile eyni).  Evvel cari tapsiriq siyahisindan sayilirdi: «1 test · 70%», tarixcede 14 netice.  */
      var nDone = worked.length, nRep = 0;
      /*  942 (B7): server qaydasi - FERQLI testler, her testin ILK cehdi, diaqnostika yox; tekrar cehd ayrica.
          Muellim kartı ve valideyn paneli EYNI funksiyadan (app.m_test_xulase) oxuyur.  */
      if (d.stats) { nDone = Number(d.stats.n) || 0; nRep = Number(d.stats.repeats) || 0; avg = Math.round(Number(d.stats.avg) || 0); }

      /* Dovamlilik: bugun/dunen bir sey yazilmayibsa server 0 qaytarir -
         "3 gundur ardıcılsan" kimi yalan motivasiya olmasin. 2-den az
         gostermirik, 1 gunluk "ardıcıllıq" hec neyi bildirmir. */
      var streakTxt = Number(d.streak) >= 2
        ? " · 🔥 " + Number(d.streak) + " gün ardıcıl" : "";

      //  salamlama marka zolagindadir; gostericiler zolagin altindan cixir
      setBand('<div class="shero">' + av(ME ? ME.display_name : "?") +
        "<div><b>Salam, " + esc(ME ? ME.display_name : "") + "! 👋</b>" +
        (CLS && !FAM ? "<i>" + esc(CLS.name) + streakTxt + "</i>" : (FAM && streakTxt ? "<i>" + streakTxt.replace(/^ · /, "") + "</i>" : "")) + "</div></div>");
      var h = "";
      /*  04.10: «Yeni test» bildirisi.  Muellim yeni tapsiriq verende sagird tetbiqi acanda yuxarida kart
          cixir.  Bu TELEFONA PUSH DEYIL - yalniz tetbiqin icinde, hec bir icaze/xarici sorgu yoxdur.
          Gorulen tapsiriq id-leri bu cihazda (localStorage, sagirdin id-si ile; token saxlanmir) durur.
          Ilk acilis: movcud tapsiriqlar «gorulmus» sayilir - kohne tapsiriqlar «yeni» kimi gelmesin. */
      var fresh = DEMO ? [] : newAssignments(asg);
      if (fresh.length) {
        var one = fresh.length === 1 ? fresh[0] : null;
        h += '<div class="card newtest" id="newBox"><div class="nt-t"><span class="nt-tag">Yeni test</span>' +
          "<b>" + (one ? esc(one.title) : fresh.length + " yeni test") + "</b>" +
          "<i>" + (one
            ? esc(one.subject || "") + (one.subject ? " · " : "") + (one.questions || 0) + " sual" +
              (one.closes_at ? " · son tarix " + esc(dateAz(one.closes_at)) : "")
            : "Müəllimin yeni tapşırıqları var") + "</i></div>" +
          '<div class="nt-a"><button class="btn sm go" id="ntGo">' + (one ? "Başla" : "Bax") + "</button>" +
          '<button class="btn sm ghost" id="ntX">Sonra</button></div></div>';
      }
      if (nDone && !FAM) {
        h += '<div class="stiles">' +
          '<div class="st a"><b>' + nDone +
            "</b><span>test" + (nRep ? " · " + nRep + " təkrar cəhd" : "") + "</span></div>" +
          '<div class="st b"><b>' + avg + "%</b><span>ortalama</span></div>" +
          '<button class="st c" id="btnMyRes"><b>' + ic("cup") + "</b>" +
            "<span>nəticələrim</span></button>" +
        "</div>";
        if (d.best != null) {
          h += '<p class="beststat">🏆 Ən yüksək nəticən: <b>' +
            Math.round(d.best) + "%</b></p>";
        }
      }

      /* Novbeti ders: muellim ekranindaki "NOVBETI DERS" kartinin eynisi -
         yalniz baxmaq ucundur, klik olunmur. */
      if (FAM) {
        var WDN = ["B", "Ç", "Ç", "C", "C", "Ş", "B"];
        var wk = FAM.week || [0, 0, 0, 0, 0, 0, 0];
        var dt = Number(FAM.days_total) || 0, ps = plStage(dt);
        var nxt = PL_STAGES[ps + 1];
        var studiedToday = !!wk[FAM.today_i];
        var wd = wk.reduce(function (a2, b2) { return a2 + b2; }, 0), gl = Number(FAM.goal) || 4;
        var reached = wd >= gl, rw = FAM.reward ? esc(FAM.reward) : "";
        var bd = FAM.badges || [], bdOn = bd.filter(function (x) { return x.on; }).length;
        h += '<div class="card famprog"><div class="fp-hero">' + plantSvg(ps) +
          '<div class="fp-ht"><b>Tumurcuq · ' + PL_STAGES[ps][1] + "</b>" +
            "<span>" + (studiedToday ? "Bu gün məni suladın 💧" : "Səni gözləyirəm 🌱") + "</span>" +
            "<i>" + (nxt ? "Növbəti mərhələyə " + Math.max(1, nxt[0] - dt) + " gün qalıb" : "Ən böyük mərhələdəsən 🌸") + "</i></div></div>" +
          '<div class="fp-t">Mənim həftəm' + (Number(FAM.streak) >= 2 ? ' <em>🔥 ' + Number(FAM.streak) + " gün ardıcıl</em>" : "") + '</div><div class="fp-dots">' +
          wk.map(function (v, i) {
            return '<span class="fp-d' + (v ? " on" : "") + (i === FAM.today_i ? " t" : "") + '">' + WDN[i] + "</span>";
          }).join("") + "</div>" +
          (reached
            ? '<div class="fp-goal done">🎉 Bu həftənin hədəfi tamamlandı! (' + wd + " / " + gl + " gün)</div>" + (rw ? '<div class="fp-rw done">🎁 Mükafatın: <b>' + rw + "</b></div>" : "")
            : '<div class="fp-goal">Bu həftə: <b>' + wd + " / " + gl + "</b> gün</div>" + (rw ? '<div class="fp-rw">🎁 Hədəfə çatsan: <b>' + rw + "</b></div>" : "")) +
          '<div class="fp-r"><b>' + (Number(FAM.mastered) || 0) + "</b> mövzu mənimsədin</div>" +
          ((FAM.cur || []).length
            ? '<div class="fp-c">Hazırda: <b>' + esc(FAM.cur[0].subject) + " — " + esc(FAM.cur[0].chapter) + "</b>" +
              (FAM.cur.length > 1 ? " və daha " + (FAM.cur.length - 1) : "") + "</div>"
            : "") +
          (bd.length
            ? '<details class="fp-bd"><summary>Nişanlarım (' + bdOn + " / " + bd.length + ")</summary><div class=\"fp-bl\">" +
              bd.map(function (x) {
                return '<span class="fp-b' + (x.on ? " on" : "") + '" title="' + esc(x.d) + '">' + (x.on ? "🏅 " : "🔒 ") + esc(x.t) + "</span>";
              }).join("") + "</div></details>"
            : "") +
          "</div>";
      } else if (d.next_lesson) {
        h += '<div class="card tight nlesson"><span class="nl-tag">Növbəti dərs</span>' +
          "<b>" + esc(d.next_lesson.topic) + "</b>" +
          (d.next_lesson.subject ? "<i>" + esc(d.next_lesson.subject) + "</i>" : "") +
          "</div>";
      }

      /* 1. Muellimin verdiyi tapsiriqlar - hemise yuxarida.
         Islenmis (cehdi bitmis) tapsiriqlar ayrica: son tarixi olmayan
         tapsiriq il boyu siyahida qalirdi, 40-60 "islenib" karti
         yigilirdi.  3-den coxdursa yigilmis gelir. */
      /* 212: «Bu günün 5 sualı» - tapsiriqlarin USTUNDE.  Sebeb: bu,
         usagin tetbiqi HER GUN acmasinin yegane sexsi sebebidir;
         muellimin tapsirigi son tarixle onsuz da asagida durur.
         Sayğac serverden ayrica gelir - rpc_student_daily doldurur. */
      h += '<div id="dayBox"></div>';
      //  944: ferdi oyrenme sinagi (yalniz pilot sagird) - «Bu günün 5 sualı»nın altında
      h += '<div id="ferBox"></div>';
      //  936: muellimin verdiyi ders mesqi - tapsiriqlarin ustunde (bos olanda hec ne)
      h += '<div id="msqBox"></div>';

      if (!(FAM && !(d.assigned || []).length && !(d.homework || []).length)) {
        h += '<h2 id="asgH">' + (FAM ? "Başlanğıc yoxlama" : "Tapşırıqlar") + "</h2>";
      }
      /* 191: muellimin METNLE yazdigi ev tapsirigi - testlerin ustunde.
         «Etdim» serverde yazilir, valideyn de gorur.  Edilenler yigilir. */
      var hw = d.homework || [];
      function hwDate(x) { var p = String(x || "").split("-"); return p.length === 3 ? p[2] + "." + p[1] : ""; }
      function hwRow(x) {
        return '<div class="hwr' + (x.done ? " done" : "") + '"><div><b>' + esc(x.body) + "</b><i>" +
          //  942 (B7 qayda 6): veziyyet serverden - muellim ve valideyn ile eyni soz
          [halSoz(x.hal, true), x.personal ? "yalnız sənə" : "", x.due ? "son tarix " + hwDate(x.due) : ""]
            .filter(Boolean).join(" · ") + "</i></div>" +
          '<button class="btn sm' + (x.done ? " ghost" : "") + '" data-hw="' + esc(x.id) +
            '" data-done="' + (x.done ? "1" : "0") + '">' + (x.done ? "Geri al" : "Etdim ✓") + "</button></div>";
      }
      if (hw.length) {
        var hwOpen = hw.filter(function (x) { return !x.done; });
        var hwDone = hw.filter(function (x) { return x.done; });
        h += '<div class="card pad0 hwbox">' + hwOpen.map(hwRow).join("") +
          (hwDone.length
            ? '<details class="more hwdone"' + (hwOpen.length ? "" : " open") + '><summary>Edilib <span class="fn">' +
              hwDone.length + "</span></summary>" + hwDone.map(hwRow).join("") + "</details>"
            : "") + "</div>";
      }
      function isOver(t) {
        var done = Number(t.done) || 0, lim = Number(t.max_attempts) || 0;
        return !t.locked && done > 0 && lim > 0 && done >= lim;
      }
      var asgOpen = asg.filter(function (t) { return !isOver(t); });
      var asgDone = asg.filter(isOver);
      if (!asg.length && FAM) {
        //  ailə uşağında başlanğıc yoxlama yoxdursa bölmə göstərilmir
      } else if (!asg.length) {
        //  191: ev tapsirigi varsa «tapsiriq yoxdur» yalan olardi - «test» deyirik
        //  UX-10 (GPT 08.12): bolme MUELLIM tapsirigidir - ferdi yoxlama (Özünü yoxla) ayrica kartdir.
        //  «Müəllimin tapşırıq verməsini gözlə» vəd kimi oxunurdu (ferdi dovre bitende de) - indi fakt deyilir.
        h += '<div class="card pad0" id="asgEmpty"><div class="empty"><div class="ic">' + ic("check") +
             "</div><b>" + (hw.length ? "Müəllimin test tapşırığı yoxdur" : "Müəllim tapşırığı yoxdur") + "</b>" +
             (prac.length ? "Aşağıdakı testlərlə məşq edə bilərsən."
                          : "Müəllim test verəndə burada görünəcək.") + "</div></div>";
      } else {
        h += (asgOpen.length
          ? '<div class="card pad0">' + asgOpen.map(function (t) {
              return testRow(t, true);
            }).join("") + "</div>"
          //  941: yazili tapsiriq aciqdirsa «Hamısı işlənib» yalan olardi - testler ucun deyirik
          : '<div class="card pad0"><div class="empty"><div class="ic">' + ic("check") +
            "</div><b>" + (hwOpen && hwOpen.length ? "Testlərin hamısı işlənib" : "Hamısı işlənib") + "</b>" +
            (hwOpen && hwOpen.length ? "Yuxarıdakı yazılı tapşırığı da unutma."
                                     : "Yeni tapşırıq gələndə burada görünəcək.") + "</div></div>") +
          (asgDone.length
            ? '<details class="more" id="doneBox"' + (asgDone.length <= 3 ? " open" : "") +
              ' style="margin-top:10px"><summary>İşlənmiş <span class="fn">' + asgDone.length +
              "</span></summary>" +
              '<div class="card pad0" style="margin-top:8px">' + asgDone.map(function (t) {
                return testRow(t, true);
              }).join("") + "</div></details>"
            : "");
      }

      /* 2. Serbest mesq - muellim baglaya biler.  Sinfin butun platforma
         testleri bir sutunda tokulurdu: fenn cipleri + ilk 12 + "Daha N". */
      if (prac.length) {
        var psubs = [];
        prac.forEach(function (t) {
          if (t.subject && psubs.indexOf(t.subject) < 0) psubs.push(t.subject);
        });
        if (psubs.indexOf(PSUB) < 0) PSUB = "";
        h += '<div class="spacer"></div><h2>Sərbəst məşq</h2>' +
          (psubs.length > 1
            ? '<div class="chips" id="pSub">' +
              '<button class="chip' + (PSUB ? "" : " on") + '" data-ps="">Hamısı</button>' +
              psubs.map(function (x) {
                return '<button class="chip' + (PSUB === x ? " on" : "") + '" data-ps="' +
                  esc(x) + '">' + esc(x) + "</button>";
              }).join("") + "</div>"
            : "") +
          '<div id="pracBox"></div>';
      }

      /* 2b. Sehv defteri (db/129): sayğac serverden ayrica gelir - yer
         tutucu; rpc_student_mistakes yuklenende dolur.  */
      //  910: «Bildirisleri ac» karti (CFG.VAPID_PUBLIC bos olanda hec ne cixmir)
      h += '<div id="pushBox"></div>';
      h += '<div id="adBox"></div>';
      h += '<div id="mistBox"></div>';

      /* 3. Zeif movzular - haradan basla, konkret cavab.  .myr/.best
         siniflerini "netcelerim" siyahisindan goturur, yeni CSS lazim
         deyil.  Faiz hemise <60 oldugu ucun rengi hemise qirmizidir. */
      if (d.weak && d.weak.length) {
        /*  942 (B8): «zəif» yalniz >= 6 cavabda (server firm).  Az cavabli movzu faizsiz ve qirmizisiz -
            «Əlavə yoxlayın · N cavab əsasında».  Valideyn paneli eyni siyahini eyni sozle gosterir.  */
        var wRow = function (w) {
          var firm = w.firm !== false && w.percent != null;
          return '<div class="myr"><div class="g"><b>' + esc(w.topic) + "</b>" +
            "<i>" + esc(w.subject) + (firm || FAM ? "" : " · " + Number(w.answers) + " cavab əsasında") + "</i></div>" +
            (FAM ? "" : firm ? '<span class="best bl">' + Math.round(w.percent) + "%</span>"
                             : '<span class="best bm wchk">Əlavə yoxlayın</span>') + "</div>";
        };
        //  ailə yolu: faiz və «zəif» sözü uşağa göstərilmir - yumşaq «Təkrar edək»
        if (FAM) {
          h += '<div class="spacer"></div><h2>Təkrar edək</h2><div class="card pad0">' + d.weak.slice(0, 3).map(wRow).join("") + "</div>";
        } else {
          var wF = d.weak.filter(function (w) { return w.firm !== false && w.percent != null; });
          var wL = d.weak.filter(function (w) { return !(w.firm !== false && w.percent != null); });
          if (wF.length) h += '<div class="spacer"></div><h2>Zəif mövzular</h2><div class="card pad0">' + wF.map(wRow).join("") + "</div>";
          if (wL.length) h += '<div class="spacer"></div><h2 id="wChkH">Əlavə yoxlayın</h2><div class="card pad0" id="wChk">' + wL.map(wRow).join("") + "</div>";
        }
      }

      /* 4. Kecdiyi dersler - "novbeti ders" hara gedirik deyir, bu
         hardan geldik.  Ən çoxu 5, ən yenisi əvvəl. */
      if (d.lessons && d.lessons.length && !FAM) {
        h += '<div class="spacer"></div><h2>Keçdiyi dərslər</h2>' +
          '<div class="card pad0">' + d.lessons.map(function (l) {
            return '<div class="myr"><div class="g"><b>' + esc(l.topic) + "</b>" +
              "<i>" + esc(l.subject) + "</i></div>" +
              '<span class="at">' + dateAz(l.at) + "</span></div>";
          }).join("") + "</div>";
      }

      /* 5. Bize yaz - yigilmis; sagird teklif/problem yazir, admin oxuyur */
      h += '<div class="spacer"></div>' +
        '<details class="more fbd" id="fbBox">' +
          '<summary>Bizə yaz<span class="fbdot hide" id="fbDot">Bil10 cavab yazdı</span></summary>' +
        /*  208: yazdiqlarin + Bil10-un cavabi.  Evvel sagird yalniz
            YAZA bilirdi - cavab ona hec vaxt catmirdi.  */
        '<div id="fbMine"></div>' +
        '<div class="card fbcard">' +
          '<p class="note" style="margin:0 0 10px">Təklifin var, nəsə işləmir, ' +
            "sualın var? Yaz — oxuyub nəzərə alacağıq.</p>" +
          '<div class="chips" id="fbK">' +
            [["teklif", "Təklif"], ["problem", "Problem"], ["sual", "Sual"],
             ["tesekkur", "Təşəkkür"]].map(function (k, i) {
              return '<button type="button" class="chip' + (i === 0 ? " on" : "") +
                '" data-k="' + k[0] + '">' + k[1] + "</button>";
            }).join("") + "</div>" +
          '<textarea id="fbT" rows="4" maxlength="2000" aria-label="Mesajınız" ' +
            'placeholder="Nə təklif edirsən, nə işləmir? Konkret yaz."></textarea>' +
          '<div class="fbrow"><span class="fbn" id="fbN">0 / 2000</span>' +
            '<button class="btn go" id="fbGo">Göndər</button></div>' +
          '<div id="fbM"></div>' +
        "</div></details>";

      show(h);
      //  191: «etdim» / «geri al» - serverde yazilir, ekran yenilenir
      Array.prototype.forEach.call(document.querySelectorAll("[data-hw]"), function (b) {
        b.addEventListener("click", function () {
          b.disabled = true;
          sb.rpc("rpc_student_homework_done", {
            p_token: TOKEN, p_id: b.getAttribute("data-hw"),
            p_done: b.getAttribute("data-done") !== "1"
          }).then(function () { screenTests(); })
            .catch(function () { b.disabled = false; });
        });
      });
      on("fbK", "click", function (e) {
        var b = e.target.closest ? e.target.closest(".chip") : null;
        if (!b) return;
        Array.prototype.forEach.call(document.querySelectorAll("#fbK .chip"), function (x) {
          x.classList.toggle("on", x === b);
        });
      });
      on("fbT", "input", function () { $("fbN").textContent = $("fbT").value.length + " / 2000"; });
      on("fbGo", "click", function () {
        if (busy) return;
        var body = ($("fbT").value || "").trim();
        var k = document.querySelector("#fbK .chip.on");
        if (body.length < 10) {
          $("fbM").innerHTML = msg("warn", "Bir az ətraflı yaz — ən azı 10 simvol.");
          $("fbT").focus(); return;
        }
        setBusy("fbGo", true, "Göndər");
        sb.rpc("rpc_student_feedback", {
          p_token: TOKEN, p_kind: (k && k.getAttribute("data-k")) || "teklif",
          p_body: body, p_page: "testlər"
        }).then(function () {
          setBusy("fbGo", false, "Göndər");
          $("fbT").value = ""; $("fbN").textContent = "0 / 2000";
          $("fbM").innerHTML = msg("ok", "Təşəkkür! Mesajın çatdı. 🙌");
          fbMineLoad(true);
        }).catch(function (e) {
          setBusy("fbGo", false, "Göndər");
          $("fbM").innerHTML = msg("err", fail(e));
        });
      });
      /*  208: qutu YIGILMIS gelir - cavab nisani ekran acilanda yuklenir
          (p_seen=false, oxunmus sayilmir).  Qutu acilanda ikinci defe
          p_seen=true ile cagirilir: cavab gorundu, nisan sonur.  */
      fbMineLoad(false);
      on("fbBox", "toggle", function () {
        if ($("fbBox") && $("fbBox").open) fbMineLoad(true);
      });
      /*  Yazdiqlarin + Bil10-un cavabi (208).  Sebeke xetasinda sakit
          kecir - esas ekrana tesir etmir.  */
      function fbMineLoad(seen) {
        sb.rpc("rpc_student_feedback_mine", { p_token: TOKEN, p_seen: !!seen })
          .then(function (rows) {
            var box = $("fbMine"), dot = $("fbDot");
            if (!box) return;
            rows = rows || [];
            var fresh = rows.filter(function (r) { return r.fresh; }).length;
            if (dot) dot.classList.toggle("hide", !fresh);
            if (!rows.length) { box.innerHTML = ""; return; }
            box.innerHTML = '<div class="card fbcard fbmine"><b class="fbmh">Yazdıqların</b>' +
              rows.map(function (r) {
                return '<div class="fbmi">' +
                  '<div class="fbmt"><span>' + esc(r.body) + "</span>" +
                    '<i>' + dateAz(r.at) + "</i></div>" +
                  (r.note
                    ? '<div class="fbre' + (r.fresh ? " fresh" : "") + '">' + ic("check") +
                      "<div><b>Bil10-un cavabı</b>" + esc(r.note) + "</div></div>"
                    : '<div class="fbwait">Oxuyuruq — cavab buraya gələcək.</div>') +
                "</div>";
              }).join("") + "</div>";
          }).catch(function () {});
      }

      function bindRows() {
        Array.prototype.forEach.call(main.querySelectorAll("[data-t]:not([data-bound])"), function (b) {
          b.setAttribute("data-bound", "1");
          b.addEventListener("click", function () {
            var id = b.getAttribute("data-t");
            if (b.getAttribute("data-mode") === "view") viewResult(id);
            else startTest(id);
          });
        });
      }
      function drawPrac() {
        var box = document.getElementById("pracBox");
        if (!box) return;
        var list = prac.filter(function (t) { return !PSUB || t.subject === PSUB; });
        var vis = PEXP ? list : list.slice(0, 12);
        box.innerHTML = '<div class="card pad0">' + vis.map(function (t) {
            return testRow(t, false);
          }).join("") +
          (list.length > vis.length
            ? '<button class="morebtn" id="pMore">Daha ' + (list.length - vis.length) + " test göstər</button>"
            : "") + "</div>";
        on("pMore", "click", function () { PEXP = true; drawPrac(); bindRows(); });
      }
      drawPrac();
      on("pSub", "click", function (e) {
        var b = e.target.closest ? e.target.closest("[data-ps]") : null;
        if (!b) return;
        PSUB = b.getAttribute("data-ps"); PEXP = false;
        Array.prototype.forEach.call(document.querySelectorAll("#pSub .chip"), function (x) {
          x.classList.toggle("on", x === b);
        });
        drawPrac(); bindRows();
      });
      on("btnMyRes", "click", screenMyResults);
      on("ntX", "click", function () {
        markSeen(fresh);
        var nb = document.getElementById("newBox"); if (nb && nb.parentNode) nb.parentNode.removeChild(nb);
      });
      on("ntGo", "click", function () {
        markSeen(fresh);
        if (fresh.length === 1) { startTest(fresh[0].id); return; }
        var nb = document.getElementById("newBox"); if (nb && nb.parentNode) nb.parentNode.removeChild(nb);
        var ah = document.getElementById("asgH"); if (ah && ah.scrollIntoView) ah.scrollIntoView({ block: "start" });
      });
      loadDaily();
      loadMesq();
      loadFerdi();
      loadMistakes();
      drawPush();
      if (MOVZU_MESQ) loadPractice();
      bindRows();
    }).catch(function (e) {
      if (e && (e.status === 403 || /Sessiya/i.test(e.message || ""))) {
        logout("Sessiya bitdi. Kodu bir də yaz.");
        return;
      }
      errScreen(e, screenTests);
    });
  }

  /* ---------------------------------------------------------- test */
  /*  192: vaxtli test.  Qalan saniye SERVERDEN gelir (remaining_sec) -
      telefonun saati sehv olsa da duz.  Burada yalniz geri sayilir ve
      0-da cavablar ozu gonderilir; qerar serverdedir.  */
  var TMR = null;
  function stopTimer() { if (TMR) { clearInterval(TMR); TMR = null; } }
  function timerText() {
    var sec = Math.max(0, Math.round((S.deadline - Date.now()) / 1000));
    return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2);
  }
  function tickTimer() {
    if (!S || !S.deadline || S.done) { stopTimer(); return; }
    var left = S.deadline - Date.now();
    var el = $("tmr");
    if (el) { el.textContent = "⏱ " + timerText(); el.classList.toggle("soon", left <= 60000); }
    //  0-dan 1 s SONRA gonderilir (ekranda 0:00 gorunur): remaining_sec
    //  tam ededdir, birbasa 0-da gondersek server hele limite catmamis
    //  ola biler ve «vaxt bitdi» isaresi dusmezdi.  Guzest 60 s-dir.
    if (left <= -1000) {
      stopTimer();
      if (!S.submitting) { S.auto = true; finish(); }
    }
  }
  function startTimer() { stopTimer(); if (S && S.deadline) { tickTimer(); TMR = setInterval(tickTimer, 1000); } }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && TMR) tickTimer(); });

  function startTest(testId) {
    markScreen(false);
    stopTimer();
    show('<div class="card"><div class="skel">Test hazırlanır…</div></div>');
    sb.rpc("rpc_start_attempt", { p_token: TOKEN, p_test_id: testId })
      .then(function (d) {
        S = {
          attempt: d.attempt_id, test: d.test,
          qs: d.questions || [], i: 0, answers: {},
          deadline: d.remaining_sec != null ? Date.now() + Number(d.remaining_sec) * 1000 : null
        };
        if (!S.qs.length) { show(msg("warn", "Bu testdə hələ sual yoxdur.")); return; }
        //  Yarimciq qalmis eyni cehd varsa cavablar geri qaytarilir.
        //  Yalniz HEMIN testin suallarina aid cavablar goturulur.
        var d0 = draftLoad(S.attempt);
        if (d0) {
          var mine = {}, n = 0;
          S.qs.forEach(function (q) {
            if (d0.ans[q.id]) { mine[q.id] = d0.ans[q.id]; n++; }
          });
          if (n) {
            S.answers = mine;
            S.i = Math.min(Math.max(Number(d0.i) || 0, 0), S.qs.length - 1);
            S.restored = n;
            //  cavab terzi da qaralamadan qayidir (saniye, eminlik)
            if (d0.sec && typeof d0.sec === "object") S.sec = d0.sec;
            if (d0.sure && typeof d0.sure === "object") S.sure = d0.sure;
          }
        }
        drawQuestion();
        startTimer();
      })
      .catch(function (e) { errScreen(e, function () { startTest(testId); }); });
  }

  /* Bitmis testin neticesi - yeni cehd acilmir */
  function viewResult(testId) {
    markScreen(false);
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_test_result", { p_token: TOKEN, p_test_id: testId })
      .then(function (r) {
        S = { test: r.test, attempt: r.attempt_id, done: true };
        screenResult(r, true);
      })
      .catch(function (e) { errScreen(e, function () { viewResult(testId); }); });
  }

  /*  Cavab terzi (db/128): her sualda kecirilen saniye ve "emin deyilem".
      Vaxt sual ekranda oldugu muddetdir - geri qayidanda ustune gelir.  */
  function tick() {
    if (!S) return;
    if (S.tq && S.curQ) {
      S.sec = S.sec || {};
      S.sec[S.curQ] = (S.sec[S.curQ] || 0) + (Date.now() - S.tq) / 1000;
    }
    S.tq = Date.now();
  }

  function drawQuestion() {
    var q = S.qs[S.i];
    var n = S.qs.length;
    tick(); S.curQ = q.id;
    S.sure = S.sure || {};
    var pct = Math.round((S.i) * 100 / n);
    topTitle.textContent = S.test.title;

    var picked = S.answers[q.id];

    //  Qaralamadan qayidib: bir defe bildiris goster, sonra sondur
    var rest = "";
    if (S.restored) {
      rest = '<div class="ok restored">' + ic("check") + "<span>Əvvəlki " +
        S.restored + " cavabınız qaytarıldı — davam edin.</span></div>";
      S.restored = 0;
    }

    //  diaqnostikanin 1-ci sualinda: «tehmin etme» - tesadufi cavab neticeni pozur
    if (S.i === 0 && String(S.test.title || "").indexOf("Diaqnostika") === 0) {
      rest += '<div class="info diagnote">' + ic("info") + "<span>Bilmədiyin sualda «Bilmirəm, keç» bas — təxmin etmə. Sənə yalnız yadda qalanları göstərəcəyik.</span></div>";
    }

    show(
      '<div class="prog"><div class="bar"><i style="width:' + pct + '%"></i></div>' +
        (S.deadline ? '<span class="tmr" id="tmr">⏱ ' + timerText() + "</span>" : "") +
        '<span class="cnt">' + (S.i + 1) + " / " + n + "</span></div>" + rest +
      '<div class="q"><div class="body">' + qt(q.body) + "</div>" +
        '<button class="spk' + (VOICE ? "" : " hide") + '" id="spk" ' +
          'title="Sualı dinlə" aria-label="Sualı dinlə">' + ic("sound") + "</button>" +
      "</div>" +
      fig(q.media_url) +
      (q.kind === "text"
        ? '<div class="opts"><input id="ans" class="tans" maxlength="120" ' +
            'autocomplete="off" placeholder="Cavabı yaz" value="' +
            esc(picked || "") + '"></div>'
        : '<div class="opts" id="opts">' +
            (q.options || []).map(function (o, k) {
              return '<button class="opt' + (o.id === picked ? " sel" : "") + '" ' +
                'data-o="' + esc(o.id) + '">' +
                '<span class="k">' + "ABCDEF".charAt(k) + "</span>" +
                '<span class="t">' + qt(o.body) + "</span></button>";
            }).join("") +
          "</div>") +
      //  "Emin deyilem" - bilmeden duz cavabi muellim gorsun (cavab terzi).
      //  Susmaya gore emindir; yalniz variantli sualda.
      (q.kind === "text" ? "" :
        '<div class="surerow"><button type="button" class="sure' +
          (S.sure[q.id] === false ? " on" : "") + '" id="btnSure">' +
          ic("info") + "<span>Əmin deyiləm</span></button></div>") +
      /* Sual xeritesi: hansi cavablanib, hansi yox - klikle kecid.
         Sagird sonda cavabsiz qalani buradan tapir. */
      '<div class="qnav" id="qnav">' +
        S.qs.map(function (x, k) {
          return '<button data-j="' + k + '" class="' +
            (k === S.i ? "cur" : (S.answers[x.id] ? "done" : "")) +
            '" aria-label="Sual ' + (k + 1) + '">' + (k + 1) + "</button>";
        }).join("") + "</div>" +
      '<div class="spacer"></div>' +
      /* Cavabsiz da kecmek olar - bilmediyi sualda ilisib qalmasin.
         Bitirmek AYRI duymedir: "Növbəti" hec vaxt testi bitirmir. */
      (S.i + 1 < n
        ? '<button class="btn ' + (picked ? "go" : "") + ' wide" id="btnNext">' +
            (picked ? "Növbəti sual" : "Bilmirəm, keç") + "</button>"
        : "") +
      '<button class="btn wide ' + (S.i + 1 >= n ? "go" : "ghost") +
        '" id="btnFinish">Testi bitir</button>'
    );

    on("spk", "click", function () { say(q.body, $("spk")); });
    on("btnSure", "click", function () {
      var b = $("btnSure");
      S.sure[q.id] = S.sure[q.id] === false ? true : false;
      b.classList.toggle("on", S.sure[q.id] === false);
      draftSave();
    });

    /* Yazili sual: yazdiqca saxlanilir, duymenin adi da deyisir */
    on("ans", "input", function () {
      var v = ($("ans").value || "").trim();
      if (v) S.answers[q.id] = v; else delete S.answers[q.id];
      draftSave();
      var nx = $("btnNext");
      if (nx) {
        nx.classList.toggle("go", !!v);
        nx.textContent = v ? "Növbəti sual" : "Bilmirəm, keç";
      }
      markNav(v);
    });

    Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (x) {
          x.classList.remove("sel");
        });
        b.classList.add("sel");
        S.answers[q.id] = b.getAttribute("data-o");
        draftSave();
        var nx = $("btnNext");
        if (nx) { nx.classList.add("go"); nx.textContent = "Növbəti sual"; }
        markNav(true);
      });
    });

    /* Geri qayidib cavabi deyismek olar - onceki suala kec */
    if (S.i > 0) {
      var back = document.createElement("button");
      back.className = "btn ghost wide";
      back.id = "btnPrev";
      back.textContent = "Əvvəlki sual";
      main.appendChild(back);
      back.addEventListener("click", function () { S.i--; draftSave(); drawQuestion(); });
    }

    on("btnNext", "click", function () {
      if (busy) return;
      S.i++; draftSave(); drawQuestion();
    });

    on("btnFinish", "click", function () {
      if (busy) return;
      /* Bitirmeden EVVEL xeberdarliq: cavabsiz sual varsa geri
         qayidib baxmaq olar - tesadufen bitirmesin. */
      var bos = S.qs.filter(function (x) { return !S.answers[x.id]; }).length;
      if (bos > 0 && !confirm(
            bos + " sual cavabsız qalıb.\n\nTesti indi bitirmək istəyirsən?\n" +
            "«Ləğv et» desən geri qayıdıb baxa bilərsən.")) return;
      finish();
    });

    on("qnav", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-j]") : null;
      if (!b || busy) return;
      S.i = Number(b.getAttribute("data-j"));
      draftSave();
      drawQuestion();
    });
  }

  /* Hazirki sualin xeritedeki xanasini yenileyir - tam yeniden
     cizmeden.  Xana "cur" qalir; cavab varsa "done" de elave olunur. */
  function markNav(hasAns) {
    var c = document.querySelector('#qnav [data-j="' + S.i + '"]');
    if (c) c.classList.toggle("done", !!hasAns);
  }

  function finish() {
    stopTimer();
    S.submitting = true;
    setBusy("btnFinish", true, "Testi bitir");
    tick();
    var payload = S.qs.map(function (q) {
      var a = S.answers[q.id];
      var x;
      /* Yazili sualda cavab METNDIR, variant id-si deyil */
      if (q.kind === "text") x = { q: q.id, t: a || "" };
      else x = { q: q.id, o: a ? [a] : [] };
      //  cavab terzi: saniye (tam), eminlik - yalniz cavab varsa
      var sec = S.sec && S.sec[q.id];
      if (sec != null) x.s = Math.max(0, Math.round(sec));
      if (a) x.c = !(S.sure && S.sure[q.id] === false);
      return x;
    });
    sb.rpc("rpc_submit_attempt", {
      p_token: TOKEN, p_attempt_id: S.attempt, p_answers: payload
    }).then(function (r) {
      draftClear(S.attempt);      //  gonderildi - qaralama lazim deyil
      screenResult(r);
    }).catch(function (e) {
      S.submitting = false;
      setBusy("btnFinish", false, "Testi bitir");
      /* Cavablar hele gonderilmeyib - tekrar cehd eyni cehdi bitirir */
      errScreen(e, finish);
    });
  }

  /* --------------------------------------------------------- netice */
  function screenResult(r, review) {
    markScreen(false);
    stopTimer();
    if (S) S.done = true;
    var pct = Math.round(Number(r.percent) || 0);
    var C = 2 * Math.PI * 58;
    var dash = (C * pct / 100).toFixed(1) + " " + C.toFixed(1);
    var passed = !!r.passed;
    S.result = r;

    topTitle.textContent = "Nəticə";
    show(
      '<div class="card"><div class="score">' +
        '<div class="ring' +
          (passed ? " pass" : (pct >= 60 ? " mid" : " lo")) + '">' +
          '<svg viewBox="0 0 132 132"><circle class="track" cx="66" cy="66" r="58" ' +
            'fill="none" stroke-width="9"/>' +
            '<circle class="fill" cx="66" cy="66" r="58" fill="none" stroke-width="9" ' +
            'stroke-dasharray="' + dash + '"/></svg>' +
          '<span class="val">' + pct + "<s>%</s></span></div>" +
        '<div class="lbl">' + r.score + " / " + r.max_score + " düzgün</div>" +
        '<div class="sub">' + fmtTime(r.duration_sec) + " · " +
          (passed
            ? (r.can_retry ? "Keçdin, afərin — bir də cəhd edə bilərsən"
                           : "Keçdin, afərin")
            : (r.can_retry
                ? "Bir də cəhd edə bilərsən"
                : "Səhvlərinə bax və mövzunu təkrarla")) + "</div>" +
      "</div></div>" +

      //  192: vaxt bitdi - guzestde bal hesablanib; guzest de kecibse yox
      (r.late
        ? '<div class="warn" style="margin-bottom:12px">' + ic("info") +
          "<span>⏱ Vaxt bitdi — cavablar vaxtında çatmadı, bal hesablanmadı.</span></div>"
        : (r.timed_out
            ? '<div class="warn" style="margin-bottom:12px">' + ic("info") +
              "<span>⏱ Vaxt bitdi — cavablar avtomatik göndərildi.</span></div>"
            : "")) +

      (review
        ? '<div class="warn" style="margin-bottom:12px">' + ic("info") +
          "<span>Bu test artıq işlənib — aşağıda cavabların. Yenidən işləmək olmaz.</span></div>"
        : '<div class="ok" style="margin-bottom:12px">' + ic("check") +
          "<span>Nəticə yadda saxlanıldı. Müəllimin onu panelində görür.</span></div>") +
      /*  217: NETICE EKRANI DALAN IDI - «Testlər / Lövhə» ile bitirdi.
          Olcu: 9 sagirdin her biri DEQIQ bir test isleyib ve bir daha
          qayitmayib.  Heç kim yarida qoymayib - yeni problem UX deyil,
          NOVBETI ADDIM yoxdur.  Indi iki korpu qurulur:
            - «Səhvini bağla» sagirdi SAYTDA saxlayir (mexanika db/210)
            - «Nəticəmi müəllimə göndər» MUELLIMI geri cekir - o, ikinci
              testi gondermeyen adamdir ve panele girmir.  Mesaji sagird
              gonderir, cunki o an tetbiqin icinde olan odur.  */
      '<div id="resAct"></div>' +
      (review ? "" :
        '<button class="btn wide" id="btnShare" style="margin-bottom:10px">' +
          ic("send") + "Nəticəmi müəllimə göndər</button>" +
        '<div id="shareMsg"></div>') +
      '<div class="row"><button class="btn sm" id="btnHome" style="flex:1">Testlər</button>' +
        '<button class="btn sm" id="btnLb" style="flex:1">' + ic("cup") + "Lövhə</button></div>" +

      diagMap(r) +

      ((r.questions && r.questions.length)
        ? "<h2>Suallar</h2>" +
          (r.questions.every(function (q) { return q.correct; })
            ? '<div class="ok" style="margin-bottom:12px">' + ic("check") +
              "<span>Bütün suallara düzgün cavab verdin.</span></div>"
            : "") +
          (function () {
            var qs = r.questions;
            var wrongs = qs.filter(function (q) { return !q.correct; });
            var rights = qs.filter(function (q) { return !!q.correct; });
            //  Sehvler acıq, duz cavablar yigilmis: 36 suallıq testde
            //  sagirde lazim olan sehvleridir.  Hamisi duzdurse - hamisi acıq.
            var main1 = wrongs.length ? wrongs : qs;
            return "<div class=\"card pad0\" id=\"wrongBox\">" + main1.map(qRow).join("") + "</div>" +
              (wrongs.length && rights.length
                ? '<details class="more" style="margin-top:10px"><summary>Düz cavablar ' +
                  '<span class="fn">' + rights.length + "</span></summary>" +
                  '<div class="card pad0" style="margin-top:8px">' + rights.map(qRow).join("") + "</div></details>"
                : "");
          })()
        : "")
    );
    /*  953 (GPT 10.12, Sahibin sekli): sehv cavabda UC ayri setir - «Sənin cavabın» (qirmizi),
        «Düzgün variant» (yasil), «İzah».  Reng yaninda metn etiketi de var.  Duzgun variant serverin
        saxlanan acarindan gelir (izahdan texmin edilmir) ve yalniz cehd qalmayanda; cehd qalibsa
        bunu deyirik.  Buraxilmis sual «Cavab verməmisən».  953-suz bazada (right yoxdur) kohne gorunus.
        954: cehd qalirsa izah da gelmir (expl_hidden) - «Düzgün variant və izah» bir setirde.  */
    function ansLines(w, right) {
      var skipped = w.skipped === true || !(w.picked && w.picked.length);
      var h = '<div class="ansl ' + (right ? "ay" : "an") + '"><span class="ansk">Sənin cavabın</span><span class="ansv">' +
        (skipped ? "Cavab verməmisən" : w.picked.map(qt).join(", ")) + "</span></div>";
      if (!right) {
        if (Array.isArray(w.right) && w.right.length) {
          h += '<div class="ansl ar"><span class="ansk">Düzgün variant</span><span class="ansv">' +
            w.right.map(qt).join(", ") + "</span></div>";
        } else if (w.right_hidden) {
          //  954 (Sahib 16.12): cehd qalirsa izah da gizlidir - ikisi birlikde acilir
          h += '<div class="ansl ah"><span class="ansk">' + (w.expl_hidden ? "Düzgün variant və izah" : "Düzgün variant") +
            '</span><span class="ansv">Hələ yenidən işləyə bilərsən — cəhdlərin bitəndə burada görünəcək.</span></div>';
        }
      }
      if (w.explanation) h += '<div class="ansl ae"><span class="ansk">İzah</span><span class="ansv">' + qt(w.explanation) + "</span></div>";
      return h;
    }
    function qRow(w) {
            var right = !!w.correct;
            return '<div class="' + (right ? "right" : "wrong") + '">' +
              '<div class="qh"><b>' + qt(w.body) + "</b>" +
                '<span class="qmark ' + (right ? "y" : "n") + '">' +
                  ic(right ? "check" : "x") + "</span></div>" +
              fig(w.media_url) +
              ansLines(w, right) +
              (right ? "" :
                '<button class="rlink" data-rq="' + esc(w.question_id || "") +
                  '">Sualda səhv var?</button>' +
                '<div class="rslot" id="rs-' + esc(w.question_id || "") + '"></div>') +
            "</div>";
    }

    on("btnHome", "click", screenTests);
    on("btnLb", "click", function () { screenBoard(review); });
    if (!review) on("btnShare", "click", function () { shareResult(r, pct); });
    resMistLink();
    bindWrongReports();
  }

  /*  Netice ekraninda «Səhvini bağla» korpusu.  Ayrica sorgu ile gelir
      ki, bal derhal gorunsun - cavab gec gelse ekran gozlemesin.  */
  function resMistLink() {
    sb.rpc("rpc_student_mistakes", { p_token: TOKEN }).then(function (m) {
      var box = $("resAct");
      if (!box || !m) return;
      var due = Number(m.due) || 0;
      if (!due) return;
      var paid = m.paid !== false;
      var t = (m.topics || [])[0] || null;
      if (!paid) {
        //  211: abunesiz hesabda mesq baglidir - uşağa YALAN VED vermirik
        box.innerHTML = '<p class="note" style="margin:0 0 10px">' + due +
          " səhvin gözləyir. Məşq müəlliminin abunəsi ilə açılır.</p>";
        return;
      }
      var n = t ? Math.min(Number(t.due) || 0, 3) : Math.min(due, 10);
      box.innerHTML = '<button class="btn go wide" id="btnFixNow" ' +
        'style="margin-bottom:10px">' +
        (t ? esc(t.name) + " — " + n + " sual işlə" : "Səhvini bağla — " + n + " sual") +
        "</button>";
      on("btnFixNow", "click", function () {
        screenMistakes(t ? (t.id || null) : null, t ? t.name : "");
      });
    }).catch(function () {});
  }

  /*  Sagird neticesini muellime atir.  MEQSED: muellim ikinci testi
      gondersin.  Metn qisa ve SUALLA bitir - cavab yazmaga mecbur edir.
      Sekil deyil, METN: WhatsApp bildirisinde metn gorunur, sekil ise
      «Şəkil» kimi cixir ve acilmayinca oxunmur.  */
  function shareResult(r, pct) {
    /*  Testin adi: rpc_submit_attempt onu qaytarmir (yalniz
        rpc_test_result qaytarir), amma rpc_start_attempt qaytarib -
        S.test-de durur.  Ona gore miqrasiya lazim deyil.  */
    var ad = (S && S.test && S.test.title) || (r.test && r.test.title) || "test";
    var txt = "Müəllim, «" + ad + "» testini bitirdim — " +
      r.score + "/" + r.max_score + " (" + pct + "%).\nNövbəti test nə vaxtdır?";
    var box = $("shareMsg");
    function said(h) { if (box) box.innerHTML = h; }
    if (navigator.share) {
      navigator.share({ text: txt }).catch(function () {});
      return;
    }
    var done = function () {
      said('<div class="ok" style="margin-bottom:10px">' + ic("check") +
        "<span>Mətn kopyalandı — WhatsApp-da müəllimə göndər.</span></div>" +
        '<textarea class="shtxt" readonly rows="3">' + esc(txt) + "</textarea>");
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, done);
    } else done();
  }

  /* Sualda sehv gorende sagird bir klikle bildirir.  Sual DEYISMIR -
     muellim/admin baxandan sonra duzeldilir.  Server yalniz sagirdin
     OZ gorduyu suali qebul edir. */
  function bindWrongReports() {
    var box = document.getElementById("wrongBox");
    if (!box) return;
    var RS = [["cavab", "Cavab səhvdir"], ["sert", "Sual qüsurludur"],
              ["yazi", "Yazı xətası"], ["diger", "Digər"]];
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button") : null;
      if (!b) return;
      var qid = b.getAttribute("data-rq");
      if (qid) {
        var slot = document.getElementById("rs-" + qid);
        if (!slot) return;
        slot.innerHTML = slot.innerHTML ? "" :
          '<div class="rfrm"><select class="rsel">' + RS.map(function (x) {
            return '<option value="' + x[0] + '">' + x[1] + "</option>";
          }).join("") + "</select>" +
          '<button class="btn sm" data-rsend="' + qid + '">Göndər</button></div>';
        return;
      }
      qid = b.getAttribute("data-rsend");
      if (qid) {
        var slot2 = document.getElementById("rs-" + qid);
        if (!slot2) return;
        b.disabled = true;
        sb.rpc("rpc_report_question_student", {
          p_token: TOKEN, p_question: qid,
          p_reason: (slot2.querySelector(".rsel") || {}).value || "diger",
          p_note: ""
        }).then(function () {
          slot2.innerHTML = '<div class="rok">Bildirildi — təşəkkürlər! 🙌</div>';
        }).catch(function () {
          slot2.innerHTML = '<div class="rok">Bildirilə bilmədi. Bir az sonra yenidən yoxla.</div>';
        });
      }
    });
  }

  /* Herf-avatar: muellim panelindeki ile eyni reng qaydasi */
  function av(name) {
    var n = String(name || "?").trim();
    var ch = n.charAt(0).toUpperCase() || "?";
    var k = 7;
    for (var i = 0; i < n.length; i++) k = (k * 31 + n.charCodeAt(i)) % 100003;
    return '<span class="av c' + (k % 6) + '">' + esc(ch) + "</span>";
  }

  function fmtTime(sec) {
    sec = Math.max(0, parseInt(sec, 10) || 0);
    var m = Math.floor(sec / 60), s = sec % 60;
    return m ? (m + " dəq " + s + " san") : (s + " san");
  }

  /* ---------------------------------------------------- neticelerim */
  /* Sagird oz gedisatini gorur: mini qrafik + son testler.  Yalniz OZ
     neticeleri - duzgun cavab ve basqa sagird melumati yoxdur. */
  /* ================================================================
     SEHV DEFTERI (db/129) - testde sehv edilen suallar; duz cavablanana
     qeder qalir, bir hefte sonra yeniden gelir.  Duz variant gelmir:
     cavab RPC-si yalniz duz/sehv ve izah qaytarir.
     ================================================================ */
  /* ================================================================
     212 - «BU GUNUN 5 SUALI»: sagirdin ferdi gundelik tekrari.

     Qerar SERVERDEDIR.  Usaq acir - hazir bes sual gorur, uc deqiqede
     bitirir.  Ekranda «movzu sec», «test sec» YOXDUR: her secim qerar
     yukudur ve gundelik verdisi oldurur.

     Suallar YALNIZ muellimin «kecildi» isareledigi derslerden gelir
     (db/212).  Bitende «daha 20 sual isle» teklif ETMIRIK - dovre
     baglanir, sabah yenisi gelir.
     ================================================================ */
  function loadDaily() {
    sb.rpc("rpc_student_daily", { p_token: TOKEN }).then(function (d) {
      var box = $("dayBox");
      if (!box || !d) return;
      var total = Number(d.total) || 0;
      var i = Number(d.i) || 0;
      var paid = d.paid !== false;
      var tps = (d.topics || []).filter(Boolean);
      //  Hele hec bir ders «kecildi» isarelenmeyibse kart QURULMUR -
      //  bos ved vermekdense hec ne demek yaxsidir.
      if (!total && (!paid ? !tps.length : true)) { box.innerHTML = ""; return; }

      var dun = d.yesterday;
      var sub = d.family
        ? "Keçdiyin mövzular üzrə"
        : tps.length
        ? "Müəllimin keçdiyi " +
          tps.map(function (x) { return "«" + esc(x) + "»"; }).join(" və ") + " üzrə"
        : "Keçdiyin mövzular üzrə";

      if (!paid) {
        box.innerHTML = '<div class="card dcard lock">' +
          '<div class="dhead"><b>Bu günün təkrarı</b>' +
            '<span class="dlock">' + ic("lock") + "</span></div>" +
          '<p class="note" style="margin:6px 0 0">' + sub +
            " hər gün sənin üçün 5 sual hazırlanır. Məşq müəlliminin abunəsi ilə açılır.</p>" +
          "</div>";
        return;
      }
      if (d.done) {
        box.innerHTML = (d.praise ? '<div class="card dpraise">💚 <b>Valideynindən:</b> ' + esc(d.praise) + "</div>" : "") +
          '<div class="card dcard done">' +
          '<div class="dhead"><b>Bu gün bitdi 🎉</b>' +
            '<span class="dsc">' + (Number(d.ok) || 0) + " / " + total + "</span></div>" +
          '<p class="note" style="margin:6px 0 0">Sabah sənə ' + total +
            " yeni sual hazırlayacağıq.</p></div>";
        return;
      }
      box.innerHTML = (d.praise ? '<div class="card dpraise">💚 <b>Valideynindən:</b> ' + esc(d.praise) + "</div>" : "") +
        '<div class="card dcard">' +
        '<div class="dhead"><b>Bu günün ' + total + " sualı</b>" +
          '<span class="dmin">≈' + (d.family && FAM ? FAM.minutes : Math.max(2, Math.round(total * 0.8))) + " dəq</span></div>" +
        '<p class="note" style="margin:6px 0 10px">' + sub + " fərdi təkrar." +
          (dun ? " Dünən: " + (Number(dun.ok) || 0) + "/" + (Number(dun.total) || 0) + "." : "") +
          "</p>" +
        '<button class="btn go wide" id="btnDay">' +
          (i > 0 ? "Davam et — " + (total - i) + " sual qalıb" : "Başla") + "</button></div>";
      on("btnDay", "click", function () { screenDaily(); });
    }).catch(function () {});
  }

  var DQ = null;   // {total, i, ok, q}
  function screenDaily() {
    markScreen(false);
    //  ust zolaq dardir - uzun ad kesilirdi («Bu günün tə…»)
    topTitle.textContent = "Bu gün";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_student_daily", { p_token: TOKEN }).then(function (d) {
      DQ = d || {};
      if (!DQ.total || DQ.done) { drawDailyDone(); return; }
      drawDaily();
    }).catch(function (e) { errScreen(e, screenDaily); });
  }

  //  Sualin hardan geldiyini BIR cumle ile deyirik - «tesadufi test»
  //  hissi mehz burada qirilir: sistem usagin kecmisine qayidir.
  var DSRC = {
    bilirem: "Bunu əvvəl düz həll etmişdin — yadında qalıb?",
    sehv:    "Bu mövzuda əvvəl səhvin olmuşdu. Gəl onu bağlayaq.",
    eyni:    "Eyni mövzu — bu dəfə başqa sual.",
    tekrar:  "Bir müddət əvvəl bunu bacarırdın. Yoxlayaq.",
    yeni:    "Müəllimin son dərsdə keçdiyi mövzudan.",
    cari:    "Hazırda keçdiyin mövzudan.",
    mesq:    "Əvvəl keçdiyin mövzunu möhkəmləndirək."
  };
  function drawDaily() {
    var q = DQ.question, n = Number(DQ.total) || 0, i = Number(DQ.i) || 0;
    if (!q) { drawDailyDone(); return; }
    show(
      '<div class="prog"><div class="bar"><i style="width:' + Math.round(i * 100 / n) + '%"></i></div>' +
        '<span class="cnt">' + (i + 1) + " / " + n + "</span></div>" +
      '<p class="dwhy">' + (q.topic ? "<b>" + esc(q.topic) + "</b>" : "") +
        esc(DSRC[q.src] || "") + "</p>" +
      '<div class="q"><div class="body">' + qt(q.body) + "</div></div>" +
      fig(q.media_url) +
      '<div class="opts" id="opts">' +
        (q.options || []).map(function (o, k) {
          return '<button class="opt" data-o="' + esc(o.id) + '">' +
            '<span class="k">' + "ABCDEF".charAt(k) + "</span>" +
            '<span class="t">' + qt(o.body) + "</span></button>";
        }).join("") + "</div>" +
      '<div id="dFb"></div>'
    );
    Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (b) {
      b.addEventListener("click", function () {
        if (busy) return;
        busy = true;
        Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (x) { x.disabled = true; });
        b.classList.add("sel");
        sb.rpc("rpc_student_daily_answer", {
          p_token: TOKEN, p_question_id: q.id, p_option_id: b.getAttribute("data-o")
        }).then(function (r) {
          busy = false;
          b.classList.add(r.correct ? "right" : "wrong");
          DQ.i = Number(r.i) || (i + 1);
          DQ.ok = Number(r.ok) || 0;
          $("dFb").innerHTML =
            '<div class="' + (r.correct ? "ok" : "warn") + '">' + ic(r.correct ? "check" : "info") +
              "<span>" + (r.correct
                ? (r.closed ? "Düzdür! Bu sual dəftərdən çıxdı. ✅" : "Düzdür!")
                : "Bu dəfə alınmadı. Sabah bir də qarşına çıxacaq.") +
              (r.explanation ? "<br><i>" + qt(r.explanation) + "</i>" : "") + "</span></div>" +
            '<button class="btn go wide" id="btnDNext" style="margin-top:10px">' +
              (r.done ? "Bitir" : "Növbəti") + "</button>";
          on("btnDNext", "click", function () {
            if (r.done) { DQ.done = true; drawDailyDone(); return; }
            screenDaily();
          });
        }).catch(function (e) {
          busy = false;
          Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (x) { x.disabled = false; });
          b.classList.remove("sel");
          $("dFb").innerHTML = msg("err", fail(e));
        });
      });
    });
  }
  function drawDailyDone() {
    //  Bitis ekrani: netice + movzu-movzu hesabat + SABAHIN sebebi.
    //  «Daha test isle» teklifi QESDEN yoxdur - dovre baglanmalidir.
    sb.rpc("rpc_student_daily", { p_token: TOKEN }).then(function (d) {
      var n = Number(d.total) || 0, ok = Number(d.ok) || 0;
      var res = d.result || [];
      var dun = d.yesterday;
      show('<div class="card" style="text-align:center">' +
          "<h1>Bu gün bitdi 🎉</h1>" +
          '<p class="note">' + n + " sualdan <b>" + ok + "</b> düz." +
            (dun ? " Dünən " + (Number(dun.ok) || 0) + "/" + (Number(dun.total) || 0) + " idi." : "") +
            "</p>" +
          (res.length
            ? '<div class="dres">' + res.map(function (x) {
                return '<div class="drow"><span>' + esc(x.topic) + "</span><b>" +
                  (Number(x.ok) || 0) + " / " + (Number(x.n) || 0) + "</b></div>";
              }).join("") + "</div>"
            : "") +
          '<p class="note dtom">Sabah sənə ' + (n || 5) + " yeni sual hazırlayacağıq.</p>" +
          '<button class="btn go wide" id="btnDHome" style="margin-top:12px">Bitir</button></div>');
      on("btnDHome", "click", screenTests);
    }).catch(function (e) { errScreen(e, drawDailyDone); });
  }

  function loadMistakes() {
    sb.rpc("rpc_student_mistakes", { p_token: TOKEN }).then(function (m) {
      var box = $("mistBox");
      if (!box || !m) return;
      var open = Number(m.open) || 0, rev = Number(m.review) || 0, cl = Number(m.closed) || 0, due = Number(m.due) || 0;
      if (!open && !rev && !cl) return;      // hec vaxt sehv olmayib - sakit
      /*  210: MOVZU-MOVZU.  Evvel bir reqem ve «Məşq et (10)» var idi -
          konkret hedef yox idi.  Indi «Kəsrlər — 3 sual» + «Bağla»:
          kicik, bitirile bilen is.  */
      var tps = (m.topics || []).slice(0, 5);
      var paid = m.paid !== false;   //  211: kohne serverde acar yoxdur -> acıq
      box.innerHTML = '<div class="spacer"></div><h2>Səhv dəftəri</h2>' +
        '<div class="card mist">' +
          '<div class="mrow"><b>' + due + "</b><span>" + (due ? "sual gözləyir" : "gözləyən yoxdur") + "</span>" +
            '<b class="ok2">' + cl + "</b><span>bağlanıb</span></div>" +
          '<p class="note" style="margin:6px 0 10px">' +
            (due
              ? (paid
                  /*  216: «Mövzunu seç» YALNIZ secilecek movzu setri
                      varsa yazilir.  Canlida bir hal cixdi: 17 sual
                      gozleyirdi, movzu setri ise bos idi - mətn olmayan
                      bir seyi ved edirdi (istifadeci gordu).  */
                  ? (tps.length
                      //  01.12 (A6): «mövzu təmizlənir» YOX - duz cavablanan sual bir hefte sonra yeniden yoxlanir
                      ? "Mövzunu seç — bir neçə sual. Düz cavabladığın sual bir həftə sonra bir də yoxlanır."
                      : "Səhvlərin burada toplanıb. Bir neçəsini indi işlə.")
                  //  211: secmek olmur - «Mövzunu seç» yazmaq ziddiyyet idi
                  : "Səhvlərin mövzu-mövzu toplanır. Məşq müəlliminin abunəsi ilə açılır.")
              : (rev ? "Bir həftə sonra " + rev + " sual təkrar gələcək." : "Hamısı bağlanıb, afərin! 🎉")) + "</p>" +
          (tps.length
            ? '<div class="mtops">' + tps.map(function (t) {
                var n = Math.min(Number(t.due) || 0, 3);
                //  «Bağla (3)» casdirirdi: setirde 28 yazirdi, duymede 3.
                //  Indi duyme NE EDECEYINI deyir: «3 sual işlə».
                //  211: abunesiz hesabda duyme SONUKDUR - usaq neyin
                //  bagli oldugunu GORUR ve muellimden isteye bilir.
                return '<div class="mtop' + (paid ? "" : " lock") + '"><span><b>' + esc(t.name) + "</b>" +
                  '<i>' + (Number(t.due) || 0) + " sual gözləyir</i></span>" +
                  (paid
                    ? '<button class="btn sm go" data-mt="' + esc(t.id || "") +
                        '" data-mn="' + esc(t.name) + '">' + n + " sual işlə</button>"
                    : '<span class="mlock">' + ic("lock") + "</span>") + "</div>";
              }).join("") + "</div>" +
              (paid ? "" :
                '<p class="note mlockn">Səhvlərin itmir — abunə açılan kimi ' +
                  "buradan davam edəcəksən.</p>")
            /*  216: movzu setri yoxdursa sagird ILISIB QALIRDI - hec bir
                duyme yox idi.  Movzusuz mesq onsuz da isleyir (p_topic
                null), ona gore bir umumi duyme qoyulur.  */
            : (due && paid
                ? '<button class="btn go wide" data-mt="" data-mn="" ' +
                    'style="margin-top:4px">' + Math.min(due, 10) + " sual işlə</button>"
                : "")) +
        "</div>";
      Array.prototype.forEach.call(box.querySelectorAll("[data-mt]"), function (b) {
        b.addEventListener("click", function () {
          screenMistakes(b.getAttribute("data-mt") || null, b.getAttribute("data-mn") || "");
        });
      });
    }).catch(function () {});
  }

  /* ================================================================
     MOVZU MESQI (db/133) - adaptiv: movzu secilir, suallar bir-bir,
     cetinlik bala uygunlasir, 100 = menimsenildi.  Duz variant gelmir.
     ================================================================ */
  var AD = null;   // {tid, d}
  function loadPractice() {
    sb.rpc("rpc_student_practice_topics", { p_token: TOKEN }).then(function (d) {
      var box = $("adBox");
      if (!box || !d) return;
      var subs = d.subjects || [];
      var all = [];
      subs.forEach(function (sj) {
        (sj.topics || []).forEach(function (t) { t.subject = sj.name; all.push(t); });
      });
      if (!d.enabled) {
        if (d.reason && /sinfi/.test(d.reason)) return;   // sinifsiz qrup - sakit
        return;
      }
      if (!all.length) return;
      //  ustde: davam edenler (en teze evvel), sonra tovsiye, en coxu 4
      var top = all.filter(function (t) { return t.answered > 0 && !t.mastered; })
        .sort(function (a, b) { return String(b.at || "").localeCompare(String(a.at || "")); });
      all.forEach(function (t) { if (t.why && !t.mastered && top.indexOf(t) < 0) top.push(t); });
      if (!top.length) top = all.filter(function (t) { return !t.mastered; }).slice(0, 3);
      top = top.slice(0, 4);
      function row(t) {
        var sc = Number(t.score) || 0;
        return '<button class="arow" data-t="' + esc(t.id) + '">' +
          '<div class="g"><b>' + esc(t.name) + "</b><i>" + esc(t.subject) +
            (t.mastered ? " · mənimsənilib ✓" : (t.why === "zəif" ? " · zəif mövzu" : (t.why === "dərs" ? " · dərsdə keçildi" :
             (t.answered ? " · " + t.answered + " cavab" : "")))) + "</i></div>" +
          '<span class="abar' + (t.mastered ? " done" : "") + '"><i style="width:' + sc + '%"></i></span>' +
          '<span class="asc">' + sc + "</span></button>";
      }
      //  137: abunesiz gundelik limit
      var qt = d.quota || {};
      //  905: muellimin hesabi baglidir (sinaq bitib) - oz basina mesq limiti 0.  Verilmis testler ve
      //  neticeler yerindedir; burada «bu gun bitdi» yox, neden bagli oldugu deyilir.
      if (!qt.paid && Number(qt.max) === 0) {
        box.innerHTML = '<div class="spacer"></div><h2>Mövzu məşqi</h2><div class="card">' +
          '<p class="note" style="margin:0">Məşq hazırda bağlıdır — müəllimin hesabı aktiv olanda yenidən açılacaq. ' +
          "Verilmiş testlər və nəticələr olduğu kimi qalır.</p></div>";
        return;
      }
      var qtxt = (!qt.paid && qt.max)
        ? '<p class="note adq' + (qt.used >= qt.max ? " full" : "") + '">Bu gün <b>' + (qt.used || 0) + " / " + qt.max + "</b> sual" +
          (qt.used >= qt.max ? " — bugünkü limit dolub, sabah davam et." : "") +
          " Müəllimin abunəsi ilə limitsizdir.</p>"
        : "";
      box.innerHTML = '<div class="spacer"></div><h2>Mövzu məşqi</h2>' +
        '<div class="card pad0 adap">' +
          '<p class="note" style="padding:12px 16px 4px;margin:0">Mövzunu seç — suallar bir-bir gəlir, çətinlik sənə uyğunlaşır. ' +
            "Bal 100 olanda mövzu mənimsənilib." +
            (d.mastered ? " <b>" + d.mastered + " mövzu mənimsənilib.</b>" : "") + "</p>" + qtxt +
          top.map(row).join("") +
          '<details class="more adall"><summary>Bütün mövzular <span class="fn">' + all.length + "</span></summary>" +
            subs.map(function (sj) {
              return '<p class="note adsub">' + esc(sj.name) + "</p>" + (sj.topics || []).map(row).join("");
            }).join("") + "</details>" +
        "</div>";
      Array.prototype.forEach.call(box.querySelectorAll("[data-t]"), function (b) {
        b.addEventListener("click", function () { screenPractice(b.getAttribute("data-t")); });
      });
    }).catch(function () {});
  }
  var LVL = ["", "asan", "orta", "çətin"];
  function screenPractice(tid) {
    markScreen(false);
    topTitle.textContent = "Mövzu məşqi";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_student_practice_next", { p_token: TOKEN, p_topic_id: tid }).then(function (d) {
      AD = { tid: tid, d: d };
      drawPrac();
    }).catch(function (e) {
      var t = fail(e);
      //  137: gundelik limit - xeta deyil, sakit kart
      if (/limit/i.test(t)) {
        show('<div class="card" style="text-align:center"><h1>Bugünkü məşq bitdi ⏳</h1>' +
          '<p class="note">' + esc(t) + "</p>" +
          '<button class="btn go wide" id="btnPLim" style="margin-top:12px">Testlərə qayıt</button></div>');
        on("btnPLim", "click", screenTests);
        return;
      }
      errScreen(e, function () { screenPractice(tid); });
    });
  }
  function pracHead(score, level, streak, done) {
    return '<div class="adhead"><b>' + esc(AD.d.topic || "") + "</b><span>" + esc(AD.d.subject || "") + "</span></div>" +
      '<div class="prog adprog"><div class="bar"><i style="width:' + score + '%"></i></div>' +
        '<span class="cnt">' + score + " / 100</span></div>" +
      '<p class="note" style="margin:-8px 0 12px">' +
        (done ? "Mənimsənilib ✓ · " : "") + "Səviyyə: " + (LVL[level] || "orta") +
        (streak >= 2 ? " · " + streak + " ardıcıl düz 🔥" : "") + "</p>";
  }
  function drawPrac() {
    var d = AD.d, q = d.question || {};
    var multi = q.kind === "multi";
    show(
      pracHead(Number(d.score) || 0, Number(d.level) || 2, Number(d.streak) || 0, !!d.mastered) +
      '<div class="q"><div class="body">' + qt(q.body || "") + "</div></div>" +
      fig(q.media_url) +
      (q.kind === "text"
        ? '<div class="opts"><input id="pans" class="tans" maxlength="120" autocomplete="off" placeholder="Cavabı yaz"></div>'
        : '<div class="opts" id="popts">' + (q.options || []).map(function (o, k) {
            return '<button class="opt" data-o="' + esc(o.id) + '">' +
              '<span class="k">' + "ABCDEF".charAt(k) + "</span>" +
              '<span class="t">' + qt(o.body) + "</span></button>";
          }).join("") + "</div>") +
      (multi ? '<p class="note">Bir neçə düz cavab ola bilər — seçib «Cavabla» bas.</p>' : "") +
      ((multi || q.kind === "text") ? '<button class="btn go wide" id="btnPAns">Cavabla</button>' : "") +
      '<div id="pFb"></div>'
    );
    function send(ids, txt) {
      if (busy) return;
      busy = true;
      Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (x) { x.disabled = true; });
      var ba = $("btnPAns"); if (ba) ba.disabled = true;
      sb.rpc("rpc_student_practice_answer", {
        p_token: TOKEN, p_topic_id: AD.tid, p_question_id: q.id,
        p_option_ids: ids && ids.length ? ids : null, p_text: txt || null
      }).then(function (r) {
        busy = false;
        (ids || []).forEach(function (id) {
          var b = main.querySelector('[data-o="' + id + '"]');
          if (b) b.classList.add(r.correct ? "right" : "wrong");
        });
        var g = Number(r.gain) || 0;
        var jm = !!r.just_mastered;
        var qq = r.quota || {};
        var lim = !qq.paid && qq.max && qq.used >= qq.max;
        $("pFb").innerHTML =
          '<div class="' + (r.correct ? "ok" : "warn") + '">' + ic(r.correct ? "check" : "info") +
            "<span>" + (r.correct
              ? "Düzdür! <b>+" + g + "</b> bal." + (jm ? " 🏆 <b>Mövzu mənimsənilib!</b>" : "")
              : "Səhvdir. <b>" + g + "</b> bal. Səhv dəftərinə düşdü — sonra bir də gələcək.") +
            (r.explanation ? "<br><i>" + qt(r.explanation) + "</i>" : "") + "</span></div>" +
          (lim ? '<p class="note" style="margin:8px 0 0">Bugünkü ' + qq.max + " sual bitdi — sabah davam et. Müəllimin abunəsi ilə limitsizdir.</p>" : "") +
          '<div class="row" style="margin-top:10px">' +
            (lim ? "" : '<button class="btn go" id="btnPNext" style="flex:1">' + (jm ? "Davam et" : "Növbəti") + "</button>") +
            '<button class="btn' + (lim ? " go" : "") + '" id="btnPHome"' + (lim ? ' style="flex:1"' : "") + ">" +
              (lim || jm ? "Mövzulara qayıt" : "Çıx") + "</button></div>";
        //  ust zolaq: bal ve seviyye derhal yenilenir
        var head = main.querySelector(".adhead");
        if (head) {
          var tmp = document.createElement("div");
          tmp.innerHTML = pracHead(Number(r.score) || 0, Number(r.level) || 2, Number(r.streak) || 0, !!r.mastered);
          var prog = main.querySelector(".adprog"), note = prog && prog.nextElementSibling;
          if (prog) prog.replaceWith(tmp.children[1]);
          if (note) note.replaceWith(tmp.children[1]);
        }
        on("btnPNext", "click", function () { screenPractice(AD.tid); });
        on("btnPHome", "click", screenTests);
      }).catch(function (e) {
        busy = false;
        Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (x) { x.disabled = false; });
        if ($("btnPAns")) $("btnPAns").disabled = false;
        $("pFb").innerHTML = msg("err", fail(e)) +
          '<button class="btn wide" id="btnPNext" style="margin-top:8px">Növbəti sual</button>';
        on("btnPNext", "click", function () { screenPractice(AD.tid); });
      });
    }
    Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (b) {
      b.addEventListener("click", function () {
        if (busy) return;
        if (multi) { b.classList.toggle("sel"); return; }
        b.classList.add("sel");
        send([b.getAttribute("data-o")], null);
      });
    });
    on("btnPAns", "click", function () {
      if (q.kind === "text") {
        var v = ($("pans") || {}).value || "";
        if (!v.trim()) { $("pFb").innerHTML = msg("warn", "Əvvəl cavabı yaz."); return; }
        send(null, v.trim());
      } else {
        var ids = Array.prototype.map.call(main.querySelectorAll("[data-o].sel"), function (x) { return x.getAttribute("data-o"); });
        if (!ids.length) { $("pFb").innerHTML = msg("warn", "Əvvəl variant seç."); return; }
        send(ids, null);
      }
    });
  }

  /* ================================================================
     936: DERS MESQI - muellimin verdiyi mesq (test kitabinin yerine).
     Suallar asandan cetine bir-bir gelir; cavabdan sonra duz/sehv + izah.
     Duz variant serverden GELMIR (bal serverde).  Test deyil - netice
     «işlənmiş test / ortalama» saylarina dusmur.
     ================================================================ */
  var MS = null;
  function mqDate(d) { var p = String(d || "").split("-"); return p.length === 3 ? p[2] + "." + p[1] : ""; }
  function loadMesq() {
    var box = $("msqBox");
    if (!box) return;
    sb.rpc("rpc_student_mesq_list", { p_token: TOKEN }).then(function (l) {
      if (!$("msqBox")) return;
      l = l || [];
      if (!l.length) { box.innerHTML = ""; return; }
      //  test tapsirigi yoxdursa «Tapşırıq yoxdur — gözlə» mesqle ziddiyyet olardi
      var ae = $("asgEmpty");
      if (ae && l.some(function (x) { return !x.done; })) {
        ae.innerHTML = '<div class="empty"><b>Test tapşırığı yoxdur</b>Yuxarıdakı məşqi işlə.</div>';
      }
      box.innerHTML = '<h2 id="msqH">Dərs məşqi</h2><div class="card pad0">' + l.map(function (x) {
        var n = Number(x.n) || 0, a = Number(x.answered) || 0, ok = Number(x.correct) || 0;
        return '<button class="test asg mqrow' + (x.done ? " done" : "") + '" data-mq="' + esc(x.id) + '">' +
          '<div class="ic">' + ic(x.done ? "check" : "pen") + "</div>" +
          '<div class="g"><b><span class="mqtag">məşq</span>' + esc(x.lesson || "") + (x.personal ? '<span class="solo">sənə</span>' : "") + "</b><i>" +
            "<span>" + esc(x.subject || "Məşq") + "</span><span>·</span>" +
            "<span>" + (x.done ? "bitib · " + n + " sual" : (a ? a + " / " + n + " sual" : n + " sual")) + "</span>" +
            (!x.done && x.due ? "<span>·</span><span>son tarix " + esc(mqDate(x.due)) + "</span>" : "") +
          "</i>" +
          (!a && !x.done ? '<i class="mqhint">Hər cavabdan sonra düzünü görəcəksən</i>' : "") +
          (a && !x.done ? '<span class="mqbar"><i style="width:' + Math.round(a * 100 / Math.max(1, n)) + '%"></i></span>' : "") +
          "</div>" +
          (a ? '<span class="best ' + pctCls(ok * 100 / a) + '">' + Math.round(ok * 100 / a) + "%</span>" : "") +
          '<span class="arrow">' + ic("right") + "</span></button>";
      }).join("") + "</div>";
      Array.prototype.forEach.call(box.querySelectorAll("[data-mq]"), function (b) {
        b.addEventListener("click", function () { screenMesq(b.getAttribute("data-mq")); });
      });
    }).catch(function () { if ($("msqBox")) $("msqBox").innerHTML = ""; });
  }
  function screenMesq(id) {
    markScreen(false);
    topTitle.textContent = "Dərs məşqi";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_student_mesq_next", { p_token: TOKEN, p_id: id }).then(function (d) {
      MS = { id: id, d: d };
      if (d.done) mesqDone(d.n, d.correct); else drawMesq();
    }).catch(function (e) { errScreen(e, function () { screenMesq(id); }); });
  }
  //  zolaq - cavablanan sual sayi; sayğac - indiki sualin nomresi (cavabdan sonra deyismir)
  function mesqHead(d, answered, pos) {
    var n = Number(d.n) || 0;
    return '<div class="adhead"><b>' + esc(d.lesson || "") + "</b><span>Dərs məşqi" + (d.subject ? " · " + esc(d.subject) : "") + "</span></div>" +
      '<div class="prog adprog mqprog"><div class="bar"><i style="width:' + Math.round(answered * 100 / Math.max(1, n)) + '%"></i></div>' +
        '<span class="cnt">' + Math.min(n, pos) + " / " + n + "</span></div>";
  }
  function mesqDone(n, ok) {
    n = Number(n) || 0; ok = Number(ok) || 0;
    var p = n ? Math.round(ok * 100 / n) : 0;
    show('<div class="card mqdone" style="text-align:center">' +
      "<h1>Məşq bitdi " + (p >= 80 ? "🎉" : "👍") + "</h1>" +
      '<p class="mqres"><b>' + ok + " / " + n + "</b> düz · " + p + "%</p>" +
      //  01.12 (A6): bir nece sualdan «dersi menimsemisen» hokmu verilmir - yalniz bu mesq haqqinda
      '<p class="note">' + (p >= 80 ? "Əla! Bu məşqi yaxşı işlədin." : "Səhv etdiyin suallara izahda bax — növbəti dəfə daha yaxşı olacaq.") +
        " Nəticəni müəllimin görür.</p>" +
      '<button class="btn go wide" id="btnMqHome" style="margin-top:12px">Tapşırıqlara qayıt</button></div>');
    on("btnMqHome", "click", screenTests);
  }
  function drawMesq() {
    var d = MS.d, q = d.question || {};
    var multi = q.kind === "multi";
    show(
      mesqHead(d, Number(d.answered) || 0, Number(d.pos) || 1) +
      '<div class="q"><div class="body">' + qt(q.body || "") + "</div></div>" +
      fig(q.media_url) +
      (q.kind === "text"
        ? '<div class="opts"><input id="mans" class="tans" maxlength="120" autocomplete="off" placeholder="Cavabı yaz"></div>'
        : '<div class="opts" id="mopts">' + (q.options || []).map(function (o, k) {
            return '<button class="opt" data-o="' + esc(o.id) + '">' +
              '<span class="k">' + "ABCDEF".charAt(k) + "</span>" +
              '<span class="t">' + qt(o.body) + "</span></button>";
          }).join("") + "</div>") +
      (multi ? '<p class="note">Bir neçə düz cavab ola bilər — seçib «Cavabla» bas.</p>' : "") +
      ((multi || q.kind === "text") ? '<button class="btn go wide" id="btnMAns">Cavabla</button>' : "") +
      '<div id="mFb"></div>'
    );
    function send(ids, txt) {
      if (busy) return;
      busy = true;
      Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (x) { x.disabled = true; });
      var ba = $("btnMAns"); if (ba) ba.disabled = true;
      sb.rpc("rpc_student_mesq_answer", {
        p_token: TOKEN, p_id: MS.id, p_question_id: q.id,
        p_option_ids: ids && ids.length ? ids : null, p_text: txt || null
      }).then(function (r) {
        busy = false;
        (ids || []).forEach(function (id) {
          var b = main.querySelector('[data-o="' + id + '"]');
          if (b) b.classList.add(r.correct ? "right" : "wrong");
        });
        var prog = main.querySelector(".mqprog");
        if (prog) {
          var tmp = document.createElement("div");
          tmp.innerHTML = mesqHead(d, Number(r.answered) || 0, Number(d.pos) || 1);
          prog.replaceWith(tmp.children[1]);
        }
        $("mFb").innerHTML =
          '<div class="' + (r.correct ? "ok" : "warn") + '">' + ic(r.correct ? "check" : "info") +
            "<span>" + (r.correct ? "<b>Düzdür!</b>" : "<b>Səhvdir.</b>") +
            (r.explanation ? "<br><i>" + qt(r.explanation) + "</i>" : "") + "</span></div>" +
          '<div class="row" style="margin-top:10px">' +
            '<button class="btn go" id="btnMNext" style="flex:1">' + (r.done ? "Nəticəyə bax" : "Növbəti sual") + "</button>" +
            '<button class="btn" id="btnMOut">Sonra davam et</button></div>';
        on("btnMNext", "click", function () {
          if (r.done) mesqDone(r.n, r.ok); else screenMesq(MS.id);
        });
        on("btnMOut", "click", screenTests);
        var nx = $("btnMNext"); if (nx && nx.scrollIntoView) nx.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }).catch(function (e) {
        busy = false;
        Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (x) { x.disabled = false; });
        if ($("btnMAns")) $("btnMAns").disabled = false;
        $("mFb").innerHTML = msg("err", fail(e)) +
          '<button class="btn wide" id="btnMNext" style="margin-top:8px">Növbəti sual</button>';
        on("btnMNext", "click", function () { screenMesq(MS.id); });
      });
    }
    Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (b) {
      b.addEventListener("click", function () {
        if (busy) return;
        if (multi) { b.classList.toggle("sel"); return; }
        b.classList.add("sel");
        send([b.getAttribute("data-o")], null);
      });
    });
    on("btnMAns", "click", function () {
      if (q.kind === "text") {
        var v = ($("mans") || {}).value || "";
        if (!v.trim()) { $("mFb").innerHTML = msg("warn", "Əvvəl cavabı yaz."); return; }
        send(null, v.trim());
      } else {
        var ids = Array.prototype.map.call(main.querySelectorAll("[data-o].sel"), function (x) { return x.getAttribute("data-o"); });
        if (!ids.length) { $("mFb").innerHTML = msg("warn", "Əvvəl variant seç."); return; }
        send(ids, null);
      }
    });
  }

  /* ================================================================
     944: FERDI OYRENME SINAGI (kesrler) - yalniz pilot sagirde gorunur.
     Ilkin yoxlama -> bacariq-bacariq netice -> (izah) -> mesq (ipucu
     SERVERDEN, kömək serverde qeyd olunur) -> N gun sonra gecikmis
     yoxlama -> A5 v2 sozleri.  Yoxlamada duz/sehv GOSTERILMIR.
     Duz cavab brauzere yalniz mesq cavabindan SONRA gelir.
     ================================================================ */
  var FR = null;    // rpc_ferdi_state
  var FRS = null;   // aciq oturum (rpc_ferdi_next cavabi)
  var FRX = {};     // ekran: {sel, idk, sure, extra}
  function frDate(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var ay = ["yanvar","fevral","mart","aprel","may","iyun","iyul","avqust","sentyabr","oktyabr","noyabr","dekabr"];
    //  948: tarix Baki vaxti ile (UTC+4, yay vaxti yoxdur) - yoxlama gunun 00:00-da acilir, basqa zonali
    //  brauzerde (meselen UTC) bir gun evvel gorunurdu
    d = new Date(d.getTime() + 4 * 3600 * 1000);
    return d.getUTCDate() + " " + ay[d.getUTCMonth()];
  }
  function frSk(bac) {
    return ((FR && FR.skills) || []).filter(function (k) { return k.bac === bac; })[0] || { bac: bac, ad: "" };
  }
  function frEsas() { return ((FR && FR.skills) || []).filter(function (k) { return k.rol === "esas"; }); }
  function frL5(l5) {
    l5 = l5 || {};
    var n = Number(l5.n) || 0, ok = Number(l5.ok) || 0, km = Number(l5.komeksiz) || 0;
    if (!n) return "";
    return "Son " + n + " cavab: " + ok + " düz" +
      (ok ? ", " + (km ? km + "-" + frSayS(km) + " köməksiz" : "hamısı köməklə") : "");
  }
  //  say sekilcisi (muellim sayS ile eyni): 1-i, 2-si, 3-ü, 4-ü, 5-i, 6-sı, 7-si, 8-i, 9-u, 10-u
  function frSayS(n) {
    var s = { 1: "i", 2: "si", 3: "ü", 4: "ü", 5: "i", 6: "sı", 7: "si", 8: "i", 9: "u", 0: "u" };
    if (n === 20 || n === 50) return "si";
    if (n === 40 || n === 60 || n === 90) return "ı";
    if (n === 70 || n === 80) return "i";
    return s[n % 10];
  }
  function frDots(l5) {
    var d = (l5 && l5.dots) || [];
    if (!d.length) return "";
    return '<span class="fr-dots" aria-hidden="true">' + d.map(function (x) {
      return x === "d" ? "●" : x === "k" ? "◐" : "○";
    }).join("") + "</span> ";
  }
  //  Gecikmis yoxlama hokmu (A5 v2) -> [soz, etiket, sinif]
  function frHokm(x) {
    var ok = Number(x.ok) || 0, n = Number(x.n) || 0, ok3 = x.ok3 != null ? Number(x.ok3) : ok;
    switch (x.hokm) {
      case "kecdi_3": return ["Gecikmiş yoxlamanı keçdi · 3/3, köməksiz", "keçdi", "ok"];
      case "kecdi_4": return ["Gecikmiş yoxlamanı keçdi · 3/4, köməksiz", "keçdi", "ok"];
      case "yeniden": return ["Yenidən məşq · " + ok + "/" + n, "yenidən", "warn"];
      case "aydin_deyil": return ["Nəticə aydın deyil · " + ok3 + "/3 — yenidən məşq tövsiyə olunur", "yenidən", "warn"];
      case "cetin": return ["Çətinlik var · " + ok3 + "/3", "çətinlik", "warn"];
    }
    return ["", "", ""];
  }
  function frRow(b, i, right) {
    return '<div class="fr-row"><div><b>' + esc(b) + "</b>" + (i ? "<i>" + i + "</i>" : "") + "</div>" + (right || "") + "</div>";
  }
  function frTag(t, cls) { return t ? '<span class="fr-tag ' + (cls || "") + '">' + esc(t) + "</span>" : ""; }

  //  Novbeti addim (946-dan SERVERDEN, app.ferdi_state.next - valideyn karti da eynisini gosterir):
  //  aciq oturum -> ilkin -> gecikmis -> on sert mesqi -> on sertde bosluq cixan / yoxlamani baslatmis esas bacariq -> sira
  function frNext() {
    if (!FR || !FR.on || !FR.next) return null;
    var n = FR.next, k = n.bac ? frSk(n.bac) : null;
    if (n.davam) {
      return { t: n.kind === "mesq" && k ? "Məşqə davam et — " + k.ad : "Yoxlamanı davam et",
               f: function () { frStart(n.kind, n.bac); } };
    }
    if (n.kind === "ilk") return { t: "Başla", f: function () { frStart("ilk"); } };
    if (n.kind === "gec") return { t: "Yoxla", f: function () { frStart("gec"); } };
    if (!k) return null;
    if (n.kind === "onsert") return { t: k.ad + ": əvvəl ön şərti yoxlayaq", f: function () { frStart("onsert", k.bac); }, k: k, on: true };
    if (k.rol === "onsert") return { t: k.ad + " — məşq et", f: function () { frMesq(k.bac); } };
    return { t: "Məşqə başla — " + k.ad, f: function () { frMesq(k.bac); }, k: k };
  }

  function loadFerdi() {
    var box = $("ferBox");
    if (!box) return;
    sb.rpc("rpc_ferdi_state", { p_token: TOKEN }).then(function (st) {
      if (!$("ferBox")) return;
      FR = st;
      if (!st || !st.on) { box.innerHTML = ""; return; }
      var es = frEsas(), s = st.session, nx = frNext(), line = "", btn = nx ? nx.t : "";
      var hamisi = es.length && es.every(function (k) { return k.phase === "kecdi"; });
      if (s && s.kind === "mesq") {
        var k = frSk(s.bac);
        line = "Məşq: " + esc(k.ad) + (k.last5 && k.last5.n ? " · " + esc(frL5(k.last5)) : "");
        btn = "Davam et";
      } else if (s) {
        line = (s.kind === "gec" ? "Gecikmiş yoxlama" : s.kind === "onsert" ? "Ön şərt yoxlaması" : "Yoxlama") +
          " yarımçıqdır · " + (Number(s.pos) || 0) + " / " + (Number(s.n) || 0);
        btn = "Davam et";
      } else if (!st.ilk_bitib) {
        //  01.01: dersde 1-3 esas bacariq, her birine 3 sual - «9» berkidilmis idi
        var nq = 3 * (es.length || 3);
        line = "Özünü yoxla · " + nq + " sual, təxminən " + Math.max(5, Math.round(nq * 10 / 9)) + " dəqiqə";
      } else if (st.gec_hazir) {
        line = "Yoxlama vaxtıdır · yeni suallar, köməksiz";
      } else if (hamisi) {
        //  7 gun sonra kart gizlenir
        if (st.last && st.last.at && Date.now() - new Date(st.last.at).getTime() > 7 * 864e5) { box.innerHTML = ""; return; }
        //  955: ders basliqda yazilir (st.ad) - «Kəsrlər:» bərkidilmiş idi, cox dersli axinda yanlis olardi
        line = es.length + " bacarıq gecikmiş yoxlamanı keçdi ✓";
      } else if (nx) {
        var kk = nx.k;
        line = kk ? "Məşq: " + esc(kk.ad) + (kk.last5 && kk.last5.n ? " · " + esc(frL5(kk.last5)) : "") : "";
        if (!kk) line = esc(nx.t);
        btn = nx.on ? "Ön şərti yoxla" : "Davam et";
      } else if (st.due) {
        line = "Növbəti yoxlama: <b>" + esc(frDate(st.due)) + "</b>";
      } else {
        line = "Məşq bitdi — yeni yoxlama sualı yoxdur.";
      }
      box.innerHTML = '<h2 id="frH">' + esc(st.ad || "Özünü yoxla") + "</h2>" +
        '<div class="card fr-card"><p class="fr-sub"' + (nx && btn ? "" : ' style="margin:0"') + ">" + line + "</p>" +
        (nx && btn ? '<button class="btn go wide" id="btnFr">' + esc(btn) + "</button>" : "") + "</div>";
      on("btnFr", "click", function () { nx.f(); });
    }).catch(function () { if ($("ferBox")) $("ferBox").innerHTML = ""; });
  }

  function frBusy() { show('<div class="card"><div class="skel">Yüklənir…</div></div>'); }
  function frTitle(t) { markScreen(false); topTitle.textContent = t || (FR && FR.ad) || "Özünü yoxla"; }
  function frRefresh() {
    return sb.rpc("rpc_ferdi_state", { p_token: TOKEN }).then(function (st) { FR = st; return st; });
  }
  function frStart(kind, bac) {
    frTitle();
    frBusy();
    frRefresh().then(function () {
      return sb.rpc("rpc_ferdi_start", { p_token: TOKEN, p_kind: kind, p_bac: bac || null });
    }).then(function (s) {
      if (s && s.done && s.result) { frResult(s.result); return; }
      FRS = s; FRX = {};
      frDraw();
    }).catch(function (e) { errScreen(e, function () { frStart(kind, bac); }); });
  }
  //  Mesqden evvel izah (bir defe, bu cihazda): izah yoxdursa birbase mesq
  function frMesq(bac) {
    var k = frSk(bac), key = "b10_fr_izah_" + (ME ? ME.id : "") + "_" + bac, seen = false;
    try { seen = localStorage.getItem(key) === "1"; } catch (e) {}
    if (!k.izah || seen) { frStart("mesq", bac); return; }
    frTitle();
    frBusy();
    sb.rpc("rpc_ferdi_izah", { p_token: TOKEN, p_bac: bac }).then(function (z) {
      if (!z || !z.izah) { frStart("mesq", bac); return; }
      try { localStorage.setItem(key, "1"); } catch (e) {}
      show('<p class="fr-step">Qısa izah</p>' +
        '<div class="card"><p class="fr-ttl">' + esc(z.ad) + "</p>" +
          '<p class="fr-txt">' + qt(z.izah) + "</p>" +
          (z.numune ? '<div class="fr-num"><b>Nümunə.</b> ' + qt(z.numune) + "</div>" : "") +
        "</div>" +
        '<button class="btn go wide" id="btnFrGo">Məşqə keç</button>');
      on("btnFrGo", "click", function () { frStart("mesq", bac); });
    }).catch(function () { frStart("mesq", bac); });
  }

  function frStepText() {
    var s = FRS, q = s.question || {}, n = Number(s.n) || 0, pos = (Number(s.pos) || 0) + 1;
    if (s.kind === "ilk") return "İlkin yoxlama · " + pos + " / " + n;
    if (s.kind === "gec") return "Gecikmiş yoxlama · " + esc(frSk(q.bac).ad) + " · " + pos + " / " + n;
    if (s.kind === "onsert") return "Ön şərt yoxlaması · " + esc(frSk(q.bac).ad) + " · " + pos + " / " + n;
    return "Məşq · " + esc(s.bac_ad || frSk(s.bac).ad);
  }
  function frDraw() {
    var s = FRS;
    if (!s) return;
    if (s.done || !s.question) {
      if (s.result) frResult(s.result); else screenTests();
      return;
    }
    if (s.kind === "mesq") { frDrawMesq(); return; }
    var q = s.question, last = (Number(s.pos) || 0) + 1 >= (Number(s.n) || 0);
    FRX = { extra: FRX.extra };
    show('<p class="fr-step">' + frStepText() + "</p>" +
      (FRX.extra ? '<p class="fr-note">Bir sual əlavə — nəticə dəqiq olsun.</p>' : "") +
      '<div class="q"><div class="body">' + qt(q.body || "") + "</div></div>" + fig(q.media_url) +
      '<div class="opts" id="frO">' + (q.options || []).map(function (o, k) {
        return '<button class="opt" data-fo="' + esc(o.id) + '"><span class="k">' + "ABCDEF".charAt(k) + "</span>" +
          '<span class="t">' + qt(o.body) + "</span></button>";
      }).join("") +
        '<button class="opt fr-idk" data-fo=""><span class="k">?</span><span class="t">Bilmirəm</span></button></div>' +
      '<label class="fr-sure"><input type="checkbox" id="frSure"> Əmin deyiləm</label>' +
      '<button class="btn go wide" id="btnFrN" disabled>' + (last ? "Bitir" : "Növbəti") + "</button>" +
      '<p class="fr-note">Yoxlamada kömək yoxdur — ' + (s.kind === "ilk" ? "düz cavablar sonda göstərilir." : "nəticə sonda göstərilir.") + "</p>" +
      '<div id="frFb"></div>');
    Array.prototype.forEach.call(main.querySelectorAll("[data-fo]"), function (b) {
      b.addEventListener("click", function () {
        if (busy) return;
        Array.prototype.forEach.call(main.querySelectorAll("[data-fo]"), function (x) { x.classList.toggle("sel", x === b); });
        FRX.sel = b.getAttribute("data-fo");
        FRX.picked = true;
        var sure = $("frSure");
        if (sure) { sure.disabled = FRX.sel === ""; if (FRX.sel === "") sure.checked = false; }
        $("btnFrN").disabled = false;
      });
    });
    on("btnFrN", "click", function () {
      if (busy || !FRX.picked) return;
      busy = true;
      $("btnFrN").disabled = true;
      var n0 = Number(s.n) || 0;
      sb.rpc("rpc_ferdi_answer", {
        p_token: TOKEN, p_session: s.id, p_question: q.id, p_option: FRX.sel || null,
        p_sure: !($("frSure") && $("frSure").checked)
      }).then(function (r) {
        busy = false;
        if (r.done) { frResult(r.result); return; }
        FRX.extra = s.kind === "gec" && Number(r.n) > n0;
        return sb.rpc("rpc_ferdi_next", { p_token: TOKEN, p_session: s.id }).then(function (x) { FRS = x; frDraw(); });
      }).catch(function (e) {
        busy = false;
        $("btnFrN").disabled = false;
        $("frFb").innerHTML = msg("err", fail(e));
      });
    });
  }

  function frDrawMesq() {
    var s = FRS, q = s.question || {}, hints = s.hints || [], hmax = Number(s.hint_max) || 0;
    var l5 = s.last5 || {};
    show('<p class="fr-step">' + frStepText() + "</p>" +
      '<p class="fr-note" id="frL5">' + (l5.n ? frDots(l5) + esc(frL5(l5)) : "Hər cavabdan sonra düzünü və izahını görəcəksən.") + "</p>" +
      '<div class="q"><div class="body">' + qt(q.body || "") + "</div></div>" + fig(q.media_url) +
      '<div id="frH">' + hints.map(function (h, i) {
        return '<div class="fr-hint"><b>İpucu ' + (i + 1) + ".</b> " + qt(h) + "</div>";
      }).join("") + "</div>" +
      '<div class="opts" id="frO">' + (q.options || []).map(function (o, k) {
        return '<button class="opt" data-fo="' + esc(o.id) + '"><span class="k">' + "ABCDEF".charAt(k) + "</span>" +
          '<span class="t">' + qt(o.body) + "</span></button>";
      }).join("") + "</div>" +
      (hmax && hints.length < hmax
        ? '<button class="fr-lnk" id="btnFrHint">' + (hints.length ? "İkinci ipucu" : "İpucu") + "</button>" : "") +
      '<div id="frFb"></div>');
    on("btnFrHint", "click", function () {
      if (busy) return;
      busy = true;
      sb.rpc("rpc_ferdi_hint", { p_token: TOKEN, p_session: s.id }).then(function (h) {
        busy = false;
        FRS.hints = h.hints || [];
        FRS.hint_max = h.hint_max;
        frDrawMesq();
      }).catch(function (e) { busy = false; $("frFb").innerHTML = msg("err", fail(e)); });
    });
    Array.prototype.forEach.call(main.querySelectorAll("[data-fo]"), function (b) {
      b.addEventListener("click", function () {
        if (busy) return;
        busy = true;
        Array.prototype.forEach.call(main.querySelectorAll("[data-fo]"), function (x) { x.disabled = true; });
        b.classList.add("sel");
        var hb = $("btnFrHint"); if (hb) hb.remove();
        sb.rpc("rpc_ferdi_answer", { p_token: TOKEN, p_session: s.id, p_question: q.id, p_option: b.getAttribute("data-fo") })
          .then(function (r) {
            busy = false;
            b.classList.add(r.correct ? "right" : "wrong");
            (r.duz || []).forEach(function (id) {
              var x = main.querySelector('[data-fo="' + id + '"]');
              if (x) x.classList.add("right");
            });
            if ($("frL5")) $("frL5").innerHTML = frDots(r.last5) + esc(frL5(r.last5));
            var pause = !r.ugur && Number(r.answered) > 0 && Number(r.answered) % 10 === 0;
            $("frFb").innerHTML =
              '<div class="' + (r.correct ? "ok" : "warn") + '">' + ic(r.correct ? "check" : "info") +
                "<span>" + (r.correct ? "<b>Düzdür!</b>" : "<b>Səhvdir.</b>") +
                (r.explanation ? "<br><i>" + qt(r.explanation) + "</i>" : "") + "</span></div>" +
              (r.ugur ? '<div class="ok" style="margin-top:8px">' + ic("check") + "<span><b>Məşqdə uğurlu.</b> " +
                  (r.due ? "Növbəti yoxlama: " + esc(frDate(r.due)) + " — yeni suallarla, köməksiz." : "") + "</span></div>" : "") +
              '<button class="btn go wide" id="btnFrNx" style="margin-top:10px">' + (r.ugur ? "Nəticəyə bax" : "Növbəti") + "</button>";
            on("btnFrNx", "click", function () {
              if (r.ugur) { frMesqDone(s.bac); return; }
              if (pause) { frPause(s); return; }
              frNextQ(s);
            });
            var nx = $("btnFrNx"); if (nx && nx.scrollIntoView) nx.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }).catch(function (e) {
            busy = false;
            Array.prototype.forEach.call(main.querySelectorAll("[data-fo]"), function (x) { x.disabled = false; });
            b.classList.remove("sel");
            $("frFb").innerHTML = msg("err", fail(e));
          });
      });
    });
  }
  function frNextQ(s) {
    frBusy();
    sb.rpc("rpc_ferdi_next", { p_token: TOKEN, p_session: s.id }).then(function (x) { FRS = x; frDraw(); })
      .catch(function (e) { errScreen(e, function () { frNextQ(s); }); });
  }
  //  10 sualdan sonra fasile teklifi - kilid YOX
  function frPause(s) {
    show('<div class="card"><p class="fr-ttl">10 sual həll etdin</p>' +
      '<p class="fr-sub">Fasilə vermək istəyirsən? Məşq yadda qalır, sonra buradan davam edərsən.</p>' +
      '<button class="btn go wide" id="btnFrGo">Davam et</button>' +
      '<button class="fr-lnk" id="btnFrOut">Sonra davam edərəm</button></div>');
    on("btnFrGo", "click", function () { frNextQ(s); });
    on("btnFrOut", "click", screenTests);
  }

  //  E5: mesq neticesi - yalniz dayanma serti kecen «uğurlu»
  function frMesqDone(bac) {
    frBusy();
    frRefresh().then(function () {
      var k0 = frSk(bac), rows = "";
      if (k0.rol === "onsert") rows += frRow(k0.ad, "Ön şərt · məşqdə uğurlu", frTag("uğurlu", "ok"));
      frEsas().forEach(function (k) {
        if (k.phase === "gozle" && k.result === "mesq_ok") {
          rows += frRow(k.ad, esc(frL5(k.detail && k.detail.last5)) + (k.due ? " · növbəti yoxlama: " + esc(frDate(k.due)) : ""),
                        frTag("məşqdə uğurlu", "ok"));
        } else if (k.phase === "mesq" && k.result === "mesq_sual_yox") {
          rows += frRow(k.ad, "Məşq sualı qalmayıb", frTag("məşqdə"));
        } else if (k.phase === "mesq") {
          rows += frRow(k.ad, "Məşq davam edir" + (k.last5 && k.last5.n ? " · " + esc(frL5(k.last5)) : ""), frTag("məşqdə"));
        }
      });
      var nx = frNext();
      show('<p class="fr-ttl">Məşq</p><div class="card">' + rows + "</div>" +
        (FR.due ? '<p class="fr-sub">Növbəti yoxlama: <b>' + esc(frDate(FR.due)) + "</b> — yeni suallarla, köməksiz.</p>" : "") +
        '<button class="btn go wide" id="btnFrGo">' + esc(nx ? nx.t : "Ana səhifəyə") + "</button>");
      on("btnFrGo", "click", function () { if (nx) nx.f(); else screenTests(); });
    }).catch(function (e) { errScreen(e, function () { frMesqDone(bac); }); });
  }

  //  E2 / E7 / E8: yoxlama neticesi
  function frResult(res) {
    frBusy();
    frRefresh().then(function () {
      res = res || {};
      var rows = "", sk = res.skills || [], h = "", extra = "";
      if (res.kind === "ilk") {
        h = '<p class="fr-ttl">İlkin yoxlama</p><p class="fr-sub">Bu, hökm deyil — hər bacarığa 3 sual idi.</p>';
        sk.forEach(function (x) {
          var ed = Number(x.emin_deyil) || 0;
          rows += frRow(x.ad, ed ? ed + " düz cavabda əmin deyildin" : "", '<span class="fr-sc">' + x.ok + " / " + x.n + "</span>");
        });
        var bax = res.baxis || [];
        if (bax.length) {
          extra = '<details class="fr-bax"><summary>Cavablara bax</summary>' + bax.map(function (b, i) {
            return '<div class="fr-bq"><p><b>' + (i + 1) + ".</b> " + qt(b.body) + "</p>" + (b.options || []).map(function (o) {
              return '<div class="fr-bo' + (o.duz ? " duz" : o.secdi ? " sehv" : "") + '">' + qt(o.body) +
                (o.duz ? " ✓" : o.secdi ? " — sənin cavabın" : "") + "</div>";
            }).join("") + (b.ok === null || (b.options || []).every(function (o) { return !o.secdi; }) ? '<i class="fr-note">«Bilmirəm» seçdin</i>' : "") +
            "</div>";
          }).join("") + "</details>";
        }
      } else if (res.kind === "gec") {
        h = '<p class="fr-ttl">Gecikmiş yoxlama · ' + esc(frDate(res.at)) + '</p><p class="fr-sub">Yeni suallar, köməksiz.</p>';
        sk.forEach(function (x) {
          var w = frHokm(x), ed = Number(x.emin_deyil) || 0;
          rows += frRow(x.ad, esc(w[0]) + (ed ? " · " + ed + " düz cavabda əmin deyildin" : ""), frTag(w[1], w[2]));
        });
        (res.sual_yox || []).forEach(function (b) {
          rows += frRow(frSk(b).ad, "Yeni yoxlama sualı yoxdur — hökm verilmir", "");
        });
      } else if (res.kind === "mesq") {
        //  946: bu bacarigin mesq suallari qurtarib - ilisme yox, novbeti addima kecilir
        h = '<p class="fr-ttl">Məşq</p>';
        rows += frRow(frSk(res.bac).ad, "Bu bacarıq üçün yeni məşq sualı qalmayıb — növbəti addıma keçək" +
                      (res.last5 && res.last5.n ? " · " + esc(frL5(res.last5)) : ""), frTag("sual qalmayıb"));
      } else {
        h = '<p class="fr-ttl">Ön şərt yoxlaması</p>';
        sk.forEach(function (x) {
          var tam = x.ok === x.n;
          rows += frRow(x.ad, tam ? "Bu yoxlamada " + x.ok + "/" + x.n + " — bu ön şərt yerindədir"
                                   : "Boşluq ola bilər · " + x.ok + "/" + x.n + " — əvvəl onu məşq edək",
                        '<span class="fr-sc">' + x.ok + " / " + x.n + "</span>");
        });
        //  946: yoxlanacaq on sert / sual qalmayib - ilisme yox, novbeti addim esas mesqdir
        if (!sk.length) rows += frRow(frSk(res.bac).ad, "Ön şərtlər artıq yoxlanıb — yeni yoxlama lazım deyil", "");
      }
      var nx = frNext(), alt = "";
      if (res.kind === "ilk" && nx && nx.on) {
        alt = '<button class="fr-lnk" id="btnFrAlt">Birbaşa məşqə keç</button>';
      }
      if (res.kind === "ilk" && !nx) {
        if (FR.due) extra = '<p class="fr-sub">Gecikmiş yoxlama: <b>' + esc(frDate(FR.due)) + "</b> — yeni suallarla.</p>" + extra;
        alt = '<button class="fr-lnk" id="btnFrMore">Yenə də məşq et</button>';
      }
      show(h + '<div class="card">' + rows + "</div>" +
        '<button class="btn go wide" id="btnFrGo">' + esc(nx ? nx.t : "Bitir") + "</button>" + alt + extra);
      on("btnFrGo", "click", function () { if (nx) nx.f(); else screenTests(); });
      on("btnFrAlt", "click", function () { frMesq(nx.k.bac); });
      on("btnFrMore", "click", function () { var e0 = frEsas()[0]; if (e0) frMesq(e0.bac); });
    }).catch(function (e) { errScreen(e, function () { frResult(res); }); });
  }

  var MQ = null;   // mesq veziyyeti
  function screenMistakes(tid, tname) {
    markScreen(false);
    //  ust zolaq dardir - uzun movzu adi kesilirdi; ad ekranda onsuz da var
    topTitle.textContent = "Səhv dəftəri";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    //  210: movzu verilibse yalniz ondan UC sual - yigcam, bitirile bilen
    //  216: server hele kohne (tek parametrli) imzada ola biler - o halda
    //  PostgREST «funksiya tapilmadi» deyir.  Sagird ilisib qalmasin deye
    //  kohne cagirisa qayidiriq; movzu suzgeci olmur, mesq isleyir.
    sb.rpc("rpc_student_mistakes", {
      p_token: TOKEN, p_topic: tid || null, p_limit: tid ? 3 : 10
    }).catch(function (e) {
      //  xam mesaj + kod (fail() texniki mesaji usaq dilinde gizledir - 946)
      if (!/PGRST202|not find|does not exist/i.test(((e && e.message) || String(e)) + " " + (e && e.code || "") + " " +
                                                    (e && e.body && e.body.code || ""))) throw e;
      return sb.rpc("rpc_student_mistakes", { p_token: TOKEN });
    }).then(function (m) {
      MQ = { items: (m && m.items) || [], i: 0, ok: 0, bad: 0, tname: tname || "" };
      //  211: abunesiz hesabda server sual gondermir - sakit izah
      if (!MQ.items.length && m && m.paid === false) {
        show('<div class="card" style="text-align:center">' +
          "<h1>Məşq bağlıdır</h1>" +
          '<p class="note">Səhv dəftərindəki məşq müəlliminin abunəsi ilə açılır. ' +
            "Səhvlərin burada gözləyir — itmir.</p>" +
          '<button class="btn go wide" id="btnMHome" style="margin-top:12px">Testlərə qayıt</button></div>');
        on("btnMHome", "click", screenTests);
        return;
      }
      if (!MQ.items.length) { screenTests(); return; }
      drawMist();
    }).catch(function (e) { errScreen(e, function () { screenMistakes(tid, tname); }); });
  }
  function drawMist() {
    var q = MQ.items[MQ.i], n = MQ.items.length;
    if (!q) { drawMistDone(); return; }
    show(
      '<div class="prog"><div class="bar"><i style="width:' + Math.round(MQ.i * 100 / n) + '%"></i></div>' +
        '<span class="cnt">' + (MQ.i + 1) + " / " + n + "</span></div>" +
      (q.topic ? '<p class="note" style="margin:0 0 6px">' + esc(q.topic) +
        (q.status === "review" ? " · təkrar" : "") + "</p>" : "") +
      '<div class="q"><div class="body">' + qt(q.body) + "</div></div>" +
      fig(q.media_url) +
      '<div class="opts" id="opts">' +
        (q.options || []).map(function (o, k) {
          return '<button class="opt" data-o="' + esc(o.id) + '">' +
            '<span class="k">' + "ABCDEF".charAt(k) + "</span>" +
            '<span class="t">' + qt(o.body) + "</span></button>";
        }).join("") + "</div>" +
      '<div id="mFb"></div>'
    );
    Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (b) {
      b.addEventListener("click", function () {
        if (busy) return;
        busy = true;
        Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (x) { x.disabled = true; });
        b.classList.add("sel");
        sb.rpc("rpc_student_mistake_answer", {
          p_token: TOKEN, p_question_id: q.qid, p_option_id: b.getAttribute("data-o")
        }).then(function (r) {
          busy = false;
          if (r.correct) { MQ.ok++; b.classList.add("right"); } else { MQ.bad++; b.classList.add("wrong"); }
          $("mFb").innerHTML =
            '<div class="' + (r.correct ? "ok" : "warn") + '">' + ic(r.correct ? "check" : "info") +
              "<span>" + (r.correct
                ? (r.status === "closed" ? "Düzdür! Bu sual dəftərdən çıxdı. ✅" : "Düzdür! Bir həftə sonra bir də yoxlayacağıq.")
                : "Səhvdir. Sabah yenə gələcək — bu dəfə düşünüb cavabla.") +
              (r.explanation ? "<br><i>" + qt(r.explanation) + "</i>" : "") + "</span></div>" +
            '<button class="btn go wide" id="btnMNext" style="margin-top:10px">' +
              (MQ.i + 1 < n ? "Növbəti" : "Bitir") + "</button>";
          on("btnMNext", "click", function () { MQ.i++; drawMist(); });
        }).catch(function (e) {
          busy = false;
          Array.prototype.forEach.call(main.querySelectorAll("[data-o]"), function (x) { x.disabled = false; });
          b.classList.remove("sel");
          $("mFb").innerHTML = msg("err", fail(e));
        });
      });
    });
  }
  function drawMistDone() {
    //  210: movzu secilibse ve HAMISI duzdurse - ugur hissi.  941: «Mövzu təmizləndi» YOX -
    //  movzuda daha cox sual (ve defterde basqa sehvler) qala biler, duzler de bir hefteden
    //  sonra yeniden yoxlanir.  Yalniz bu mesqin sehvleri duzeldi.
    var temiz = MQ.tname && !MQ.bad && MQ.ok;
    show('<div class="card" style="text-align:center">' +
        "<h1>" + (temiz ? "Səhvlər düzəldi ✅" : "Məşq bitdi 🎯") + "</h1>" +
        (temiz ? '<p class="note" style="margin:0 0 4px">' + esc(MQ.tname) + "</p>" : "") +
        '<p class="note">' + MQ.ok + " düz · " + MQ.bad + " səhv. " +
          (MQ.bad ? "Səhvlər sabah yenə gələcək." : "Düz cavablar bir həftə sonra bir də yoxlanacaq.") + "</p>" +
        '<button class="btn go wide" id="btnMHome" style="margin-top:12px">Testlərə qayıt</button>' +
      "</div>");
    on("btnMHome", "click", screenTests);
  }

  function screenMyResults() {
    markScreen(false);
    topTitle.textContent = "Nəticələrim";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_student_my_results", { p_token: TOKEN }).then(function (rows) {
      rows = rows || [];
      //  ust zolaqda «Geri» var - ikinci "Testler" duymesi tekrar idi
      var h = "";
      if (!rows.length) {
        h += '<div class="card pad0"><div class="empty"><div class="ic">' +
          ic("doc") + "</div><b>Hələ nəticə yoxdur</b>" +
          "İlk testini işlə — burada görünəcək.</div></div>";
      } else {
        if (rows.length >= 2) {
          var bars = rows.slice(0, 12).slice().reverse();
          h += '<div class="card"><div class="dyn">' + bars.map(function (a) {
            var p = Math.max(6, Math.round(Number(a.percent) || 0));
            return '<i class="d' + pctCls(p).charAt(1) + '" style="height:' +
              p + '%"></i>';
          }).join("") + "</div>" +
          '<p class="note" style="margin:10px 0 0">Soldan sağa: köhnədən ' +
            "yeniyə. Yaşıl — əla, narıncı — orta, qırmızı — təkrar lazımdır.</p>" +
          "</div>" + '<div class="spacer"></div>';
        }
        //  il boyu 60 cehd - ilk 10 acıq, qalani "Daha N"
        var MCAP = 10;
        h += '<div class="card pad0" id="myrList">' + rows.map(function (a, i) {
          var p = Math.round(Number(a.percent) || 0);
          return '<div class="myr' + (i >= MCAP ? " hide" : "") + '"><div class="g"><b>' + esc(a.test) + "</b>" +
            "<i>" + dateAz(a.at) + " · " + a.score + " / " + a.max + "</i></div>" +
            '<span class="best ' + pctCls(p) + '">' + p + "%</span></div>";
        }).join("") +
        (rows.length > MCAP
          ? '<button class="morebtn" id="myrMore">Daha ' + (rows.length - MCAP) + " nəticə göstər</button>"
          : "") + "</div>";
      }
      show(h);
      on("myrMore", "click", function () {
        Array.prototype.forEach.call(document.querySelectorAll("#myrList .myr.hide"), function (x) {
          x.classList.remove("hide");
        });
        document.getElementById("myrMore").remove();
      });
    }).catch(function (e) { errScreen(e, screenMyResults); });
  }

  /* ---------------------------------------------------------- lovhe */
  function screenBoard(review) {
    markScreen(false);
    BACKFN = function () { screenResult(S.result, review); };
    topTitle.textContent = "Lövhə";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_leaderboard", { p_token: TOKEN, p_test_id: S.test.id })
      .then(function (rows) {
        //  ust zolaqda «Geri» var - ikinci duyme tekrar idi
        var h = '<div class="card tight">' +
            "<h1>" + esc(S.test ? S.test.title : "Lövhə") + "</h1>" +
            '<p class="muted" style="margin:6px 0 0">' +
              //  30.11: «şənbə qrupu qrupundan» - qrup adinin sonuna sekilci qosmuruq
              (CLS ? "Qrup: " + esc(CLS.name) + " · bu testi işləyənlər" : "Bu testi işləyənlər") + "</p></div>";
        //  6 neferden az yazibsa siralama yoxdur: kicik qrupda sonuncu
        //  olmaq kederlendirir (UX auditi).  Yalniz oz neticesi gorunur.
        var few = rows && rows.length > 0 && rows.length < 6;
        if (few) {
          rows = rows.filter(function (x) { return x.is_me; });
          h += '<p class="note" style="margin:0 0 8px">Sıralama 6 nəfərdən sonra açılır. Hələlik öz nəticən:</p>';
        }
        if (!rows || !rows.length) {
          h += '<div class="card pad0"><div class="empty"><div class="ic">' + ic("cup") +
               "</div><b>Lövhə boşdur</b>Bu testi hələ kimsə işləməyib.</div></div>";
        } else {
          h += '<div class="card pad0">' + rows.map(function (x) {
            return '<div class="lb' + (x.is_me ? " me" : "") + '">' +
              '<span class="rk">' + (few ? "•" : x.rank) + "</span>" +
              '<span class="nm">' + esc(x.name) +
                (x.tries > 1 ? ' <s>' + x.tries + " cəhd</s>" : "") + "</span>" +
              '<span class="pc">' + Math.round(x.percent) + "%</span></div>";
          }).join("") + "</div>";
        }
        show(h);

      })
      .catch(function (e) { errScreen(e, function () { screenBoard(review); }); });
  }

  /* ----------------------------------------------------------- boot */
  function logout(note) {
    //  Numuneye baxan ziyaretci ucun "cixis" = sayta qayitmaq.  Kod
    //  ekrani ona hec ne vermir - orada yazacaq kodu yoxdur.
    if (DEMO && !note) {
      //  Sessiya da bitir: ziyaretci sonra sagird/ unvanini acsa
      //  yeniden numunenin icinde tapilmasin.
      try { localStorage.removeItem(LS); } catch (e) {}
      location.href = "../";
      return;
    }
    //  910: bu cihazdaki bildiris abunesi silinsin (basqa usaq girerse ona gelmesin)
    if (TOKEN && window.B10Push) {
      var tkOut = TOKEN;
      window.B10Push.leave(function (ep) {
        return sb.rpc("rpc_push_unsubscribe", { p_token: tkOut, p_role: "student", p_endpoint: ep });
      });
    }
    TOKEN = null; ME = null; CLS = null; S = null; DEMO = false;
    try { localStorage.removeItem(LS); } catch (e) {}
    markDemo();
    screenLogin(note ? msg("warn", note) : "");
  }

  /*  Ust zolaqdaki duymenin adi: numunede «Nümunədən çıx» - basanda
      bil10.az-a qayidir.  Real sagirdde «Çıxış» olduğu kimi qalir.  */
  function markDemo() {
    if (!btnOut) return;
    btnOut.textContent = DEMO ? "Nümunədən çıx" : "Çıxış";
    btnOut.classList.toggle("demoout", DEMO);
  }

  /* Test yarimciq qalibsa cixis/senifelenme xeberdarliq verir.
     Yarimciq cehd serverde "in_progress" qalir ve geri qayidanda davam edir. */
  function testInProgress() {
    return !!(S && S.qs && S.qs.length && !S.done && !S.result);
  }

  btnOut.addEventListener("click", function () {
    if (testInProgress() &&
        !confirm("Test yarımçıqdır.\n\nÇıxsan cavabların göndərilməyəcək. " +
                 "Yenə də çıxmaq istəyirsən?")) return;
    logout();
  });

  window.addEventListener("beforeunload", function (e) {
    if (!testInProgress()) return;
    e.preventDefault();
    e.returnValue = "";
    return "";
  });

  /* Brauzerin "geri" duymesi: tetbiq hec bir sehife dəyişmir (SPA),
     ona gore brauzer tarixinde əlavə pilləmiz yoxdur - "geri" birbasa
     tetbiqden EVVELKI sehifeye (mes. bil10.az) aparirdi.  Netice
     ekranindan geri basanda butun tetbiqden cixmaq gozlənilməz idi.
     Həll: ev ekranindan (Testlər) uzaqlaşanda BİR defelik tarix
     pilləsi qururuq, "geri" o pilləni sındırıb yenidən Testlərə
     qayıdır - real sehifeden hec vaxt cixmir. */
  /*  Ust zolaqdaki «Geri» susmaya gore Testlere qaytarir.  Lovhe kimi
      ara ekranlar BACKFN ile "bir pille geri" (neticeye) teyin edir -
      ekran icinde ikinci «Geri» duymesi lazim olmur (UX yoxlamasi).  */
  var BACKFN = null;
  function markScreen(isHome) {
    BACKFN = null;
    //  Gorunen «Geri» duymesi: yalniz ev ekranindan uzaqda.  Istifadeci
    //  brauzer oxunu yox, sehifede duyme gozleyirdi - "hani geri duymesi?"
    if (btnBack) btnBack.classList.toggle("hide", isHome);
    if (isHome) { ON_HOME = true; return; }
    if (ON_HOME) {
      ON_HOME = false;
      history.pushState({ sagird: 1 }, "", location.href);
    }
  }

  window.addEventListener("popstate", function () {
    if (testInProgress() &&
        !confirm("Test yarımçıqdır.\n\nÇıxsan cavabların göndərilməyəcək. " +
                 "Yenə də çıxmaq istəyirsən?")) {
      history.pushState({ sagird: 1 }, "", location.href);   // "geri"ni ləğv et
      return;
    }
    ON_HOME = true;
    if (BACKFN) { var f = BACKFN; BACKFN = null; f(); return; }   // bir pille geri
    if (TOKEN) screenTests(); else screenLogin();
  });

  /* «Geri» duymesi brauzerin oxu ile EYNI yolu gedir (history.back ->
     popstate): tek kod yolu, tarix pillesi de duzgun sindirilir.  Test
     ortasinda eyni "yarimciq test" xeberdarligini verir. */
  if (btnBack) btnBack.addEventListener("click", function () {
    if (ON_HOME) return;
    history.back();
  });

  function boot() {
    if (!window.CFG || !window.CFG.SUPABASE_URL || !window.CFG.SUPABASE_ANON_KEY) {
      show(msg("err", "config.js doldurulmayıb."));
      return;
    }
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS) || "null"); } catch (e) {}
    if (saved && saved.t) {
      TOKEN = saved.t; ME = saved.m; CLS = saved.c; DEMO = saved.d === true;
      markDemo();
      screenTests();
    } else {
      screenLogin();
    }
  }

  /* Loqo klik = testler siyahisi (girissizse giris ekrani) */
  (function () {
    var mk = document.querySelector(".mark");
    /*  Loqo <a href="../">-dir.  Girisdeyken tetbiqin OZ evine (Testler)
        qaytarir - ona gore kecid legv olunur.  Evvel legv olunmurdu ve
        iki is eyni anda gedirdi: ekran deyisirdi, brauzer de sehifeni
        atmaga calisirdi.  Girissizse kecid oz isini gorur (sayta).  */
    function goHome(e) {
      if (S && S.attempt) { if (e) e.preventDefault(); return; }
      if (!TOKEN) return;             // kod ekrani: href sayta aparsin
      if (e) e.preventDefault();
      screenTests();
    }
    if (mk) { mk.style.cursor = "pointer"; mk.addEventListener("click", goHome); }
    if (topTitle) {
      topTitle.style.cursor = "pointer";
      topTitle.addEventListener("click", goHome);
    }
  })();

  boot();
})();
