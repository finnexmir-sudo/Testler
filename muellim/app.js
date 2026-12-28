/* =====================================================================
   Muellim / repetitor paneli
   Butun melumat Supabase-den gelir. Sagird kodlari, qrup kodlari ve
   yer limiti SERVERDE idare olunur - burada yalniz gosterilir.
   ===================================================================== */
(function () {
  "use strict";

  var main = document.getElementById("main");
  var RECOVERY = false;   // parol berpasi axini gedir
  var topWho = document.getElementById("topWho");
  var topTitle = document.getElementById("topTitle");
  var btnOut = document.getElementById("btnOut");

  /* Minimal xetli ikonlar. Emoji yerine SVG: her platformada eyni
     gorunur ve interfeysin tonu ciddi qalir. */
  var ICON = {
    gear:   '<path d="M3 5.5h8M14.5 5.5H16M3 13.5h2M8.5 13.5H16"/><circle cx="12.7" cy="5.5" r="1.7"/><circle cx="6.7" cy="13.5" r="1.7"/>',
    group:  '<circle cx="7.4" cy="7.4" r="2.3"/><path d="M3.4 15.1a4 4 0 0 1 8 0"/>' +
            '<path d="M12.4 6.1a2.3 2.3 0 0 1 0 4.5"/><path d="M13.4 12.3a4 4 0 0 1 2.2 2.8"/>',
    person: '<circle cx="9.5" cy="7" r="2.8"/><path d="M4.5 16a5 5 0 0 1 10 0"/>',
    plus:   '<path d="M9.5 4v11M4 9.5h11"/>',
    down:   '<path d="M5.5 7.5l4 4 4-4"/>',
    x:      '<path d="M5 5l9 9M14 5l-9 9"/>',
    clip:   '<rect x="4.5" y="3.5" width="10" height="13" rx="2"/>' +
            '<path d="M7.5 3.5V2.6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v.9"/>' +
            '<path d="M7 9.5l1.6 1.6L12 7.6"/>',
    copy:   '<rect x="6.5" y="6.5" width="8" height="8" rx="1.6"/>' +
            '<path d="M11.5 4.5H5a1.5 1.5 0 0 0-1.5 1.5v6.5"/>',
    send:   '<path d="M16 3 8.5 10.5"/><path d="M16 3l-4.8 13-2.7-5.5L3 7.8 16 3z"/>',
    refresh:'<path d="M15.5 8A6 6 0 0 0 4.8 5.4"/><path d="M4 3v3h3"/>' +
            '<path d="M3.5 11a6 6 0 0 0 10.7 2.6"/><path d="M15 16v-3h-3"/>',
    cal:    '<rect x="2.8" y="4.2" width="13.4" height="11.6" rx="2.2"/>' +
            '<path d="M2.8 8h13.4M6.5 2.4v3.4M12.5 2.4v3.4"/>',
    back:   '<path d="M11.5 4.5 6 10l5.5 5.5"/>',
    right:  '<path d="M7.5 4.5 13 10l-5.5 5.5"/>',
    warn:   '<path d="M9.5 3.2 2.8 15.2h13.4L9.5 3.2z"/><path d="M9.5 7.8v3.4"/>' +
            '<path d="M9.5 13.4h.01"/>',
    info:   '<circle cx="9.5" cy="9.5" r="6.8"/><path d="M9.5 9v3.6"/><path d="M9.5 6.6h.01"/>',
    check:  '<path d="M4 10l3.6 3.6L15 5.8"/>',
    gen:    '<path d="M9.5 3l1.5 3.8L14.8 8.3l-3.8 1.5L9.5 13.6 8 9.8 4.2 8.3 8 6.8 9.5 3z"/>' +
            '<path d="M15 12l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z"/>',
    key:    '<circle cx="6.5" cy="12.5" r="3"/><path d="M8.7 10.3 15.5 3.5"/>' +
            '<path d="M13 6l2 2"/>',
    chart:  '<path d="M3.5 15.5h12"/><rect x="5" y="9" width="2.6" height="4.5" rx=".7"/>' +
            '<rect x="9" y="5.5" width="2.6" height="8" rx=".7"/>' +
            '<rect x="13" y="11" width="2.6" height="2.5" rx=".7"/>',
    star:   '<path d="M9.5 3l1.9 3.9 4.3.6-3.1 3 .7 4.3-3.8-2-3.8 2 .7-4.3-3.1-3 ' +
            '4.3-.6L9.5 3z"/>',
    clock:  '<circle cx="9.5" cy="9.5" r="6.8"/><path d="M9.5 5.8v4l2.6 1.5"/>',
    lock:   '<rect x="4.2" y="8.4" width="10.6" height="7.4" rx="1.6"/><path d="M6.6 8.4V6.2a2.9 2.9 0 0 1 5.8 0v2.2"/>',
    home:   '<path d="M3.4 9.4 9.5 3.9l6.1 5.5"/><path d="M5.3 8.7v6.8h8.4V8.7"/>',
    bell:   '<path d="M9.5 3.1a4.3 4.3 0 0 0-4.3 4.3c0 3.2-1.1 4.4-1.6 4.9h11.8c-.5-.5-1.6-1.7-1.6-4.9A4.3 4.3 0 0 0 9.5 3.1z"/><path d="M8 14.8a1.6 1.6 0 0 0 3 0"/>',
    pen:    '<path d="M12.4 3.6a1.7 1.7 0 0 1 2.4 2.4L6.6 14.2l-3.1.7.7-3.1 8.2-8.2z"/>',
    doc:    '<path d="M11 2.5H6a1.8 1.8 0 0 0-1.8 1.8v10.4A1.8 1.8 0 0 0 6 16.5h7a1.8 1.8 0 0 0 1.8-1.8V6.3L11 2.5z"/>' +
            '<path d="M11 2.5v3.8h3.8"/><path d="M7.2 10h4.6M7.2 12.8h3"/>',
    print:  '<path d="M5.8 7.2V3.4h7.4v3.8"/>' +
            '<path d="M5.8 13.2H3.4V8.4a1.2 1.2 0 0 1 1.2-1.2h9.8a1.2 1.2 0 0 1 1.2 1.2v4.8h-2.4"/>' +
            '<rect x="5.8" y="11" width="7.4" height="5" rx=".8"/>'
  };
  function ic(name, cls) {
    return '<svg class="' + (cls || "") + '" viewBox="0 0 19 19" fill="none" ' +
      'stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + (ICON[name] || "") + "</svg>";
  }

  var LEVELS = null;   // ibtidai sinif siyahisi - bir defe yuklenir
  var CTX = null;      // rpc_my_context() neticesi
  var ACC = null;      // aktiv hesab
  var busy = false;

  /* ------------------------------------------------------ komekciler */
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
  /* Yeni ekran cizilende "gozleyin" veziyyeti hemise sifirlanir -
     eks halda kecid ugurlu olanda duymeler olu qalir. */
  var BAND_KEEP = false;
  function show(html) {
    busy = false; main.innerHTML = html; main.scrollTop = 0;
    //  genis sutun yalniz idareetme ekranindadir - qalanlarinda sonur
    main.classList.remove("wideadm");
    main.classList.remove("yig");
    main.classList.remove("yh");
    main.classList.remove("gpg");   //  yigcam kartlar yalniz qrup sekmeleri ve sagird sehifesindedir (24.10)
    //  yeni ekran hemise yuxaridan baslasin - zolaq (basliq) gorunsun
    try { window.scrollTo(0, 0); } catch (e) {}
    //  bandHead() show()-dan EVVEL cagirilibsa zolaq qalir
    if (BAND_KEEP) BAND_KEEP = false; else setBand("");
  }
  /*  Ekran basligi zolaqda: geri duymesi, kicik alt basliq, h1, izah,
      solda avatar, sagda duyme.  show()-dan bir addim EVVEL cagirilir.  */
  function bandHead(o) {
    setBand(
      //  08.10 (istifadeci): geri duymesi HEMISE «Geri» yazir ve goBack() isledir - qrup/ekran adi yazmir,
      //  basqa yere aparmir.  Kohne gorunusde (YENI=false) evvelki adlar qalir.
      (o.back ? '<button class="btn sm ghost bback" id="' + o.back.id + '">' +
        ic("back") + esc(YENI ? "Geri" : o.back.label) + "</button>" : "") +
      '<div class="bh">' + (o.av || "") +
        '<div class="bt">' +
          (o.eye ? '<span class="beye">' + esc(o.eye) + "</span>" : "") +
          "<h1" + (o.id ? ' id="' + o.id + '"' : "") + ">" + (o.html || esc(o.title || "")) + "</h1>" +
          (o.sub ? "<p" + (o.subId ? ' id="' + o.subId + '"' : "") + ">" + o.sub + "</p>" : "") +
          (o.acts ? '<div class="bacts">' + o.acts + "</div>" : "") +
        "</div>" +
        (o.right ? '<div class="br">' + o.right + "</div>" : "") +
      "</div>");
    BAND_KEEP = true;
  }
  /*  Marka zolagi (#band, #main-den evvel): basliq + bir setir izah,
      ag yazi.  Bos veriləndə gizlenir ve #main adi yerine qayidir.  */
  function setBand(html) {
    var b = $("band");
    if (!b) return;
    b.innerHTML = html ? '<div class="bandin">' + html + "</div>" : "";
    b.classList.remove("gcompact");   //  yalniz qrup menyusu telefonda sixilir - bagqa ekrana kecmesin
    b.classList.remove("gtabb");
    b.classList.remove("sband");
    b.classList.remove("yhome");
    b.classList.toggle("hide", !html);
    main.classList.toggle("over", !!html);
  }
  function on(id, ev, fn) { var e = $(id); if (e) e.addEventListener(ev, fn); }

  function msg(kind, text) {
    var i = kind === "ok" ? "check" : (kind === "warn" ? "warn" : "info");
    return '<div class="' + kind + '">' + ic(i) + "<span>" + esc(text) + "</span></div>";
  }
  function fail(e) {
    var t = (e && e.message) ? e.message : String(e);
    if (/limit/i.test(t) || /check_violation/i.test(t)) {
      t = t.replace(/^.*?:\s*/, "");
    }
    //  Supabase Auth-un ingilisce mesajlari - istifadeciye oz dilinde
    if (/invalid login credentials/i.test(t)) {
      return "E-poçt və ya parol yanlışdır.";
    }
    if (/email not confirmed/i.test(t)) {
      return "E-poçt hələ təsdiqlənməyib — poçtunuzdakı linkə keçin " +
             "(spam qovluğunu da yoxlayın).";
    }
    if (/already registered|already been registered/i.test(t)) {
      return "Bu e-poçtla hesab artıq var — daxil olun.";
    }
    if (/rate limit|too many requests/i.test(t)) {
      return "Çox cəhd edildi — bir neçə dəqiqə sonra yenidən yoxlayın.";
    }
    if (/password should be at least/i.test(t)) {
      return "Parol çox qısadır.";
    }
    if (/unable to validate email|invalid format/i.test(t)) {
      return "E-poçt düzgün formatda deyil.";
    }
    return t;
  }
  function setBusy(id, state, label) {
    var b = $(id);
    if (!b) return;
    busy = state;
    b.disabled = state;
    if (label) b.textContent = state ? "Gözləyin…" : label;
  }

  /* ------------------------------------------------------ giris ekrani */
  /* ================================================================
     E-POCT YAZI SEHVI (2026-09-19)

     Olcu: 16 qeydiyyatin 3-unde unvan sehv yazilmisdi -
     «...@gemail.com», «...@gamil.com», bir de rəqəm sehvi.  Tesdiq
     mecburi olanda bu, adami TAMAMILE kenarda qoyurdu; indi qapi
     acıqdir, amma parol berpasi ve her cur elaqe hele de olmur -
     hemin unvana hec ne catmir.

     Ona gore forma MANE OLMUR, yalniz sorusur: «Bunu nezerde
     tuturdunuz: ...@gmail.com?» - bir toxunusla duzelir.  Qerar
     istifadecinindir: is unvani ola biler, biz bilmirik.
     ================================================================ */
  var MAIL_OK = ["gmail.com", "mail.ru", "inbox.ru", "yandex.ru", "yandex.com",
                 "hotmail.com", "outlook.com", "yahoo.com", "icloud.com",
                 "bk.ru", "list.ru", "rambler.ru", "box.az", "mail.az",
                 "edu.az", "bsu.edu.az", "adpu.edu.az"];
  function lev(a, b) {
    //  iki setir arasinda ferq sayi (Levenshtein) - qisa unvanlar ucun
    //  bes edir, kitabxana lazim deyil
    var m = a.length, n = b.length, i, j, prev = [], cur = [];
    if (!m) return n;
    if (!n) return m;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1,
                          prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      prev = cur.slice();
    }
    return prev[n];
  }
  function mailTypo(email) {
    var at = String(email || "").lastIndexOf("@");
    if (at < 1) return "";
    var user = email.slice(0, at), dom = email.slice(at + 1).toLowerCase();
    if (!dom || MAIL_OK.indexOf(dom) >= 0) return "";
    var best = "", bd = 99;
    MAIL_OK.forEach(function (d) {
      var k = lev(dom, d);
      if (k < bd) { bd = k; best = d; }
    });
    //  Iki herfden cox ferq varsa el cekiriq - bu, basqa (is) domenidir.
    //  Qisa domenlerde bir herf ferqi de cox seydir, ona gore hedd
    //  uzunluqa gore darlasir.
    if (bd === 0) return "";
    if (bd > 2) return "";
    if (bd === 2 && dom.length < 8) return "";
    return user + "@" + best;
  }

  function screenAuth(mode, note) {
    mode = mode || "in";
    //  Giris ekrani acildi - buradan sonra olculen vaxt insanin
    //  yazma suretidir, saytin suret deyil.  Olcu sondurulur.
    PERF_T0 = null;
    topTitle.textContent = "Müəllim paneli";
    topWho.textContent = "";
    btnOut.classList.add("hide");
    if (typeof bnavHide === "function") bnavHide();

    var isUp = mode === "up";
    show(
      '<div class="card" style="margin-top:22px">' +
        "<h1>" + (isUp ? "Hesab yaradın" : "Daxil olun") + "</h1>" +
        '<p class="note">' + (isUp
          ? "Müəllim və ya repetitor hesabı. Şagirdlərin hesabı olmur — onlara giriş kodu verirsiniz."
          : "Panelə davam etmək üçün hesabınıza daxil olun.") + "</p>" +
        (note || "") +
        '<div id="authErr"></div>' +
        (isUp ? '<label for="fname">Ad, soyad</label><input id="fname" autocomplete="name">' : "") +
        '<label for="email">E-poçt</label>' +
        '<input id="email" type="email" autocomplete="email" inputmode="email">' +
        '<div id="mailTip"></div>' +
        '<label for="pass">Parol</label>' +
        '<input id="pass" type="password" autocomplete="' +
          (isUp ? "new-password" : "current-password") + '">' +
        (isUp ? "" :
          '<div class="fglink"><button class="lnk" id="btnForgot" ' +
            'type="button">Parolu unutmusunuz?</button></div>') +
        '<button class="btn go wide" id="btnAuth">' +
          (isUp ? "Hesab yarat" : "Daxil ol") + "</button>" +
        '<div class="spacer"></div>' +
        '<button class="btn ghost wide" id="btnSwap">' +
          (isUp ? "Hesabım var — daxil ol" : "Hesabınız yoxdur? Yaradın") + "</button>" +
      "</div>" +
      /*  185: HUNININ EN BOYUK DELIYI BURADADIR.
          Olcu (2026-09-11, 30 gun): 38 unikal ziyaretciden 18-i bu
          ekrana geldi, yalniz 6-si qeydiyyata basladi.  12 nefer
          formaya baxib geri dondu.  Numune ise onlarin artiq terk
          etdiyi ana sehifededir - burada hec bir izi yox idi.
          Indi qerar verilen yerde durur: hec ne istemir, bir kliklə
          dolu panel acilir.  Sayta qayidis da burada idi - yox idi,
          ekran dalan idi.  */
      '<div class="card dcard">' +
        '<b class="dch">Əvvəl baxmaq istəyirsiniz?</b>' +
        '<p class="note">Qeydiyyatsız nümunə hesab: üç qrup, 25 şagird, ' +
          "45 günlük nəticə. Bir kliklə açılır, sizdən heç nə istəmir.</p>" +
        '<button class="btn wide dgo" id="btnDemoGo">Nümunəyə bax</button>' +
      "</div>" +
      '<p class="note authback"><a href="../">← Bil10 ana səhifəsi</a></p>'
    );

    on("btnDemoGo", "click", function () {
      ziyaret("demo_muellim");
      /*  nav() burada islemir: hashchange yalniz SESSIYA VARSA marsrut
          qurur, giris ekraninda ise sessiya yoxdur - unvan deyisirdi,
          ekran olduğu kimi qalirdi.  Unvani yazib ekrani ozumuz aciriq
          (yenileyende de numune acilsin deye unvan lazimdir).  */
      try { location.hash = "#/demo"; } catch (e) {}
      screenDemo();
    });
    on("btnSwap", "click", function () { screenAuth(isUp ? "in" : "up"); });
    on("btnForgot", "click", screenForgot);
    on("btnAuth", "click", doAuth);

    //  yazi sehvi ipucu: sahədən cixanda ve dəyisiklikde
    var tipSeen = false;
    function tipDraw() {
      var box = $("mailTip");
      if (!box) return "";
      var v = ($("email").value || "").trim();
      var sug = mailTypo(v);
      box.innerHTML = sug
        ? '<p class="mtip">' + ic("info") + "<span>Bunu nəzərdə tuturdunuz? " +
            '<button type="button" class="lnk" id="mtipGo">' + esc(sug) + "</button></span></p>"
        : "";
      if (sug) {
        on("mtipGo", "click", function () {
          $("email").value = sug;
          box.innerHTML = "";
          tipSeen = false;
          var pw = $("pass"); if (pw) pw.focus();
        });
      }
      return sug;
    }
    on("email", "blur", tipDraw);
    on("email", "change", tipDraw);
    ["email", "pass", "fname"].forEach(function (id) {
      on(id, "keydown", function (e) { if (e.key === "Enter") doAuth(); });
    });

    function doAuth() {
      if (busy) return;
      /*  Enter ile birbasa gonderende «blur» bas vermir - ipucu heç
          gorunmurdu.  Suphe varsa BIR defe saxlayiriq: ipucu cixir,
          ikinci toxunusda gonderilir.  Mane deyil, yalniz bir sual.  */
      if (tipDraw() && !tipSeen) {
        tipSeen = true;
        setBusy("btnAuth", false, isUp ? "Hesab yarat" : "Daxil ol");
        return;
      }
      var email = ($("email").value || "").trim();
      var pass = $("pass").value || "";
      var fname = $("fname") ? ($("fname").value || "").trim() : "";

      if (!email || !pass) {
        $("authErr").innerHTML = msg("err", "E-poçt və parol lazımdır.");
        return;
      }
      /*  E-poct temizlenir ve yoxlanir (16.09): telefonda «imani terane1982@.com»
          (bosluq, domen yox), «…@gamil.com» kimi yazilir, sonra «parol
          yanlisdir» xetasi cixir ve adam gedir.  Bosluqlar silinir, kicik
          herfe cevrilir; acıq sehvde ne olmali oldugu deyilir.  */
      email = email.replace(/\s+/g, "").toLowerCase();
      $("email").value = email;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        $("authErr").innerHTML = msg("err", "E-poçt düzgün deyil. Belə olmalıdır: ad@gmail.com");
        return;
      }
      var dm = email.split("@")[1], TYPO = { "gamil.com": "gmail.com", "gmial.com": "gmail.com",
        "gmal.com": "gmail.com", "gmail.ru": "gmail.com", "gmail.co": "gmail.com", "mail.tu": "mail.ru" };
      if (TYPO[dm]) {
        $("authErr").innerHTML = msg("err", "E-poçtda səhv var: «" + dm + "» yox, «" + TYPO[dm] +
          "» olmalıdır. Düzəldib yenidən basın.");
        $("email").value = email.split("@")[0] + "@" + TYPO[dm];
        return;
      }
      if (isUp && pass.length < 8) {
        $("authErr").innerHTML = msg("err", "Parol ən azı 8 simvol olmalıdır.");
        return;
      }
      $("authErr").innerHTML = "";
      setBusy("btnAuth", true, isUp ? "Hesab yarat" : "Daxil ol");

      //  204: ana sehifedeki ?src=... nisani (visit.js sessiyada saxlayir)
      //  qeydiyyatla gedir - hunide «haradan geldi» gorunur
      var src = "", ref = "";
      try { src = sessionStorage.getItem("bil10_src") || ""; } catch (e) {}
      /*  217: tovsiye kodu - kim getirdi (profiles.ref_by).  Nisan
          localStorage-dedir ve 30 gun yasayir (assets/visit.js).  */
      try {
        var rj = JSON.parse(localStorage.getItem("bil10_ref") || "null");
        if (rj && rj.c && Date.now() - (Number(rj.t) || 0) < 30 * 24 * 3600 * 1000) {
          ref = String(rj.c);
        }
      } catch (e) {}
      var p = isUp ? sb.signUp(email, pass, fname, src, ref) : sb.signIn(email, pass);
      p.then(function (d) {
        if (isUp && (!d || !d.access_token)) {
          setBusy("btnAuth", false, "Hesab yarat");
          screenAuth("in", msg("ok",
            "Hesab yaradıldı. E-poçtunuza təsdiq məktubu göndərildi — " +
            "linkə keçdikdən sonra bura qayıdıb daxil olun."));
          return;
        }
        //  Giris tamamlandi - olcu buradan yeniden baslayir:
        //  «Daxil ol»-a basandan panel islek olana qeder.
        try { PERF_T0 = performance.now(); } catch (e) { PERF_T0 = null; }
        boot();
      }).catch(function (e) {
        setBusy("btnAuth", false, isUp ? "Hesab yarat" : "Daxil ol");
        $("authErr").innerHTML = msg("err", fail(e));
      });
    }
  }

  /* --------------------------------------------- parol berpasi */
  function screenForgot() {
    topTitle.textContent = "Parol bərpası";
    show(
      '<div class="card" style="margin-top:22px">' +
        "<h1>Parolu bərpa edin</h1>" +
        '<p class="note">Qeydiyyatdakı e-poçtunuzu yazın — bərpa linki ' +
          "göndərəcəyik. Linkə keçəndə yeni parol təyin edəcəksiniz.</p>" +
        '<div id="fgErr"></div>' +
        '<label for="fgMail">E-poçt</label>' +
        '<input id="fgMail" type="email" autocomplete="email" inputmode="email">' +
        '<button class="btn go wide" id="btnFg">Bərpa linki göndər</button>' +
        '<div class="spacer"></div>' +
        '<button class="btn ghost wide" id="btnFgBack">Girişə qayıt</button>' +
      "</div>"
    );
    var inp = $("fgMail");
    if (inp) inp.focus();
    function go() {
      if (busy) return;
      var email = (($("fgMail") || {}).value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        $("fgErr").innerHTML = msg("err", "Düzgün e-poçt yazın.");
        return;
      }
      setBusy("btnFg", true, "Bərpa linki göndər");
      //  redirect: berpa linki mehz bu panele qaytarsin
      var back = location.origin + location.pathname;
      sb.recover(email, back).then(function () {
        busy = false;
        screenAuth("in", msg("ok",
          "Bu e-poçtla hesab varsa, bərpa linki göndərildi. Poçtunuzu " +
          "(spam qovluğu daxil) yoxlayın — link bir dəfəlikdir."));
      }).catch(function (e) {
        setBusy("btnFg", false, "Bərpa linki göndər");
        $("fgErr").innerHTML = msg("err", fail(e));
      });
    }
    on("btnFg", "click", go);
    on("fgMail", "keydown", function (e) { if (e.key === "Enter") go(); });
    //  «Girişə qayıt» - hadise yazilmamisdi, duyme olu idi (istifadeci, 17.09)
    on("btnFgBack", "click", function () { screenAuth("in"); });
  }

  /* Berpa linkinden qayidis: yeni parol ekrani */
  function screenNewPass() {
    topTitle.textContent = "Yeni parol";
    btnOut.classList.add("hide");
    show(
      '<div class="card" style="margin-top:22px">' +
        "<h1>Yeni parol təyin edin</h1>" +
        '<div id="npErr"></div>' +
        '<label for="np1">Yeni parol</label>' +
        '<input id="np1" type="password" autocomplete="new-password">' +
        '<label for="np2">Təkrar yazın</label>' +
        '<input id="np2" type="password" autocomplete="new-password">' +
        '<button class="btn go wide" id="btnNp">Parolu dəyiş</button>' +
      "</div>"
    );
    function go() {
      if (busy) return;
      var p1 = ($("np1") || {}).value || "";
      var p2 = ($("np2") || {}).value || "";
      if (p1.length < 8) {
        $("npErr").innerHTML = msg("err", "Parol ən azı 8 simvol olmalıdır.");
        return;
      }
      if (p1 !== p2) {
        $("npErr").innerHTML = msg("err", "Parollar üst-üstə düşmür.");
        return;
      }
      setBusy("btnNp", true, "Parolu dəyiş");
      sb.updatePassword(p1).then(function () {
        busy = false;
        boot();
      }).catch(function (e) {
        setBusy("btnNp", false, "Parolu dəyiş");
        $("npErr").innerHTML = msg("err", fail(e));
      });
    }
    on("btnNp", "click", go);
    ["np1", "np2"].forEach(function (id) {
      on(id, "keydown", function (e) { if (e.key === "Enter") go(); });
    });
  }

  /* --------------------------------------------------- ilk quraşdirma */
  function screenSetup() {
    topTitle.textContent = "Hesab quraşdırılması";
    show(
      '<div class="card" style="margin-top:22px">' +
        "<h1>Hesabı quraşdırın</h1>" +
        //  27.10 (istifadeci): «Repetitor / Məktəb müəllimi» secimi cixdi - «sonunda muellimdir», menasi yoxdur.
        //  Yeni hesab hemise 'tutor' tipindedir (hediyye «Şagird başına»); kohne 'school' hesablari oldugu kimi qalir.
        '<p class="note">Hesabın adını yazın, istəsəniz fənlərinizi seçin.</p>' +
        '<div id="setupErr"></div>' +
        '<label for="aname">Hesabın adı</label>' +
        '<input id="aname" placeholder="məsələn: Leyla müəllim — riyaziyyat">' +
        "<label>Tədris etdiyiniz fənlər (istəyə görə)</label>" +
        '<p class="note" style="margin-top:-4px">Seçsəniz, siyahılarda yalnız ' +
          "öz fənləriniz görünəcək. Sonradan profildən dəyişmək olar.</p>" +
        '<div class="chips subpick" id="setSubs"></div>' +
        '<button class="btn go wide" id="btnSetup">Davam et</button>' +
      "</div>"
    );
    subChips("setSubs", []);

    on("btnSetup", "click", function () {
      if (busy) return;
      var name = ($("aname").value || "").trim();
      if (!name) {
        $("setupErr").innerHTML = msg("err", "Hesabın adını yazın.");
        return;
      }
      setBusy("btnSetup", true, "Davam et");
      sb.rpc("rpc_create_account", { p_type: "tutor", p_name: name })
        .then(function (r) {
          //  fenn secimi konu deyil - alinmasa da hesab yaranib
          var subs = chipVals("setSubs");
          if (!subs.length || !r || !r.id) return null;
          return sb.rpc("rpc_set_subjects",
                        { p_account_id: r.id, p_subjects: subs })
                   .catch(function () {});
        })
        .then(boot)
        .catch(function (e) {
          setBusy("btnSetup", false, "Davam et");
          $("setupErr").innerHTML = msg("err", fail(e));
        });
    });
  }

  /*  rpc_home IKI YERDEN cagirilir: boot() zeng noktesi (nisan) ucun,
      screenHome ise lovheler ucun.  Ilk aciilisda ikisi de EYNI ANDA
      gedirdi - eyni cavab ucun iki sorgu, bir novbeli gedis-gelis
      ziyan.  Asagidaki komekci UCUSDA olan sorgunu paylasir: sorgu
      bitibse novbeti cagiris TEZE melumat alir (kes deyil - kohne
      siqnal gostermek olmaz).  */
  var HOME_REQ = null;
  /*  209: «Bu gün» karti - muellimin gundelik bir deqiqesi.
      Reqem lovheleri «neçə var» deyir; bu kart «indi nə et» deyir:
      dunen kim isledi, kim susur, hansi movzudan test gonderilmeli.
      Bir toxunus: rpc_quick_assign test yigir VE tapsiriq verir.
      Sagirdsiz hesabda gorunmur - yeni muellimi casdirmasin.  */
  function buGunKart(v) {
    var box = $("hBugun");
    if (!box) return;
    var b = (v && v.bugun) || null;
    if (!b || !(Number(b.aktiv) || 0)) { box.innerHTML = ""; return; }
    var dunen = Number(b.dunen) || 0, susan = Number(b.susan) || 0;
    var aktiv = Number(b.aktiv) || 0, verdim = Number(b.verdim) || 0;
    //  en zeif movzu - Tehluke zonasi ile eyni menbe (201); pulsuzda null
    var tp = (v.topics || [])[0] || null;

    var sol = dunen
      ? "<b>" + dunen + "</b> şagird dünən işlədi"
      : (Number(b.bu_gun) ? "<b>" + Number(b.bu_gun) + "</b> şagird bu gün işlədi"
                          : "Dünən heç kim işləmədi");
    /*  216: «hami isleyir» YALNIZ kimse isleyibse dogrudur.  Teze
        hesabda hec kim hele bir sual da acmayib - orada bu soz
        yalandir, ona gore sag teref bos qalir.  */
    var sag = susan
      ? '<s class="bgs">' + susan + " nəfər bir həftədir səssizdir</s>"
      : (aktiv && (dunen || Number(b.bu_gun)) ? '<s class="bgs ok2">hamı işləyir</s>' : "");

    var alt;
    if (tp) {
      alt = '<div class="bgact"><span><b>' + esc(tp.name) + "</b>" +
        (tp["class"] ? " · " + esc(tp["class"]) : "") + " — " +
        (Number(tp.weak_n) || 0) + " şagird zəif</span>" +
        '<button class="btn sm go" id="bgSend" data-c="' + esc(tp.class_id) +
          '" data-t="' + esc(tp.id) + '">' + ic("send") + "5 sual göndər</button></div>";
    } else if (verdim) {
      alt = '<div class="bgact"><span class="muted">Bu gün ' + verdim +
        " tapşırıq göndərdiniz.</span></div>";
    } else {
      alt = "";
    }

    /*  213: gundelik tekrarin muellim ucu.  Suallar YALNIZ «kecildi»
        isarelenen derslerden gelir - plan bos qalirsa usaga hec ne
        catmir ve bunu hec kim bilmir.  Ittiham deyil, bir toxunusluq
        isare: birbasa hemin qrupun ders plani sekmesine aparir.  */
    var plansiz = Number(v.tekrar_plansiz) || 0;
    var tq = v.tekrar_qrup || null;
    var nudge = plansiz && tq
      ? '<div class="bgnud">' + ic("info") + "<span><b>" + plansiz +
          " şagird</b>ə gündəlik təkrar hazırlana bilmir — " +
          "keçdiyiniz dərsi «Keçildi» işarələyin.</span>" +
          '<a class="btn sm ghost" href="#/g/' + esc(tq.id) + '">Dərs planı</a></div>'
      : "";

    box.innerHTML = '<div class="card bugun">' +
      '<div class="bghead">' + ic("cal") + "<span>" + sol + "</span>" + sag + "</div>" +
      alt + nudge + '<div id="bgMsg"></div></div>';

    on("bgSend", "click", function () {
      var btn = $("bgSend");
      if (busy || !btn) return;
      setBusy("bgSend", true, "5 sual göndər");
      sb.rpc("rpc_quick_assign", {
        p_class_id: btn.getAttribute("data-c"),
        p_topic_id: btn.getAttribute("data-t"), p_count: 5
      }).then(function (r) {
        r = r || {};
        //  duyme itir - eyni movzudan iki defe gondermek menasizdir
        var a = document.querySelector(".card.bugun .bgact");
        if (a) {
          a.innerHTML = '<span class="muted">Göndərildi — ' +
            esc(r.topic || "") + " · " + (Number(r.count) || 5) + " sual · " +
            esc(r["class"] || "") + "</span>" +
            '<a class="btn sm ghost" href="#/t/' + esc(r.test_id || "") + '">Vərəqə bax</a>';
        }
      }).catch(function (e) {
        setBusy("bgSend", false, "5 sual göndər");
        var m = $("bgMsg"); if (m) m.innerHTML = msg("err", fail(e));
      });
    });
  }

  function homeData() {
    if (HOME_REQ) return HOME_REQ;
    HOME_REQ = sb.rpc("rpc_home", {}).then(
      function (v) { HOME_REQ = null; return v; },
      function (e) { HOME_REQ = null; throw e; });
    return HOME_REQ;
  }

  /* ------------------------------------------------- bildirisler ekrani */
  function screenNotif() {
    var live = guard();
    topTitle.textContent = "Siqnallar";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    homeData().then(function (v) {
      if (!live()) return;
      v = v || {};
      var al = v.alerts || [], hwA = v.hw_alerts || [];
      bellDot(al.length + hwA.length);
      bandHead({
        back: { id: "btnBack", label: "Əsas səhifə" }, eye: "Bildirişlər",
        title: "Siqnallar",
        sub: "Gecikmiş ev tapşırığı; geriləyən və zəif mövzuda ilişən şagirdlər — avtomatik."
      });
      var h = "";
      /*  22.09: zeng nisani artiq admin mesajini da sayir - onda ZENGE
          BASANDA mesaj gorunmelidir, yoxsa say bir yeri gosterir, ekran
          basqa yeri.  Kart «Bizə yazın»a aparir: cavab orada yazilir.  */
      h += '<div id="nMsg"></div>';
      //  194: son tarixi bu gun / kecmis, hele etmeyen olan ev tapsiriqlari.
      //  Abuneden asili deyil - ev tapsirigi pulsuzdur.
      if (hwA.length) {
        h += '<div class="card pad0" id="nHw"><div class="alh">' + ic("pen") +
          //  942 (B7 qayda 6): «gecikib» - tapsiriq siyahilari ile eyni qayda (son tarix kecib)
          "Ev tapşırığı — gecikib, hələ etməyən var</div>" +
          hwA.map(hwAlertRow).join("") + "</div>";
      }
      if (v.alerts === null) {
        h += '<div class="card"><p class="muted" style="margin:0">Geriləyən və ' +
          "zəif mövzuda ilişən şagird siqnalları abunə paketi ilə açılır." +
          (plansOn() ? ' <a href="#/p">Paketlərə bax</a>' : "") + "</p></div>";
      } else if (!al.length && !hwA.length) {
        h += '<div class="card pad0"><div class="empty"><div class="ic">' +
          ic("bell") + "</div><b>Yeni siqnal yoxdur</b>" +
          "Geriləyən və ya zəif mövzuda ilişən şagird olanda burada görünəcək.</div></div>";
      } else if (al.length) {
        h += '<div class="card pad0" id="nAl">' + al.map(alertRow).join("") + "</div>";
      }
      //  26.10: «son 7 gunde test islemeyenler» Icmaldan bura kocdu (Icmalda qrupa aid xeberdarliq yoxdur)
      var sus0 = Number((v.bugun || {}).susan) || 0;
      if (sus0) {
        h += '<div class="card pad0 menu" id="nSus">' + yRow({ ic: "warn", cls: "dq", href: "#/sus",
          ad: sus0 + " şagird son 7 gündə test işləməyib", alt: "test göndərin və ya xatırladın" }) + "</div>";
      }
      //  "Son neticeler" burada tekrar idi (Icmalda var) - cixarildi
      show(h);
      bindAlerts($("nAl"));
      notifMsg();
      on("btnBack", "click", function () { goBack("#/"); });
    }).catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }

  /*  Siqnallar ekraninda oxunmamis admin mesajlari.  Ayrica sorgu deyil -
      loadAdminMsg onsuz da rpc_my_messages cagirir ve BELL_MSG-i doldurur;
      burada eyni sorgunun neticesi setir kimi cizilir.  */
  function notifMsg() {
    var live = guard();
    sb.rpc("rpc_my_messages", {}).then(function (rows) {
      if (!live()) return;
      var un = (rows || []).filter(function (r) { return !r.seen_at; });
      bellMsg(un.length);
      var box = $("nMsg");
      if (!box) return;
      if (!un.length) { box.innerHTML = ""; return; }
      box.innerHTML = '<div class="card pad0" id="nMsgC"><div class="alh">' +
        ic("bell") + "Bil10-dan — " + un.length + " ədəd</div>" +
        un.map(function (m) {
          var cv = m.kind === "cavab";
          return '<a class="mrow" href="#/bize"><span class="g">' +
            "<b>" + (cv ? "Qeydinizə cavab" : "Mesaj") + " · " +
              dateAz(m.at) + "</b><i>" +
            esc(String(m.body || "").slice(0, 90)) +
            (String(m.body || "").length > 90 ? "…" : "") + "</i></span></a>";
        }).join("") + "</div><div class=\"spacer\"></div>";
    }).catch(function () {});
  }

  /* ------------------------------------------------------ «Bizə yazın»
     Muellim profildən, sagird ve valideyn oz ekranindan yazir; admin
     Idareetmede oxuyur, status ve qeyd qoyur - muellim qeydi burada
     gorur.  FB_FROM: profile hansi ekrandan gelib (admin ucun kontekst). */
  var FB_FROM = "İcmal";
  /*  199: admin -> muellim mesaji.  Icmalda kart, Profilde cavab.
      REPLY_TO = {id, body}: «Cavab yaz» basilanda dolur, gonderilende
      ve ya ✕ ile bosalir.  */
  var REPLY_TO = null;
  var FB_KIND = [["teklif", "Təklif"], ["problem", "Problem"],
                 ["sual", "Sual"], ["tesekkur", "Təşəkkür"]];
  var FB_ST = { "new": "Yeni", seen: "Baxılıb", planned: "Planda",
                done: "Edilib", closed: "Bağlı" };
  var FB_PAGE = { "": "İcmal", g: "Qrup", r: "Qrup hesabatı", a: "Tapşırıq", nt: "Nəticələr", sus: "Test işləməyənlər", zm: "Zəif şagirdlər",
                  b: "Sual bankı", gen: "Test yığ", t: "Test vərəqi", p: "Paket",
                  adm: "İdarəetmə", n: "Siqnallar", q: "Sual", s: "Şagird hesabatı" };
  function fbKind(k) {
    for (var i = 0; i < FB_KIND.length; i++) if (FB_KIND[i][0] === k) return FB_KIND[i][1];
    return k === "mesaj" ? "Mesaj" : k;
  }
  function fbForm(id) {
    return '<div class="chips fbk" id="' + id + 'K">' +
        FB_KIND.map(function (k, i) {
          return '<button type="button" class="chip' + (i === 0 ? " on" : "") +
            '" data-k="' + k[0] + '">' + k[1] + "</button>";
        }).join("") + "</div>" +
      '<textarea id="' + id + 'T" rows="4" maxlength="2000" aria-label="Mesajınız" ' +
        'placeholder="Nə təklif edirsiniz, nə işləmir, nə maraqlıdır? Konkret yazın — belə daha tez kömək edə bilirik."></textarea>' +
      '<div class="fbrow"><span class="fbn" id="' + id + 'N">0 / 2000</span>' +
        '<button class="btn go" id="' + id + 'Go">Göndər</button></div>' +
      '<div id="' + id + 'M"></div>';
  }
  function fbBind(id, send, after) {
    var ta = $(id + "T"), n = $(id + "N");
    on(id + "K", "click", function (ev) {
      var b = ev.target.closest ? ev.target.closest(".chip") : null;
      if (!b) return;
      Array.prototype.forEach.call(document.querySelectorAll("#" + id + "K .chip"), function (x) {
        x.classList.toggle("on", x === b);
      });
    });
    on(id + "T", "input", function () {
      if (n) n.textContent = ta.value.length + " / 2000";
    });
    on(id + "Go", "click", function () {
      if (busy) return;
      var k = document.querySelector("#" + id + "K .chip.on");
      var body = (ta.value || "").trim();
      if (body.length < 10) {
        $(id + "M").innerHTML = msg("warn", "Bir az ətraflı yazın — ən azı 10 simvol.");
        ta.focus(); return;
      }
      setBusy(id + "Go", true, "Göndər");
      send((k && k.getAttribute("data-k")) || "teklif", body).then(function () {
        setBusy(id + "Go", false, "Göndər");
        ta.value = ""; if (n) n.textContent = "0 / 2000";
        $(id + "M").innerHTML = msg("ok", "Təşəkkür edirik! Mesajınız çatdı — oxuyub cavab yazacağıq.");
        if (after) after();
      }).catch(function (e) {
        setBusy(id + "Go", false, "Göndər");
        $(id + "M").innerHTML = msg("err", fail(e));
      });
    });
  }
  /*  199: Bil10-dan gelen mesajlar - Icmalin en ustunde kart (yalniz
      oxunmamis), Profilde tam siyahi + «Cavab yaz».  Mesajlar
      «Yazdiqlariniz»dan ayridir: biri bize gelen, biri bizden geden.  */
  function amsgBody(b) {
    return esc(b || "").replace(/\n/g, "<br>");
  }
  function amsgReply(m) {
    REPLY_TO = { id: m.id, body: m.body };
    sb.rpc("rpc_message_seen", { p_id: m.id }).catch(function () {});
    if (location.hash === "#/bize") { fbReplyPaint(); return; }
    nav("#/bize");
  }
  function loadAdminMsg() {
    var live = guard();
    //  Kart yalniz Icmalda var, amma SAY her ekranda lazimdir - ona gore
    //  sorgu «#adminMsg var?» sertinden ASILI DEYIL.
    sb.rpc("rpc_my_messages", {}).then(function (rows) {
      if (!live()) return;
      var un = (rows || []).filter(function (r) { return !r.seen_at; });
      bellMsg(un.length);
      var box = $("adminMsg");
      if (!box) return;
      if (!un.length) { box.innerHTML = ""; return; }
      var m = un[0];
      /*  221: kart artiq IKI seyi gosterir - adminin oz mesajini ve
          muellimin OZ qeydine verilen cavabi.  Evvel cavab yalniz
          «Bizə yaz»da qalirdi, ona gore admin eyni metni iki defe
          gondermeli olurdu (istifadeci: «niye iki yere bolmusen?»).  */
      var cavabdir = m.kind === "cavab";
      box.innerHTML = '<div class="card gift amsg" id="amsgCard">' +
          '<span class="gi">' + ic(cavabdir ? "check" : "bell") + "</span>" +
          '<div class="gt"><b>' +
            (cavabdir ? "Qeydinizə cavab" : "Bil10-dan mesaj") + "</b>" +
            '<s class="mut">' + dateAz(m.at) +
              (un.length > 1 ? " · daha " + (un.length - 1) + " mesaj Profildə" : "") + "</s>" +
            //  hansi qeyde cavabdir - muellim ay evvel yazmis ola biler
            (cavabdir && m.ask
              ? '<s class="mut amask">«' + esc(m.ask) + "»</s>" : "") +
            '<p class="amb">' + amsgBody(m.body) + "</p>" +
            '<div class="acts">' +
              '<button class="btn go sm" id="amsgReply">Cavab yaz</button>' +
              '<button class="btn sm ghost" id="amsgOk">Oxudum</button>' +
            "</div></div></div>" +
        '<div class="spacer"></div>';
      on("amsgReply", "click", function () { amsgReply(m); });
      on("amsgOk", "click", function () {
        var c = $("amsgCard"); if (c) c.parentNode.innerHTML = "";
        sb.rpc("rpc_message_seen", { p_id: m.id }).then(function () {
          loadAdminMsg();
        }).catch(function () {});
      });
    }).catch(function () {});
  }
  /*  Profil: forma ustunde «Cavab: «…»» nisani - hansi mesaja cavab
      yazildigi gorunsun; ✕ adi mesaja qaytarir.  */
  function fbReplyPaint() {
    var box = $("fbReply"), ta = $("fbT");
    if (!box) return;
    if (!REPLY_TO) {
      box.innerHTML = "";
      if (ta) ta.placeholder = "Nə təklif edirsiniz, nə işləmir, nə maraqlıdır? Konkret yazın — belə daha tez kömək edə bilirik.";
      return;
    }
    var short = REPLY_TO.body.length > 120 ? REPLY_TO.body.slice(0, 118) + "…" : REPLY_TO.body;
    box.innerHTML = '<div class="fbctx">' + ic("back") + "<div><b>Cavab yazırsınız</b>" +
      esc(short) + "</div>" +
      '<button type="button" class="xbtn" id="fbReplyX" aria-label="Ləğv et">' + ic("x") + "</button></div>";
    if (ta) { ta.placeholder = "Cavabınızı yazın…"; ta.focus(); }
    on("fbReplyX", "click", function () { REPLY_TO = null; fbReplyPaint(); });
    var card = $("fbCard");
    if (card && card.scrollIntoView) card.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  function fbMineLoad() {
    var live = guard();
    Promise.all([
      sb.rpc("rpc_feedback_mine", {}).catch(function () { return []; }),
      sb.rpc("rpc_my_messages", {}).catch(function () { return []; })
    ]).then(function (res) {
      if (!live()) return;
      var box = $("fbMine");
      if (!box) return;
      var rows = res[0] || [], msgs = res[1] || [];
      var html = "";
      if (msgs.length) {
        html += '<div class="spacer"></div><h2>Bil10-dan mesajlar</h2>' +
          '<div class="card pad0" id="amList">' + msgs.map(function (m) {
            return '<div class="fbi' + (m.seen_at ? "" : " unread") + '">' +
              '<div class="fbh"><span class="pill on">Bil10</span>' +
                (m.seen_at ? "" : '<span class="fbst st-new">Yeni</span>') +
                '<span class="fbat">' + dateAz(m.at) + "</span></div>" +
              '<p class="fbb">' + amsgBody(m.body) + "</p>" +
              '<div class="fbrow"><span class="fbn">' +
                (m.replied ? "cavab yazmısınız" : "") + "</span>" +
                '<button type="button" class="btn sm' + (m.replied ? " ghost" : "") +
                  '" data-reply="' + esc(m.id) + '">Cavab yaz</button></div>' +
            "</div>";
          }).join("") + "</div>";
      }
      if (rows.length) {
        var CAP = 5;
        html += '<div class="spacer"></div><h2>Yazdıqlarınız</h2>' +
          '<div class="card pad0" id="fbList">' + rows.map(function (r, i) {
            return '<div class="fbi' + (i >= CAP ? " hide" : "") + '">' +
              '<div class="fbh"><span class="pill">' + esc(fbKind(r.kind)) + "</span>" +
                (r.reply_to ? '<span class="fbst st-seen">cavab</span>' : "") +
                '<span class="fbst st-' + esc(r.status) + '">' + (FB_ST[r.status] || r.status) + "</span>" +
                '<span class="fbat">' + dateAz(r.at) + "</span></div>" +
              '<p class="fbb">' + esc(r.body) + "</p>" +
              (r.note
                ? '<div class="fbre">' + ic("check") + "<div><b>Cavabımız</b>" +
                  esc(r.note) + "</div></div>"
                : "") +
            "</div>";
          }).join("") +
          (rows.length > CAP
            ? '<button class="morebtn" id="fbMore">Daha ' + (rows.length - CAP) + " mesaj</button>"
            : "") + "</div>";
      }
      box.innerHTML = html;
      on("fbMore", "click", function () {
        Array.prototype.forEach.call(document.querySelectorAll("#fbList .fbi.hide"), function (x) {
          x.classList.remove("hide");
        });
        $("fbMore").remove();
      });
      on("amList", "click", function (ev) {
        var b = ev.target.closest ? ev.target.closest("[data-reply]") : null;
        if (!b) return;
        var id = b.getAttribute("data-reply");
        for (var k = 0; k < msgs.length; k++) if (msgs[k].id === id) amsgReply(msgs[k]);
      });
    });
  }

  /* ------------------------------------------------------- «Bizə yazın»
     17.09 (istifadeci): forma Profilin icinde gizli qalirdi.  Ilk
     gunlerde muellim cetinliyini bir toxunusla deye bilsin deye ust
     zolaqda «Bizə yaz» duymesi var, forma oz ekranindadir.  FB_FROM
     (hansi ekrandan gelib) bu kecidde deyismir - admin konteksti gorur. */
  function screenBize() {
    topTitle.textContent = "Bizə yazın";
    bandHead({
      back: { id: "btnBack", label: backLabel("Əsas səhifə") }, eye: "Bizə yazın",
      title: "Nə işləmir, nə lazımdır?",
      sub: "Birbaşa bizə çatır. Cavabı burada, mesajın altında görəcəksiniz."
    });
    show(
      '<div class="card" id="fbCard">' +
        '<div id="fbReply"></div>' +
        fbForm("fb") +
      "</div>" +
      '<div id="fbMine"></div>' +
      '<div class="spacer"></div>' +
      '<div class="card tight">' +
        "<b>Tez cavab lazımdır?</b>" +
        '<p class="note" style="margin:4px 0 0">WhatsApp: ' +
          '<a href="https://wa.me/994706114116" target="_blank" rel="noopener">+994 70 611 41 16</a>' +
          ' · Bələdçi: <a href="../komek/#muellim" target="_blank" rel="noopener">necə işləyir →</a></p>' +
      "</div>");
    on("btnBack", "click", function () { goBack(); });
    fbBind("fb", function (kind, body) {
      return sb.rpc("rpc_feedback_send", { p_kind: kind, p_body: body, p_page: FB_FROM,
                                           p_reply_to: REPLY_TO ? REPLY_TO.id : null });
    }, function () { REPLY_TO = null; fbReplyPaint(); fbMineLoad(); });
    fbMineLoad();
    fbReplyPaint();
  }

  /* ----------------------------------------------------------- profil */
  function screenMe() {
    topTitle.textContent = "Profil";
    bandHead({
      back: { id: "btnBack", label: "Əsas səhifə" }, eye: "Profil",
      title: (CTX && CTX.profile && CTX.profile.full_name) || "Profil",
      sub: esc((ACC && ACC.name) || "")
    });
    show(
      '<div class="card">' +
        '<h2 class="ch">Tədris etdiyiniz fənlər</h2>' +
        '<p class="note">Seçilmiş fənlər sual bankı, test yığma və dərs planı ' +
          "siyahılarını daraldır. Boş saxlasanız bütün fənlər görünür.</p>" +
        '<div class="chips subpick" id="meSubs"><span class="skel">Yüklənir…</span></div>' +
        '<div id="meErr"></div>' +
        '<button class="btn go" id="btnMeSave">Yadda saxla</button>' +
      "</div>" +
      '<div class="spacer"></div>' +
      //  17.09: «Bizə yazın» oz ekranina cixdi (#/bize, ust zolaqdaki
      //  duyme) - burada yalniz kecid qalir
      '<div class="card pad0">' +
        '<button class="item" id="btnMeFb">' +
          '<div class="ic">' + ic("pen") + "</div>" +
          '<div class="g"><b>Bizə yazın</b><i>təklif, problem, sual — cavabı orada görəcəksiniz</i></div>' +
          '<span class="arrow">' + ic("right") + "</span></button>" +
        //  16.09: alt zolaqdan cixan «Suallar» buradan da acilir
        '<button class="item" id="btnMeBank">' +
          '<div class="ic">' + ic("doc") + "</div>" +
          '<div class="g"><b>Sual bankı</b><i>öz suallarınız və hazır suallar</i></div>' +
          '<span class="arrow">' + ic("right") + "</span></button>" +
        //  08.10: «Həmkarına göndər» test səhifəsindən (suallar) buraya köçdü - orada testə aid deyildi,
        //  link ana səhifəyə aparır.  Hazır mətn + özünün tövsiyə kodu.
        '<button class="item" id="btnHemkar">' +
          '<div class="ic">' + ic("send") + "</div>" +
          '<div class="g"><b>Həmkarınıza göndərin</b><i>Bil10 haqqında hazır mətn + sizin tövsiyə linkiniz</i></div>' +
          '<span class="arrow">' + ic("right") + "</span></button></div>" +
      '<div id="hemkarMsg"></div>' +
      '<div class="spacer"></div>' +
      '<div class="card tight">' +
        "<b>Necə işləyir?</b>" +
        '<p class="note" style="margin:4px 0 0">Qrup, şagird kodu, tapşırıq, hesabat — ' +
          "addım-addım, ekran şəkilləri ilə. " +
          '<a href="../komek/#muellim" target="_blank" rel="noopener">Bələdçini aç →</a></p>' +
        //  27.10: panelin footer-i (Kömək · Əlaqə · Məxfilik) daxil olmus muellimde yoxdur - Kömək (Bələdçi) ve
        //  Əlaqə («Bizə yazın») onsuz da menyuda ve burada var; Məxfilik yalniz footer-de idi, buraya kecdi
        '<p class="note" style="margin:8px 0 0" id="meMex"><a href="../mexfilik/" target="_blank" rel="noopener">Məxfilik siyasəti →</a></p>' +
      "</div>");
    on("btnBack", "click", function () { goBack("#/"); });
    on("btnMeBank", "click", function () { nav("#/b"); });
    on("btnMeFb", "click", function () { nav("#/bize"); });
    on("btnHemkar", "click", function () { hemkarShare(); });
    subChips("meSubs", mySubs());
    on("btnMeSave", "click", function () {
      if (busy) return;
      setBusy("btnMeSave", true, "Yadda saxla");
      sb.rpc("rpc_set_subjects",
             { p_account_id: ACC.id, p_subjects: chipVals("meSubs") })
        .then(function () { return refreshContext(); })
        .then(function () {
          setBusy("btnMeSave", false, "Yadda saxla");
          $("meErr").innerHTML = msg("ok", "Yadda saxlanıldı.");
        })
        .catch(function (e) {
          setBusy("btnMeSave", false, "Yadda saxla");
          $("meErr").innerHTML = msg("err", fail(e));
        });
    });
  }

  /* ------------------------------------------------------ hediyye karti (160)
     Qeydiyyatda sistem ozu sinaq paketi acir (provider gift) - kart
     muellime bunu deyir.  7 gun qalanda narinci + WhatsApp.  Odenisli
     (active) abunede kart yoxdur - pill onsuz da paketi gosterir.  */
  function giftCard() {
    var pl = ACC && ACC.plan;
    if (!pl || pl.status !== "trialing" || !pl.ends) return "";
    var end = new Date(pl.ends);
    if (isNaN(end)) return "";
    //  165: vaxt kecibse xatirlatmani payBar() verir - iki kart olmasin
    if (Number(pl.days_left) < 0) return "";
    var days = Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86400000));
    var soon = days <= 7;
    var wa = (window.CFG && window.CFG.CONTACT_WHATSAPP) || "";
    var me = (CTX && CTX.profile && CTX.profile.full_name) || "";
    var href = wa
      ? "https://wa.me/" + wa.replace(/[^0-9]/g, "") + "?text=" +
        encodeURIComponent("Salam! Bil10 paketi haqqında sualım var." + (me ? " Hesab: " + me : ""))
      : "";
    return '<div class="card gift' + (soon ? " soon" : "") + '" id="giftCard">' +
      '<span class="gi">' + ic("star") + "</span>" +
      '<div class="gt"><b>' + (soon
        ? "Hədiyyə paketin bitməsinə " + days + " gün qalır"
        : "Tam paket sizə hədiyyədir 🎁") + "</b>" +
      "<p>" + (soon
        ? "Davam etmək istəsəniz bizə yazın, paketi uzadaq. Bitmə: <b>" +
          dateAz(pl.ends) + "</b>."
        : "<b>" + dateAz(pl.ends) + "</b>-a qədər (" + days + " gün) hər şey " +
          "açıqdır: hazır suallar, avtomatik test, diaqnostika, dərs planı, " +
          "şagird sayına limit yoxdur.") + "</p>" +
      //  30.09: «pulsuz hedd» ve qiymet yazilari CIXDI - Bil10-da pulsuz paket yoxdur; muddet
      //  bitende muellim bize yazir, muddeti el ile uzadiriq.
      '<p class="gterms"><b>' + dateAz(pl.ends) + "</b>-dək hər şey açıqdır. " +
        "Müddəti uzatmaq istəsəniz — bizə yazın.</p>" +
      "</div>" +
      (href
        ? '<a class="glink" target="_blank" rel="noopener" href="' +
          esc(href) + '">WhatsApp-la yazın ' + ic("right") + "</a>"
        : "") +
      "</div>";
  }

  /*  ODENIS VAXTI (db/172).  Ayarda tarix varsa onu yazir, yoxsa
      tarixsiz vede verir - tarix vermek VEDEDIR, ona gore susma hali
      tarixsizdir.

      Meblegi indiden gostermeyin serti (istifadeci qerari): reqem
      SERTI dilde durmalidir - "bu ay 6 ₼" yox, "beta bitendən sonra
      6 ₼ olacaq".  Yoxsa muellim indi pul istenildiyini dusunur.  */
  /*  PULSUZ HEDD <-> ABUNE FERQI.
      Siyahinin OZU burada deyil - assets/ferq.js-dedir, cunki eyni
      siyahi ana sehifede de gorunur.  Tekrarlansa, bir imkan
      deyisende bir yer kohne qalar ve YALAN VED yaranar.  */
  function ferqSiyahi(free) {
    return window.FERQ.siyahi(free);
  }
  /*  «Abunə ilə açılır» basliginin altinda duran QIYMET QAYDASI.
      Ayrica setirdir, siyahinin bendi deyil: nə ödəyirsən ilə nə
      alırsan bir-birine qarismasin.  Mebleg SERVERDEN gelir
      (rpc_my_context.qiymet.per_seat_minor, db/176) - koda reqem
      yazilmir, yoxsa qiymet deyisende ekran kohne reqemi gosterer.
      Mebleg bilinmirse yalniz qayda yazilir, uydurma reqem YOX.  */
  function ferqBasliq() {
    var per = CTX && CTX.qiymet && Number(CTX.qiymet.per_seat_minor);
    return '<div class="fseat">Şagird sayında limit yoxdur' +
      (per > 0 ? " — ödəniş <b>hər şagird üçün: " + azn(per) + " / ay</b>" : "") +
      "</div>";
  }

  //  Iki sutunlu muqayise (Abune sehifesi ucun - basliqli)
  function ferqCmp(free) {
    var f = ferqSiyahi(free);
    function ul(a, cls) {
      return '<ul class="rul' + (cls || "") + '">' +
        a.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
    }
    return '<div class="cmp">' +
      '<div class="cc"><div class="ch">Pulsuz hədd</div>' + ul(f.pulsuz, " lim") + "</div>" +
      '<div class="cc on"><div class="ch">Abunə ilə açılır</div>' +
        ferqBasliq() + ul(f.abune) + "</div>" +
    "</div>";
  }
  function betaQeyd(pl) {
    var t = pl && pl.odenis_start ? dateAz(pl.odenis_start) : "";
    return t
      ? "Ödəniş " + t + "-dən başlayır — o vaxta qədər heç nə tutulmur."
      /*  «xəbər verəcəyik» -> «məlumat veriləcək».  Iki sebeb:
          1. Ana sehife ve beledci ONSUZ DA passiv yazir («xəbər
             veriləcək») - panel tek basina birinci sexsde danisirdi.
          2. Pul haqqinda ved birinci sexsde deyilende «kim, ne vaxt,
             nece?» sualini dogurur; resmi formada ohde daha aydindir.
          MENTIQ: melumat deyisiklikden EVVEL verilir.  «bitdikdən
          sonra əvvəlcədən məlumat veriləcək» ozunu inkar edir -
          beta artiq bitibse, «evvelceden» gec qalir.  */
      : "Bu qiymət layihənin beta dövrü bitdikdən sonra qüvvəyə minəcək — " +
        "indi heç nə tutulmur; dəyişiklikdən əvvəl məlumat veriləcək.";
  }

  /*  Hesab PULSUZ HEDDEDIR (abunesi yoxdur, guzest de bitib).
      Hediyye karti bu halda bosdur, yeni hec ne gorunmurdu - muellim
      «niye sual banki baglandi?» sualinin cavabini tapmirdi.  Siyahi
      burada ACIQ gelir: artiq onun realligidir.  */
  function pulsuzKart() {
    if (!ACC || ACC.plan) return "";                 //  abunesi var
    if (isAdmin() && ACC.is_owner) return "";        //  admin odemir
    var wa = (window.CFG && window.CFG.CONTACT_WHATSAPP) || "";
    var me = (CTX && CTX.profile && CTX.profile.full_name) || "";
    //  30.09: «pulsuz hedd» yazisi cixdi (Bil10-da pulsuz paket yoxdur).  Paketi olmayan hesab
    //  neyin acildigini ve kime yazacagini bilir.
    return '<div class="card gift" id="freeCard">' +
      '<span class="gi">' + ic("star") + "</span>" +
      '<div class="gt"><b>Hesabın paketi aktiv deyil</b>' +
      "<p>Şagirdləriniz işləməyə davam edir, öz sualınız və öz testiniz " +
        "tam açıqdır. Hazır suallar, diaqnostika və dərs planı üçün " +
        "bizə yazın.</p></div>" +
      (wa
        ? '<a class="glink" target="_blank" rel="noopener" href="' +
          esc("https://wa.me/" + wa.replace(/[^0-9]/g, "") + "?text=" +
              encodeURIComponent("Salam! Bil10 paketi haqqında sualım var." +
                (me ? " Hesab: " + me : ""))) +
          '">WhatsApp-la yazın ' + ic("right") + "</a>"
        : "") +
    "</div>";
  }

  /*  Bolme basligi + sagda kecid ("Hamisina bax") - uzun siyahi
      qisalir, kecid gorunur (Bolt eskizi).  */
  function h2r(title, linkId, linkText) {
    return '<div class="h2row"><h2>' + esc(title) + "</h2>" +
      (linkId ? '<button class="h2l" id="' + linkId + '">' + esc(linkText) +
        ic("right") + "</button>" : "") + "</div>";
  }

  /*  Zolagin sag terefindeki suse kart.  Iki hal var:
      - PAKETLI (kohne qayda): "12 / 25 sagird yeri" + doluluq xetti
      - SAGIRD BASINA (165): limit yoxdur, ona gore doluluq xetti de
        menasizdir - onun yerine bu ayin meblegi yazilir.  */
  function seatCard() {
    var pl = ACC && ACC.plan;
    var used = ACC.students_used, lim = ACC.students_limit;
    var plan = pl ? pl.name
      : ((isAdmin() && ACC.is_owner) ? "Admin · daimi" : "Paketsiz");
    var pill = '<span class="pill' + ((pl || (isAdmin() && ACC.is_owner)) ? " on" : "") +
      '">' + esc(plan) + "</span>";

    //  30.09: NUMUNE hesabinin abunesi «active» qurulur (db/136, 25 yer) - kart «Bu ay 37,50 ₼ · Növbəti
    //  ödəniş» yazirdi: ziyaretci numunede QIYMET gorurdu.  Numunede yalniz sagird sayi + paket adi.
    if (ACC.is_demo && pl) {
      return '<div class="bseat gseat">' +
        '<div class="seat"><div><div class="num">' + used + "</div>" +
          '<div class="lbl">aktiv şagird</div></div>' + pill + "</div></div>";
    }
    if (pl && Number(pl.per_seat_minor) > 0) {
      //  Pulsuz dovrde (hediyye VE ya adminin verdiyi sinaq) pul
      //  tutulmur - mebleg NOVBETI ay kimi yazilir: muellim indiden
      //  gorsun, sonra suprize dusmesin (istifadeci qerari).
      var hd = pl.status === "trialing";
      var dl = pl.days_left == null ? null : Number(pl.days_left);
      var son = pl.ends ? dateAz(pl.ends) : "";
      return '<div class="bseat gseat">' +
        '<div class="seat"><div><div class="num">' + used + "</div>" +
          '<div class="lbl">aktiv şagird</div></div>' + pill + "</div>" +
        '<div class="gsep"></div>' +
        //  Pulsuz dovrde: yalniz MUDDET setri, mebleg qeydin icinde.
        //  Odenisli hesabda kohnesi qalir: «Bu ay» + «Növbəti ödəniş».
        (hd ? "" : '<div class="grow"><span>Bu ay</span><b>' +
                   azn(pl.due_minor) + "</b></div>") +
        (son
          ? '<div class="grow"><span>' +
              /*  «Sınaq» YAZILMIR - iki sebeb (istifadeci tutdu):
                  1. Altdaki kart HER trialing muellime «Tam paket sizə
                     hədiyyədir» deyir; zolaq «Sınaq bitir» yazanda eyni
                     ekranda BIR seyin IKI adi olurdu.  Kart status-a
                     baxirdi, zolaq ise provider-e - el ile verilmis
                     sinaqda (provider='trial') sozler ayrilirdi.
                  2. Bil10-da «sınaq» IMTAHAN demekdir («Sınaq yığ və
                     tapşır», «rüb sınağına düşüb»).  «Sınaq bitir 3 okt»
                     imtahanin bitmesi kimi oxunur.
                  Bir seye bir ad: trialing = hədiyyə.  */
              (hd ? "Hədiyyə bitir" : "Növbəti ödəniş") + "</span><b>" + son +
              (dl != null && dl >= 0 ? " · " + dl + " gün" : "") + "</b></div>"
          : "") +
        //  30.09: «Sonra: hər şagird üçün X / ay» sətri CIXDI - qiymet yazilmir
        "" +
      "</div>";
    }
    var pct = lim > 0 ? Math.min(100, Math.round(used * 100 / lim)) : 0;
    var cls = pct >= 100 ? "bar full" : (pct >= 80 ? "bar warn" : "bar");
    return '<div class="bseat">' +
      '<div class="seat"><div><div class="num">' + used +
        ' <s>' + (lim > 1000000 ? "· limitsiz" : "/ " + lim) + "</s></div>" +
        '<div class="lbl">şagird yeri</div></div>' + pill + "</div>" +
      '<div class="' + cls + '"><i style="width:' + pct + '%"></i></div>' +
    "</div>";
  }

  /*  Odenis xatirlatmasi (165).  Iki hal:
      - vaxt kecib, guzest muddetindedir -> tund xeberdarliq, nece gun
        qaldigi yazilir (hesab hele tam isleyir)
      - odenisli abunenin bitmesine 7 gun ve ya az qalib -> sakit
        xatirlatma, bu ayin meblegi ile
      Sinaq abunesi giftCard()-dedir - burada tekrarlanmir.  */
  function payBar() {
    var old = document.getElementById("payBar");
    if (old) old.remove();
    var pl = ACC && ACC.plan;
    if (!pl || pl.days_left == null) return;
    var left = Number(pl.days_left);
    var grace = Number(pl.grace_days) || 0;
    //  Guzestde qalan gun: vaxt 2 gun evvel bitibse (left = -2) ve
    //  guzest 3 gundursa, hesab daha 1 gun isleyir.
    var over = left < 0;
    var qalan = over ? Math.max(0, grace + left) : left;
    if (!over && (pl.status !== "active" || left > 7)) return;

    var wa = (window.CFG && window.CFG.CONTACT_WHATSAPP) || "";
    var me = (CTX && CTX.profile && CTX.profile.full_name) || "";
    var href = wa
      ? "https://wa.me/" + wa.replace(/[^0-9]/g, "") + "?text=" +
        encodeURIComponent("Salam! Bil10 abunəsini uzatmaq istəyirəm." + (me ? " Hesab: " + me : ""))
      : "";
    var d = document.createElement("div");
    d.id = "payBar"; d.className = "demobar paybar" + (over ? " over" : "");
    d.innerHTML = "<span><b>" + (over
        ? "Abunənin vaxtı bitib"
        : (left === 0 ? "Abunə bu gün bitir" : "Abunə " + left + " gün sonra bitir")) +
      "</b> — " + (over
        ? (qalan > 0
            ? qalan + " gün ərzində ödəniş edilməsə yeni şagird əlavə etmək bağlanacaq. " +
              "Mövcud şagirdlər işləməkdə davam edir."
            : "Yeni şagird əlavə etmək bağlandı. Mövcud şagirdlər işləməkdə davam edir.")
        : ACC.students_used + " aktiv şagird · " + azn(pl.due_minor)) + "</span>" +
      (href ? '<a class="btn sm go" href="' + href + '" target="_blank" rel="noopener">' +
              "Ödəniş</a>" : "");
    var main0 = document.getElementById("band") || document.getElementById("main");
    main0.parentNode.insertBefore(d, main0);
  }

  /* ------------------------------------------------------ qrup siyahisi */
  /* ================================================================
     YENI GORUNUS (2026-09-22) - ON BAXIS, ACARIN ARXASINDA

     Muellim: «bir sehifede ferqli melumatlar olmasin, siyahi olsun».
     Siyahi hem XERITEDIR (ilk girenə «bu tetbiqde ne var» deyir), hem
     de VEZIYYET gosterir (sagda reqem).  Sehifenin FORMASI deyismir:
     birinci gun de, yuzuncu gun de eyni setirler durur - yalniz sag
     teref izahdan reqeme cevrilir.

     Acar: ?yeni=1 acir, ?yeni=0 baglayir, secim brauzerde qalir.
     Kohne ekran toxunulmaz - yoxlamalar ona baxir.
     Yeni sorgu YOXDUR: butun reqemler rpc_home-dadir.
     ================================================================ */
  var YENI = (function () {
    try {
        var q = /[?&]yeni=([01])/.exec(location.search || "");
        if (q) {
            localStorage.setItem("bil10_yeni", q[1]);
            return q[1] === "1";
        }
        var ls = localStorage.getItem("bil10_yeni");
        return ls !== "0";
    } catch (e) {
        return true;
    }
})();

  /*  23.09 (istifadeci, qeti): DERS SECIMI BAGLIDIR, FESIL SECIMI ACIQ.
      Sebeb olculdu: «Kvadrat kök. Həqiqi ədədlər» feslinde 51 sual var,
      HAMISI nisansiz - yeni sistem hansi sualin hansi derse aid oldugunu
      BILMIR.  Muellim 7 dersden 1-ni secib test yigsa, sagird hele
      kecilmemis 6 dersin sualini alir.  Bos duymeden pisdir: bos duyme
      muellimi esebilesdirir, yanlis test onu sagirdinin qarsisinda pis
      veziyyete salir.
      Acar yalniz bank her derse sual nisanladiqdan sonra acilir - onda
      sert data-dan gelmelidir (dersin nisanli sual sayi >= app.ders_min),
      bu sabit deyil.  Fesil sonundaki «test yig» TOXUNULMUR - orada
      butun material kecilib, hovuz dogrudur.

      FESIL checkbox-u da BAGLIDIR - ve o, muveqqeti guzest deyil:
      ARTIQDIR.  Eyni isi iki movcud yol gorur:
        bir fesilden test        -> feslin son dersindeki «test yig»
        bir nece fesilden qarisiq -> «rüb sınağı» (rpc_pack_exam, 135)
      Rub sinagi ustelik daha yaxsidir: planin butun kecilmis derslerini
      goturur ve EVVEL sinaqdan kecmis movzulari yadda saxlayir
      (plan_exams) - novbeti sinaq teze materialdan olur.
      Planda 10 fesil var; checkbox acilsa 9-unda sonuk durardi - ucuncu
      qapi, elave seligesizlik.  Kod qalir (bank hazir olanda ders
      seviyyesinde lazim ola biler), amma ekranda yoxdur.

      ISINME TESTI de bu acarin altindadir (23.09).  Kart «Dərsdən əvvəl
      beş sual — «<DERSIN ADI>» mövzusundan» yazirdi, rpc_pack_warm ise
      app.pack_topic ile VALIDEYN FESLI goturur (135:43) - vəd ders,
      hovuz fesil.  Ucunun EN PISI: isinme DERSDEN EVVEL gedir, yeni
      sagird feslin qalan derslerinden de sual alir ve onlarin hec
      birini gormeyib.  Ders basIamamis ugursuzluq tecrubesi.
      «Tezlikle qayidacaq» YAZILMADI - qesden: o vedin arxasinda tarix
      yoxdur (tek 8-ci sinif ucun ~900 sual lazimdir).  Tarixsiz ved
      bir muddet sonra ikinci yalana cevrilir.

      30.09: DERS TESTI bu bayraqdan CIXDI.  Qapi indi DERS-DERS acilir: server her plan
      setrinde ders_hazir deyir (app.ders_sual_sayi >= app.ders_min, db/903), «test yığ»
      yalniz hazir dersde cixir.  Bu bayraq YALNIZ uc yerde qalir - onlar hele FESIL
      hovuzundan yigir, ders nisani ile yox, ona gore bagli saxlanilib:
        · isinme (rpc_pack_warm -> app.pack_topic = valideyn fesil),
        · birge test secimi (generatorda 'any_tags' yoxdur: bir nece dersin nisani OR,
          «@>» ise AND teleb edir - 222 basliginda yazilib),
        · paketdeki isinme sutunu (eyni rpc_pack_warm).
      Hansini acmaq lazimdirsa, evvel hemin RPC dersin nisanini oxumalidir.  */
  var DERS_HAZIR = false;

  function yRow(o) {
    //  o: {ic, ad, alt, cip, cipCls, href, cls}
    return '<a class="mrow' + (o.cls ? " " + o.cls : "") + '" href="' + (o.href || "#/") + '">' +
      ic(o.ic, "mi") + '<span class="g"><b>' + esc(o.ad) + "</b>" +
        '<i>' + (o.altHtml || esc(o.alt || "")) + "</i></span>" +
      (o.cip ? '<span class="pctv ' + (o.cipCls || "") + '">' + esc(o.cip) + "</span>" : "") +
      ic("right", "ar") + "</a>";
  }
  function ySec(t) { return '<div class="msec">' + esc(t) + "</div>"; }

  /*  ICMAL (26.10, istifadecinin son maketi - «İcmal → Qrup → Şagird» merheleli baxis).
      Ümumi İcmalda YALNIZ: salam + tarix, «Qrup yarat» / «Test yığ», bugünkü dərs cədvəli,
      qruplarım cədvəli.  Qrupa aid netice ve xeberdarliqlar burada GOSTERILMIR - qrupun ve
      sagirdin sehifesindedir.  Evvel burada olanlar itmir:
        · yazili tapsiriq xeberdarligi, geriləyən / zeif movzu  -> Siqnallar (zeng);
        · «son 7 gunde test islemeyenler» (#/sus)               -> Siqnallar;
        · butun qruplarin neticeleri (#/nt)                     -> «Qruplarım» basliginda «Nəticələr».
      Zolaq (yasil kart) yoxdur: sade sehife basligi, nazik cedvel xetleri.  */
  var YNEWG = false;   //  «Qrup yarat» - Qruplar ekrani formani acsin (bir defelik)
  function bakuBugun() {
    var p = {};
    try {
      new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baku", year: "numeric", month: "2-digit", day: "2-digit" })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    } catch (e) {}
    var d = p.year ? new Date(Number(p.year), Number(p.month) - 1, Number(p.day)) : new Date();
    var ay = ["yanvar","fevral","mart","aprel","may","iyun","iyul","avqust","sentyabr","oktyabr","noyabr","dekabr"];
    return GUNTAM[d.getDay() === 0 ? 7 : d.getDay()] + ", " + d.getDate() + " " + ay[d.getMonth()];
  }
  function screenHomeYeni() {
    topTitle.textContent = ACC.name;
    var ad = (((CTX.profile && CTX.profile.full_name) || "").split(" ")[0] || "");
    /*  22.09: «Bil10-dan mesaj» karti yalniz KOHNE Icmalda var idi
        (#adminMsg + loadAdminMsg).  Yeni Icmala kocurulmemisdi - yeni
        gorunus acilanda butun admin mesajlari gorunmez olardi.  */
    show('<div id="adminMsg"></div>' +
      '<header class="phd" id="yHd"><div class="phd-t">' +
          "<h1>Salam" + (ad ? ", " + esc(ad) + " müəllim" : "") + "</h1>" +
          '<p id="ySub">' + esc(bakuBugun()) + "</p></div>" +
        '<div class="phd-a"><button type="button" class="btn" id="yNewG">' + ic("plus") + "Qrup yarat</button>" +
          '<button type="button" class="btn go" id="yGen">' + ic("plus") + "Test yığ</button></div></header>" +
      '<div id="yPkt"></div><div id="yBas"></div>' +
      '<section class="card yk" id="hWeek"><div class="skel">Yüklənir…</div></section>' +
      //  26.10 (istifadeci): «Nəticələr» kecidi yoxdur - neticeye QRUPUN icinden (Hesabat) kecilir
      '<section class="card yk" id="yQrp"><div class="ykh"><div><b>Qruplarım</b><span class="muted" id="yQrpSub"></span></div></div>' +
        '<div class="ysrch hide" id="yQs"><input type="search" id="yQq" placeholder="Qrup axtar" aria-label="Qrup axtar"></div>' +
        '<div class="ytb" id="yQt"><div class="ytr yth"><span>Qrup</span><span>Sinif</span><span>Şagird</span><span></span></div>' +
          '<div id="yMenu"><div class="skel">Yüklənir…</div></div></div>' +
        '<p class="muted gkp hide" id="yQnone">Bu adda qrup yoxdur.</p></section>' +
      '<div id="yAdm"></div><div id="yBax"></div>');
    main.classList.add("yig"); main.classList.add("yh");
    on("yGen", "click", function () { nav("#/gen"); });
    on("yNewG", "click", function () { YNEWG = true; nav("#/gs"); });
    on("yQq", "input", function () {
      var q = String($("yQq").value || "").toLocaleLowerCase("az").trim(), n = 0;
      Array.prototype.forEach.call(document.querySelectorAll("#yMenu .ytr"), function (r) {
        var hit = !q || String(r.getAttribute("data-ad") || "").indexOf(q) >= 0;
        r.classList.toggle("hide", !hit); if (hit) n++;
      });
      $("yQnone").classList.toggle("hide", n > 0);
    });
    loadAdminMsg();
    loadWeekYeni();
    var live = guard();
    Promise.all([homeData(), sb.rpc("rpc_groups_summary", {}).catch(function () { return null; }), loadLevels().catch(function () {})]).then(function (rr) {
      if (!live() || !$("yMenu")) return;
      yCiz(rr[0] || {}, rr[1]);
      //  Icmal ISLEK oldu - olcunun dayanacagi yer (180)
      suretYaz();
    }).catch(function () {
      if ($("yMenu")) $("yMenu").innerHTML = '<div class="skel">Məlumat alınmadı.</div>';
    });
  }

  function yCiz(v, gsum) {
    var st = v.stats || {};
    var nQ = Number(st.groups) || 0, nS = Number(st.students) || 0, nC = Number(st.attempts) || 0;
    var plan = ACC && ACC.plan ? ACC.plan : null;
    var gun = plan && plan.days_left !== null && plan.days_left !== undefined ? Number(plan.days_left) : null;
    if ($("yQrpSub")) $("yQrpSub").textContent = nQ ? nQ + " qrup · " + nS + " şagird" : "";

    //  ---- BASLANGIC karti: uc addim bitmeyibse (yeni muellime ilk addim - dizayn qaydasi 6)
    var ok = [nQ > 0, nS > 0, nC > 0];
    var bitdi = ok.filter(Boolean).length;
    var novbe = !ok[0] ? ["İlk qrupunuzu yaradın", "#/gs"]
              : (!ok[1] ? ["Şagird əlavə edin", "#/gs"]
                        : ["İlk testi tapşırın", "#/gen"]);
    $("yBas").innerHTML = bitdi === 3 ? "" :
      '<a class="card bsl" href="' + novbe[1] + '">' +
        '<span class="bh1"><span>Başlanğıc</span><b>' + bitdi + " / 3 tamamlandı</b></span>" +
        '<span class="gb"><i style="width:' + (bitdi * 100 / 3) + '%"></i></span>' +
        '<span class="nv">' + esc(novbe[0]) + ic("right") + "</span></a>";

    //  ---- paket bitir - qrupa aid deyil, hesabin isidir: bir sakit setir
    $("yPkt").innerHTML = gun !== null && gun <= 7
      ? '<a class="ypkt" href="#/me">' + ic("star") + "<span>Paketiniz <b>" + gun + " gün</b> sonra bitir — şagirdləriniz dayanmasın.</span>" + ic("right") + "</a>"
      : "";

    //  ---- QRUPLARIM cedveli: qrup · sinif · sagird sayi · «Qrupa keç» (netice YOX - qrupun sehifesindedir)
    var gs = gsum || [];
    var lvAd = function (code) {
      var l = (LEVELS || []).filter(function (x) { return String(x.code) === String(code); })[0];
      return l ? l.name : "";
    };
    /*  26.10 (istifadeci): QRUPSUZ yeni muellim - qisa izah ve bir esas duyme.  Bos cedvel, «cədvəl
        qurulmayıb» ve 0/3 baslangic karti eyni anda cixmir: ilk addim tekdir.  */
    var qrupsuz = !gs.length && !nQ;
    if (qrupsuz) {
      if ($("hWeek")) $("hWeek").classList.add("hide");
      $("yBas").innerHTML = "";
      if ($("yQt")) $("yQt").classList.add("hide");
      if ($("yQrpSub")) $("yQrpSub").textContent = "";
      $("yQrp").insertAdjacentHTML("beforeend",
        '<div class="ybos" id="yBos"><p>Qrup — şagirdlərinizin siyahısıdır. Qrupu yaradın, şagirdləri əlavə edin: ' +
          "hər şagird öz kodu ilə girib verdiyiniz testi işləyəcək, nəticə özü sizə gələcək.</p>" +
          '<button type="button" class="btn go" id="yFirstG">' + ic("plus") + "İlk qrupunu yarat</button></div>");
      on("yFirstG", "click", function () { YNEWG = true; nav("#/gs"); });
    }
    $("yMenu").innerHTML = gs.length
      ? gs.map(function (g) {
          var sn = lvAd(g.level);
          return '<a class="ytr mrow" href="#/g/' + esc(g.id) + '" data-ad="' + esc(String(g.name || "").toLocaleLowerCase("az")) + '">' +
            '<span class="ytq"><b>' + esc(g.name) + "</b><i>" + esc(sn ? sn + " · " : "") + (Number(g.students) || 0) + " şagird</i></span>" +
            '<span class="yts">' + esc(sn || "—") + "</span>" +
            '<span class="ytn">' + (Number(g.students) || 0) + "</span>" +
            '<span class="ytk">Qrupa keç ' + ic("right") + "</span></a>";
        }).join("")
      : (qrupsuz ? "" : yRow({ ic: "plus", ad: "Qruplar", href: "#/gs", alt: nQ + " qrup" }));
    if ($("yQt")) $("yQt").classList.toggle("bos", !gs.length);
    //  axtaris yalniz qrup coxdursa (5+) - az qrupda artiq secim olardi
    if ($("yQs")) $("yQs").classList.toggle("hide", gs.length < 5);

    /*  Idareetme bendi KOHNE Icmalda var idi, yenisinde unudulmusdu -
        admin panele yalniz unvanla gire bilirdi (istifadeci tutdu:
        «admin səhifəsində admin panelə giriş üçün buton var idi, hanı o?»).
        Saygac deyil, GIRIS NOKTESIDIR - admin ucun her halda gorunur.  */
    $("yAdm").innerHTML = isAdmin()
      ? '<div class="card pad0 menu">' + yRow({ ic: "group", ad: "İdarəetmə", href: "#/adm",
          altHtml: '<span id="yAdmSub">Hesablar və abunələr (admin)</span>' }) + "</div>" : "";
    if (isAdmin()) {
      sb.rpc("rpc_admin_feedback_count", {}).then(function (n) {
        var e = $("yAdmSub");
        if (e && n > 0) e.innerHTML = "Hesablar, abunələr · <b>" + n + " yeni müraciət</b>";
      }).catch(function () {});
    }

    //  ---- ele-bele baxan adam ucun: yalniz bos hesabda
    $("yBax").innerHTML = bitdi ? "" :
      ySec("Elə-belə baxmaq istəyirsiniz?") +
      '<div class="card pad0 menu">' +
        yRow({ ic: "chart", ad: "Nümunə hesaba bax", href: "#/demo",
               alt: "dolu hesab — heç nə qurmadan görün" }) +
      "</div>";
  }

  /*  Bugünkü dərslər (yeni Icmal): saat · qrup · «Qrupa keç».  Cedvel qurulmayibsa ilk addim yazilir
      (harada qurulur).  Davamiyyet qrupun ozunde (Dəftər) alinir; «alınıb ✓» burada da gorunur.  */
  function loadWeekYeni() {
    var live = guard();
    sb.rpc("rpc_week", {}).then(function (w) {
      if (!live()) return;
      var box = $("hWeek");
      if (!box) return;
      var hd = function (sag) { return '<div class="ykh"><div><b>Bugünkü dərslər</b></div>' + (sag || "") + "</div>"; };
      if (!w || !w.on) {
        box.innerHTML = hd() + '<p class="muted gkp" id="wkNone">Dərs cədvəli qurulmayıb. Qrupun «Dəftər» bölməsində dərs günlərini və saatını yazın — bugünkü dərslər burada görünəcək.</p>';
        return;
      }
      var gun = (w.days || []).filter(function (x) { return x.hal !== "moved_out"; });
      var bugun = gun.filter(function (x) { return x.date === w.today; });
      var sonra = gun.filter(function (x) { return x.date > w.today && x.hal !== "cancelled"; });
      var h = hd(gun.length ? '<button type="button" class="gkm" id="wkAll" aria-expanded="false">Bütün həftə ' + ic("right") + "</button>" : "");
      if (bugun.length) {
        h += '<div class="ytb"><div class="ytr yth wk3"><span>Saat</span><span>Qrup</span><span></span></div>' +
          bugun.map(function (x) {
            var legv = x.hal === "cancelled";
            return '<a class="ytr wk3' + (legv ? " off" : "") + '" href="#/g/' + esc(x.class_id) + '" data-wkg="' + esc(x.class_id) + '">' +
              '<span class="ytt">' + esc(x.time) + "</span>" +
              '<span class="ytq"><b>' + esc(x["class"]) + "</b>" +
                (legv ? "<i>ləğv edilib</i>" : (x.hal === "moved_in" ? "<i>köçürülüb</i>" : (x.done ? '<i class="pok">davamiyyət alınıb ✓</i>' : ""))) + "</span>" +
              '<span class="ytk">Qrupa keç ' + ic("right") + "</span></a>";
          }).join("") + "</div>";
      } else {
        var n = sonra[0];
        h += '<p class="muted gkp" id="wkToday">Bu gün dərs yoxdur.' + (n ? " Növbəti: <b>" + esc(haftaAz(n.date)) + " " + esc(n.time) + "</b> · " + esc(n["class"]) : "") + "</p>";
      }
      h += hefteFold(w, gun);
      box.innerHTML = h;
      on("wkAll", "click", function () {
        var f = box.querySelector("details.wkf"), b = $("wkAll");
        if (!f) return;
        f.open = !f.open;
        b.setAttribute("aria-expanded", f.open ? "true" : "false");
        if (f.open && f.scrollIntoView) f.scrollIntoView({ block: "nearest" });
      });
    }).catch(function () { var b = $("hWeek"); if (b) b.innerHTML = ""; });
  }

  /*  NETICELER (#/nt) - yalniz yeni gorunusde.  Evvel Icmaldaki
      «Nəticələr» setri «#/gs»-e, Qruplar siyahisina aparirdi: muellim
      netice axtarirdi, qrup ADLARINI tapirdi.  Indi sehifenin ozu var
      ve dord suala cavab verir: umumi hal nedir · hansi qrup geridedir ·
      hansi movzu zeifdir · kim ne yazdi.
      Reqemler iki cagiriadan gelir - rpc_home (umumi, zeif movzular,
      son cavablar; onsuz da keşdedir) ve rpc_groups_summary (218:
      qrup uzre orta).  Ikincisini rpc_home-a qatmadim: o, ilk acilis
      yolundadir, agirlasdirmaq olmaz.  */
  function screenResults() {
    topTitle.textContent = "Nəticələr";
    bandHead({
      back: { id: "ntBack", label: "Geri" }, eye: "Nəticələr",
      title: "Nəticələr",
      sub: "Qrup, mövzu və şagird — üçü də burada."
    });
    show('<div id="ntUst"><div class="card"><div class="skel">Yüklənir…</div></div></div>' +
         '<div id="ntQ"></div><div id="ntZ"></div><div id="ntS"></div>');
    on("ntBack", "click", function () { goBack("#/"); });
    var live = guard();
    Promise.all([
      homeData(),
      sb.rpc("rpc_groups_summary", {}).catch(function () { return []; })
    ]).then(function (rr) {
      if (!live() || !$("ntUst")) return;
      ntCiz(rr[0] || {}, rr[1] || []);
    }, function (e) {
      if (!live() || !$("ntUst")) return;
      $("ntUst").innerHTML = '<div class="card">' + msg("warn", fail(e)) + "</div>";
    });
  }

  /*  Bu hefte (son 7 gun) / kecen hefte (7-14 gun) - Icmal ve Neticeler EYNI cumleni
      yazir (932).  Ferq faiz BENDI-dir.  */
  /*  Hesabatin dovru: abuneli hesabda butun dovr, abunesizde son N gun (server «since»,
      app.free_history_days).  «orta» yazilan her yerde bu soz yanindadir (932).  */
  function dovrSoz(r) {
    if (!r || !r.since) return "bütün dövr";
    var g = Math.max(1, Math.round((Date.now() - new Date(r.since).getTime()) / 864e5));
    return "son " + g + " gün";
  }

  function haftaFerq(st) {
    var aw = st.avg_w, apw = st.avg_pw;
    if (aw !== null && aw !== undefined && apw !== null && apw !== undefined) {
      var fr = Math.round(Number(aw) - Number(apw));
      return fr === 0 ? "keçən həftə ilə eyni"
        : "keçən həftəyə görə " + (fr > 0 ? "+" : "−") + Math.abs(fr) + " bənd";
    }
    if (aw !== null && aw !== undefined) return "son 7 gün: " + Math.round(Number(aw)) + "%";
    return "";
  }

  function ntCiz(v, gs) {
    var st = v.stats || {}, nC = Number(st.attempts) || 0;
    /*  ---- UST SETIR: uc reqem + bir cumlelik gedisat.  «Keçən həftə
        53%» demek muellime hec ne demirdi - indi FERQ yazilir.  */
    var trend = haftaFerq(st);
    $("ntUst").innerHTML = nC
      //  932: «orta» butun dovrdur - yazilir; «cavab» deyil, TEST (cehd) sayidir
      ? '<div class="rstat"><span><b>' + pct(st.avg) + "%</b>orta · bütün dövr</span>" +
        "<span><b>" + nC + "</b>test</span>" +
        "<span><b>" + (Number(st.students) || 0) + "</b>şagird</span>" +
        (trend ? '<span class="ntt">' + esc(trend) + "</span>" : "") + "</div>"
      : '<div class="card pad0"><div class="empty"><div class="ic">' + ic("chart") + "</div>" +
        "<b>Hələ nəticə yoxdur</b>Şagird ilk testi yazandan sonra bu səhifə dolur." +
        "</div></div><div class=\"spacer\"></div>";

    /*  ---- QRUPLAR: hansina baxmali oldugunu reng deyir.
        Setirde «N zeif movzu» YAZILMIR: o sayi bu sehifede iki ayri
        qayda ile hesablayirdiq (rpc_home siqnallari / qrup hesabati)
        ve eyni qrup ucun ferqli reqem cixirdi.  Zeif movzular onsuz
        da asagida oz bolmesindedir, qrup adi ile birlikde.  */
    $("ntQ").innerHTML = !gs.length ? "" :
      ySec("Qruplar") + '<div class="card pad0 menu">' + gs.map(function (g) {
        var n = Number(g.attempts) || 0, fz = n ? pct(g.avg) : null;
        //  932/Sira 2.4: «cavab» DEYIL - bu TEST (cehd) sayidir; «cavab» suala verilen cavabdir
        var alt = n
          ? n + " test · " + (Number(g.students) || 0) + " şagird" +
            (g.last_at ? " · son " + agoAz(g.last_at) : "")
          : (Number(g.students) ? "hələ test yazan yoxdur" : "şagird əlavə edin");
        return '<a class="mrow" href="#/r/' + esc(g.id) + '">' + ic("group", "mi") +
          '<span class="g"><b>' + esc(g.name) + "</b><i>" + esc(alt) + "</i>" +
          (fz !== null
            ? '<span class="rbar"><i class="' + pctCls(fz) + '" style="width:' + fz + '%"></i></span>'
            : "") + "</span>" +
          (fz !== null ? '<span class="pctv ' + pvCls(fz) + '">' + fz + "%</span>" : "") +
          ic("right", "ar") + "</a>";
      }).join("") + '</div><div class="spacer"></div>';

    /*  ---- ZEIF MOVZULAR: butun qruplar uzre bir siyahi.  Setir hansi
        qrupda oldugunu ve KIMIN zeif oldugunu deyir - muellim hesabata
        girmeden ne edeceyini bilir.  */
    var tz = (v.topics || []).filter(function (t) { return t && t.name; });
    $("ntZ").innerHTML = !tz.length ? "" :
      ySec("Zəif mövzular") + '<div class="card pad0">' + tz.map(function (t) {
        var r = Number(t.avg) || 0, b = topicBand(r);
        var ws = t.weak || [];
        //  23.10 (Sira 2.2): movzu setri MOVZUNUN zeif sagirdlerine (#/zm) aparir - Icmaldaki
        //  eyni setir kimi.  Evvel qrup hesabatina (#/r) aparirdi, orada «Ne etmeli» basqa
        //  movzu deyirdi: «Statistika»ya basan muellim «Paralellik» gorurdu.
        return '<a class="mrow tpy" href="#/zm/' + esc(t.class_id || "") + "/" + esc(t.id || "") + '">' +
          '<span class="g"><b>' + esc(t.name) + "</b><i>" +
          esc(t["class"] || "") +
          (ws.length
            ? " · zəif: " + ws.slice(0, 3).map(function (x) {
                return esc(firstName(x.name) || x.name); }).join(", ") +
              (ws.length > 3 ? " və daha " + (ws.length - 3) : "")
            : " · " + (Number(t.weak_n) || 0) + " şagird") + "</i>" +
          '<span class="rbar"><i class="' + pctCls(r) + '" style="width:' + r + '%"></i></span>' +
          "</span>" +
          '<span class="tchip t' + b[0] + '">' + b[1] + " · " + pct(r) + "%</span></a>";
      }).join("") + '</div><div class="spacer"></div>';

    /*  ---- SON CAVABLAR: kim, hansi test, nece faiz, ne vaxt.
        Bes setir - sual «son vaxtlar ne oldu?»dur, tam siyahi deyil;
        sekkiz setirde bolme sehifenin yarisini yeyirdi.  */
    var rc = (v.recent || []).slice(0, 5);
    $("ntS").innerHTML = !rc.length ? "" :
      ySec("Son cavablar") + '<div class="card pad0 menu">' + rc.map(function (a) {
        var fz = pct(a.percent);
        /*  Setir sagirdin ADINI yazir - basilanda da SAGIRDIN hesabati
            acilir (219).  Evvel qrupa aparirdi: setir bir sey ved edir,
            basqa sey verirdi.  student_id yoxdursa (kohne cavab) qrupa
            qayidir - olu kecid olmasin.
            Eyni «check» nisani bes defe tekrarlanirdi; adin bas herfi
            setirleri bir-birinden ayirir (sagird siyahisi ile eyni dil).  */
        var hd = a.student_id && a.class_id
          ? "#/s/" + esc(a.student_id) + "/" + esc(a.class_id)
          : "#/r/" + esc(a.class_id || "");
        return '<a class="mrow" href="' + hd + '">' +
          av(a.student) +
          '<span class="g"><b>' + esc(a.student || "") + "</b><i>" +
          esc(a.test || "") + (a["class"] ? " · " + esc(a["class"]) : "") +
          (a.at ? " · " + agoAz(a.at) : "") + "</i></span>" +
          '<span class="pctv ' + pvCls(fz) + '">' + fz + "%</span>" +
          ic("right", "ar") + "</a>";
      }).join("") + "</div>";
  }

  /*  SESSIZ SAGIRDLER (#/sus) - yalniz yeni gorunusde.
      Icmaldaki «10 şagird bir həftədir səssizdir» setri «#/gs»-e
      aparirdi; istifadeci hakli soruşdu: «hanı 10 şagird?».  Setir
      ADLARI ved edir - indi adlari verir.  Her setirden sagirdin oz
      hesabatina kecilir; orada kodu gondermek ve tapsiriq vermek var.  */
  function screenSilent() {
    //  30.10 (audit): ad Icmal/Siqnallar setri ile eyni («son 7 gündə test işləməyib»); her setirde hazir xatirlatma metni
    topTitle.textContent = "Test işləməyənlər";
    bandHead({
      back: { id: "suBack", label: "Geri" }, eye: "Şagirdlər",
      title: "Son 7 gündə test işləməyənlər",
      sub: "Xatırlatma mətnini kopyalayıb WhatsApp-da göndərin."
    });
    show('<div id="suBox"><div class="card"><div class="skel">Yüklənir…</div></div></div>');
    on("suBack", "click", function () { goBack("#/"); });
    var live = guard();
    Promise.all([
      sb.rpc("rpc_silent_students", {}),
      //  giris kodu (hele girmeyene kod metni gedir) - siyahi RPC-si kodu qaytarmir
      sb.select("students", { select: "id,login_code", eq: { account_id: ACC.id, is_active: true } }).catch(function () { return []; })
    ]).then(function (rr) {
      var ls = rr[0];
      if (!live() || !$("suBox")) return;
      ls = ls || [];
      var KOD = {};
      (rr[1] || []).forEach(function (x) { KOD[x.id] = x.login_code; });
      if (!ls.length) {
        $("suBox").innerHTML = '<div class="card pad0"><div class="empty">' +
          '<div class="ic">' + ic("check") + "</div>" +
          "<b>Hamı test işləyib</b>Son 7 gündə hər şagird ən azı bir test işləyib.</div></div>";
        return;
      }
      var url = (window.CFG && window.CFG.STUDENT_URL) || "";
      function xatirla(s) {
        if (!(s.seen_at || s.last_at) && KOD[s.id]) return stuCodeText({ full_name: s.full_name, login_code: KOD[s.id] });
        //  diger xatirlatmalar kimi - ailenin oxuyacagi dilde
        return "Salam! " + (firstName(s.full_name) || s.full_name) + " son bir həftədə Bil10-da test işləməyib." +
          (url ? "\nGirmək üçün: " + url : "") + "\nÖz kodu ilə daxil olsun — tapşırıqlar «Tapşırıqlar»da görünür.";
      }
      //  qruplara bolunur: muellim adətən bir qrupa tapsiriq verir
      var qr = [], say = {};
      ls.forEach(function (s) {
        var k = s.class_id || "";
        if (!say[k]) { say[k] = { ad: s["class"] || "Qrupsuz", id: k, st: [] }; qr.push(say[k]); }
        say[k].st.push(s);
      });
      var ALL = [];
      $("suBox").innerHTML = qr.map(function (g) {
        return ySec(g.ad + " · " + g.st.length + " nəfər") +
          '<div class="card pad0 menu">' + g.st.map(function (s) {
            /*  «Ne vaxtdan?» sualina durust cavab: hec vaxt islemeyibse
                onu deyirik, islemisdise SON tarixi.  «Bir hefte» yazmaq
                iki ay susan sagird ucun yalan olardi.  */
            var alt = s.last_at ? "son cavab: " + agoAz(s.last_at)
                    : (s.seen_at ? "girib, heç vaxt test işləməyib"
                                 : "hələ girməyib — kodu göndərin");
            ALL.push(s);
            return '<div class="surow"><a class="mrow" href="#/s/' + esc(s.id) + "/" + esc(s.class_id || "") + '">' +
              av(s.full_name) +
              '<span class="g"><b>' + esc(s.full_name) + "</b><i>" +
              (s.seen_at || s.last_at ? esc(alt) : '<span class="qr">' + esc(alt) + "</span>") +
              "</i></span>" + ic("right", "ar") + "</a>" +
              '<button type="button" class="btn sm ghost suxat" data-sx="' + (ALL.length - 1) + '" aria-label="Xatırlatma mətnini kopyala">' +
                ic("copy") + "<span>Xatırlat</span></button></div>";
          }).join("") + "</div>" +
          (g.id ? '<div class="suact"><a class="btn sm" href="#/a/' + esc(g.id) + (YENI ? "/t" : "") + '">' +
                  ic("clip") + "«" + esc(g.ad) + "» qrupuna tapşırıq ver</a></div>" : "") +
          '<div class="spacer"></div>';
      }).join("");
      Array.prototype.forEach.call($("suBox").querySelectorAll("[data-sx]"), function (b) {
        b.addEventListener("click", function () { copyText(xatirla(ALL[Number(b.getAttribute("data-sx"))]), b); });
      });
    }, function (e) {
      if (!live() || !$("suBox")) return;
      $("suBox").innerHTML = '<div class="card">' + msg("warn", fail(e)) + "</div>";
    });
  }

  /*  «Xatırla» mesajlari (etmeyenler sehifesi VE sagird hesabati EYNI metni verir).
      Mesaj sagirdin yox AILENIN oxuyacagi kimi yazilir.  Test adi yalniz DEQIQ bilinende:
      sagirdin ust-uste dusen aciq tapsiriqlari sayi gozleyen testlerin sayina beraberdirse
      hamisi gozleyir; yoxsa (bezisini edib) hansi oldugu bilinmir - yalniz say, ad uydurulmur.  */
  function pendTitles(items, n, sid) {
    var tpq = (items || []).filter(function (a) {
      return a.open !== false && (!a.student_id || a.student_id === sid);
    });
    return tpq.length === n ? tpq.map(function (a) { return "«" + a.title + "»"; }) : [];
  }
  function hwMsgText(name, hw, url) {
    return "Salam! " + (firstName(name) || name) + " üçün Bil10-da ev tapşırığı gözləyir: «" +
      String(hw.body || "").replace(/\s+/g, " ").trim() + "»." +
      (hw.due ? "\nSon tarix: " + hwDay(hw.due) + "." : "") +
      (url ? "\nGirmək üçün: " + url : "") +
      "\nÖz kodu ilə daxil olsun — «Tapşırıqlar»da görünür.";
  }
  function testMsgText(name, n, basl, url) {
    return "Salam! " + (firstName(name) || name) + " üçün Bil10-da " +
      (basl.length ? (n > 1 ? n + " test gözləyir: " : "test gözləyir: ") + basl.join(", ") + "."
                   : (n > 1 ? n + " test gözləyir." : "test gözləyir.")) +
      (url ? "\nGirmək üçün: " + url : "") +
      "\nÖz kodu ilə daxil olsun — «Tapşırıqlar»da görünür.";
  }

  /*  TAPSIRIGI ETMEYENLER (#/ht/<qrup>) - yalniz yeni gorunusde.
      Icmalda «2 şagird yazılı tapşırığı etməyib» setri var; evvel qrup
      menyusuna aparirdi, adlar asagida idi (29.09, istifadeci: «belə
      qalsın?»).  Indi setir de, sehife de EYNI sorgudan (rpc_lesson_prep)
      gelir: yazili tapsirigi etmeyenler + testi islemeyenler, her birinin
      yaninda «Xatırlat» - hazir mesaj kopyalanir (WhatsApp duymesi yox).  */
  /*  hisse (26.10): «t» - yalniz test isləməyənlər, «h» - yalniz yazili tapsirigi etmeyenler.
      Setir «4 şagird testi işləməyib» deyirse, acilan sehife ELE o 4 adla baslamalidir (CLAUDE.md
      mexaniki siyahi 1) - evvel yazili bolme birinci idi ve basqa say gosterirdi.  Hissesiz - ikisi.  */
  function screenUndone(gid, hisse) {
    topTitle.textContent = "Tapşırığı etməyənlər";
    show('<div id="htBox"><div class="card"><div class="skel">Yüklənir…</div></div></div>');
    var live = guard();
    Promise.all([
      sb.rpc("rpc_lesson_prep", { p_class_id: gid }),
      sb.rpc("rpc_class_students", { p_class_id: gid }).catch(function () { return null; }),
      sb.select("classes", { select: "id,name", eq: { id: gid } }).catch(function () { return []; }),
      sb.rpc("rpc_class_assignments", { p_class_id: gid }).catch(function () { return null; })
    ]).then(function (rr) {
      if (!live() || !$("htBox")) return;
      var d = rr[0] || {}, hw = d.hw || null, und = hw ? (hw.undone || []) : [];
      var pend = d.pending || [];
      var cn = ((rr[2] || [])[0] || {}).name || "";
      var ids = {};
      (((rr[1] || {}).students) || []).forEach(function (x) { ids[String(x.full_name || "")] = x.id; });
      bandHead({
        back: { id: "htBack", label: "Geri" }, eye: "Ev tapşırığı",
        title: hisse === "t" ? "Testi işləməyənlər" : (hisse === "h" ? "Yazılı tapşırığı etməyənlər" : "Tapşırığı etməyənlər"),
        sub: esc(cn)
      });
      on("htBack", "click", function () { goBack("#/"); });
      var url = (window.CFG && window.CFG.STUDENT_URL) || "";
      var msgs = [];     //  düymə nömrəsi -> mesaj mətni
      function row(name, sid, alt, text) {
        msgs.push(text);
        var lnk = sid ? "#/s/" + esc(sid) + "/" + esc(gid) : "#/g/" + esc(gid) + "/s";
        return '<div class="mrow udr"><a class="udl" href="' + lnk + '">' + av(name) +
          '<span class="g"><b>' + esc(name) + "</b><i>" + esc(alt) + "</i></span></a>" +
          '<button type="button" class="btn sm ghost" data-ud="' + (msgs.length - 1) + '">Mesajı kopyala</button></div>';
      }
      var h = "";
      if (hw && hisse !== "t") {
        h += ySec("Yazılı tapşırıq · " + (und.length ? und.length + " şagird etməyib" : "hamı edib"));
        h += '<div class="card udt"><div class="udb">' + esc(hw.body) + "</div>" +
          '<div class="muted">' + (hw.personal ? "yalnız " + esc(firstName(hw.student || "") || hw.student || "") : "bütün qrup") +
          (hw.due ? " · son tarix " + hwDay(hw.due) : "") + "</div></div>" +
          '<div class="spacer"></div>';
        if (und.length) {
          h += '<div class="card pad0 menu">' + und.map(function (n) {
            var fn0 = firstName(n) || n;
            return row(n, ids[n] || "", "yazılı tapşırığı etməyib", hwMsgText(n, hw, url));
          }).join("") + "</div>";
        } else {
          h += '<div class="card pad0"><div class="empty"><div class="ic">' + ic("check") +
            "</div><b>Hamı edib</b>Bu tapşırığı etməyən şagird yoxdur.</div></div>";
        }
        h += '<div class="spacer"></div>';
      }
      if (d.open && hisse !== "h") {
        h += ySec("Test · " + (pend.length ? pend.length + " şagird işləməyib" : "hamı işləyib"));
        if (pend.length) {
          h += '<div class="card pad0 menu">' + pend.map(function (x) {
            var n = Number(x.n) || 1;
            //  951 (UX-07): adlar serverin EYNI siyahisindan (say = siyahi); kohne bazada evvelki yol
            var basl = Array.isArray(x.items) ? x.items.map(function (i) { return "«" + i.title + "»"; })
                                              : pendTitles((rr[3] || {}).items, n, x.student_id);
            return row(x.name, x.student_id,
              n + " test gözləyir" + (basl.length ? " · " + basl.join(", ") : ""),
              testMsgText(x.name, n, basl, url));
          }).join("") + "</div>";
        } else {
          h += '<div class="card pad0"><div class="empty"><div class="ic">' + ic("check") +
            "</div><b>Hamı işləyib</b>Gözləyən test qalmayıb.</div></div>";
        }
        h += '<div class="spacer"></div>';
      }
      if (!hw && !d.open) {
        h = '<div class="card pad0"><div class="empty"><div class="ic">' + ic("check") +
          "</div><b>Açıq tapşırıq yoxdur</b>Bu qrupa hələ test və ya yazılı tapşırıq verilməyib.</div></div>";
      }
      //  09.10 (istifadeci): Tapsiriqlar ekranindaki «etməyənlər →»-dan gelibse bu setir ELE ORAYA qaytarirdi (dovr).
      //  Yalniz basqa yerden (Icmal) gelende lazimdir.
      var prevH = HIST.length ? String(HIST[HIST.length - 1] || "") : "";
      if (prevH.indexOf("#/a/" + gid) !== 0) {
        h += '<div class="card pad0 menu">' + yRow({ ic: "clip", href: "#/a/" + esc(gid),
          ad: "Tapşırıqlara bax", alt: "verilmiş testlər və yazılı tapşırıqlar" }) + "</div>";
      }
      $("htBox").innerHTML = h;
      Array.prototype.forEach.call($("htBox").querySelectorAll("[data-ud]"), function (b) {
        b.addEventListener("click", function () { copyText(msgs[Number(b.getAttribute("data-ud"))], b); });
      });
    }, function (e) {
      if (!live() || !$("htBox")) return;
      $("htBox").innerHTML = '<div class="card">' + msg("warn", fail(e)) + "</div>";
    });
  }

  /*  ZEIF SAGIRDLER - BIR MOVZU UZRE (#/zm/<qrup>/<movzu>)
      Istifadeci: «ilkinde say ver, açılanda həmin şagirdləri göstərsin».
      Evvel Icmal setri «5 şagird» deyirdi, qrup hesabatini acirdi, orada
      «7 şagird» yazilirdi - iki ayri qayda idi (220-ye bax).  Indi setir
      de, bu sehife de EYNI sorgudan gelir: say ile siyahi ust-uste dusur.  */
  function screenTopicWeak(gid, tid) {
    topTitle.textContent = "Zəif şagirdlər";
    show('<div id="zmBox"><div class="card"><div class="skel">Yüklənir…</div></div></div>');
    var live = guard();
    sb.rpc("rpc_topic_weak", { p_class_id: gid, p_topic_id: tid }).then(function (d) {
      if (!live() || !$("zmBox")) return;
      d = d || {};
      var tp = d.topic || {}, st = d.students || [], cl = d["class"] || {};
      bandHead({
        back: { id: "zmBack", label: "Geri" }, eye: "Zəif şagirdlər",
        title: tp.name || "Mövzu",
        sub: esc(cl.name || "") + (d.ratio !== null && d.ratio !== undefined
          ? " · qrup ortalaması " + pct(d.ratio) + "%" : "")
      });
      on("zmBack", "click", function () { goBack("#/"); });
      if (!st.length) {
        $("zmBox").innerHTML = '<div class="card pad0"><div class="empty">' +
          '<div class="ic">' + ic("check") + "</div>" +
          "<b>Zəif şagird yoxdur</b>Bu mövzuda hamı 60%-dən yuxarı yazıb.</div></div>";
        return;
      }
      /*  Setir ne deyir: kim · bu movzuda nece sualdan nece duz · faiz.
          «4 / 11 düz» faizden durustdur - muellim az cavabla cixarilan
          faize inanmir, ona gore ham reqem de yazilir.  */
      $("zmBox").innerHTML =
        ySec(st.length + " şagird · 60%-dən aşağı") +
        '<div class="card pad0 menu">' + st.map(function (s) {
          var r = pct(s.ratio);
          return '<a class="mrow" href="#/s/' + esc(s.id) + "/" + esc(gid) + '">' +
            av(s.name) +
            '<span class="g"><b>' + esc(s.name) + "</b>" +
              "<i>" + s.ok + " / " + s.n + " düz</i>" +
              '<span class="rbar"><i class="' + pctCls(r) + '" style="width:' + r + '%"></i></span>' +
            "</span>" +
            '<span class="pctv ' + pvCls(r) + '">' + r + "%</span>" +
            ic("right", "ar") + "</a>";
        }).join("") + "</div>" +
        '<div class="spacer"></div>' +
        '<button class="btn go wide" id="zmGen">' + ic("gen") +
          "Bu mövzudan təkrar testi yığ</button>";
      //  Sira 3 (934): test YALNIZ bu siyahidaki sagirdlere gedir (secim generatorda deyisir)
      on("zmGen", "click", function () { remedialGen(gid, [tp], null, (st || []).map(function (x) { return { id: x.id, name: x.name }; })); });
    }, function (e) {
      if (!live() || !$("zmBox")) return;
      $("zmBox").innerHTML = '<div class="card">' + msg("warn", fail(e)) + "</div>";
    });
  }

  function screenHome() {
    if (YENI) return screenHomeYeni();
    topTitle.textContent = ACC.name;
    show("");
    var used = ACC.students_used, lim = ACC.students_limit;
    var pct = lim > 0 ? Math.min(100, Math.round(used * 100 / lim)) : 0;
    var ad = ((CTX.profile && CTX.profile.full_name) || "").split(" ")[0];
    payBar();

    var html =
      //  160: qosulana hediyye paket karti (sinaq abunesi varsa)
      '<div id="adminMsg"></div>' + giftCard() + pulsuzKart() +
      /*  Bos hesabda (qrup yoxdur) bu blok gizlenir ve "Qrup yarat"
          formasi basliğin altina qalxir - yeni muellim ilk isi
          sehifenin dibinde axtarmasin (loadGroups).  */
      /*  BASLANGIC (16.09): uc addimli kart - bos hesab (qrup yoxdur),
          sagirdsiz qrup, testsiz qrup.  Olcu: 6 qeydiyyatdan 3-u panele
          girib qrup yaratmadi - «Qrup yarat» duymesi bes etmirdi.  */
      '<div id="onb" hidden></div>' +
      //  209: «Bu gün» - muellimin gundelik bir deqiqesi.  Reqem yox,
      //  EMELIYYAT: dunen kim isledi, kim susur, indi ne gondermeli.
      '<div id="hBugun"></div>' +
      '<div id="hTop">' +
      /* Reqemler bir baxisda - her biri ayrica kart (Bolt eskizi) */
      '<div class="tiles" id="hTiles">' +
        '<div class="tile a"><i class="ti">' + ic("group") + "</i><b>—</b><span>qrup</span></div>" +
        '<div class="tile b"><i class="ti">' + ic("doc") + "</i><b>—</b><span>test</span></div>" +
        '<div class="tile c"><i class="ti">' + ic("person") + "</i><b>—</b><span>şagird</span></div>" +
        '<div class="tile d"><i class="ti">' + ic("chart") + "</i><b>—</b><span>orta bal</span></div>" +
      "</div>" +
      //  genis ekranda iki sutun: solda tehluke zonasi, sagda son neticeler
      //  177: cedvel qurulubsa «bu gün dərs var» karti buraya gelir.
      //  Qurulmayibsa qab BOS qalir - bos kart cixmir (istifadeci qaydasi).
      '<div id="hWeek"></div>' +
      '<div class="hcols"><div id="hAlerts"></div><div id="hRecent"></div></div>' +
      '<div id="hTop5"></div>' +
      //  sagird yeri gostericisi zolagin sag terefindedir (asagida);
      //  burada yalniz limit dolanda xeberdarliq qalir
      (pct >= 100
        ? '<div class="spacer"></div><div class="card"><div class="warn">' + ic("warn") +
          "<span>Paketin limiti dolub. Yeni şagird əlavə etmək üçün " +
          "paketi genişləndirin.</span></div></div>"
        : "") +
      '<div class="spacer"></div>' +
      /* Suretli emeliyyatlar - masaustu ucun; telefonda alt menyu eyni
         uc duymeni dasidigi ucun gizlenir (CSS .quick) */
      '<div class="quick">' +
        h2r("Sürətli əməliyyatlar") +
        '<div class="qgrid">' +
          '<button class="qact qa" id="btnGen"><span class="qi">' + ic("gen") + "</span>" +
            "<b>Test yığ</b><span>mövzu və çətinliyə görə</span></button>" +
          '<button class="qact qb" id="btnBank"><span class="qi">' + ic("doc") + "</span>" +
            "<b>Sual bankı</b><span>öz suallarınız</span></button>" +
          (plansOn()
            ? '<button class="qact qc" id="btnPkt"><span class="qi">' + ic("star") + "</span>" +
              "<b>Paket</b><span>" +
              (ACC.plan ? "abunə və müddət" : "qiymətlər və abunə") +
              "</span></button>"
            : "") +
          '<button class="qact qd" id="btnMe"><span class="qi">' + ic("person") + "</span>" +
            "<b>Profil</b><span>fənlər · bizə yazın</span></button>" +
        "</div>" +
      "</div>" +
      '<div class="spacer"></div>' +
      "</div>" +
      /*  ADMIN BENDI #hTop-un ICINDE DEYIL.  Qrupu olmayan hesabda
          loadGroups() «ilk qrupunuzu yaradın» duzumune kecir ve #hTop-u
          gizledir - bend orada qalsa admin oz idareetme ekranini
          GORMURDU (yalniz unvanla acila bilirdi).  Bu, saygac deyil,
          giris noktesidir: her halda gorunmelidir.
          Qruplu hesabda gorunus deyismir - bend yene «Qruplar»
          basligindan hemen evveldedir.  */
      (isAdmin()
        ? '<div class="spacer"></div>' +
          '<div class="card pad0"><button class="item" id="btnAdm">' +
          '<div class="ic">' + ic("group") + "</div>" +
          '<div class="g"><b>İdarəetmə</b><i><span id="admSub">Hesablar və ' +
            "abunələr (admin)</span></i></div>" +
          '<span class="arrow">' + ic("right") + "</span></button></div>" +
          '<div class="spacer"></div>'
        : "") +
      h2r("Qruplar") +
      '<div id="groups" class="gcards"><div class="skel">Yüklənir…</div></div>' +
      '<div class="spacer"></div>' +
      groupFormHtml();
    show(html);
    /*  Marka zolagi: salam + hesab adi + paket.  Ilk kart (hediyye ve ya
        lovheler) zolagin alt kenarini kesir.  */
    //  sag terefde suse kart - seatCard() qurur
    //  (.seat sinfi qalir - testler onu oxuyur)
    bandHead({
      eye: "İcmal",
      html: "Xoş gəlmisiniz" + (ad ? ", " + esc(ad) : "") + "! 👋",
      sub: esc(ACC.name || ""),
      //  iki esas emeliyyat zolaqda - ekran ne teklif etdiyini deyir
      acts: '<button class="bcta pri" id="bGen">' + ic("gen") + "Yeni test yığ</button>" +
        '<button class="bcta" id="bBank">' + ic("doc") + "Sual bankı</button>",
      right: seatCard()
    });
    BAND_KEEP = false;
    on("bGen", "click", function () { nav("#/gen"); });
    on("bBank", "click", function () { nav("#/b"); });

    /*  Suretlendirme: seviyyeler ve qruplar EYNI ANDA sorusulur.
        Evvel zencir idi - seviyyeler bitmeden qruplar baslamirdi:
          seviyyeler -> qruplar -> sagirdler   (uc novbeli gedis-gelis)
        Indi seviyyeler qruplarla yanasi gedir:
          [seviyyeler | qruplar] -> sagirdler  (iki)
        Sinif adi (levelName) yalniz CIZILANDA lazimdir, ona gore
        loadGroups() hemin ana qeder gozleyir - netice eynidir.  */
    var lvReady = loadLevels().then(function () {
      var sel = $("glevel");
      if (sel) sel.innerHTML = levelOptions(null);
    });
    loadGroups(lvReady);
    loadHome();
    loadWeek();
    loadAdminMsg();

    on("btnBank", "click", function () { nav("#/b"); });
    on("btnGen", "click", function () { nav("#/gen"); });
    on("btnPkt", "click", function () { nav("#/p"); });
    on("btnMe", "click", function () { nav("#/me"); });
    on("btnAdm", "click", function () { nav("#/adm"); });
    if (isAdmin()) {
      sb.rpc("rpc_admin_feedback_count", {}).then(function (n) {
        var e = $("admSub");
        if (e && n > 0) e.innerHTML = "Hesablar, abunələr · <b>" + n + " yeni müraciət</b>";
      }).catch(function () {});
    }

    bindGroupForm();
  }

  /*  Qrup formasi: Icmalda (basliqdan sonra / baslangic kartinda) ve
      «Qruplar» ekraninda EYNI - id-ler qalir (#gForm, #gname, #glevel,
      #btnGroup: 15 test basir).  */
  function groupFormHtml() {
    return '<div class="card" id="gForm">' +
        '<label for="gname">Qrup adı</label>' +
        '<div class="fieldrow">' +
          '<div><input id="gname" placeholder="məsələn: Cümə qrupu"></div>' +
          '<div style="flex:0 0 148px"><select id="glevel" aria-label="Qrupun sinfi">' +
            '<option value="">Sinif seçilməyib</option>' +
          "</select></div>" +
        "</div>" +
        '<div id="gErr"></div>' +
        '<button class="btn go" id="btnGroup">' + ic("plus") + "Qrup yarat</button>" +
      "</div>";
  }
  function bindGroupForm() {
    on("btnGroup", "click", function () {
      if (busy) return;
      var name = ($("gname").value || "").trim();
      if (!name) { $("gErr").innerHTML = msg("err", "Qrupun adını yazın."); return; }
      $("gErr").innerHTML = "";
      setBusy("btnGroup", true, "Qrup yarat");
      sb.rpc("rpc_create_class", {
        p_account_id: ACC.id,
        p_name: name,
        p_kind: ACC.type === "school" ? "school_class" : "tutor_group",
        //  Proqram GONDERILMIR: server onu sinifden ozu tapir.
        //  Evvel burada sert "ibtidai" yazilirdi, server ise sinfi
        //  HEMIN proqramin icinde axtarirdi - 8-ci sinif orada
        //  olmadigi ucun qrup SINIFSIZ yaranirdi (db/31).
        p_level_code: $("glevel").value || null
      }).then(function (r) {
        $("gname").value = "";
        //  17.09: baslangic kartinda yapisdirilan adlar - qrupla birge
        var names = onbNames();
        if (names.length && r && r.id) {
          return onbAddMany(r.id, names).then(function (x) {
            setBusy("btnGroup", false, "Qrup yarat");
            if (x.err && $("onbErr")) {
              $("onbErr").innerHTML = msg("err", (x.ok ? x.ok + " şagird əlavə olundu, qalanı yox: " : "") + fail(x.err));
              return refreshContext().then(function () { loadGroups(); });
            }
            return refreshContext().then(function () { if (YENI) nav("#/g/" + r.id); else loadGroups(); });
          });
        }
        setBusy("btnGroup", false, "Qrup yarat");
        //  30.10 (audit): qrup yaranan kimi ICI acilir - evvel siyahida qalirdi, novbeti addim bilinmirdi
        if (YENI && r && r.id) { refreshContext().catch(function () {}).then(function () { nav("#/g/" + r.id); }); return; }
        loadGroups();
      }).catch(function (e) {
        setBusy("btnGroup", false, "Qrup yarat");
        $("gErr").innerHTML = msg("err", fail(e));
      });
    });
  }

  /* ------------------------------------------------ QRUPLAR ekrani (16.09)
     Alt zolaqda «Suallar» yerine «Qruplar» (istifadeci): muellimin gundelik
     dovru qrup -> test -> neticedir; sual banki arabir lazimdir ve «Test
     yığ» icinden («Öz suallarım») ve Profildən acilir.  Ekran: qrup
     kartlari + eyni qrup formasi.  */
  function screenGroups() {
    topTitle.textContent = "Qruplar";
    bandHead({
      back: { id: "btnBack", label: "Əsas səhifə" }, eye: "Qruplar",
      title: "Qruplarınız",
      sub: "Şagirdlər, dərs planı və tapşırıqlar qrupun içindədir."
    });
    show(
      '<div id="groups" class="gcards"><div class="skel">Yüklənir…</div></div>' +
      '<div class="spacer"></div>' +
      groupFormHtml());
    on("btnBack", "click", function () { goBack("#/"); });
    bindGroupForm();
    var lvReady = loadLevels().then(function () {
      var sel = $("glevel");
      if (sel) sel.innerHTML = levelOptions(null);
    });
    //  26.10: Icmaldaki «Qrup yarat» - forma gorunsun ve ad sahesi hazir olsun
    if (YNEWG) {
      YNEWG = false;
      setTimeout(function () {
        var f = $("gForm"), i = $("gname");
        if (f && f.scrollIntoView) f.scrollIntoView({ block: "center" });
        if (i) i.focus();
      }, 150);
    }
    loadGroups(lvReady);
  }

  /* Fealiyyet merkezi: reqemler, hesab-boyu siqnallar, son neticeler.
     Yardimci melumatdir - xetasi esas ekrani pozmasin. */
  function loadHome() {
    var live = guard();
    homeData().then(function (v) {
      if (!live() || !v) return;
      var st = v.stats || {};
      var t = $("hTiles");
      //  tek qruplu muellime "1 qrup · N sagird" lovheleri hec ne demir -
      //  reqemler onsuz da asagida gorunur (UX auditi)
      if (t) t.classList.toggle("hide", (Number(st.groups) || 0) < 2);
      if (t) {
        /*  200 (17.09): reqemin altinda HEREKET - «+3 son 7 gün»,
            «+6% əvvəlki həftəyə görə».  Sifir olanda setir bos qalir
            (hundurluk eynidir), «+0» yazilmir - sakit ekran.  */
        function tdN(n) {
          n = Number(n) || 0;
          return '<s class="td' + (n > 0 ? " up" : "") + '">' +
            (n > 0 ? "+" + n + " son 7 gün" : "") + "</s>";
        }
        function tdAvg() {
          var w = st.avg_w == null ? null : Number(st.avg_w);
          var pw = st.avg_pw == null ? null : Number(st.avg_pw);
          if (w == null) return '<s class="td"></s>';
          if (pw == null) return '<s class="td">son 7 gün: ' + Math.round(w) + "%</s>";
          var d = Math.round(w - pw);
          if (d === 0) return '<s class="td">əvvəlki həftə ilə eyni</s>';
          return '<s class="td ' + (d > 0 ? "up" : "dn") + '">' + (d > 0 ? "+" : "−") + Math.abs(d) +
            " bənd əvvəlki həftəyə görə</s>";
        }
        var aw = Number(st.attempts_w) || 0;
        t.innerHTML =
          '<div class="tile a"><i class="ti">' + ic("group") + "</i><b>" + (st.groups || 0) + "</b><span>qrup</span>" +
            '<s class="td">' + (aw ? aw + " test son 7 gün" : "") + "</s></div>" +
          '<div class="tile b"><i class="ti">' + ic("doc") + "</i><b>" + (st.tests || 0) + "</b><span>öz testiniz</span>" + tdN(st.tests_w) + "</div>" +
          '<div class="tile c"><i class="ti">' + ic("person") + "</i><b>" + (st.students || 0) + "</b><span>şagird</span>" + tdN(st.students_w) + "</div>" +
          '<div class="tile d"><i class="ti">' + ic("chart") + "</i><b>" +
            (st.attempts ? pct(st.avg) + "%" : "—") + "</b><span>orta bal</span>" + tdAvg() + "</div>";
      }

      buGunKart(v);
      bellDot((v.alerts ? v.alerts.length : 0) + (v.hw_alerts ? v.hw_alerts.length : 0));
      var ab = $("hAlerts");
      /*  201 (17.09): MOVZU uzre yigim ustde - «Faizlər · 7-ci sinif —
          12 şagirddən 6-sı zəif · orta 42%» + «Test yığ».  Movzu setri
          varsa sagird-sagird «zəif mövzu» setirleri Icmalda gizlenir
          (eyni melumatin tekraridir; Siqnallarda qalir).  «Geriləyir»
          (risk) ve «əla gedir» setirleri qalir.  */
      var tps = (v.topics || []).slice(0, 4);
      var alAll = v.alerts || [];
      var alShow = tps.length ? alAll.filter(function (a) { return a.kind !== "weak"; }) : alAll;
      if (ab && (tps.length || alShow.length)) {
        var alCap = Math.max(2, 6 - tps.length);
        ab.innerHTML = '<div class="spacer"></div>' +
          h2r("Təhlükə zonası", (alAll.length > alCap || tps.length) ? "alMore" : "",
              "Hamısına bax") +
          '<div class="card pad0">' +
            tps.map(topicRow).join("") +
            alShow.slice(0, alCap).map(alertRow).join("") + "</div>";
        bindAlerts(ab);
        Array.prototype.forEach.call(ab.querySelectorAll("[data-tt]"), function (b) {
          b.addEventListener("click", function () {
            var t = tps[Number(b.getAttribute("data-tt"))];
            if (t) remedialGen(t.class_id, [t], null, (t.weak || []).map(function (x) { return { id: x.id, name: x.name }; }));
          });
        });
        on("alMore", "click", function () { nav("#/n"); });
      }

      /*  En yaxsi sagirdler (163): sirali siyahi - nomre, ad, doluluq
          xetti, faiz.  Serverde en azi 3 test sertdir, ona gore ilk
          heftelerde bos gelir - onda bolme umumiyyetle cizilmir.  */
      /*  En yaxsi sagirdler - HER QRUPUN ICINDE (167).
          Qrup cipi var, amma "Hamisi" cipi YOXDUR: "Son neticeler"
          hadise lentidir, orada "hamisi" menaliidir; bu ise
          SIRALAMADIR - ferqli qruplarin faizini yan-yana qoymaq
          mehz yanlis olan seydir.  Hemise bir qrup secilidir.  */
      var tp = $("hTop5");
      if (tp && v.top && v.top.length) {
        var topAll = v.top;
        var tgs = [];
        topAll.forEach(function (x) {
          if (x.class_id && !tgs.some(function (g) { return g.id === x.class_id; })) {
            tgs.push({ id: x.class_id, name: x["class"] || "" });
          }
        });
        var TF = tgs.length ? tgs[0].id : "";
        function topRows() {
          //  217: Icmalda uc setir bes edir - tam siyahi hesabatdadir
          return topAll.filter(function (x) { return x.class_id === TF; })
            .slice(0, 3)
            .map(function (x, i) {
              var p = Math.round(Number(x.avg) || 0);
              /*  Marsrut HEM sagird, HEM qrup id-si isteyir
                  (#/s/<id>/<qrup>).  Qrupsuz gonderilende route()
                  tanimir ve ana ekrani yeniden cizirdi - istifadeciye
                  "sehife yuxari qalxdi" kimi gorunurdu.  */
              return '<button class="lrow" data-s="' + esc(x.student_id) +
                '" data-c="' + esc(x.class_id || "") + '">' +
                '<span class="ln">' + (i + 1) + "</span>" + av(x.name) +
                '<div class="g"><b>' + esc(x.name) + "</b>" +
                "<i>" + (x.attempts || 0) + " test</i></div>" +
                '<span class="lbar"><i style="width:' + p + '%"></i></span>' +
                '<span class="lp">' + p + "%</span></button>";
            }).join("");
        }
        function topDraw() {
          var tl = $("topList");
          if (!tl) return;
          tl.innerHTML = topRows();
          Array.prototype.forEach.call(tl.querySelectorAll("[data-s]"), function (b) {
            b.addEventListener("click", function () {
              var c = b.getAttribute("data-c");
              if (c) nav("#/s/" + b.getAttribute("data-s") + "/" + c);
            });
          });
        }
        tp.innerHTML = '<div class="spacer"></div>' +
          h2r("Ən yaxşı şagirdlər") +
          (tgs.length > 1
            ? '<div class="chips recf" id="topF">' +
              tgs.map(function (g, i) {
                return '<button class="chip' + (i ? "" : " on") +
                  '" data-tg="' + esc(g.id) + '">' + esc(g.name) + "</button>";
              }).join("") + "</div>"
            : "") +
          '<div class="card pad0" id="topList"></div>';
        topDraw();
        var tf = $("topF");
        if (tf) tf.addEventListener("click", function (ev) {
          var b = ev.target.closest ? ev.target.closest("[data-tg]") : null;
          if (!b) return;
          TF = b.getAttribute("data-tg");
          Array.prototype.forEach.call(tf.querySelectorAll(".chip"), function (c) {
            c.classList.toggle("on", c === b);
          });
          topDraw();
        });
      }

      var rc = $("hRecent");
      if (rc && v.recent && v.recent.length) {
        /* Qrup cipleri: sagird coxaldiqca lent qarismasin - bir
           toxunusla qrupa suzulur.  Tek qrupda cipler gorunmur. */
        var recAll = v.recent;
        var rgs = [];
        recAll.forEach(function (x) {
          if (x.class_id && !rgs.some(function (g) { return g.id === x.class_id; })) {
            rgs.push({ id: x.class_id, name: x["class"] || "" });
          }
        });
        /*  217: telefonda Icmal DORD ekran idi (istifadeci olcusu).
            Lent alti setirle ~450 px tuturdu; uc setir «uşaqlar
            işlədimi?» sualina cavab verir, qalani «Daha N» ile.  */
        var RF = "", REXP = false, RCAP = 3;
        function recRows() {
          var list = RF ? recAll.filter(function (x) {
            return x.class_id === RF;
          }) : recAll;
          /* Sagird coxaldiqca sehife uzanmasin: ilk 6 setir gorunur,
             qalani "Daha N netice" duymesi ile acilir. */
          var vis = REXP ? list : list.slice(0, RCAP);
          return vis.map(function (x) {
            //  qrup adi yalniz lazim olanda: tek qrupda ve ya cip ile
            //  suzulende o, onsuz da bellidir (basliqla tekrar olurdu)
            return '<div class="trow"><div class="g"><b>' + esc(x.student || "") +
              "</b><i>" + esc(x.test || "") +
              (x["class"] && rgs.length > 1 && !RF ? " · " + esc(x["class"]) : "") +
              " · " + dateAz(x.at) + "</i></div>" +
              pctChip(x.percent) + "</div>";
          }).join("") +
          (list.length > RCAP && !REXP
            ? '<button class="morebtn" id="recMore">Daha ' +
              (list.length - RCAP) + " nəticə göstər</button>"
            : "");
        }
        function recDraw() {
          var rl = $("recList");
          if (!rl) return;
          rl.innerHTML = recRows();
          var mb = $("recMore");
          if (mb) mb.addEventListener("click", function () {
            REXP = true;
            recDraw();
          });
        }
        rc.innerHTML = '<div class="spacer"></div>' +
          h2r("Son nəticələr") +
          (rgs.length > 1
            ? '<div class="chips recf" id="recF">' +
              '<button class="chip on" data-rg="">Hamısı</button>' +
              rgs.map(function (g) {
                return '<button class="chip" data-rg="' + esc(g.id) + '">' +
                  esc(g.name) + "</button>";
              }).join("") + "</div>"
            : "") +
          '<div class="card pad0" id="recList"></div>';
        recDraw();
        var rf = $("recF");
        if (rf) rf.addEventListener("click", function (ev) {
          var b = ev.target.closest ? ev.target.closest("[data-rg]") : null;
          if (!b) return;
          RF = b.getAttribute("data-rg");
          REXP = false;
          Array.prototype.forEach.call(rf.querySelectorAll(".chip"), function (c) {
            c.classList.toggle("on", c === b);
          });
          recDraw();
        });
      }
    }).catch(function () {});
  }

  /*  lvReady - seviyyeler siyahisi hazir olanda dolan vedis.  Verilmese
      seviyyeler onsuz da yuklenib sayilir (bu funksiya bir cox yerden
      cagirilir).  */
  function loadGroups(lvReady) {
    //  loadLevels() gozleyerken cixis edilibse ACC bosdur - sakit dayan
    if (!ACC) return;
    var groups = null;
    /*  SURET (olculdu 2026-09-21): qruplar ve sagirdler ZENCIRDE
        gedirdi - sagirdler qruplarin cavabini gozleyirdi.  Halbuki
        ikisi de yalniz ACC.id-den asilidir; birlikde gede bilerler.
        Bir novbeli gedis-gelis azaldi: zeif 3G-de ~0,4 s.
        (Qrupsuz hesabda bir artiq sorgu gedir - ucuzdur ve o hal
        onsuz da bir defelikdir.)  */
    Promise.all([
      sb.select("classes", {
        select: "id,name,kind,level_id",
        eq: { account_id: ACC.id },
        order: "name"
      }),
      //  Dayandirilmis sagird qrupda GORUNMEMELIDIR - yer limiti de
      //  yalniz aktivleri sayir (app.account_student_count).
      sb.select("students", {
        select: "id,class_id", eq: { account_id: ACC.id, is_active: true }
      }).catch(function () { return []; })
    ]).then(function (rr) {
      groups = rr[0] || [];
      //  Sinif adlari LEVELS-den gelir - cizmezden EVVEL hazir olsun
      return Promise.resolve(lvReady).then(function () { return rr[1]; });
    }).then(function (studs) {
      //  Icmal ISLEK oldu - olcunun dayanacagi elə buradir
      suretYaz();
      var cnt = {};
      (studs || []).forEach(function (s) {
        cnt[s.class_id] = (cnt[s.class_id] || 0) + 1;
      });
      var rows = groups;
      var box = $("groups");
      if (!box) return;
      if (!rows || !rows.length) {
        //  «Qruplar» ekraninda (baslangic karti yoxdur) sade bos kart + forma
        if (!$("onb")) {
          box.innerHTML = '<div class="empty"><div class="ic">' + ic("group") + "</div>" +
            "<b>Hələ qrup yoxdur</b>Aşağıdakı formadan ilk qrupu yaradın.</div>";
          return;
        }
        //  Bos hesab: «Hələ qrup yoxdur» karti yox - UC ADDIM karti, qrup
        //  formasi onun 1-ci addiminin icindedir (#gForm, #btnGroup qalir -
        //  testler onlari basir).  Reqemler ve «Qruplar» basligi gizli.
        box.innerHTML = "";
        box.hidden = true;
        var h2 = box.previousElementSibling;
        if (h2 && h2.classList && h2.classList.contains("h2row")) h2.style.display = "none";   //  .h2row display:flex - hidden islemir
        var top = $("hTop");
        if (top) top.hidden = true;
        onbDraw(null, false);
        return;
      }
      //  ilk qrup indi yarandi - ekran adi qurulusuna qayidir
      if ($("hTop") && $("hTop").hidden) { screenHome(); return; }
      //  qrup var: addim melumatdan cixir (test? sagird? cehd?)
      onbDraw(rows[0], (studs || []).length > 0);
      //  qruplar kart torusu - siyahi setri deyil (Bolt eskizi)
      box.innerHTML = rows.map(function (g) {
        var n = cnt[g.id] || 0;
        var lv = levelName(g.level_id);
        return '<button class="gcard" data-g="' + esc(g.id) + '">' +
          av(g.name) +
          '<div class="g"><b>' + esc(g.name) + "</b>" +
          "<i>" + (lv ? esc(lv) + " · " : "") + n + " şagird</i></div>" +
          '<span class="arrow">' + ic("right") + "</span></button>";
      }).join("");
      Array.prototype.forEach.call(box.querySelectorAll("[data-g]"), function (b) {
        b.addEventListener("click", function () { nav("#/g/" + b.getAttribute("data-g")); });
      });
    }).catch(function (e) {
      var box = $("groups");
      if (box) box.innerHTML = '<div class="skel">' + esc(fail(e)) + "</div>";
    });
  }

  /* ------------------------------------------------ BASLANGIC (16.09)
     Uc addimli kart: 1 qrup -> 2 sagird -> 3 ilk test.  Hansi addimda
     oldugu bazadan cixir (qrup sayi, sagird sayi, test sayi); birinci
     test gedenden sonra kart bir daha gorunmur.  Zolaqdaki «Yeni test
     yığ / Sual bankı» duymeleri kart gorunerken gizlenir - adam bir
     seye baxsin.  */
  /*  BASLANGIC (17.09, ucuncu AI turu + oz reqemlerimiz: 3 girisden 0 qrup).
      Sira deyisdi: evvel «qrup yarat» idi - muellim ucun IS idi, deyer
      sonra gelirdi.  Indi 1-ci addim «ilk testini yig» (qrupsuz da olur,
      hazir bank derhal gorunur; bank SAYI muellime yazilmir - qayda), 2-ci «sagirdleri elave et» (qrup adi +
      adlari setir-setir yapisdir - tek-tek yazmaq yorurdu), 3-cu «testi
      gonder».  Addimin «edilib» olmasi MELUMATDAN cixir (test var? sagird
      var? cehd var?), sira ile deyil - qrupu evvel quran da duz gorur.
      2-ci addimin formasi hemise gorunur (muellim isteyirse evvel sagird
      elave etsin); «Bağla» localStorage ile karti birdefelik gizledir.  */
  var ONB_STEPS = [
    ["İlk testinizi yığın",
     "Fənni və mövzunu seçin — hazır bankdan test bir dəqiqəyə yığılır. Qrup lazım deyil."],
    ["Şagirdləri əlavə edin",
     "Qrupa ad verin, şagirdlərin adlarını sətir-sətir yapışdırın. Hər şagirdə giriş kodu özü yaranır — e-poçt, parol yoxdur."],
    ["Testi göndərin",
     "Testi qrupa verin. Şagird kodla girib telefonda həll edir, nəticə və zəif mövzu özü gəlir."]
  ];
  function onbDraw(g, hasStudents) {
    var o = $("onb");
    if (!o) return;
    var off = false;
    try { off = localStorage.getItem("bil10_onb_off") === "1"; } catch (e) {}
    if (off) { onbOff(); return; }
    homeData().then(function (v) {
      if (!$("onb")) return;
      var st = (v && v.stats) || {};
      var done = [(Number(st.tests) || 0) > 0, !!hasStudents, (Number(st.attempts) || 0) > 0];
      var cur = !done[0] ? 1 : (!done[1] ? 2 : (!done[2] ? 3 : 0));
      if (!cur) { onbOff(); return; }
      onbPaint(cur, done, g);
    }).catch(function () { onbOff(); });
  }
  function onbOff() {
    var o = $("onb");
    if (o) { o.innerHTML = ""; o.hidden = true; }
    var ba = document.querySelector("#band .bacts");
    if (ba) ba.style.display = "";
    var fc = $("freeCard");
    if (fc) fc.style.display = "";
  }
  function onbNamesHtml(withBtn) {
    return '<label class="onl" for="onbNames">Şagirdlərin adları <span class="muted">— hər sətirdə bir ad' +
        (withBtn ? "" : ", istəyə görə") + "</span></label>" +
      '<textarea id="onbNames" rows="4" placeholder="Aysel Məmmədova\nMurad Əliyev\nLeyla Hüseynova"></textarea>' +
      '<div id="onbErr"></div>' +
      (withBtn ? '<button class="btn go" id="onbAdd">' + ic("plus") + "Şagirdləri əlavə et</button>" : "");
  }
  //  textarea-dan adlar: bos setirler, tekrarlar atilir, en cox 60
  function onbNames() {
    var t = $("onbNames");
    if (!t) return [];
    var seen = {}, out = [];
    (t.value || "").split(/\r?\n/).forEach(function (x) {
      x = x.replace(/\s+/g, " ").trim();
      if (x.length < 2) return;
      var k = x.toLowerCase();
      if (seen[k]) return;
      seen[k] = 1; out.push(x);
    });
    return out.slice(0, 60);
  }
  //  adlari ardicil elave edir; limit dolanda dayanir, necesinin girdiyini deyir
  function onbAddMany(classId, names) {
    var n = 0;
    function next() {
      if (n >= names.length) return Promise.resolve(n);
      return sb.rpc("rpc_add_student", { p_class_id: classId, p_full_name: names[n] })
        .then(function () { n++; return next(); });
    }
    return next().then(function () { return { ok: n, err: null }; },
                       function (e) { return { ok: n, err: e }; });
  }
  function onbPaint(cur, done, g) {
    var o = $("onb");
    if (!o) return;
    o.innerHTML =
      '<div class="card onb">' +
        '<div class="onbh"><span class="eye">Başlanğıc</span>' +
          "<b>Üç addım — beş dəqiqə</b>" +
          "<p>Sonra panel sizindir: nəticə, zəif mövzu, növbəti addım.</p>" +
          (cur === 3 ? '<button class="lnk" id="onbClose">Bağla</button>' : "") +
          "</div>" +
        '<ol class="osts">' +
        ONB_STEPS.map(function (s, i) {
          var n = i + 1, cls = done[i] ? "done" : (n === cur ? "cur" : "todo");
          var body = "";
          if (n === 1 && !done[0]) {
            body = '<div class="obody"><button class="btn go" id="onbGen">' + ic("gen") + "Test yığ</button>" +
              '<a class="olink" href="../komek/#muellim" target="_blank" rel="noopener">Necə görünür? Bələdçi ' + ic("right") + "</a></div>";
          } else if (n === 2 && !done[1]) {
            //  qrup yoxdursa: qrup formasi (#gForm buraya kocurulur) + adlar;
            //  qrup varsa: yalniz adlar + duyme
            body = '<div class="obody">' + (g ? onbNamesHtml(true) : '<div id="onbForm"></div>' + onbNamesHtml(false)) + "</div>";
          } else if (n === 3 && cur === 3) {
            body = '<div class="obody"><button class="btn go" id="onbAsg">' + ic("clip") + "Testi qrupa ver</button></div>";
          }
          return '<li class="ost ' + cls + '"><span class="on">' + (done[i] ? ic("check") : n) + "</span>" +
            '<div class="ot"><b>' + s[0] + "</b><p>" + s[1] + "</p>" + body + "</div></li>";
        }).join("") +
        "</ol></div>";
    o.hidden = false;
    if (!done[1] && !g) {
      var gf = $("gForm"), slot = $("onbForm");
      if (gf && slot) {
        slot.appendChild(gf); gf.classList.add("inonb");
        //  adlar sahesi «Qrup yarat» duymesinin USTUNE - duyme sonda olsun
        var bg = $("btnGroup");
        ["onbErr", "onbNames"].forEach(function (id) { var e = $(id); if (e && bg) gf.insertBefore(e, bg); });
        var lb = o.querySelector(".onl");
        if (lb && bg) gf.insertBefore(lb, $("onbNames") || bg);
      }
    }
    on("onbGen", "click", function () { nav("#/gen"); });
    on("onbAsg", "click", function () { if (g) nav("#/a/" + g.id + (YENI ? "/t" : "")); });
    on("onbClose", "click", function () {
      try { localStorage.setItem("bil10_onb_off", "1"); } catch (e) {}
      onbOff();
    });
    on("onbAdd", "click", function () {
      if (busy || !g) return;
      var names = onbNames();
      if (!names.length) { $("onbErr").innerHTML = msg("err", "Adları yazın — hər sətirdə bir ad."); return; }
      $("onbErr").innerHTML = "";
      busy = true; setBusy("onbAdd", true, "Şagirdləri əlavə et");
      onbAddMany(g.id, names).then(function (r) {
        busy = false;
        if (r.err) {
          setBusy("onbAdd", false, "Şagirdləri əlavə et");
          $("onbErr").innerHTML = msg("err", (r.ok ? r.ok + " şagird əlavə olundu, qalanı yox: " : "") + fail(r.err));
          if (r.ok) refreshContext().then(function () { loadGroups(); });
          return;
        }
        refreshContext().then(function () { loadGroups(); });
      });
    });
    //  .bacts display:flex-dir - hidden atributu islemir, style ile
    var ba = document.querySelector("#band .bacts");
    if (ba) ba.style.display = "none";
    //  «Pulsuz hədd» karti (#freeCard) addimlarin ustunu tutmasin.
    //  Hediyye karti (#giftCard) QALIR (e2e_panel A1 onu oxuyur).
    var fc = $("freeCard");
    if (fc) fc.style.display = "none";
  }

  /*  «Bu günün dərsi» kartindaki «Planı qur» QISAYOLDUR: «Dərs planı»
      sekmesine kecir ve oradaki esl duymeni basir.  Muellim ARTIQ
      hemin sekmededirse qisayolun isi qalmir - ekranda eyni yazi iki
      defe gorunur (istifadeci tutdu).  Onda gizlenir; cumlenin izahi
      («Plan qursanız növbəti mövzu... burada olacaq») yerinde qalir.  */
  function prepPlanLink() {
    var a = $("prepPlan");
    if (a) a.hidden = (GTAB === "p");
  }

  /* ------------------------------------------------ bu gunun cedveli
     Icmaldaki kart.  Cedvel QURULMAYIBSA hec ne cizilmir - istifadeci
     qaydasi: qurulmayan funksiya gorunmemelidir.  Bugun dersi yoxdursa
     NOVBETI ders bir setirle yazilir; o da yoxdursa kart cixmir.  */
  function loadWeek() {
    var live = guard();
    sb.rpc("rpc_week", {}).then(function (w) {
      if (!live()) return;
      var box = $("hWeek");
      if (!box) return;
      if (!w || !w.on) { box.innerHTML = ""; return; }
      var gun = (w.days || []).filter(function (x) { return x.hal !== "moved_out"; });
      var bugun = gun.filter(function (x) { return x.date === w.today; });
      var sonra = gun.filter(function (x) { return x.date > w.today && x.hal !== "cancelled"; });
      if (!bugun.length && !sonra.length) { box.innerHTML = ""; return; }

      var h = '<div class="card wk" id="wkCard"><div class="wkh">' + ic("cal") +
        "<b>" + (bugun.length ? "Bu gün dərs var" : "Bu həftə") + "</b></div>";
      if (bugun.length) {
        h += '<div class="wkl">' + bugun.map(function (x) {
          var legv = x.hal === "cancelled";
          return '<div class="wkr' + (legv ? " off" : "") + '">' +
            '<span class="wkt">' + esc(x.time) + "</span>" +
            '<span class="wkn">' + esc(x.class) +
              (x.hal === "moved_in" ? ' <s class="muted">köçürülüb</s>' : "") + "</span>" +
            (legv
              ? '<span class="muted">ləğv edilib</span>'
              : (x.done
                  ? '<span class="pok">davamiyyət alınıb ✓</span>'
                  //  16.09 (istifadeci): «Dərs oldu» basanda siyahi acilacagi
                  //  bilinmirdi - duyme ne edeceyini deyir
                  : '<button class="btn sm go" data-wk="' + esc(x.class_id) + '">' +
                    ic("group") + "Davamiyyət al</button>")) +
            "</div>";
        }).join("") + "</div>";
      } else {
        var n = sonra[0];
        h += '<div class="wkl"><div class="wkr"><span class="wkt">' + esc(n.time) + "</span>" +
          '<span class="wkn">' + esc(n.class) + "</span>" +
          '<span class="muted">' + esc(haftaAz(n.date)) + "</span></div></div>";
      }
      //  BUTUN HEFTE - «hansı günlər hansı saatlar doludur» (istifadeci).
      //  Yigilmis setirdir: gundelik lazim olan BUGUNKU dersdir, hefte
      //  ise plan qurarkən lazim olur.  Teze sorgu getmir - rpc_week
      //  onsuz da 7 gunun hamisini qaytarir.
      h += hefteFold(w, gun);
      box.innerHTML = h + "</div>";
      on("wkCard", "click", function (e) {
        var b = e.target.closest ? e.target.closest("[data-wk]") : null;
        if (!b) return;
        //  Defter sekmesi acilsin - davamiyyet orada goturulur
        GTAB = "d";
        nav("#/g/" + b.getAttribute("data-wk") + (YENI ? "/d" : ""));
      });
    }).catch(function () {});
  }
  /*  Heftelik icmal: hansi gun, hansi saat, hansi qrup.
      Bos gun de gosterilir («—») - «bos gun hansidir?» sualinin
      cavabi elə odur; yalniz dolu gunleri yazsaq, bosluq gorunmez.
      Eyni saatda iki qrup varsa bu, ustunde «·» ile yanasi durur -
      «hansi saat doludur» sualina birbasa cavab.  */
  function hefteFold(w, gun) {
    if (!gun.length) return "";
    var gunler = {};
    gun.forEach(function (x) { (gunler[x.date] = gunler[x.date] || []).push(x); });
    var bas = new Date(w.from + "T00:00:00");
    var setir = "", i, d, iso, list;
    for (i = 0; i < 7; i++) {
      d = new Date(bas.getTime() + i * 86400000);
      iso = d.getFullYear() + "-" +
            (d.getMonth() < 9 ? "0" : "") + (d.getMonth() + 1) + "-" +
            (d.getDate() < 10 ? "0" : "") + d.getDate();
      list = (gunler[iso] || []).slice().sort(function (a, b) {
        return a.time < b.time ? -1 : (a.time > b.time ? 1 : 0);
      });
      setir += '<div class="wkg' + (iso === w.today ? " now" : "") + '">' +
        '<span class="wgd">' + GUNAD[d.getDay() === 0 ? 7 : d.getDay()] +
          (iso === w.today ? " · bu gün" : "") + "</span>" +
        '<span class="wgl">' + (list.length
          ? list.map(function (x) {
              return '<s class="wgi' + (x.hal === "cancelled" ? " off" : "") + '">' +
                "<b>" + esc(x.time) + "</b> " + esc(x.class) + "</s>";
            }).join("")
          : '<em class="wgn">—</em>') + "</span></div>";
    }
    return '<details class="fold wkf"><summary>Bütün həftə</summary>' +
      '<div class="wkgrid">' + setir + "</div></details>";
  }

  //  «sabah», «çərşənbə», «12 sen» - yaxin gunler adla, uzaqlar tarixle
  function haftaAz(iso) {
    var d = new Date(iso + "T00:00:00");
    var t = new Date(); t.setHours(0, 0, 0, 0);
    var f = Math.round((d - t) / 86400000);
    if (f === 1) return "sabah";
    if (f > 1 && f < 7) return GUNTAM[d.getDay() === 0 ? 7 : d.getDay()].toLowerCase();
    return dateAz(d.toISOString());
  }

  /* ----------------------------------------------- tehluke zonasi
     Sistem OZU deyir: kim gerileyir, kim zeif movzudadir, kim
     sabitdir.  Muellim tek-tek hesabat acmaga mecbur deyil.
     Az melumatda server susur - yalan siqnal inami oldurur. */
  /* ================================================================
     DEFTER - davamiyyet ve odenis (db/130, yol xeritesi 21.4)
     Her repetitorun defterçesi: "Bu gun ders oldu" -> kim gelib;
     ay sonunda "6 ders, 5-de istirak, odenilib".  Valideyn oz
     ekraninda istirak sayini gorur.  Pulsuz.
     ================================================================ */
  var LED_M = null;    // baxilan ay (YYYY-MM-01)
  var LED_D = null;    // son cavab
  var AYL = ["Yanvar","Fevral","Mart","Aprel","May","İyun","İyul","Avqust","Sentyabr","Oktyabr","Noyabr","Dekabr"];
  function monthKey(d) { return d.getFullYear() + "-" + (d.getMonth() < 9 ? "0" : "") + (d.getMonth() + 1) + "-01"; }
  function todayKey() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() < 9 ? "0" : "") + (d.getMonth() + 1) + "-" + (d.getDate() < 10 ? "0" : "") + d.getDate(); }
  /* ================================================================
     CEDVEL (db/177) — qrupun heftelik gunu ve saati.
     ISTEYE BAGLI: qurulmayibsa Icmalda, valideynde ve sagirdde HEC NE
     gorunmur.  Burada, «Dəftər» sekmesinin basinda, YIGILMIS setirdir -
     axtaran tapir, axtarmayan gormur (istifadeci qaydasi).
     v1 SADELIYI: gunde BIR ders, qrup ucun TEK muddet.  Baza coxunu
     saxlaya bilir (class_schedule acari gun+saatdir), ekran v1-de
     sadəni gosterir.
     ================================================================ */
  var SCH   = null;    //  serverden gelen {rows, conflicts}
  var SCHED = null;    //  redaktedeki veziyyet: {weekday: "HH:MM"}
  var SCHM  = 60;      //  muddet (deqiqe)
  //  Yadda saxlayandan sonra defter yeniden cizilir; bolme baglansa
  //  «saxlanildi» tesdiqi de itir - ona gore aciq/bagli hal saxlanilir.
  var SCHOPEN = false;
  var SCHMSG  = "";    //  son tesdiq/xeberdarliq - yeniden cizilende itmesin
  var GUNAD = ["", "B.e", "Ç.a", "Çərş", "C.a", "Cümə", "Şən", "Baz"];
  var GUNTAM = ["", "Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə",
                "Cümə axşamı", "Cümə", "Şənbə", "Bazar"];

  function schOxu(d) {
    SCH = d || { rows: [], conflicts: [] };
    SCHED = {};
    (SCH.rows || []).forEach(function (r) { SCHED[r.weekday] = r.starts_at; });
    var m = (SCH.rows || [])[0];
    SCHM = (m && Number(m.mins)) || 60;
  }
  //  «Çərş 16:00 · Şən 11:00» - zolaqda ve yigilmis setirde
  function schQisa() {
    var g = Object.keys(SCHED || {}).map(Number).sort(function (a, b) { return a - b; });
    if (!g.length) return "";
    return g.map(function (w) { return GUNAD[w] + " " + SCHED[w]; }).join(" · ");
  }

  function schFold() {
    var var_ = schQisa();
    return '<details class="fold sch" id="schFold"' + (SCHOPEN ? " open" : "") + ">" +
      "<summary>Cədvəl" +
        (var_ ? '<span class="schnow">' + esc(var_) + "</span>"
              : '<em class="ftik nope">qurulmayıb</em>') +
        //  16.09 (istifadeci): «açılan olduğu telefonda bilinmir» -
        //  sag kenarda «Dəyiş» / «Bağla» nisani
        '<span class="schedit"><i>' + (var_ ? "Dəyiş" : "Qur") + "</i><b>Bağla</b></span>" +
      "</summary>" +
      '<div class="schb">' +
        '<p class="muted" style="margin:0 0 10px">Günü seçin, saatı yazın. ' +
          "Qurulandan sonra İcmalda «bu gün dərs var» görünür və valideyn " +
          "həftəni öz ekranında izləyir. İstəməsəniz boş buraxın.</p>" +
        '<div class="chips schd" id="schDays">' +
          [1,2,3,4,5,6,7].map(function (w) {
            return '<button type="button" class="chip' +
              (SCHED[w] ? " on" : "") + '" data-w="' + w + '">' + GUNAD[w] + "</button>";
          }).join("") +
        "</div>" +
        '<div id="schTimes"></div>' +
        '<div class="row" style="gap:8px;align-items:center;margin-top:10px">' +
          '<label for="schMins" class="muted" style="margin:0">Dərsin müddəti</label>' +
          '<select id="schMins" style="flex:0 0 110px">' +
            [45, 60, 90, 120].map(function (m) {
              return '<option value="' + m + '"' + (SCHM === m ? " selected" : "") +
                ">" + m + " dəq</option>";
            }).join("") +
          "</select>" +
        "</div>" +
        '<div id="schWarn">' + SCHMSG + "</div>" +
        '<div class="row" style="gap:8px;margin-top:12px">' +
          '<button class="btn go sm" id="schSave">Yadda saxla</button>' +
          (var_ ? '<button class="btn ghost sm arch" id="schClear">Cədvəli sil</button>' : "") +
        "</div>" +
      "</div></details>";
  }
  //  Secilmis gunlerin saat setirleri - ayrica cizilir ki, cip
  //  basilanda butun bolme yeniden qurulmasin (fokus itmesin).
  function schTimes() {
    var box = $("schTimes");
    if (!box) return;
    var g = Object.keys(SCHED).map(Number).sort(function (a, b) { return a - b; });
    /*  <input type="time"> ISLEDILMIR: brauzerin dili en-US olanda
        «04:00 PM» yazir - Azerbaycanda saat 24-lukdur ve bu, muellimi
        casdirir.  Secim siyahisi HER YERDE eynidir, ustelik telefonda
        bir toxunusdur.  15 deqiqelik addim, 07:00-22:00.  */
    box.innerHTML = g.length
      ? g.map(function (w) {
          return '<div class="schrow"><span>' + GUNTAM[w] + "</span>" +
            '<select data-t="' + w + '">' + saatlar(SCHED[w] || "16:00") + "</select></div>";
        }).join("")
      : '<p class="muted" style="margin:0">Gün seçilməyib.</p>';
    Array.prototype.forEach.call(box.querySelectorAll("[data-t]"), function (i) {
      i.addEventListener("change", function () {
        SCHED[i.getAttribute("data-t")] = i.value || "16:00";
      });
    });
  }
  //  07:00-22:00, 15 deqiqelik addim
  function saatlar(sec) {
    var o = "", h, m, v;
    //  saxlanan deyer siyahida yoxdursa (kohne melumat) ozu elave olunur
    var var_ = false;
    for (h = 7; h <= 22; h++) {
      for (m = 0; m < 60; m += 15) {
        if (h === 22 && m > 0) break;
        v = (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
        if (v === sec) var_ = true;
        o += '<option value="' + v + '"' + (v === sec ? " selected" : "") + ">" + v + "</option>";
      }
    }
    if (!var_ && sec) o = '<option value="' + esc(sec) + '" selected>' + esc(sec) + "</option>" + o;
    return o;
  }

  function schBind(g) {
    var f = $("schFold");
    if (f) f.addEventListener("toggle", function () { SCHOPEN = f.open; });
    on("schDays", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-w]") : null;
      if (!b) return;
      var w = b.getAttribute("data-w");
      if (SCHED[w]) { delete SCHED[w]; b.classList.remove("on"); }
      else { SCHED[w] = "16:00"; b.classList.add("on"); }
      schTimes();
    });
    on("schMins", "change", function () { SCHM = Number($("schMins").value) || 60; });
    on("schSave", "click", function () {
      var rows = Object.keys(SCHED).map(function (w) {
        return { weekday: Number(w), starts_at: SCHED[w], mins: SCHM };
      });
      setBusy("schSave", true, "Yadda saxla");
      SCHOPEN = true;
      sb.rpc("rpc_schedule_set", { p_class_id: g.id, p_rows: rows }).then(function (d) {
        setBusy("schSave", false, "Yadda saxla");
        schOxu(d);
        //  TOQQUSMA xetadir deyil - xeberdarliqdir.  Repetitor bezen
        //  bunu bilerek edir (iki usaq eyni masada), qerar onundur.
        SCHMSG = (d.conflicts || []).length
          ? msg("warn", (d.conflicts || []).map(function (c) {
              return GUNTAM[c.weekday] + " " + c.starts_at + " — «" + c.class + "» ilə üst-üstə düşür";
            }).join("; "))
          : msg("ok", rows.length ? "Cədvəl yadda saxlanıldı." : "Cədvəl silindi.");
        loadLedger(g);
        loadWeek();
      }).catch(function (e2) {
        setBusy("schSave", false, "Yadda saxla");
        SCHMSG = msg("err", fail(e2));
        var w = $("schWarn"); if (w) w.innerHTML = SCHMSG;
      });
    });
    on("schClear", "click", function () {
      if (!confirm("Cədvəl silinsin? Keçmiş dərslər və davamiyyət qalır.")) return;
      SCHED = {}; SCHM = 60;
      sb.rpc("rpc_schedule_set", { p_class_id: g.id, p_rows: [] }).then(function (d) {
        schOxu(d); loadLedger(g); loadWeek();
      }).catch(function () {});
    });
    schTimes();
  }

  function loadLedger(g) {
    var live = guard();
    if (!LED_M) LED_M = monthKey(new Date());
    //  Defter ve cedvel EYNI ANDA gedir - biri o birini gozlemir
    Promise.all([
      sb.rpc("rpc_ledger_get", { p_class_id: g.id, p_month: LED_M }),
      sb.rpc("rpc_schedule_get", { p_class_id: g.id }).catch(function () { return null; })
    ]).then(function (r) {
      if (!live()) return;
      LED_D = r[0] || {};
      schOxu(r[1]);
      drawLedger(g);
    }).catch(function (e) {
      var box = $("ledgerBox");
      if (box) box.innerHTML = msg("err", fail(e));
    });
  }
  function drawLedger(g) {
    var box = $("ledgerBox");
    if (!box) return;
    var d = LED_D, m = new Date(LED_M), cur = monthKey(new Date()) === LED_M;
    var sts = d.students || [], les = d.lessons || [];
    var paidN = sts.filter(function (x) { return x.paid; }).length;
    var tk = todayKey();
    var today = d.today;
    var h = schFold() +
      '<div class="card tight lhead">' +
        '<button class="btn sm ghost icon" id="ledPrev" aria-label="Əvvəlki ay">' + ic("back") + "</button>" +
        "<b>" + AYL[m.getMonth()] + " " + m.getFullYear() + "</b>" +
        '<button class="btn sm ghost icon" id="ledNext" aria-label="Növbəti ay"' + (cur ? " disabled" : "") + ">" + ic("right") + "</button>" +
        '<span class="muted">' + les.length + " dərs · ödənilib " + paidN + "/" + sts.length + "</span>" +
      "</div>";
    //  bu gun
    if (cur) {
      h += '<div class="card ltoday" id="ledToday">';
      if (today && !LED_EDIT) {
        h += '<div class="lt1"><b>Bu gün dərs oldu ✓</b><span class="muted">' +
          (today.present || []).length + " gəlib · " + (today.absent || []).length + " gəlməyib</span>" +
          '<button class="btn sm ghost" id="ledEdit">Düzəlt</button></div>';
      } else if (!LED_EDIT) {
        h += '<div class="lt1"><b>Bu gün</b><span class="muted">' + dateAz(new Date().toISOString()) +
          "</span>" + '<button class="btn sm go" id="ledOpen">' + ic("group") + "Davamiyyət al</button></div>" +
          '<p class="muted" style="margin:6px 0 0">Dərs olanda basın: şagird siyahısı açılır, gəlməyəni bir toxunuşla işarələyin. Valideyn öz ekranında iştirak sayını görür.</p>';
      } else {
        var pres = today ? (today.present || []) : sts.map(function (x) { return x.id; });
        h += '<div class="lt1"><b>Bu gün kim gəlib?</b><span class="muted">toxunub dəyişin</span></div>' +
          '<div class="lchips" id="ledChips">' + sts.map(function (x) {
            var on = pres.indexOf(x.id) >= 0;
            return '<button type="button" class="lch' + (on ? " on" : "") + '" data-st="' + esc(x.id) + '">' +
              (on ? "✓ " : "") + esc(firstName(x.name) || x.name) + "</button>";
          }).join("") + "</div>" +
          '<div class="row" style="gap:8px;margin-top:10px">' +
            '<button class="btn go" id="ledSave">Yadda saxla</button>' +
            '<button class="btn ghost" id="ledCancel">Ləğv et</button>' +
          "</div><div id=\"ledMsg\"></div>";
      }
      h += "</div>";
    }
    //  sagirdler: istirak + odenis
    h += '<div class="card pad0">' + (sts.length ? sts.map(function (x) {
      var tot = les.length;
      return '<div class="lrow"><div class="g"><b>' + esc(x.name) + "</b>" +
        "<i>" + (tot ? x.present + "/" + tot + " dərs" : "dərs yoxdur") +
          (x.absent ? " · " + x.absent + " gəlməyib" : "") + "</i></div>" +
        '<button class="pay' + (x.paid ? " on" : "") + '" data-pay="' + esc(x.id) + '" data-v="' + (x.paid ? 0 : 1) + '">' +
          (x.paid ? "Ödənilib ✓" : "Ödənilməyib") + "</button></div>";
    }).join("") : '<div class="empty"><b>Şagird yoxdur</b></div>') + "</div>";
    //  dersler
    if (les.length) {
      h += '<details class="more filt" style="margin-top:10px"><summary>Dərslər <span class="fn">' + les.length + "</span></summary>" +
        '<div class="card pad0" style="margin-top:10px">' + les.map(function (l) {
          return '<div class="lrow"><div class="g"><b>' + dateAz(l.held_on) + "</b><i>" + l.present + " gəlib" +
            (l.absent ? " · " + l.absent + " gəlməyib" : "") + "</i></div>" +
            '<button class="btn sm ghost icon" data-ldel="' + esc(l.id) + '" title="Dərsi sil" aria-label="Dərsi sil">' + ic("x") + "</button></div>";
        }).join("") + "</div></details>";
    }
    box.innerHTML = h;
    schBind(g);
    on("ledPrev", "click", function () { var x = new Date(LED_M); x.setMonth(x.getMonth() - 1); LED_M = monthKey(x); LED_EDIT = false; loadLedger(g); });
    on("ledNext", "click", function () { var x = new Date(LED_M); x.setMonth(x.getMonth() + 1); LED_M = monthKey(x); LED_EDIT = false; loadLedger(g); });
    on("ledOpen", "click", function () { LED_EDIT = true; drawLedger(g); });
    on("ledEdit", "click", function () { LED_EDIT = true; drawLedger(g); });
    on("ledCancel", "click", function () { LED_EDIT = false; drawLedger(g); });
    on("ledChips", "click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-st]") : null;
      if (!b) return;
      var on2 = !b.classList.contains("on");
      b.classList.toggle("on", on2);
      b.textContent = (on2 ? "✓ " : "") + b.textContent.replace(/^✓ /, "");
    });
    on("ledSave", "click", function () {
      if (busy) return;
      var pr = [], ab = [];
      Array.prototype.forEach.call(document.querySelectorAll("#ledChips [data-st]"), function (b) {
        (b.classList.contains("on") ? pr : ab).push(b.getAttribute("data-st"));
      });
      setBusy("ledSave", true, "Yadda saxla");
      sb.rpc("rpc_lesson_mark", { p_class_id: g.id, p_held_on: tk, p_present: pr, p_absent: ab })
        .then(function () { busy = false; LED_EDIT = false; loadLedger(g); })
        .catch(function (e) { setBusy("ledSave", false, "Yadda saxla"); $("ledMsg").innerHTML = msg("err", fail(e)); });
    });
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-pay],[data-ldel]") : null;
      if (!b || busy) return;
      if (b.getAttribute("data-pay")) {
        busy = true; b.disabled = true;
        sb.rpc("rpc_payment_set", { p_student_id: b.getAttribute("data-pay"), p_month: LED_M,
                                    p_paid: b.getAttribute("data-v") === "1" })
          .then(function () { busy = false; loadLedger(g); })
          .catch(function (e) { busy = false; b.disabled = false; alert(fail(e)); });
      } else {
        if (!confirm("Bu dərs və iştirak qeydi silinsin?")) return;
        busy = true;
        sb.rpc("rpc_lesson_delete", { p_lesson_id: b.getAttribute("data-ldel") })
          .then(function () { busy = false; loadLedger(g); })
          .catch(function (e) { busy = false; alert(fail(e)); });
      }
    });
  }
  var LED_EDIT = false;

  /* ------------------------------------------------ «Bu gunun dersi»
     Dersden evvel bir kart: novbeti movzu, son kecilen, tapsirigi
     etmeyenler, hazir addimlar.  Melumat rpc_lesson_prep-den (db/126).
     Plan "kecildi" olanda da yenilenir (planDone -> loadPrep).  */
  /*  Zolaqdaki kartin setirleri ayri sorgulardan gelir (plan, ev
      tapsirigi) - hazir olan kimi yerine yazilir.  */
  function gStat(id, text) { var e = $(id); if (e) e.textContent = text; }

  /*  Movzu menzeresi (17.09, Replit eskizinden): qrupun cavab verdiyi
      movzular uc sozle - Yaxsi (>= 80) · Tekrar (60-79) · Zeif (< 60),
      zolaq ve faiz.  Melumat rpc_class_report.topics-dendir (odenisli;
      pulsuzda null -> kart cizilmir).  Zeif birinci, en cox 5, qalani
      hesabatda.  Az cavabli movzu (< 5) seslenmir - bir sual bir movzunu
      «zəif» ede bilmez.  */
  function topicBand(r) {
    r = Number(r) || 0;
    /*  2026-09-22: «Dəstək · 57%» muellimi beynini yormaga mecbur
        edirdi - «dəstək» sozu vəziyyəti yox, bizim daxili terminimizi
        deyirdi.  Indi sade status: Zəif · Təkrar · Yaxşı.  */
    return r >= 80 ? ["k", "Yaxşı"] : (r >= 60 ? ["m", "Təkrar"] : ["l", "Zəif"]);
  }
  /*  Cavab: cizilen movzularin adlari.  Siqnal setirleri bunu gozleyir -
      eyni movzunu iki defe yazmamaq ucun (bax: loadAlerts).  */
  function loadTopicMap(g) {
    var live = guard();
    return sb.rpc("rpc_class_report", { p_class_id: g.id }).then(function (r) {
      if (!live()) return [];
      var box = $("gTopics");
      if (!box) return [];
      var tp = (r && r.topics) || [];
      tp = tp.filter(function (t) { return (Number(t.total) || 0) >= 5; });
      if (!tp.length) { box.innerHTML = ""; return []; }
      tp.sort(function (a, b) { return Number(a.ratio) - Number(b.ratio); });
      var show = tp.slice(0, 5), cnt = { k: 0, m: 0, l: 0 };
      tp.forEach(function (t) { cnt[topicBand(t.ratio)[0]]++; });
      box.innerHTML = '<div class="spacer"></div><div class="card tmap">' +
        '<div class="pt"><b>Mövzu mənzərəsi</b>' +
          '<span class="muted">' + tp.length + " mövzu · " +
            (cnt.l ? '<i class="tm-l">' + cnt.l + " zəif</i> · " : "") +
            (cnt.m ? '<i class="tm-m">' + cnt.m + " təkrar</i> · " : "") +
            '<i class="tm-k">' + cnt.k + " yaxşı</i></span></div>" +
        show.map(function (t) {
          var b = topicBand(t.ratio), ws = t.weak_students || [];
          return '<div class="tm-row tm-' + b[0] + '">' +
            '<div class="tm-h"><span>' + esc(t.name) +
              /*  «1 sagird zeif» kim oldugunu demirdi - muellim asagidaki
                  siqnal setrinden oxuyurdu, yeni EYNI FIKIR IKI YERDE.
                  Adlar bura gelir, siqnal setri gedir.  */
              (ws.length ? '<s>zəif: ' + ws.slice(0, 3).map(function (x) {
                  return '<a href="#/s/' + esc(x.id) + "/" + esc(t.class_id || g.id) +
                    '">' + esc(firstName(x.name) || x.name) + "</a>";
                }).join(", ") + (ws.length > 3 ? " və daha " + (ws.length - 3) : "") +
                "</s>" : "") + "</span>" +
              "<b>" + b[1] + " · " + pct(t.ratio) + "%</b></div>" +
            '<div class="tm-bar"><i style="width:' + pct(t.ratio) + '%"></i></div></div>';
        }).join("") +
        '<div class="tfoot"><a href="#/r/' + esc(g.id) + '">' +
          (tp.length > show.length ? "Bütün " + tp.length + " mövzu → Hesabat" : "Hesabata bax") +
          " " + ic("right") + "</a></div>" +
      "</div>";
      return show.map(function (t) { return String(t.name || ""); });
    }).catch(function () { return []; });
  }

  function loadPrep(g, tam) {
    //  tam: qrup menyusunda (YY) kohne «Dərsdən əvvəl» kartinin tam hali
    var YY = YENI && !tam;
    var live = guard();
    sb.rpc("rpc_lesson_prep", { p_class_id: g.id }).then(function (d) {
      if (!live()) return;
      var box = $("prep");
      if (!box || !d) return;
      var nx = d.next, ls = d.last, pend = d.pending || [];
      //  test (plandan) + yazili (194) birlikde: kartla eyni seyi desin
      var hwUnd = d.hw && d.hw.undone ? d.hw.undone.length : 0;
      gStat("gHw", !d.open && !d.hw ? "yoxdur"
        : ((d.open && pend.length) || hwUnd ? "etməyən var" : "hamı edib"));
      function row(icon, label, body, cls) {
        return '<div class="prow' + (cls ? " " + cls : "") + '">' + ic(icon) +
          '<div><span class="pl">' + label + "</span>" + body + "</div></div>";
      }
      /*  Ad «Dərsdən əvvəl»dir: evvel «Bu günün dərsi» idi - istifadeci
          «bu günün dərsi nədir, harada yazılıb?» dedi.  Kartda tarix yoxdur,
          hamisi DERS PLANINDAN cixir; her sey bir adla cagirilir:
          «Bu günün dərsi» - istifadecinin sozu («hamısı növbəti, hanı
          bugünün dərsi?»): muellim ucun planin ilk kecilmemis dersi ELE
          bu gun kececeyi dersdir.  Plan qutusu ve siyahi nisani da eyni.  */
      /*  YY GORUNUS: «Dərsdən əvvəl» DORD isi bir kartda dasiyirdi -
          bu gunun dersi, son kecilen, ev tapsirigi testi, yazili.
          Muellim: «bu bir yerdəki dolaşıqlığı aradan qaldırar».
          Indi kartda YALNIZ bu gunun dersi qalir:
            · «Son keçilən» silindi - plan siyahisinda onsuz da
              isarelenmis ən son ders odur, tekrar idi;
            · «Ev tapşırığı» Tapşırıqlar ekranina aiddir, plana yox.
          Kohne gorunus toxunulmur.  */
      /*  YY + plan var: bu gunun dersi PLAN QUTUSUNDA onsuz da yazilib
          («BU GÜNÜN DƏRSİ · 3. Çıxma · Keçildi»).  Burada onu tekrar
          etmek movzunun adini iki defe yazmaq idi.  Kart daralir:
          yalniz ISINME qalir - plan qutusunda olmayan yeganə is.
          Plan yoxdursa kart hec cixmir: «Planı qur» linki plan
          qutusunun ozundedir.  */
      /*  23.09: acar bagliyken kartin yeganə isi (isinme) yoxdur -
          kart butovlukde cixmir.  Artiq yigilmis isinme varsa netice
          gorunmeye davam edir: muellim onu itirmesin.  */
      if (YY && (!d.has_plan || !nx ||
                   (!nx.warm_test_id && (!d.paid || !DERS_HAZIR)))) {
        box.innerHTML = ""; return;
      }
      var h = '<div class="spacer"></div><div class="card prep">' +
        //  16.09 (istifadeci: «dağınıq»): alt yazi cixdi - asagidaki
        //  etiketlerin tekrari idi; fesil ve tarix oz setrinde (.sub)
        '<div class="pt"><b>' + (YY ? "İsinmə testi" : "Dərsdən əvvəl") + "</b></div>";
      //  1. novbeti movzu - YY-de movzunun adi plan qutusundadir,
      //     burada yalniz isinme testi qalir (yuxarida yazildi)
      if (YY) {
        h += '<p class="muted pwt">Dərsdən əvvəl beş sual — ' +
          "«<b>" + esc(nx.topic) + "</b>» mövzusundan.</p>" +
          (nx.warm_test_id
            ? '<div class="warmline"><span class="wres">' + (nx.warm_takers
                ? Math.round(nx.warm_avg || 0) + "% · " + nx.warm_takers + " şagird"
                : "verilib") + '</span> <a href="#/t/' + esc(nx.warm_test_id) + '">vərəqə bax</a></div>'
            : (DERS_HAZIR
                ? '<button class="btn go wide" id="prepWarm" data-item="' +
                  esc(nx.item_id) + '">' + ic("gen") +
                  "İsinmə testini hazırla</button>"
                : ""));
      } else if (!d.has_plan) {
        h += row("doc", "Bu günün dərsi",
          '<span class="muted">Dərs planı yoxdur. Plan qursanız bu günün dərsi və hazır test burada olacaq. ' +
          '<a href="#" id="prepPlan">Planı qur</a></span>');
      } else if (nx) {
        /*  ISINME AYRI SETIRDEDIR (istifadeci tutdu: «çox bitişikdir,
            sanki yeni dərs verirsən»).  Movzunun adi ile duyme yanasi
            duranda goz onlari BIR cumle kimi oxuyurdu.  Indi movzu
            yuxarida, isinme altda - ne oldugu da yazilir: «dərsdən
            əvvəl 5 sual».  */
        h += row("doc", "Bu günün dərsi", "<b>" + esc(nx.topic) + "</b>" +
          //  «3/7» neyin 3-u idi, bilinmirdi - indi «fəsli · dərs 3/7»
          (nx.group ? '<s class="muted sub">«' + esc(nx.group) + "» fəsli · dərs&nbsp;" + nx.gpos + "/" + nx.gtotal + "</s>" : "") +
          //  135: isinme - dersden evvel 5 sual
          (nx.warm_test_id
            ? '<div class="warmline"><b>İsinmə</b> <s class="muted">dərsdən əvvəl 5 sual</s>' +
              '<span class="wres">' + (nx.warm_takers
                ? Math.round(nx.warm_avg || 0) + "% · " + nx.warm_takers + " şagird"
                : "verilib") + '</span> <a href="#/t/' + esc(nx.warm_test_id) + '">vərəq</a></div>'
            //  30.09: isinme baglidir (DERS_HAZIR) - «İsinmə dərsdən əvvəl 5 sual» yazisi duymesiz qalirdi,
            //  yalan ved kimi oxunurdu.  Yigilmis isinme varsa (yuxaridaki budaq) gorunur.
            : (d.paid && DERS_HAZIR
                ? '<div class="warmline"><b>İsinmə</b> <s class="muted">dərsdən əvvəl 5 sual</s>' +
                  '<button class="plmk" id="prepWarm" data-item="' +
                  esc(nx.item_id) + '">Hazırla</button></div>'
                : "")));
      } else {
        h += row("doc", "Bu günün dərsi", '<span class="muted">Plan tam keçilib. 🎉</span>');
      }
      //  2. son kecilen - YY-de plan siyahisinda gorunur, tekrar etmirik
      if (ls && !YY) {
        h += row("check", "Son keçilən", "<b>" + esc(ls.topic) + "</b>" +
          '<s class="muted sub">' + dateAz(ls.done_at) +
          (ls.test_id
            ? (ls.avg != null ? " · test " + Math.round(ls.avg) + "% · " + (ls.takers || 0) + " şagird"
                               : " · test verilib, hələ yazan yoxdur")
            : "") + "</s>");
      }
      //  3. ev tapsirigi - TEST (plandan) ve YAZILI (194) bir setirde,
      //     her biri oz sozu ile: evvel iki ayri setir idi («Ev tapşırığı»
      //     + «Yazılı tapşırıq»), istifadeci «çox dolaşıqdır» dedi.
      /*  16.09 (istifadeci: «dağınıq, tam oxunaqlı olsun»): TEST ve
          YAZILI iki ayri qutu.  Her qutu: bas setir (etiket · kim/son
          tarix · sagda veziyyet), altda metn, altda adlar, sagda kecid.
          Metnler testlerde iddia olunur: «Açıq tapşırıq yoxdur»,
          «Etməyənlər», «4/12», «etməyən: …», «0/2 etdi», «Hamı edib»,
          «bütün qrup», «son tarix», «hamısı».  */
      function hwBox(label, sub, status, body) {
        return '<div class="hwl"><div class="hwh"><i>' + label + "</i>" +
          (sub ? '<s class="muted">' + sub + "</s>" : "") + status + "</div>" + (body || "") + "</div>";
      }
      var tl;
      if (!d.open) {
        tl = hwBox("Test", "", '<span class="hwst m">Açıq tapşırıq yoxdur</span>');
      } else if (!pend.length) {
        tl = hwBox("Test", "", '<span class="hwst k">Hamı edib ✓</span>');
      } else {
        tl = hwBox("Test", "", '<span class="hwst w">Etməyənlər · ' + pend.length + "/" + d.students + " şagird</span>",
          '<div class="hwn">' + pend.slice(0, 8).map(function (x) {
            //  yalniz ad: tam adlar telefonda uc setir tuturdu (istifadeci)
            return '<a href="#/s/' + esc(x.student_id) + "/" + esc(g.id) + '" title="' + esc(x.name) + '">' +
              esc(firstName(x.name) || x.name) + "</a>" + (x.n > 1 ? " (" + x.n + ")" : "");
          }).join('<span class="cm">, </span>') + (pend.length > 8 ? " və daha " + (pend.length - 8) : "") + "</div>");
      }
      var hw = d.hw, und = hw ? (hw.undone || []) : [], yl;
      if (!hw) {
        yl = hwBox("Yazılı", "", '<span class="hwst m">Yazılmayıb</span>',
          '<div class="hwf"><a href="#/a/' + esc(g.id) + (YENI ? "/h" : "") + '">Yaz →</a></div>');
      } else {
        var hd = Number(hw.done) || 0, ht = Number(hw.total) || 0;
        var who = hw.personal ? "yalnız " + esc(firstName(hw.student || "") || hw.student || "") : "bütün qrup";
        var st, names = "";
        if (!ht) st = '<span class="hwst m">şagird yoxdur</span>';
        else if (!und.length) st = '<span class="hwst k">Hamı edib ✓</span>';
        else {
          st = '<span class="hwst w">' + hd + "/" + ht + " etdi</span>";
          names = '<div class="hwn">etməyən: ' + und.slice(0, 8).map(function (n) { return '<span class="nm">' + esc(firstName(n) || n) + "</span>"; }).join('<span class="cm">, </span>') +
            (und.length > 8 ? " və daha " + (und.length - 8) : "") + "</div>";
        }
        yl = hwBox("Yazılı", who + (hw.due ? " · son tarix " + hwDay(hw.due) : ""), st,
          '<div class="hwb">' + esc(hw.body) + "</div>" + names +
          '<div class="hwf"><a href="#/a/' + esc(g.id) + '">hamısı →</a></div>');
      }
      //  YY: ev tapsirigi Tapsiriqlar ekranindadir - plana aid deyil
      if (!YY) {
        h += row("clip", "Ev tapşırığı", tl + yl,
          (d.open && pend.length) || (hw && und.length) ? "pwarn" : "");
      }
      /*  MENYU (tam): «Dərsdən əvvəl» BIR boyuk kart idi - istifadeci:
          «ayrı kartlara bölək, daha oxunaqlı olsun».  Indi her is oz
          kartindadir: bu günün dərsi · son keçilən · test · yazılı.  */
      function tamKart(nis, basliq, alt, govde, cls) {
        return '<div class="card prep dk ' + nis + (cls ? " " + cls : "") + '">' +
          '<div class="dkh"><span class="dki">' + ic(nis === "k-ders" ? "cal" : nis === "k-son" ? "check"
            : nis === "k-test" ? "clip" : "pen") + "</span>" +
          '<b class="dkt">' + basliq + "</b>" +
          (alt ? '<span class="dka">' + alt + "</span>" : "") + "</div>" + govde + "</div>";
      }
      function tamHazirla() {
        var k = '<div class="msec dkm">Dərsdən əvvəl</div><div class="dkgrid">', body;
        if (!d.has_plan) {
          body = '<p class="muted dkp">Dərs planı yoxdur. Plan qursanız bu günün dərsi və hazır test burada olacaq.</p>' +
            '<a href="#" id="prepPlan" class="btn sm ghost">' + ic("plus") + "Planı qur</a>";
        } else if (nx) {
          var gp = Number(nx.gpos) || 0, gt = Number(nx.gtotal) || 0;
          body = '<p class="dkm1">' + esc(nx.topic) + "</p>" +
            (nx.group
              ? '<div class="dkfs"><span class="dkchip">' + esc(nx.group) + "</span>" +
                (gt ? '<span class="dkn">dərs <b>' + gp + "</b> / " + gt + "</span>" : "") + "</div>" +
                (gt ? '<div class="dkbar" aria-hidden="true"><i style="width:' +
                  Math.max(4, Math.min(100, Math.round(gp * 100 / gt))) + '%"></i></div>' : "")
              : "") +
            (nx.warm_test_id
              ? '<div class="warmline"><b>İsinmə</b> <s class="muted">dərsdən əvvəl 5 sual</s>' +
                '<span class="wres">' + (nx.warm_takers
                  ? Math.round(nx.warm_avg || 0) + "% · " + nx.warm_takers + " şagird"
                  : "verilib") + '</span> <a href="#/t/' + esc(nx.warm_test_id) + '">vərəq</a></div>'
              : (d.paid && DERS_HAZIR
                  ? '<div class="warmline"><b>İsinmə</b> <s class="muted">dərsdən əvvəl 5 sual</s>' +
                    '<button class="plmk" id="prepWarm" data-item="' + esc(nx.item_id) + '">Hazırla</button></div>'
                  : ""));
        } else {
          body = '<p class="dkm1">Plan tam keçilib 🎉</p>';
        }
        k += tamKart("k-ders", "Bu günün dərsi", "", body);
        if (ls) {
          var av = ls.test_id && ls.avg != null ? Math.round(ls.avg) : null;
          k += tamKart("k-son", "Son keçilən", dateAz(ls.done_at),
            '<p class="dkm1">' + esc(ls.topic) + "</p>" +
            (ls.test_id
              ? (av != null
                  ? '<div class="dkres"><span class="dkbig ' + (av >= 70 ? "n-hi" : av >= 50 ? "n-mid" : "n-low") + '">' + av +
                    '%</span><span class="dkn">test nəticəsi · ' + (ls.takers || 0) + " şagird</span></div>"
                  : '<p class="muted dkp">Test verilib, hələ yazan yoxdur.</p>')
              : "") +
            (d.paid
              ? '<button class="btn sm ghost" id="prepGen">' + ic("gen") + "«" + esc(ls.group || ls.topic) + "» testi yığ</button>"
              : ""));
        }
        k += tamKart("k-test", "Test", "ev tapşırığı", tl.replace(/^<div class="hwl">/, '<div class="hwl tam">'),
          d.open && pend.length ? "pwarn" : "");
        k += tamKart("k-yaz", "Yazılı tapşırıq", "ev tapşırığı", yl.replace(/^<div class="hwl">/, '<div class="hwl tam">'),
          hw && und.length ? "pwarn" : "");
        return k + "</div>";
      }
      //  4. addimlar
      if (tam) h = tamHazirla(); else
      h += (YY ? "" : '<div class="pbtns">') +
        (!YY && ls && d.paid
          //  suallar fesle baglidir - duymede fesil adi (alt movzu deyil)
          ? '<button class="btn sm" id="prepGen">' + ic("gen") + "«" + esc(ls.group || ls.topic) + "» testi yığ</button>"
          : "") +
        //  menyuda «Tapşırıq ver» duymesi artiq asagidadir - ikinci yox
        (YY || tam ? ""
              : '<button class="btn sm ghost" id="prepAsg">' + ic("clip") + "Tapşırıq ver</button>") +
      (YY ? "</div>" : "</div></div>");
      box.innerHTML = h;
      on("prepAsg", "click", function () { nav("#/a/" + g.id); });
      on("prepWarm", "click", function () {
        var b = $("prepWarm");
        if (busy || !b) return;
        busy = true; b.disabled = true; b.textContent = "Yığılır…";
        sb.rpc("rpc_pack_warm", { p_item_id: b.getAttribute("data-item"), p_count: 5 })
          .then(function () { busy = false; loadPrep(g, tam); })
          .catch(function (e) { busy = false; b.disabled = false; b.textContent = "Hazırla"; alert(fail(e)); });
      });
      if (!tam) prepPlanLink();
      on("prepPlan", "click", function (e) {
        e.preventDefault();
        if (tam) { nav("#/g/" + g.id + "/p"); return; }
        var b = document.querySelector('#gTabs [data-v="p"]');
        if (b) b.click();
        var op = $("btnPlOpen");
        if (op && !op.classList.contains("hide")) op.click();
      });
      on("prepGen", "click", function () {
        //  generator: qrupun fenn/sinfi + son kecilen fesil secili
        var f = genFilter();
        f.subject = d.subject || ""; f.levels = d.level ? [d.level] : [];
        f.topics = ls.topic_id ? [ls.topic_id] : []; f.remNames = [];
        f.difficulty = []; f.mode = "mixed"; f.cls = ""; f.title = ""; f.asg = ""; f.asgStu = ""; f.asgStus = [];
        f.count = 10;
        //  08.10: qrupdan gelende tapsiriq ekranina qayitmaq YOXDUR - test yigilan kimi hemin qrupa verilir
        //  (son tarix 7 gun, 1 cehd).  Niyyet bir defelikdir: screenGen oxuyub silir.
        f.back = ""; f.backName = "";
        GEN_ENTRY = { id: g.id, name: g.name || "" };
        nav("#/gen");
      });
    }).catch(function () {});   /* kart yardimcidir - xetasi ekrani pozmasin */
  }

  /*  tmap: loadTopicMap-in vedi - cizilen movzularin adlari.
      «Zeif movzu» siqnali Movzu menzeresinde ADBAAD var; ikisi yan-yana
      duranda muellim eyni fikri iki defe oxuyurdu.  Menzerede olan
      movzu burada tekrarlanmir; menzere cizilmeyibse (az cavab) setir
      yerinde qalir - melumat itmir.  */
  function loadAlerts(gid, tmap) {
    var live = guard();
    Promise.all([
      sb.rpc("rpc_class_alerts", { p_class_id: gid }),
      tmap || Promise.resolve([])
    ]).then(function (rr) {
      if (!live()) return;
      var v = rr[0], shown = rr[1] || [];
      var box = $("alerts");
      if (!box || !v) return;
      if (v.alerts === null) return;              // pulsuz hesab - sessiz
      var list = (v.alerts || []).filter(function (a) {
        return !(a.kind === "weak" && shown.indexOf(String(a.topic || "")) >= 0);
      });
      if (!list.length) { box.innerHTML = ""; return; }   // siqnal yoxdursa sakitlik
      box.innerHTML = '<div class="spacer"></div>' +
        '<div class="card pad0">' + list.map(function (a) {
          var t;
          if (a.kind === "risk") {
            t = "son testlərdə geriləyir (" + pct(a.prev3) + "% → " +
                pct(a.last3) + "%)" +
                (a.topic ? " · zəif: " + esc(a.topic) : "");
          } else if (a.kind === "weak") {
            t = "zəif mövzu: " + esc(a.topic || "") +
                " (" + pct(a.topic_ratio) + "%)";
          } else {
            t = "son 3 testdə sabit " + pct(a.last3) + "% — əla gedir";
          }
          return '<button class="al ' + a.kind + '" data-al="' +
            esc(a.student_id) + '">' +
            ic(a.kind === "star" ? "check" : "warn") +
            '<span><b>' + esc(a.name) + "</b> " + t + "</span>" +
            '<span class="arrow">' + ic("right") + "</span></button>";
        }).join("") + "</div>";
      Array.prototype.forEach.call(box.querySelectorAll("[data-al]"), function (b) {
        b.addEventListener("click", function () {
          nav("#/s/" + b.getAttribute("data-al") + "/" + gid);
        });
      });
    }).catch(function () {});   /* siqnal yardimcidir - xetasi ekrani pozmasin */
  }

  /* ------------------------------------------------------- qrup detali */
  /* ================================================================
     DERS PLANI - "komekci isci"
     Movzu agaci real derslik ardicilligindadir; plan TARIXLE yox,
     ARDICILLIQLA yasayir: "Kecildi" deyilmeyince cari movzu deyismir.
     "Kecildi"den sonra sistem ozu teklif edir: yoxlama testi yigilsin?
     Test yaranan kimi qrupa tapsiriq da verilir - sagird derhal gorur.
     ================================================================ */
  var PLD = null;   // son plan_get cavabi (redraw ucun)

  function loadPlan(g) {
    var live = guard();
    sb.rpc("rpc_plan_get", { p_class_id: g.id }).then(function (d) {
      if (!live()) return;
      PLD = d || {};
      drawPlan(g);
    }).catch(function () {
      var box = $("planBox");
      if (box) box.innerHTML = "";
    });
  }

  function drawPlan(g) {
    var box = $("planBox");
    if (!box) return;
    var d = PLD || {};
    var plans = d.plans || [];

    if (!plans.length) {
      gStat("gPlN", d.paid ? "qurulmayıb" : "paketlə");
    } else {
      var p0 = plans[0], pc0 = p0.total ? Math.round(p0.done * 100 / p0.total) : 0;
      gStat("gPlN", p0.done + " / " + p0.total + " · " + pc0 + "%");
      var bb = $("gPlBar"), bi = $("gPlB");
      if (bb) bb.classList.remove("hide");
      if (bi) bi.style.width = pc0 + "%";
    }

    if (!plans.length) {
      if (!d.paid) {
        box.innerHTML =
          '<div class="card plock">' +
            '<div class="lic">' + ic("lock") + "</div>" +
            "<div><b>Dərs planı — abunə paketi ilə</b>" +
            '<p class="muted" style="margin:4px 0 0">Mövzu təqvimi, «keçildi» ' +
              "jurnalı və hər mövzudan sonra bir klikə yoxlama testi." +
              (plansOn() ? ' <a href="#/p">Paketlərə bax</a>' : "") + "</p></div>" +
          "</div>";
        return;
      }
      /*  Plan yoxdursa bir setir + duyme; forma duymeye basanda acilir.
          Evvel iki cumle izah ve iki secim her qrupda daim acıq idi
          (UX yoxlamasi).  */
      box.innerHTML =
        '<div class="card">' +
          '<div class="plopen">' +
            '<span class="muted">Mövzu təqvimi, «keçildi» jurnalı, hər mövzudan ' +
              "sonra bir klikə yoxlama testi.</span>" +
            '<button class="btn sm" id="btnPlOpen">' + ic("plus") + "Planı qur</button>" +
          "</div>" +
          '<div id="plForm" hidden>' +
            '<div class="fieldrow" style="margin-top:14px">' +
              '<div><label for="plSub">Fənn</label><select id="plSub"></select></div>' +
              '<div style="flex:0 0 150px"><label for="plLev">Sinif</label>' +
                '<select id="plLev"></select></div>' +
            "</div>" +
            '<div id="plMsg"></div>' +
            '<button class="btn go" id="btnPlMk">' + ic("plus") + "Planı qur</button>" +
          "</div>" +
        "</div>";
      on("btnPlOpen", "click", function () {
        var fm = $("plForm"), op = $("btnPlOpen");
        if (fm) fm.hidden = false;
        if (op) op.parentNode.hidden = true;
      });
      //  Siyahida YALNIZ movzu agaci olan fenn+sinif kombinasiyalari -
      //  agacsiz fenni ("Kurikulum" ve s.) secib xeta almaq olmasin.
      //  Sinif siyahisi fenne gore daralir.
      sb.rpc("rpc_plan_options", {}).then(function (opts) {
        opts = subFilter(opts || []);
        var sel = $("plSub"), lev = $("plLev");
        if (!sel || !lev) return;
        sel.innerHTML = opts.map(function (x) {
          return '<option value="' + esc(x.slug) + '">' + esc(x.name) + "</option>";
        }).join("");
        function fillLev() {
          var cur = null;
          for (var i = 0; i < opts.length; i++) {
            if (opts[i].slug === sel.value) cur = opts[i];
          }
          lev.innerHTML = ((cur && cur.levels) || []).map(function (x) {
            return '<option value="' + esc(x.code) + '">' + esc(x.name) + "</option>";
          }).join("");
          //  qrupun oz sinfi siyahidadirsa, onu sec
          var gl = levelName(g.level_id);
          if (gl) {
            for (var j = 0; j < lev.options.length; j++) {
              if (lev.options[j].text === gl) lev.selectedIndex = j;
            }
          }
        }
        fillLev();
        sel.addEventListener("change", fillLev);
      }).catch(function (e) {
        //  siyahi gelmese sebebi gizletme - bos select cashdirir
        var m = $("plMsg");
        if (m) m.innerHTML = msg("err", "Fənn siyahısı yüklənmədi: " + fail(e));
      });
      on("btnPlMk", "click", function () {
        if (busy) return;
        setBusy("btnPlMk", true, "Planı qur");
        sb.rpc("rpc_plan_create", {
          p_class_id: g.id,
          p_subject: ($("plSub") || {}).value || "",
          p_level: ($("plLev") || {}).value || ""
        }).then(function () { busy = false; loadPlan(g); })
          .catch(function (e) {
            setBusy("btnPlMk", false, "Planı qur");
            var m = $("plMsg");
            if (m) m.innerHTML = msg("err", fail(e));
          });
      });
      return;
    }

    //  08.10: yenidən çəkiləndə «Bütün mövzular» bağlanmasın (test yığandan sonra səhifə yığılırdı)
    var wasOpen = {};
    Array.prototype.forEach.call(box.querySelectorAll(".card.plan"), function (c) {
      var d0 = c.querySelector(":scope > details");
      if (d0 && d0.open) wasOpen[c.getAttribute("data-p")] = true;
    });
    box.innerHTML = plans.map(function (p) {
      var items = p.items || [];
      var cur = null, lastDone = null;
      for (var i = 0; i < items.length; i++) {
        if (!items[i].done && !cur) cur = items[i];
        if (items[i].done) lastDone = items[i];
      }
      var pct = p.total ? Math.round(p.done * 100 / p.total) : 0;
      /*  Alt movzular varsa setirler artiq FESIL deyil, DERSDIR -
          "2 / 47 ders" demek "2 / 11 movzu"dan durustdur.  */
      var grouped = items.some(function (x) { return !!x.group_id; });
      var unit = grouped ? " dərs · " : " mövzu · ";
      /*  Ardicil setirleri feslere boluruk.  Fesil DB-de setir deyil -
          server onu topics.parent_id-den toredir, biz burada yigiriq.  */
      var blocks = [];
      items.forEach(function (it) {
        var last = blocks[blocks.length - 1];
        if (it.group_id && last && last.gid === it.group_id) {
          last.items.push(it); return;
        }
        blocks.push({ gid: it.group_id || null, name: it.group || "", items: [it] });
      });
      return '<div class="card plan" data-p="' + esc(p.id) + '">' +
        '<div class="plhead"><b>' + esc(p.subject) + " · " + esc(p.level) + "</b>" +
          "<span>" + p.done + " / " + p.total + unit + pct + "%</span></div>" +
        //  135: her movzunun uc parcasi bir ekranda
        '<a href="#/pk/' + esc(p.id) + '" class="plpack">' + ic("doc") + "Dərs paketi: ev tapşırığı · rüb sınağı</a>" +
        '<div class="plbar"><i style="width:' + pct + '%"></i></div>' +
        (cur
          ? '<div class="plcur"><span class="pltag">Bu günün dərsi</span>' +
            (cur.group
              ? '<span class="plgn">«' + esc(cur.group) + "» fəsli" +
                (cur.gtotal ? " · dərs&nbsp;" + cur.gpos + "/" + cur.gtotal : "") + "</span>"
              : "") +
            "<b>" + cur.ord + ". " + esc(cur.topic) + "</b>" +
            '<div class="plbtns">' +
              '<button class="btn go sm" data-pldone="' + esc(cur.id) + '"' +
                (d.paid ? "" : " disabled title=\"Abunə paketi ilə\"") + ">" +
                ic("check") + "Keçildi</button>" +
            "</div>" +
            '<div class="plslot" id="pls-' + esc(p.id) + '"></div></div>'
          //  30.09: sətirlər dərsdirsə «dərslər» (yuxarıdakı «N / M dərs» ilə eyni söz)
          : '<div class="plcur done"><b>🎉 Bütün ' + (grouped ? "dərslər" : "mövzular") + " keçilib!</b>" +
            '<p class="muted" style="margin:6px 0 0">Plan tamamlanıb — ' +
            "hesabatda zəif mövzulara baxıb təkrar testlər verə bilərsiniz.</p>" +
            //  30.09: SON dersi «Kecildi» edende cari ders qalmir - teklif qutusunun yeri yox idi
            //  (planDone #pls-<plan> tapmirdi) ve «Ev tapsirigi verilsinmi?» hec vaxt cixmirdi
            '<div class="plslot" id="pls-' + esc(p.id) + '"></div></div>') +
        /*  YENI gorunus: «Son keçilən» artıq ayrıca kartda deyil -
            muellim onu «Bütün mövzular» açmaqla tapmalı olurdu.
            Plan qutusunun özündə, bu günün dərsinin altında bir sətir:
            ad · tarix · testin ortalaması · vərəq.  */
        (YENI && lastDone
          ? '<div class="plprev"><s>Son keçilən</s><b>' + esc(lastDone.topic) + "</b>" +
            (lastDone.done_at ? '<s class="pldate">' + dateAz(lastDone.done_at) + "</s>" : "") +
            (lastDone.avg != null
              ? '<em class="plavg ' + (Number(lastDone.avg) >= 80 ? "pvh"
                  : (Number(lastDone.avg) >= 60 ? "pvm" : "pvl")) + '">' +
                Math.round(Number(lastDone.avg)) + "%</em>"
              : "") +
            (lastDone.test_id
              ? '<a href="#/t/' + esc(lastDone.test_id) + '" class="pltest">vərəq</a>' : "") +
            "</div>"
          : "") +
        /*  08.10: nəticə / təsdiq qutusu «Bütün mövzular»dan ƏVVƏL - siyahı bağlı olanda da görünür
            (əvvəl <details>-in içində idi: yığılandan sonra səhifə bağlanır, «göndərildi» görünmürdü).  */
        '<div id="plm-' + esc(p.id) + '"></div>' +
        "<details><summary>Bütün mövzular</summary>" +
          '<div class="pllist">' + (function () {
            /*  Gelecek fesiller gizli: 8-ci sinifde 11 fesil siyahini
                uzadirdi, muellime ise kecilen + cari lazimdir.  Qalani
                "Novbetilere bax" altinda acilir (istifadeci teklifi).  */
            var ci = -1;
            blocks.forEach(function (bl, i) {
              if (cur && bl.items.some(function (x) { return x.id === cur.id; })) ci = i;
            });
            if (ci < 0) ci = blocks.length - 1;
            function grp(bl, i) {
              var rows = bl.items.map(plRow).join("");
              if (!bl.gid) return rows;          //  fesilsiz - duz setir
              /*  Fesil YIGILMIS gelir.  Yalniz cari dersin fesli acıq acilir.  */
              var nd = bl.items.filter(function (x) { return x.done; }).length;
              /*  23.09: secim FESILDEDIR.  Aktiv olmasi ucun feslin
                  BUTUN dersleri kecilmelidir - yarimciq fesilden test
                  yigilsa, sagird hele kecilmemis dersin sualini alir.
                  Deyer: son dersin item id-si (hovuz onsuz da fesildir).  */
              var tam = nd === bl.items.length && bl.items.length > 0;
              var son = tam ? bl.items[bl.items.length - 1] : null;
              return '<details class="plgrp"' + (i === ci ? " open" : "") + ">" +
                "<summary><em class=\"plgn0\">" + (blocks.indexOf(bl) + 1) + "</em><b>" + esc(bl.name) + "</b>" +
                '<span class="plgc' + (tam ? " full" : "") + '">' +
                  nd + "/" + bl.items.length + "</span>" +
                /*  23.09: fesil testi ARTIQ BURADADIR - ders setrinde
                    yox.  Butun dersler kecilibse cixir; yarimciq
                    fesilde cixmir, cunki hovuzda hele kecilmemis
                    dersin sualı var.  «son» - feslin son dersinin
                    item id-si, movcud yol (rpc_plan_test) dəyişmir.  */
                (tam && son && !planFesilVar(son)
                  ? '<button class="plmk plgm" data-plmk="' + esc(son.id) + '" data-sc="fesil"' +
                    (d.paid ? "" : ' disabled title="Abunə paketi ilə"') +
                    ">fəsildən test yığ</button>"
                  : "") +

                "</summary>" +
                rows + "</details>";
            }
            var now = blocks.slice(0, ci + 1), next = blocks.slice(ci + 1);
            var h = now.map(grp).join("");
            //  fesilsiz duz planda cari dersden sonrakilar da gizlenir
            if (blocks.length === 1 && !blocks[0].gid && cur) {
              var it = blocks[0].items, k = -1;
              it.forEach(function (x, i) { if (x.id === cur.id) k = i; });
              if (k >= 0 && k < it.length - 1) {
                h = it.slice(0, k + 1).map(plRow).join("");
                next = [{ items: it.slice(k + 1), flat: true }];
              }
            }
            //  secim duymesi ("Seçilən mövzudan test yığ") siyahinin
            //  bilavasite altinda - secilen setirlerin yaninda
            h += '<div class="plmbar" id="plmb-' + esc(p.id) + '"></div>' +
                 '<div class="plsb" id="plsb-' + esc(p.id) + '"></div>';
            if (next.length) {
              var nn = next.reduce(function (a, b) { return a + b.items.length; }, 0);
              h += '<details class="plnext"><summary>Növbətilərə bax ' +
                '<span class="fn">' + (next[0].flat ? nn + " mövzu" : next.length + " fəsil · " + nn + " dərs") +
                "</span></summary>" +
                next.map(function (bl, j) {
                  return bl.flat ? bl.items.map(plRow).join("") : grp(bl, ci + 1 + j);
                }).join("") + "</details>";
            }
            return h;
          })() + "</div>" +
          //  16.09 (istifadeci): «Planı sil» test duymesinin dibinde idi -
          //  el deye bilerdi.  Indi ayri setirde, sag kenarda, kicik link.
          '<div class="pldelrow"><button class="lnk del" data-pldel="' + esc(p.id) +
            '">Planı sil</button></div>' +
        "</details>" +
      "</div>";

    
  function plRow(it) {
            /* Movzu testinin qrup ortalamasi - plan adaptiv olsun:
               zeif cixan movzu qirmizi gorunur, "tekrar yig" teklif olunur */
            var avgN = it.avg == null ? null : Number(it.avg);
            var avgChip = "";
            if (it.done && avgN != null) {
              avgChip = '<b class="plavg ' +
                (avgN >= 80 ? "pvh" : (avgN >= 60 ? "pvm" : "pvl")) +
                '" title="Qrup ortalaması · ' + (Number(it.takers) || 0) +
                ' şagird">' + Math.round(avgN) + "%</b>";
            }
            var weak = it.done && it.test_id && avgN != null && avgN < 60;
            //  "ok" YOX: base.css-de .ok yasil netice qutusudur - setir sisirdi
            //  .acts: faiz / vərəq / test yığ olan setir - telefonda bunlar
            //  ikinci setre kecir; yalniz qutu + «geri al» olan setir kecmir
            return '<div class="plrow' + (it.done ? " done" : "") +
              (cur && it.id === cur.id ? " cur" : "") +
              (avgChip || it.test_id || (it.done && Number(it.gtotal) > 1) ||
               (it.done && it.can_test) || (it.done && it.ders_hazir) ? " acts" : "") + '">' +
              "<i>" + (it.done ? "✓" : it.ord) + "</i>" +
              "<span>" + esc(it.topic) +
                (it.done && it.done_at
                  ? '<s class="pldate">' + dateAz(it.done_at) + "</s>" : "") +
                //  siyahida novbeti ders secilmirdi (istifadeci: «bugünün
                //  dərsi açıq-aydın bilinmir») - nisan + fon
                (cur && it.id === cur.id ? ' <em class="plnext">bu gün</em>' : "") +
              "</span>" +
              avgChip +
              /*  01.12 (istifadeci): fesilsiz (DUZ) movzuda bu yol aciqdir - movzunun OZ hovuzundan yigir
                  (rpc_plan_test / _multi), dersin nisanina ehtiyac yoxdur.  Evvel «Sonra» desen hemin
                  movzudan plandan test yigmaq yolu qalmirdi (ingilis, Az dili 1-3).  Fesilli planda
                  DERS_HAZIR ile bagli qalir (orada «Test yığ» dersin nisani ile isleyir - plsel).  */
              ((DERS_HAZIR || !it.group_id) && it.done && d.paid
                //  01.12: qutu <label> icinde - toxunma sahesi 44 px (qutunun ozu 20 px)
                ? '<label class="plckw"><input type="checkbox" class="plck" data-plck="' + esc(p.id) +
                  '" value="' + esc(it.id) + '"' + (it.group_id ? "" : ' data-duz="1"') + ' title="Test üçün seç"></label>'
                : "") +
              (it.test_id
                //  903: feslin SON dersinde saxlanmis FESIL testi «dersin testi» deyil -
                //  adi ile ayrilir ki, ders hazir olanda ikisi qarismasin
                ? '<a href="#/t/' + esc(it.test_id) + '" class="pltest">' +
                  (it.test_id === it.fesil_test_id ? "fəsil vərəqi" : "vərəq") + "</a>"
                /*  can_test serverden gelir: fesilsiz movzuda ozu,
                    fesildə ise YALNIZ son dersde.  Suallar fesle
                    baglidir - hər dersde teklif etsek bes ders eyni
                    hovuzdan demek olar eyni testi yigardi.  */
                /*  23.09: «test yig» DERS setrinden FESIL basligina
                    kocdu.  Duyme onsuz da FESIL testi yigirdi, amma
                    ders setrinde durdugu ucun muellim onu «bu dersin
                    testi» kimi oxuyurdu.  Yeri yanlis idi, ozu yox.
                    Burada yalniz IZAH qalir - fesil hele bitmeyibse.
                    «gpos < gtotal» = bu, feslin son dersi deyil; son
                    ders kecilende duyme basliqda cixir, burada izaha
                    ehtiyac qalmir.  */
                : (it.done && Number(it.gtotal) > 1 && !it.ders_hazir
                   && Number(it.gpos) < Number(it.gtotal)
                    ? '<s class="plwait" title="Suallar fəsil hovuzundandır — ' +
                      'test fəsil bitəndə yığılır">fəsil sonunda · ' +
                      esc(String(it.gpos)) + "/" + esc(String(it.gtotal)) + "</s>"
                    : "")) +
              /*  30.09: DERS TESTI dərs-dərs açılır.  «ders_hazir» serverdən gəlir
                  (app.ders_sual_sayi >= app.ders_min) - brauzer saymır.  Hazır dərsdə,
                  öz testi hələ yoxdursa: «test yığ» (yalnız BU dərsdən).  Fəsil testi
                  ayrıdır - başlıqdakı düymə, «fəsil vərəqi» dərsin öz testi sayılmır.
                  Hazır olmayan dərsdə yuxarıdakı «fəsil sonunda» izahı qalır.  */
              /*  08.10: sətirdə «test yığ» düyməsi YOXDUR.  Hazır (ders_hazir) keçilmiş dərsdə
                  checkbox; seçiləndə planın küncündə bir «Test yığ» düyməsi çıxır və seçilmiş
                  dərslərə uyğun test yığır (tək dərs - dərsin öz testi, 2+ - rpc_plan_test_done).  */
              (it.done && it.ders_hazir && d.paid
                ? '<label class="plckw"><input type="checkbox" class="plck plsel" data-plsel="' + esc(p.id) +
                  '" value="' + esc(it.id) + '" aria-label="Test üçün seç: ' + esc(it.topic) + '"></label>'
                : "") +
              (weak && d.paid
                ? '<button class="plmk plre" data-plmk="' + esc(it.id) + '" data-sc="' + planScope(it) +
                  '" title="Qrup zəif nəticə göstərib — yeni yoxlama yığ">' +
                  "təkrar yığ</button>"
                : "") +
              (lastDone && it.id === lastDone.id
                //  16.09 (istifadeci): «geri» ne etdiyini demirdi
                ? '<button class="plundo" data-plundo="' + esc(it.id) +
                  '" title="Keçildi işarəsini geri al">' + ic("refresh") + "geri al</button>" : "") +
            "</div>";
      }
    }).join("");
    Array.prototype.forEach.call(box.querySelectorAll(".card.plan"), function (c) {
      if (wasOpen[c.getAttribute("data-p")]) {
        var d1 = c.querySelector(":scope > details");
        if (d1) d1.open = true;
      }
    });
    bindPlan(g);
  }

  function bindPlan(g) {
    var box = $("planBox");
    if (!box || box.dataset.bound) { if (box) rebindOnly(); return; }
    box.dataset.bound = "1";
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button") : null;
      if (!b || busy) return;
      /*  23.09: fesil testi duymesi <summary> icindedir - klik hem
          duymeni isledir, hem de fesli acib-baglayardi.  Duyme
          basilanda acilmani dayandiririq.  */
      if (b.classList.contains("plgm")) ev.preventDefault();
      var id = b.getAttribute("data-pldone");
      if (id) return planDone(g, b, id);
      id = b.getAttribute("data-plundo");
      if (id) return planUndo(g, id);
      id = b.getAttribute("data-pldel");
      if (id) {
        if (!confirm("Plan silinsin? İrəliləyiş jurnalı itəcək " +
                     "(yığılmış testlər qalır).")) return;
        busy = true;
        sb.rpc("rpc_plan_delete", { p_plan_id: id })
          .then(function () { busy = false; loadPlan(g); })
          .catch(function () { busy = false; });
        return;
      }
      id = b.getAttribute("data-plsgo");
      if (id) {
        var cks = box.querySelectorAll('[data-plsel="' + id + '"]:checked'), ids = [];
        Array.prototype.forEach.call(cks, function (c) { ids.push(c.value); });
        if (!ids.length) return;
        //  tək dərs: dərsin öz testi (mövcud yol, «vərəq» sətirdə qalır)
        if (ids.length === 1) return planOfferLate(ids[0], "ders", true);
        var mm = $("plm-" + id), s2m = $("pls-" + id); if (s2m) s2m.innerHTML = "";
        if (mm) {
          mm.innerHTML = '<div class="ploffer"><b>Seçilmiş ' + ids.length + ' dərsdən test yığılsın?</b>' +
            '<p class="muted" style="margin:4px 0 10px">Yalnız seçdiyiniz dərslərin öz suallarından yığılır; ' +
            'başqa dərsin sualı düşmür. Test qrupa dərhal tapşırılır (son tarix 7 gün, 1 cəhd).</p>' +
            '<div class="plbtns">' +
            '<input id="plExN" type="number" min="5" max="50" value="20">' +
            '<button class="btn go sm" data-plexgo="' + esc(id) + '" data-ids="' + esc(ids.join(",")) + '">Yığ və tapşırıq ver</button>' +
            '<button class="btn sm ghost" data-plexno="' + esc(id) + '">Sonra</button></div></div>';
          var ce = mm.closest ? mm.closest(".card.plan") : null; if (ce) ce.classList.add("confirming");
          var of2 = mm.querySelector(".ploffer"); if (of2) of2.classList.add("pulse");
          mm.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        return;
      }
      id = b.getAttribute("data-plexno");
      if (id) {
        var m5 = $("plm-" + id); if (m5) m5.innerHTML = "";
        var c5 = box.querySelector('.card.plan[data-p="' + id + '"]'); if (c5) c5.classList.remove("confirming");
        return;
      }
      id = b.getAttribute("data-plexgo");
      if (id) {
        var cnt = Number(($("plExN") || {}).value) || 20;
        var pick = (b.getAttribute("data-ids") || "").split(",").filter(Boolean);
        busy = true; b.disabled = true; b.textContent = "Yığılır…";
        sb.rpc("rpc_plan_test_done", { p_plan_id: id, p_count: cnt, p_item_ids: pick }).then(function (r) {
          busy = false;
          var m6 = $("plm-" + id);
          if (m6) {
            m6.innerHTML = '<div class="ok">' + ic("check") + "<span>Test yığıldı və qrupa tapşırıldı: " +
              r.lessons + " dərsdən " + r.count + " sual, son tarix 7 gün." +
              (r.skipped ? " " + r.skipped + " seçilmiş dərsdə hazır sual olmadığı üçün daxil edilmədi." : "") + " " +
              '<a href="#/t/' + esc(r.test_id) + '">Vərəqə bax</a></span></div>' +
              '<div id="plwa-' + esc(id) + '"></div>';
            //  dərsin öz testində olduğu kimi: şagirdlərə hazır WhatsApp mətni
            sb.select("tests", { select: "title", eq: { id: r.test_id } }).then(function (rows) {
              var w = $("plwa-" + id);
              if (!w) return;
              var ttl = (rows && rows[0] && rows[0].title) || "Test";
              w.innerHTML = asgShareBox(ttl, new Date(Date.now() + 7 * 864e5).toISOString(), "")
                .replace(/^<div class="ok asgok">[\s\S]*?<\/div>/, "");
              bindWaCopy(w);
            }).catch(function () {});
            m6.scrollIntoView({ block: "center", behavior: "smooth" });
          }
        }).catch(function (e) {
          busy = false; b.disabled = false; b.textContent = "Yığ və tapşırıq ver";
          var m7 = $("plm-" + id);
          if (m7) m7.insertAdjacentHTML("afterbegin", msg("err", fail(e)));
        });
        return;
      }
      id = b.getAttribute("data-pltest");
      if (id) return planTest(g, b, id);
      id = b.getAttribute("data-plmk");
      if (id) return planOfferLate(id, b.getAttribute("data-sc") || "fesil");
      id = b.getAttribute("data-plmulti");
      if (id) {
        var ids = [];
        Array.prototype.forEach.call(
          box.querySelectorAll('[data-plck="' + id + '"]:checked'),
          function (c) { ids.push(c.value); });
        if (ids.length < 1) return;
        var s3 = $("pls-" + id); if (s3) s3.innerHTML = "";
        var m3 = $("plm-" + id);
        if (m3) {
          var duzN = box.querySelectorAll('[data-plck="' + id + '"][data-duz]:checked').length;
          var dan3 = duzN === ids.length ? "mövzudan" : "fəsildən";
          m3.innerHTML = offerHtml(
            ids.length === 1 ? "Seçilən " + dan3 + " test yığılsınmı?"
                             : "Seçilən " + ids.length + " " + dan3 + " qarışıq test yığılsınmı?",
            ids.join(","), id);
          m3.scrollIntoView({ block: "nearest" });
        }
        return;
      }
      id = b.getAttribute("data-plskip");
      if (id) {
        var s2 = $("pls-" + id); if (s2) s2.innerHTML = "";
        var m2 = $("plm-" + id); if (m2) m2.innerHTML = "";
        var c2 = box.querySelector('.card.plan[data-p="' + id + '"]'); if (c2) c2.classList.remove("confirming");
        return;
      }
    });
    //  birge test: 2+ movzu secilende duyme cixir
    box.addEventListener("change", function (ev) {
      var c = ev.target;
      var sp = c && c.getAttribute ? c.getAttribute("data-plsel") : null;
      if (sp) {
        var sn = box.querySelectorAll('[data-plsel="' + sp + '"]:checked').length;
        var sbar = $("plsb-" + sp);
        if (sbar) sbar.innerHTML = sn
          ? '<button class="btn go plsgo" data-plsgo="' + esc(sp) + '">' + ic("doc") +
            "Test yığ" + (sn > 1 ? " · " + sn + " dərs" : "") + "</button>"
          : "";
        return;
      }
      var pid = c && c.getAttribute ? c.getAttribute("data-plck") : null;
      if (!pid) return;
      var n = box.querySelectorAll('[data-plck="' + pid + '"]:checked').length;
      var bar = $("plmb-" + pid);
      //  16.09 (istifadeci): «birini secende test yig cixmir, ikisini
      //  secende cixir».  Tek secim de duyme verir - tek movzu oz yolu
      //  ile (rpc_plan_test), 2+ movzu qarisiq (rpc_plan_test_multi).
      var nduz = box.querySelectorAll('[data-plck="' + pid + '"][data-duz]:checked').length;
      var dan = nduz === n ? "mövzudan" : "fəsildən";   //  saitin ahengi: mövzu-dan, fəsil-dən
      if (bar) bar.innerHTML = n >= 1
        ? '<button class="btn sm" data-plmulti="' + esc(pid) + '">' +
          (n === 1 ? "Seçilən " + dan + " test yığ"
                   : "Seçilən " + n + " " + dan + " birgə test yığ") + "</button>"
        : "";
    });
    function rebindOnly() {}
  }

  /*  30.09: DERS testi ve FESIL testi ayri anlayislardir.
      · planOwnTest  - dersin OZ testi var (fesil testi sayilmir: feslin son dersinde
                       kohne fesil testi test_id-de durur, fesil_test_id ile eynidir)
      · planFesilVar - fesil testi yigilib.  fesil_test_id yoxdursa ve ders hazir
                       deyilse, son dersdeki test_id fesil testidir (903-den evvelki yazi)
      · planScope    - «tekrar yig» / teklif hansi hovuzdan yigsin: ders hazirdirsa ve
                       dersin oz testi yoxdursa (ve ya oz testidirse) ders, yoxsa fesil  */
  function planOwnTest(it) { return !!it.test_id && it.test_id !== it.fesil_test_id; }
  function planFesilVar(it) { return !!it.fesil_test_id || (!!it.test_id && !it.ders_hazir); }
  function planScope(it) {
    return it.ders_hazir && (planOwnTest(it) || !it.test_id) ? "ders" : "fesil";
  }

  /*  can_test-i YERLI olaraq yeniden hesablayir.
      Serverin qaydasi ile eynidir (db/32): fesilsiz movzuda ozu,
      fesildə ise YALNIZ son ders.  Niye tekrarlanir: "Kecildi"
      basilanda ekran DERHAL yenilenir, serverden yeniden sorusmuruq -
      yoxsa acilan "test yigilsinmi?" teklifi silinerdi.  Server yene
      de esas menbedir: sehife yenilenende onun deyeri gelir.  */
  function planCanTest(p) {
    var items = p.items || [];
    items.forEach(function (it, i) {
      if (!it.done) { it.can_test = false; return; }
      if (!it.group_id) { it.can_test = true; return; }
      var son = true;
      for (var j = i + 1; j < items.length; j++) {
        if (items[j].group_id === it.group_id) { son = false; break; }
      }
      it.can_test = son;
    });
  }

  function planDone(g, b, itemId) {
    busy = true; b.disabled = true;
    sb.rpc("rpc_plan_done", { p_item_id: itemId }).then(function () {
      busy = false;
      //  yerli veziyyeti yenile ve TEKLIF goster - "komekci isci" ani
      var plan = null, topic = "", doneIt = null;
      (PLD.plans || []).forEach(function (p) {
        (p.items || []).forEach(function (it) {
          if (it.id === itemId) {
            it.done = true;
            //  done_at-i da qoyuruq: yoxsa setirde tarix yalniz
            //  sehife yenilenenden sonra cixirdi
            it.done_at = new Date().toISOString();
            p.done++; plan = p; topic = it.topic; doneIt = it;
          }
        });
        planCanTest(p);
      });
      drawPlan(g);
      loadPrep(g);
      var slot = plan && $("pls-" + plan.id);
      if (slot) {
        /*  30.09: «Kecildi»den sonra teklif NE VAXT cixir.
            · ders hazirdir (ders_hazir) - HER dersden sonra, yalniz bu dersin testi;
            · hazir deyil - yalniz FESIL BITENDE (fesilsiz movzuda ozu): fesil testi butun
              fesil hovuzundandir, yarimciq fesilde hele kecilmemis dersin sualini verer
              (23.09-da duyme mehz bunun ucun fesil basligina kocdu).
            Yarimciq fesilde teklif evezine qisa izah: yazi «fəsil sonunda · N/M» ile uygundur.  */
        var grp = (plan.items || []).filter(function (x) {
          return doneIt.group_id && x.group_id === doneIt.group_id;
        });
        var bitdi = !doneIt.group_id || grp.every(function (x) { return x.done; });
        var sc = planScope(doneIt);
        if (sc === "ders") {
          slot.innerHTML = offerHtml("«" + esc(topic) + "» keçildi. Ev tapşırığı verilsinmi?",
            itemId, plan.id, "ders");
        } else if (bitdi) {
          slot.innerHTML = offerHtml(
            doneIt.group_id ? "«" + esc(doneIt.group) + "» fəsli bitdi. Ev tapşırığı verilsinmi?"
                            : "«" + esc(topic) + "» keçildi. Ev tapşırığı verilsinmi?",
            itemId, plan.id, "fesil");
        } else {
          slot.innerHTML = '<p class="muted plhint">«' + esc(topic) + "» keçildi. Bu dərsin öz testi hələ yoxdur — " +
            "fəsil bitəndə ev tapşırığı təklif olunacaq (" + esc(String(doneIt.gpos)) + "/" + esc(String(doneIt.gtotal)) + ").</p>";
        }
      }
    }).catch(function (e) {
      busy = false; b.disabled = false;
      alert(fail(e));
    });
  }

  /* Test teklifi qutusu - hem "Kecildi" aninda, hem sonradan siyahidan */
  /*  scope: "ders" - yalniz bu dersin nisanli sualları (server sayir: ders_hazir);
      "fesil" - feslin butun hovuzu; bos - birge test (bir nece movzu, fesil).
      Qutunun metni hovuzu DUZ deyir: evvel hemise «bu fəsildən» yazilirdi.  */
  function offerHtml(head, itemId, planId, scope) {
    var ders = scope === "ders";
    return '<div class="ploffer">' +
      "<b>" + head + "</b>" +
      '<p class="muted" style="margin:4px 0 10px">Sistem ' +
        (ders ? "yalnız bu dərsdən" : "bu fəsildən") + " test yığır " +
        "və qrupa dərhal tapşırır (son tarix 7 gün, 1 cəhd). Sonra şagirdlərə " +
        "hazır WhatsApp mətni çıxır.</p>" +
      '<div class="plbtns">' +
        //  ders testinin olcusunu server teyin edir (app.ders_test_count) - say sahesi yalniz fesil ucundur
        (ders ? "" : '<input id="plCnt" type="number" min="3" max="50" value="10">') +
        '<button class="btn go sm" data-pltest="' + esc(itemId) + '"' +
          (scope ? ' data-sc="' + esc(scope) + '"' : "") + ">" +
          "Yığ və tapşırıq ver</button>" +
        '<button class="btn sm ghost" data-plskip="' + esc(planId) +
          '">Sonra</button>' +
      "</div>" +
    "</div>";
  }

  /* "Sonra" deyilmis (ve ya bir nece movzu kecilmis) halda siyahidan
     istenilen KECILMIS movzu ucun teklifi yeniden acmaq */
  function planOfferLate(itemId, scope, fromSel) {
    var plan = null, topic = "", group = "";
    (PLD && PLD.plans || []).forEach(function (p) {
      (p.items || []).forEach(function (it) {
        if (it.id === itemId) { plan = p; topic = it.topic; group = it.group || ""; }
      });
    });
    if (!plan) return;
    var s = $("pls-" + plan.id);
    if (s) s.innerHTML = "";
    var m = $("plm-" + plan.id);
    if (m) {
      /*  09.10 (istifadeci: «test yig vurdum, ekran yenilendi, ne bas verdi basa dusmedim»):
          secimden gelende qutu aydin cumle deyir («test yığılsın və qrupa verilsin?»), diqqeti cekir
          (ortaya sürüşür + bir anlıq vurğu) və küncdəki «Test yığ» düyməsi bu müddətdə gizlənir.  */
      var ttl = (scope === "fesil" && group ? "«" + esc(group) + "» fəsli" : "«" + esc(topic) + "»");
      m.innerHTML = offerHtml(fromSel
        ? ttl + " dərsindən test yığılsın və qrupa verilsin?"
        : ttl + " — ev tapşırığı verilsinmi?", itemId, plan.id, scope);
      var cardEl = m.closest ? m.closest(".card.plan") : null;
      if (cardEl) cardEl.classList.add("confirming");
      var ofr = m.querySelector(".ploffer");
      if (ofr) ofr.classList.add("pulse");
      m.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }

  function planUndo(g, itemId) {
    busy = true;
    sb.rpc("rpc_plan_undo", { p_item_id: itemId })
      .then(function () { busy = false; loadPlan(g); })
      .catch(function (e) { busy = false; alert(fail(e)); });
  }

  function planTest(g, b, itemId) {
    var n = Number(($("plCnt") || {}).value) || 15;
    //  30.09: hovuzu muellim secib (ders / fesil) - server sessizce deyismir
    var sc = b.getAttribute("data-sc") || null;
    //  vergullu id = bir nece movzudan QARISIQ test
    var multi = itemId.indexOf(",") >= 0;
    var card = b.closest ? b.closest(".plan") : null;
    busy = true; b.disabled = true;
    b.textContent = "Yığılır…";
    (multi
      ? sb.rpc("rpc_plan_test_multi",
               { p_item_ids: itemId.split(","), p_count: n })
      : sb.rpc("rpc_plan_test", sc ? { p_item_id: itemId, p_count: n, p_scope: sc }
                                   : { p_item_id: itemId, p_count: n }))
      .then(function (r) {
        busy = false;
        //  tek movzuda itemin testini yerli olaraq bagla; qarisiq test
        //  item-e baglanmir - netice mesaji linki verir
        var pid = card ? card.getAttribute("data-p") : null;
        if (!multi) {
          (PLD.plans || []).forEach(function (p) {
            (p.items || []).forEach(function (it) {
              if (it.id === itemId) {
                //  server ile eyni qayda (903): fesil testi fesil_test_id-ye, dersin oz
                //  testini pozmur; ders testi yalniz test_id-ye
                if (sc === "ders") it.test_id = r.test_id;
                else {
                  if (!it.test_id || it.test_id === it.fesil_test_id) it.test_id = r.test_id;
                  it.fesil_test_id = r.test_id;
                }
                pid = p.id;
              }
            });
          });
        }
        drawPlan(g);
        loadPrep(g);
        var m = $("plm-" + pid);
        //  msg() metni esc edir - link ucun qutunu ozumuz yigiriq
        if (m) {
          m.innerHTML = '<div class="ok">' + ic("check") +
            "<span>Test yığıldı və qrupa tapşırıq verildi. " +
            '<a href="#/t/' + esc(r.test_id) + '">Vərəqə bax</a></span></div>' +
            '<div id="plwa-' + esc(pid) + '"></div>';
          //  testin adi RPC-den gelmir - bir setirlik oxuma, sonra WhatsApp qutusu
          sb.select("tests", { select: "title", eq: { id: r.test_id } }).then(function (rows) {
            var w = $("plwa-" + pid);
            if (!w) return;
            var ttl = (rows && rows[0] && rows[0].title) || "Ev tapşırığı";
            w.innerHTML = asgShareBox(ttl, new Date(Date.now() + 7 * 864e5).toISOString(), "")
              .replace(/^<div class="ok asgok">[\s\S]*?<\/div>/, "");
            bindWaCopy(w);
          }).catch(function () {});
        }
      })
      .catch(function (e) {
        busy = false; b.disabled = false;
        b.textContent = "Yığ və tapşırıq ver";
        var slot = b.closest(".plslot") || b.parentElement;
        var err = document.createElement("div");
        err.className = "rerr";
        err.textContent = fail(e);
        slot.appendChild(err);
      });
  }

  function screenGroup(id, bol) {
    //  Cedvel bolmesi HER DEFE temiz acilir: kohne tesdiq mesaji ve
    //  acıq hal basqa qrupa kecende dasinmamalidir.
    SCHMSG = ""; SCHOPEN = false;
    var live = guard();
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    Promise.all([
      sb.select("classes", { select: "id,name,account_id,level_id,parent_access", eq: { id: id } }),
      loadLevels()
    ])
      .then(function (res) {
        if (!live()) return;
        var rows = res[0];
        if (!rows || !rows.length) throw new Error("Qrup tapılmadı.");
        if (YENI) drawGroupYeni(rows[0], bol);
        else drawGroup(rows[0]);
      })
      .catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }

  //  Qrup ekraninda secilmis sekme - sehife yenilenende de qalir (sessionStorage)
  var GTAB = (function () { try { return sessionStorage.getItem("gtab") || "s"; } catch (e) { return "s"; } })();
  //  "Yeni sagird" formasi: duyme ile acilir; acilandan sonra bagliya qeder qalir
  function openStuForm(focus) {
    var f = $("stuForm"), b = $("btnStuOpen");
    if (!f) return;
    f.hidden = false;
    //  .btn display qaydasi hidden atributunu ezir; basliqdaki duyme (26.10) yerinde qalir
    if (b && !b.closest(".phd")) b.classList.add("hide");
    if (focus && $("sname")) $("sname").focus();
  }
  /* ================================================================
     YENI: QRUP SEHIFESI BES SEHIFEDIR - MENYUYA AYRILIR (2026-09-22)

     Muellim: «dersden evvel cox six ve dolasiqdir · her seyi bir
     sehifeye sigdirmisiq».  Dogrudur: «Dersden evvel» kartinda DORD
     ayri is var idi (bu gunun dersi, son kecilen, ev tapsirigi testi,
     yazili), ustunde movzu menzeresi, siqnallar, uc sekme ve sagird
     siyahisi.

     Indi qrup sehifesi MENYUDUR; her setir oz sehifesini acir:
       #/g/<id>     menyu
       #/g/<id>/s   sagirdler      #/g/<id>/p   ders plani
       #/g/<id>/d   defter
     Tapsiriqlar (#/a/) ve Hesabat (#/r/) onsuz da ayri ekranlardir -
     «Dersden evvel»in icindekiler oraya dagilir.

     Yukleyiciler (loadStudents/loadPlan/loadLedger) DEYISMIR: bolme
     ekrani eyni id-li qablari cizir, onlar hemin qablara yazir.
     ================================================================ */
  var GBOL = {
    s: { ad: "Şagirdlər", ic: "group" },
    p: { ad: "Dərs planı", ic: "cal" },
    d: { ad: "Dəftər", ic: "doc" },
    x: { ad: "Qrup ayarları", ic: "gear" }
  };
  /* ================================================================
     QRUP SEHIFESI - SEKMELER (2026-10-23, UX yoxlamasi, qrup 1-ci addim)

     Evvel qrup sehifesi bes setirlik MENYU idi, altinda dord kart.
     Muellim (ve GPT/Claude reyi): «hansi bolmede oldugum gorunmur,
     her defe geri qayidib menyudan secirem».  Indi:
       · zolaq yigcamdir - Geri, qrupun adi, sinif · N sagird, «Test ver»;
       · altinda SEKMELER: İcmal · Şagirdlər · Tapşırıqlar · Hesabat ·
         Dərs planı · Dəftər (+ Qrup ayarları).  Telefonda ilk dordu +
         «Daha» (istifadeci secdi, 23.10);
       · sekme her qrup ekraninda eynidir - #/g/<id>[/s|p|d|x],
         #/a/<id> (baxis), #/r/<id>.  Unvanlar DEYISMIR.
     Sekme kecidi brauzer tarixcesine TEZE yazi yazmir (tabGo): «Geri»
     sekmeler arasinda dolanmir, qrupa haradan gelinibse ora qaytarir.
     ================================================================ */
  var GTABS = [
    { k: "",  ad: "İcmal",       h: function (id) { return "#/g/" + id; } },
    { k: "s", ad: "Şagirdlər",   h: function (id) { return "#/g/" + id + "/s"; } },
    { k: "a", ad: "Tapşırıqlar", h: function (id) { return "#/a/" + id; } },
    { k: "r", ad: "Hesabat",     h: function (id) { return "#/r/" + id; } },
    { k: "p", ad: "Dərs planı",  h: function (id) { return "#/g/" + id + "/p"; }, daha: true },
    { k: "d", ad: "Dəftər",      h: function (id) { return "#/g/" + id + "/d"; }, daha: true }
  ];
  //  26.10 (son maket): «Qrup ayarları» sekme deyil - basligin sagindaki disli duyme
  function gTabsHtml(gid, act) {
    var aktDaha = GTABS.filter(function (t) { return t.daha && t.k === act; })[0];
    return '<nav class="gtabs" id="gSek" aria-label="Qrup bölmələri">' +
      GTABS.map(function (t) {
        return '<a class="gtab' + (t.k === act ? " on" : "") + (t.daha ? " gdaha" : "") +
          '" href="' + t.h(gid) + '" data-gt="' + t.k + '"' + (t.k === act ? ' aria-current="page"' : "") + ">" +
          esc(t.ad) + "</a>";
      }).join("") +
      //  telefon: «Daha» - aktiv bolme ordadirsa onun adini yazir (hansi bolmede oldugu bilinsin)
      '<button type="button" class="gtab gmore' + (aktDaha ? " on" : "") + '" id="gMoreBtn" aria-haspopup="true" aria-expanded="false">' +
        esc(aktDaha ? aktDaha.ad : "Daha") + ic("down") + "</button>" +
      '<div class="gmenu hide" id="gMoreMenu" role="menu">' +
        GTABS.filter(function (t) { return t.daha; }).map(function (t) {
          return '<a role="menuitem" class="' + (t.k === act ? "on" : "") + '" href="' + t.h(gid) + '" data-gt="' + t.k + '">' +
            ic(t.k === "p" ? "cal" : "doc") + esc(t.ad) + "</a>";
        }).join("") +
      "</div></nav>";
  }
  /*  QRUPUN BASLIGI (26.10, son maket) - qrupun BUTUN sekmelerinde eyni: «Qruplar / ad», ad,
      «sinif · N şagird», «+ Tapşırıq ver» (Test ver / Ev tapşırığı yaz) ve disli (ayarlar).
      Iri yasil zolaq yoxdur.  «Geri» (08.10 qaydasi) yolun evvelindedir.  */
  var GHEAD = {};
  var STU_FOCUS = false;   //  «İlk şagirdi əlavə et»-den gelinib - ad sahesi hazir olsun   //  qrupun adi / sinfi / sagird sayi - sekmeler arasinda ani gorunsun
  function gHeadHtml(gid, act) {
    var c = GHEAD[gid] || {};
    return '<header class="phd gph" id="gHd"><div class="phd-t">' +
        '<nav class="crumb" aria-label="Yol"><button type="button" class="cback" id="gBack">' + ic("back") + "Geri</button>" +
          '<a href="#/gs">Qruplar</a><span aria-hidden="true">/</span><span id="gCrumb">' + esc(c.name || "") + "</span></nav>" +
        '<h1 id="gName">' + esc(c.name || "…") + "</h1>" +
        '<p id="gMeta">' + esc(c.meta || "") + "</p></div>" +
      //  Sagirdler sekmesinde (son maket) esas is sagird elave etmekdir - duyme onu deyir
      '<div class="phd-a"><div class="gtvw">' + (act === "s"
        ? '<button type="button" class="btn go" id="btnStuOpen">' + ic("plus") + "Şagird əlavə et</button>"
        : '<button type="button" class="btn go" id="btnAsgs" aria-haspopup="true" aria-expanded="false">' +
          ic("plus") + "Tapşırıq ver</button>" +
          '<div class="gmenu hide" id="gAsgMenu" role="menu">' +
            '<a role="menuitem" href="#/a/' + esc(gid) + '/t" id="gAsgT">' + ic("clip") + "Test ver</a>" +
            '<a role="menuitem" href="#/a/' + esc(gid) + '/h" id="gAsgH">' + ic("pen") + "Ev tapşırığı yaz</a>" +
            '<a role="menuitem" href="#/a/' + esc(gid) + '/m" id="gAsgM" class="' + mesqGizli(gid) + '">' + ic("doc") + "Məşq ver</a></div>") + "</div>" +
        '<a class="btn icon gset' + (act === "x" ? " on" : "") + '" id="gSet" href="#/g/' + esc(gid) + '/x" aria-label="Qrup ayarları" title="Qrup ayarları">' +
          ic("gear") + "</a></div></header>";
  }
  /*  01.12 (ortaq qerar, canli yoxlama): «Məşq ver» yalniz sinfin mesqi olanda gorunur.  7-ci sinifde
      basanda «Bu sinif üçün hələ məşq yoxdur» cixirdi - dalan.  Bilinene qeder gizli (dalan gorunmesin),
      sonra rpc_mesq_lessons-un cavabina gore.  Her acilisda yeniden sorusulur - sinif ayarda deyise biler.  */
  var MESQ_VAR = {};
  function mesqGizli(gid) { return MESQ_VAR[gid] ? "" : " hide"; }
  function mesqDuyme(gid) {
    sb.rpc("rpc_mesq_lessons", { p_class_id: gid }).then(function (d) {
      MESQ_VAR[gid] = !!(d && d.items && d.items.length);
      ["gAsgM", "btnAsgM"].forEach(function (id) { var b = $(id); if (b) b.classList.toggle("hide", !MESQ_VAR[gid]); });
    }).catch(function () {});
  }
  function gHeadFill(gid) {
    var live = guard();
    mesqDuyme(gid);
    Promise.all([
      sb.select("classes", { select: "id,name,level_id", eq: { id: gid } }),
      sb.select("students", { select: "id", eq: { class_id: gid, is_active: true } }).catch(function () { return null; }),
      loadLevels().catch(function () {})
    ]).then(function (rr) {
      if (!live()) return;
      var c = (rr[0] || [])[0];
      if (!c) return;
      var lv = levelName(c.level_id), n = rr[1] ? rr[1].length : null;
      GHEAD[gid] = { name: c.name, meta: (lv ? lv : "") + (n !== null ? (lv ? " · " : "") + n + " şagird" : "") };
      if ($("gName")) $("gName").textContent = c.name;
      if ($("gCrumb")) $("gCrumb").textContent = c.name;
      if ($("gMeta")) $("gMeta").textContent = GHEAD[gid].meta;
      topTitle.textContent = c.name;
      //  30.10 (audit): bos qrupda esas is SAGIRDDIR - «Tapşırıq ver» yerine «İlk şagirdi əlavə et»
      var ba = $("btnAsgs");
      if (n === 0 && ba && ba.parentNode) {
        ba.parentNode.innerHTML = '<a class="btn go" id="gFirstStu" href="#/g/' + esc(gid) + '/s">' + ic("plus") + "İlk şagirdi əlavə et</a>";
        on("gFirstStu", "click", function (e) { e.preventDefault(); STU_FOCUS = true; tabGo("#/g/" + gid + "/s"); });
      }
    }).catch(function () {});
  }
  //  Qrupun her sekme ekraninda: basliq + sekme zolagi #main-in basina; iri zolaq yoxdur
  function gTabsMount(gid, act) {
    setBand("");
    main.classList.add("yig"); main.classList.add("yh"); main.classList.add("gpg");
    if (!$("gSek")) main.insertAdjacentHTML("afterbegin", gHeadHtml(gid, act) + gTabsHtml(gid, act));
    gHeadFill(gid);
    on("gBack", "click", function () { goBack("#/gs"); });
    on("btnAsgs", "click", function () {
      var m = $("gAsgMenu"), acik = m.classList.contains("hide");
      m.classList.toggle("hide", !acik);
      $("btnAsgs").setAttribute("aria-expanded", acik ? "true" : "false");
    });
    var nav0 = $("gSek");
    nav0.addEventListener("click", function (e) {
      var mb = e.target.closest ? e.target.closest("#gMoreBtn") : null;
      var mm = $("gMoreMenu");
      if (mb) {
        var acik = mm.classList.contains("hide");
        mm.classList.toggle("hide", !acik);
        mb.setAttribute("aria-expanded", acik ? "true" : "false");
        return;
      }
      var a = e.target.closest ? e.target.closest("a[data-gt]") : null;
      if (!a) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;   //  yeni pencere - brauzerin isi
      e.preventDefault();
      mm.classList.add("hide");
      tabGo(a.getAttribute("href"));
    });
  }
  //  «Daha» ve «Tapşırıq ver» menyulari kenara basanda baglanir
  document.addEventListener("click", function (e) {
    var mm = $("gMoreMenu");
    if (mm && !mm.classList.contains("hide") && !(e.target.closest && e.target.closest("#gSek"))) {
      mm.classList.add("hide");
      if ($("gMoreBtn")) $("gMoreBtn").setAttribute("aria-expanded", "false");
    }
    var sm2 = $("stuAsgMenu");
    if (sm2 && !sm2.classList.contains("hide") && !(e.target.closest && e.target.closest(".gtvw"))) {
      sm2.classList.add("hide");
      if ($("btnAsgStu")) $("btnAsgStu").setAttribute("aria-expanded", "false");
    }
    var am = $("gAsgMenu");
    if (am && !am.classList.contains("hide") && !(e.target.closest && e.target.closest(".gtvw"))) {
      am.classList.add("hide");
      if ($("btnAsgs")) $("btnAsgs").setAttribute("aria-expanded", "false");
    }
  });
  /*  Sekme kecidi: location.replace - brauzerin tarixcesinde TEZE yazi
      yaranmir, HIST-e de yazilmir (route() TAB_SW-ni gorur).  Neticede
      «Geri» (hem duyme, hem brauzer) qrupa haradan gelinibse ora gedir.  */
  var TAB_SW = null;
  function tabGo(h) {
    if (location.hash === h) { route(); return; }
    var st = null;
    try { st = history.state; } catch (e) {}
    TAB_SW = { i: st && typeof st.i === "number" ? st.i : CUR_I, prev: st ? st.prev : null };
    location.replace(location.href.replace(/#.*$/, "") + h);
  }

  /*  DIZAYN QAYDASI (26.10, CLAUDE.md): xeberdarliqlardan EN VACIB 2-si gorunur, qalani «Hamısına bax»
      altinda (yerinde acilir - setirlerin kecidleri ozlerindedir).  sira = vaciblik sirasi.  */
  function ilkIki(rows, id) {
    if (rows.length <= 2) return rows.join("");
    return rows.slice(0, 2).join("") +
      '<div class="dqrest hide" id="' + id + 'R">' + rows.slice(2).join("") + "</div>" +
      '<button type="button" class="gkm dqall" id="' + id + 'B" aria-expanded="false">Hamısına bax (' + rows.length + ") " + ic("down") + "</button>";
  }
  function ilkIkiBind(id) {
    on(id + "B", "click", function () {
      var r = $(id + "R"), b = $(id + "B");
      if (r) r.classList.remove("hide");
      if (b) b.remove();
    });
  }
  /*  Hesabatin «Nə etməli» setri ile qrup Icmalinin «Diqqət» setri EYNI
      movzunu desin (Sira 2 qaydasi: bir reqem - bir sorgu).  */
  function repTodo(rt) {
    return (rt || []).filter(function (t) { return (t.weak_students || []).length > 0; })
      .sort(function (a, b) { return b.weak_students.length - a.weak_students.length || Number(a.ratio) - Number(b.ratio); })[0] || null;
  }

  /*  30.10 (audit): «İlk nəticəyə 4 addım» - yeni qrupda muellimi ilk NETICEYE aparir:
      şagird əlavə et -> kodu göndər -> ilk testi ver -> nəticəyə bax.  Ilk netice gelen kimi kart yoxdur.
      Ders plani ve diger imkanlar yerinde qalir, amma ilk netice ucun onlar lazim deyil.
      Menbe: rpc_class_students (Sagirdler siyahisi ile eyni) - say, giris, tapsiriq, cehd.  */
  function gStartLoad(g) {
    var live = guard();
    sb.rpc("rpc_class_students", { p_class_id: g.id }).then(function (d) {
      var box = $("gkStart");
      if (!live() || !box) return;
      d = d || {};
      var st = (d.students || []).filter(function (x) { return x.is_active !== false; });
      var girmeyen = st.filter(function (x) { return !(x.seen_at || x.last_at); });
      var nAtt = st.reduce(function (t, x) { return t + (Number(x.attempts) || 0); }, 0);
      var nAsg = (Number(d.assigned) || 0) + st.reduce(function (t, x) { return t + (Number(x.assigned_own) || 0); }, 0);
      if (nAtt > 0) { box.hidden = true; return; }       //  ilk netice var - kart lazim deyil
      var s1 = st.length > 0, s2 = st.length > girmeyen.length, s3 = nAsg > 0;
      var cur = !s1 ? 1 : (!s3 ? 3 : (!s2 ? 2 : 4));
      if (s1 && !s2 && !s3) cur = 2;
      function step(i, done, b, txt, act) {
        return '<li class="gstep' + (done ? " done" : "") + (i === cur ? " cur" : "") + '">' +
          '<span class="gsn">' + (done ? ic("check") : i) + "</span>" +
          "<div><b>" + b + "</b><i>" + txt + "</i>" + (act || "") + "</div></li>";
      }
      var kodlar = girmeyen.slice(0, 6).map(function (x, i) {
        return '<div class="gkod"><span><b>' + esc(x.full_name) + '</b><code>' + esc(x.login_code || "") + "</code></span>" +
          '<button type="button" class="btn sm ghost" data-gk="' + i + '">' + ic("copy") + "Mətni kopyala</button></div>";
      }).join("") + (girmeyen.length > 6
        ? '<a class="gkm" href="#/g/' + esc(g.id) + '/s" id="gkKodAll">Daha ' + (girmeyen.length - 6) + " şagird — Şagirdlər bölməsində</a>" : "");
      box.innerHTML = '<div class="ykh"><div><b>İlk nəticəyə 4 addım</b>' +
          '<span class="muted">Dərs planını sonra da qura bilərsiniz.</span></div></div>' +
        '<ol class="gsteps">' +
          step(1, s1, "Şagird əlavə edin",
            s1 ? st.length + " şagird əlavə olunub." : "Adını yazın — giriş kodu özü yaranır.",
            s1 ? "" : '<a class="btn go" id="gsStu" href="#/g/' + esc(g.id) + '/s">' + ic("plus") + "Şagird əlavə et</a>") +
          step(2, s2, "Giriş kodunu şagirdə göndərin",
            s2 ? (st.length - girmeyen.length) + " şagird girib." + (girmeyen.length ? " " + girmeyen.length + " şagird hələ girməyib." : "")
               : "Şagird bil10.az/sagird ünvanında öz kodu ilə girir. Mətni kopyalayıb WhatsApp-da göndərin.",
            s1 && girmeyen.length && !s2 ? '<div class="gkods">' + kodlar + "</div>" : "") +
          step(3, s3, "İlk testi verin",
            s3 ? "Test verilib." : "Bankdan bir neçə sual seçin — test bir dəqiqəyə hazır olur.",
            s1 && !s3 ? '<button type="button" class="btn' + (cur === 3 ? " go" : "") + '" id="gsGen">' + ic("gen") + "Test yığ</button>" : "") +
          step(4, false, "Nəticəyə baxın",
            s3 ? "Şagird testi işləyən kimi nəticə və zəif mövzular Hesabatda görünəcək." : "Şagird testi işləyəndən sonra nəticə burada görünəcək.", "") +
        "</ol>";
      box.hidden = false;
      on("gsStu", "click", function (e) { e.preventDefault(); STU_FOCUS = true; tabGo("#/g/" + g.id + "/s"); });
      on("gkKodAll", "click", function (e) { e.preventDefault(); tabGo("#/g/" + g.id + "/s"); });
      on("gsGen", "click", function () {
        /*  UX-05 (GPT 08.12): evvel yalniz alici qoyulurdu - generatorun KOHNE sinfi ve movzusu
            (meselen 7-ci sinif · Rasional ededler) yeni 5-ci sinif qrupuna dasinirdi.  Ilk test
            yolunda qrupun sinfi secilir, movzu ve diger kohne secimler temizlenir.  */
        loadLevels().catch(function () {}).then(function () {
          var f = genFilter(), kod = levelCode(g.level_id);
          f.levels = kod ? [kod] : []; f.topics = []; f.remNames = []; f.difficulty = []; f.mode = "mixed";
          f.cls = ""; f.title = ""; f.asg = ""; f.asgStu = ""; f.asgStus = []; f.back = ""; f.backName = "";
          GEN_ENTRY = { id: g.id, name: g.name || "" };
          nav("#/gen");
        });
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-gk]"), function (b) {
        b.addEventListener("click", function () { copyText(stuCodeText(girmeyen[Number(b.getAttribute("data-gk"))]), b); });
      });
    }).catch(function () {});
  }

  function drawGroupYeni(g, bol) {
    if (GBOL[bol]) return drawGroupBolme(g, bol);
    topTitle.textContent = g.name;
    GHEAD[g.id] = GHEAD[g.id] || { name: g.name, meta: levelName(g.level_id) || "" };
    /*  QRUPUN ICMALI (26.10, son maket): bu dersin isi - bugünkü mövzu, davamiyyət, qısa test,
        son tapşırıqlar.  Genis tehlil (son neticeler, zeif movzular, «Nə etməli») HESABATDADIR -
        burada yalniz bir qeyd setri.  Xeberdarliq: en vacib 1-2 (etmeyenler, yazili).  */
    show('<section class="card yk gstart" id="gkStart" hidden></section>' +
      '<section class="card yk" id="gkDers"><div class="skel">Yüklənir…</div></section>' +
      '<section class="card yk" id="gkAsg"><div class="skel">Yüklənir…</div></section>' +
      '<p class="gnote" id="gkNote">' + ic("info") + "<span>Şagird nəticələri və zəif mövzular " +
        '<a href="#/r/' + esc(g.id) + '" id="gkRep">Hesabat</a> bölməsindədir.</span></p>');
    gTabsMount(g.id, "");
    on("gkRep", "click", function (e) { e.preventDefault(); tabGo("#/r/" + g.id); });
    gStartLoad(g);

    var live = guard();
    function hd(t, sag) { return '<div class="ykh"><div><b>' + t + "</b></div>" + (sag || "") + "</div>"; }
    Promise.all([
      sb.rpc("rpc_class_assignments", { p_class_id: g.id }).catch(function () { return null; }),
      sb.rpc("rpc_lesson_prep", { p_class_id: g.id }).catch(function () { return null; }),
      //  936: ders mesqi - «Son tapşırıqlar»da gorunsun (yoxsa muellim «hec ne verilmeyib» sanir)
      sb.rpc("rpc_mesq_list", { p_class_id: g.id }).catch(function () { return []; })
    ]).then(function (rr) {
      if (!live() || !$("gkDers")) return;
      var asg = rr[0] || {}, d = rr[1] || {};
      var nx = d.next || null, ls = d.last || null;

      //  ---- 1. Bugunku ders
      var h = hd("Bugünkü dərs", rr[1] && d.has_plan
        ? '<a class="gkm" href="#/g/' + esc(g.id) + '/p" id="gkPlan">Dərs planına bax ' + ic("right") + "</a>" : "");
      if (!rr[1]) {
        h += '<p class="muted gkp">Dərs planı yüklənmədi.</p>';
      } else if (!d.has_plan) {
        h += '<p class="muted gkp">Dərs planı qurulmayıb. Plan qursanız bugünkü mövzu burada görünəcək.</p>' +
          '<div class="gkbt"><a class="btn" id="gkPlanQur" href="#/g/' + esc(g.id) + '/p">' + ic("plus") + "Planı qur</a>" +
          '<a class="btn" id="gkDav" href="#/g/' + esc(g.id) + '/d">' + ic("group") + "Davamiyyət</a></div>";
      } else {
        h += nx
          ? '<p class="gkt" id="gkNext">' + esc(nx.topic) + "</p>" +
            (nx.group ? '<p class="gks" id="gkPos">' + esc(nx.group) + (Number(nx.gtotal) ? " · dərs " + Number(nx.gpos) + " / " + Number(nx.gtotal) : "") + "</p>" : "")
          : '<p class="gkt">Plan tam keçilib 🎉</p>';
        //  qisa test: bugunku dersin (yoxdursa son kecilenin) FESLINDEN 5 sual - yigilan kimi bu qrupa verilir
        var tf = nx && nx.topic_id ? nx : ls;
        h += '<div class="gkbt"><a class="btn" id="gkDav" href="#/g/' + esc(g.id) + '/d">' + ic("group") + "Davamiyyət</a>" +
          (d.paid && tf && tf.topic_id
            ? '<button type="button" class="btn" id="prepGen" title="«' + esc(tf.group || tf.topic) + '» fəslindən, bu qrupa">' +
              ic("doc") + "5 suallıq test ver</button>" : "") + "</div>" +
          (nx && nx.warm_test_id
            ? '<div class="warmline"><b>İsinmə</b> <s class="muted">dərsdən əvvəl 5 sual</s><span class="wres">' +
              (nx.warm_takers ? Math.round(nx.warm_avg || 0) + "% · " + nx.warm_takers + " şagird" : "verilib") +
              '</span> <a href="#/t/' + esc(nx.warm_test_id) + '">vərəq</a></div>' : "");
      }
      //  xeberdarliq: en vacib 1-2 - acig testi islemeyenler, yazili tapsirigi etmeyenler (#/ht adlari sadalayir)
      var pend = d.pending || [], hw = d.hw || null, und = hw ? (hw.undone || []) : [];
      if (d.open && pend.length) {
        h += '<a class="gwarn" id="gkPend" href="#/ht/' + esc(g.id) + '/t">' + ic("warn") +
          "<span><b>" + pend.length + " şagird</b> verilən testi hələ işləməyib</span><s id=\"gkPendGo\">Bax " + ic("right") + "</s></a>";
      }
      if (hw && und.length) {
        h += '<a class="gwarn" id="gkHw" href="#/ht/' + esc(g.id) + '/h">' + ic("pen") +
          "<span><b>" + und.length + " şagird</b> yazılı tapşırığı etməyib</span><s id=\"gkHwGo\">Bax " + ic("right") + "</s></a>";
      }
      $("gkDers").innerHTML = h;
      on("prepGen", "click", function () {
        //  qrupun fenn/sinfi + fesil, 5 sual; yigilan test derhal bu qrupa verilir (GEN_ENTRY)
        var f = genFilter();
        f.subject = d.subject || ""; f.levels = d.level ? [d.level] : [];
        f.topics = tf && tf.topic_id ? [tf.topic_id] : []; f.remNames = [];
        f.difficulty = []; f.mode = "mixed"; f.cls = ""; f.title = ""; f.asg = ""; f.asgStu = ""; f.asgStus = [];
        f.count = 5; f.back = ""; f.backName = "";
        GEN_ENTRY = { id: g.id, name: g.name || "" };
        nav("#/gen");
      });

      //  ---- 2. Son tapsiriqlar: acig testler (Tapşırıqlar sekmesi kimi qruplanir) + son yazili tapsiriq
      var items = asgGroup(asg.items || []);
      var acq = items.filter(function (a) { return a.open !== false; });
      var rows = acq.slice(0, 3).map(function (a) {
        var done = Number(a.done) || 0, solo = !!a.student_id, many = solo && a.ids && a.ids.length > 1;
        var tot = Number(a.targets) || (solo ? 1 : (Number(asg.students) || 0));
        return '<a class="ytr ga4 gka1" href="#/a/' + esc(g.id) + '">' +
          '<span class="ytq"><b>' + esc(a.title) + "</b><i>" +
            (many ? a.ids.length + " şagirdə" : solo ? "yalnız " + esc(firstName(a.student || "") || a.student || "") : "bütün qrup") +
            (a.closes_at ? " · " + dateAz(a.closes_at) : "") + " · " + done + "/" + tot + " tamamlayıb</i></span>" +
          '<span class="yts">' + (a.closes_at ? dateAz(a.closes_at) : "—") + "</span>" +
          '<span class="ytn gkfr">' + done + " / " + tot + "</span>" +
          '<span class="ytk">Bax ' + ic("right") + "</span></a>";
      });
      if (hw) {
        var hd0 = Number(hw.done) || 0, ht0 = Number(hw.total) || 0;
        rows.push('<a class="ytr ga4 gkhw" href="#/a/' + esc(g.id) + '">' +
          '<span class="ytq"><b>' + esc(String(hw.body || "").replace(/\s+/g, " ").trim().slice(0, 70)) + "</b><i>yazılı ev tapşırığı" +
            (hw.due ? " · " + hwDayAz(hw.due) : "") + " · " + hd0 + "/" + ht0 + " etdi</i></span>" +
          '<span class="yts">' + (hw.due ? hwDayAz(hw.due) : "—") + "</span>" +
          '<span class="ytn">' + hd0 + " / " + ht0 + "</span>" +
          '<span class="ytk">Bax ' + ic("right") + "</span></a>");
      }
      //  936: bitmemis ders mesqleri (en cox 2) - «dərs məşqi» nisani ile, oz hesabatina aparir
      var mqs = (rr[2] || []).filter(function (m) { return !(Number(m.n) && Number(m.finished) >= Number(m.targets) && Number(m.targets)); }).slice(0, 2);
      mqs.forEach(function (m) {
        var f0 = Number(m.finished) || 0, t0 = Number(m.targets) || 0;
        rows.push('<a class="ytr ga4 gkmq" href="#/mq/' + esc(m.id) + '">' +
          '<span class="ytq"><b><em class="mqtag">dərs məşqi</em>' + esc(m.lesson) + "</b><i>" +
            (m.student ? "yalnız " + esc(firstName(m.student) || m.student) : "bütün qrup") +
            (m.due ? " · " + hwDayAz(m.due) : "") + " · " + f0 + "/" + t0 + " bitirib</i></span>" +
          '<span class="yts">' + (m.due ? hwDayAz(m.due) : "—") + "</span>" +
          '<span class="ytn">' + f0 + " / " + t0 + "</span>" +
          '<span class="ytk">Bax ' + ic("right") + "</span></a>");
      });
      $("gkAsg").innerHTML = hd("Son tapşırıqlar",
          '<a class="gkm" href="#/a/' + esc(g.id) + '" id="gkAsgAll">' + (items.length || hw || mqs.length ? "Hamısına bax" : "Tapşırıqlar") + " " + ic("right") + "</a>") +
        (rr[0] === null ? '<p class="muted gkp">Tapşırıqlar yüklənmədi.</p>'
          : rows.length
            ? '<div class="ytb"><div class="ytr ga4 yth"><span>Tapşırıq</span><span>Son tarix</span><span>Tamamlayan</span><span></span></div>' +
              rows.join("") + "</div>"
            : '<p class="muted gkp">' + (items.length ? "Aktiv tapşırıq yoxdur." : "Hələ tapşırıq verilməyib.") + "</p>");
      on("gkAsgAll", "click", function (e) { e.preventDefault(); tabGo("#/a/" + g.id); });
    }).catch(function () {});
  }

  /*  Bolme ekrani: eyni qablar, eyni yukleyiciler - yalniz qabiq teze.  */
  function drawGroupBolme(g, bol) {
    var o = GBOL[bol];
    topTitle.textContent = o.ad;
    //  23.10: sekme zolagi bolmenin adini deyir - zolaqda qrupun adi (Icmal ile eyni basliq)
    bandHead({
      back: { id: "btnBack", label: "Geri" }, eye: "Qrup",
      id: "gName", title: g.name, subId: "gMeta", sub: esc(levelName(g.level_id) || "")
    });
    if (bol === "s") {
      /*  SAGIRDLER (26.10, son maket): axtaris, elifba sirasi ile siyahi, son fealiyyet,
          profile aydin kecid.  «Şagird əlavə et» basliqdadir, forma siyahinin USTUNDE acilir.
          Netice faizleri Hesabatdadir (Sagirdler sekmesi) ve sagirdin profilinde.  */
      show('<div class="card yk" id="stuForm" hidden>' +
          '<label for="sname">Yeni şagird</label>' +
          '<input id="sname" placeholder="Ad Soyad — məs. Aysu Məmmədova">' +
          '<p class="muted" style="margin:-8px 0 14px">Əvvəl ad, sonra soyad. ' +
            "Lövhədə qısa ad belə yaranır: Aysu Məmmədova → Aysu M.</p>" +
          '<div id="sErr"></div>' +
          '<button class="btn go" id="btnStu">' + ic("plus") + "Şagird əlavə et</button>" +
        "</div>" +
        '<section class="card yk" id="stu"><div class="skel">Yüklənir…</div></section>');
      on("sname", "keydown", function (e) { if (e.key === "Enter") addStudent(g.id); });
      on("btnStu", "click", function () { addStudent(g.id); });
      loadStudents(g.id);
    } else if (bol === "x") {
      /*  QRUP AYARLARI: «Sərbəst məşq» tapsiriq deyil, qrup ayaridir - evvel
          tapsiriq ekraninin en altinda idi (29.09).  Ad deyismek de burada.  */
      //  04.10: «Serbest mesq» sagirde gizlidir - ayar da gizlenir (gelecekde SERBEST_AYAR = true).
      show('<div class="card tight' + (SERBEST_AYAR ? "" : " hide") + '" id="fpBox"><div class="skel">Yüklənir…</div></div>' +
        '<div class="spacer"></div>' +
        '<button class="btn sm ghost" id="btnRen">' + ic("pen") + "Qrupun adını dəyiş</button>" +
        '<div class="card tight hide" id="gCard"></div>');
      on("btnRen", "click", function () { renameGroup(g); });
      var liveX = guard();
      sb.select("classes", { select: "id,free_practice", eq: { id: g.id } }).then(function (rows) {
        if (!liveX() || !$("fpBox")) return;
        var free = !rows || !rows[0] || rows[0].free_practice !== false;
        $("fpBox").innerHTML = '<div class="swrap"><label class="switch" for="fp">' +
          '<input type="checkbox" id="fp"' + (free ? " checked" : "") + ">" +
          '<span class="track"><i></i></span>' +
          "<span><b>Sərbəst məşq</b>" +
            '<span class="muted">Açıqdırsa şagird hazır bankın digər testlərini də ' +
              "istədiyi vaxt işləyə bilər. Bağlasanız yalnız verdiyiniz " +
              "tapşırıqları görər.</span></span></label>" +
          '<div id="fpErr"></div></div>';
        on("fp", "change", function () {
          var el = $("fp"), val = el.checked;
          el.disabled = true; $("fpErr").innerHTML = "";
          sb.update("classes", { id: g.id }, { free_practice: val })
            .then(function () { el.disabled = false; })
            .catch(function (e) { el.disabled = false; el.checked = !val; $("fpErr").innerHTML = msg("err", fail(e)); });
        });
      }).catch(function (e) { if ($("fpBox")) $("fpBox").innerHTML = msg("warn", fail(e)); });
    } else if (bol === "p") {
      show('<div id="planBox"><div class="card"><div class="skel">Yüklənir…</div></div></div>' +
           '<div id="prep"></div>');
      loadPlan(g);
      loadPrep(g);
    } else {
      show('<div id="ledgerBox"><div class="card"><div class="skel">Yüklənir…</div></div></div>');
      LED_EDIT = false;
      loadLedger(g);
    }
    gTabsMount(g.id, bol);
    if (bol === "s") on("btnStuOpen", "click", function () { openStuForm(true); });
    on("btnBack", "click", function () { goBack("#/g/" + g.id); });
  }

  function drawGroup(g) {
    topTitle.textContent = g.name;
    bandHead({
      back: { id: "btnBack", label: "Qruplar" }, eye: "Qrup",
      id: "gName", title: g.name, subId: "gMeta",
      sub: (levelName(g.level_id) ? "<span>" + esc(levelName(g.level_id)) + "</span>" : ""),
      acts: '<button class="bcta pri" id="btnAsgs">' + ic("clip") + "Tapşırıqlar</button>" +
        '<button class="bcta" id="btnRep">' + ic("chart") + "Hesabat</button>",
      /*  Sag terefdeki suse kart: sagird sayi, plan gedisi, ev tapsirigi.
          Tek cip ("5 sagird") zolagin sagini bos qoyurdu (istifadeci).  */
      right: '<div class="bseat gseat" id="gStat">' +
          '<div class="seat"><div><div class="num" id="gCnt">—</div>' +
            '<div class="lbl">aktiv şagird</div></div>' +
            '<span class="pill hide" id="gOff"></span></div>' +
          '<div class="gsep"></div>' +
          '<div class="grow"><span>Dərs planı</span><b id="gPlN">…</b></div>' +
          '<div class="bar hide" id="gPlBar"><i id="gPlB" style="width:0%"></i></div>' +
          '<div class="gsep"></div>' +
          '<div class="grow"><span>Ev tapşırığı</span><b id="gHw">…</b></div>' +
        "</div>" +
        '<button class="btn sm ghost icon" id="btnRen" title="Adı dəyiş" ' +
        'aria-label="Adı dəyiş">' + ic("pen") + "</button>"
    });
    show(
      /*  Adı dəyişmə forması buraya açılır - boş ikən görünmür  */
      '<div class="card tight hide" id="gCard"></div>' +
      '<div id="prep"></div>' +
      //  17.09 (Replit fikri 3): movzu menzeresi - qrupun movzulari zolaqla
      '<div id="gTopics"></div>' +
      '<div id="alerts"></div>' +
      /*  Iki sekme (istifadeci teklifi): plan + 30 sagird + forma alt-alta
          on ekran olurdu.  Sagirdler acıq gelir; "Yeni sagird" formasi
          duyme ile acilir (sagird yoxdursa - avtomatik acıq).  */
      '<div class="segs stabs" id="gTabs">' +
        seg("s", 'Şagirdlər <span class="tn hide" id="gTabN"></span>', GTAB) +
        seg("p", "Dərs planı", GTAB) +
        seg("d", "Dəftər", GTAB) +
      "</div>" +
      '<div class="stab" id="gtab-s"' + (GTAB === "s" ? "" : " hidden") + ">" +
        '<div id="stu" class="card pad0"><div class="skel">Yüklənir…</div></div>' +
        '<button class="btn wide" id="btnStuOpen" style="margin-top:10px">' + ic("plus") +
          "Şagird əlavə et</button>" +
        '<div class="card" id="stuForm" hidden style="margin-top:10px">' +
          '<label for="sname">Yeni şagird</label>' +
          '<input id="sname" placeholder="Ad Soyad — məs. Aysu Məmmədova">' +
          '<p class="muted" style="margin:-8px 0 14px">Əvvəl ad, sonra soyad. ' +
            "Lövhədə qısa ad belə yaranır: Aysu Məmmədova → Aysu M.</p>" +
          '<div id="sErr"></div>' +
          '<button class="btn go" id="btnStu">' + ic("plus") + "Şagird əlavə et</button>" +
        "</div>" +
      "</div>" +
      '<div class="stab" id="gtab-p"' + (GTAB === "p" ? "" : " hidden") + ">" +
        '<div id="planBox"><div class="card"><div class="skel">Yüklənir…</div></div></div>' +
      "</div>" +
      '<div class="stab" id="gtab-d"' + (GTAB === "d" ? "" : " hidden") + ">" +
        '<div id="ledgerBox"><div class="card"><div class="skel">Yüklənir…</div></div></div>' +
      "</div>"
    );
    on("gTabs", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-v]") : null;
      if (!b) return;
      GTAB = b.getAttribute("data-v");
      prepPlanLink();
      try { sessionStorage.setItem("gtab", GTAB); } catch (e) {}
      Array.prototype.forEach.call(document.querySelectorAll("#gTabs .seg"), function (x) {
        x.classList.toggle("on", x.getAttribute("data-v") === GTAB);
      });
      Array.prototype.forEach.call(document.querySelectorAll(".stab"), function (x) {
        x.hidden = x.id !== "gtab-" + GTAB;
      });
      //  defter sekmesi acilanda teze siyahi (yeni sagird elave olunmus ola biler)
      if (GTAB === "d") { LED_EDIT = false; loadLedger(g); }
    });
    on("btnStuOpen", "click", function () { openStuForm(true); });

    on("btnBack", "click", function () { goBack("#/"); });
    on("btnRep", "click", function () { nav("#/r/" + g.id); });
    on("btnAsgs", "click", function () { nav("#/a/" + g.id); });
    loadPrep(g);
    loadAlerts(g.id, loadTopicMap(g));
    loadPlan(g);
    loadLedger(g);
    on("btnRen", "click", function () { renameGroup(g); });
    on("sname", "keydown", function (e) { if (e.key === "Enter") addStudent(g.id); });
    on("btnStu", "click", function () { addStudent(g.id); });

    loadStudents(g.id);

  }

  /*  Sagird elave etmek: EVVEL drawGroup-un iciнде idi, yalniz qrup
      ekranindan cagirila bilirdi.  Indi «Şagirdlər» ayrica sehife de
      olur (#/g/<id>/s) - funksiya bayira cixarildi, qrup id-si parametr.  */
  function addStudent(classId) {
    if (busy) return;
    var nm = ($("sname").value || "").trim();
    if (!nm) { $("sErr").innerHTML = msg("err", "Şagirdin adını yazın."); return; }
    $("sErr").innerHTML = "";
    setBusy("btnStu", true, "Şagird əlavə et");
    sb.rpc("rpc_add_student", { p_class_id: classId, p_full_name: nm })
      .then(function () {
        $("sname").value = "";
        setBusy("btnStu", false, "Şagird əlavə et");
        //  basliqdaki «N şagird» de yenilenir - siyahinin sayi ile eyni qalsin
        return refreshContext().then(function () { loadStudents(classId); if ($("gMeta")) gHeadFill(classId); });
      }).catch(function (e) {
        setBusy("btnStu", false, "Şagird əlavə et");
        $("sErr").innerHTML = msg("err", fail(e));
      });
  }

  /* Qrupun adini yerinde deyismek */
  function renameGroup(g) {
    var card = $("gCard");
    if (!card || card.querySelector("#gRen")) return;
    card.classList.remove("hide");
    card.insertAdjacentHTML("afterbegin",
      '<div id="gRen"><div class="fieldrow">' +
        '<div><label for="gNew">Qrupun adı</label>' +
          '<input id="gNew" maxlength="80"></div>' +
        '<div style="flex:0 0 148px"><label for="gLev">Sinif</label>' +
          '<select id="gLev">' + levelOptions(g.level_id) + "</select></div>" +
      "</div>" +
      /*  182: valideyn girisi QRUP seviyyesindedir.  Muellimlerin bir
          hissesi boyuklere ders deyir - 25 yasliya valideyn kodu
          yaratmaq menasizdir.  Susmaya gore ACIQDIR: repetitorun
          musterisi valideyndir, seffafliq onun oz satis vasitesidir. */
      //  Uslub «Serbest mesq» kecidi ile EYNIDIR (.swrap/.switch) -
      //  yeni sinif uydurmuruq, muellim tanidigi elementi gorur.
      '<div class="swrap"><label class="switch" for="gPar">' +
        '<input type="checkbox" id="gPar"' +
          (g.parent_access === false ? "" : " checked") + ">" +
        '<span class="track"><i></i></span>' +
        "<span><b>Valideyn girişi</b>" +
          '<span class="muted">Qrupa əlavə olunan hər şagird üçün valideyn ' +
          "kodu özü yaranır. Kodu valideynə siz göndərirsiniz — yaranmaqla " +
          "heç kim heç nə görmür. Böyüklərə dərs deyirsinizsə söndürün." +
          "</span></span></label></div>" +
      '<div id="gRenErr"></div>' +
      '<div class="row"><button class="btn go" id="gSave">Yadda saxla</button>' +
      '<button class="btn ghost" id="gCancel">Ləğv et</button></div>' +
      '<div class="spacer"></div></div>');
    var inp = $("gNew");
    inp.value = g.name;
    inp.focus(); inp.select();
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter") save();
      if (e.key === "Escape") close();
    });
    on("gCancel", "click", close);
    on("gSave", "click", save);

    function close() {
      var el = $("gRen"); if (el) el.remove();
      if (card && !card.children.length) card.classList.add("hide");
    }

    function save() {
      var nm = (inp.value || "").trim();
      if (!nm) { $("gRenErr").innerHTML = msg("err", "Ad boş ola bilməz."); return; }
      var code = $("gLev") ? $("gLev").value : "";
      var lv = (LEVELS || []).filter(function (x) { return x.code === code; })[0];
      var newLevel = lv ? lv.id : null;
      var par = $("gPar") ? !!$("gPar").checked : (g.parent_access !== false);
      var parDeyisdi = par !== (g.parent_access !== false);
      if (nm === g.name && newLevel === g.level_id && !parDeyisdi) { close(); return; }
      $("gRenErr").innerHTML = "";
      setBusy("gSave", true, "Yadda saxla");
      //  Sinif deyisirse proqram da onunla getmelidir - yoxsa qrup
      //  "orta" sinifde, "ibtidai" proqramda qalir (uygunsuz melumat).
      var patch = { name: nm, level_id: newLevel };
      if (lv) patch.program_id = lv.program_id || null;
      //  Bayraq AYRICA RPC ile gedir: baglayanda movcud sagirdlerin
      //  kodu ve acilmis sessiyalari da olmelidir - «bagladim, amma
      //  hele de baxir» olmasin.  Bunu adi update ede bilmez.
      sb.update("classes", { id: g.id }, patch)
        .then(function () {
          if (!parDeyisdi) return null;
          return sb.rpc("rpc_class_parent_access", { p_class_id: g.id, p_on: par });
        })
        .then(function () {
          g.name = nm; g.level_id = newLevel; g.parent_access = par;
          topTitle.textContent = nm;
          if ($("gName")) $("gName").textContent = nm;
          var meta = $("gMeta");
          //  26.10: yeni qrup basligi - ad, sinif ve sagird sayi bazadan yeniden
          if ($("gCrumb")) { meta = null; gHeadFill(g.id); }
          if (meta) {
            meta.innerHTML =
              (levelName(newLevel)
                ? "<span>" + esc(levelName(newLevel)) + "</span>" : "");
          }
          close();
        })
        .catch(function (e) {
          setBusy("gSave", false, "Yadda saxla");
          $("gRenErr").innerHTML = msg("err", fail(e));
        });
    }
  }

  /* Lovhede gorunen qisa ad: "Aysu Məmmədova" -> "Aysu M."
     Serverdeki rpc_add_student() ile eyni qayda. */
  function shortName(full) {
    var parts = String(full || "").trim().split(/\s+/);
    if (!parts[0]) return "";
    if (parts.length < 2) return parts[0];
    return parts[0] + " " + parts[1].charAt(0).toUpperCase() + ".";
  }

  /*  Valideyn kodunu yenilemek / girisi baglamaq.  Hem siyahida (kod
      hele acilmayibsa "ac" duymesi), hem de qelemin altindaki vereqde
      eyni davranis lazimdir - ona gore bir yerde.  */
  function bindParentBtns(root, classId) {
    Array.prototype.forEach.call(root.querySelectorAll("[data-poff]"), function (b) {
      b.addEventListener("click", function () {
        if (!confirm("Valideyn girişi bağlansın?\n\nAçıq baxış dərhal " +
                     "kəsiləcək və kod işləməyəcək.")) return;
        parentAccess(b.getAttribute("data-poff"), false, b, classId);
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-pnew]"), function (b) {
      b.addEventListener("click", function () {
        if (!confirm("Valideyn kodu yenilənsin?\n\nKöhnə kod dərhal " +
                     "etibarsız olacaq.")) return;
        var lbl = b.textContent;
        b.disabled = true; b.textContent = "Gözləyin…";
        sb.rpc("rpc_parent_code_reset", { p_student_id: b.getAttribute("data-pnew") })
          .then(function () { loadStudents(classId); })
          .catch(function (e) {
            b.disabled = false; b.textContent = lbl; alert(fail(e));
          });
      });
    });
  }

  /* Sagirdin adini deyismek */
  function renameStudent(s, classId) {
    var row = document.querySelector('[data-row="' + s.id + '"]');
    if (!row || row.querySelector(".edit")) return;
    row.insertAdjacentHTML("beforeend",
      '<div class="edit"><label>Ad və soyad</label>' +
      '<input class="eName" maxlength="120">' +
      '<div class="eErr"></div>' +
      '<div class="row"><button class="btn go sm eSave">Yadda saxla</button>' +
      '<button class="btn ghost sm eCancel">Ləğv et</button></div>' +
      /* Kod yenilemek nadir ve geri qaytarilmazdir - siyahida yer
         tutmasin deye burdadir, ayrica ve seyrek gorunusde. */
      /*  Valideyn girisi burdadir, setirde yox: acmaq birdefelik
          qerardir, gundelik emeliyyat deyil.  Acilandan SONRA kod
          setirde gorunur - onu her defe kopyalamaq lazim olur.  */
      (s.parent_code
        /*  Acıqdirsa: nadir iki emeliyyat burdadir - setirde her
            sagirdin altinda dayanmasin (siyahi daginiq gorunurdu).  */
        ? '<div class="pbox"><button class="btn sm ghost" data-pnew="' +
            esc(s.id) + '">' + ic("refresh") + "Valideyn kodunu yenilə</button>" +
          '<button class="btn sm ghost arch" data-poff="' + esc(s.id) +
            '">Valideyn girişini bağla</button>' +
          '<span class="muted">Bağlasanız valideyn artıq görmür. ' +
            "İstədiyiniz vaxt yenidən aça bilərsiniz.</span></div>"
        : '<div class="pbox"><button class="btn sm ghost" data-pon="' +
            esc(s.id) + '">Valideyn girişini aç</button>' +
          '<span class="muted">Valideyn uşağın dərslərini və ' +
            "nəticələrini görəcək. İstədiyiniz vaxt bağlaya bilərsiniz." +
          "</span></div>") +
      '<div class="danger"><button class="btn sm ghost" data-reset="' +
        esc(s.id) + '">' + ic("refresh") + "Giriş kodunu yenilə</button>" +
      '<span class="muted">Köhnə kod etibarsız olur.</span></div>' +
      /*  Dayandirmaq nadir isdir - setirden bura kecdi ki, her sagirdde
          bes duyme durmasin (UX yoxlamasi).  */
      '<div class="danger"><button class="btn sm ghost arch" data-arch="' +
        esc(s.id) + '">Dayandır</button>' +
      '<span class="muted">Giriş bağlanır, yer boşalır, nəticələr qalır.</span></div>' +
      "</div>");
    var box = row.querySelector(".edit");
    var n1 = box.querySelector(".eName");
    n1.value = s.full_name;
    n1.focus(); n1.select();
    box.querySelector(".eCancel").addEventListener("click", function () { box.remove(); });
    box.querySelector(".eSave").addEventListener("click", save);
    var pon = box.querySelector("[data-pon]");
    if (pon) pon.addEventListener("click", function () {
      parentAccess(s.id, true, pon, classId);
    });
    bindParentBtns(box, classId);
    box.querySelector("[data-arch]").addEventListener("click", function () {
      if (!confirm("«" + s.full_name + "» dayandırılsın?\n\n" +
                   "Giriş kodu dərhal işləməyi dayandırır və şagird " +
                   "paketdə yer tutmur. Keçmiş nəticələri qalır — " +
                   "istənilən vaxt davam etdirə bilərsiniz.")) return;
      setActive(s, false, this, classId);
    });
    box.querySelector("[data-reset]").addEventListener("click", function () {
      var b = this;
      if (!confirm("Kod yenilənsin?\n\nKöhnə kod dərhal etibarsız olacaq və " +
                   "şagird yenidən daxil olmalıdır.")) return;
      b.disabled = true;
      sb.rpc("rpc_reset_student_code", { p_student_id: s.id })
        .then(function () { loadStudents(classId); })
        .catch(function (e) { b.disabled = false; alert(fail(e)); });
    });
    n1.addEventListener("keydown", function (e) {
      if (e.key === "Enter") save();
      if (e.key === "Escape") box.remove();
    });

    function save() {
      var full = (n1.value || "").trim();
      if (!full) { box.querySelector(".eErr").innerHTML = msg("err", "Ad boş ola bilməz."); return; }
      var nick = shortName(full);
      var b = box.querySelector(".eSave");
      b.disabled = true; b.textContent = "Gözləyin…";
      sb.update("students", { id: s.id }, { full_name: full, display_name: nick })
        .then(function () { loadStudents(classId); })
        .catch(function (e) {
          b.disabled = false; b.textContent = "Yadda saxla";
          box.querySelector(".eErr").innerHTML = msg("err", fail(e));
        });
    }
  }

  /*  SAGIRDLER SEKMESI (26.10, son maket): elifba sirasi, «Son fəaliyyət», «Profilə bax».
      Setirde YALNIZ ad ve son fealiyyet - netice faizi Hesabatda ve profildedir.  Axtaris
      5+ sagirdde; 20-den coxu sehifelere bolunur (axtaris butun siyahida gezir).  */
  var STU_SEH = 20;
  function azKicik(t) {
    t = String(t || "");
    try { return t.toLocaleLowerCase("az"); } catch (e) { return t.toLowerCase(); }
  }
  function stuFeal(s) {
    if (s.is_active === false) return "dayandırılıb — yer tutmur";
    var seen = s.seen_at || s.last_at, n = Number(s.attempts) || 0;
    if (!seen) return '<span class="qr">hələ girməyib — kodu göndərin</span>';
    if (!n) return "girib " + esc(agoAz(seen)) + ", hələ test işləməyib";
    return (s.last_at ? "son test " + esc(agoAz(s.last_at)) + " · " : "") + n + " test";
  }
  function stuRowT(s, gid) {
    var f = stuFeal(s);
    return '<a class="ytr st3' + (s.is_active === false ? " soff" : "") + '" href="#/s/' + esc(s.id) + "/" + esc(gid) +
        '" data-ad="' + esc(azKicik(s.full_name)) + '">' +
      '<span class="ytq sta">' + av(s.full_name) + "<span><b>" + esc(s.full_name) + "</b><i>" + f + "</i></span></span>" +
      '<span class="yts">' + f + "</span>" +
      '<span class="ytk"><span class="ytl">Profilə bax</span><span class="yta">Bax</span>' + ic("right") + "</span></a>";
  }
  function stuYeniCiz(box, aktiv, dayan, gid) {
    function cmp(a, b) { return String(a.full_name || "").localeCompare(String(b.full_name || ""), "az"); }
    aktiv = aktiv.slice().sort(cmp); dayan = dayan.slice().sort(cmp);
    box.innerHTML =
      (aktiv.length >= 5
        ? '<div class="ysrch"><input id="stuQ" type="search" placeholder="Şagird axtar…" autocomplete="off" aria-label="Şagird axtar"></div>'
        : "") +
      '<p class="stcnt" id="stuCnt">' + aktiv.length + " şagird · əlifba sırası</p>" +
      '<div class="ytb" id="stuT"><div class="ytr st3 yth"><span>Şagird</span><span>Son fəaliyyət</span><span></span></div>' +
        aktiv.map(function (s) { return stuRowT(s, gid); }).join("") + "</div>" +
      '<p class="muted stqn hide" id="stuQNone"></p>' +
      '<nav class="stpg hide" id="stuPg" aria-label="Səhifələr">' +
        '<button type="button" class="btn ghost" id="stuPrev">' + ic("back") + "Əvvəlki</button>" +
        '<span id="stuPgN"></span>' +
        '<button type="button" class="btn ghost" id="stuNext">Sonrakı' + ic("right") + "</button></nav>" +
      (dayan.length
        ? '<details class="arxiv stoff"><summary>Dayandırılmış <span>' + dayan.length + "</span></summary>" +
          '<div class="ytb">' + dayan.map(function (s) { return stuRowT(s, gid); }).join("") + "</div></details>"
        : "");
    var rows = box.querySelectorAll("#stuT a.ytr"), sehife = 0, say = rows.length;
    function ciz() {
      var q = $("stuQ") ? azKicik($("stuQ").value.trim()) : "", tapildi = 0;
      Array.prototype.forEach.call(rows, function (r, i) {
        var gor = q ? r.getAttribute("data-ad").indexOf(q) >= 0 : (i >= sehife * STU_SEH && i < (sehife + 1) * STU_SEH);
        r.classList.toggle("hide", !gor);
        if (gor) tapildi++;
      });
      var none = $("stuQNone");
      none.textContent = q && !tapildi ? "«" + $("stuQ").value.trim() + "» adlı şagird tapılmadı." : "";
      none.classList.toggle("hide", !(q && !tapildi));
      $("stuT").classList.toggle("hide", !!q && !tapildi);
      $("stuCnt").textContent = q ? tapildi + " nəticə · qrupda " + say + " şagird" : say + " şagird · əlifba sırası";
      var pg = !q && say > STU_SEH;
      $("stuPg").classList.toggle("hide", !pg);
      if (pg) {
        var son = Math.ceil(say / STU_SEH) - 1;
        $("stuPgN").textContent = (sehife * STU_SEH + 1) + "–" + Math.min(say, (sehife + 1) * STU_SEH) + " / " + say;
        $("stuPrev").disabled = sehife <= 0;
        $("stuNext").disabled = sehife >= son;
      }
    }
    on("stuQ", "input", ciz);
    on("stuPrev", "click", function () { if (sehife > 0) { sehife--; ciz(); } });
    on("stuNext", "click", function () { if ((sehife + 1) * STU_SEH < say) { sehife++; ciz(); } });
    ciz();
  }
  function loadStudents(classId) {
    /*  205: siyahi netice ile gelir (son netice, cehd/tapsiriq, son
        giris).  Evvel students cedvelinden birbasa oxunurdu - ad + iki
        kod + dord duyme, netice gorunmurdu (istifadeci: «bu siyahini
        beyenmirem»).  */
    var SUM = null;
    sb.rpc("rpc_class_students", { p_class_id: classId }).then(function (d) {
      SUM = d || {};
      var rows = (SUM.students || []).slice();
      //  sekme basligina say; sagird yoxdursa forma avtomatik acıq
      var tn = $("gTabN");
      if (tn) {
        var na = (rows || []).filter(function (x) { return x.is_active; }).length;
        tn.textContent = na; tn.classList.toggle("hide", !na);   // inline-block hidden-i ezir
        var gc = $("gCnt");
        if (gc) gc.textContent = na;
        //  dayandirilmislar ayrica cip - "niye 8 var, 5 yer tutulub"
        var off = $("gOff"), no = (rows || []).length - na;
        if (off) {
          off.textContent = no ? no + " dayandırılıb" : "";
          off.classList.toggle("hide", !no);
        }
      }
      if (!rows || !rows.length) openStuForm(STU_FOCUS);
      STU_FOCUS = false;
      var box = $("stu");
      if (!box) return;
      if (!rows || !rows.length) {
        box.innerHTML = '<div class="empty"><div class="ic">' + ic("person") + "</div>" +
          "<b>Hələ şagird yoxdur</b>" + (YENI ? "Yuxarıdakı formaya adını yazın." : "Aşağıdan əlavə edin.") + "</div>";
        return;
      }
      /*  Dayandirilmislar AYRICA bolmededir.  Sebeb: yer limiti yalniz
          aktivleri sayir, ona gore dayandirilmis sagird siyahida
          aktivlerle qarisib muellimi caşdirirdi ("niye 8 sagird
          gorunur, 6 yer tutulub?").  Bolme yigilmis gelir.  */
      var aktiv = rows.filter(function (s) { return s.is_active !== false; });
      var dayan = rows.filter(function (s) { return s.is_active === false; });

      /*  205: siyahinin ustunde bir setir xulase - orta bal, isleyen /
          islemeyen, hele girmeyen.  Boş qrupda (cehd yoxdur) yalniz
          «girməyib» sayi menalidir.  */
      var withRes = aktiv.filter(function (x) { return Number(x.attempts) > 0; });
      var noIn = aktiv.filter(function (x) { return !(x.seen_at || x.last_at); }).length;
      var avgAll = withRes.length
        ? Math.round(withRes.reduce(function (t, x) { return t + Number(x.avg || 0); }, 0) / withRes.length) : null;
      var sumH = aktiv.length
        ? '<div class="stsum">' +
            (avgAll !== null ? '<span><b class="' + pctCls(avgAll) + '">' + avgAll + "%</b> orta bal</span>" : "") +
            (withRes.length ? "<span><b>" + withRes.length + "</b> işləyib</span>" : "") +
            (aktiv.length - withRes.length ? "<span><b>" + (aktiv.length - withRes.length) + "</b> hələ işləməyib</span>" : "") +
            (noIn ? '<span><b class="no">' + noIn + "</b> hələ girməyib</span>" : "") +
          "</div>"
        : "";

      if (YENI) { stuYeniCiz(box, aktiv, dayan, classId); return; }
      box.innerHTML = sumH + aktiv.map(stuRow).join("") +
        (dayan.length
          ? '<details class="arxiv"><summary>Dayandırılmış <span>' + dayan.length +
            "</span></summary>" + dayan.map(stuRow).join("") + "</details>"
          : "");
      //  10-dan cox sagirdde ad axtarisi (siyahi uzanir, barmaqla gezmek cetin)
      var q = $("stuQ");
      if (aktiv.length > 10 && !q) {
        box.insertAdjacentHTML("beforebegin",
          '<input id="stuQ" class="stuq" placeholder="Şagird axtar…" autocomplete="off">');
        q = $("stuQ");
        q.addEventListener("input", function () {
          var v = q.value.trim().toLowerCase();
          //  23.10 (UX yoxlamasi): YENI gorunusde setir <a class="mrow"> - «.stu[data-row]»
          //  hec ne tapmirdi, axtaris suzmurdu.  Iki gorunusun setri de tutulur, YALNIZ AD
          //  ile mueyyen edilir («gir» yazanda «hələ girməyib» setirleri uygun gelmesin).
          var tapildi = 0;
          Array.prototype.forEach.call(document.querySelectorAll("#stu .stu[data-row], #stu a.mrow"), function (r) {
            var ad = (r.querySelector("b") || r).textContent.toLowerCase();
            var yox = !!v && ad.indexOf(v) < 0;
            r.classList.toggle("hide", yox);
            if (!yox) tapildi++;
          });
          //  Bos hal: hec kim tapilmadisa siyahi sadece bosalmasin - niye bos oldugu yazilsin
          var none = $("stuQNone");
          if (v && !tapildi) {
            if (!none) {
              q.insertAdjacentHTML("afterend", '<p class="muted" id="stuQNone">«' + esc(q.value.trim()) +
                "» adlı şagird tapılmadı.</p>");
            } else none.textContent = "«" + q.value.trim() + "» adlı şagird tapılmadı.";
          } else if (none) none.remove();
        });
      } else if (aktiv.length <= 10 && q) { q.remove(); }

      /*  YENI GORUNUS: setir UC SEYE endirilir - ad, netice, novbeti
          addim.  Muellim: «alem deyib bir birine».  Kod SETIRDE YALNIZ
          sagird hele girmeyibse durur - girdikden sonra o, artiq
          gurultudur.  Redakte ve kodlar sagirdin oz sehifesindedir.  */
      function stuRowYeni(s) {
        if (s.is_active === false) {
          return '<a class="mrow" href="#/s/' + esc(s.id) + "/" + esc(classId) + '">' +
            av(s.full_name) +
            '<span class="g"><b>' + esc(s.full_name) + "</b>" +
              "<i>dayandırılıb — yer tutmur</i></span>" +
            ic("right", "ar") + "</a>";
        }
        var girib = !!(s.seen_at || s.last_at);
        var n = Number(s.attempts) || 0;
        var alt = !girib
          ? '<span class="qr">hələ girməyib — kodu göndərin</span>'
          : (n ? n + " test" + (s.last_at ? " · son " + agoAz(s.last_at) : "")
               : "girib, hələ işləməyib");
        var faiz = n ? pct(s.avg) : null;
        return '<a class="mrow stuy" href="#/s/' + esc(s.id) + "/" + esc(classId) + '">' +
          av(s.full_name) +
          '<span class="g"><b>' + esc(s.full_name) + "</b><i>" + alt + "</i>" +
            (faiz !== null
              ? '<span class="rbar"><i class="' + pctCls(faiz) + '" style="width:' +
                faiz + '%"></i></span>'
              : "") + "</span>" +
          (faiz !== null ? '<span class="pctv ' + pvCls(faiz) + '">' + faiz + "%</span>" : "") +
          ic("right", "ar") + "</a>";
      }

      function stuRow(s) {
        if (YENI) return stuRowYeni(s);
        //  Dayandirilmis sagirdin kodu ONSUZ DA islemir (app.session_student
        //  is_active yoxlayir), ona gore kod/gonder duymeleri cixmir.
        //  "Hesabat" qalir - kecmis neticeler itmeyib.
        if (s.is_active === false) {
          return '<div class="stu off" data-row="' + esc(s.id) + '">' +
            '<div class="l1">' + av(s.full_name) + "<b>" + esc(s.full_name) + "</b>" +
              '<button class="btn sm ghost link" data-rep="' + esc(s.id) + '">' +
                "Şagirdə bax" + ic("right") + "</button></div>" +
            '<div class="l2"><span class="muted">Dayandırılıb — yer tutmur</span>' +
              '<button class="btn sm" data-unarch="' + esc(s.id) + '">' +
                "Davam etdir</button></div></div>";
        }
        return stuRowActive(s);
      }

      function stuRowActive(s) {
        /*  205: setir = ad + NETICE.  Uc gosterici: son netice (rengli),
            «işləyib N/M» zolagi, son giris.  Kod xetleri yalniz hele
            GIRMEYEN ucun aciq qalir (ilk gunun esas isi - kodu gondermek);
            girenden sonra «Kodlar» altina yigilir, itmir.  */
        var n = Number(s.attempts) || 0;
        var m = (Number(SUM && SUM.assigned) || 0) + (Number(s.assigned_own) || 0);
        //  «girib» = sessiya VE YA cehd (kohne cehdlerin sessiyasi silinib)
        var seen = s.seen_at || s.last_at;
        var pct = s.last_pct === null || s.last_pct === undefined ? null : Math.round(Number(s.last_pct));
        var ratio = m ? Math.min(100, Math.round(n * 100 / m)) : (n ? 100 : 0);
        var stat = n
          ? '<div class="stline">' +
              '<span class="sres ' + pctCls(pct) + '" title="Son test">' + pct + "%</span>" +
              '<span class="sbar" title="İşlədiyi test / verilən"><i class="bar"><i style="width:' + ratio + '%"></i></i>' +
                "<s>işləyib " + n + (m ? "/" + m : "") + "</s></span>" +
              '<span class="sst">girib ' + esc(agoAz(seen)) + "</span>" +
            "</div>"
          //  cehd yoxdur: bir qisa setir - zolaq 0/0 yer tutmasin
          : '<div class="stline mini">' +
              (seen
                ? '<span class="sst">girib ' + esc(agoAz(seen)) + "</span>"
                : '<span class="sst no">hələ girməyib</span>') +
              '<span class="sst">' + (m ? "işləməyib 0/" + m : "test verilməyib") + "</span>" +
            "</div>";
        var codes = kodLines(s, seen);
        return '<div class="stu' + (seen ? " in" : "") + '" data-row="' + esc(s.id) + '">' +
          //  ad da sagird sehifesine aparir (istifadeci: «Hesabat» sozu
          //  sehifeye girisi demirdi) - duyme «Şagirdə bax»
          '<div class="l1">' + av(s.full_name) + '<b data-rep="' + esc(s.id) + '" title="Şagirdin səhifəsi">' +
            esc(s.full_name) + "</b></div>" +
          stat +
          '<div class="sacts">' +
            /*  360 px-de «Hüseynov Mirhüseyn» ve «Hüseynov Mirkenan»
                «Hüseynov Mirhü…» olurdu - muellim iki qardasi ayira
                bilmirdi.  Etiket telefonda gizlenir, ox qalir; ad
                onsuz da hemin sehifeye aparir.  */
            '<button class="btn sm ghost link" data-rep="' + esc(s.id) + '" ' +
              'aria-label="Şagirdə bax"><span class="sbx">Şagirdə bax</span>' +
              ic("right") + "</button>" +
            '<button class="btn sm ghost icon" data-edit="' + esc(s.id) + '" ' +
              'title="Redaktə et" aria-label="Redaktə et">' + ic("pen") + "</button></div>" +
          codes.open +
          (codes.folded
            ? '<details class="stk"><summary>' + ic("key") + "Giriş kodları" +
                '<i>şagird' + (s.parent_code ? " · valideyn" : "") + "</i></summary>" + codes.folded + "</details>"
            : "") +
          "</div>";
      }
      /*  Kod xetleri: sagird xetti (.l2) girmeyibse aciq, girib-se yigilir;
          valideyn xetti (.l3) kod varsa ve valideyn girmeyibse aciq.  */
      function kodLines(s, seen) {
        var l2 = '<div class="l2">' +
            '<span class="pcap">Şagird</span>' +
            '<span class="code key">' + esc(s.login_code) + "</span>" +
            '<button class="btn sm ghost icon" data-copy="' + esc(s.login_code) + '" ' +
              'title="Kodu kopyala" aria-label="Kodu kopyala">' + ic("copy") + "</button>" +
            '<button class="btn sm" data-wa="' + esc(s.id) + '">' +
              ic("send") + "Göndər</button>" +
          "</div>";
        var l3 = s.parent_code
          ? '<div class="l3">' +
              '<span class="pcap">Valideyn</span>' +
              '<span class="code key">' + esc(s.parent_code) + "</span>" +
              '<button class="btn sm ghost icon" data-copy="' + esc(s.parent_code) +
                '" title="Valideyn kodunu kopyala" ' +
                'aria-label="Valideyn kodunu kopyala">' + ic("copy") + "</button>" +
              '<button class="btn sm" data-pwa="' + esc(s.id) + '">' +
                ic("send") + "Göndər</button>" +
            "</div>"
          : "";
        //  sagird girene qeder her iki kod aciqdir (ilk gun ikisi birden
        //  gonderilir); girenden sonra ikisi de «Kodlar» altina yigilir
        var open = seen ? "" : l2 + l3;
        var folded = seen ? l2 + l3 : "";
        return { open: open, folded: folded };
      }

      Array.prototype.forEach.call(box.querySelectorAll("[data-copy]"), function (b) {
        b.addEventListener("click", function () {
          copyText(b.getAttribute("data-copy"), b);
        });
      });
      //  Valideyn girisi: ac / yenile / bagla
      Array.prototype.forEach.call(box.querySelectorAll("[data-pon]"), function (b) {
        b.addEventListener("click", function () {
          parentAccess(b.getAttribute("data-pon"), true, b, classId);
        });
      });
      bindParentBtns(box, classId);
      Array.prototype.forEach.call(box.querySelectorAll("[data-pwa]"), function (b) {
        b.addEventListener("click", function () {
          var s = rows.filter(function (x) {
            return x.id === b.getAttribute("data-pwa");
          })[0];
          if (s) window.open(waLinkParent(s), "_blank", "noopener");
        });
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-wa]"), function (b) {
        b.addEventListener("click", function () {
          var s = rows.filter(function (x) { return x.id === b.getAttribute("data-wa"); })[0];
          if (s) window.open(waLink(s), "_blank", "noopener");
        });
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-edit]"), function (b) {
        b.addEventListener("click", function () {
          var st = rows.filter(function (x) { return x.id === b.getAttribute("data-edit"); })[0];
          if (st) renameStudent(st, classId);
        });
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-rep]"), function (b) {
        b.addEventListener("click", function () {
          nav("#/s/" + b.getAttribute("data-rep") + "/" + classId);
        });
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-arch]"), function (b) {
        b.addEventListener("click", function () {
          var st = rows.filter(function (x) {
            return x.id === b.getAttribute("data-arch"); })[0];
          if (!st) return;
          if (!confirm("«" + st.full_name + "» dayandırılsın?\n\n" +
                       "Giriş kodu dərhal işləməyi dayandırır və şagird " +
                       "paketdə yer tutmur. Keçmiş nəticələri qalır — " +
                       "istənilən vaxt davam etdirə bilərsiniz.")) return;
          setActive(st, false, b, classId);
        });
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-unarch]"), function (b) {
        b.addEventListener("click", function () {
          var st = rows.filter(function (x) {
            return x.id === b.getAttribute("data-unarch"); })[0];
          if (st) setActive(st, true, b, classId);
        });
      });
    }).catch(function (e) {
      var box = $("stu");
      if (box) box.innerHTML = '<div class="skel">' + esc(fail(e)) + "</div>";
    });
  }

  /*  Dayandirmaq / davam etdirmek.
      Ayrica RPC lazim deyil: RLS onsuz da yalniz oz sagirdine icaze
      verir, yer limiti ise BAZA TRIGGER-indedir (trg_students_seat_limit).
      Trigger geri qaytarmada limiti YENIDEN yoxlayir - yerler dolubsa
      xeta atir ve mesaji oldugu kimi gosteririk.  */
  /*  Valideyn girisini acir/baglayir.  Ekran YENIDEN cizilir ki, kod
      (ve ya onun yoxlugu) derhal gorunsun.  */
  function parentAccess(id, on2, btn, classId) {
    var kohne = btn.textContent;
    btn.disabled = true;
    btn.textContent = on2 ? "Açılır…" : "Bağlanır…";
    sb.rpc("rpc_parent_access", { p_student_id: id, p_on: !!on2 })
      .then(function () { loadStudents(classId); })
      .catch(function (e) {
        btn.disabled = false; btn.textContent = kohne; alert(fail(e));
      });
  }

  function setActive(st, aktiv, btn, classId) {
    if (busy) return;
    busy = true; btn.disabled = true;
    btn.textContent = aktiv ? "Açılır…" : "Dayandırılır…";
    sb.update("students", { id: st.id }, { is_active: aktiv })
      .then(function () {
        busy = false;
        loadStudents(classId);      //  siyahi yeniden bolunsun
        //  Yer sayğaci ACC-de kesledirilib (rpc_my_context) - dayandirma
        //  onu deyisdiyi ucun kesi tezelemek lazimdir, yoxsa ev
        //  sehifesinde kohne rəqəm qalir.
        refreshContext().catch(function () {});
      })
      .catch(function (e) {
        busy = false; btn.disabled = false;
        btn.textContent = aktiv ? "Davam etdir" : "Dayandır";
        alert(fail(e));
      });
  }

  /*  Valideynə göndərilən mesaj.  Şagirdinki ilə eyni qəlibdə, amma
      AYRI ünvan və AYRI kod - qarışsa valideyn uşağın kodunu alar. */
  function waLinkParent(s) {
    var url = (window.CFG && window.CFG.PARENT_URL) || "";
    var t = "Salam! " + s.full_name + " üçün valideyn girişi:\n\n" +
            "Link: " + url + "\n" +
            "Valideyn kodu: " + s.parent_code + "\n\n" +
            "Linki açıb kodu yazın — dərsləri, tapşırıqları və " +
            "nəticələri görəcəksiniz.";
    return "https://wa.me/?text=" + encodeURIComponent(t);
  }

  function stuCodeText(s) {
    var url = (window.CFG && window.CFG.STUDENT_URL) || "";
    return "Salam! " + s.full_name + " üçün test girişi:\n\n" +
           "Link: " + url + "\n" +
           "Giriş kodu: " + s.login_code + "\n\n" +
           "Linki açıb kodu yazmaq kifayətdir.";
  }
  function waLink(s) {
    return "https://wa.me/?text=" + encodeURIComponent(stuCodeText(s));
  }

  /*  Tapsiriqdan sonra hazir WhatsApp metni.  Sagirde bildiris gondere
      bilmirik (xarici sebeke yoxdur) - muellim bir toxunusla qrupa atir.  */
  /*  Adin ilk sozu.  Muellim "Hüseynov Mirhüseyn" da yazir - soyad
      sekilcisi ile taninir ve ikinci soz goturulur (valideyn metni
      "Hüseynov — son 30 gün" demesin).  db/127 eyni qaydani qisa ad
      ucun serverde tetbiq edir.  */
  function firstName(full) {
    var w = (full || "").trim().split(/\s+/);
    if (w.length < 2) return w[0] || "";
    var sfx = /(ov|ova|yev|yeva|ev|eva|li|lı|lu|lü|zadə|zade|ski|skaya|oğlu|qızı)$/i;
    return (sfx.test(w[0]) && !sfx.test(w[1])) ? w[1] : w[0];
  }
  function waAsgText(title, closes, who) {
    var url = (window.CFG && window.CFG.STUDENT_URL) || "";
    return "Salam" + (who ? ", " + firstName(who) : "") + "! Bil10-da yeni tapşırıq var: «" +
      title + "».\n" +
      (closes ? "Son tarix: " + dateAz(closes) + ".\n" : "") +
      "Link: " + url + "\nKodunla gir — «Tapşırıqlar»da gözləyir.";
  }
  //  «Tapşırıq ver» ile «Tapşırıq yaz» qarisirdi: YENI-de hazir testi
  //  vermek «Testi ver», metnle olan ise «Ev tapşırığı yaz» adlanir.
  function asgBtnLabel() { return YENI ? "Testi ver" : "Tapşırıq ver"; }

  function asgShareBox(title, closes, who) {
    var t = waAsgText(title, closes, who);
    /*  25.09: «Şagirdlərə xəbər verin» tek basina oxunanda «demeli ozum
        gondermeliyem» kimi basa dusulurdu.  Indi evvelce CATDIGI
        deyilir, xeber vermek ISTEYE gore qalir.  */
    return '<div class="ok asgok">' + ic("check") +
      "<span><b>Tapşırıq verildi:</b> «" + esc(title) + "» — " +
      (who ? "yalnız " + esc(who) : "qrupun bütün şagirdləri") +
      ". Test artıq " + (who ? "onun" : "onların") + " siyahısındadır — " +
      "kodla girəndə görəcək" + (who ? "" : "lər") +
      (YENI ? "" : ". İstəsəniz xəbər də verin:") + "</span></div>" +
      /*  YENI: xeber hissesi baglidir - tesdiq ozu ekranin basinda tam
          oxunur, WhatsApp metni yer tutub sehifeni daginiq gostermir.  */
      (YENI ? '<details class="more asgwad"><summary>Şagirdlərə xəbər vermək istəsəniz</summary>' : "") +
      '<div class="asgwa">' +
        '<a class="btn sm go" target="_blank" rel="noopener" href="https://wa.me/?text=' +
          encodeURIComponent(t) + '">' + ic("send") + "WhatsApp-a göndər</a>" +
        '<button class="btn sm ghost" type="button" data-wacopy="1">' + ic("copy") + "Mətni kopyala</button>" +
        '<textarea class="watxt" readonly rows="4">' + esc(t) + "</textarea>" +
      "</div>" +
      (YENI ? "</details>" : "");
  }
  /*  «NOVBETI TEST HAZIRDIR» (217).  Olcu: muellim BIR test gonderir
      ve dayanir - 9 sagirdin her biri deqiq bir test islemisdi.  Sebeb
      maraqsizliq deyil: ikinci test birincisi qeder baha basa gelirdi
      (test sec -> qrup -> tarix -> cehd).  Indi HAZIR gelir, muellim
      qerar vermir - TESDIQLEYIR.
      Zeif movzular rpc_class_report-dan gelir (odenisli; pulsuzda null
      qayidir ve kart cizilmir - onsuz da hazir bank abunededir).  */
  function nextRule(g, tp, count) {
    var subs = {}, levs = {};
    tp.forEach(function (t) {
      if (t.subject_slug) subs[t.subject_slug] = 1;
      if (t.level) levs[t.level] = 1;
    });
    var sk = Object.keys(subs), lk = Object.keys(levs);
    var rule = { pool: "all", count: count, topics: tp.map(function (t) { return t.id; }) };
    //  Fenn/sinif YALNIZ hamisi eyni olanda - qarisiqda suzgec kesir
    if (sk.length === 1) rule.subject = sk[0];
    if (lk.length === 1) { rule.levels = [lk[0]]; rule.level = lk[0]; }
    rule["class"] = g.id;
    return rule;
  }

  /*  «Novbeti test hazirdir» karti.  25.09-da istifadeci UC qusur tapdi:
        1. Sagirdin hesabatindan «Test tapsir» ile gelende de test BUTUN
           QRUPA gedirdi - ekranda iki ferqli unvan var idi, ferqi
           gorunmurdu.  Indi: sagirdden gelibse YALNIZ o sagirde gedir
           ve zeif movzular da onun oz hesabatindan goturulur.
        2. Eyni test IKI DEFE gonderilmisdi - «bu movzulardan artiq aciq
           tapsiriq var?» yoxlamasi yox idi.  Indi var.
        3. Gonderilenden sonra kime getdiyi yazilmirdi.  Indi yazilir.  */
  function nextTestCard(g, items, students) {
    if (NXT_SENT) { NXT_SENT = false; return; }
    var live = guard();
    var sid = ASG_PRE || "";
    var stu = sid
      ? (students || []).filter(function (x) { return x.id === sid; })[0] || null
      : null;
    //  Sagird kontekstinde movzular ONUN hesabatindan; qrupda - qrupdan.
    //  Ikisi de abuneye baglidir (topics null gelir) - o halda kart cixmir.
    var sorgu = sid
      ? sb.rpc("rpc_student_report", { p_student_id: sid })
      : sb.rpc("rpc_class_report", { p_class_id: g.id });
    sorgu.then(function (r) {
      if (!live()) return null;
      var tp = (r && r.topics) || [];
      //  Az cavabli movzu «zeif» sayilmir - bir sehv movzunu batirmesin
      tp = tp.filter(function (t) { return (Number(t.total) || 0) >= 5 &&
                                          (Number(t.ratio) || 0) < 80; });
      if (!tp.length) return null;
      tp = tp.slice(0, 3);
      /*  Hovuzu EVVELCEDEN yoxlayiriq.  Yoxsa muellim duymeni basir ve
          «yalniz 6 sual tapildi» xetasi alir - hazir dediyimiz sey
          hazir olmur.  Ved verib yerine yetirmemek en pis haldir.  */
      return sb.rpc("rpc_generate_preview", { p_rule: nextRule(g, tp, 10) })
        .then(function (v) { return { tp: tp, found: Number((v || {}).found) || 0 }; })
        .catch(function () { return null; });
    }).then(function (d) {
      if (!live() || !d) return;
      var box = $("nextBox");
      if (!box) return;
      var n = Math.min(10, d.found);
      if (n < 3) return;          // bu qeder sualla test gondermeye deymez
      //  Hami bitiribse bunu deyirik - «indi vaxtidir» hissi.
      var son = (items || [])[0] || null;
      var bitdi = son && Number(son.done) > 0 &&
                  Number(son.done) >= Number(son.targets || son.done);
      var adlar = d.tp.map(function (t) { return t.name; }).join(", ");
      var ttl = nextTitle(d.tp);
      /*  TEKRAR GONDERILMENIN QARSISI (25.09).  Eyni basliqla ACIQ
          tapsiriq varsa ve hele hec kim bitirmeyibse, ikincisini
          yigmagin menasi yoxdur - sagird eyni testi iki defe gorurdu.
          Basliq movzulardan qurulur, yeni eyni movzular = eyni basliq.  */
      var eyni = (items || []).filter(function (a) {
        if (String(a.title || "") !== ttl || a.open === false) return false;
        //  sagird kontekstinde: hemin sagirde verilmis (ve ya butun
        //  qrupa verilmis - o da onu gorur) tapsiriq sayilir
        return sid ? (!a.student_id || a.student_id === sid) : !a.student_id;
      })[0];
      var kim = stu
        ? "yalnız " + stu.full_name
        : "qrupun bütün şagirdləri";
      box.innerHTML =
        '<div class="card nxt2">' +
          '<div class="pt"><b>Növbəti test hazırdır</b>' +
            '<span class="muted">' +
              (bitdi ? "əvvəlki tapşırığı hamı bitirib" : "son nəticələrə görə") +
            "</span></div>" +
          '<p class="muted" style="margin:0 0 12px">Ən zəif mövzular: <b>' +
            esc(adlar) + "</b>. Həmin mövzulardan <b>" + n +
            " sual</b> — son tarix 7 gün, 1 cəhd. Kimə: <b>" + esc(kim) + "</b>.</p>" +
          '<div id="nxtMsg"></div>' +
          (eyni
            ? '<div class="warn nxtvar">' + ic("info") + "<span>" +
                "Bu mövzulardan test <b>artıq verilib</b> — " +
                (Number(eyni.done) || 0) + "/" + (Number(eyni.targets) || 1) +
                " şagird bitirib. Bitməmiş ikincisini göndərmək " +
                "şagirdin siyahısında eyni testi iki dəfə göstərir." +
              "</span></div>"
            : '<button class="btn go wide" id="btnNext2">' + ic("send") +
                "Göndər</button>") +
        "</div>" +
        '<div class="spacer"></div>';
      if (!eyni) on("btnNext2", "click", function () { nextTestSend(g, d.tp, n, sid, stu); });
    }).catch(function () {});
  }

  /*  Basliq movzulardan qurulur - «artiq verilib» yoxlamasi da bununla
      isleyir, ona gore TEK yerde yazilir.  */
  function nextTitle(tp) {
    return "Təkrar — " + tp.map(function (t) { return t.name; }).join(", ");
  }

  /*  Bir toxunus: yigir + teyin edir + WhatsApp qutusunu acir.
      p_sid verilibse tapsiriq YALNIZ o sagirde gedir (25.09: muellim
      sagirdin hesabatindan basirdi, test ise butun qrupa gedirdi).  */
  function nextTestSend(g, tp, n, p_sid, p_stu) {
    if (busy) return;
    busy = true;
    setBusy("btnNext2", true, "Göndər");
    var ttl = nextTitle(tp);
    var closes = new Date(Date.now() + 7 * 864e5);
    sb.rpc("rpc_generate_test", { p_rule: nextRule(g, tp, n), p_title: ttl })
      .then(function (v) {
        return sb.rpc("rpc_assign_test", {
          p_class_id: g.id, p_test_id: v.test_id,
          p_closes_at: closes.toISOString(), p_max_attempts: 1,
          p_student_id: p_sid || null
        });
      })
      .then(function () {
        busy = false;
        NXT_SENT = true;
        ASG_FLASH = { title: ttl, closes: closes.toISOString(),
                      who: p_stu ? p_stu.full_name : "" };
        screenAssign(g.id, p_sid || "");
      })
      .catch(function (e) {
        busy = false;
        setBusy("btnNext2", false, "Göndər");
        var el = $("nxtMsg");
        if (el) el.innerHTML = msg("err", fail(e));
      });
  }

  function bindWaCopy(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll("[data-wacopy]"), function (b) {
      if (b.dataset.bound) return; b.dataset.bound = "1";
      b.addEventListener("click", function () {
        var ta = b.parentElement.querySelector(".watxt");
        if (ta) copyText(ta.value, b);
      });
    });
  }

  function copyText(t, btn) {
    var done = function () {
      var old = btn.innerHTML;
      //  30 px-lik ikon duymede «Kopyalandi» yazisi sigmir, kodun ustune
      //  dusurdu (29.09) - orada yalniz isare.
      btn.innerHTML = ic("check") + (btn.classList.contains("icon") ? "" : "Kopyalandı");
      setTimeout(function () { btn.innerHTML = old; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(done, function () { fallback(); });
    } else { fallback(); }

    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = t; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { alert(t); }
      document.body.removeChild(ta);
    }
  }

  /* ------------------------------------------------------- hesabatlar */
  function pct(v) { return Math.round(Number(v) || 0); }

  /*  Tarix suutunu (YYYY-MM-DD) saat qurşağına toxunmadan «17.09» yazir -
      new Date(«2026-09-17») UTC sayilir, menfi qursaqda bir gun geri gedirdi. */
  //  «2026-10-28» -> «28 okt» (saat qursagina toxunmadan - hwDay kimi)
  function hwDayAz(d) {
    var p = String(d || "").split("-");
    var ay = ["yan","fev","mar","apr","may","iyn","iyl","avq","sen","okt","noy","dek"];
    return p.length === 3 ? Number(p[2]) + " " + ay[Number(p[1]) - 1] : hwDay(d);
  }
  function hwDay(d) {
    if (!d) return "";
    var p = String(d).split("-");
    return p.length === 3 ? p[2] + "." + p[1] : String(d);
  }
  function dateAz(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d)) return "—";
    var ay = ["yan","fev","mar","apr","may","iyn","iyl","avq","sen","okt","noy","dek"];
    return d.getDate() + " " + ay[d.getMonth()];
  }

  /* Nisbi vaxt: siyahilarda "3 gun evvel" tarixden tez oxunur */
  /*  205: netice rengi - 80+ yaxsi, 60-79 orta, 60-dan asagi zeif  */
  //  faiz cipinin rengi (yazi); .rbar zolaginin rengi pctCls-dedir
  function pvCls(p) { return p >= 80 ? "pvh" : (p >= 60 ? "pvm" : "pvl"); }
  function pctCls(p) {
    if (p === null || p === undefined || isNaN(p)) return "none";
    return p >= 80 ? "good" : (p >= 60 ? "mid" : "low");
  }

  function agoAz(iso) {
    if (!iso) return "heç vaxt";
    var d = new Date(iso);
    if (isNaN(d)) return "heç vaxt";
    //  Teqvim gunu ile: dunen 19:30 bu gun 19:11-de "bu gun" cixirdi
    //  (24 saatliq pencere) - istifadeci "hele 19:30 olmayib" dedi.
    var now = new Date();
    var d0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var n0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var g = Math.round((n0 - d0) / 86400000);
    if (g <= 0) return "bu gün";
    if (g === 1) return "dünən";
    if (g < 30) return g + " gün əvvəl";
    return dateAz(iso);
  }

  /* Menimseme zolagi: 0-49 zeif, 50-74 orta, 75+ yaxsi */
  function meter(ratio) {
    var r = pct(ratio);
    /*  DIQQET: "ok" YAZMA - base.css-de umumi mesaj qutusudur;
        meter-i mint renge boyayib zolagi gizledirdi (3-cu toqqusma!) */
    //  29.09: hedler pctChip ve «zeif movzu = 60-dan asagi» ile EYNI (evvel 75/50 idi:
    //  50-59% cubugu narinci, yazisi qirmizi idi)
    var cls = r >= 80 ? "m-ok" : (r >= 60 ? "m-mid" : "m-low");
    return '<div class="meter ' + cls + '"><i style="width:' + r + '%"></i></div>';
  }

  function upsell(what) {
    return '<div class="upsell">' + ic("star") +
      "<div><b>" + esc(what) + "</b>" +
      "<span>Abunə paketində açılır: mövzu üzrə zəif nöqtələr, " +
      "təkrar səhv edilən suallar və tam irəliləyiş tarixçəsi.</span></div></div>";
  }

  var RTAB = "s";   // qrup hesabatinda secilmis sekme (sessiya boyu)
  /*  tab: acilacaq sekme ("s" sagirdler / "m" movzular).  Icmaldaki
      ««X» zəif gedir · 5 şagird» setri MOVZULARI ved edir - ora
      dusende sagird siyahisi acilirdisa, istifadeci hagli soruşurdu:
      «5 şagird kimdir? hanı?»  */
  function screenReport(gid, quiet, tab) {
    if (tab === "s" || tab === "m" || tab === "f") RTAB = tab;
    var live = guard();
    if (!quiet) show('<div class="card"><div class="skel">Hesabat hazırlanır…</div></div>');

    sb.rpc("rpc_class_report", { p_class_id: gid }).then(function (r) {
      if (!live()) return;
      topTitle.textContent = (r.class && r.class.name) || "Hesabat";
      var sm = r.summary || {};
      bandHead({
        back: { id: "btnB", label: YENI ? "Geri" : backLabel("Qrup") }, eye: "Hesabat",
        title: (r.class && r.class.name) || "Hesabat",
        sub: r.paid ? "" : "Son 7 günün məlumatı göstərilir.",
        right: '<button class="btn sm ghost" id="btnRef" title="Yenilə">' +
          ic("refresh") + "Yenilə</button>"
      });
      /*  YENI: uc ayrica kart telefonda ~100 px yeyirdi ve «lovhe»
          hissi verirdi.  Eyni reqemler bir setirde oxunur.  */
      //  26.10: qrupun basligi sekmelerde eynidir (iri zolaq yoxdur) - «Yenilə» ve abunesiz qeydi burada
      var h = YENI
        ? (r.paid ? "" : '<p class="muted rfree">Son 7 günün məlumatı göstərilir.</p>') +
          '<div class="rstat"><span><b>' + (Number(sm.students) || 0) + "</b>şagird</span>" +
            //  30.10 (audit): netice yoxdursa 0% yazilmir - melumatin olmamasi sifir netice deyil
            (Number(sm.attempts) ? '<span><b>' + pct(sm.avg) + "%</b>orta · " + dovrSoz(r) + "</span>"
                                 : '<span><b>—</b>hələ nəticə yoxdur</span>') +
            '<span><b>' + (Number(sm.attempts) || 0) + "</b>test</span>" +
            '<button class="btn sm ghost icon rref" id="btnRef" title="Yenilə" aria-label="Yenilə">' + ic("refresh") + "</button></div>"
        : '<div class="stats">' +
            statTile(sm.active + " / " + sm.students, "aktiv şagird", "g1") +
            statTile(pct(sm.avg) + "%", "orta nəticə", "g2") +
            statTile(sm.attempts || 0, "işlənmiş test", "g3") +
          "</div>";


      /*  Uc sekme: Sagirdler / Movzular / Fealiyyet.  Movzular butun
          fennlerden 30+ setir, fealiyyet 11 setir - bir sehifede
          uzanirdi (istifadeci teklifi, sagird hesabati ile eyni qayda).  */
      var st = r.students || [];
      //  Sira 2.4 (UX yoxlamasi): HESABATDA sira «en zeifden» - 41%-li sagird 12 adin sonunda
      //  itirdi.  Hele test yazmayanlar sonda (onlar ucun faiz yoxdur), beraberde - ad.
      //  Qrupun adi «Şagirdlər» siyahisi ve davamiyyet ELIFBA ile qalir (orada ad axtarilir).
      if (YENI) st = st.slice().sort(function (a, b) {
        var na = Number(a.attempts) || 0, nb = Number(b.attempts) || 0;
        if (!na !== !nb) return na ? -1 : 1;
        return (Number(a.avg) || 0) - (Number(b.avg) || 0) ||
          String(a.full_name || "").localeCompare(String(b.full_name || ""), "az");
      });
      var hS = "";
      if (!st.length) {
        hS += '<div class="card pad0"><div class="empty"><div class="ic">' + ic("person") +
             "</div><b>Şagird yoxdur</b></div></div>";
      } else {
        hS += '<div class="card pad0' + (YENI ? " menu" : "") + '">' + st.map(function (s) {
          if (!YENI) {
            return '<button class="item" data-s="' + esc(s.id) + '">' +
              av(s.full_name) +
              '<div class="g"><b>' + esc(s.full_name) + "</b>" +
              "<i><span>" + (s.attempts || 0) + " test</span><span>·</span>" +
              "<span>son: " + dateAz(s.last_at) + "</span></i>" +
              meter(s.avg) + "</div>" +
              (s.attempts ? pctChip(s.avg) : '<span class="pctv">—</span>') +
              '<span class="arrow">' + ic("right") + "</span></button>";
          }
          /*  YENI: setir uc seyi deyir - kim, ne qeder, ne vaxt.  Reng
              muellime OXUMADAN kime baxmali oldugunu gosterir.  */
          var n = Number(s.attempts) || 0, fz = n ? pct(s.avg) : null;
          return '<button class="mrow" data-s="' + esc(s.id) + '">' + av(s.full_name) +
            '<span class="g"><b>' + esc(s.full_name) + "</b>" +
              "<i>" + (n ? n + " test · son " + dateAz(s.last_at)
                         : '<span class="qr">hələ işləməyib</span>') + "</i>" +
              (fz !== null
                ? '<span class="rbar"><i class="' + pctCls(fz) + '" style="width:' +
                  fz + '%"></i></span>'
                : "") + "</span>" +
            (fz !== null
              ? '<span class="pctv ' + (fz >= 80 ? "pvh" : (fz >= 60 ? "pvm" : "pvl")) + '">' +
                fz + "%</span>"
              : '<span class="pctv">—</span>') +
            ic("right", "ar") + "</button>";
        }).join("") + "</div>";
      }

      var hM = "";
      var rt = r.topics || [];
      var weakAll = rt.filter(function (t) { return Number(t.ratio) < 60; });
      /*  "Ne edim" setri (yol xeritesi 20d): en cox sagirdin zeif oldugu
          movzu, adbaad, bir duyme.  Faizler cox, tovsiye az idi.  */
      var todo = repTodo(rt);   //  qrup Icmalinin «Diqqət» karti ile eyni
      if (todo) {
        var ws = todo.weak_students;
        h += '<div class="card todo" id="rTodo">' +
          '<div class="pt"><b>Nə etməli</b><span class="muted">bu həftə</span></div>' +
          '<p>«<b>' + esc(todo.name) + "</b>» mövzusunu " + ws.length + " şagirdə təkrar verin: " +
            ws.slice(0, 6).map(function (x) {
              return '<a href="#/s/' + esc(x.id) + "/" + esc(gid) + '">' + esc(firstName(x.name) || x.name) + "</a>";
            }).join(", ") + (ws.length > 6 ? " və daha " + (ws.length - 6) : "") + ".</p>" +
          '<button class="btn sm go" id="btnTodo">' + ic("gen") + "Bu mövzudan test yığ</button>" +
        "</div>";
      }
      var rsubs = [];
      rt.forEach(function (t) {
        var k = t.subject_slug || t.subject;
        if (k && !rsubs.some(function (x) { return x.key === k; })) rsubs.push({ key: k, name: t.subject });
      });
      var rmine = rsubs.filter(function (x) { return mySubs().indexOf(x.key) >= 0; });
      var RSUB = (rsubs.length > 1 && rmine.length === 1) ? rmine[0].key : "";
      var RCAP = 8, REXP2 = false;
      if (r.topics === null) {
        hM += upsell("Mövzu üzrə analiz");
      } else if (!rt.length) {
        hM += '<div class="card pad0"><div class="empty"><div class="ic">' + ic("chart") +
             "</div><b>Hələ kifayət qədər cavab yoxdur</b>" +
             "Mövzu üzrə nəticə üçün ən azı 3 cavab lazımdır.</div></div>";
      } else {
        hM += (rsubs.length > 1
                ? '<div class="chips recf" id="rSub">' +
                  '<button class="chip' + (RSUB ? "" : " on") + '" data-rs="">Hamısı</button>' +
                  rsubs.map(function (x) {
                    return '<button class="chip' + (RSUB === x.key ? " on" : "") +
                      '" data-rs="' + esc(x.key) + '">' + esc(x.name) + "</button>";
                  }).join("") + "</div>"
                : "") +
          '<div id="rTopicBox"></div>' +
          /* Dovreni baglayan duyme: zeif movzular -> hazir test.
             Generator qrupun SEHV ETDIYI suallara benzeyenleri de
             avtomatik one cekir (rule.class). */
          (weakAll.length
            ? '<div class="spacer"></div>' +
              '<button class="btn go wide" id="btnRem">' + ic("gen") +
              "Zəif mövzulardan test yığ (" + weakAll.length + ")</button>"
            : "");
      }
      function rTopicRow(t) {
        if (!YENI) {
          return '<div class="trow"><div class="g"><b>' +
            (Number(t.ratio) < 60 ? '<span class="wdot" title="Zəif mövzu"></span>' : "") +
            esc(t.name) + "</b>" +
            "<i>" + esc(t.subject) + " · " + t.correct + " / " + t.total + "</i>" +
            meter(t.ratio) + "</div>" +
            pctChip(t.ratio) + "</div>";
        }
        /*  YENI: setrin sag terefi bir sozle vəziyyəti deyir (Zəif /
            Təkrar / Yaxşı), solda ise KIMIN zeif oldugu - faizi
            beyninde tercume etmek lazim deyil.  */
        var r = Number(t.ratio) || 0, b = topicBand(r);
        var ws = t.weak_students || [];
        return '<div class="mrow tpy"><span class="g"><b>' + esc(t.name) + "</b>" +
          "<i>" + (ws.length
            ? "zəif: " + ws.slice(0, 3).map(function (x) {
                return esc(firstName(x.name) || x.name); }).join(", ") +
              (ws.length > 3 ? " və daha " + (ws.length - 3) : "")
            : esc(t.subject || "") + " · " + t.correct + " / " + t.total) + "</i>" +
          '<span class="rbar"><i class="' + pctCls(r) + '" style="width:' + r + '%"></i></span>' +
          "</span>" +
          '<span class="tchip t' + b[0] + '">' + b[1] + " · " + pct(r) + "%</span></div>";
      }
      function drawRTopics() {
        var box = $("rTopicBox");
        if (!box) return;
        var list = rt.filter(function (t) { return !RSUB || (t.subject_slug || t.subject) === RSUB; })
          .slice().sort(function (a, b) { return Number(a.ratio) - Number(b.ratio); });
        var need = list.filter(function (t) { return Number(t.ratio) < 80; });
        var good = list.filter(function (t) { return Number(t.ratio) >= 80; });
        var vis = REXP2 ? need : need.slice(0, RCAP);
        box.innerHTML =
          (need.length
            ? '<div class="card pad0">' + vis.map(rTopicRow).join("") +
              (need.length > vis.length
                ? '<button class="morebtn" id="rMore">Daha ' + (need.length - vis.length) + " mövzu göstər</button>"
                : "") + "</div>"
            /*  ZIDDIYYET (istifadeci tutdu): usdeki «Nə etməli» karti
                «bu mövzunu Fəridə təkrar verin» deyirdi, bu setir ise
                «bütün mövzular yaxşıdır» - biri o birini yalanlayirdi.
                Ikisi de dogru idi, amma FERQLI seyi olcur: bu setir
                QRUPUN ortalamasidir, «Nə etməli» ise AYRI-AYRI
                sagirddir.  Movzu qrupda 85% ola biler, amma bir
                sagirdde 40%.  Ona gore mutleq iddia yumsaldilir. */
            : '<div class="ok">' + ic("check") + "<span>Qrup üzrə bütün mövzular yaxşıdır (≥80%)" +
              (todo ? " — ayrı-ayrı şagirdlərdə zəiflik ola bilər" : "") + ".</span></div>") +
          (good.length
            ? '<details class="more filt" style="margin-top:10px"><summary>Yaxşı mövzular ' +
              '<span class="fn">' + good.length + "</span></summary>" +
              '<div class="card pad0" style="margin-top:10px">' + good.map(rTopicRow).join("") + "</div></details>"
            : "");
        on("rMore", "click", function () { REXP2 = true; drawRTopics(); });
      }

      var hF = "";
      var rec = r.recent || [];
      var FCAP = 8;
      if (!rec.length) {
        hF += '<div class="card pad0"><div class="empty"><div class="ic">' + ic("clock") +
          "</div><b>Hələ fəaliyyət yoxdur</b></div></div>";
      } else {
        hF += '<div class="card pad0" id="rRec">' + rec.map(function (x, i) {
            return '<div class="trow' + (i >= FCAP ? " hide" : "") + '"><div class="g"><b>' +
              esc(x.student) + "</b>" +
              "<i>" + esc(x.test) + " · " + dateAz(x.at) + "</i></div>" +
              pctChip(x.percent) + "</div>";
          }).join("") +
          (rec.length > FCAP
            ? '<button class="morebtn" id="rRecMore">Daha ' + (rec.length - FCAP) + " nəticə göstər</button>"
            : "") + "</div>";
      }

      h += '<div class="segs stabs" id="rTabs">' +
          seg("s", "Şagirdlər" + (st.length ? ' <span class="tn">' + st.length + "</span>" : ""), RTAB) +
          seg("m", "Mövzular" + (weakAll.length ? ' <span class="tn">' + weakAll.length + "</span>" : ""), RTAB) +
          seg("f", "Fəaliyyət" + (rec.length ? ' <span class="tn">' + rec.length + "</span>" : ""), RTAB) +
        "</div>" +
        '<div class="stab" id="rtab-s"' + (RTAB === "s" ? "" : " hidden") + ">" + hS + "</div>" +
        '<div class="stab" id="rtab-m"' + (RTAB === "m" ? "" : " hidden") + ">" + hM + "</div>" +
        '<div class="stab" id="rtab-f"' + (RTAB === "f" ? "" : " hidden") + ">" + hF + "</div>";

      show(h);
      if (YENI) gTabsMount(gid, "r");
      stamp();
      drawRTopics();
      on("rTabs", "click", function (e) {
        var b = e.target.closest ? e.target.closest("[data-v]") : null;
        if (!b) return;
        RTAB = b.getAttribute("data-v");
        Array.prototype.forEach.call(document.querySelectorAll("#rTabs .seg"), function (x) {
          x.classList.toggle("on", x.getAttribute("data-v") === RTAB);
        });
        Array.prototype.forEach.call(document.querySelectorAll(".stab"), function (x) {
          x.hidden = x.id !== "rtab-" + RTAB;
        });
      });
      on("rSub", "click", function (e) {
        var b = e.target.closest ? e.target.closest("[data-rs]") : null;
        if (!b) return;
        RSUB = b.getAttribute("data-rs"); REXP2 = false;
        Array.prototype.forEach.call(document.querySelectorAll("#rSub .chip"), function (x) {
          x.classList.toggle("on", x === b);
        });
        drawRTopics();
      });
      on("rRecMore", "click", function () {
        Array.prototype.forEach.call(document.querySelectorAll("#rRec .trow.hide"), function (x) {
          x.classList.remove("hide");
        });
        $("rRecMore").remove();
      });
      on("btnB", "click", function () { goBack("#/g/" + gid); });
      //  Sira 3 (934): «N sagirde tekrar verin» - duyme HEMIN N sagirde verir (evvel butun qrupa)
      on("btnTodo", "click", function () { remedialGen(gid, [todo], null, (todo.weak_students || []).map(function (x) { return { id: x.id, name: x.name }; })); });
      on("btnRef", "click", function () { screenReport(gid); });
      on("btnRem", "click", function () { remedialGen(gid, weakAll); });
      Array.prototype.forEach.call(main.querySelectorAll("[data-s]"), function (b) {
        b.addEventListener("click", function () {
          nav("#/s/" + b.getAttribute("data-s") + "/" + gid);
        });
      });
    }).catch(function (e) {
      if (quiet || !live()) return;           // sessiz yenilemede ekrani pozma
      show(msg("err", fail(e)) + '<button class="btn wide" id="btnB2">Geri</button>');
      on("btnB2", "click", function () { nav("#/g/" + gid); });
    });
  }

  /* Son yenilenme vaxti - muellim melumatin teze oldugunu bilsin */
  function stamp() {
    var d = new Date();
    var t = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
    var el = document.createElement("p");
    el.className = "muted";
    el.style.cssText = "text-align:center;margin:14px 0 0";
    el.textContent = "Son yenilənmə: " + t;
    main.appendChild(el);
  }

  /* Sinif siyahisi hem qrup yaratmaqda, hem de gostermekde lazimdir -
     bir defe yuklenib yaddasda saxlanilir. */
  /* ------------------------------------------- tedris fennleri (filtr)
     Hesabda secilmis fennler fenn siyahilarini daraldir: sual banki,
     generator, ders plani.  Bos siyahi ve ya "secilenlerde hec ne
     yoxdur" hali = tam siyahi.  Bu filtrdir, mehdudiyyet deyil. */
  function mySubs() { return (ACC && ACC.subjects) || []; }
  //  Fenn slug -> ad siyahisi (bir defe yuklenir) - tapsiriq siyahisini
  //  muellimin fennine gore siralamaq ucun
  var SUBNAMES = null;
  function subjectNames() {
    if (!SUBNAMES) {
      SUBNAMES = sb.select("subjects", { select: "slug,name", order: "sort" })
        .catch(function () { SUBNAMES = null; return []; });
    }
    return SUBNAMES;
  }
  function subFilter(list, keep) {
    var s = mySubs();
    if (!s.length) return list || [];
    var out = (list || []).filter(function (x) {
      return s.indexOf(x.slug) >= 0 || (keep && x.slug === keep);
    });
    return out.length ? out : (list || []);
  }
  /* Fenn nisanlari (toggle) - qurulus ve profil ekranlarinda */
  function subChips(boxId, selected) {
    sb.select("subjects", { select: "slug,name", order: "sort" })
      .then(function (rows) {
        var box = $(boxId);
        if (!box) return;
        box.innerHTML = (rows || []).map(function (s) {
          return '<button type="button" class="chip' +
            (selected.indexOf(s.slug) >= 0 ? " on" : "") +
            '" data-sub="' + esc(s.slug) + '">' + esc(s.name) + "</button>";
        }).join("");
        box.addEventListener("click", function (ev) {
          var b = ev.target.closest ? ev.target.closest("[data-sub]") : null;
          if (b) b.classList.toggle("on");
        });
      }).catch(function () {
        var box = $(boxId);
        if (box) box.innerHTML = "";
      });
  }
  function chipVals(boxId) {
    var out = [];
    Array.prototype.forEach.call(
      document.querySelectorAll("#" + boxId + " .chip.on"),
      function (b) { out.push(b.getAttribute("data-sub")); });
    return out;
  }

  function loadLevels() {
    if (LEVELS) return Promise.resolve(LEVELS);
    //  Sinif esasli seviyyeler (kod reqemdir: 1-11). MIQ/sertifikasiya
    //  pilleleri sinif deyil - bura dusmur.
    return sb.select("levels", { select: "id,code,name,program_id", order: "sort" })
      .then(function (rows) {
        LEVELS = (rows || []).filter(function (l) {
          return /^[0-9]+$/.test(l.code);
        });
        return LEVELS;
      })
      .catch(function () { LEVELS = []; return LEVELS; });
  }

  function levelName(id) {
    if (!id || !LEVELS) return "";
    var l = LEVELS.filter(function (x) { return x.id === id; })[0];
    return l ? l.name : "";
  }

  //  Qrupun sinif kodu (1-11) - generator suzgeci kodla isleyir,
  //  qrupda ise level_id (uuid) durur.
  function levelCode(id) {
    if (!id || !LEVELS) return "";
    var l = LEVELS.filter(function (x) { return x.id === id; })[0];
    return l ? l.code : "";
  }

  function levelOptions(sel) {
    return '<option value="">Sinif seçilməyib</option>' +
      (LEVELS || []).map(function (l) {
        return '<option value="' + esc(l.code) + '"' +
          (l.id === sel ? " selected" : "") + ">" + esc(l.name) + "</option>";
      }).join("");
  }

  /* ---------------------------------------------- valideyn xulasesi
     Repetitorun agrisi: pulu valideyn odeyir, amma neticeni gormur.
     Hazir metn - kopyala, WhatsApp-a yapisdir.  Iki uslub: semimi
     (emoji + zolaqlar) ve resmi.  Metn EKRANDAKI melumatdan qurulur -
     ayri sorgu yoxdur, yalan da yoxdur. */
  var VSTY = "isti";

  function velBar(ratio) {
    var k = Math.max(0, Math.min(5, Math.round(Number(ratio) / 20)));
    return new Array(k + 1).join("▰") + new Array(5 - k + 1).join("▱");
  }

  /*  Irelileyis karti melumati: ad, dovr, testler, evvel -> indi, en yaxsi,
      guclu movzular, muellim.  "evvel/indi": ilk 3 ve son 3 testin ortasi
      (4+ test), yoxsa ilk ve son.  */
  /*  932 (Sira 2.3): GEDISAT bir dusturla - server app.student_trend (rpc_student_report.trend).
      Siqnallardaki «geriləyir 77% → 60%» ile EYNI: son 3 testin ortasi / ondan evvelki
      3 testin.  Muqayise yalniz 4+ testde (evvelki hissede 2+).  Evvel sagird kartinda
      «ilk 3 / son 3 test», valideynde «kecen ay», Siqnallarda «son 3 / evvelki 3» idi -
      eyni gunde uc ferqli istiqamet.  Yuvarlaqlasdirma Siqnallardaki pct() ile eynidir.  */
  function trendInfo(t) {
    if (!t || Number(t.n) < 4 || Number(t.prevn) < 2 || t.last3 == null || t.prev3 == null) return null;
    var to = pct(t.last3), from = pct(t.prev3);
    return { from: from, to: to, d: to - from, pn: Number(t.prevn) };
  }
  /*  Sira 2.4: az cavabli movzu «ilkin netice»dir - 3 sualdan cixan 0% bir tesadufi
      sehvle deyise biler.  Hedd Siqnallarinkidir (server firm_answers = alert_weak_min).
      Ceki DEYISMIR, yalniz yazilir: say ve son tarix gorunsun.  */
  function ilkinMi(t, r) {
    return Number(t && t.total) < (Number(r && r.firm_answers) || 6);
  }
  //  942 (B8): sagird ve valideyn ekraninda eyni soz - «Əlavə yoxlayın · N cavab əsasında»; muellim faizi de gorur
  function ilkinSoz(t) {
    return "Əlavə yoxlayın · " + Number(t.total) + " cavab əsasında" + (t.last_at ? " · " + dateAz(t.last_at) : "");
  }
  function trendSoz(ti) {
    return "son 3 testin ortası " + ti.to + "% · əvvəlki " + ti.pn + " testin ortası " + ti.from + "%";
  }

  function progData(r) {
    var st = r.student || {};
    var atts = (r.attempts || []).slice().sort(function (a, b) {
      return new Date(a.at) - new Date(b.at);
    });
    var cut = Date.now() - 30 * 864e5;
    var use = atts.filter(function (a) { return new Date(a.at).getTime() >= cut; });
    var dovr = "son 30 gün";
    if (use.length < 2) { use = atts; dovr = "ümumi"; }
    var pc = use.map(function (a) { return Number(a.percent) || 0; });
    var k = pc.length >= 4 ? 3 : 1;
    var avgOf = function (arr) { return arr.length ? Math.round(arr.reduce(function (x, y) { return x + y; }, 0) / arr.length) : 0; };
    var from = avgOf(pc.slice(0, k)), to = avgOf(pc.slice(-k));
    //  932: 4+ testde kart da Siqnallar / valideyn paneli ile EYNI gedisati gosterir
    var ti = trendInfo(r.trend), t30 = r.trend || {};
    if (ti) { from = ti.from; to = ti.to; k = 3; }
    var strong = (r.topics || []).filter(function (t) { return Number(t.total) >= 2 && Number(t.ratio) >= 80; })
      .sort(function (a, b) { return Number(b.ratio) - Number(a.ratio); }).slice(0, 2)
      .map(function (t) { return t.name; });
    var ay = ["yanvar","fevral","mart","aprel","may","iyun","iyul","avqust","sentyabr","oktyabr","noyabr","dekabr"];
    return {
      name: firstName(st.full_name) || "Şagird",
      period: velSay(r).dovr === "ümumi" ? "bütün dövr" : "son 30 gün",
      //  942 (B7): test sayi ve orta serverden (velSay) - ferqli test, ilk cehd, diaqnostika yox
      n: velSay(r).n, k: k, kisa: velSay(r).dovr !== "ümumi", from: from, to: to, best: Math.max.apply(null, pc.concat([0])),
      avg: velSay(r).avg,
      strong: strong, trend: !!ti,
      teacher: (CTX && CTX.profile && CTX.profile.full_name) || ""
    };
  }

  function drawProgCard(cv, d) {
    var W = cv.width, H = cv.height, g = cv.getContext("2d");
    var F = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
    //  fon
    g.fillStyle = "#f8f9fb"; g.fillRect(0, 0, W, H);
    var gr = g.createLinearGradient(0, 0, W, 520);
    gr.addColorStop(0, "#2b4acb"); gr.addColorStop(1, "#0e9384");
    g.fillStyle = gr; g.fillRect(0, 0, W, 560);
    //  marka
    g.fillStyle = "#fff"; g.font = "700 44px " + F; g.textBaseline = "alphabetic";
    g.fillText("Bil10", 72, 108);
    g.fillStyle = "rgba(255,255,255,.75)"; g.font = "500 30px " + F;
    g.fillText("nəticə kartı · " + d.period, 72, 156);
    //  ad
    g.fillStyle = "#fff"; g.font = "700 88px " + F;
    g.fillText(d.name, 72, 300);
    g.fillStyle = "rgba(255,255,255,.85)"; g.font = "500 36px " + F;
    g.fillText(d.n + " test işlənib", 72, 360);
    //  evvel -> indi
    var up = d.to - d.from;
    g.fillStyle = "#fff"; g.font = "800 150px " + F;
    g.fillText(d.from + "%", 72, 510);
    g.font = "700 90px " + F; g.fillText("→", 470, 495);
    g.fillStyle = up >= 0 ? "#ffc94d" : "#fff";
    g.font = "800 150px " + F; g.fillText(d.to + "%", 590, 510);
    //  kart
    var r = 36, x = 72, y = 640, w = W - 144, h = 520;
    g.fillStyle = "#fff";
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill();
    g.fillStyle = "#6b7488"; g.font = "600 30px " + F;
    g.fillText("ORTA", x + 56, y + 90); g.fillText("ƏN YAXŞI", x + 380, y + 90); g.fillText("DƏYİŞMƏ", x + 700, y + 90);
    g.fillStyle = "#151a24"; g.font = "800 84px " + F;
    g.fillText(d.avg + "%", x + 56, y + 190); g.fillText(d.best + "%", x + 380, y + 190);
    g.fillStyle = up > 0 ? "#0e9384" : (up < 0 ? "#b42318" : "#6b7488");
    g.fillText((up > 0 ? "+" : "") + up, x + 700, y + 190);
    g.strokeStyle = "#e8ebf1"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 56, y + 250); g.lineTo(x + w - 56, y + 250); g.stroke();
    g.fillStyle = "#6b7488"; g.font = "600 30px " + F; g.fillText("GÜCLÜ MÖVZULAR", x + 56, y + 320);
    g.fillStyle = "#151a24"; g.font = "600 44px " + F;
    var lines = d.strong.length ? d.strong : ["hələ toplanır"];
    lines.forEach(function (t, i) { g.fillText(fitText(g, "• " + t, w - 112), x + 56, y + 390 + i * 62); });
    //  alt: muellim
    g.fillStyle = "#6b7488"; g.font = "500 34px " + F;
    g.fillText(d.teacher ? "Müəllim: " + d.teacher : "", 72, H - 100);
    g.fillStyle = "#98a1b3"; g.font = "500 28px " + F;
    //  204: sekil WhatsApp-da valideynler arasinda gezir - unvan gorunsun
    g.fillText("bil10.az · şagird ödəmir", 72, H - 52);
  }
  function fitText(g, t, maxW) {
    while (t.length > 4 && g.measureText(t).width > maxW) t = t.slice(0, -2) + "…";
    return t;
  }

  /*  Valideyn metninin say ve ortasi - sagird sehifesinin «son 30 gün» reqemleri ve «Valideyn üçün
      hesabat» cumlesi DE buradan (23.10: bir reqem - bir menbe).  */
  function velSay(r) {
    var atts = r.attempts || [];
    var cut = Date.now() - 30 * 864e5;
    /*  942 (B7): say ve orta SERVERDEN (app.m_test_xulase) - ferqli testler, her testin ilk cehdi,
        diaqnostika yox; sagird ekrani ve valideyn paneli ile eyni.  Evvel cehd siyahisindan sayilirdi
        (tekrar ve diaqnostika daxil).  «Ən yaxşı» - tarixce setirlerinden (testin oz neticesi).  */
    var sm = r.summary || {};
    var n30 = Number(sm.n30) || 0;
    var dovr = n30 ? "son 30 gün" : "ümumi";
    var n = n30 || Number(sm.tests != null ? sm.tests : sm.attempts) || 0;
    var avg = n30 ? pct(sm.avg30) : pct(sm.avg);
    var best = 0;
    atts.forEach(function (a) {
      if (dovr === "son 30 gün" && new Date(a.at).getTime() < cut) return;
      var p = Number(a.percent) || 0; if (p > best) best = p;
    });
    return { n: n, avg: avg, best: best, dovr: dovr, cut: cut, rep: Number(sm.repeats) || 0 };
  }
  function velText(style, r) {
    var st = r.student || {};
    var name = firstName(st.full_name) || "Şagird";
    var vs = velSay(r), n = vs.n, avg = vs.avg, best = vs.best, dovr = vs.dovr, cut = vs.cut;

    /* Tereqqi: son 3 vs evvelki 3 - 932: Siqnallar ve valideyn paneli ile EYNI server
       dusturu (trendInfo).  5 bendden az ferq «sabit» sayilir. */
    var tr = "", ti = trendInfo(r.trend);
    if (ti) tr = ti.d >= 5 ? "up" : (ti.d <= -5 ? "down" : "flat");

    var tops = (r.topics || []).filter(function (t) {
      //  1 cavabliq movzu valideyn mektubuna dusmesin - yaniltici olur.
      //  Sira 2.4: «ilkin netice» (az cavab) da dusmur; metn «son 30 gun» deyirse,
      //  30 gunden kohne movzu da dusmur (evvel bir ay evvelki diaqnostikanin 0/3-u gelirdi).
      if (ilkinMi(t, r)) return false;
      if (dovr === "son 30 gün" && t.last_at && new Date(t.last_at).getTime() < cut) return false;
      return Number(t.total) >= 2;
    }).sort(function (a, b) {
      return Number(b.ratio) - Number(a.ratio);
    });
    var strong = tops.filter(function (t) { return Number(t.ratio) >= 80; }).slice(0, 2);
    var weak = tops.filter(function (t) { return Number(t.ratio) < 60; }).slice(-2);
    var teacher = (CTX && CTX.profile && CTX.profile.full_name) || "";
    var L = [];

    if (style === "resmi") {
      L.push("Hörmətli valideyn,");
      L.push("");
      L.push(name + " üzrə " + dovr + " nəticələri:");
      L.push("• İşlənən test: " + n);
      L.push("• Ortalama nəticə: " + avg + "% (ən yaxşısı " + best + "%)");
      if (tr === "up")   L.push("• Son testlərdə irəliləyiş var: " + trendSoz(ti) + ".");
      if (tr === "down") L.push("• Son testlərdə nəticə enib (" + trendSoz(ti) + ") — birlikdə işləyirik.");
      if (strong.length) L.push("Güclü mövzular: " + strong.map(function (t) {
        return t.name + " (" + pct(t.ratio) + "%)"; }).join(", "));
      if (weak.length) L.push("Üzərində işlədiyimiz mövzular: " + weak.map(function (t) {
        return t.name + " (" + pct(t.ratio) + "%)"; }).join(", "));
      L.push("");
      L.push("Hörmətlə," + (teacher ? " " + teacher : ""));
    } else {
      L.push("📊 " + name + " — " + dovr + " (Bil10)");
      L.push("");
      L.push("✅ İşlənən test: " + n);
      L.push("📈 Ortalama: " + avg + "% · Ən yaxşısı: " + best + "%");
      if (tr === "up")   L.push("↗ Son testlərdə irəliləyiş: " + trendSoz(ti));
      if (tr === "down") L.push("↘ Son testlərdə enmə: " + trendSoz(ti) + " — üzərində işləyirik");
      if (strong.length || weak.length) L.push("");
      strong.forEach(function (t) {
        L.push("💪 " + t.name + "  " + velBar(t.ratio) + " " + pct(t.ratio) + "%");
      });
      weak.forEach(function (t) {
        L.push("🎯 " + t.name + "  " + velBar(t.ratio) + " " + pct(t.ratio) + "%");
      });
      if (teacher) { L.push(""); L.push(teacher); }
    }
    return L.join("\n");
  }

  /* Ad avatari: bas herf + sabit reng (ada gore) - siyahilar cansiz
     gorunmesin */
  function av(name) {
    var n = String(name || "?").trim();
    var ch = n.charAt(0).toUpperCase() || "?";
    var k = 7;
    for (var i = 0; i < n.length; i++) k = (k * 31 + n.charCodeAt(i)) % 100003;
    k = k % 6;
    return '<span class="av c' + k + '">' + esc(ch) + "</span>";
  }

  /* Faiz cipi - deyere gore reng: >=80 yasil, >=60 narinci, alti qirmizi */
  function pctChip(p) {
    var n = Number(p) || 0;
    var c = n >= 80 ? " pvh" : (n >= 60 ? " pvm" : " pvl");
    return '<span class="pctv' + c + '">' + pct(p) + "%</span>";
  }

  /* Siqnal setri - hem ana sehifede, hem bildirisler ekraninda */
  function alertRow(a) {
    var tx;
    if (a.kind === "risk") {
      tx = "son testlərdə geriləyir (" + pct(a.prev3) + "% → " +
           pct(a.last3) + "%)" + (a.topic ? " · zəif: " + esc(a.topic) : "");
    } else if (a.kind === "weak") {
      tx = "zəif mövzu: " + esc(a.topic || "") +
           " (" + pct(a.topic_ratio) + "%)";
    } else {
      tx = "son 3 testdə sabit " + pct(a.last3) + "% — əla gedir";
    }
    return '<button class="al ' + a.kind + '" data-al="' +
      esc(a.student_id) + '" data-g="' + esc(a.class_id) + '">' +
      ic(a.kind === "star" ? "check" : "warn") +
      "<span><b>" + esc(a.name) + "</b> <span class=\"muted\">(" +
        esc(a["class"] || "") + ")</span> " + tx + "</span>" +
      '<span class="arrow">' + ic("right") + "</span></button>";
  }
  /*  201: movzu setri - qrup + movzu, nece nefer zeif, orta, adlar,
      «Test yığ» (remedialGen: hemin qrupa hemin movzudan duzelis testi).
      Setrin ozu duyme deyil - adlar sagird hesabatina aparir.  */
  function topicRow(t, i) {
    var w = t.weak || [];
    return '<div class="al tp"><span class="tpi">' + ic("warn") + "</span>" +
      "<span><b>" + esc(t.name) + '</b> <span class="muted">(' + esc(t["class"] || "") + ")</span> " +
        (Number(t.n) || 0) + " şagirddən <b>" + (Number(t.weak_n) || 0) + "-" + sayS(t.weak_n) +
        " zəif</b> · orta " + pct(t.avg) + "%" +
        '<s class="tpn">' + w.slice(0, 6).map(function (x) {
          return '<a href="#/s/' + esc(x.id) + "/" + esc(t.class_id) + '">' + esc(firstName(x.name) || x.name) + "</a>";
        }).join(", ") + (w.length > 6 ? " və daha " + (w.length - 6) : "") + "</s></span>" +
      '<button type="button" class="btn sm go" data-tt="' + i + '">' + ic("gen") + "Test yığ</button></div>";
  }
  //  «3-ü», «6-sı», «1-i», «2-si», «4-ü», «5-i», «7-si», «8-i», «9-u», «10-u»
  function sayS(n) {
    n = Number(n) || 0;
    var l = n % 10, s = { 1: "i", 2: "si", 3: "ü", 4: "ü", 5: "i", 6: "sı", 7: "si", 8: "i", 9: "u", 0: "u" };
    if (n === 10 || n === 30) return "u";
    if (n === 20 || n === 50) return "si";
    if (n === 40 || n === 60 || n === 90) return "ı";
    if (n === 70 || n === 80) return "i";
    return s[l];
  }
  /*  194: ev tapsirigi siqnali - qrup, son tarix, metn, nece nefer
      etmeyib.  Toxununca Tapsiriqlar ekranina (orada siyahi + kim etdi). */
  /*  942 (B7 qayda 6): tapsiriq veziyyeti - sagird ve valideyn ile EYNI sozler (server app.tapsiriq_hali) */
  var HAL = { planlasdirilib: "planlaşdırılıb", gozleyir: "gözləyir", gecikib: "gecikib", edilib: "edilib" };
  function hwAlertRow(x) {
    var und = Number(x.undone) || 0, tot = Number(x.total) || 0;
    //  26.10: setir «N/M etməyib» deyir - YENI-de hemin sagirdlerin ADLARI olan sehifeye (#/ht) aparir
    //  (evvel bu yol Icmaldaki setirde idi; Icmalda qrupa aid xeberdarliq artiq yoxdur)
    return '<a class="al hw" href="#/' + (YENI ? "ht/" : "a/") + esc(x.class_id) + (YENI ? "/h" : "") + '" data-hwa="' + esc(x.id) + '">' + ic("clip") +
      "<span><b>" + esc(x["class"] || "") + "</b> <span class=\"muted\">(" +
        (x.personal ? "fərdi · " : "") + "son tarix " + esc(hwDay(x.due)) + ")</span><br>" +
        esc(x.body || "") + " — <b>" + und + "/" + tot + " etməyib</b></span>" +
      '<span class="arrow">' + ic("right") + "</span></a>";
  }
  function bindAlerts(box) {
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll("[data-al]"), function (b) {
      b.addEventListener("click", function () {
        nav("#/s/" + b.getAttribute("data-al") + "/" + b.getAttribute("data-g"));
      });
    });
  }

  function statTile(val, lbl, cls) {
    return '<div class="stat ' + (cls || "") + '"><b>' + esc(String(val)) +
      "</b><span>" + esc(lbl) + "</span></div>";
  }


  /* ================================================================
     DIAQNOSTIKA - "bu usaq neyi bilmir?"  (db/118_diaqnostika.sql)
     Sagird hesabatinin ustunde ayrica kart: yarat -> gozle -> xerite.
     Xerite pullu (hesabatdaki movzu analizi kimi), test yaratmaq da
     (platforma banki).  Sagirdin OZ xeritesi onun ekranindadir - pulsuz.
     ================================================================ */
  /*  worked: sagird artiq test islemisdir.  Onda «Diaqnostik test ver»
      formasi Xulasenin bas hissesini tutmamalidir - bir setre yigilir.
      Diaqnostika ILK gunun aletidir: «bu usaq neyi bilmir».  Isleyen
      sagirdde cavab onsuz da Movzular sekmesindedir.  */
  function loadDiag(id, classId, worked) {
    var box = $("diagBox");
    if (!box) return;
    box.innerHTML = "<h2>Diaqnostika</h2>" +
      '<div class="card"><div class="skel">Yüklənir…</div></div>';
    Promise.all([
      sb.rpc("rpc_diagnostic_result",  { p_student_id: id, p_subject: null }),
      sb.rpc("rpc_diagnostic_options", { p_student_id: id })
    ]).then(function (rr) {
      if (!$("diagBox")) return;          //  ekran artiq deyisib
      drawDiag(id, classId, rr[0] || {}, rr[1] || {}, worked);
    }).catch(function (e) {
      var b = $("diagBox");
      if (b) b.innerHTML = "<h2>Diaqnostika</h2>" + msg("err", fail(e));
    });
  }

  var DST = { ok: ["st-ok", "yaxşı"], mid: ["st-mid", "orta"], weak: ["st-weak", "zəif"] };
  function dstChip(st) {
    var l = DST[st] || DST.weak;
    return '<span class="dst ' + l[0] + '">' + l[1] + "</span>";
  }
  //  Evvelki diaqnostika ile muqayise oxu
  function dprev(t) {
    if (!t.prev_status) return "";
    var rank = { weak: 0, mid: 1, ok: 2 };
    var a = rank[t.prev_status], b = rank[t.status];
    if (a === undefined || b === undefined || a === b) {
      return '<span class="dprev same" title="Əvvəlki kimi">=</span>';
    }
    return b > a ? '<span class="dprev up" title="Əvvəlkindən yaxşı">↑</span>'
                 : '<span class="dprev down" title="Əvvəlkindən pis">↓</span>';
  }

  function drawDiag(id, classId, d, o, worked) {
    var box = $("diagBox");
    if (!box) return;
    var subs = o.subjects || [];
    var paid = !!(o.paid || d.paid);
    /*  Islemis sagirdde forma <details> icinde - bir setr.  Teze
        sagirdde (islemeyib) aciq qalir: onda bu, yeganə addimdir.  */
    var dFold = !!worked && !d.has;
    var h = dFold ? "" : "<h2>Diaqnostika</h2>";

    if (!o.level) {
      box.innerHTML = h + '<div class="card"><p class="muted" style="margin:0">' +
        esc(o.reason || "Sinif seçilməyib — diaqnostika və şagirdin sərbəst məşqi bağlıdır.") + "</p></div>";
      return;
    }
    if (!paid) {
      box.innerHTML = h + '<div class="upsell">' + ic("star") + "<div><b>Diaqnostik test</b>" +
        "<span>Sinfin bütün mövzularından hər birinə 3 sual — «bu uşaq nəyi bilmir?» " +
        "sualına 40 dəqiqədə cavab. Platformanın sual bankından yığıldığı üçün abunə " +
        "paketində açılır.</span></div></div>";
      return;
    }

    /* ---- netice (varsa) ---- */
    if (d.has) {
      var tp = d.topics || [], st = d.start || [];
      h += '<div class="card tight">' +
        '<div class="dghead"><div><b>' + esc(d.test.title) + "</b>" +
          "<i>" + dateAz(d.taken_at) + " · " + d.score + " / " + d.max_score + " düzgün</i></div>" +
          pctChip(d.percent) + "</div>" +
        '<div class="dgsum">' +
          '<span class="dst st-weak">' + (d.weak_now || 0) + " zəif</span>" +
          '<span class="dst st-mid">'  + (d.mid_now  || 0) + " orta</span>" +
          '<span class="dst st-ok">'   + (d.ok_now   || 0) + " yaxşı</span>" +
          (d.weak_prev !== null && d.weak_prev !== undefined
            ? '<span class="dgdelta">əvvəlki (' + dateAz(d.prev_at) + "): " +
              d.weak_prev + " zəif → " + (d.weak_now || 0) + "</span>" : "") +
        "</div>" +
        /*  GPT reyi (23.11): 3 sualdan «zeif» qeti hokm kimi oxunurdu.  Xerite ilkin
            yoxlamadir - dil «cetinlik gorunub»; deqiqlesdirme ucun tekrar yoxlama.  */
        '<p class="muted dgnote">İlkin yoxlama: hər mövzuya 3 sual. «Zəif» — bu yoxlamada ' +
          "çətinlik görünüb; dəqiq demək üçün həmin mövzudan təkrar test verin.</p>" +
        (st.length
          ? '<div class="warn" style="margin:12px 0 0">' + ic("warn") +
            "<span>Bundan başla: <b>" + st.map(esc).join(", ") + "</b></span></div>"
          : '<div class="ok" style="margin:12px 0 0">' + ic("check") +
            "<span>Bu yoxlamada bütün mövzular yaxşı çıxıb.</span></div>") +
        "</div>" +
        /*  Yaxsi movzular yigilmis: 12 setirlik xerite ekrani udurdu,
            asagida "Movzu uzre menimseme" de eyni movzulari sayirdi.
            "Zeif movzulardan test yig" duymesi de bir dene qaldi -
            asagidaki #btnRem butun testleri nezere alir.  */
        '<div style="margin-top:10px" id="dgMap">' +
          (function () {
            function row(t) {
              return '<div class="trow dgrow st-' + esc(t.status) + '"><div class="g"><b>' +
                esc(t.name) + "</b>" +
                "<i>" + t.correct + " / " + t.total + " düzgün</i>" + meter(t.ratio) + "</div>" +
                dprev(t) + dstChip(t.status) + "</div>";
            }
            var need = tp.filter(function (t) { return t.status !== "ok"; });
            var good = tp.filter(function (t) { return t.status === "ok"; });
            return (need.length ? '<div class="card pad0">' + need.map(row).join("") + "</div>" : "") +
              (good.length
                ? '<details class="more filt"' + (need.length ? "" : " open") +
                  (need.length ? ' style="margin-top:10px"' : "") + ">" +
                  "<summary>Yaxşı mövzular " + '<span class="fn">' + good.length + "</span></summary>" +
                  '<div class="card pad0" style="margin-top:10px">' + good.map(row).join("") + "</div></details>"
                : "");
          })() +
        "</div>";
    }

    /* ---- gozleyen / yaratmaq ---- */
    if (d.pending) {
      h += '<div class="card tight" style="margin-top:10px"><b>Gözlənilir: ' +
        esc(d.pending.title) + "</b>" +
        '<p class="muted" style="margin:4px 0 0">' + (d.pending.questions || 0) +
        " sual · son tarix " + dateAz(d.pending.closes_at) +
        ". Şagird yazan kimi mövzu xəritəsi burada görünəcək. " +
        '<a href="#/t/' + esc(d.pending.test_id) + '">Vərəqə bax</a></p></div>';
    } else {
      var opts = subs.map(function (s) {
        return '<option value="' + esc(s.slug) + '">' + esc(s.name) + " — " + s.topics +
          " mövzu" + (showBankN() ? " · " + s.questions + " sual" : "") + "</option>";
      }).join("");
      h += (dFold ? '<details class="more dgmore"><summary>Diaqnostik test ver</summary>' : "") +
        '<div class="card tight" style="margin-top:10px">' +
        (dFold ? "" : "<b>" + (d.has ? "Yenidən diaqnostika" : "Diaqnostik test ver") + "</b>") +
        '<p class="muted" style="margin:4px 0 10px">' + esc(o.level.name) +
          " — bütün mövzulardan hər birinə 3 sual, bir cəhd, yalnız bu şagirdə. " +
          (d.has ? "Əvvəlki ilə fərq xəritədə görünəcək."
                 : "Nəticə — mövzu xəritəsi: nədən başlamalı.") + "</p>" +
        (subs.length
          ? '<label for="dgSub">Fənn</label><select id="dgSub">' + opts + "</select>" +
            '<label for="dgDays" style="margin-top:8px">Müddət</label><select id="dgDays">' +
              '<option value="7">7 gün</option><option value="14">14 gün</option>' +
              '<option value="30">30 gün</option></select>' +
            '<button class="btn go wide" id="dgGo" style="margin-top:12px">' + ic("gen") +
              "Diaqnostik test ver</button>" +
            '<div id="dgMsg"></div>'
          : '<p class="muted" style="margin:0">Bu sinif üçün sual bankında kifayət qədər mövzu yoxdur.</p>') +
        "</div>" + (dFold ? "</details>" : "");
    }
    box.innerHTML = h + '<div id="splanBox"></div>';
    if (paid) loadSPlan(id, classId, d);

    on("dgGo", "click", function () {
      if (busy) return;
      var sub  = ($("dgSub")  || {}).value || "";
      var days = Number(($("dgDays") || {}).value) || 7;
      setBusy("dgGo", true, "Diaqnostik test ver");
      sb.rpc("rpc_diagnostic_create", { p_student_id: id, p_subject: sub, p_days: days })
        .then(function (res) {
          busy = false;
          $("dgMsg").innerHTML = '<div class="ok" style="margin-top:10px">' + ic("check") +
            "<span>" + (res.existing
              ? "Açıq diaqnostika artıq var — şagird hələ yazmayıb. "
              : (Number(res.questions) || 0) + " sual, " + (Number(res.topics) || 0) +
                " mövzu — tapşırıq yalnız bu şagirdə verildi. ") +
            '<a href="#/t/' + esc(res.test_id) + '">Vərəqə bax</a></span></div>';
          setTimeout(function () { loadDiag(id, classId); }, 900);
        })
        .catch(function (e) {
          setBusy("dgGo", false, "Diaqnostik test ver");
          $("dgMsg").innerHTML = msg("err", fail(e));
        });
    });
  }

  /* ================================================================
     FERDI PLAN (db/131, yol xeritesi 18c) - diaqnostikadan sagirdin oz
     plani: zeif + orta fesiller kurikulum sirasi ile, 3-6 setir.
     "Kecildi" sagird uzre; "Test ver" yalniz bu sagirde.
     ================================================================ */
  function loadSPlan(id, classId, d) {
    var live = guard();
    sb.rpc("rpc_student_plan_get", { p_student_id: id }).then(function (plans) {
      if (!live()) return;
      var box = $("splanBox");
      if (!box) return;
      plans = plans || [];
      var h = "";
      if (!plans.length) {
        if (!d.has) return;                       // diaqnostika yoxdur - hele tez
        h = '<div class="card tight splan" style="margin-top:10px">' +
          "<b>Fərdi plan</b>" +
          '<p class="muted" style="margin:4px 0 10px">Xəritədəki zəif və orta fəsillər kurikulum sırası ilə ' +
            "şagirdin öz planına düşür: «Keçildi» yalnız bu şagird üçün, «Test ver» yalnız ona.</p>" +
          '<button class="btn go" id="spMake">' + ic("plus") + "Fərdi plan qur" +
            (d.weak_now != null ? " (" + ((Number(d.weak_now) || 0) + (Number(d.mid_now) || 0)) + " mövzu)" : "") + "</button>" +
          '<div id="spMsg"></div></div>';
      } else {
        h = plans.map(function (p) {
          //  diaqnostika plandan yenidirse "Yenile" teklif olunur
          var stale = d.has && d.taken_at && p.updated_at && new Date(d.taken_at) > new Date(p.updated_at);
          return '<div class="card tight splan" style="margin-top:10px" data-sp="' + esc(p.id) + '">' +
            '<div class="sph"><b>Fərdi plan · ' + esc(p.subject) + "</b>" +
              '<span class="spn">' + p.done + "/" + p.total + "</span>" +
              (stale ? '<button class="btn sm ghost" id="spRenew">' + ic("refresh") + "Yenilə</button>" : "") +
            "</div>" +
            (p.total ? "" : '<p class="muted" style="margin:6px 0 0">Zəif mövzu qalmayıb. 🎉</p>') +
            '<div class="sprows">' + (p.items || []).map(function (it) {
              return '<div class="sprow' + (it.done ? " done" : "") + '">' +
                "<i>" + (it.done ? "✓" : it.ord) + "</i>" +
                '<div class="g"><b>' + esc(it.topic) + "</b>" +
                  '<span class="dst st-' + (it.kind === "weak" ? "weak" : "mid") + '">' + (it.kind === "weak" ? "zəif" : "orta") + "</span>" +
                  (it.test_id
                    ? '<a class="spt" href="#/t/' + esc(it.test_id) + '">test' + (it.pct != null ? " · " + it.pct + "%" : " · gözlənilir") + "</a>"
                    : "") +
                "</div>" +
                '<div class="spb">' +
                  (it.test_id ? "" : '<button class="btn sm ghost" data-sptest="' + esc(it.id) + '">Test ver</button>') +
                  '<button class="btn sm' + (it.done ? " ghost" : "") + '" data-spdone="' + esc(it.id) + '" data-v="' + (it.done ? 0 : 1) + '">' +
                    (it.done ? "Geri" : "Keçildi") + "</button>" +
                "</div></div>";
            }).join("") + "</div>" +
            '<div id="spMsg"></div></div>';
        }).join("");
      }
      box.innerHTML = h;
      function again() { loadSPlan(id, classId, d); }
      on("spMake", "click", function () {
        if (busy) return;
        setBusy("spMake", true, "Fərdi plan qur");
        sb.rpc("rpc_student_plan_make", { p_student_id: id, p_subject: null })
          .then(function () { busy = false; again(); })
          .catch(function (e) { setBusy("spMake", false, "Fərdi plan qur"); $("spMsg").innerHTML = msg("err", fail(e)); });
      });
      on("spRenew", "click", function () {
        if (busy) return; busy = true;
        sb.rpc("rpc_student_plan_make", { p_student_id: id, p_subject: null })
          .then(function () { busy = false; again(); })
          .catch(function (e) { busy = false; $("spMsg").innerHTML = msg("err", fail(e)); });
      });
      box.addEventListener("click", function (ev) {
        var b = ev.target.closest ? ev.target.closest("[data-spdone],[data-sptest]") : null;
        if (!b || busy) return;
        busy = true; b.disabled = true;
        if (b.getAttribute("data-spdone")) {
          sb.rpc("rpc_student_plan_done", { p_item_id: b.getAttribute("data-spdone"), p_done: b.getAttribute("data-v") === "1" })
            .then(function () { busy = false; again(); })
            .catch(function (e) { busy = false; b.disabled = false; $("spMsg").innerHTML = msg("err", fail(e)); });
        } else {
          b.textContent = "Yığılır…";
          sb.rpc("rpc_student_plan_test", { p_item_id: b.getAttribute("data-sptest"), p_count: 10 })
            .then(function (r) {
              busy = false; again();
              setTimeout(function () {
                var m = $("spMsg");
                if (m) m.innerHTML = '<div class="ok">' + ic("check") + "<span>" + (Number(r.count) || 0) +
                  ' sual yığıldı, yalnız bu şagirdə tapşırıldı (7 gün). <a href="#/t/' + esc(r.test_id) + '">Vərəqə bax</a></span></div>';
              }, 300);
            })
            .catch(function (e) { busy = false; b.disabled = false; b.textContent = "Test ver"; $("spMsg").innerHTML = msg("err", fail(e)); });
        }
      });
    }).catch(function () {});
  }

  var STAB = "x";   // sagird hesabinda secilmis sekme (sessiya boyu)
  /* ================================================================
     YENI: SAGIRDIN HESAB KARTI (29.09)

     Yeni gorunusde sagird setiri UC SEYE endirilmisdi (ad, netice,
     novbeti addim) ve koddaki serh deyirdi: «redakte ve kodlar sagirdin
     oz sehifesindedir».  Amma sagird sehifesinde bunlar YOX idi:
       * kodu kopyala
       * valideyn kodu ve valideyn girisi (ac / bagla / yenile)
       * sagirdin adini deyis
       * giris kodunu yenile
       * dayandir / davam etdir (paketde yer bosaltmaq)
     Siyahida yazilirdi «hele girmeyib - kodu gonderin», gondermek ucun
     ise duyme yox idi.  Yeni gorunusu standart edenden sonra istifadeci
     tapdi: «bezi yerleri gormurem».  (Yoxlama: test/_yeni_kohne_ferq.py)

     Kohne funksiyalar (renameStudent, parentAccess, setActive) sagird
     SIYAHISININ DOM-una baglidir - [data-row] axtarir ve sonda
     loadStudents() cagirir.  Burada eyni RPC-ler oz kartimizdan cagirilir.
     Kart yalniz YENI gorunusde cizilir; kohne gorunus deyismir.
     ================================================================ */
  function stuKart(sid, classId, live) {
    if (!$("stuKart")) return;
    sb.rpc("rpc_class_students", { p_class_id: classId }).then(function (d) {
      if (!live() || !$("stuKart")) return;
      var st = ((d || {}).students || []).filter(function (x) { return x.id === sid; })[0];
      if (!st) { $("stuKart").innerHTML = ""; return; }
      draw(st);
    }).catch(function () {});

    //  Yalniz kart yenilenir (valideyn emeliyyatlari) ...
    function again() { stuKart(sid, classId, live); }
    //  ... ve ya BUTUN sehife: ad, giris kodu, yer sayi basliqda da var
    function whole() { refreshContext().catch(function () {}); screenStudent(sid, classId); }

    function act(el, txt, fn, done) {
      if (el.disabled) return;
      var old = el.innerHTML;
      el.disabled = true; el.textContent = txt;
      fn().then(done).catch(function (e) {
        el.disabled = false; el.innerHTML = old; alert(fail(e));
      });
    }

    //  WhatsApp «gonder» duymesi YOXDUR (istifadeci, 29.09: «yer tutur,
    //  sehifeni korlayir, ozleri basa dusurler») - kod + kopyala kifayetdir.
    function line(cap, code, cp) {
      return '<div class="skl"><span class="skc">' + cap + "</span>" +
        '<span class="code key">' + esc(code) + "</span>" +
        '<button class="btn sm ghost icon" data-sk="' + cp + '" title="Kopyala" aria-label="Kopyala">' +
          ic("copy") + "</button></div>";
    }

    function draw(st) {
      var b = $("stuKart");
      var aktiv = st.is_active !== false;
      var girib = !!(st.seen_at || st.last_at);
      var body;
      if (!aktiv) {
        body = '<p class="muted skn">Dayandırılıb — giriş bağlıdır, paketdə yer tutmur. ' +
                 "Keçmiş nəticələri qalır.</p>" +
               '<div class="skr"><button class="btn sm" data-sk="on">Davam etdir</button></div>';
      } else {
        body = line("Şagird", st.login_code, "cp") +
          (st.parent_code
            ? line("Valideyn", st.parent_code, "pcp") +
              '<div class="skr"><button class="btn sm ghost" data-sk="pnew">' + ic("refresh") +
                "Valideyn kodunu yenilə</button>" +
              '<button class="btn sm ghost" data-sk="poff">Valideyn girişini bağla</button></div>'
            : '<div class="skl"><span class="skc">Valideyn</span>' +
              '<button class="btn sm ghost" data-sk="pon">Valideyn girişini aç</button></div>' +
              '<p class="muted skn">Valideyn uşağın dərslərini və nəticələrini görəcək. ' +
                "İstədiyiniz vaxt bağlaya bilərsiniz.</p>") +
          '<div class="skr skt"><button class="btn sm ghost" data-sk="ren">' + ic("pen") +
            "Adı dəyiş</button></div>" +
          '<div id="skEdit"></div>' +
          '<div class="skr skd"><button class="btn sm ghost" data-sk="reset">' + ic("refresh") +
            'Giriş kodunu yenilə</button><span class="muted">Köhnə kod etibarsız olur.</span></div>' +
          '<div class="skr skd"><button class="btn sm ghost" data-sk="off">Dayandır</button>' +
            '<span class="muted">Giriş bağlanır, yer boşalır, nəticələr qalır.</span></div>';
      }
      //  Sagird girene qeder ACIQ (kodu gondermek lazimdir), girenden
      //  sonra yigilir - kohne siyahi ile eyni qayda.  Dayandirilmis da aciq.
      var vz = !aktiv ? "dayandırılıb" : (girib ? "şagird girib" : "hələ girməyib");
      //  26.10: profilin sonundaki acilan setir («Giriş kodları ›») - qayda eyni: girene qeder acıq
      b.innerHTML = YENI
        ? '<details class="sxrow stkart"' + ((!girib || !aktiv) ? " open" : "") + "><summary>" + ic("key") +
            "<span>Giriş kodları <i>" + vz + "</i></span>" + ic("right", "ar") + '</summary><div class="sxbody">' + body + "</div></details>"
        : '<details class="card stkart"' + ((!girib || !aktiv) ? " open" : "") + ">" +
          "<summary>" + ic("key") + "Giriş kodları və hesab <i>" + vz + "</i></summary>" + body + "</details>";

      var det = b.querySelector("details");
      det.addEventListener("click", function (ev) {
        var el = ev.target.closest ? ev.target.closest("[data-sk]") : null;
        if (!el) return;
        var a = el.getAttribute("data-sk");
        if (a === "cp")  return copyText(st.login_code, el);
        if (a === "pcp") return copyText(st.parent_code, el);
        if (a === "ren") return rename();
        if (a === "cancel") { $("skEdit").innerHTML = ""; return; }
        if (a === "save") return save();
        if (a === "pon") {
          return act(el, "Açılır…", function () {
            return sb.rpc("rpc_parent_access", { p_student_id: sid, p_on: true });
          }, again);
        }
        if (a === "poff") {
          if (!confirm("Valideyn girişi bağlansın?\n\nAçıq baxış dərhal kəsiləcək və kod işləməyəcək.")) return;
          return act(el, "Bağlanır…", function () {
            return sb.rpc("rpc_parent_access", { p_student_id: sid, p_on: false });
          }, again);
        }
        if (a === "pnew") {
          if (!confirm("Valideyn kodu yenilənsin?\n\nKöhnə kod dərhal etibarsız olacaq.")) return;
          return act(el, "Gözləyin…", function () {
            return sb.rpc("rpc_parent_code_reset", { p_student_id: sid });
          }, again);
        }
        if (a === "reset") {
          if (!confirm("Kod yenilənsin?\n\nKöhnə kod dərhal etibarsız olacaq və şagird yenidən daxil olmalıdır.")) return;
          return act(el, "Gözləyin…", function () {
            return sb.rpc("rpc_reset_student_code", { p_student_id: sid });
          }, whole);
        }
        if (a === "off") {
          if (!confirm("«" + st.full_name + "» dayandırılsın?\n\nGiriş kodu dərhal işləməyi dayandırır və şagird " +
                       "paketdə yer tutmur. Keçmiş nəticələri qalır — istənilən vaxt davam etdirə bilərsiniz.")) return;
          return act(el, "Dayandırılır…", function () {
            return sb.update("students", { id: sid }, { is_active: false });
          }, whole);
        }
        if (a === "on") {
          return act(el, "Açılır…", function () {
            return sb.update("students", { id: sid }, { is_active: true });
          }, whole);
        }
      });

      function rename() {
        var ed = $("skEdit");
        if (!ed) return;
        if (ed.firstChild) { ed.innerHTML = ""; return; }
        ed.innerHTML = '<div class="skedit"><label for="skName">Ad və soyad</label>' +
          '<input id="skName" maxlength="120"><div id="skErr"></div>' +
          '<div class="skr"><button class="btn go sm" data-sk="save">Yadda saxla</button>' +
          '<button class="btn ghost sm" data-sk="cancel">Ləğv et</button></div></div>';
        var inp = $("skName");
        inp.value = st.full_name; inp.focus(); inp.select();
        inp.addEventListener("keydown", function (e) {
          if (e.key === "Enter") save();
          if (e.key === "Escape") ed.innerHTML = "";
        });
      }
      function save() {
        var full = (($("skName") || {}).value || "").trim();
        if (!full) { $("skErr").innerHTML = msg("err", "Ad boş ola bilməz."); return; }
        var bt = det.querySelector('[data-sk="save"]');
        bt.disabled = true; bt.textContent = "Gözləyin…";
        sb.update("students", { id: sid }, { full_name: full, display_name: shortName(full) })
          .then(whole)
          .catch(function (e) {
            bt.disabled = false; bt.textContent = "Yadda saxla";
            $("skErr").innerHTML = msg("err", fail(e));
          });
      }
    }
  }

  /*  Sagird hesabatinin «Diqqet» karti: bu sagirdin GOZLEYEN tapsiriqlari (yazili + test).
      Etmeyenler sehifesi (#/ht) ile EYNI sorgu ve EYNI mesaj metni.  */
  function loadStuPend(sid, cid, sname, live) {
    Promise.all([
      sb.rpc("rpc_lesson_prep", { p_class_id: cid }),
      sb.rpc("rpc_class_assignments", { p_class_id: cid }).catch(function () { return null; }),
      //  941: sagirdin BUTUN aciq yazili tapsiriqlari - sagird/valideyn ile eyni suzgec.
      //  Evvel yalniz qrupun EN SON tapsirigina baxilirdi: kohne/ferdi tapsiriq gorunmurdu.
      sb.rpc("rpc_student_homework", { p_student_id: sid }).catch(function () { return null; })
    ]).then(function (rr) {
      var box = $("stuPend");
      if (!live() || !box) return;
      var d = rr[0] || {}, hw = d.hw || null, und = hw ? (hw.undone || []) : [];
      var hwAll = Array.isArray(rr[2]) ? rr[2] : null;
      var hwOpen = hwAll ? hwAll.filter(function (x) { return !x.done; })
                         : (hw && und.indexOf(sname) >= 0 ? [hw] : []);
      var mine = (d.pending || []).filter(function (x) { return x.student_id === sid; })[0];
      var url = (window.CFG && window.CFG.STUDENT_URL) || "";
      var rows = [], msgs = [];
      function add(ad, alt, text, href) {
        msgs.push(text);
        //  951: testin adi tapsirigin neticelerine aparir (#/ar)
        rows.push('<div class="stpr">' +
          (href ? '<a class="g stpa" href="' + esc(href) + '">' : '<div class="g">') +
          "<b>" + esc(ad) + "</b><i>" + esc(alt) + "</i>" + (href ? "</a>" : "</div>") +
          '<button type="button" class="btn sm ghost" data-sp="' + (msgs.length - 1) + '">Mesajı kopyala</button></div>');
      }
      hwOpen.forEach(function (x) {
        //  942 (B7 qayda 6): «gecikib» - sagird ve valideyn ekrani ile eyni qayda
        add(x.hal === "gecikib" ? "Yazılı tapşırıq gecikib" : "Yazılı tapşırığı etməyib",
          "«" + String(x.body || "").replace(/\s+/g, " ").trim().slice(0, 70) + "»" +
          (x.due ? " · son tarix " + hwDay(x.due) : ""), hwMsgText(sname, x, url));
      });
      /*  UX-07 (GPT 08.12): evvel «2 test gözləyir / hələ işləməyib» - ad, son tarix, kecid yox idi
          (adlar ayri sorgudan tutusdurulurdu, say ferqli olanda atilirdi).  951: server her gozleyen
          testi ayrica verir (pending[].items) - her biri oz setri: ad, son tarix, tapsiriga kecid.
          Say da hemin siyahidan.  Kohne baza (items yoxdur) - evvelki tek setir.  */
      var mItems = mine && Array.isArray(mine.items) ? mine.items : null;
      if (mItems) {
        mItems.forEach(function (x) {
          add("«" + String(x.title || "Test") + "»",
            (x.closes_at ? "son tarix " + dateAz(x.closes_at) : "son tarix yoxdur") + " · hələ işləməyib",
            testMsgText(sname, 1, ["«" + String(x.title || "") + "»"], url), "#/ar/" + x.id);
        });
      } else if (mine) {
        var n = Number(mine.n) || 1;
        var basl = pendTitles((rr[1] || {}).items, n, sid);
        add(n + " test gözləyir", basl.length ? basl.join(", ") : "hələ işləməyib", testMsgText(sname, n, basl, url));
      }
      //  23.10: basliq kartin ozundedir (Xulase «Gözləyən tapşırıqlar»); bos hal da yazilir
      //  26.10: setirde say - yazili (1) + gozleyen testler (N); #/ht ile eyni menbe
      var pN = hwOpen.length + (mItems ? mItems.length : (mine ? Number(mine.n) || 1 : 0));
      if ($("stuPendN")) $("stuPendN").textContent = pN ? "· " + pN : "· yoxdur";
      if (!rows.length) {
        box.innerHTML = '<p class="gkok" id="stuPendOk">' + ic("check") + "Gözləyən tapşırıq yoxdur.</p>";
        return;
      }
      box.innerHTML = '<div class="stp">' + rows.join("") + "</div>";
      var card = $("stuDiq");
      if (card) card.hidden = false;
      Array.prototype.forEach.call(box.querySelectorAll("[data-sp]"), function (b) {
        b.addEventListener("click", function () { copyText(msgs[Number(b.getAttribute("data-sp"))], b); });
      });
    }).catch(function () {});
  }

  function screenStudent(id, classId) {
    var live = guard();
    topTitle.textContent = "Şagird hesabatı";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');

    sb.rpc("rpc_student_report", { p_student_id: id }).then(function (r) {
      if (!live()) return;
      var s = r.student || {}, sm = r.summary || {};
      if (!YENI) bandHead({
        back: { id: "btnB", label: backLabel("Geri") }, eye: "Şagird hesabatı",
        av: av(s.full_name), title: s.full_name,
        //  YENI: ad tekrari yox - gorunen ad tam addan ferqlidirse yazilir
        sub: (YENI && (!s.display_name || s.display_name === s.full_name) ? ""
              : "<span>" + esc(s.display_name) + "</span> ") +
          '<span class="code key">' + esc(s.login_code) + "</span>",
        //  Tek bu sagirde hazir test: tapsiriq ekrani o secilmis acilir
        right: '<button class="btn sm sasg" id="btnAsgStu" title="Yalnız bu şagirdə hazır test tapşır">' +
          ic("plus") + "Test tapşır</button>"
      });
      /*  YENI: «100% en yaxsi» faydasiz idi; en vacib reqem - GEDISAT (63% -> 67%) - sehifenin
          en asagisindaki sekil kartinda gizli idi.  Indi ustdedir.  */
      var tri = YENI ? trendInfo(r.trend) : null, tr0 = r.trend || {};
      /*  YENI (23.10, sagird sehifesi): reqemler Xulase sekmesinin basina kecdi.  Esas reqem
          «son 30 gun» - valideyn metni ve valideyn paneli ile EYNI menbe (velSay); butun dovr
          kicik setirde qalir.  Abunesizde (r.since) ve ya 30 gunde test yoxdursa kohne setir.  */
      //  30.11: kohne ekran (?yeni=0) da v30-dan oxuyur - null idi, sagird hesabati ACILMIRDI
      //  («Cannot read properties of null (reading 'dovr')»).  velSay temiz hesabdir - her iki ekranda.
      var v30 = velSay(r);
      var trH = tri ? '<span class="rtr ' + (tri.d >= 0 ? "up" : "dn") + '"><b>' +
          (tri.d > 0 ? "↗ +" + tri.d : (tri.d < 0 ? "↘ −" + Math.abs(tri.d) : "→ 0")) + " bənd</b>" +
          trendSoz(tri) + "</span>" : "";
      //  hec test yoxdursa «0 test · 0%» yazilmir - kartlar «Hələ test işləməyib» deyir
      /*  26.10 (son maket): reqemler kicik cedveldir - «Dövr | Orta nəticə | Test sayı».  Son 30 gun
          (valideyn metni ile eyni menbe) birinci setir, butun dovr ikinci; gedisat altinda bir setir.  */
      var dovrB = dovrSoz(r).charAt(0).toUpperCase() + dovrSoz(r).slice(1);
      var stRows = [];
      if (YENI && (Number(sm.attempts) || 0)) {
        if (!r.since && v30.dovr === "son 30 gün" && v30.n) stRows.push(["Son 30 gün", v30.avg, v30.n]);
        //  942 (B7): «N test · M təkrar cəhd» - sagird ve valideyn ekrani ile eyni soz
        stRows.push([dovrB, pct(sm.avg), (Number(sm.attempts) || 0) +
          (Number(sm.repeats) ? ' <s class="trep">· ' + Number(sm.repeats) + " təkrar cəhd</s>" : "")]);
      }
      var rstatH = YENI
        ? (stRows.length
          ? '<section class="card yk sxst" id="stuSt"><div class="sxtab st3c"><div class="sxr sxh"><span>Dövr</span><span>Orta nəticə</span><span>Test sayı</span></div>' +
              stRows.map(function (x) {
                return '<div class="sxr"><span>' + x[0] + '</span><span><b class="' + pvCls(x[1]) + '">' + x[1] + "%</b></span><span>" + x[2] + "</span></div>";
              }).join("") + "</div>" +
              (trH ? '<p class="sxgd">Gedişat: ' + trH + "</p>" : "") + "</section>"
          : "")
        : !(Number(sm.attempts) || 0) ? ""
        : (!r.since && v30.dovr === "son 30 gün" && v30.n
          ? '<div class="rstat r30"><span><b>' + v30.avg + "%</b>orta · son 30 gün</span>" + trH +
              '<span><b>' + v30.n + "</b>test · son 30 gün</span>" +
              '<span class="rall"><b>' + (Number(sm.attempts) || 0) + "</b> test" + (Number(sm.repeats) ? " · " + Number(sm.repeats) + " təkrar cəhd" : "") +
                " · <b>" + pct(sm.avg) + "%</b> orta · " + dovrSoz(r) + "</span></div>"
          : '<div class="rstat"><span><b>' + (Number(sm.attempts) || 0) + "</b>test</span>" +
              //  932: her reqemin yaninda DOVRU yazilir
              '<span><b>' + pct(sm.avg) + "%</b>orta · " + dovrSoz(r) + "</span>" +
              (!r.since && Number(tr0.n30) > 0 && tr0.avg30 != null
                ? '<span><b>' + pct(tr0.avg30) + "%</b>son 30 gün</span>" : "") + trH + "</div>");
      var h = YENI ? ""
        : '<div class="stats">' +
            statTile(sm.attempts || 0, "test", "g1") +
            statTile(pct(sm.avg) + "%", "orta", "g2") +
            statTile(pct(sm.best) + "%", "ən yaxşı", "g3") +
          "</div>";
      /*  Hesabat DORD SEKMEDE: Xulase / Movzular / Sehvler / Tarixce.
          Evvel hamisi bir uzun sehife idi - 8 testle 4000px; il erzinde
          sehvler ve movzular coxaldiqca hara gedeceyi bilinmirdi
          (istifadeci sualı).  Bir anda bir sekme gorunur, ilk ekran
          heç vaxt boyumur.  Secilmis sekme sessiya boyu yadda qalir.  */
      var minA = Number(r.min_answers) || 6;   //  942: zeif hokmu heddi (firm_answers ile eyni)
      var tAll = r.topics || [];
      var tsure = tAll.filter(function (t) { return Number(t.total) >= minA; });
      var tlow  = tAll.filter(function (t) { return Number(t.total) < minA; });
      var sweakAll = tsure.filter(function (t) { return Number(t.ratio) < 60 && t.id; });
      //  942 (B8): 6-dan az cavabli, 60 %-den asagi - «Əlavə yoxlayın» (faiz + cavab sayi ile)
      var lowWeak = tlow.filter(function (t) { return Number(t.ratio) < 60 && t.id; })
        .sort(function (a, b) { return Number(a.ratio) - Number(b.ratio) || Number(b.total) - Number(a.total); });
      var remAll = sweakAll.concat(lowWeak);
      var weak = (r.weak !== null && r.weak) ? r.weak : [];
      var at = r.attempts || [];
      /*  «Sehvler» reqemi UC yerde idi (sekme 10, Diqqet «10 sehv», dəftər «47 gozleyir») -
          ferqli sorgular.  YENI: hamisi sehv DEFTERINDEN (gozleyir + tekrarda), yoxdursa siyahidan.  */
      var mk0 = r.mistakes || {};
      var nSehv = weak.length;
      if (YENI && ((Number(mk0.open) || 0) + (Number(mk0.review) || 0) + (Number(mk0.closed) || 0)) > 0) {
        nSehv = (Number(mk0.open) || 0) + (Number(mk0.review) || 0);
      }

      /* ---------------- XULASE ---------------- */
      /*  «Xulase» sekmesi xulase DEMIRDI: en ustde diaqnostika formasi,
          sonra sifirlar, sonra valideyn metni.  Muellim «Sagirde bax»
          basanda bir sual verir - «bu usaqda ne var?».  Cavab indi
          birinci setirdedir; adlar ve duymeler lazimi sekmeye aparir.  */
      var hX = "";
      var vdT = sweakAll.slice(0, 2), vdN = nSehv;
      var vdIn = "";
      if (r.topics !== null && (vdT.length || vdN)) {
        vdIn = (vdT.length
            ? "<p><b>Zəif mövzu:</b> " + vdT.map(function (t) {
                return esc(t.name) + " (" + pct(t.ratio) + "%" + (ilkinMi(t, r) ? " · " + esc(ilkinSoz(t)) : "") + ")";
              }).join(", ") +
              (sweakAll.length > vdT.length ? " və daha " + (sweakAll.length - vdT.length) : "") +
              "</p>"
            : "<p>Zəif mövzu yoxdur — hamısı 60%-dən yuxarı.</p>") +
          //  Sira 2.4: sehv defterinin OZ dili ile - «78 gözləyir · 3 təkrarda» (Sehvler sekmesi).
          //  Evvel cem (81) «düzəliş gözləyir» yazilirdi, sekmede ise 78 + 3 idi.
          (vdN ? "<p><b>" + (YENI && Number(mk0.open) + Number(mk0.review) === vdN
                    ? (Number(mk0.open) || 0) + " səhv</b> düzəliş gözləyir" +
                      (Number(mk0.review) ? " · " + Number(mk0.review) + " təkrarda" : "")
                    : vdN + " səhv</b> düzəliş gözləyir") + ".</p>" : "") +
          //  YENI: «Mövzular» / «Səhvlər» düymələri çıxarıldı - eyni sekmələr yuxarıdakı zolaqda var (29.09)
          ((!YENI && (vdT.length || vdN)) || (YENI && weak.length)
            ? '<div class="row" style="gap:8px;margin-top:4px">' +
              (!YENI && vdT.length ? '<button class="btn sm" id="vdT">Mövzular</button>' : "") +
              (!YENI && vdN ? '<button class="btn sm" id="vdS">Səhvlər</button>' : "") +
              //  YENI: «Təkrar test ver» - bu səhvlərdən yalnız bu şagirdə test (Səhvlər sekmesindəki ilə eyni)
              (YENI && weak.length ? '<button class="btn sm go" id="vdF">' + ic("gen") + "Təkrar test ver</button>" : "") +
            "</div>" : "") +
          (YENI ? '<div id="vdFMsg"></div>' : "");
      }
      /*  YENI: «Diqqət» kartı - GOZLEYEN tapsiriqlar (yazili + test, «Mesaji kopyala») birinci,
          altinda zeif movzu / sehv.  Muellim «Yazili tapsirigi etmeyib» sətrindən gəlir - gəliş
          səbəbi bu səhifədə görünməli idi (29.09).  Gozleyen yoxsa blok cixmir.  */
      //  YENI: Xulase asagida ayrica qurulur (stuTov / stuDiq / stuVal / stuSon); diaqnostika Movzular sekmesindedir
      if (!YENI) {
        hX += vdIn ? '<div class="card tight vdet">' + vdIn + "</div>" : "";
        hX += '<div id="diagBox"></div>';
      }
      var hX0 = hX, styH = "";
      /*  Cavab terzi (db/128): telesik sehv, bilmeden duz, emin idi-sehv.
          Yalniz yeni tetbiqin gonderdiyi cavablar sayilir (n_meta).  */
      var sty = r.style || {};
      if (Number(sty.n_meta) > 0) {
        var hasty = Number(sty.hasty) || 0, gok = Number(sty.guess_ok) || 0, sw = Number(sty.sure_wrong) || 0;
        /*  Uc sifir uc abzasla izah olunurdu - ekranin ucde biri «hec ne
            yoxdur» demeye gedirdi.  Yaxsi xeber bir setre sigir; izahlar
            yalniz nisan varken lazimdir.  */
        var nMeta = Number(sty.n_meta) || 0;
        if (!hasty && !gok && !sw) {
          hX += "<h2>" + (YENI ? "Cavab xüsusiyyətləri" : "Cavab tərzi") + "</h2>" +
            '<div class="card tight"><p class="muted" style="margin:0">' +
              "Narahat edən nişan yoxdur — nə tələsik səhv, nə «bildiyini sanır»." +
            "</p></div>";
        } else if (YENI) {
          /*  YENI: qapali bolme; her reqemin yaninda «neceden» (48 - neden?), reng menali:
              qirmizi YALNIZ «bildiyini sanir» (en vacib duzelis yeri), telesik - narinci,
              «bilmeden duz» pis deyil - neytral.  */
          function sr(cls, n, ad, izah) {
            return '<div class="srow' + (n ? cls : "") + '"><b>' + n + "</b><div>" + ad +
              ' <span class="of">' + nMeta + " sualdan</span><i>" + izah + "</i></div></div>";
          }
          //  30.10 (audit): «Öyrənmə tərzi / bildiyini sanır» - deqiq ad: ne olub (emin olub sehv cavablayib)
          hX += '<details class="more styd"><summary>Cavab xüsusiyyətləri <span class="fn">' +
              (sw ? "əmin olub səhv cavablayıb: " + sw : (hasty ? "tələsik: " + hasty : "nişan var")) + "</span></summary>" +
            '<div class="card tight styl" style="margin-top:10px">' +
              sr(" bad", sw, "Əmin olub səhv cavablayıb", "«əminəm» deyib səhv cavab verib — yanlış öyrənilib, ən vacib düzəliş yeri") +
              sr(" mid", hasty, "Tələsik səhv", "5 saniyədən tez verilmiş səhv cavab — diqqətsizlikdir, bilik boşluğu deyil") +
              sr("", gok, "Bilmədən düz", "«Əmin deyiləm» deyib düz cavablayıb — mövzu oturmayıb") +
            "</div></details>";
        } else {
        hX += "<h2>Cavab tərzi</h2>" +
          '<div class="card tight styl">' +
            '<div class="srow' + (hasty ? " bad" : "") + '"><b>' + hasty + "</b><div>Tələsik səhv" +
              '<i>5 saniyədən tez verilmiş səhv cavab — diqqətsizlikdir, bilik boşluğu deyil</i></div></div>' +
            '<div class="srow' + (gok ? " mid" : "") + '"><b>' + gok + "</b><div>Bilmədən düz" +
              "<i>«Əmin deyiləm» deyib düz cavablayıb — mövzu oturmayıb</i></div></div>" +
            /*  «Əmin idi» tək başına anlaşılmırdı (istifadəçi soruşdu).
                Səhv siyahısındakı nişanla EYNİ ad işlənir - bir şeyin
                iki adı olmasın.  */
            '<div class="srow' + (sw ? " bad" : "") + '"><b>' + sw + "</b><div>Bildiyini sanır" +
              "<i>cavabına əmin idi, amma səhv etdi — yanlış öyrənilib, " +
              "ən vacib düzəliş yeri</i></div></div>" +
          "</div>";
        }
      }
      if (YENI) { styH = hX.slice(hX0.length); hX = hX0; }
      var vsH = "";
      if (r.topics !== null && YENI) {
        /*  YENI: valideyne gondermek TEK bolmede - Metn / Sekil karti (evvel iki ayri bolme idi,
            metn monospace idi, sekil kartinin sag yarisi bos qalirdi).  */
        var hasPC = (r.attempts || []).length >= 2;
        //  23.10: «Valideyn üçün hesabat» kartinin ACILAN hissesi (Mətnə bax) - kopyala duymesi kartin ozundedir
        vsH = '<div class="vsend">' +
            (hasPC ? '<div class="segs vsegs" id="vTabs">' + seg("m", "Mətn", VTAB) + seg("i", "Şəkil kartı", VTAB) + "</div>" : "") +
            '<div id="vp-m"' + (VTAB === "m" || !hasPC ? "" : " hidden") + ">" +
              '<textarea id="vTxt" class="veltxt" readonly rows="9"></textarea>' +
              '<p class="muted" style="margin:0">Mətni kopyalayıb WhatsApp-da valideynə göndərin.</p>' +
            "</div>" +
            (hasPC
              ? '<div id="vp-i"' + (VTAB === "i" ? "" : " hidden") + ' class="pcard">' +
                  '<canvas id="pcv" width="1080" height="1350"></canvas>' +
                  '<p class="muted" style="margin:10px 0 12px">Şəkil kimi paylaşın: valideynə WhatsApp-da, ' +
                    "ya da öz səhifənizdə. Şagirdin adı və sizin adınız üstündədir.</p>" +
                  '<div class="row" style="gap:8px">' +
                    '<button class="btn go" id="pcShare">' + ic("send") + "Paylaş</button>" +
                    '<a class="btn ghost" id="pcDl" download="bil10-netice.png" href="#">' + ic("doc") + "Şəkli yüklə</a>" +
                  '</div><div id="pcMsg"></div></div>'
              : "") +
          "</div>";
      } else
      if (r.topics !== null) {
        hX += "<h2>Valideyn üçün xülasə</h2>" +
          '<div class="card">' +
            //  Semimi/Resmi secimi cixarildi: muellim birini secib bir daha
            //  deyismirdi (UX auditi) - tek uslub, tek duyme
            '<textarea id="vTxt" class="veltxt" readonly rows="12"></textarea>' +
            '<p class="muted" style="margin:0 0 12px">Mətni kopyalayıb ' +
              "WhatsApp-da valideynə göndərin.</p>" +
            '<button class="btn go" id="vCopy">' + ic("clip") + "Kopyala</button>" +
          "</div>";
        /*  Irelileyis karti (yol xeritesi 21.3): brauzerde cekilen sekil -
            "Ayan, sentyabr: 52% -> 78%, muellim Arzu".  Muellim valideyne
            ve ya sosial sebekeye atir; sebeke sorgusu yoxdur (canvas).  */
        if ((r.attempts || []).length >= 2) {
          /*  AD DEYISDI (istifadeci tutdu): sagird 80% -> 73% dususe
              de kart «İrəliləyiş» yazirdi - reqem geriledikde bu, yalan
              olur.  «Nəticə kartı» her iki halda dogrudur.  */
          hX += "<h2>Nəticə kartı</h2>" +
            '<div class="card pcard">' +
              '<canvas id="pcv" width="1080" height="1350"></canvas>' +
              '<p class="muted" style="margin:10px 0 12px">Şəkil kimi paylaşın: valideynə WhatsApp-da, ' +
                "ya da öz səhifənizdə. Şagirdin adı və sizin adınız üstündədir.</p>" +
              '<div class="row" style="gap:8px">' +
                '<button class="btn go" id="pcShare">' + ic("send") + "Paylaş</button>" +
                '<a class="btn ghost" id="pcDl" download="bil10-netice.png" href="#">' + ic("doc") + "Şəkli yüklə</a>" +
              "</div><div id=\"pcMsg\"></div>" +
            "</div>";
        }
      }

      /*  YENI XULASE (23.10, UX: «cari veziyyet, gozleyen tapsiriq ve uygun tekrar ilk ekranda,
          valideyn hesabati yaxin»).  Yalniz movcud melumat:
            reqemler     - velSay (valideyn metni ile eyni) + trendInfo (Siqnallar ile eyni)
            Təkrar tövsiyəsi - en zeif ETIBARLI movzu (ilkin netice sonda) -> remedialGen (yalniz bu sagird)
                           + sehv defteri (kohne «Təkrar test ver», #vdF)
            Gözləyən     - loadStuPend (#/ht ile eyni menbe)
            Valideyn     - velSay cumlesi + velText (Mətnə bax / Mətni kopyala)
            Son nəticələr - r.attempts ilk 5 (Tarixçə sekmesi ile eyni setirler)  */
      if (YENI) {
        var fnm = firstName(s.full_name) || s.full_name || "";
        var tov = sweakAll.slice().sort(function (a, b) {
          return (ilkinMi(a, r) ? 1 : 0) - (ilkinMi(b, r) ? 1 : 0) || Number(a.ratio) - Number(b.ratio);
        })[0] || lowWeak[0] || null;
        var tovChk = !!tov && ilkinMi(tov, r);   //  942: esasli zeif yoxdur - az cavabli movzunu yoxlamaq
        var kH = function (icon, t, sag) { return '<div class="gkh">' + ic(icon) + "<b>" + t + "</b>" + (sag || "") + "</div>"; };
        var kY = function (t, sag) { return '<div class="ykh"><div><b>' + t + "</b></div>" + (sag || "") + "</div>"; };
        //  26.10 (son maket): «Növbəti addım» - BIR tovsiye.  Sehv defteri («N səhv düzəliş gözləyir», «Səhvlərdən
        //  təkrar test») Sehvler sekmesindedir (#btnFix ve «Test tapşır» menyusu eyni isi gorur).
        var tovH = '<section class="card yk sxtov" id="stuTov">' + kY("Növbəti addım");
        if (r.topics === null) {
          tovH += '<p class="muted gkp">Mövzu üzrə təhlil abunə ilə açılır.</p>';
        } else if (tov) {
          tovH += '<div class="sxtr"><div class="g"><p class="sxn1"><b>' + esc(tov.name) + "</b> mövzusunu " +
                (tovChk ? "əlavə yoxlayın" : "təkrar edin") + ".</p>" +
              '<span class="gkres">Mövzu üzrə nəticə: <b class="' + pvCls(pct(tov.ratio)) + '">' + pct(tov.ratio) + "%</b> · " +
                Number(tov.total) + " cavab əsasında" + (tovChk ? " · hökm üçün azdır" : "") + "</span></div>" +
            '<div class="sxb"><button type="button" class="btn go" id="vdTov">' + ic("gen") +
              (tovChk ? "5 suallıq yoxlama ver" : "5 suallıq təkrar ver") + "</button>" +
              "<s>Yalnız " + esc(fnm) + " üçün</s></div></div>" +
            (sweakAll.length > 1
              ? '<p class="muted sxm">Daha ' + (sweakAll.length - 1) + ' zəif mövzu — <a href="#" id="vdTm">Mövzular</a></p>' : "");
        } else if (tAll.length) {
          tovH += '<p class="gkok">' + ic("check") + "Zəif mövzu yoxdur — hamısı 60%-dən yuxarı.</p>";
        } else {
          tovH += '<p class="muted gkp">Şagird test işləyəndən sonra burada ən zəif mövzu görünəcək.</p>';
        }
        tovH += "</section>";
        var valH = "";
        if (r.topics !== null) {
          valH = '<details class="sxrow" id="stuVal"><summary>' + ic("person") + "<span>Valideyn üçün hesabat</span>" + ic("right", "ar") +
            '</summary><div class="sxbody"><p class="sxv" id="vSum">' + (v30.n
              ? (v30.dovr === "son 30 gün" ? "Son 30 gündə " : "Bütün dövrdə ") + v30.n + " test işləyib. Orta nəticə " + v30.avg + "%."
              : "Hələ test işləməyib.") + "</p>" +
            (!v30.n ? "" : '<div class="sxvb"><button type="button" class="btn sm go" id="vCopy">' + ic("clip") + "Mətni kopyala</button>" +
              '<button type="button" class="btn sm ghost" id="vOpen" aria-expanded="false">' + ic("doc") + "Mətnə bax</button></div>") +
            '<div id="vBox" hidden>' + vsH + "</div></div></details>";
        }
        //  Son neticeler: son 3 test (Tarixçə sekmesi ile eyni setirler), cedvel Test | Tarix | Nəticə
        var sonH = '<section class="card yk" id="stuSon">' +
          kY("Son nəticələr", at.length
            ? '<a class="gkm" href="#" id="vdTar">' + (at.length > 3 ? "Hamısına bax" : "Tarixçə") + " " + ic("right") + "</a>" : "") +
          (at.length
            ? '<div class="sxtab sn3"><div class="sxr sxh"><span>Test</span><span>Tarix</span><span>Nəticə</span></div>' +
              //  GPT 10.12: setir passiv idi (basanda hec ne olmurdu) - indi bir toxunusla hemin cehdin cavablari acilir
              at.slice(0, 3).map(function (a) {
                return '<button type="button" class="sxr sxa" data-son="' + esc(a.id) + '" aria-expanded="false" aria-controls="son-' + esc(a.id) + '">' +
                  '<span class="sxq"><b>' + esc(a.test) + "</b><i><em>" + dateAz(a.at) + " · </em>" +
                  a.score + " / " + a.max + " düz · cavablar</i></span><span class=\"sxd\">" + dateAz(a.at) + "</span><span>" + pctChip(a.percent) + "</span></button>" +
                  '<div class="sheet hide sxsheet" id="son-' + esc(a.id) + '"></div>';
              }).join("") + "</div>"
            : '<p class="muted gkp">Hələ test işləməyib.</p>') + "</section>";
        //  Gozleyen / Valideyn / Giris kodlari - acilan setirler (maket: «Gözləyən tapşırıqlar · 1 ›»)
        hX = rstatH + tovH + sonH +
          '<section class="card yk sxlist" id="stuMore">' +
            '<details class="sxrow" id="stuDiq"><summary>' + ic("clip") + '<span>Gözləyən tapşırıqlar <b id="stuPendN"></b></span>' + ic("right", "ar") +
              '</summary><div class="sxbody" id="stuPend"><p class="muted gkp">Yüklənir…</p></div></details>' +
            valH + '<div id="stuKart"></div></section>';
      }

      /* ---------------- MOVZULAR ---------------- */
      var hM = "";
      //  fenn cipleri: muellimin oz fenni secili gelir, yoxsa "Hamisi"
      var subjs = [];
      tAll.forEach(function (t) {
        if (t.subject && !subjs.some(function (x) { return x.slug === t.subject_slug; })) {
          subjs.push({ slug: t.subject_slug || t.subject, name: t.subject });
        }
      });
      var mineSub = subjs.filter(function (x) { return mySubs().indexOf(x.slug) >= 0; });
      var TSUB = (subjs.length > 1 && mineSub.length === 1) ? mineSub[0].slug : "";
      var TCAP = 8, TEXP = false;
      if (r.topics === null) {
        hM += upsell("Mövzu üzrə mənimsəmə");
      } else if (!tAll.length) {
        hM += '<div class="card pad0"><div class="empty"><div class="ic">' + ic("chart") +
             "</div><b>Hələ cavab yoxdur</b>Şagird test işlədikcə " +
             "mövzular burada yığılacaq.</div></div>";
      } else {
        hM +=           (subjs.length > 1
                ? '<div class="chips recf" id="tSub">' +
                  '<button class="chip' + (TSUB ? "" : " on") + '" data-ts="">Hamısı</button>' +
                  subjs.map(function (x) {
                    return '<button class="chip' + (TSUB === x.slug ? " on" : "") +
                      '" data-ts="' + esc(x.slug) + '">' + esc(x.name) + "</button>";
                  }).join("") + "</div>"
                : "") +
          '<div id="topicBox"></div>' +
          //  YENI: umumi «Zeif movzulardan test yig» duymesi GOTURULDU - iki fenn/sinif qarisanda xeta verirdi;
          //  hər mövzu sətrinin öz düyməsi var (sətrə basanda panel)
          //  942 (B8): az cavabli zeif («Əlavə yoxlayın», mes. diaqnostikadan 3 cavab) da duser - yoxlama testi
          (!YENI && remAll.length
            ? '<div class="spacer"></div>' +
              '<button class="btn go wide" id="btnRem">' + ic("gen") +
              (sweakAll.length ? "Zəif mövzulardan test yığ (" : "Yoxlanacaq mövzulardan test yığ (") + remAll.length + ")</button>"
            : "");
      }
      //  YENI: diaqnostika ve oyrenme terzi movzu sekilidir - Xulase qisa qalsin (23.10)
      if (YENI) hM += '<div class="spacer"></div><div id="diagBox" class="dgy"></div>' + styH;
      /*  bir sehv sualin setri - ilk 10 (rpc_student_report) ve movzu suzgecinde elave suallar (db/902) eyni markup  */
      function wAns(w) {
        if (w.chosen === undefined) return "";
        var none = !w.chosen || w.chosen === "—";
        return '<span class="wax">Yazdı: <b>' + (none ? "cavab verməyib" : qt(w.chosen)) + "</b></span>" +
          (w.correct ? ' <span class="way">Düz: <b>' + qt(w.correct) + "</b></span>" : "");
      }
      function wRow(w, hid) {
        return '<div class="wq' + (hid ? " hide" : "") + '" data-q="' + esc(w.qid || "") + '" data-tp="' + esc(w.topic || "") + '"><div class="g"><b>' +
          qt(w.body) + "</b>" +
          //  900: qrafikli sualda sekilsiz metn hec ne demir -
          //  «Hansi qrafik artandir?» sualina baxib muellim
          //  sagirdin neyi sehv etdiyini bile bilmirdi.
          fig(w.media_url) +
          (w.topic ? '<span class="wtag">' + esc(w.topic) + "</span>" : "") +
          (Number(w.hasty) > 0 ? '<span class="wtag wb-h" title="5 saniyədən tez">tələsik</span>' : "") +
          /*  «əmin idi» tək başına heç nə demirdi (istifadəçi
              soruşdu).  Şagird cavabı verəndən sonra «əminsən?»
              sualına bəli deyib, amma səhv edib — yəni mövzunu
              bildiyini SANIR.  Ən təhlükəli səhv budur, ona görə
              nişan qalır, sadəcə adı aydınlaşır.  */
          (Number(w.sure_wrong) > 0
            ? '<span class="wtag wb-s" title="Şagird «əminəm» deyib səhv cavab verib — ' +
              'yanlış öyrənilib">əmin olub səhv</span>' : "") +
          (w.explanation ? "<i>" + qt(w.explanation) + "</i>" : "") +
          //  YENI: sagirdin YAZDIGI ve DUZ cavab (db/902 - yoxdursa bos qalir)
          (YENI ? '<div class="wans" data-qid="' + esc(w.qid || "") + '">' + wAns(w) + "</div>" : "") +
          //  "1x" her setirde menasiz idi - say yalniz tekrarda
          "</div>" + (Number(w.wrong) > 1
            ? '<span class="wn">' + w.wrong + "×</span>" : "") + "</div>";
      }
      function topicRow(t) {
        var bad = Number(t.ratio) < 60;
        //  YENI: sətrə basanda ALTINDA emeliyyat paneli acilir (29.09: el isaresi gelirdi, klik bir sey etmirdi):
        //  «Bu movzudan test yig - yalniz bu sagird ucun» + (varsa) «sehvlerine bax».  Dot evezine sol cizgi.
        //  db/902 sonrasi: SEHVI OLAN HER movzuda (top-10 yox) - suzgec o movzunun butun sehv suallarini gosterir
        var hasW = YENI && weak.length > 0 && (Number(t.total) - Number(t.correct) > 0 ||
          weak.some(function (w) { return w.topic === t.name; }));
        var core = '<div class="trow' + (YENI ? " topen" : "") + (YENI && bad ? " weakrow" : "") + '"' +
          (YENI ? ' data-tp-id="' + esc(t.id || "") + '"' : "") + '><div class="g"><b>' +
          (!YENI && bad ? '<span class="wdot" title="Zəif mövzu"></span>' : "") +
          esc(t.name) + "</b>" +
          "<i>" + esc(t.subject) + " · " + t.correct + " / " + t.total +
            (ilkinMi(t, r) ? " · " + esc(ilkinSoz(t)) : "") + "</i>" +
          meter(t.ratio) + "</div>" +
          pctChip(t.ratio) + (YENI ? ic("right", "ar") : "") + "</div>";
        if (!YENI) return core;
        return core + '<div class="tpan" hidden>' +
          (t.id ? '<button type="button" class="btn sm go" data-tg="' + esc(t.id) + '">' + ic("gen") +
            "Bu mövzudan test yığ — «" + esc(firstName(s.full_name) || s.full_name) + "» üçün</button>" : "") +
          (hasW ? '<a href="#" class="tlink" data-tf="' + esc(t.name) + '">səhvlərinə bax →</a>' : "") +
          "</div>";
      }
      function drawTopics() {
        var box = $("topicBox");
        if (!box) return;
        function inSub(t) { return !TSUB || (t.subject_slug || t.subject) === TSUB; }
        //  941: az cavabli (ilkin) movzu esasli neticenin ARXASINDA - «Növbəti addım» ile eyni qayda
        var sure = tsure.filter(inSub).slice().sort(function (a, b) {
          return (ilkinMi(a, r) ? 1 : 0) - (ilkinMi(b, r) ? 1 : 0) || Number(a.ratio) - Number(b.ratio); });
        var low  = tlow.filter(inSub);
        var lowW = low.filter(function (t) { return Number(t.ratio) < 60; });   //  942 (B8)
        var lowR = low.filter(function (t) { return Number(t.ratio) >= 60; });
        var need = sure.filter(function (t) { return Number(t.ratio) < 80; });
        var good = sure.filter(function (t) { return Number(t.ratio) >= 80; });
        var vis  = TEXP ? need : need.slice(0, TCAP);
        var h2 = "";
        if (sure.length) {
          /*  Zeifden yaxsiya; yaxsi (>=80%) movzular yigilmis - muellime
              zeif olanlar lazimdir.  Uzun siyahi "Daha N" ile acilir.  */
          /*  YENI: zeif (<60) ve «tekrar lazimdir» (60-79) AYRI bolmelerdedir - evvel bir
              siyahida idi, «2» reqemi hansi setirleri saydigi bilinmirdi (29.09).  */
          var wkN = YENI ? need.filter(function (t) { return Number(t.ratio) < 60; }) : [];
          var mdN = YENI ? need.filter(function (t) { return Number(t.ratio) >= 60; }) : [];
          var mdV = TEXP ? mdN : mdN.slice(0, Math.max(3, TCAP - wkN.length));
          if (YENI && need.length) {
            h2 += (wkN.length
                    ? '<div class="tsec w">Zəif mövzular · ' + wkN.length + " <span>60%-dən aşağı</span></div>" +
                      '<div class="card pad0">' + wkN.map(topicRow).join("") + "</div>"
                    : '<div class="ok">' + ic("check") + "<span>" + (lowW.length
                        ? "6+ cavablı mövzularda zəif yoxdur."
                        : "Zəif mövzu yoxdur — hamısı 60%-dən yuxarı.") + "</span></div>") +
                  (mdN.length
                    ? '<div class="tsec">Təkrar lazımdır · ' + mdN.length + " <span>60–79%</span></div>" +
                      '<div class="card pad0">' + mdV.map(topicRow).join("") +
                      (mdN.length > mdV.length
                        ? '<button class="morebtn" id="tMore">Daha ' + (mdN.length - mdV.length) + " mövzu göstər</button>"
                        : "") + "</div>"
                    : "");
          } else
          h2 += (need.length
                  ? '<div class="card pad0">' + vis.map(topicRow).join("") +
                    (need.length > vis.length
                      ? '<button class="morebtn" id="tMore">Daha ' +
                        (need.length - vis.length) + " mövzu göstər</button>"
                      : "") + "</div>"
                  : '<div class="ok">' + ic("check") +
                    "<span>Bütün mövzular yaxşıdır (≥80%).</span></div>") +
               (good.length
                  ? '<details class="more filt" style="margin-top:10px">' +
                    "<summary>Yaxşı mövzular " +
                      '<span class="fn">' + good.length + "</span></summary>" +
                    '<div class="card pad0" style="margin-top:10px">' +
                      good.map(topicRow).join("") + "</div></details>"
                  : "");
        } else {
          h2 += '<div class="card"><p class="muted" style="margin:0">Hər mövzu üzrə ' +
            "ən azı " + minA + " cavab yığılanda etibarlı mənzərə burada görünəcək. " +
            (low.length ? "Az cavablı mövzular aşağıdakı bölmədədir." : "") + "</p></div>";
        }
        /*  942 (B8): 6-dan az cavab - «zəif» hokmu yoxdur.  60 %-den asagi olanlar ACIQ «Əlavə yoxlayın»
            bolmesindedir (faiz + cavab sayi; sagird ve valideyn eyni movzunu faizsiz gorur), qalanlar yigilmis.  */
        if (lowW.length) {
          h2 += '<div class="tsec" id="tChk">Əlavə yoxlayın · ' + lowW.length + " <span>6 cavabdan az, 60%-dən aşağı</span></div>" +
            '<div class="card pad0">' + lowW.map(topicRow).join("") + "</div>";
        }
        if (lowR.length) {
          h2 += '<details class="more filt" style="margin-top:10px">' +
            "<summary>Az məlumatlı mövzular " +
              '<span class="fn">' + lowR.length + "</span></summary>" +
            '<div class="card pad0" style="margin-top:10px">' + lowR.map(function (t) {
              return '<div class="trow"><div class="g"><b>' + esc(t.name) + "</b>" +
                "<i>" + esc(t.subject) + " · " + t.correct + " / " + t.total +
                ' · <span class="lowtag">' + Number(t.total) + " cavab əsasında</span></i></div>" +
                '<span class="pctv">' + pct(t.ratio) + "%</span></div>";
            }).join("") + "</div></details>";
        }
        box.innerHTML = h2;
        on("tMore", "click", function () { TEXP = true; drawTopics(); });
      }

      /* ---------------- SEHVLER ---------------- */
      var hS = "";
      //  133: movzu mesqi - sagird ozu isleyir, muellim yalniz gorur
      var pr = r.practice || {};
      if ((Number(pr.mastered) || 0) + (Number(pr.active) || 0) > 0) {
        hS += '<div class="card tight mkbox"><b>Mövzu məşqi</b> ' +
          '<span class="muted">şagird özü işləyir</span>' +
          '<div class="mkrow"><span class="okc"><b>' + (pr.mastered || 0) + "</b> mənimsənilib</span>" +
            "<span><b>" + (pr.active || 0) + "</b> davam edir</span>" +
            "<span><b>" + (pr.answered || 0) + "</b> cavab</span></div>" +
          (pr.items || []).map(function (it) {
            return '<div class="mkit"><span>' + esc(it.topic) + "</span><b>" +
              (it.mastered ? "✓ " : "") + it.score + "</b></div>";
          }).join("") +
          '<p class="muted" style="margin:6px 0 0">Şagird mövzunu seçir, çətinlik balına uyğunlaşır; 100 bal — mənimsənilib.</p>' +
        "</div>";
      }
      if (r.weak === null) {
        hS += upsell("Səhv edilən suallar");
      } else if (!weak.length) {
        hS += '<div class="card pad0"><div class="empty"><div class="ic">' + ic("check") +
          "</div><b>Səhv edilən sual yoxdur</b>Şagird səhv edəndə sual burada yığılır.</div></div>";
      } else {
        /* Sehv edilen suallar: HEREKET merkezi - duyme ustde, siyahi altda.
           Server en cox sehv edilen 10 suali verir (tekrar edilen birinci);
           ilk 5 acıq, qalani "Daha N" ile - sehife boyumesin. */
        var WCAP = 5;
        var mk = r.mistakes || {};
        if ((Number(mk.open) || 0) + (Number(mk.review) || 0) + (Number(mk.closed) || 0) > 0) {
          hS += '<div class="card tight mkbox"><b>Səhv dəftəri</b> ' +
            '<span class="muted">şagirdin öz məşqi</span>' +
            '<div class="mkrow"><span><b>' + (mk.open || 0) + "</b> gözləyir</span>" +
              "<span><b>" + (mk.review || 0) + "</b> təkrarda</span>" +
              '<span class="okc"><b>' + (mk.closed || 0) + "</b> bağlanıb</span></div>" +
            '<p class="muted" style="margin:6px 0 0">Səhv etdiyi sual dəftərə düşür; şagird özü məşq edir, düz cavab bir həftə sonra yoxlanır, sonra bağlanır.</p>' +
          "</div>";
        }
        hS += '<button class="btn go wide" id="btnFix">' + ic("gen") +
            "Bu səhvlərdən təkrar testi yığ (" + weak.length + " sual)</button>" +
          '<div id="fixMsg"></div>' +
          (YENI ? '<div id="wFilt"></div>' : "") +
          '<details class="more filt wrongbox" open style="margin-top:10px">' +
          (YENI
            ? "<summary>Ən çox səhv edilən suallar " + '<span class="fn" id="wCnt">' + weak.length + "</span></summary>"
            : "<summary>Səhv edilən suallar " +
              '<span class="fn">' + weak.length + "</span>" +
              '<span class="muted" style="font-weight:400;margin-left:auto">ən çox səhv edilən ' +
                weak.length + "</span></summary>") +
          '<div class="card pad0" style="margin-top:10px" id="wList">' +
          weak.map(function (w, i) { return wRow(w, i >= WCAP); }).join("") +
          (weak.length > WCAP
            ? '<button class="morebtn" id="wMore">Daha ' + (weak.length - WCAP) + " sual göstər</button>"
            : "") +
          "</div></details>";
      }

      /* ---------------- TARIXCE ---------------- */
      var hT = "";
      /* Dinamika: kohneden yeniye, her sutun bir test.  Iki sutunluq
         qrafik hec ne demir - uc testden basliyir. */
      if (at.length >= 3) {
        var bars = at.slice(0, 12).slice().reverse();
        if (YENI) {
          /*  YENI: diaqramda RAQEM, 60/80% xetleri ve ilk-son tarix var (evvel nə rəqəm, nə tarix
              idi - «kim neçə alıb» bilinmirdi).  */
          hT += '<div class="card dynw"><div class="dynb">' +
            '<div class="dyn">' +
            '<u class="dgl" style="bottom:60%"><s>60%</s></u><u class="dgl" style="bottom:80%"><s>80%</s></u>' +
            bars.map(function (a) {
              var pv = Math.round(Number(a.percent) || 0), p = Math.max(6, pv);
              var c = pv >= 80 ? "dh" : (pv >= 60 ? "dm" : "dl");
              return '<i class="' + c + '" style="height:' + p + '%" title="' + esc(a.test) + " · " + pv + '%"><em>' + pv + "</em></i>";
            }).join("") + "</div></div>" +
            '<div class="dyd"><span>' + dateAz(bars[0].at) + "</span><span>" + dateAz(bars[bars.length - 1].at) + "</span></div>" +
            '<p class="muted" style="margin:8px 0 0">Soldan sağa: köhnədən yeniyə. Yaşıl ≥80%, narıncı 60–79%, qırmızı &lt;60%.</p></div>' +
            '<div class="spacer"></div>';
        } else {
        hT += '<div class="card"><div class="dyn">' + bars.map(function (a) {
            var p = Math.max(6, Math.round(Number(a.percent) || 0));
            var c = p >= 80 ? "dh" : (p >= 60 ? "dm" : "dl");
            return '<i class="' + c + '" style="height:' + p + '%" title="' +
              esc(a.test) + " · " + pct(a.percent) + '%"></i>';
          }).join("") + "</div>" +
          '<p class="muted" style="margin:10px 0 0">Soldan sağa: köhnədən ' +
            "yeniyə. Yaşıl ≥80%, narıncı 60-79%, qırmızı &lt;60%.</p></div>" +
          '<div class="spacer"></div>';
        }
      }
      if (!at.length) {
        hT += '<div class="card pad0"><div class="empty"><div class="ic">' + ic("clock") +
             "</div><b>Hələ test işləməyib</b></div></div>";
      } else {
        //  ilk 8 test acıq, qalani "Daha N" ile - il boyu 60 test sekmeni uzatmasin
        var ACAP = 8;
        hT += '<div class="card pad0" id="atList">' + at.map(function (a, i) {
          var hid = i >= ACAP ? " hide" : "";
          //  YENI: «cavab vereqi» yazisi ikinci setre dusurdu - yerine sagda ox (acilir)
          return '<button class="trow atr' + hid + '" data-att="' + esc(a.id) + '"' + (YENI ? ' aria-expanded="false"' : "") + ">" +
            '<div class="g"><b>' + esc(a.test) + "</b>" +
            "<i>" + dateAz(a.at) + " · " + a.score + " / " + a.max +
            (YENI ? "" : ' · <span class="lnk2">cavab vərəqi</span>') + "</i></div>" +
            pctChip(a.percent) + (YENI ? ic("right", "ar") : "") + "</button>" +
            '<div class="sheet hide' + (hid ? " late" : "") + '" id="sh-' + esc(a.id) + '"></div>';
        }).join("") +
        (at.length > ACAP
          ? '<button class="morebtn" id="atMore">Daha ' + (at.length - ACAP) + " test göstər</button>"
          : "") + "</div>";
      }

      /* ---------------- sekmeler ---------------- */
      var nWeakT = tsure.filter(function (t) { return Number(t.ratio) < 60; }).length;
      function tabLbl(t, n, cls) {
        return t + (n ? ' <span class="tn' + (cls ? " " + cls : "") + '">' + n + "</span>" : "");
      }
      var asgMenu = YENI
        ? '<div class="gmenu hide" id="stuAsgMenu" role="menu">' +
            '<a role="menuitem" href="#" data-am="t">' + ic("clip") + "Hazır test — yalnız bu şagirdə</a>" +
            '<a role="menuitem" href="#" data-am="d">' + ic("chart") + "Diaqnostik test</a>" +
            (weak.length ? '<a role="menuitem" href="#" data-am="s">' + ic("gen") + "Səhvlərdən təkrar (" + weak.length + " sual)</a>" : "") +
          "</div>" : "";
      /*  26.10 (son maket): sagird profili qrup sehifesinin uslubunda - «Qruplar / qrup / Şagirdlər», ad,
          «qrup · sinif», «+ Test tapşır» (menyu) ve disli (Giriş kodları).  Iri zolaq yoxdur.  */
      var gc = GHEAD[classId] || {};
      if (YENI) {
        h += '<header class="phd gph sph" id="sHd"><div class="phd-t">' +
            '<nav class="crumb" aria-label="Yol"><button type="button" class="cback" id="btnB">' + ic("back") + "Geri</button>" +
              '<a href="#/gs" class="sCrQ">Qruplar</a>' +
              (classId ? '<span aria-hidden="true" class="sCrQ">/</span><a href="#/g/' + esc(classId) + '" id="sCrG">' + esc(gc.name || "Qrup") + "</a>" +
                '<span aria-hidden="true">/</span><a href="#/g/' + esc(classId) + '/s" id="sCrS">Şagirdlər</a>' : "") + "</nav>" +
            '<h1 id="sName">' + esc(s.full_name) + "</h1>" +
            '<p id="sMeta">' + esc(gc.name || "") + "</p></div>" +
          '<div class="phd-a"><div class="gtvw"><button type="button" class="btn go" id="btnAsgStu" aria-haspopup="true" aria-expanded="false">' +
              ic("plus") + "Test tapşır</button>" + asgMenu + "</div>" +
            '<button type="button" class="btn icon gset" id="sSet" aria-label="Giriş kodları və hesab" title="Giriş kodları və hesab">' +
              ic("gear") + "</button></div></header>";
      }
      //  YENI: sekmelerde say yoxdur (maket) - saylar sekmenin icindedir
      h += '<div class="segs stabs" id="sTabs">' +
          seg("x", "Xülasə", STAB) +
          //  kohne: «Movzular 2» = ZEIF movzu sayi (60%-den asagi) - nisan narinci, «Sehvler»den ferqlenir
          seg("m", YENI ? "Mövzular" : tabLbl("Mövzular", nWeakT, ""), STAB) +
          seg("s", YENI ? "Səhvlər" : tabLbl("Səhvlər", nSehv), STAB) +
          seg("t", YENI ? "Tarixçə" : tabLbl("Tarixçə", at.length), STAB) +
        "</div>" +
        '<div class="stab" id="tab-x"' + (STAB === "x" ? "" : " hidden") + ">" + hX + "</div>" +
        '<div class="stab" id="tab-m"' + (STAB === "m" ? "" : " hidden") + ">" + hM + "</div>" +
        '<div class="stab" id="tab-s"' + (STAB === "s" ? "" : " hidden") + ">" + hS + "</div>" +
        '<div class="stab" id="tab-t"' + (STAB === "t" ? "" : " hidden") + ">" + hT + "</div>";

      show(h);
      //  24.10 (yigcamliq): zolaq bir setirde (Geri · ad · Test tapşır), kartlar yigcam
      if (YENI) {
        setBand("");
        main.classList.add("yig"); main.classList.add("yh"); main.classList.add("gpg");
        topTitle.textContent = s.full_name || "Şagird";
        if (classId) {
          //  basliq altinda «qrup · sinif» (qrup basligi ile eyni sorgu)
          Promise.all([sb.select("classes", { select: "id,name,level_id", eq: { id: classId } }), loadLevels().catch(function () {})])
            .then(function (rr) {
              var c = (rr[0] || [])[0];
              if (!live() || !c) return;
              var lv = levelName(c.level_id);
              if ($("sCrG")) $("sCrG").textContent = c.name;
              if ($("sMeta")) $("sMeta").textContent = c.name + (lv ? " · " + lv : "");
            }).catch(function () {});
        }
        //  disli: Xulasedeki «Giriş kodları» setrini acir
        on("sSet", "click", function () {
          sTabTo("x");
          var d = document.querySelector("#stuKart details");
          if (d) { d.open = true; if (d.scrollIntoView) d.scrollIntoView({ block: "center" }); }
        });
      }
      if (YENI) { stuKart(id, classId, live); loadStuPend(id, classId, s.full_name, live); }
      loadDiag(id, classId, at.length > 0);
      drawTopics();
      var WTF = "", wExp = false;
      var DET = null, DETP = false;   /* db/902 nəticəsi; DETP - hələ yüklənir */
      /*  Mövzu suzgeci: Movzular sekmesinden «sehvlerine bax» - Sehvler sekmesinde YALNIZ o movzunun
          BUTUN sehv suallari (ilk 10 + db/902-den elave), «Filtri temizle» ile geri.  */
      function applyWF() {
        var box = $("wList");
        if (!box) return;
        Array.prototype.forEach.call(box.querySelectorAll(".wq.wx"), function (x) { x.remove(); });
        var have = {};
        Array.prototype.forEach.call(box.querySelectorAll(".wq"), function (x, i) {
          have[x.getAttribute("data-q")] = 1;
          var okr = !WTF || x.getAttribute("data-tp") === WTF;
          x.classList.toggle("hide", !(okr && (WTF || wExp || i < 5)));
        });
        if (WTF && DET) {
          //  «Daha N sual» dugmesinden EVVEL - yoxsa duymenin altinda qalirdi
          (box.querySelector("#wMore") || { insertAdjacentHTML: function (a, h) { box.insertAdjacentHTML("beforeend", h); } })
            .insertAdjacentHTML("beforebegin", DET.filter(function (w) {
              return w.topic === WTF && !have[w.qid];
            }).map(function (w) { return wRow(w, false).replace('class="wq', 'class="wq wx'); }).join(""));
        }
        var shown = WTF ? box.querySelectorAll(".wq:not(.hide)").length : weak.length;
        if ($("wCnt")) $("wCnt").textContent = shown;
        //  «hidden» atributu YETMIR: .morebtn oz display qaydasi ile onu ezir (30.09: suzgecde
        //  «Daha 5 sual göstər» gorunurdu ve basanda basqa fennlerin suallarini acirdi)
        if ($("wMore")) $("wMore").classList.toggle("hide", !!WTF);
        var fb = $("wFilt");
        if (fb) {
          fb.innerHTML = WTF
            ? '<div class="wfilt">Mövzu: <b>' + esc(WTF) + '</b><button type="button" class="btn sm ghost" id="wFiltX">Filtri təmizlə ×</button></div>' +
              (shown ? "" : '<p class="muted" style="margin:8px 0 0">' +
                (DETP ? "Suallar yüklənir…" : "Bu mövzunun səhv sualları göstərilə bilmədi.") + "</p>")
            : "";
          on("wFiltX", "click", function () { WTF = ""; applyWF(); });
        }
      }
      if (YENI) {
        on("topicBox", "click", function (e) {
          var tg = e.target.closest ? e.target.closest("[data-tg]") : null;
          if (tg) {
            //  bir mövzudan test - YALNIZ bu sagirde (remedialGen stu ile)
            var tid = tg.getAttribute("data-tg");
            var top1 = tAll.filter(function (x) { return x.id === tid; })[0];
            if (top1) remedialGen(classId, [top1], { id: id, name: s.full_name });
            return;
          }
          var a = e.target.closest ? e.target.closest("[data-tf]") : null;
          if (a) {
            e.preventDefault();
            WTF = a.getAttribute("data-tf");
            sTabTo("s"); applyWF();
            window.scrollTo({ top: 0 });
            return;
          }
          var row = e.target.closest ? e.target.closest(".trow.topen") : null;
          if (!row) return;
          var pan = row.nextElementSibling;
          if (!pan || !pan.classList.contains("tpan")) return;
          var willOpen = pan.hidden;
          Array.prototype.forEach.call(document.querySelectorAll("#topicBox .tpan"), function (x) { x.hidden = true; });
          Array.prototype.forEach.call(document.querySelectorAll("#topicBox .trow.topen"), function (x) { x.classList.remove("open"); });
          if (willOpen) { pan.hidden = false; row.classList.add("open"); }
        });
        //  Sagirdin yazdigi / duz cavab + movzu suzgeci ucun butun sehv suallar: ayri RPC (db/902) -
        //  yoxdursa (SQL islenmeyib) sessiz bos qalir, ilk 10 kohne kimi gorunur
        if (weak.length) {
          DETP = true;
          sb.rpc("rpc_student_wrong_detail", { p_student_id: id }).then(function (list) {
            DETP = false;
            if (!live()) return;
            DET = (list || []).filter(function (x) { return x && x.qid; });
            var by = {};
            DET.forEach(function (x) { by[x.qid] = x; });
            Array.prototype.forEach.call(document.querySelectorAll(".wans[data-qid]"), function (el) {
              var x = by[el.getAttribute("data-qid")];
              if (x) el.innerHTML = wAns(x);
            });
            if (WTF) applyWF();
          }).catch(function () { DETP = false; if (WTF) applyWF(); });
        }
      }
      function sTabTo(v) {
        STAB = v;
        Array.prototype.forEach.call(document.querySelectorAll("#sTabs .seg"), function (x) {
          x.classList.toggle("on", x.getAttribute("data-v") === STAB);
        });
        Array.prototype.forEach.call(document.querySelectorAll(".stab"), function (x) {
          x.hidden = x.id !== "tab-" + STAB;
        });
      }
      on("sTabs", "click", function (e) {
        var b = e.target.closest ? e.target.closest("[data-v]") : null;
        if (!b) return;
        sTabTo(b.getAttribute("data-v"));
      });
      //  «Bir baxışda» kartindaki duymeler de eyni sekmelere aparir
      on("vdT", "click", function () { sTabTo("m"); window.scrollTo({ top: 0 }); });
      on("vdS", "click", function () { sTabTo("s"); window.scrollTo({ top: 0 }); });
      //  23.10 Xulase kartlari
      on("vdTov", "click", function () { if (tov) remedialGen(classId, [tov], { id: id, name: s.full_name }); });
      on("vdTm", "click", function (e) { e.preventDefault(); sTabTo("m"); window.scrollTo({ top: 0 }); });
      on("vdTar", "click", function (e) { e.preventDefault(); sTabTo("t"); window.scrollTo({ top: 0 }); });
      on("vOpen", "click", function () {
        var bx = $("vBox"), b = $("vOpen");
        if (!bx) return;
        bx.hidden = !bx.hidden;
        b.setAttribute("aria-expanded", bx.hidden ? "false" : "true");
        b.lastChild.textContent = bx.hidden ? "Mətnə bax" : "Mətni gizlət";
      });
      on("tSub", "click", function (e) {
        var b = e.target.closest ? e.target.closest("[data-ts]") : null;
        if (!b) return;
        TSUB = b.getAttribute("data-ts"); TEXP = false;
        Array.prototype.forEach.call(document.querySelectorAll("#tSub .chip"), function (x) {
          x.classList.toggle("on", x === b);
        });
        drawTopics();
      });
      on("atMore", "click", function () {
        Array.prototype.forEach.call(document.querySelectorAll("#atList .atr.hide"), function (x) {
          x.classList.remove("hide");
        });
        $("atMore").remove();
      });
      on("wMore", "click", function () {
        wExp = true;
        Array.prototype.forEach.call(document.querySelectorAll("#wList .wq.hide"), function (x) {
          x.classList.remove("hide");
        });
        $("wMore").remove();
      });
      if ($("vTxt")) {
        $("vTxt").value = velText(VSTY, r);
        on("vSty", "click", function (e) {
          var b = e.target.closest ? e.target.closest("[data-v]") : null;
          if (!b) return;
          VSTY = b.getAttribute("data-v");
          Array.prototype.forEach.call(
            document.querySelectorAll("#vSty .seg"), function (x) {
              x.classList.toggle("on", x.getAttribute("data-v") === VSTY);
            });
          $("vTxt").value = velText(VSTY, r);
        });
        on("vCopy", "click", function () { copyText($("vTxt").value, $("vCopy")); });
        on("vTabs", "click", function (e) {
          var b = e.target.closest ? e.target.closest("[data-v]") : null;
          if (!b) return;
          VTAB = b.getAttribute("data-v");
          Array.prototype.forEach.call(document.querySelectorAll("#vTabs .seg"), function (x) {
            x.classList.toggle("on", x.getAttribute("data-v") === VTAB);
          });
          if ($("vp-m")) $("vp-m").hidden = VTAB !== "m";
          if ($("vp-i")) $("vp-i").hidden = VTAB !== "i";
        });
        if ($("pcv")) {
          var pdata = progData(r);
          drawProgCard($("pcv"), pdata);
          try { $("pcDl").href = $("pcv").toDataURL("image/png"); } catch (e) {}
          on("pcShare", "click", function () {
            var cv = $("pcv");
            if (!cv.toBlob) { $("pcMsg").innerHTML = msg("warn", "Bu brauzer paylaşmağı dəstəkləmir — «Şəkli yüklə»."); return; }
            cv.toBlob(function (blob) {
              var file;
              try { file = new File([blob], "bil10-netice.png", { type: "image/png" }); } catch (e) {}
              if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
                navigator.share({ files: [file], title: "Bil10 — irəliləyiş" }).catch(function () {});
              } else {
                $("pcMsg").innerHTML = msg("info", "Bu cihazda birbaşa paylaşma yoxdur — «Şəkli yüklə» basıb WhatsApp-a əlavə edin.");
              }
            }, "image/png");
          });
        }
      }
      //  Qrup ekranindan gelibse ora, yoxsa qrup hesabatina (canli sual:
      //  "Geri" qrupa yox, hesabata atirdi)
      on("btnB", "click", function () { goBack("#/r/" + classId); });
      //  YENI: «Test tapşır» menyu açır (hazır test / diaqnostik / səhvlərdən təkrar) - üç ayrı yerə səpələnməsin
      on("btnAsgStu", "click", function () {
        var m = $("stuAsgMenu");
        if (!YENI || !m) { nav("#/a/" + classId + "/" + id); return; }
        var acik = m.classList.contains("hide");
        m.classList.toggle("hide", !acik);
        $("btnAsgStu").setAttribute("aria-expanded", acik ? "true" : "false");
      });
      on("stuAsgMenu", "click", function (ev) {
        var a = ev.target.closest ? ev.target.closest("[data-am]") : null;
        if (!a) return;
        ev.preventDefault();
        var k = a.getAttribute("data-am"), to;
        if (k === "t") { nav("#/a/" + classId + "/" + id); return; }
        $("stuAsgMenu").classList.add("hide");
        if (k === "d") {
          sTabTo(YENI ? "m" : "x");
          var dg = document.querySelector("#diagBox details.dgmore");
          if (dg) dg.open = true;
          to = $("diagBox");
        } else { sTabTo("s"); to = $("btnFix"); }
        if (to && to.scrollIntoView) to.scrollIntoView({ block: "center" });
      });
      on("btnRem", "click", function () { remedialGen(classId, remAll, YENI ? { id: id, name: s.full_name } : null); });

      //  Sehvler uzerinde is: mehz sehv edilen suallardan ferdi test
      //  (Sehvler sekmesindeki #btnFix VE Diqqet kartindaki #vdF eyni is gorur)
      function runFix(btnId, msgId, lbl) {
        if (busy) return;
        setBusy(btnId, true, lbl);
        sb.rpc("rpc_remedial_test", { p_student_id: id, p_count: 10 })
          .then(function (res) {
            setBusy(btnId, false, lbl);
            //  msg() metni esc edir - linki ozumuz yigiriq
            $(msgId).innerHTML = '<div class="ok" style="margin-top:10px">' +
              ic("check") + "<span>" + (Number(res.count) || 0) +
              " sualdan test yığıldı və tapşırıq YALNIZ bu şagirdə verildi " +
              "— qrupun qalanı onu görmür. " +
              '<a href="#/t/' + esc(res.test_id) + '">Vərəqə bax</a></span></div>';
          })
          .catch(function (e) {
            setBusy(btnId, false, lbl);
            $(msgId).innerHTML = msg("err", fail(e));
          });
      }
      on("btnFix", "click", function () { runFix("btnFix", "fixMsg", "Bu səhvlərdən təkrar testi yığ"); });
      on("vdF", "click", function () { runFix("vdF", "vdFMsg", "Təkrar test ver"); });

      //  GPT 10.12: Xulase «Son nəticələr» - setre basanda hemin cehdin cavab vereqi yerinde acilir
      var son = $("stuSon");
      if (son) son.addEventListener("click", function (ev) {
        var b = ev.target.closest ? ev.target.closest("[data-son]") : null;
        if (!b) return;
        var id = b.getAttribute("data-son"), box = $("son-" + id);
        if (!box) return;
        if (!box.classList.contains("hide")) {
          box.classList.add("hide"); b.setAttribute("aria-expanded", "false"); return;
        }
        box.classList.remove("hide"); b.setAttribute("aria-expanded", "true");
        if (box.dataset.done) return;
        box.innerHTML = '<div class="skel" style="padding:12px 16px">Yüklənir…</div>';
        sb.rpc("rpc_attempt_sheet", { p_attempt_id: id })
          .then(function (s2) { box.dataset.done = "1"; box.innerHTML = sheetHtml(s2); })
          .catch(function (e) { box.innerHTML = '<div style="padding:10px 16px">' + msg("err", fail(e)) + "</div>"; });
      });

      //  Cavab vereqi: setre klik - acilir/baglanir, ilk aciliska yuklenir
      var atl = $("atList");
      if (atl) atl.addEventListener("click", function (ev) {
        var b = ev.target.closest ? ev.target.closest("[data-att]") : null;
        if (!b) return;
        var box = $("sh-" + b.getAttribute("data-att"));
        if (!box) return;
        if (!box.classList.contains("hide")) {
          box.classList.add("hide"); b.classList.remove("open"); b.setAttribute("aria-expanded", "false"); return;
        }
        box.classList.remove("hide"); b.classList.add("open"); b.setAttribute("aria-expanded", "true");
        if (box.dataset.done) return;
        box.innerHTML = '<div class="skel" style="padding:12px 16px">Yüklənir…</div>';
        sb.rpc("rpc_attempt_sheet", { p_attempt_id: b.getAttribute("data-att") })
          .then(function (s) {
            box.dataset.done = "1";
            box.innerHTML = sheetHtml(s);
          })
          .catch(function (e) {
            box.innerHTML = '<div style="padding:10px 16px">' +
              msg("err", fail(e)) + "</div>";
          });
      });
    }).catch(function (e) {
      if (!live()) return;
      show(msg("err", fail(e)) + '<button class="btn wide" id="btnB3">Geri</button>');
      on("btnB3", "click", function () { nav("#/r/" + classId); });
    });
  }

  /* --------------------------------------------------------- marsrut */
  /* Ekran unvanin hash hissesinde saxlanilir: sehife yenilenende muellim
     yerini itirmir, "geri" duymesi de brauzerde isleyir. */
  /* Sürətlə keçid edəndə köhnə sorğunun cavabı yeni ekranın üstünə
     yazıla bilər. Hər ekran başlayanda hansı ünvanda olduğunu yadda
     saxlayır; cavab gələndə ünvan dəyişibsə heç nə çizmir. */

  /* ================================================================
     TAPSIRIQLAR  -  muellim teste "son tarix" qoyub qrupa verir.
     Sagird panelinde bu testler "Tapsiriqlar" bolmesinde gorunur.
     ================================================================ */
  /*  ASG_PRE: sagird hesabatindan "Test tapsir" ile gelende hemin
      sagird "Kime" secimində evvelceden secilir, Geri ora qaytarir.  */
  var ASG_PRE = "";
  var ASG_FLASH = null;   // son verilen tapsiriq - bir defelik WhatsApp qutusu
  var VTAB = "m";        // valideynə göndər: m = mətn, i = şəkil kartı
  var ASG_CID = "";      // tapsiriq ekranindaki qrupun id-si (siyahi satirlari ucun)
  var HW_FLASH = "";      // ev tapsirigi yazildi - hub-da bir defelik tesdiq (YENI)
  //  217: indice gonderdik - kart bir defelik gizlenir, yoxsa «Göndər»
  //  yeniden teklif olunur ve muellim «getdimi?» deye tereddud edir
  var NXT_SENT = false;
  var PREV_HASH = "", CUR_HASH = "";   // route() doldurur
  /* ================================================================
     936: DERS MESQI (2026-11-19, pilot riy 5)

     Test kitabini evez edir: muellim «Məşq ver» deyir, dersi secir,
     sagird suallari asandan cetine bir-bir isleyir, her cavabdan sonra
     duz/sehv + izah gorur.  Test DEYIL - test siyahisina, ortalamaya,
     zeif movzulara dusmur; oz hesabati var (#/mq/<id>).
       #/a/<qrup>/m[/<sagird>]  vermek
       #/mq/<mesq>               hesabat: kim basladi / bitirdi, duz %,
                                 en cox sehv olunan suallar
     ================================================================ */
  var MQ_FLASH = "";
  function mqPct(x) { return x === null || x === undefined ? "—" : Math.round(Number(x)) + "%"; }
  function mqDue(d) { return d ? dateLongAz(String(d).slice(0, 10)).replace(/, .*$/, "") : ""; }
  function screenMesqGive(gid, pre) {
    var live = guard();
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    Promise.all([
      sb.select("classes", { select: "id,name,level_id", eq: { id: gid } }),
      sb.rpc("rpc_mesq_lessons", { p_class_id: gid }),
      sb.select("students", { select: "id,full_name", eq: { class_id: gid, is_active: true }, order: "full_name" }).catch(function () { return []; })
    ]).then(function (r) {
      if (!live()) return;
      var g = (r[0] || [])[0];
      if (!g) throw new Error("Qrup tapılmadı.");
      drawMesqGive(g, r[1] || {}, r[2] || [], pre || "");
    }).catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }
  function drawMesqGive(g, d, students, pre) {
    topTitle.textContent = g.name;
    bandHead({
      back: { id: "btnBack", label: "Geri" },
      eye: g.name,
      title: "Dərs məşqi ver",
      sub: "Test kitabının yerinə. Test deyil: suallar asandan çətinə gəlir, şagird hər cavabdan sonra düz/səhv və izahı görür."
    });
    on("btnBack", "click", function () { goBack("#/a/" + g.id); });
    var items = d.items || [];
    if (!items.length) {
      show('<div class="card"><div class="empty"><b>Bu sinif üçün hələ məşq yoxdur</b>' +
        (g.level_id ? "İlk məşqlər 5-ci sinif riyaziyyatdadır. Digər siniflər hazırlanır."
                    : "Qrupun sinfi seçilməyib — «Qrup ayarları»nda sinfi seçin, məşqlər o sinfə görə çıxacaq.") +
        "</div></div>");
      return;
    }
    var bych = [], last = null;
    items.forEach(function (x) {
      var ch = (x.chapter || "") + (d.level ? "" : (x.level ? " · " + x.level : ""));
      if (ch !== last) { bych.push({ ch: ch, l: [] }); last = ch; }
      bych[bych.length - 1].l.push(x);
    });
    var d7 = new Date(Date.now() + 7 * 864e5), z = function (n) { return (n < 10 ? "0" : "") + n; };
    var d7s = d7.getFullYear() + "-" + z(d7.getMonth() + 1) + "-" + z(d7.getDate());
    show('<div class="card mqgive">' +
        '<label>Dərs</label>' +
        '<div class="tlist' + (items.length > 7 ? " scroll" : "") + '" id="mqList">' +
          bych.map(function (b) {
            return '<div class="tgh">' + esc(b.ch) + "</div>" + b.l.map(function (x) {
              return '<div class="trw"><button type="button" class="trow" data-l="' + esc(x.id) + '">' + ic("check") +
                "<span><b>" + esc(x.name) + "</b><small>" + Number(x.n) + " sual" +
                  (Number(x.given) ? " · bu qrupa verilib" : "") + "</small></span></button></div>";
            }).join("");
          }).join("") + "</div>" +
        (students.length
          ? '<label for="mqWho">Kimə</label><select id="mqWho"><option value="">Bütün qrup (' + students.length + " şagird)</option>" +
            students.map(function (st) {
              return '<option value="' + esc(st.id) + '"' + (st.id === pre ? " selected" : "") + ">yalnız " + esc(st.full_name || "") + "</option>";
            }).join("") + "</select>"
          : "") +
        '<label for="mqDate">Son tarix</label>' +
        '<div class="dfld"><span id="mqDateTxt"></span>' + ic("cal") +
          '<input type="date" id="mqDate" value="' + d7s + '" aria-describedby="mqDateTxt"></div>' +
        '<p class="muted" style="margin:8px 0 14px">Şagird məşqi istədiyi vaxt davam etdirə bilər; son tarixdən sonra da açıq qalır. ' +
          "Bu, test deyil — nəticəsi orta bala və zəif mövzulara düşmür.</p>" +
        '<div id="mqErr"></div>' +
        '<button class="btn go" id="btnMqGive" disabled>' + ic("plus") + "Məşqi ver</button>" +
      "</div>");
    var cur = "";
    on("mqList", "click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-l]") : null;
      if (!b) return;
      cur = b.getAttribute("data-l");
      Array.prototype.forEach.call(document.querySelectorAll("#mqList .trow"), function (x) { x.classList.toggle("on", x === b); });
      $("btnMqGive").disabled = false;
      $("mqErr").innerHTML = "";
    });
    function dShow() {
      var v = ($("mqDate") || {}).value;
      $("mqDateTxt").textContent = v ? dateLongAz(v) : "Seçilməyib — açıq qalır";
    }
    dShow();
    on("mqDate", "input", dShow);
    on("mqDate", "change", dShow);
    on("mqDate", "click", function () { try { if ($("mqDate").showPicker) $("mqDate").showPicker(); } catch (e) {} });
    on("btnMqGive", "click", function () {
      if (busy) return;
      if (!cur) { $("mqErr").innerHTML = msg("warn", "Əvvəl dərsi seçin."); return; }
      setBusy("btnMqGive", true, "Məşqi ver");
      sb.rpc("rpc_mesq_assign", {
        p_class_id: g.id, p_topic_id: cur,
        p_student_id: ($("mqWho") || {}).value || null,
        p_due: ($("mqDate") || {}).value || null
      }).then(function (r) {
        busy = false;
        MQ_FLASH = "Dərs məşqi verildi — " + (Number(r.n) || 0) + " sual. Şagird öz ekranında «Dərs məşqi» bölməsində görür.";
        nav("#/mq/" + r.id);
      }).catch(function (e) {
        setBusy("btnMqGive", false, "Məşqi ver");
        $("btnMqGive").innerHTML = ic("plus") + "Məşqi ver";
        $("mqErr").innerHTML = msg("err", fail(e));
      });
    });
  }

  //  Qrupun «Tapşırıqlar» sekmesinde: verilmis mesqler (bos olanda bolme yoxdur)
  function mesqListInto(gid) {
    var box = $("mqBox");
    if (!box) return;
    sb.rpc("rpc_mesq_list", { p_class_id: gid }).then(function (l) {
      if (!$("mqBox")) return;
      l = l || [];
      if (!l.length) { box.innerHTML = ""; return; }
      box.innerHTML = "<h2>Dərs məşqləri</h2>" +
        '<div class="card pad0 mqlist">' + l.map(function (x) {
          var tg = Number(x.targets) || 0;
          return '<a class="mqr" href="#/mq/' + esc(x.id) + '"><span class="b"><b>' + esc(x.lesson) + "</b><i>" +
            [x.student ? "yalnız " + esc(x.student) : "bütün qrup",
             x.due ? "son tarix " + esc(mqDue(x.due)) : "",
             (Number(x.finished) || 0) + " / " + tg + " bitirib",
             x.pct !== null && x.pct !== undefined ? "düz " + mqPct(x.pct) : ""].filter(Boolean).join(" · ") +
            "</i></span>" + ic("right") + "</a>";
        }).join("") + "</div>" + '<div class="spacer"></div>';
    }).catch(function () { if ($("mqBox")) $("mqBox").innerHTML = ""; });
  }

  function screenMesqReport(id) {
    var live = guard();
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_mesq_report", { p_id: id }).then(function (d) {
      if (!live()) return;
      drawMesqReport(d || {});
    }).catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }
  function drawMesqReport(d) {
    var s = d.summary || {}, n = Number(s.n) || 0, st = d.students || [], hard = d.hard || [];
    topTitle.textContent = d.lesson || "Məşq";
    bandHead({
      back: { id: "btnBack", label: "Geri" },
      eye: (d.class || "") + " · Dərs məşqi",
      title: d.lesson || "Məşq",
      sub: esc([d.chapter, n + " sual", d.student ? "yalnız " + d.student : "bütün qrup",
                d.due ? "son tarix " + mqDue(d.due) : ""].filter(Boolean).join(" · "))
    });
    on("btnBack", "click", function () { goBack("#/a/" + d.class_id); });
    var fl = MQ_FLASH; MQ_FLASH = "";
    show((fl ? msg("ok", esc(fl)) : "") +
      '<div class="card mqsum">' +
        '<div><b id="mqStarted">' + (Number(s.started) || 0) + " / " + (Number(s.targets) || 0) + "</b><span>başlayıb</span></div>" +
        '<div><b id="mqFinished">' + (Number(s.finished) || 0) + "</b><span>bitirib</span></div>" +
        '<div><b id="mqPct">' + mqPct(s.pct) + "</b><span>düz cavab</span></div>" +
      "</div>" +
      "<h2>Şagirdlər</h2>" +
      '<div class="card pad0 mqst" id="mqStu">' + (st.length ? st.map(function (x) {
        var a = Number(x.answered) || 0, ok = Number(x.correct) || 0;
        var done = n > 0 && a >= n;
        return '<a class="mqr" href="#/s/' + esc(x.id) + "/" + esc(d.class_id) + '"><span class="b"><b>' + esc(x.name) + "</b>" +
          (a ? "<i>" + a + " / " + n + " sual" + (done ? " · bitirib ✓" : "") + "</i>"
             : '<i class="mq0">hələ başlamayıb</i>') + "</span>" +
          '<span class="p">' + (a ? Math.round(ok * 100 / a) + "%" : "—") + "</span>" + ic("right") + "</a>";
      }).join("") : '<div class="empty"><b>Qrupda şagird yoxdur</b></div>') + "</div>" +
      "<h2>Ən çox səhv olunan suallar</h2>" +
      '<div class="card pad0" id="mqHard">' + (hard.length ? hard.map(function (h) {
        return '<div class="mqh"><span class="no">№ ' + Number(h.no) + "</span><span class=\"b\">" + qt(h.body || "") + "</span>" +
          '<span class="w">' + Number(h.wrong) + " / " + Number(h.answered) + " səhv</span></div>";
      }).join("") : '<div class="empty"><b>Hələ səhv yoxdur</b>Şagirdlər işlədikcə burada çətin suallar görünəcək.</div>') + "</div>" +
      '<div class="spacer"></div>' +
      '<details class="fold pmore" id="mqMore"><summary><span><b>Digər əməliyyatlar</b><i>dərs məşqini sil</i></span>' + ic("right", "ar") + "</summary>" +
        '<div style="padding:12px 0"><button class="btn ghost" id="btnMqDel">' + ic("x") + "Məşqi sil</button>" +
        '<p class="muted" style="margin:8px 0 0">Şagirdlərin siyahısından çıxır, cavabları da silinir.</p></div></details>');
    on("btnMqDel", "click", function () {
      if (busy || !confirm("Məşq silinsin? Şagirdlərin cavabları da silinəcək.")) return;
      setBusy("btnMqDel", true);
      sb.rpc("rpc_mesq_del", { p_id: d.id }).then(function () { busy = false; nav("#/a/" + d.class_id); })
        .catch(function (e) { busy = false; $("btnMqDel").disabled = false; alert(fail(e)); });
    });
  }

  //  Cavab vereqi (rpc_attempt_sheet) - sagird kartinda ve tapsiriq neticelerinde eyni gorunus
  function sheetHtml(s) {
    return (s.items || []).map(function (q) {
      return '<div class="shq">' +
        "<b>" + q.ord + ". " + qt(q.body) + "</b>" + fig(q.media_url) +
        '<div class="sa">' +
          '<span class="' + (q.ok ? "sc" : "sw") + '">Cavabı: ' +
            esc(q.chosen) + "</span>" +
          (q.ok ? "" : '<span class="sc">Düzü: ' + esc(q.correct) + "</span>") +
        "</div>" +
        (!q.ok && q.explanation
          ? '<i class="sex">' + qt(q.explanation) + "</i>" : "") +
      "</div>";
    }).join("");
  }

  /*  951 (GPT 08.12, 1-ci bend): TAPSIRIQ NETICELERI - bir yerden.  Evvel tapsiriq setrinde
      yalniz «N/M bitirib · orta X%» var idi, adi vereqe aparirdi - kim ne aldi, kim islemedi
      ucun her sagirdin profilini ayrica acmaq lazim idi.  #/ar/<tapsiriq id-leri, vergulle>:
      hedefli tapsiriqda eyni testin ferdi setirleri birlikde.  Alicilar serverden (yalniz
      tapsiriq verilenler), netice ILK cehddir (orta da ilk cehddir - 942), islemeyene faiz
      yazilmir.  Setir acilir - cavab vereqi; cehd bir neçedirse cehdi secmek olur.  */
  var AR_HAL = { bitirib: "Bitirib", davam: "Başlayıb, bitirməyib", baslamayib: "Hələ başlamayıb", kecib: "Etmədi — vaxt bitdi" };
  function nthAz(n) { return n + "-" + (frSayAz(n)) + " cəhd"; }
  function frSayAz(n) {
    var t = n % 100, b = n % 10;
    if (t === 20 || t === 50) return "ci";
    if (t === 40 || t === 60 || t === 90) return "cı";
    if (t === 70 || t === 80) return "ci";
    if (t === 30) return "cu";
    if (t === 10) return "cu";
    return { 1: "ci", 2: "ci", 3: "cü", 4: "cü", 5: "ci", 6: "cı", 7: "ci", 8: "ci", 9: "cu", 0: "cu" }[b];
  }
  function screenAsgResults(ids) {
    var live = guard();
    topTitle.textContent = "Tapşırığın nəticələri";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_assignment_results", { p_ids: ids.split(",") }).then(function (d) {
      if (!live()) return;
      drawAsgResults(d || {});
    }).catch(function (e) {
      if (!live()) return;
      show(msg("err", fail(e)) + '<button class="btn wide" id="btnArBack">Geri</button>');
      on("btnArBack", "click", function () { goBack("#/gs"); });
    });
  }
  function drawAsgResults(d) {
    var st = d.students || [], n = Number(d.questions) || 0;
    var tgt = Number(d.targets) || 0, done = Number(d.done) || 0;
    var nStart = st.filter(function (x) { return x.hal === "davam"; }).length;
    var many = st.some(function (x) { return Number(x.attempts) > 1; });
    topTitle.textContent = d.title || "Tapşırıq";
    bandHead({
      back: { id: "btnBack", label: "Tapşırıqlar" },
      eye: (d.class || "") + " · Tapşırığın nəticələri",
      title: d.title || "Tapşırıq",
      sub: esc([d.subject, n + " sual", d.group ? "bütün qrup" : (tgt === 1 && st[0] ? "yalnız " + st[0].name : tgt + " şagirdə"),
                d.closes_at ? "son tarix " + dateAz(d.closes_at) : "", d.open ? "" : "bağlı"].filter(Boolean).join(" · "))
    });
    on("btnBack", "click", function () { goBack("#/a/" + d.class_id); });
    show('<div class="card mqsum" id="arSum">' +
        '<div><b id="arDone">' + done + " / " + tgt + "</b><span>bitirib</span></div>" +
        '<div><b id="arStarted">' + nStart + "</b><span>başlayıb, bitirməyib</span></div>" +
        '<div><b id="arAvg">' + (d.avg != null ? pct(d.avg) + "%" : "—") + "</b><span>orta nəticə</span></div>" +
      "</div>" +
      (many ? '<p class="muted arnote">Faiz — şagirdin 1-ci cəhdi (orta da belə hesablanır). Təkrar cəhdlər sətrin içindədir.</p>' : "") +
      //  GPT 10.12: «Testin vərəqinə bax» sehifenin EN ASAGISINDA idi - muellim butun variantlari ve izahlari
      //  tapa bilmirdi.  Indi yuxarida, adi ile; vereq suallar ACIQ acilir.
      '<a class="btn ghost wide arq" id="arPaper" href="#/t/' + esc(d.test_id) + '">' + ic("doc") + "Suallar və bütün variantlar</a>" +
      "<h2>Şagirdlər</h2>" +
      '<div class="card pad0" id="arList">' + (st.length ? st.map(function (x) {
        var ok = x.hal === "bitirib";
        var line = ok
          ? (Number(x.correct) || 0) + " / " + n + " düz · " + dateAz(x.finished_at) +
            (Number(x.attempts) > 1 ? " · " + Number(x.attempts) + " cəhd, ən yaxşısı " + pct(x.best) + "%" : "")
          : AR_HAL[x.hal] || "";
        var who = "<b>" + esc(x.name) + (x.active === false ? ' <span class="arx">(qrupdan çıxıb)</span>' : "") + "</b>";
        if (!ok) {
          return '<div class="trow arr" data-hal="' + esc(x.hal) + '"><div class="g">' + who +
            '<i class="' + (x.hal === "baslamayib" || x.hal === "kecib" ? "ar0" : "") + '">' + esc(line) + "</i></div>" +
            '<span class="pctv none">—</span></div>';
        }
        return '<button class="trow atr arr" data-hal="bitirib" data-att="' + esc(x.attempt_id) + '" data-sid="' + esc(x.id) +
            '" aria-expanded="false"><div class="g">' + who + "<i>" + esc(line) + "</i></div>" +
            pctChip(x.percent) + ic("right", "ar") + "</button>" +
          '<div class="sheet hide" id="arsh-' + esc(x.id) + '"></div>';
      }).join("") : '<div class="empty"><b>Bu tapşırığın alıcısı yoxdur</b>Qrupda aktiv şagird yoxdur.</div>') + "</div>");
    on("arPaper", "click", function () { PQOPEN = d.test_id; });
    var list = $("arList");
    function loadSheet(box, att) {
      box.querySelector(".arsheet").innerHTML = '<div class="skel" style="padding:12px 16px">Yüklənir…</div>';
      sb.rpc("rpc_attempt_sheet", { p_attempt_id: att }).then(function (s) {
        box.querySelector(".arsheet").innerHTML = sheetHtml(s);
      }).catch(function (e) {
        box.querySelector(".arsheet").innerHTML = '<div style="padding:10px 16px">' + msg("err", fail(e)) + "</div>";
      });
    }
    if (list) list.addEventListener("click", function (ev) {
      var c = ev.target.closest ? ev.target.closest("[data-arc]") : null;
      if (c) {
        var bx = c.closest(".sheet");
        Array.prototype.forEach.call(bx.querySelectorAll("[data-arc]"), function (y) {
          y.classList.toggle("on", y === c); y.setAttribute("aria-pressed", y === c ? "true" : "false");
        });
        loadSheet(bx, c.getAttribute("data-arc"));
        return;
      }
      var b = ev.target.closest ? ev.target.closest("button[data-att]") : null;
      if (!b) return;
      var sid = b.getAttribute("data-sid");
      var box = $("arsh-" + sid);
      if (!box) return;
      if (!box.classList.contains("hide")) {
        box.classList.add("hide"); b.classList.remove("open"); b.setAttribute("aria-expanded", "false"); return;
      }
      box.classList.remove("hide"); b.classList.add("open"); b.setAttribute("aria-expanded", "true");
      if (box.dataset.done) return;
      box.dataset.done = "1";
      var x = st.filter(function (y) { return y.id === sid; })[0] || {};
      var all = x.all || [];
      box.innerHTML = (all.length > 1
          ? '<div class="arcs" role="group" aria-label="Cəhd">' + all.map(function (a, i) {
              return '<button class="arc' + (i === 0 ? " on" : "") + '" data-arc="' + esc(a.id) + '" aria-pressed="' + (i === 0) + '">' +
                nthAz(i + 1) + " · " + pct(a.pct) + "%</button>";
            }).join("") + "</div>"
          : "") +
        '<div class="arsheet"></div>' +
        '<a class="arstu" href="#/s/' + esc(sid) + "/" + esc(d.class_id) + '">Şagirdin hesabatı ' + ic("right") + "</a>";
      loadSheet(box, b.getAttribute("data-att"));
    });
  }

  function screenAssign(gid, sid) {
    var live = guard();
    /*  YENI: «Tapşırıqlar» = BAXIS (verilmis tapsiriqlar) + iki dugme.  Vermek
        ayri sehifelerdedir: #/a/<qrup>/t (test ver), #/a/<qrup>/h (ev tapsirigi
        yaz).  Sagird hesabatindan gelende (#/a/<qrup>/<sagird>) birbasa «test
        ver», sagirdle.  Tapsiriq indice verilibse - tesdiq ustdedir, yene baxis.  */
    var view = "*";
    if (YENI) {
      view = (sid === "t" || sid === "h") ? sid : (sid ? "t" : "");
      if (sid === "t" || sid === "h") sid = "";
      if (ASG_FLASH) view = "";
    }
    ASG_PRE = sid || "";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    Promise.all([
      sb.select("classes", { select: "id,name,level_id", eq: { id: gid } }),
      sb.rpc("rpc_class_assignments", { p_class_id: gid }),
      loadLevels(),
      //  "kime" secimi ucun qrupun aktiv sagirdleri
      sb.select("students", {
        select: "id,full_name",
        eq: { class_id: gid, is_active: true },
        order: "full_name"
      }).catch(function () { return []; }),
      //  191: metnle ev tapsirigi (kohne bazada yoxdursa bolme bos gelir)
      sb.rpc("rpc_homework_list", { p_class_id: gid }).catch(function () { return null; })
    ]).then(function (res) {
      if (!live()) return;
      var rows = res[0];
      if (!rows || !rows.length) throw new Error("Qrup tapılmadı.");
      drawAssign(rows[0], res[1] || {}, res[3] || [], res[4], view);
      if (ASG_PRE && view !== "") {
        var pk = $("pick");
        if (pk && pk.scrollIntoView) pk.scrollIntoView({ block: "start" });
      }
    }).catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }

  function drawAssign(g, d, students, hw, view) {
    topTitle.textContent = g.name;
    //  Y: yeni gorunus (baxis / test ver / ev tapsirigi yaz ayri ekranlar); kohnede hamisi bir yerde
    var Y = YENI && view !== "*";
    ASG_CID = g.id;
    var items = d.items || [];
    var free  = d.free_practice !== false;
    //  191: metnle ev tapsirigi.  hw === null -> server bilmir (kohne baza),
    //  bolme cixmir; [] -> hele yazilmayib.
    var hwOn = hw !== null && hw !== undefined;

    bandHead({
      back: { id: "btnBack", label: ASG_PRE ? "Şagird hesabatı" : (Y && view ? "Geri" : backLabel(g.name)) },
      //  23.10: baxis ekrani qrupun sekmesidir - zolaqda qrupun adi, bolmeni sekme deyir
      eye: Y && !view ? "Qrup" : g.name,
      title: Y && view === "t" ? "Test ver" : (Y && view === "h" ? "Ev tapşırığı yaz" : (Y ? g.name : "Tapşırıqlar")),
      sub: Y && view === "t" ? "Hazır testi seçin, kimə və nə vaxta qədər — şagirdin siyahısına düşür."
         : (Y && view === "h" ? "Şagird siyahısında görür, «etdim» deyir; valideyn də görür."
            : "Şagird tapşırığı öz siyahısında görür; son tarix keçəndə bağlanır.")
    });
    /*  Tapsiriq VERILENDEN SONRA (YENI): tesdiq en basda tam oxunur, altinda
        verilmis tapsiriqlar (son 3), hazir test secimi ise baglı «Yeni
        tapşırıq ver» qutusundadir.  Evvel hamisi eyni anda acilirdi -
        muellim «dağınıq» dedi.  Adi girisde (tesdiq yoxdur) secim aciqdir.  */
    var pickHtml =
      /*  GPT 16.12: iki yol yuxarida - «Yeni test hazırla» (generator -> vereq, qrup secili) ve «Hazır test seç»
          (asagidaki siyahi).  Evvel «Yeni test yığ» siyahi ve formanin ALTINDA idi.  */
      '<div class="card tvch" id="tvChoice">' +
        '<button type="button" class="btn go" id="btnGenHere">' + ic("gen") + "Yeni test hazırla</button>" +
        '<button type="button" class="btn" id="btnPickHere">' + ic("doc") + "Hazır test seç</button>" +
        '<p class="muted">Yeni test: mövzu və sual sayını seçirsiniz, suallara baxıb həmin yerdə verirsiniz. ' +
          "Hazır test: aşağıdakı siyahıdan seçin.</p>" +
      "</div>" +
      /*  "Yeni tapsiriq" yeni test yaratmaq kimi oxunurdu (canli sual).
          Burada hazir test secilib qrupa verilir - basliq ve bir cumle
          bunu deyir.  Y-de basliq zolaqdadir.  */
      (Y ? "" : "<h2>" + (YENI ? "Hazır testi ver" : "Hazır testi tapşır") + "</h2>" +
        '<p class="muted" style="margin:-6px 0 10px">Hazır testi seçin, kimə və nə vaxta ' +
          "qədər — şagirdin siyahısına düşür. Eyni test bir neçə qrupa verilə bilər.</p>") +
      '<details class="more tkind"><summary>Hansı test nə vaxt?</summary>' +
        '<ul class="muted">' +
          "<li><b>Hazır test və öz testiniz</b> — bu ekran: seçin, tapşırın.</li>" +
          "<li><b>Ev tapşırığı</b> — dərs planında mövzunu «Keçildi» edəndə sistem özü təklif edir.</li>" +
          "<li><b>Diaqnostik test</b> — yeni şagird nəyi bilmir: şagirdin hesabatında.</li>" +
          "<li><b>Səhvlərdən təkrar</b> — şagirdin öz səhvlərindən: şagirdin hesabatında.</li>" +
          "<li><b>Dərs məşqi</b> — test kitabının yerinə: «Məşq ver». Şagird hər cavabdan sonra düzünü görür; nəticəsi orta bala düşmür.</li>" +
        "</ul></details>" +
      '<div id="pick" class="card"><div class="skel">Testlər yüklənir…</div></div>' +
      '<div class="spacer"></div>';
    var flashHtml = ASG_FLASH
      ? '<div id="asgFlash">' + asgShareBox(ASG_FLASH.title, ASG_FLASH.closes, ASG_FLASH.who) + "</div>" : "";
    var listHtml =
      "<h2>Verilmiş tapşırıqlar</h2>" +
      (YENI ? "" : flashHtml) +
      '<div class="segs asgf" id="asgTabs"></div>' +
      '<div id="asgList" class="card pad0"></div>' +
      '<div class="spacer"></div>';
    var restHtml =
      /*  191: metnle ev tapsirigi.  Repetitor her dersden sonra «bunu oxu,
          bunu tekrarla» deyir - bura yazir, sagird siyahisinda gorur,
          «etdim» deyir, valideyn de gorur.  Test deyil - sadece metn.  */
      (hwOn
        ? "<h2>Ev tapşırığı — mətnlə</h2>" +
          '<p class="muted" style="margin:-6px 0 10px">«12-ci paraqrafı oxu», «vurma cədvəlini ' +
            "təkrarla» — şagird siyahısında görür, «etdim» deyir; valideyn də görür.</p>" +
          '<div class="card tight" id="hwForm">' +
            '<label for="hwText">Tapşırıq</label>' +
            '<textarea id="hwText" rows="2" maxlength="500" ' +
              'placeholder="Məs.: 12-ci paraqrafı oxu, çalışma 3–5-i dəftərdə həll et"></textarea>' +
            '<div class="fieldrow" style="margin-top:10px">' +
              '<div><label for="hwWho">Kimə</label><select id="hwWho">' +
                '<option value="">Bütün qrup</option>' +
                students.map(function (st) {
                  return '<option value="' + esc(st.id) + '">' + esc(st.full_name) + "</option>";
                }).join("") + "</select></div>" +
              '<div style="flex:0 0 150px"><label for="hwDue">Son tarix</label>' +
                '<input type="date" id="hwDue"></div>' +
            "</div>" +
            '<div id="hwErr"></div>' +
            '<button class="btn go" id="btnHwAdd" style="margin-top:10px">' + ic("plus") +
              "Ev tapşırığı yaz</button>" +
          "</div>" +
          '<div id="hwList" class="card pad0" style="margin-top:10px"></div>' +
          '<div class="spacer"></div>'
        : "") +
      /*  Ayar isin ozu deyil - ekranin altinda durur.  04.10: serbest mesq gizli - ayar da gizlidir.  */
      '<div class="card tight' + (SERBEST_AYAR ? "" : " hide") + '">' +
        '<div class="swrap"><label class="switch" for="fp">' +
          '<input type="checkbox" id="fp"' + (free ? " checked" : "") + ">" +
          '<span class="track"><i></i></span>' +
          "<span><b>Sərbəst məşq</b>" +
            '<span class="muted">Açıqdırsa şagird hazır bankın digər testlərini də ' +
              "istədiyi vaxt işləyə bilər. Bağlasanız yalnız verdiyiniz " +
              "tapşırıqları görər.</span></span></label>" +
        '<div id="fpErr"></div></div>' +
      "</div>";
    /*  Y: ev tapsirigi FORMASI ve SIYAHISI ayri; sərbəst məşq qrup ayarlarına köçdü */
    var hwFormHtml = hwOn
      ? '<div class="card tight" id="hwForm">' +
          '<label for="hwText">Tapşırıq</label>' +
          '<textarea id="hwText" rows="3" maxlength="500" ' +
            'placeholder="Məs.: 12-ci paraqrafı oxu, çalışma 3–5-i dəftərdə həll et"></textarea>' +
          '<div class="fieldrow" style="margin-top:10px">' +
            '<div><label for="hwWho">Kimə</label><select id="hwWho">' +
              '<option value="">Bütün qrup</option>' +
              students.map(function (st) {
                return '<option value="' + esc(st.id) + '">' + esc(st.full_name) + "</option>";
              }).join("") + "</select></div>" +
            '<div style="flex:0 0 150px"><label for="hwDue">Son tarix</label>' +
              '<input type="date" id="hwDue"></div>' +
          "</div>" +
          '<div id="hwErr"></div>' +
          '<button class="btn go" id="btnHwAdd" style="margin-top:10px">' + ic("plus") +
            "Ev tapşırığı yaz</button>" +
        "</div>"
      : msg("warn", "Ev tapşırığı bu bazada hələ yoxdur.");
    var hwListHtml = hwOn
      ? "<h2>Yazılı tapşırıqlar</h2>" +
        '<div id="hwErr"></div><div id="hwList" class="card pad0"></div><div class="spacer"></div>'
      : "";
    var actHtml = '<div class="asgact"><button class="btn go" id="btnAsgT">' + ic("clip") + "Test ver</button>" +
      (hwOn ? '<button class="btn" id="btnAsgH">' + ic("pen") + "Ev tapşırığı yaz</button>" : "") +
      //  936: ders mesqi - test kitabinin yerine
      '<button class="btn' + mesqGizli(g.id) + '" id="btnAsgM">' + ic("doc") + "Məşq ver</button>" + "</div>" +
      '<div class="spacer"></div>';
    var hwFlashHtml = HW_FLASH ? msg("ok", HW_FLASH) + '<div class="spacer"></div>' : "";
    HW_FLASH = "";
    if (Y && view === "t") {
      //  sagird hesabatindan gelende «Novbeti test hazirdir» (yalniz o sagird ucun) burada durur
      show((ASG_PRE ? '<div id="nextBox"></div>' : "") + pickHtml);
    } else if (Y && view === "h") {
      show(hwFormHtml);
    } else if (Y) {
      show(flashHtml + hwFlashHtml + actHtml + '<div id="nextBox"></div>' + listHtml + '<div id="mqBox"></div>' + hwListHtml);
      gTabsMount(g.id, "a");
      mesqListInto(g.id);
    } else {
      show('<div id="nextBox"></div>' + pickHtml + listHtml + restHtml);
    }

    var flash = ASG_FLASH;
    ASG_FLASH = null;
    bindWaCopy($("asgFlash"));
    if ($("nextBox")) nextTestCard(g, items, students);
    on("btnAsgT", "click", function () { nav("#/a/" + g.id + "/t"); });
    on("btnAsgH", "click", function () { nav("#/a/" + g.id + "/h"); });
    on("btnAsgM", "click", function () { nav("#/a/" + g.id + "/m"); });
    //  Qutu ekranın altında qalırdı - muellim xeber vermeden cixirdi
    if (flash && !YENI && $("asgFlash") && $("asgFlash").scrollIntoView) {
      setTimeout(function () {
        var el = $("asgFlash");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 250);
    }
    on("btnBack", "click", function () {
      //  sagird kartindan gelmisikse ora - amma yigindan cixaraq, yoxsa
      //  kartin oz «geri»si yeniden bura qaytarar (dovr)
      if (ASG_PRE && view !== "") { goTo("#/s/" + ASG_PRE + "/" + g.id); return; }
      if (Y && view) { goBack("#/a/" + g.id); return; }
      goBack("#/g/" + g.id);
    });

    //  191: ev tapsirigi siyahisi ve yazma
    function hwDate(d) {
      if (!d) return "";
      var p = String(d).split("-");
      return p.length === 3 ? p[2] + "." + p[1] : String(d);
    }
    function drawHw(list) {
      var box = $("hwList");
      if (!box) return;
      list = list || [];
      if (!list.length) {
        box.innerHTML = '<div class="empty"><b>Hələ tapşırıq yazılmayıb</b>' +
          (Y ? "«Ev tapşırığı yaz» ilə əlavə edin — şagird dərhal görür." : "Yuxarıda yazın — şagird dərhal görür.") + "</div>";
        return;
      }
      box.innerHTML = list.map(function (x) {
        var done = Number(x.done) || 0, tot = Number(x.total) || 0;
        var names = (x.done_names || []).slice(0, 4).map(esc).join(", ");
        return '<div class="hwrow" data-hwid="' + esc(x.id) + '">' +
          '<div class="b"><b>' + esc(x.body) + "</b><i>" +
            [HAL[x.hal] ? '<span class="hal ' + esc(x.hal) + '">' + HAL[x.hal] + "</span>" : "",   //  942 (B7 qayda 6)
             x.student ? "yalnız " + esc(x.student) : "bütün qrup",
             x.due ? "son tarix " + esc(hwDate(x.due)) : "",
             tot ? (done + " / " + tot + " etdi" + (names ? " — " + names : "")) : ""]
              .filter(Boolean).join(" · ") + "</i></div>" +
          '<button class="btn sm ghost icon" data-hwdel="' + esc(x.id) +
            '" title="Sil" aria-label="Tapşırığı sil">' + ic("x") + "</button>" +
        "</div>";
      }).join("");
      Array.prototype.forEach.call(box.querySelectorAll("[data-hwdel]"), function (b) {
        b.addEventListener("click", function () {
          if (!confirm("Bu tapşırıq silinsin? Şagirdin siyahısından da çıxacaq.")) return;
          b.disabled = true;
          sb.rpc("rpc_homework_del", { p_id: b.getAttribute("data-hwdel") })
            .then(function () { return sb.rpc("rpc_homework_list", { p_class_id: g.id }); })
            .then(drawHw)
            .catch(function (e) { b.disabled = false; $("hwErr").innerHTML = msg("err", fail(e)); });
        });
      });
    }
    if (hwOn) drawHw(hw);
    on("btnHwAdd", "click", function () {
      var t = ($("hwText").value || "").trim();
      $("hwErr").innerHTML = "";
      if (!t) { $("hwErr").innerHTML = msg("err", "Tapşırığın mətnini yazın."); return; }
      var btn = $("btnHwAdd"); btn.disabled = true;
      sb.rpc("rpc_homework_add", {
        p_class_id: g.id, p_text: t,
        p_due: $("hwDue").value || null,
        p_student_id: $("hwWho").value || null
      }).then(function () {
        //  YENI: yazilandan sonra BAXIS ekranina qayidiriq - tesdiq orada
        if (Y) {
          HW_FLASH = "Ev tapşırığı yazıldı — şagird siyahısında görür.";
          btn.disabled = false; goTo("#/a/" + g.id);
          return null;
        }
        $("hwText").value = ""; $("hwDue").value = ""; $("hwWho").value = "";
        $("hwErr").innerHTML = msg("ok", "Yazıldı — şagird siyahısında görür.");
        return sb.rpc("rpc_homework_list", { p_class_id: g.id });
      }).then(function (l) { btn.disabled = false; if (l) drawHw(l); })
        .catch(function (e) { btn.disabled = false; $("hwErr").innerHTML = msg("err", fail(e)); });
    });
    on("btnGenHere", "click", function () { genForClass(g); });
    on("btnPickHere", "click", function () {
      var pk = $("pick"), ft = $("aQ") || (pk && pk.querySelector(".trow.on, .trow"));
      if (pk && pk.scrollIntoView) pk.scrollIntoView({ behavior: "smooth", block: "start" });
      if (ft && ft.focus) ft.focus({ preventScroll: true });
    });
    on("fp", "change", function () {
      var el = $("fp");
      var val = el.checked;
      el.disabled = true;
      $("fpErr").innerHTML = "";
      sb.update("classes", { id: g.id }, { free_practice: val })
        .then(function () { el.disabled = false; })
        .catch(function (e) {
          el.disabled = false; el.checked = !val;
          $("fpErr").innerHTML = msg("err", fail(e));
        });
    });

    /* Aktiv/Bagli tablari - kohne tapsiriqlar aktivlere qarismasin */
    var AF = "on";
    function drawAsgList() {
      var tabs = $("asgTabs"), box = $("asgList");
      var nOn = items.filter(function (a) { return a.open !== false; }).length;
      if (tabs) tabs.innerHTML =
        seg("on", "Aktiv (" + nOn + ")", AF) +
        seg("off", "Bağlı (" + (items.length - nOn) + ")", AF);
      if (box) box.innerHTML = asgRows(items, d.students || 0, AF);
      on("asgMore", "click", function () { AEXP = true; drawAsgList(); });
    }
    AEXP = false;
    AFRESH = !!flash && YENI;
    drawAsgList();
    on("asgTabs", "click", function (ev) {
      var b = ev.target.closest ? ev.target.closest(".seg") : null;
      if (!b) return;
      AF = b.getAttribute("data-v");
      drawAsgList();
    });

    bindAsgRows(g);
    if ($("pick")) loadPick(g, students || []);
  }

  /*  Sira 3 (934): eyni test bir neçə sagirde FERDI verilibse (hedefli tapsiriq) - N setir
      bir setir olur: «4 şagirdə: Fidan, Orxan…», bitirenler cemlenir, «×» hamisini goturur.
      Tek ferdi teyinat evvelki kimi qalir.  */
  function asgGroup(items) {
    var out = [], byKey = {};
    items.forEach(function (a) {
      if (!a.student_id) { out.push(a); return; }
      var k = a.test_id + "|" + (a.open !== false) + "|" + (a.closes_at || "");
      var g = byKey[k];
      if (!g) {
        g = byKey[k] = {};
        for (var x in a) g[x] = a[x];
        g.ids = [a.id]; g.names = [a.student || ""]; g.targets = 1; g.done = Number(a.done) || 0;
        g._sum = a.avg != null ? Number(a.avg) * (Number(a.done) || 0) : 0;
        out.push(g);
        return;
      }
      g.ids.push(a.id); g.names.push(a.student || "");
      g.targets += 1; g.done += Number(a.done) || 0;
      if (a.avg != null) g._sum += Number(a.avg) * (Number(a.done) || 0);
    });
    out.forEach(function (g) {
      if (g.ids && g.ids.length > 1) g.avg = g.done ? Math.round(g._sum / g.done) : null;
    });
    return out;
  }

  function asgRows(items, students, f) {
    items = asgGroup(items);
    if (!items.length) {
      return '<div class="empty"><div class="ic">' + ic("clip") + "</div>" +
        "<b>Hələ tapşırıq verilməyib</b>" +
        (YENI ? "«Test ver» ilə başlayın — şagirdlər dərhal görəcək." : "Yuxarıdan test seçin — şagirdlər dərhal görəcək.") + "</div>";
    }
    var list = !f ? items : items.filter(function (a) {
      return f === "off" ? a.open === false : a.open !== false;
    });
    if (!list.length) {
      return '<div class="empty"><div class="ic">' + ic("clip") + "</div>" +
        "<b>" + (f === "off" ? "Bağlı tapşırıq yoxdur" : "Aktiv tapşırıq yoxdur") +
        "</b>" +
        (f === "off"
          ? "Son tarixi keçən və götürülən tapşırıqlar bura düşür; nəticələr qalır."
          : (YENI ? "«Test ver» ilə yeni tapşırıq verin." : "Aşağıdan test seçib tapşırıq verin.")) + "</div>";
    }
    //  "Bagli" il boyu boyuyur: ilk 8 + "Daha N" (AEXP acanda hamisi)
    //  YENI: aktiv siyahi da 3-le baslayir (tapsiriq verilenden sonra
    //  yeddisi birden acilib sehifeni daginiq gostermesin)
    var ACAP2 = YENI ? 3 : 8;
    var full = list.length > ACAP2 && !AEXP && (f === "off" || YENI);
    var shown = full ? list.slice(0, ACAP2) : list;
    return shown.map(function (a) {
      var open = a.open !== false;
      var done = Number(a.done) || 0;
      var tries = Number(a.max_attempts) === 0 ? "limitsiz cəhd"
                : (Number(a.max_attempts) || 1) + " cəhd";
      //  Ferdi teyinatda mexrec 1-dir - "0/5 sagird bitirib" yanlis olardi
      var solo = !!a.student_id;
      var many = solo && a.ids && a.ids.length > 1;
      var tot  = Number(a.targets) || (solo ? 1 : students);
      return '<div class="asg' + (AFRESH && a === items[0] ? " fresh" : "") + '">' +
        //  951: adi NETICELERE aparir (evvel test vereqine - muellim neticeni orada axtarirdi); vereq neticeler sehifesindedir
        '<div class="l1"><b>' + (YENI && a.test_id
          ? '<a class="asgt" href="#/ar/' + esc(many ? a.ids.join(",") : a.id) + '">' + esc(a.title) + "</a>" : esc(a.title)) + "</b>" +
          (many
            ? '<span class="pill solo" title="' + esc(a.names.join(", ")) + '">' + ic("person") +
              a.ids.length + " şagirdə</span>"
            : solo
            ? '<span class="pill solo">' + ic("person") +
              "yalnız " + esc(a.student || "bir şagird") + "</span>"
            : "") +
          //  942 (B7 qayda 6): veziyyet serverden - sagird ve valideyn ile eyni soz (planlaşdırılıb yalniz burada)
          (HAL[a.hal]
            ? '<span class="pill hal ' + esc(a.hal) + (a.hal === "gozleyir" ? " on" : "") + '">' + HAL[a.hal] + "</span>"
            : '<span class="pill' + (open ? " on" : "") + '">' + (open ? "Aktiv" : "Bağlı") + "</span>") +
          '<button class="btn sm ghost icon" data-del="' + esc(many ? a.ids.join(",") : a.id) + '" data-n="' + done + '" data-t="' + tot + '" ' +
            'title="Tapşırığı götür — yazılmış nəticələr qalır" aria-label="Tapşırığı götür">' + ic("x") + "</button>" +
        "</div>" +
        '<div class="l2">' + esc(a.subject || "") + " · " +
          (Number(a.questions) || 0) + " sual · " + tries +
          (a.closes_at ? " · son tarix " + dateAz(a.closes_at) : "") + "</div>" +
        (many ? '<div class="l2">' + esc(a.names.join(", ")) + "</div>" : "") +
        '<div class="l2">' + done + "/" + tot + " şagird bitirib" +
          (a.avg != null ? " · orta " + pct(a.avg) + "%" : "") +
          //  YENI: etmeyenler - adlari sadalayan sehifeye (#/ht), say-siyahi qaydasi
          (YENI && open && done < tot && ASG_CID
            ? ' · <a class="asgn" href="#/ht/' + esc(ASG_CID) + '">etməyənlər →</a>' : "") + "</div>" +
        (YENI && a.test_id
          ? '<a class="asgres" href="#/ar/' + esc(many ? a.ids.join(",") : a.id) + '">' + ic("chart") + "Nəticələrə bax" + ic("right") + "</a>" : "") +
      "</div>";
    }).join("") +
    (full
      ? '<button class="morebtn" id="asgMore">Daha ' + (list.length - ACAP2) + " tapşırıq göstər</button>"
      : "");
  }
  var AEXP = false;   // "Bagli" siyahisi tam acilib
  var AFRESH = false; // tapsiriq indice verilib - en yenisi ayrica gorunur

  function bindAsgRows(g) {
    var box = $("asgList");
    if (!box) return;
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-del]") : null;
      if (!b || busy) return;
      var id = b.getAttribute("data-del");
      //  08.10: tesdiq - evvel basan kimi silirdi.  Yazilmis neticeler qalir (assignments-e baglı deyil);
      //  bitirmeyenler testi gormur, yarimciq qoyan davam ede bilmir (rpc_start_attempt aciq teyinat teleb edir).
      var row = b.closest ? b.closest(".asg") : null;
      var ttl = row && row.querySelector(".l1 b") ? row.querySelector(".l1 b").textContent : "Tapşırıq";
      var dn = Number(b.getAttribute("data-n")) || 0, tt = Number(b.getAttribute("data-t")) || 0;
      if (!confirm("«" + ttl + "» tapşırığı götürülsün?\n\n" +
          (dn ? dn + (tt ? " / " + tt : "") + " şagird bitirib — onların nəticələri qalır (hesabatda görünür).\n"
              : "Hələ heç kim bitirməyib.\n") +
          "Bitirməyənlər testi artıq görməyəcək; yarımçıq qoyan şagird davam edə bilməyəcək.\n\n" +
          "Sonradan qaytarmaq üçün testi yenidən qrupa verməlisiniz.")) return;
      busy = true; b.disabled = true;
      //  Sira 3: hedefli tapsiriq bir neçə ferdi setirdir - hamisi novbe ile goturulur
      id.split(",").reduce(function (p, one) {
        return p.then(function () { return sb.rpc("rpc_unassign_test", { p_assignment_id: one }); });
      }, Promise.resolve())
        .then(function () { busy = false; screenAssign(g.id); })
        .catch(function (e) {
          busy = false; b.disabled = false;
          box.insertAdjacentHTML("afterend", msg("err", fail(e)));
        });
    });
  }

  /* ---------------------------------------------- yeni test -> geri
     Tapsiriq ekranindan "Yeni test yig" basilanda generatora kecirik,
     amma hara qayidacagimizi yadda saxlayiriq (GF.back).  Test hazir
     olanda hemin qrupun tapsiriq ekrani acilir ve teze test siyahida
     SECILMIS gelir - muellim yalniz son tarixi qoyub gonderir.
     PICKNEW bir defelikdir: ekran cizilen kimi silinir. */
  var PICKNEW = "";
  /*  Generatordan QRUPSUZ yigilan test veraq ekranina dusur.  Orada
      teyinat karti asagida qalirdi - bir muellim 16 gun test
      gondere bilmedi (a44785271), biri WhatsApp-da sorusdu (ISRA).
      Nisan bir defelikdir: veraq cizilen kimi silinir.  */
  var MADE = "";
  var PQOPEN = "";   //  GPT 10.12: neticeden «Suallar və bütün variantlar» - vereqde suallar acıq gelsin (bir defelik)
  /*  Tapsiriq verilenden SONRA bir defelik tesdiq.  Evvel ekran sadece
      yenilenirdi: muellim «verilib» setrini gorurdu, amma testin
      SAGIRDE NECE CATDIGI hec yerde yazilmirdi.  Qizbest muellime uc
      defe «testi gondermek olmur» yazdi - mexanizm isleyirdi, sadece
      hec ne demirdik (25.09).  MADE kimi: qoyulur, bir defe oxunur.  */
  var ASG = null;
  /*  Generatorda qrup secilib, test yigilib, amma TAPSIRIQ VERILMEYIB
      (abune, limit ...).  Evvel xeta .catch(function(){}) ile UDULURDU:
      muellim «Test hazirdir, indi qrupa verin» oxuyurdu ve niye
      verilmediyini bilmirdi (29.09, istifadeci: «test yig etdim ama
      teyin ede bilmedim»).  Indi sebeb vereqde yazilir.  */
  var ASG_ERR = null;
  var PSEND_T = null;
  /*  GPT 10.12: vereq yeniden cizilende (adi deyis, yeniden yig) doldurulmus gonderme formasi
      itmesin - qrup, Kimə, secilmis sagirdler, son tarix, cehd sayi.  Bir defelikdir, eyni test ucun.  */
  var PDRAFT = null;
  function paperDraft(tid) {
    if (!$("pCls")) return null;
    return { test: tid, cls: $("pCls").value || "", who: ($("pWho") || {}).value || "",
      many: Array.prototype.filter.call(document.querySelectorAll("#pWhoMany input"), function (c) { return c.checked; })
              .map(function (c) { return c.value; }),
      date: ($("pDate") || {}).value || "", tries: ($("pTry") || {}).value || "" };
  }

  /*  GPT 10.12: qrupun ICINDEN ümumi menyunun «Test yığ»-i bos sinif ve «Heç kimə» ile acilirdi -
      sinfi ve qrupu yeniden secmek lazim idi.  Qayda: menyu «Test yığ»-i basilan anda ekran QRUPA aiddirse
      (#/g, #/a, #/r, #/s/<sagird>/<qrup>) generator hemin qrupun sinfi ve alicisi ile acilir (UX-05 yolu ile eyni);
      basqa ekrandan - kohne qayda, kohne qrup dasinmir.  Alici generatorda gorunur ve deyisdirile biler.  */
  function genGroupFromHash(h) {
    var m = String(h || "").match(/^#\/(?:g|a|r)\/([0-9a-f-]{36})/) || String(h || "").match(/^#\/s\/[^/]+\/([0-9a-f-]{36})/);
    return m ? m[1] : "";
  }
  function genFromGroup(gid) {
    return Promise.all([
      sb.select("classes", { select: "id,name,level_id", eq: { id: gid, account_id: ACC.id } }),
      loadLevels().catch(function () {})
    ]).then(function (rr) {
      var g = (rr[0] || [])[0];
      if (!g) { nav("#/gen"); return; }
      var f = genFilter(), kod = levelCode(g.level_id);
      f.levels = kod ? [kod] : []; f.topics = []; f.remNames = []; f.difficulty = []; f.mode = "mixed";
      f.cls = ""; f.title = ""; f.asg = ""; f.asgStu = ""; f.asgStus = []; f.back = ""; f.backName = "";
      GEN_ENTRY = { id: g.id, name: g.name || "" };
      nav("#/gen");
    }).catch(function () { nav("#/gen"); });
  }

  function genForClass(g, from) {
    var f = genFilter();
    //  Teze suzgec - kohne secimler yeni qrupa yapismasin
    f.subject = ""; f.topics = []; f.difficulty = []; f.mode = "mixed";
    f.title = ""; f.cls = ""; f.remNames = [];
    //  Teyinati generator DEYIL, tapsiriq ekrani verecek: orada son
    //  tarix, cehd sayi ve "tek sagird" secimi var.
    f.asg = ""; f.asgStu = ""; f.asgStus = [];
    //  Qrupun sinfi susmaya secili gelir; muellim istese asagi
    //  sinifleri de elave edir (cox secim).
    var kod = levelCode(g.level_id);
    f.levels = kod ? [kod] : [];
    /*  GPT 16.12 (Sahib: «Test yığ / Test ver dolaşıqlığı»): evvel generator f.back ile Test ver SIYAHISINA
        qayidirdi (yig -> siyahi -> «Vərəqi aç» -> qrupu yeniden sec dovresi).  Indi qrup ALICI kimi gedir
        (UX-05 yolu, GEN_ENTRY): yigilan test vereqde acilir - suallar acıq, qrup secili, muddet / son tarix /
        cehd eyni blokda, «Testi ver».  Generatorda «Kimə» gorunur, muellim deyise biler.  */
    f.back = ""; f.backName = "";
    GEN_ENTRY = { id: g.id, name: g.name || "" };
    //  951: verilmis testden - hemin fenn, sinif, fesiller secili
    if (from) {
      if (from.subject_slug) f.subject = from.subject_slug;
      if (from.level_code) f.levels = [from.level_code];
      f.topics = (from.topics || []).slice();
    }
    nav("#/gen");
  }
  //  951: verilmis testin movzusundan YENI test - generator hemin fenn, sinif ve fesillerle acilir;
  //  GPT 16.12: yigilan test vereqde acilir (qrup secili), kohne tapsiriq ve neticeleri toxunulmur
  function genFromTest(g, t) { genForClass(g, t); }

  /* Teyin edile bilen testler: sinife uygun olanlar */
  function loadPick(g, students) {
    var live = guard();
    Promise.all([
      sb.rpc("rpc_available_tests", { p_class_id: g.id }),
      //  basqa qrupdaki teyinatlar - "verilib" nisani ucun
      sb.select("assignments", { select: "test_id,class_id" })
        .catch(function () { return []; }),
      subjectNames()
    ]).then(function (res) {
      if (!live()) return;
      var box = $("pick");
      if (!box) return;
      var list = res[0] || [];
      /*  Muellimin OZ fenni birinci: riyaziyyat muellimine siyahi
          "Azerbaycan dili - 1" ile acilirdi (UX yoxlamasi).  Sira
          sabitdir - eyni fennin icinde kohne sira qalir.  */
      var myNames = (res[2] || []).filter(function (x) {
        return mySubs().indexOf(x.slug) >= 0;
      }).map(function (x) { return x.name; });
      if (myNames.length) {
        list = list.map(function (t, i) { return { t: t, i: i }; }).sort(function (a, b) {
          var am = myNames.indexOf(String(a.t.subject || "")) >= 0 ? 0 : 1;
          var bm = myNames.indexOf(String(b.t.subject || "")) >= 0 ? 0 : 1;
          return am - bm || a.i - b.i;
        }).map(function (x) { return x.t; });
      }
      var elsew = {};
      (res[1] || []).forEach(function (a) {
        if (a.class_id !== g.id) elsew[a.test_id] = true;
      });
      //  "assigned" yalniz QRUP teyinatini bildirir.  951 (GPT 08.12, 3-cu bend): evvel bu qrupa
      //  verilmis test siyahidan ATILIRDI - muellim «Funksiya»ni verib yeniden acanda movzunu
      //  tapmirdi (silinib sandi).  Indi qalir, «Bu qrupa verilib» yazilir, secende neticeler ve
      //  «bu movzudan yeni test yig» gorunur; ikinci defe eyni testi vermek formasi gizlenir
      //  (server onsuz da redd edir).  Verilmemisler her bolmede evvel gelir.
      var free = list.filter(function (t) { return !t.assigned; })
        .concat(list.filter(function (t) { return !!t.assigned; }));
      //  "sehvler uzerinde is" sexsi testdir - oz qrupundan basqa yerde
      //  teklif olunmur (yanlis istifadenin qarsisi)
      free = free.filter(function (t) {
        return !(elsew[t.id] &&
                 String(t.title || "").indexOf("səhvlər üzərində iş") >= 0);
      });

      /* Generatordan teze qayitmisiqsa - bildiris ve secim.
         Bir defelikdir: burada oxuyub derhal silirik. */
      var neu = PICKNEW; PICKNEW = "";
      /*  29.09 (istifadeci): «profilde secdiyim fennlere gore gelir, sual
          yigda da belə etmişik, burada qalıb».  Test secimi butun fennleri
          gosterirdi.  Indi muellimin fennlerine daralir (generatorla eyni
          qayda).  Qalir: muellimin OZ testi (basqa fennde de olsa) ve indice
          yigilan test.  Daralma hec ne qoymursa - tam siyahi.  */
      if (myNames.length) {
        var dar = free.filter(function (t) {
          return myNames.indexOf(String(t.subject || "")) >= 0 || t.mine || t.id === neu;
        });
        if (dar.length) free = dar;
      }
      var isNew = neu && free.filter(function (t) { return t.id === neu; }).length > 0;
      var note = "";
      if (neu) {
        note = isNew
          ? msg("ok", "Test yığıldı və aşağıda seçildi — son tarixi " +
                      "təyin edib «" + asgBtnLabel() + "» düyməsini basın.")
          //  Asagi sinifler artiq KECIR (db/112).  Siyahiya dusmeyen
          //  test yalniz YUXARI sinif ucun yigilmis ola biler.
          : msg("warn", "Test yığıldı, amma bu siyahıya düşmür — " +
                        "qrupun sinfindən YUXARI sinif üçün yığılıb. " +
                        "Aşağı siniflər olar, yuxarı yox: generatorda " +
                        "sinfi düzəldin və ya qrupun sinfini dəyişin.");
      }
      /* Iki ayri hal - eyni mesaji vermek olmaz:
         siyahi tamam bosdursa bu sinif ucun hele test YAZILMAYIB. */
      if (!list.length) {
        /*  22.09 (Qizbest muellim: «Bəzi mövzularda testlər yoxdur»).
            Rey mehz BU ekrandan gelib.  Kohne metn «test bazasina bu
            sinif materiallari elave olunmayib» deyirdi ve sinfi
            deyismeyi teklif edirdi - IKISI DE YANLIS idi: bankda 22963
            sual var, her fenn/sinif ortulu; hazir PLATFORMA testi ise
            hec vaxt olmayib (olculdu: 0).  Yani siyahi boluyur, cunki
            muellim hele oz testini yigmayib.  Duz cixis - generator.  */
        box.innerHTML = note + '<div class="empty"><div class="ic">' + ic("gen") + "</div>" +
          "<b>Hələ test yığmamısınız</b>" +
          "Sual bankı hazırdır — testi mövzuya görə özünüz yığırsınız, " +
          "bir neçə saniyə çəkir. Aşağıdakı «Yeni test yığ» ilə başlayın — " +
          "yığdığınız test bu siyahıya düşəcək.</div>";
        return;
      }
      if (!free.length) {
        box.innerHTML = note + '<div class="empty"><div class="ic">' + ic("check") + "</div>" +
          "<b>Bütün testlər verilib</b>Bu sinif üçün başqa test qalmayıb.</div>";
        return;
      }
      /*  Siyahi cox qarisiq gorunurdu (canli sikayet, telefon): fenn,
          ad, sinif, sual sayi, abune, "basqa qrupa da verilib" - hamisi
          bir setirde.  Indi setirde yalniz AD (+ fenn, + fərqli sinif,
          + "verilib"), qalani secimden sonra altdaki izah setrindedir.
          Ustde fenn dugmeleri ve axtaris siyahini suzur.  */
      var gl = levelName(g.level_id) || "";
      function optOf(t, hideSub) {
        /* Testin adi onsuz da fennle baslayirsa fenni tekrar yazmiriq:
           "Azerbaycan dili - Azerbaycan dili - 1" cirkin cixirdi.
           Fenn dugmesi secilibse fenn onsuz da bellidir - yazilmir. */
        var sub = String(t.subject || "");
        var ttl = String(t.title || "");
        var lbl = (sub && !hideSub && ttl.indexOf(sub) !== 0) ? sub + " — " + ttl : ttl;
        /*  Siyahida ASAGI sinif testleri de var - hansi sinif ucun
            yigildigi GORUNMELIDIR.  Qrupun oz sinfi tekrarlanmir.  */
        var lv = String(t.level || "");
        if (lv && lv !== gl) lbl += " · " + lv;
        if (elsew[t.id]) lbl += " · verilib";
        return '<option value="' + esc(t.id) + '">' + esc(lbl) + "</option>";
      }
      //  Fennler siyahi sirasinda - muellimin oz fenni birinci gelir
      var subsAll = [];
      free.forEach(function (t) {
        var sx = String(t.subject || "");
        if (sx && subsAll.indexOf(sx) < 0) subsAll.push(sx);
      });
      /*  Siyahi uc bolmede: bu sinfin platforma testleri, muellimin oz
          testleri, asagi sinifler.  Evvel hamisi bir yerde idi - 8-ci
          sinif riyaziyyat qrupu ucun ilk setir "Azerbaycan dili - 5-ci
          sinif" cixirdi (canli sual).  Bolme bosdursa gorunmur.  */
      function rowsOf(sub, q) {
        return free.filter(function (t) {
          if (sub && String(t.subject || "") !== sub) return false;
          if (q && (String(t.subject || "") + " " + String(t.title || "") + " " +
                    String(t.level || "")).toLowerCase().indexOf(q) < 0) return false;
          return true;
        });
      }
      function split3(rows) {
        return {
          own: rows.filter(function (t) { return t.mine; }),
          here: rows.filter(function (t) { return !t.mine && (!gl || String(t.level || "") === gl); }),
          lower: rows.filter(function (t) { return !t.mine && gl && String(t.level || "") !== gl; })
        };
      }
      var GRPL = [["here", gl ? "Hazır suallar · " + gl : "Hazır suallar"],
                  ["own", "Öz testləriniz"], ["lower", "Aşağı siniflər"]];
      /*  Gizli <select> - deyer ve testler ucun (butun testler, hemise).
          Gorunen siyahi - .tlist setirleri; telefonda dogma acilan
          pencere fenn dugmelerini ortduyu ucun secim sehifenin
          icindedir, suzgecler ustde qalir.  */
      function optsHtml(rows) {
        var g3 = split3(rows);
        return GRPL.map(function (x) {
          var l = g3[x[0]];
          return l.length
            ? '<optgroup label="' + esc(x[1]) + '">' +
              l.map(function (t) { return optOf(t, false); }).join("") + "</optgroup>"
            : "";
        }).join("");
      }
      function metaOf(t, hideSub) {
        var sub = String(t.subject || ""), ttl = String(t.title || "");
        var bits = [];
        if (sub && !hideSub && ttl.indexOf(sub) !== 0) bits.push(sub);
        if (t.level && String(t.level) !== gl) bits.push(String(t.level));
        bits.push((Number(t.questions) || 0) + " sual");
        if (t.time_limit_sec) bits.push("⏱ " + Math.round(t.time_limit_sec / 60) + " dəq");
        if (!t.is_free) bits.push("abunə");
        if (elsew[t.id] && !t.assigned) bits.push("başqa qrupa da verilib");
        if (!t.assigned && Number(t.assigned_n) > 0) bits.push(Number(t.assigned_n) + " şagirdə verilib");
        return bits.join(" · ");
      }
      /*  951 (GPT 08.12, 2-ci bend): 7-ci sinif qrupunda uygun testlerden sonra basqa sinfin oz
          testleri ve 1-6-ci siniflerin uzun siyahisi ACIQ gelirdi.  Indi ilk gorunus qrupun
          sinfidir (hazir + oz testleri bu sinifden); «Öz testləriniz — digər siniflər» ve «Digər
          siniflər» baglı bolmedir, basanda acilir.  Axtaris butun bolmelere baxir (tapilan
          bolme ozu acilir).  Secili test baglı bolmededirse (teze yigilan) - o bolme acilir.  */
      /*  GPT 16.12: ilk gorunusde yalniz qrupun sinfinin VERILMEMIS hazir testleri acıqdir.  Oz testleri
          (bu sinif) ayrica bagli bolme - cox ve eyniadli olur; bu qrupa verilmisler ayrica «Bu qrupa verilib»
          bolmesinde (itmir, ehtiyacla acilir).  Axtaris hamisina baxir.  */
      function split4(rows) {
        var nv = rows.filter(function (t) { return !t.assigned; });
        var g3 = split3(nv);
        return {
          here: g3.here,
          ownHere: g3.own.filter(function (t) { return !gl || !t.level || String(t.level) === gl; }),
          given: rows.filter(function (t) { return !!t.assigned; }),
          ownOther: g3.own.filter(function (t) { return gl && t.level && String(t.level) !== gl; }),
          lower: g3.lower
        };
      }
      var SECL = [["here", gl ? "Hazır testlər · " + gl : "Hazır testlər", false],
                  ["ownHere", gl ? "Öz testləriniz · " + gl : "Öz testləriniz", true],
                  ["given", "Bu qrupa verilib", true],
                  ["ownOther", "Öz testləriniz — digər siniflər", true],
                  ["lower", "Digər siniflər", true]];
      var SOPEN = {};
      function rowHtml(t, hideSub, cur) {
        //  193: oz testinde vereq kecidi - orada adi deyismek / silmek olur
        return '<div class="trw' + (t.assigned ? " given" : "") + '">' +
          '<button type="button" class="trow' + (t.id === cur ? " on" : "") +
          '" data-t="' + esc(t.id) + '">' + ic("check") +
          "<span><b>" + esc(String(t.title || "")) + "</b><small>" +
          (t.assigned ? '<em class="tvb">Bu qrupa verilib</em>' : "") +
          esc(metaOf(t, hideSub)) + "</small></span></button>" +
          //  GPT 16.12: kecidin adi meqsedini desin - «Suallara bax» (vereq qrup secili acilir)
          (t.mine || (ACC && ACC.plan) ? '<a class="tgo" href="#/t/' + esc(t.id) + '" data-tq="' + esc(t.id) + '" title="Suallara bax" aria-label="Suallara bax — ' +
                      esc(String(t.title || "")) + '">' + ic("doc") + "</a>" : "") +
        "</div>";
      }
      function listHtml(rows, hideSub, cur, q) {
        if (!rows.length) return '<p class="muted tnone">' + (q ? "Bütün siniflərdə axtarıldı — uyğun test yoxdur." : "Uyğun test yoxdur.") + "</p>";
        var g4 = split4(rows);
        //  qrupun sinfinde hazir test yoxdursa - oz testleri (bu sinif) acıq; hec ne yoxdursa hamisi acıq
        var noHere = !g4.here.length && !g4.ownHere.length;
        var noBank = !g4.here.length && !!g4.ownHere.length;
        return SECL.map(function (x) {
          var l = g4[x[0]];
          if (!l.length) return "";
          var has = l.some(function (t) { return t.id === cur; });
          //  Sahib 16.12: «Hamısı» secilibse bu sinfin hazir testleri FENN-FENN bagli bolmede (sayla)
          if (x[0] === "here" && !hideSub && !q) {
            var bySub = {}, subOrd = [];
            l.forEach(function (t) {
              var sx = String(t.subject || "Digər");
              if (!bySub[sx]) { bySub[sx] = []; subOrd.push(sx); }
              bySub[sx].push(t);
            });
            if (subOrd.length > 1) {
              return '<div class="tgh">' + esc(x[1]) + "</div>" + subOrd.map(function (sx) {
                var k = "here:" + sx, lx = bySub[sx];
                var op = !!SOPEN[k] || lx.some(function (t) { return t.id === cur; });
                return '<button type="button" class="tsec' + (op ? " open" : "") + '" data-sec="' + esc(k) + '" aria-expanded="' + op + '">' +
                    "<span>" + esc(sx) + ' <i class="tsn">' + lx.length + "</i></span>" + ic("right", "ar") + "</button>" +
                  (op ? lx.map(function (t) { return rowHtml(t, hideSub, cur); }).join("") : "");
              }).join("");
            }
          }
          var open = !x[2] || noHere || !!q || SOPEN[x[0]] || has || (noBank && x[0] === "ownHere");
          if (!x[2] || noHere || (noBank && x[0] === "ownHere")) {
            return '<div class="tgh">' + esc(x[1]) + "</div>" + l.map(function (t) { return rowHtml(t, hideSub, cur); }).join("");
          }
          return '<button type="button" class="tsec' + (open ? " open" : "") + '" data-sec="' + x[0] + '" aria-expanded="' + open + '">' +
              "<span>" + esc(x[1]) + ' <i class="tsn">' + l.length + "</i></span>" + ic("right", "ar") + "</button>" +
            (open ? l.map(function (t) { return rowHtml(t, hideSub, cur); }).join("") : "");
        }).join("");
      }
      /*  Sahib 16.12 (sekil): qrupun fenni yoxdur - «Hazır testlər · 5-ci sinif» BUTUN fenlerin ~30 testini
          acirdi, «Testi ver» uzun siyahinin altinda qalirdi.  Indi siyahi susmaya gore qrupun FENNI ile acilir:
          bu qrupa en cox verilmis testlerin fenni; hele test verilmeyibse - qrupun adinda fenn adi varsa o
          («test riyaziyyat»).  Bilinmirse «Hamısı» qalir, amma hazir testler fenn-fenn BAGLI bolmededir.  */
      function defSub() {
        //  teze yigilmis / secili gelen test - onun fenni (secim itmesin)
        var nt = isNew ? free.filter(function (t) { return t.id === neu; })[0] : null;
        if (nt && nt.subject) return String(nt.subject);
        var cnt = {}, best = "", bn = 0;
        free.forEach(function (t) {
          if (!t.assigned || !t.subject) return;
          cnt[t.subject] = (cnt[t.subject] || 0) + 1;
          if (cnt[t.subject] > bn) { bn = cnt[t.subject]; best = t.subject; }
        });
        if (best) return best;
        var gn = azKicik(String(g.name || ""));
        return subsAll.filter(function (sx) { return gn.indexOf(azKicik(sx)) >= 0; })[0] || "";
      }
      var PSUB = subsAll.length > 1 ? defSub() : "";
      //  hemin fennde verilmemis test qalmayibsa - «Hamısı» (bos siyahi gostermeyek)
      if (PSUB && !free.some(function (t) { return !t.assigned && String(t.subject || "") === PSUB; })) PSUB = "";
      box.innerHTML = note +
        '<label for="aTest">Test</label>' +
        (subsAll.length > 1
          ? '<div class="chips subpick pickf" id="aSubs">' +
            '<button type="button" class="chip' + (PSUB ? "" : " on") + '" data-sub="">Hamısı</button>' +
            subsAll.map(function (sx) {
              return '<button type="button" class="chip' + (PSUB === sx ? " on" : "") + '" data-sub="' + esc(sx) + '">' +
                esc(sx) + "</button>";
            }).join("") + "</div>"
          : "") +
        (free.length > 6
          ? '<input id="aQ" class="stuq" placeholder="Test axtar — bütün siniflərdə" autocomplete="off">'
          : "") +
        '<select id="aTest" class="hide">' + optsHtml(free) + "</select>" +
        '<div class="tlist" id="aList"></div>' +
        //  951: secilmis test bu qrupa artiq verilibse - forma yerine veziyyet + iki hereket
        '<div id="aGiven" class="agiven hide"></div>' +
        '<div id="aForm">' +
        //  Kime: butun qrup (kohne davranis) ve ya tek sagird
        (students.length
          ? '<label for="aWho">Kimə</label>' +
            '<select id="aWho"><option value="">Bütün qrup (' +
              students.length + " şagird)</option>" +
              students.map(function (st) {
                return '<option value="' + esc(st.id) + '">yalnız ' +
                  esc(st.full_name || "") + "</option>";
              }).join("") + "</select>"
          : "") +
        '<div class="fieldrow">' +
          //  GPT 10.12 audit: burada brauzerin «mm/dd/yyyy» yazisi gorunurdu - vereqdeki kimi sozle yazilir
          '<div><label for="aDate">Son tarix</label>' +
            '<div class="dfld"><span id="aDateTxt">Seçilməyib — açıq qalır</span>' + ic("cal") +
            '<input type="date" id="aDate" aria-describedby="aDateTxt"></div></div>' +
          '<div style="flex:0 0 148px"><label for="aTry">Cəhd sayı</label>' +
            '<select id="aTry"><option value="1">1 cəhd</option>' +
              '<option value="2">2 cəhd</option><option value="3">3 cəhd</option>' +
              '<option value="0">Limitsiz</option></select></div>' +
        "</div>" +
        //  Bes ayri izah bir cumleye yigildi (UX yoxlamasi): asagi sinif
        //  testleri siyahida " · 2-ci sinif" nisani ile onsuz da gorunur
        '<p class="muted" style="margin:-8px 0 14px">Son tarix boş qalsa, ' +
          "tapşırıq siz götürənə qədər açıq qalır" +
          (students.length ? "; tək şagird seçsəniz onu yalnız o görəcək." : ".") + "</p>" +
        '<p class="muted" style="margin:-8px 0 14px">Test müddəti testin özünə aiddir — öz testinizdə «Suallara bax» → vərəqdə seçilir.</p>' +
        '<div id="aErr"></div>' +
        '<div class="aacts"><button class="btn go" id="btnAsg">' + ic("plus") + asgBtnLabel() + "</button>" +
          '<a class="btn" id="aPrev" href="#">' + ic("doc") + "Suallara bax</a></div>" +
        "</div>";
      function byId(id) { return free.filter(function (t) { return t.id === id; })[0] || null; }
      //  secilmis testin veziyyeti: verilibse forma gizlenir, neticeler + yeni test gorunur
      function pickState() {
        var t = byId(($("aTest") || {}).value), gv = $("aGiven"), fm = $("aForm");
        if (!gv || !fm) return;
        //  GPT 16.12: «Suallara bax» secilmis testin vereqini acir (oz testi ve ya abune - hazir test oxunur, 953)
        var ap = $("aPrev");
        if (ap) {
          var can = t && (t.mine || (ACC && ACC.plan));
          ap.classList.toggle("hide", !can);
          if (can) ap.setAttribute("href", "#/t/" + t.id);
        }
        if (!t || !t.assigned) { gv.classList.add("hide"); fm.classList.remove("hide"); return; }
        gv.innerHTML = '<p><b>Bu test bu qrupa artıq verilib.</b> Nəticələr qalır; eyni testi ikinci dəfə vermək olmur — ' +
            "təkrar üçün bu mövzudan yeni test yığın.</p>" +
          '<div class="agbtn"><a class="btn" id="aGivenRes" href="#/ar/' + esc(t.assigned) + '">' + ic("chart") + "Nəticələrə bax</a>" +
          '<button type="button" class="btn go" id="aGivenGen">' + ic("gen") + "Bu mövzudan yeni test yığ</button></div>";
        gv.classList.remove("hide"); fm.classList.add("hide");
        on("aGivenGen", "click", function () { genFromTest(g, t); });
      }
      function pickMark() {
        var sel = $("aTest"), box2 = $("aList");
        if (!sel || !box2) return;
        Array.prototype.forEach.call(box2.querySelectorAll(".trow"), function (r) {
          r.classList.toggle("on", r.getAttribute("data-t") === sel.value);
        });
        pickState();
      }
      function pickRedraw(first) {
        var sel = $("aTest"), box2 = $("aList");
        if (!sel || !box2) return;
        var q = (($("aQ") || {}).value || "").trim().toLowerCase();
        var rows = rowsOf(PSUB, q);
        //  secili test suzgecden kenarda qalibsa - ACIQ bolmenin ilk VERILMEMIS testini sec
        if (!rows.filter(function (t) { return t.id === sel.value; }).length) {
          var g4 = split4(rows), vis = q || (!g4.here.length && !g4.ownHere.length) ? rows : (g4.here.length ? g4.here : g4.ownHere);
          var fr = vis.filter(function (t) { return !t.assigned; })[0] || vis[0] || null;
          sel.value = fr ? fr.id : "";
        }
        box2.innerHTML = listHtml(rows, !!PSUB || subsAll.length < 2, sel.value, q);
        //  GPT 16.12: daxili surusme YOXDUR (sehife + siyahi iki surusme idi) - bolmeler bagli oldugu ucun siyahi qisadir
        box2.classList.remove("scroll");
        pickState();
        var onr = box2.querySelector(".trow.on");
        if (onr && first && box2.classList.contains("scroll") && onr.scrollIntoView) {
          onr.scrollIntoView({ block: "nearest" });
        }
      }
      if (isNew && $("aTest")) $("aTest").value = neu;
      pickRedraw(true);
      on("aQ", "input", function () { pickRedraw(false); });
      on("aList", "click", function (ev) {
        var sc = ev.target.closest("[data-sec]");
        if (sc) {
          var k = sc.getAttribute("data-sec"), opn = !(sc.getAttribute("aria-expanded") === "true");
          SOPEN[k] = opn; pickRedraw(false);
          //  acilan bolme gorunsun: surusen qutuda basligi yuxariya getir
          var nb = $("aList"), ns = nb && nb.querySelector('[data-sec="' + k + '"]');
          if (opn && ns && nb.classList.contains("scroll")) nb.scrollTop = ns.offsetTop - nb.offsetTop;
          if (ns && ns.focus) ns.focus();
          return;
        }
        var tq = ev.target.closest("[data-tq]");
        if (tq) { paperFromGroup(tq.getAttribute("data-tq")); return; }
        var r = ev.target.closest("[data-t]");
        if (!r || !$("aTest")) return;
        $("aTest").value = r.getAttribute("data-t");
        pickMark();
      });
      if ($("aSubs")) {
        $("aSubs").addEventListener("click", function (ev) {
          var b = ev.target.closest("[data-sub]");
          if (!b) return;
          PSUB = b.getAttribute("data-sub") || "";
          Array.prototype.forEach.call($("aSubs").querySelectorAll(".chip"), function (c) {
            c.classList.toggle("on", c === b);
          });
          pickRedraw(false);
        });
      }
      //  sagird hesabatindan gelib: hemin sagird secili, yazi ile
      if (ASG_PRE && $("aWho")) {
        $("aWho").value = ASG_PRE;
        var pre = students.filter(function (st) { return st.id === ASG_PRE; })[0];
        if ($("aWho").value === ASG_PRE && pre) {
          $("aErr").innerHTML = msg("ok", "Yalnız " + (pre.full_name || "bu şagird") +
            " üçün — testi seçin, «" + asgBtnLabel() + "» basın.");
        }
      }
      on("btnAsg", "click", function () { doAssign(g); });
      //  GPT 16.12: vereqe QRUP konteksti ile kec - qrup (ve tek sagird) secili, suallar acıq; son tarix/cehd dasinir
      function paperFromGroup(tid) {
        var who = ($("aWho") || {}).value || "";
        PSEND = { test: tid, cls: g.id, stu: who, stus: null };
        PDRAFT = { test: tid, cls: g.id, who: who, many: [], date: ($("aDate") || {}).value || "",
                   tries: ($("aTry") || {}).value || "" };
        PQOPEN = tid;
      }
      on("aPrev", "click", function () { var t = byId(($("aTest") || {}).value); if (t) paperFromGroup(t.id); });
      //  GPT 10.12 audit: son tarix sozle (vereqdeki pDate ile eyni)
      var aDateShow = function () {
        var el = $("aDateTxt"), v = ($("aDate") || {}).value;
        if (el) el.textContent = v ? dateLongAz(v) : "Seçilməyib — açıq qalır";
      };
      aDateShow();
      on("aDate", "input", aDateShow);
      on("aDate", "change", aDateShow);
      on("aDate", "click", function () { try { if ($("aDate").showPicker) $("aDate").showPicker(); } catch (e2) {} });
    }).catch(function (e) {
      if (!live()) return;
      var box = $("pick");
      if (box) box.innerHTML = msg("err", fail(e));
    });
  }

  function doAssign(g) {
    if (busy) return;
    var tid = ($("aTest") || {}).value;
    if (!tid) { if ($("aErr")) $("aErr").innerHTML = msg("err", "Əvvəl siyahıdan test seçin."); return; }
    var day = ($("aDate") || {}).value || "";
    var closes = null;
    if (day) {
      /* Gunun sonu - saat 23:59 yerli vaxtla */
      var d = new Date(day + "T23:59:00");
      if (isNaN(d)) { $("aErr").innerHTML = msg("err", "Tarix düzgün deyil."); return; }
      if (d.getTime() <= Date.now()) {
        $("aErr").innerHTML = msg("err", "Son tarix bu gündən sonra olmalıdır."); return;
      }
      closes = d.toISOString();
    }
    $("aErr").innerHTML = "";
    setBusy("btnAsg", true, asgBtnLabel());
    var selT = $("aTest"), selW = $("aWho");
    var ttl = selT && selT.selectedIndex >= 0 ? selT.options[selT.selectedIndex].text : "Test";
    var whoName = selW && selW.value && selW.selectedIndex >= 0
      ? selW.options[selW.selectedIndex].text.replace(/^yalnız\s+/, "") : "";
    sb.rpc("rpc_assign_test", {
      p_class_id: g.id, p_test_id: tid,
      p_closes_at: closes, p_max_attempts: Number(($("aTry") || {}).value || 1),
      //  bos = butun qrup
      p_student_id: (selW && selW.value) || null
    }).then(function (r) {
      ASG_FLASH = { title: (r && r.test) || ttl.replace(/\s+\(\d+ sual\)$/, ""), closes: closes, who: whoName };
      //  YENI: verilenden sonra BAXIS ekrani (tesdiq en basda) - «test ver» sehifesi baglanir
      if (YENI && !ASG_PRE) goTo("#/a/" + g.id); else screenAssign(g.id, ASG_PRE);
    })
      .catch(function (e) {
        setBusy("btnAsg", false, asgBtnLabel());
        $("aErr").innerHTML = msg("err", fail(e));
      });
  }


  /* ================================================================
     PAKET - qiymetler ve el ile satis (merhele 1)
     Odenis provayderi yoxdur: muellim WhatsApp-la yazir, pulu
     kocurur, admin abunesini acir.  Duyme CFG.CONTACT_WHATSAPP
     nomresine acilir - config.js-de teyin olunur.
     ================================================================ */
  //  Paket bolmesi hazirda gizlidir - config.js-deki SHOW_PLANS acir.
  function plansOn() {
    return !!(window.CFG && window.CFG.SHOW_PLANS);
  }

  function isAdmin() {
    return !!(CTX && CTX.roles && CTX.roles.indexOf("admin") >= 0);
  }
  /*  Bankin HECMI (nece min sual, fenn/sinif/movzu basina say) yalniz
      adminə gorunur.  Adi muellime is ucun lazim deyil, reqibe ise
      bankin olcusunu ve zeif fenni bir baxisda gosterirdi (istifadeci
      qerari).  Testin oz sual sayi ("6 sual", "36 sual") her yerde qalir.  */
  function showBankN() { return isAdmin(); }

  //  Azerbaycanca onluq ayirici VERGULDUR: 1,50 ₼ (1.50 yox).
  /*  Bayti oxunan hale salir.  Verguldur, nokte deyil - Azerbaycan
      yazisi.  1 MB-dan kicikde onluq gostermir: «120 KB» kifayetdir,
      «120,4 KB» sadece sesdir.  */
  function bayt(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " B";
    if (n < 1048576) return Math.round(n / 1024) + " KB";
    if (n < 1073741824) {
      var m = n / 1048576;
      return (m < 10 ? m.toFixed(1).replace(".", ",") : String(Math.round(m))) + " MB";
    }
    return (n / 1073741824).toFixed(2).replace(".", ",") + " GB";
  }

  function azn(minor) {
    var m = Number(minor) || 0;
    return (m % 100 === 0 ? String(m / 100)
                          : (m / 100).toFixed(2).replace(".", ",")) + " ₼";
  }

  function screenPaket() {
    var live = guard();
    topTitle.textContent = "Abunə";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_paket", {}).then(function (v) {
      if (!live()) return;
      drawPaket(v || {});
    }).catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }

  /*  ABUNE sehifesi (165/169).  Paket siyahisi YOXDUR - qayda birdir:
      aktiv sagird x tarif.  Sehife uc sey gosterir:
        1. indiki veziyyet - hediyye / odenisli / guzest / paketsiz
        2. bu ayin hesabi - butun reqemler SERVERDEN gelir
        3. qaydanin ozu ve odenis yolu
      "Pul isi - 100 olc, bir bic": brauzer hec bir mebleg saymir,
      yalniz serverin verdiyini yazir.                              */
  function drawPaket(v) {
    var cur  = v.current || null;
    var n    = Number(v.students) || 0;
    var free = Number(v.free_limit) || 0;
    var gr   = Number(v.grace_days) || 0;
    //  mebleg: abunesi varsa onun tarifi, yoxsa satisdaki qayda
    var per  = Number((cur && cur.per_seat_minor != null)
                 ? cur.per_seat_minor : v.per_seat_minor) || 0;
    var base = Number((cur && cur.base_minor != null)
                 ? cur.base_minor : v.base_minor) || 0;
    var due  = Number((cur && cur.due_minor != null)
                 ? cur.due_minor : v.due_minor) || 0;
    var left = (cur && cur.days_left != null) ? Number(cur.days_left) : null;
    var trial = !!(cur && cur.status === "trialing");  // pulsuz dovr
    //  Hediyye DE, adminin el ile verdiyi sinaq DA pulsuzdur - ferq
    //  yalniz sozdedir.  Pul hesabi ikisinde de "novbeti ay"-dir.
    var over = left != null && left < 0;             // guzest muddetinde
    var wa   = (window.CFG && window.CFG.CONTACT_WHATSAPP) || "";
    var me   = (CTX && CTX.profile && CTX.profile.full_name) || "";

    //  1 - veziyyet
    var st;
    if (!cur) {
      st = msg("warn", "Abunəniz yoxdur — pulsuz " + free + " şagird yeri. " +
        "Mövcud şagirdləriniz işləyir, yenisi əlavə olunmur.");
    } else if (cur.slug === "admin") {
      st = msg("ok", "Admin hesabı — abunə tələb olunmur.");
    } else if (over) {
      st = msg("warn", "Müddət bitib — güzəşt: " +
        Math.max(0, gr + left) + " gün. Sonra pulsuz " + free +
        " şagird yerinə düşür, mövcud şagirdlər qalır.");
    } else if (trial) {
      //  «Hədiyyə ay» -> «Hədiyyə ayı» (yiyelik sekilcisi catmirdi).
      //  Avtomatik hediyye ile adminin el ile verdiyi arasinda ferq
      //  QOYULMUR - muellim ucun ikisi de eynidir: pulsuz aydir.
      st = msg("ok", "Hədiyyə ayı — 0 ₼, şagird limiti yoxdur." +
        (left != null ? " Qalıb: " + left + " gün." : "") +
        (cur.ends ? " Bitmə: " + dateAz(cur.ends) + "." : ""));
    } else {
      st = msg("ok", "Abunə aktivdir." +
        (left != null ? " Qalıb: " + left + " gün." : "") +
        (cur.ends ? " Növbəti ödəniş: " + dateAz(cur.ends) + "." : ""));
    }

    var h =
      '<div class="card tight">' + st +
        '<div class="seat" style="margin:14px 0 0"><div>' +
          "<b>" + esc(cur ? cur.plan : "Hər şagird üçün") + "</b>" +
          '<div class="lbl">Şagird limiti yoxdur · hazır suallar · ' +
            "avtomatik test · analitika · siqnallar</div></div>" +
        '<span class="pill' + (cur && !over ? " on" : "") + '">' +
          (over ? "güzəşt"
                : (trial ? "hədiyyə" : (cur ? "aktiv" : "paketsiz"))) +
        "</span></div>" +
      "</div>" +
      '<div class="spacer"></div>' +

      //  2 - bu ayin hesabi
      "<h2>Bu ayın hesabı</h2>" +
      '<div class="card tight">' +
        '<div class="abn">' +
          '<div class="c"><b>' + n + "</b><span>aktiv şagird</span></div>" +
          '<span class="op">×</span>' +
          '<div class="c"><b>' + azn(per) + "</b><span>bir şagird / ay</span></div>" +
          (base ? '<span class="op">+</span>' +
                  '<div class="c"><b>' + azn(base) + "</b><span>baza haqqı</span></div>" : "") +
          '<span class="op">=</span>' +
          //  Hediyye ayinda pul tutulmur - qutuda NOVBETI ayin meblegi
          //  yazilir ki, muellim indiden bilsin.  "0 ₼" veziyyet
          //  setrinde onsuz da yazilib.
          '<div class="c sum"><b>' + azn(due) + "</b><span>" +
            (trial ? "beta bitəndən sonra aylıq" : "ayda") + "</span></div>" +
        "</div>" +
        '<p class="muted" style="margin:14px 0 0">Məbləği server hesablayır. ' +
          "Ödəniş günündəki aktiv şagird sayı əsas götürülür — ay ərzində " +
          "əlavə etdiyiniz şagird növbəti ayın hesabında görünür. " +
          "Dayandırılmış şagird pul tutmur." +
        "</p>" +
        //  172: mebleg gorunur - yaninda "hele odenis yoxdur" durmalidir
        (trial
          ? msg("info", betaQeyd({ odenis_start: v.odenis_start }))
          : "") +
      "</div>" +
      '<div class="spacer"></div>' +

      //  3 - qayda
      "<h2>Qayda</h2>" +
      '<div class="card tight"><ul class="rul" id="qayda">' +
        "<li><b>Şagird və valideyn ödəmir.</b> Qrupunuzdakı şagirddən və " +
          "onun valideynindən ödəniş istənmir.</li>" +
        "<li>Müəllim üçün pilləli paket yoxdur — <b>yalnız hər şagird üçün " +
          azn(per) + " / ay</b>. Şagird sayına məhdudiyyət qoyulmur.</li>" +
        "<li><b>Yeni müəllimə ilk ay hədiyyədir</b> — eyni məhsul, " +
          "limitsiz şagird, 0 ₼.</li>" +
        "<li>Vaxt bitəndə <b>" + gr + " gün güzəşt</b> verilir, ekranda " +
          "xatırlatma görünür.</li>" +
        "<li>" + esc(betaQeyd({ odenis_start: v.odenis_start })) + "</li>" +
        "<li>Güzəşt bitəndə hesab <b>pulsuz " + free + " şagird yerinə</b> " +
          "düşür: mövcud şagirdlər işləməkdə davam edir, yenisi əlavə " +
          "olunmur. Heç bir məlumat silinmir.</li>" +
      "</ul></div>" +
      '<div class="spacer"></div>' +

      //  4 - pulsuz hedd ile abunenin FERQI.  Muellim neyi itireceyini
      //  evvelceden bilmelidir (istifadeci: "bu mutleqdir").  Siyahi
      //  kodla uyusur: hansi RPC abunesiz imtina edir - db-de
      //  app.has_active_subscription yoxlamalari.
      "<h2>Pulsuz həddə düşəndə nə dəyişir</h2>" +
      '<div class="card tight">' + ferqCmp(v.free_limit) + "</div>" +
      '<div class="spacer"></div>' +

      //  5 - odenis
      '<div class="card">' +
        "<b>Necə ödəmək olar?</b>" +
        '<p class="muted" style="margin:8px 0 14px">Hələlik ödəniş əl ilə ' +
          "qəbul olunur: bizə yazın, köçürməni edin — abunəniz dərhal " +
          "uzadılsın. Kart ödənişi bankın öz səhifəsində açılacaq.</p>" +
        (wa
          ? '<a class="btn go" id="btnWa" target="_blank" rel="noopener" href="' +
            esc("https://wa.me/" + wa.replace(/[^0-9]/g, "") +
                "?text=" + encodeURIComponent(
                  "Salam! Bil10 abunəsini uzatmaq istəyirəm." +
                  (me ? " Hesab: " + me : ""))) +
            '">WhatsApp-la yazın</a>'
          : '<p class="muted">Əlaqə nömrəsi hələ təyin olunmayıb ' +
            "(config.js → CONTACT_WHATSAPP).</p>") +
      "</div>";

    bandHead({
      back: { id: "btnBack", label: "Əsas səhifə" }, eye: "Ödəniş",
      title: "Abunə",
      sub: "Ödəniş hər şagird üçün — nə qədər şagird, o qədər."
    });
    show(h);
    on("btnBack", "click", function () { goBack("#/"); });
  }

  /* ---------------------------------------------------------- admin */
  var admFlash = "";   // redraw-dan sonra bir defe gosterilen netice mesaji

  var F2 = null;   // 2FA veziyyeti (enabled/unlocked)

  function screenAdmin() {
    var live = guard();
    topTitle.textContent = "İdarəetmə";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_admin_2fa_status", {}).then(function (st2) {
      if (!live()) return;
      F2 = st2 || {};
      if (F2.enabled && !F2.unlocked) return drawAdmLock();
      Promise.all([
        sb.rpc("rpc_admin_stats", {}),
        sb.rpc("rpc_admin_accounts", { p_q: null }),
        sb.rpc("rpc_admin_reports", { p_status: "new" }),
        sb.rpc("rpc_admin_feedback", { p_status: "new" }),
        //  134: sual keyfiyyeti (kohne olsa serverde yenilenir)
        sb.rpc("rpc_admin_qstats", { p_flag: null, p_limit: 50, p_force: false })
          .catch(function () { return null; }),
        //  161: ziyaret saygaci (kohne bazada yoxdursa bolme cixmir)
        sb.rpc("rpc_admin_visits", { p_days: 30 }).catch(function () { return null; }),
        //  179: bazanin hecmi (kohne bazada yoxdursa kart cixmir)
        sb.rpc("rpc_admin_baza", {}).catch(function () { return null; }),
        //  180: suret olcusu (kohne bazada yoxdursa kart cixmir)
        sb.rpc("rpc_admin_suret", { p_days: 30 }).catch(function () { return null; }),
        //  202: aktivlesme hunisi (kohne bazada yoxdursa kart cixmir)
        sb.rpc("rpc_admin_huni", { p_days: 30 }).catch(function () { return null; }),
        //  217: kim kimi getirdi (kohne bazada yoxdursa bolme cixmir)
        sb.rpc("rpc_admin_ref", {}).catch(function () { return null; })
      ]).then(function (r) {
        if (!live()) return;
        drawAdmin(r[0] || {}, r[1] || [], r[2] || [], r[3] || [], r[4], r[5], r[6], r[7], r[8], r[9]);
      }).catch(function (e) { if (live()) show(msg("err", fail(e))); });
    }).catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }

  /* Kilid ekrani: Authenticator kodu ve ya birtefelik ehtiyat kod */
  function drawAdmLock() {
    show(
      '<div class="lock card">' +
        '<div class="lic">' + ic("lock") + "</div>" +
        "<h1>İdarəetmə kilidlidir</h1>" +
        '<p class="muted">Authenticator tətbiqindəki 6 rəqəmli kodu və ya ' +
          "birtəfəlik ehtiyat kodu daxil edin.</p>" +
        '<div class="lrow"><input id="ulCode" maxlength="9" autocomplete="one-time-code" ' +
          'placeholder="000000">' +
        '<button class="btn go" id="btnUl">Aç</button></div>' +
        '<div id="ulMsg"></div>' +
      "</div>"
    );
    var inp = $("ulCode");
    if (inp) inp.focus();
    function go() {
      if (busy) return;
      busy = true;
      sb.rpc("rpc_admin_unlock", { p_code: ($("ulCode") || {}).value || "" })
        .then(function (r) {
          busy = false;
          if (r && r.ok) return screenAdmin();
          $("ulMsg").innerHTML = msg("err", (r && r.err) || "Kod düzgün deyil.");
        }).catch(function (e) {
          busy = false;
          $("ulMsg").innerHTML = msg("err", fail(e));
        });
    }
    on("btnUl", "click", go);
    on("ulCode", "keydown", function (e) { if (e.key === "Enter") go(); });
  }

  /*  Idareetmede bolme: dolu olanda aciq, BOS olanda bir setire yigilir.
      Sebeb: uc bos kart dolu kart qeder yer tutur, admin her gun onlarin
      yanindan kecir.  Icine girmek yene mumkundur - kohne bildirislere
      baxmaq lazim ola biler.  */
  function admFold(basliq, say, ic, hid) {
    var n = Number(say) || 0;
    return '<details class="fold big"' + (n ? " open" : "") + ">" +
      "<summary" + (hid ? ' id="' + hid + '"' : "") + ">" + esc(basliq) +
        (n ? ' <span class="rcnt">' + n + "</span>"
           : ' <em class="ftik">təmizdir</em>') + "</summary>" +
      ic + "</details>";
  }

  /*  202: huni karti - qeydiyyat -> tesdiq -> giris -> qrup -> sagird ->
      test -> cehd -> pullu (son 30 gun).  Her pille: say + evvelki pilleye
      gore faiz.  Altda «qrup yaratmayanlar» - kime mesaj yazmali.  */
  function huniSection(h) {
    if (!h || !Number(h.registered)) return "";
    var steps = [["registered", "qeydiyyat"], ["confirmed", "e-poçt təsdiqi"], ["entered", "panelə giriş"],
                 ["grup", "qrup"], ["sagird", "şagird"], ["test", "test"], ["cehd", "şagird cavabı"], ["pullu", "ödəniş"]];
    //  faiz QEYDIYYATA gore - pilleler bir-birinden asili deyil (tesdiqsiz
    //  de girmek olur), evvelki pilleye gore faiz «—» verirdi
    var base = Number(h.registered) || 0;
    var cells = steps.map(function (st, i) {
      var n = Number(h[st[0]]) || 0;
      var p = i === 0 ? "" : Math.round(n * 100 / base) + "%";
      return '<div class="hstep' + (n ? "" : " zero") + '"><b>' + n + "</b><span>" + st[1] + "</span>" +
        '<i>' + p + "</i></div>";
    }).join("");
    var stuck = h.stuck || [];
    //  204: menbe bolgusu - linkdeki ?src=... qeydiyyata qeder gelir
    var SRC = { "": "birbaşa", wa: "WhatsApp", hemkar: "həmkar", kurs: "kurs", ig: "Instagram", kart: "nəticə kartı" };
    var srcs = Object.keys(h.src || {}).sort(function (a, b) { return (h.src[b] || 0) - (h.src[a] || 0); });
    var srcHtml = srcs.length > 1 || (srcs.length === 1 && srcs[0] !== "")
      ? '<div class="hsrc"><b>Haradan gəlib</b>' + srcs.map(function (k) {
          return '<em class="tg">' + esc(SRC[k] || k) + " · " + (h.src[k] || 0) + "</em>";
        }).join("") + "</div>"
      : "";
    /*  213: gundelik tekrarin iki reqemi.  D2 - ilk paketi bitirenin
        48 saat icinde ikinciye qayitmasi; bu, verdisin yaranib-
        yaranmadigini deyen yegane reqemdir.  Bitirme <75% olsa problem
        qayitmadan EVVEL baslayir (suallar cetin, ekran uzun).  */
    var tk = h.tekrar || null;
    var tkHtml = tk && Number(tk.basladi)
      ? '<div class="htk"><b>Gündəlik təkrar</b>' +
          '<em class="tg">' + (Number(tk.basladi) || 0) + " başladı</em>" +
          '<em class="tg">' + (Number(tk.bitirdi) || 0) + " bitirdi</em>" +
          (tk.bitirme != null
            ? '<em class="tg' + (Number(tk.bitirme) >= 75 ? " ok" : " bad") + '">bitirmə ' +
              Number(tk.bitirme) + "%</em>" : "") +
          (tk.d2 != null
            ? '<em class="tg' + (Number(tk.d2) >= 40 ? " ok" : (Number(tk.d2) >= 25 ? "" : " bad")) +
              '">D2 qayıtma ' + Number(tk.d2) + "% · " + (Number(tk.d2_baza) || 0) + " nəfərdən</em>"
            : '<em class="tg">D2 üçün hələ məlumat yoxdur</em>') +
        "</div>"
      : "";

    return '<h2>Huni <span class="muted">· son ' + (h.days || 30) + " gün · nümunə və admin sayılmır</span></h2>" +
      '<div class="card huni"><div class="hsteps">' + cells + "</div>" + tkHtml + srcHtml +
      (stuck.length
        ? '<div class="hstuck"><div class="hsh"><b>Qrup yaratmayanlar</b>' +
            '<span class="muted">' + stuck.length + " nəfər · ünvanı şübhəli olana məktub çatmır, " +
            "girməyənə yalnız WhatsApp qalır</span></div>" +
          //  siyahi uzanib getmesin - 320px-den sonra oz icinde surusur
          '<div class="hlist">' +
          stuck.map(function (x) {
            var nm = x.name || x.email || "", em = String(x.email || "");
            var dm = em.split("@")[1] || "";
            //  sehv yazilmis domen - tesdiq mektubu ora catmayacaq
            var bad = /^(gamil|gmial|gmal|gemail|gmai|gmali)\.com$|^gmail\.(ru|co|con)$|^mail\.tu$|^\.com$/.test(dm);
            return '<div class="hrow">' + av(nm) +
              '<div class="who"><b>' + esc(nm) + "</b>" +
                (x.name ? '<i>' + esc(em) + "</i>" : "") + "</div>" +
              '<div class="tags">' +
                (bad ? '<em class="tg bad">ünvan səhv?</em>' : "") +
                (x.src ? '<em class="tg">' + esc(SRC[x.src] || x.src) + "</em>" : "") +
                (x.confirmed ? '<em class="tg ok">təsdiqli</em>' : '<em class="tg no">təsdiq yox</em>') +
                (x.seen ? '<em class="tg ok">girib ' + agoAz(x.seen) + "</em>"
                        : '<em class="tg no">girməyib</em>') +
                '<em class="tg">' + agoAz(x.at) + "</em>" +
              "</div></div>";
          }).join("") + "</div></div>"
        : "") +
    "</div>";
  }

  function drawAdmin(st, rows, reps, fbs, qs, vs, bz, sr, hn, rf) {
    var plans = (st.plans && st.plans.length) ? st.plans
      : [{ slug: "sagird-basi", name: "Hər şagird üçün" }];
    bandHead({
      back: { id: "btnBack", label: "Əsas səhifə" }, eye: "Admin",
      title: "İdarəetmə", sub: "Hesablar, abunələr, hesabatlar, rəylər, ziyarətlər."
    });
    //  Hesablar cedveli 8 sutunludur - susmadaki 920px-de ad kesilirdi.
    //  show() sinfi silir, ona gore render-den SONRA elave olunur.
    setTimeout(function () { main.classList.add("wideadm"); }, 0);
    show(
      //  ---------------------------------------------------- BU GUN
      //  Admin sehifeni HER GUN acir - birinci gorduyu sey bugunku
      //  hereket olmalidir, ayarlar qutusu yox.
      '<h2 class="t1">Bu gün</h2>' +
      '<div class="tiles three" id="tBugun">' +
        '<div class="tile a"><b>' + (st.accounts_today || 0) +
          "</b><span>yeni qeydiyyat</span></div>" +
        '<div class="tile b"><b>' + (st.seen_today || 0) +
          "</b><span>giren müəllim</span>" +
          //  206: elə indi saytda olanlar (admin sayilmir)
          (function () {
            var n = (rows || []).filter(function (a) { return !a.admin && isNow(a.last_login); }).length;
            return n ? '<s class="tnow">' + n + " indi saytda</s>" : "";
          })() + "</div>" +
        '<div class="tile d"><b>' + (st.attempts_today || 0) +
          "</b><span>cəhd</span></div>" +
      "</div>" +

      //  ----------------------------------------------------- UMUMI
      "<h2>Ümumi</h2>" +
      '<div class="tiles" id="tUmumi">' +
        '<div class="tile a"><b>' + (st.accounts || 0) + "</b><span>hesab" +
          ((st.accounts_week || 0) > 0 ? " · +" + st.accounts_week + " bu həftə" : "") +
          "</span></div>" +
        //  138: pullu = yalniz odenisli; sinaq (pulsuz verilen paket) ayri;
        //  gelir yalniz odenisli abunelerden.  Numune nusxeleri hec bir
        //  sayda yoxdur (server cixarir).
        '<div class="tile b"><b>' + (st.paid_accounts || 0) + "</b><span>pullu · " +
          (st.trial_accounts || 0) + " sınaq · " +
          Math.max(0, (st.accounts || 0) - (st.paid_accounts || 0) - (st.trial_accounts || 0)) +
          " pulsuz</span></div>" +
        '<div class="tile c"><b>' + azn(st.mrr_minor || 0) +
          "</b><span>aylıq gəlir · yalnız ödənişli</span></div>" +
        '<div class="tile e"><b>' + (st.students || 0) +
          "</b><span>şagird · " + (st.seen_week || 0) + " girib (7 gün)</span></div>" +
      "</div>" +

      //  ------------------------------------------------------ HUNI
      huniSection(hn) +

      //  ---------------------------------------------------- ZIYARET
      //  Qrafik yuxaridadir: buyume gormek ucun acilan sehifedir.
      (vs ? visitsSection(vs) : "") +

      //  ------------------------------------------------------- BAZA
      //  179: Supabase tarifi hecme baglidir.  Admin ayda bir defe
      //  baxir - ona gore qrafik deyil, bir zolaq ve bir cumle.
      (bz ? bazaSection(bz) : "") +

      //  ------------------------------------------------------ SURET
      (sr ? suretSection(sr) : "") +

      //  --------------------------------------------------- TOVSIYE
      //  217: hediyye qerari saya baglidir - siyahi elə odur.
      refSection(rf) +

      //  --------------------------------------------------- HESABLAR
      '<div class="card tight">' +
        '<h2 class="ch">Hesablar</h2>' +
        //  Uzun izah bir defe oxunur, sonra hemise mane olur - yigilir.
        '<details class="fold"><summary>Necə işləyir?</summary>' +
          '<p class="muted">«Sınaq 1 ay · pulsuz» seçilmiş planı həmin hesaba pulsuz verir (gəlirə ' +
          "düşmür). «+1 ay / +6 ay · ödənişli» eyni planı <b>ödənişli</b> açır və <b>gəlirə düşür</b> " +
          "(sınaq sonra ödəyəndə «+1 ay · ödənişli» ilə ödənişliyə çevrilir). Eyni plan " +
          "aktivdirsə, müddət üstünə əlavə olunur. Nümunə nüsxələri " +
          "saylarda yoxdur, «Nümunə» süzgəcindədir; 24 saat sonra özü " +
          "silinir.</p>" +
        "</details>" +
        '<div class="fieldrow" style="margin:10px 0">' +
          '<div><input id="admQ" placeholder="Ad və ya e-poçtla axtar…"></div>' +
          '<div style="flex:0 0 230px"><select id="admPlan">' +
            plans.map(function (p) {
              return '<option value="' + esc(p.slug) + '">' + esc(p.name) + "</option>";
            }).join("") +
          "</select></div>" +
        "</div>" +
        '<div class="chips" id="admF">' +
          [["", "Hamısı"], ["pullu", "Pullu"], ["sinaq", "Sınaq"], ["pulsuz", "Pulsuz"],
           ["bitir", "Bitmək üzrə"], ["girmir", "Girməyənlər"], ["numune", "Nümunə"]]
            .map(function (f) {
              return '<button class="chip' + (f[0] === "" ? " on" : "") +
                '" data-f="' + f[0] + '">' + f[1] + "</button>";
            }).join("") +
        "</div>" +
        '<div id="admMsg">' + admFlash + "</div>" +
      "</div>" +
      '<div id="admList" class="card pad0">' + admRows(rows) + "</div>" +
      '<div class="spacer"></div>' +

      //  ----------------------------------------------------- DIQQET
      //  Bos bolme dolu bolme qeder yer tutmasin: sifir olanda bir
      //  setire yigilir, icine girmek yene mumkundur (kohne siyahilara
      //  baxmaq lazim ola biler).
      "<h2>Diqqət</h2>" +
      admFold("Sual bildirişləri", reps.length,
        '<div class="chips" id="repF">' +
          '<button class="chip on" data-rs="new">Yeni</button>' +
          '<button class="chip" data-rs="fixed">Düzəldilib</button>' +
          '<button class="chip" data-rs="rejected">Rədd edilib</button>' +
        "</div>" +
        '<div id="repList">' + (REPS_CACHE = reps, repCards(reps, "new")) + "</div>") +
      //  134: sual keyfiyyeti - cehdlerden siqnallar
      (qs ? admFold("Sual keyfiyyəti", Number((qs.counts || {}).all) || 0,
              qsSection(qs, true)) : "") +
      //  938: etiket ↔ real cetinlik (stats.p) - ayrica yuklenir, kohne bazada bolme cixmir
      '<div id="qlBox"></div>' +
      '<div id="skBox"></div>' +
      admFold("Bizə yazılanlar", fbs.length,
        '<div class="chips" id="fbF">' +
          [["new", "Yeni"], ["seen", "Baxılıb"], ["planned", "Planda"],
           ["done", "Edilib"], ["closed", "Bağlı"], ["all", "Hamısı"]].map(function (f) {
            return '<button class="chip' + (f[0] === "new" ? " on" : "") +
              '" data-fs="' + f[0] + '">' + f[1] + "</button>";
          }).join("") +
        "</div>" +
        '<div id="fbList">' + fbCards(fbs, "new") + "</div>", "fbH") +
      '<div class="spacer"></div>' +

      //  ---------------------------------------------------- AYARLAR
      //  Gunde bir defe baxilan seyler en asagida, yigilmis halda.
      "<h2>Ayarlar</h2>" +
      '<details class="fold big"><summary>Hədiyyə paket</summary>' +
        //  160: qosulana hediyye paket ayari (serverden doldurulur)
        '<div class="hedbox" id="hedBox"><span class="muted">Hədiyyə paket: yüklənir…</span></div>' +
      "</details>" +
      '<details class="fold big"><summary>Təhlükəsizlik</summary>' +
        '<div id="secBox">' + secCard() + "</div>" +
      "</details>"
    );
    admFlash = "";
    //  169: satisda tek qayda var - sagird basina
    var sel0 = $("admPlan");
    if (sel0 && sel0.querySelector('option[value="sagird-basi"]')) {
      sel0.value = "sagird-basi";
    }
    on("btnBack", "click", function () { goBack("#/"); });
    function admQuery() {
      var fb = document.querySelector("#admF .chip.on");
      sb.rpc("rpc_admin_accounts", {
        p_q: (($("admQ") || {}).value || "").trim() || null,
        p_f: (fb && fb.getAttribute("data-f")) || null
      }).then(function (rows2) {
        var box = $("admList");
        if (box) box.innerHTML = admRows(rows2 || []);
      }).catch(function () {});
    }
    var t = null;
    on("admQ", "input", function () {
      clearTimeout(t); t = setTimeout(admQuery, 350);
    });
    on("admF", "click", function (ev) {
      var b = ev.target.closest ? ev.target.closest(".chip") : null;
      if (!b) return;
      var cur = document.querySelector("#admF .chip.on");
      if (cur) cur.classList.remove("on");
      b.classList.add("on");
      admQuery();
    });
    bindAdm();
    bindRep();
    bindQs();
    loadQl();
    loadSk();
    loadHed();
    on("repF", "click", function (ev) {
      var b = ev.target.closest ? ev.target.closest(".chip") : null;
      if (!b) return;
      var cur = document.querySelector("#repF .chip.on");
      if (cur) cur.classList.remove("on");
      b.classList.add("on");
      var st2 = b.getAttribute("data-rs");
      sb.rpc("rpc_admin_reports", { p_status: st2 }).then(function (r) {
        REPS_CACHE = r || [];
        var box = $("repList");
        if (box) box.innerHTML = repCards(REPS_CACHE, st2);
      }).catch(function () {});
    });
    bindSec();
    on("fbF", "click", function (ev) {
      var b = ev.target.closest ? ev.target.closest(".chip") : null;
      if (!b) return;
      var cur = document.querySelector("#fbF .chip.on");
      if (cur) cur.classList.remove("on");
      b.classList.add("on");
      var st2 = b.getAttribute("data-fs");
      sb.rpc("rpc_admin_feedback", { p_status: st2 }).then(function (r) {
        var box = $("fbList");
        if (box) box.innerHTML = fbCards(r || [], st2);
      }).catch(function () {});
    });
    //  208: qutuya yazan kimi duyme «Cavabı göndər» olur, silinende geri
    on("fbList", "input", function (ev) {
      var ta = ev.target;
      if (!ta || ta.tagName !== "TEXTAREA") return;
      var card = ta.closest ? ta.closest(".fbc") : null;
      var b = card && card.querySelector("[data-fbsave]");
      if (b) b.textContent = ta.value.trim() ? "Cavabı göndər" : "Yadda saxla";
    });
    on("fbList", "click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-fbsave]") : null;
      if (!b || busy) return;
      var id = b.getAttribute("data-fbsave");
      var card = b.closest(".fbc");
      var sel = card.querySelector("select"), ta = card.querySelector("textarea");
      var m = card.querySelector(".fbcm");
      var WHO = card.getAttribute("data-who") || "müəllim panelini";
      busy = true; b.disabled = true;
      sb.rpc("rpc_admin_feedback_set", {
        p_id: id, p_status: sel.value, p_note: (ta.value || "").trim() || null
      }).then(function () {
        busy = false; b.disabled = false;
        card.classList.add("saved");
        m.innerHTML = msg("ok", ta.value.trim()
          ? "Cavab göndərildi — " + WHO + " açanda görəcək."
          : "Status yeniləndi.");
        var cur = document.querySelector("#fbF .chip.on");
        var fs = cur ? cur.getAttribute("data-fs") : "new";
        if (fs !== "all" && fs !== sel.value) {
          setTimeout(function () {
            card.remove();
            var h = $("fbH"), left = document.querySelectorAll("#fbList .fbc").length;
            //  #fbH artiq yigilan bolmenin basligidir (admFold) -
            //  say sifira dusende "təmizdir" nisani qayidir.
            if (h && fs === "new") {
              h.innerHTML = "Bizə yazılanlar" +
                (left ? ' <span class="rcnt">' + left + "</span>"
                      : ' <em class="ftik">təmizdir</em>');
            }
            if (!left) $("fbList").innerHTML = fbCards([], fs);
          }, 900);
        }
      }).catch(function (e) {
        busy = false; b.disabled = false;
        m.innerHTML = msg("err", fail(e));
      });
    });
  }

  /*  208: cavab KIME gedir - qutunun ipucu ve ugur mesaji ucun.
      Sagird/valideyn oz tetbiqinde, muellim profilinde gorur.  */
  function fbWho(r) {
    return r.author_type === "student" ? "şagird"
         : r.author_type === "parent" ? "valideyn" : "müəllim";
  }
  function fbPh(r) {
    return r.author_type === "teacher" || r.author_type === "admin"
      ? "Cavab — müəllim profilində görür"
      : "Cavab — " + fbWho(r) + " tətbiqində görür";
  }

  /* «Bizə yazılanlar» kartlari: kim · nov · sehife · tarix, metn,
     status + cavab.  Cavab yazan terefe catir (208). */
  function fbCards(rows, st) {
    if (!rows.length) {
      return '<div class="card"><p class="muted" style="margin:0">' +
        (st === "new" ? "Yeni müraciət yoxdur. 👌" : "Bu siyahı boşdur.") + "</p></div>";
    }
    var AT = { teacher: "müəllim", student: "şagird", parent: "valideyn",
               admin: "sizin mesajınız" };
    return rows.map(function (r) {
      var meta = [AT[r.author_type] || r.author_type];
      if (r.author_type === "admin") {
        if (r.account) meta.push("→ " + r.account);
        if (r.email) meta.push(r.email);
        meta.push(r.seen_at ? "oxuyub · " + dateAz(r.seen_at) : "hələ oxumayıb");
      }
      if (r.author_type === "teacher" && r.account) meta.push(r.account);
      if (r.author_type === "teacher" && r.email) meta.push(r.email);
      if (r.author_type !== "teacher" && r.account) meta.push(r.account);
      if (r["class"]) meta.push(r["class"]);
      if (r.page) meta.push("ekran: " + r.page);
      return '<div class="card fbc" data-id="' + esc(r.id) + '" ' +
        //  208: cavab kime gedir - ugur mesaji ucun
        'data-who="' + esc(r.author_type === "student" ? "şagird tətbiqini"
                          : r.author_type === "parent" ? "valideyn tətbiqini"
                          : "müəllim panelini") + '">' +
        '<div class="fbh"><span class="pill on">' + esc(fbKind(r.kind)) + "</span>" +
          "<b>" + esc(r.who || "") + "</b>" +
          '<span class="fbat">' + dateAz(r.at) + "</span></div>" +
        '<div class="qm">' + meta.map(function (x) { return "<span>" + esc(x) + "</span>"; })
          .join("<span>·</span>") + "</div>" +
        (r.reply_body
          ? '<div class="fbctx">' + ic("back") + "<div><b>Sizin mesajınıza cavab</b>" +
            esc(r.reply_body) + "</div></div>"
          : "") +
        '<p class="fbb">' + esc(r.body) + "</p>" +
        //  Oz mesajinizda status ve cavab qutusu menasizdir (istifadeci:
        //  «bu nə məna verir?») - yalniz «oxuyub / hələ oxumayıb» qalir
        (r.author_type === "admin"
          ? '<div class="fbseen' + (r.seen_at ? " seen" : "") + '">' +
              (r.seen_at ? ic("check") + "Oxuyub · " + dateAz(r.seen_at) : ic("clock") + "Hələ oxumayıb") +
            "</div>"
          //  208: sagird/valideyn cavabimizi oxuyub?  Cavab var, amma
          //  hele acmayibsa - «cavab gozleyir» deyil, «catdirildi»dir.
          : (r.note && (r.author_type === "student" || r.author_type === "parent")
              ? '<div class="fbseen' + (r.reply_seen_at ? " seen" : "") + '">' +
                  (r.reply_seen_at
                    ? ic("check") + "Cavabı oxudu · " + dateAz(r.reply_seen_at)
                    : ic("clock") + "Cavab göndərildi — hələ açmayıb") +
                "</div>"
              : "") +
            '<div class="fbact">' +
          "<select>" + Object.keys(FB_ST).map(function (k) {
            return '<option value="' + k + '"' + (k === r.status ? " selected" : "") + ">" +
              FB_ST[k] + "</option>";
          }).join("") + "</select>" +
          //  208: duyme qeyd saxlamir, MESAJ gonderir - adi da onu desin
          //  (bos qutuda yalniz status deyisir, onda «Yadda saxla»).
          '<textarea rows="2" maxlength="1000" placeholder="' + esc(fbPh(r)) + '">' +
            esc(r.note || "") + "</textarea>" +
          '<button class="btn sm" data-fbsave="' + esc(r.id) + '">' +
            (r.note ? "Cavabı göndər" : "Yadda saxla") + "</button>" +
        "</div>") +
        '<div class="fbcm"></div>' +
      "</div>";
    }).join("");
  }

  function admRows(rows) {
    if (!rows.length) {
      return '<div class="empty"><div class="ic">' + ic("group") + "</div>" +
        "<b>Hesab tapılmadı</b></div>";
    }
    /*  Cedvel: siyahi boyudukce setirler bir-birine qarismasin
        (istifadeci).  Telefonda EYNI markup CSS ile karta cevrilir -
        ayri kod yoxdur; her xanaya data-l basligi yazilir, CSS onu
        ::before ile gosterir.  .admr, data-em, data-stop, .lg-* qalir -
        e2e onlari oxuyur.  */
    var bas = "<thead><tr>" +
      '<th class="c">#</th><th>Müəllim</th><th>Paket</th>' +
      "<th>Müddət</th>" +
      '<th class="c">Şagird</th><th>Son giriş</th><th></th></tr></thead>';
    return '<table class="admt"><colgroup>' +
      //  Yalniz «Müəllim» serbestdir - ad ve e-poct en uzun mezmundur,
      //  artiq en ora getsin.  Sag terefdeki sutunlar sabitdir, ona gore
      //  aralarinda bosluq acilmir.
      '<col style="width:34px"><col><col style="width:184px">' +
      //  «Şagird» sutunu genislendirildi (86 -> 112): alt setre «N qrup»
      //  da elave olundu, 86px-de soz-soz qirilirdi.
      '<col style="width:120px"><col style="width:112px">' +
      '<col style="width:158px"><col style="width:44px"></colgroup>' + bas + "<tbody>" +
      rows.map(function (a, ix) {
      var pl = a.plan, badge, muddet = "—", gq = null;
      //  138: admin sahibli hesab daimidir - plan ve duyme lazim deyil;
      //  numune nusxesi anonimdir (e-poct yox), ona abune acilmaz
      if (a.admin) {
        badge = '<span class="pb y">admin · daimi</span>';
        muddet = '<span class="mut">daimi</span>';
      } else if (a.demo) {
        badge = '<span class="pb s">nümunə</span>';
        muddet = '<span class="mut">özü silinir</span>';
      } else if (pl) {
        //  bitmesine 7 gunden az qalibsa narinci - uzatmaq vaxtidir
        gq = pl.ends
          ? Math.max(0, Math.ceil((new Date(pl.ends).getTime() - Date.now()) / 86400000))
          : null;
        //  basqa ilin tarixine il de yazilir - "25 avq 2027" cashdirmasin
        var yr = "";
        if (pl.ends) {
          var ed = new Date(pl.ends);
          if (!isNaN(ed) && ed.getFullYear() !== new Date().getFullYear()) {
            yr = " " + ed.getFullYear();
          }
        }
        //  sinaq (pulsuz verilen paket) goy nisanla - odenisliden secilsin
        var trial = pl.status === "trialing";
        badge = '<span class="pb ' + (trial ? "s" : "y") + '">' +
          (trial ? "sınaq · " : "") + esc(pl.name) + "</span>";
        //  «Bitir» ve «Qalan» BIR sutunda: iki reqem yanasi oxunur,
        //  sutun sayi 8-den 7-ye dusur, setir alcalir.
        if (pl.ends) {
          muddet = '<b class="qg' + (gq < 7 ? " az" : "") + '">' + gq + " gün</b>" +
            '<s class="mut">' + dateAz(pl.ends) + yr + "</s>";
        }
      } else {
        badge = '<span class="pb n">paketsiz</span>';
      }
      /*  216: mesaj qutusu ile «Dayandır» YANASI idi - telefonda sehven
          vurmaq asan idi (istifadeci, 19.09).  Uc deyisiklik:
            1. «Dayandır» mesajin ALTINA kecdi ve <details> icindedir -
               qesdən acmaq lazimdir;
            2. mesaj qutusunun ustunde KIME yazildigi yazilir - evvel
               hec yerde gorunmurdu;
            3. abune duymeleri oz setrinde qalir.  */
      var ops = (a.admin || a.demo) ? "" :
        '<div class="rops">' +
          //  03.10 (Samir test): «+1 ay» tund, «Sinaq» solgun idi - pulsuz ay vermek isteyen odenisliye basdi,
          //  panel «ayliq gelir»de 3 AZN gosterdi.  Indi SINAQ birinci ve tund, ODENISLI duymeler solgun
          //  ve adlarinda «odenisli» yazir.
          '<button class="btn sm" data-m="1" data-trial="1">Sınaq 1 ay · pulsuz</button>' +
          '<button class="btn sm ghost" data-m="1">+1 ay · ödənişli</button>' +
          '<button class="btn sm ghost" data-m="6">+6 ay · ödənişli</button>' +
        "</div>" +
        //  199: muellime mesaj - Icmalinin ustunde kart kimi cixir
        '<div class="rmsg"><b class="rmsgh">' + esc(a.name || a.email || "") +
          " — mesaj</b>" +
          '<textarea rows="3" maxlength="2000" ' +
            'placeholder="Yazdığınızı müəllim İcmalında görəcək"></textarea>' +
          '<button class="btn sm go" data-msg="1">Mesaj göndər</button></div>' +
        (pl
          ? '<details class="rdz"><summary>Təhlükəli əməliyyat</summary>' +
              '<button class="btn sm ghost arch" data-stop="1">Abunəni dayandır</button>' +
            "</details>"
          : "");
      //  «0 ş · 1 t · 0 c» oxunmurdu (istifadeci).  Indi esas reqem
      //  SAGIRD sayidir, altinda yalniz SIFIR OLMAYAN qalanlar yazilir.
      //  QRUP SAYI (istifadeci, 2026-09-11): «qeydiyyatdan kecib, amma
      //  qrup qurub?» sualina cavab hemise bazadan sorusulurdu.  Reqem
      //  serverden onsuz da gelirdi (rpc_admin_accounts -> groups),
      //  sadece cekilmirdi.  Bos hesabda «qrup yoxdur» ACIQ yazilir:
      //  «0 şagird» iki ayri hal ola biler - qrupu qurub sagird elave
      //  etmeyib, ya da hec ne etmeyib.  Bunlar eyni sey deyil.
      var ist = [];
      if (a.groups) ist.push(a.groups + " qrup");
      else if (!a.students) ist.push("qrup yoxdur");
      if (a.tests) ist.push(a.tests + " test");
      if (a.attempts) ist.push(a.attempts + " cəhd");
      return '<tr class="admr" data-em="' + esc(a.email || "") + '">' +
        '<td class="c num">' + (ix + 1) + "</td>" +
        '<td data-l="Müəllim"><div class="who">' + av(a.name) +
          '<div><b title="' + esc(a.name) + '">' + esc(a.name) + "</b>" +
          '<i title="' + esc(a.email || "") + '">' + esc(a.email || "") +
          "</i></div></div></td>" +
        '<td data-l="Paket">' + badge + "</td>" +
        '<td data-l="Müddət" class="mdt">' + muddet + "</td>" +
        '<td class="c nums" data-l="Şagird"><b>' + (a.students || 0) + "</b>" +
          (ist.length ? '<s class="mut">' + ist.join(" · ") + "</s>" : "") + "</td>" +
        //  Muellim girisi esas siqnaldir - 7 gundur girmeyen narinci.
        //  Sagird girisi yalniz HEC VAXT olanda maraqlidir (hesab bos
        //  qalib), ona gore o hal ayrica yazilir.
        '<td data-l="Son giriş"><i class="lg">' +
          //  206: 5 deqiqeden teze giris = «indi saytda» (panel 3
          //  deqiqede bir nebz gonderir)
          (isNow(a.last_login)
            ? '<span class="lg-now">indi saytda</span>'
            : '<span class="' + seenCls(a.last_login) + '">' + whenAz(a.last_login) + "</span>") +
          //  Sagird girisi yalniz SAGIRDI OLAN hesabda menalidir -
          //  bos hesabda "şagird hələ girməyib" xeberdarligi yanlis
          //  siqnaldir (hele qrup da qurulmayib).
          (a.student_login
            ? '<s class="mut">şagird: ' + whenAz(a.student_login) + "</s>"
            : (a.students
                ? '<s class="mut sno">şagird hələ girməyib</s>'
                : '<s class="mut">şagird yoxdur</s>')) +
          //  174: valideyn ekrani neqeder islenir?  Qiymet qerari bu
          //  reqemden asilidir, ona gore SON GIRIS sutununda tarixi ile
          //  yazilir.  Hec bir valideyn girmeyibse setir yazilmir -
          //  cedvel nahaq yere uzanmasin.
          (a.parent_login
            ? '<s class="mut">valideyn: ' + whenAz(a.parent_login) +
              (a.parents > 1 ? " (" + a.parents + ")" : "") + "</s>"
            : "") + "</i></td>" +
        '<td class="c">' + (ops
          ? '<details class="rmenu"><summary aria-label="Əməliyyatlar">···</summary>' +
            '<div class="rm">' + ops + "</div></details>"
          : "") + "</td></tr>";
    }).join("") + "</tbody></table>";
  }

  /* Giris vaxti saatla: "bu gun 14:32", "dunen 09:10"; 2 gunden kohne
     yalniz gun (saat artiq menasizdir) */
  function whenAz(iso) {
    var t = agoAz(iso);
    if (!iso) return t;
    var d = new Date(iso);
    if (isNaN(d) || (Date.now() - d.getTime()) > 2 * 86400000) return t;
    var hh = d.getHours(), mm = d.getMinutes();
    return t + " " + (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm;
  }
  function isNow(iso) {
    return !!iso && (Date.now() - new Date(iso).getTime()) < 5 * 60000;
  }
  function seenCls(iso) {
    if (!iso) return "lg-no";
    var g = (Date.now() - new Date(iso).getTime()) / 86400000;
    return g > 7 ? "lg-old" : "lg-ok";
  }

  /* 160: hediyye paket ayari - oxu/yaz */
  function loadHed(cfg) {
    var box = $("hedBox");
    if (!box) return;
    var p = cfg ? Promise.resolve(cfg) : sb.rpc("rpc_admin_hediyye", {});
    p.then(function (v) {
      v = v || {};
      if (!$("hedBox")) return;
      $("hedBox").innerHTML =
        "<b>Hədiyyə paket</b> <span class=\"muted\">— qeydiyyatdan keçən repetitor/məktəbə " +
        "«Hər şagird üçün» paketi sınaq kimi açılır: şagird limiti yoxdur, " +
        "gəlirə düşmür.</span>" +
        '<div class="hedrow">' +
          '<label><select id="hedOn"><option value="1"' + (v.on ? " selected" : "") + ">açıq</option>" +
            '<option value="0"' + (!v.on ? " selected" : "") + ">bağlı</option></select></label>" +
          '<label><input id="hedDays" type="number" min="1" max="365" value="' + (Number(v.days) || 30) + '"> gün</label>' +
          '<label>təklif bitir <input id="hedBeta" type="date" value="' + esc(v.beta_until || "") + '"></label>' +
          '<button class="btn sm" id="hedSave">Saxla</button>' +
        "</div>" +
        //  168: tarix TEKLIFIN son gunudur, abunenin bitme tarixi DEYIL.
        //  Evvel eksi idi ve caşdiricı olurdu: sentyabrda qosulan
        //  muellim 30 gun evezine yanvara qeder alirdi.
        '<p class="muted" style="margin:6px 0 0">Hər yeni müəllim <b>' +
          (Number(v.days) || 30) + " gün</b> alır. Tarix — <b>təklifin son günü</b>: " +
          (v.beta_until
            ? esc(v.beta_until) + "-dən sonra qeydiyyatdan keçənə hədiyyə verilmir."
            : "boşdursa təklif müddətsizdir.") +
          " Lazım olsa ayrıca «Sınaq 1 ay · pulsuz» ilə özünüz uzada bilərsiniz.</p>";
      on("hedSave", "click", function () {
        if (busy) return;
        var beta = ($("hedBeta") || {}).value || "";
        var args = { p_on: ($("hedOn") || {}).value === "1",
                     p_days: Number(($("hedDays") || {}).value) || 30,
                     p_beta_until: beta || null, p_clear_beta: !beta };
        busy = true;
        sb.rpc("rpc_admin_hediyye", args).then(function (v2) {
          busy = false;
          admFlashHed("Hədiyyə ayarı saxlanıldı.");
          loadHed(v2);
        }).catch(function (e) { busy = false; $("admMsg").innerHTML = msg("err", fail(e)); });
      });
    }).catch(function () {
      if ($("hedBox")) $("hedBox").innerHTML = '<span class="muted">Hədiyyə paket ayarı yüklənmədi (db/160 tətbiq olunmayıb?).</span>';
    });
  }
  function admFlashHed(t) { var m = $("admMsg"); if (m) m.innerHTML = msg("ok", t); }

  function bindAdm() {
    var box = $("admList");
    if (!box || box.dataset.bound) return;
    box.dataset.bound = "1";
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button") : null;
      if (!b || busy) return;
      var row = b.closest(".admr");
      if (!row) return;
      var em = row.getAttribute("data-em");
      var call, args;
      if (b.getAttribute("data-msg")) {
        var ta = b.parentNode.querySelector("textarea");
        var body = ((ta && ta.value) || "").trim();
        if (body.length < 10) {
          $("admMsg").innerHTML = msg("warn", "Mesaj çox qısadır — ən azı 10 simvol.");
          if (ta) ta.focus();
          return;
        }
        call = "rpc_admin_message"; args = { p_email: em, p_body: body };
      } else if (b.getAttribute("data-stop")) {
        //  216: tesdiqde AD da olsun - bir-birine oxsar e-poctlar var
        var nm = (row.querySelector(".who b") || {}).textContent || "";
        if (!confirm((nm ? nm + "\n" : "") + em +
                     "\n\nAbunəni DAYANDIRMAQ? Müəllim pullu imkanları itirəcək.")) return;
        call = "rpc_admin_stop"; args = { p_email: em };
      } else {
        var sel = $("admPlan");
        var ay = Number(b.getAttribute("data-m")) || 1;
        var ad = (sel && sel.selectedIndex >= 0)
          ? sel.options[sel.selectedIndex].text : "";
        var trial = !!b.getAttribute("data-trial");
        if (!confirm(em + " → " + ad + " (+" + ay + " ay" +
                     (trial ? ", SINAQ — pulsuz, gəlirə düşmür" : ", ÖDƏNİŞLİ — gəlirə düşür") + "). Açılsın?")) return;
        call = "rpc_admin_grant";
        args = { p_email: em, p_plan: (sel || {}).value || "sagird-basi",
                 p_months: ay, p_trial: trial };
      }
      busy = true; b.disabled = true;
      sb.rpc(call, args).then(function (res) {
        busy = false;
        admFlash = msg("ok", em + (call === "rpc_admin_message"
          ? " — mesaj göndərildi, müəllim İcmalında görəcək."
          : " — yerinə yetirildi" +
            (res && res.ends ? ". Qüvvədədir: " + dateAz(res.ends) : "") + "."));
        screenAdmin();
      }).catch(function (e) {
        busy = false; b.disabled = false;
        $("admMsg").innerHTML = msg("err", fail(e));
      });
    });
  }


  /* ================================================================
     ZIYARETLER (db/161): ana sehife/beledci baxislari, unikal ziyaretci,
     demo klikleri, qeydiyyat - 30 gunluk sutun qrafiki + huni.
     Tek seriya (unikal ziyaretci) - legenda lazim deyil, basliq deyir.
     ================================================================ */
  /*  BAZANIN HECMI (db/179) - yalniz admin ekraninda.
      Niye zolaq: "47 MB" tek basina hec ne demir; yanindaki sual
      "500 MB-in ne qederi?"dir.  Zolaq bunu bir baxisda deyir.
      Niye BAYT ve SAY birlikde: bayt TEXMINIDIR (Postgres setir-setir
      bayt saymir, cedvelin orta setir olcusu vurulur), say ise
      deqiqdir.  Az data olanda bayt yanilda biler - o zaman sayla
      yoxlanilir.  Bunu ekranda gizletmirik, yanina yazilir.  */
  /*  Gunu oxunan muddete cevirir.  «111 ay» reqemdir, melumat deyil -
      iki ildən sonra il ile yazilir.  */
  function muddet(gun) {
    if (gun < 60) return Math.round(gun) + " gün";
    if (gun < 730) return Math.round(gun / 30) + " ay";
    if (gun > 3650) return "10 ildən çox";
    return Math.round(gun / 365) + " il";
  }

  /*  SURET (db/180).  Bir reqem yetmir: ortalama bir yavas acilisi
      gizledir.  Ona gore KOVALAR gosterilir - «neçəsi 2 saniyədən
      uzun çəkdi».  Qerar veren reqem odur, ortalama deyil.
      Hedler: 2 s-e qeder yaxsi, 4 s-e qeder dozulen, ondan sonra
      muellim «yavas» deyir (Google-un LCP hedleri de bu araliqdadir). */
  /*  217: TOVSIYELER - kim kimi getirdi.  «Hemkarina gonder» linkinde
      muellimin kodu gedir; buradaki say hediyye ucun yeganə dogru
      menbedir.  Hec kim getirmeyibse bolme cixmir - bos kart yerdir.  */
  function refSection(rf) {
    if (!rf || !rf.length) return "";
    return '<div class="card tight"><h2 class="ch">Tövsiyələr</h2>' +
      '<p class="muted" style="margin:0 0 10px">«Həmkarına göndər» linki ilə ' +
        "gələnlər. Hədiyyə qərarı bu siyahıya görə verilir.</p>" +
      '<div class="card pad0">' + rf.map(function (r) {
        var kim = (r.kim || []).map(function (g) {
          return esc(g.ad || "") + (g.gun ? " · " + dateAz(g.gun) : "");
        }).join(" · ");
        return '<div class="trow"><div class="g"><b>' + esc(r.ad || "") + "</b>" +
          "<i>" + esc(kim) + "</i></div>" +
          '<span class="pctv pvh">' + (Number(r.n) || 0) + "</span></div>";
      }).join("") + "</div>" +
      '<div class="spacer"></div>';
  }

  function suretSection(sr) {
    var n = Number(sr.n) || 0;
    if (!n) {
      return '<div class="card sr"><h2 class="ch">Sürət</h2>' +
        '<p class="muted" style="margin:0">Hələ ölçü yoxdur. Müəllim panelə ' +
        "girdikcə burada ilk açılışın nə qədər çəkdiyi görünəcək.</p></div>" +
        '<div class="spacer"></div>';
    }
    var k = sr.kova || [0, 0, 0, 0, 0];
    function f(i) { return n > 0 ? (Number(k[i]) || 0) / n * 100 : 0; }
    var yaxsi = f(0) + f(1);            // < 2 s
    var yavas = f(3) + f(4);            // >= 4 s
    var orta = Number(sr.orta) || 0;
    function san(ms) {
      ms = Number(ms) || 0;
      return ms < 1000 ? ms + " ms"
                       : (ms / 1000).toFixed(1).replace(".", ",") + " s";
    }
    var hal = yavas >= 10 ? ["pis", "yavaş"]
            : (yaxsi >= 75 ? ["yax", "yaxşı"] : ["orta", "dözülən"]);
    var kovalar = [
      ["s1", "1 saniyəyə qədər", f(0)],
      ["s2", "1–2 saniyə", f(1)],
      ["s3", "2–4 saniyə", f(2)],
      ["s4", "4–8 saniyə", f(3)],
      ["s5", "8 saniyədən çox", f(4)]
    ];
    return '<div class="card sr"><h2 class="ch">Sürət</h2>' +
      '<div class="srh"><b>' + san(orta) + "</b>" +
        '<span class="srb ' + hal[0] + '">' + hal[1] + "</span>" +
        "<span>orta ilk açılış · " + n + " ölçü · son " +
        (Number(sr.gun) || 30) + " gün</span></div>" +
      '<div class="bzbar">' + kovalar.map(function (x) {
        return '<i class="' + x[0] + '" style="width:' + x[2].toFixed(2) + '%"></i>';
      }).join("") + "</div>" +
      '<ul class="bzleg">' + kovalar.map(function (x) {
        return '<li><s class="' + x[0] + '"></s><span class="bl">' + x[1] +
          "</span><b>" + Math.round(x[2]) + "%</b></li>";
      }).join("") + "</ul>" +
      '<p class="bznote">' +
        (yavas >= 10
          ? "Açılışların <b>" + Math.round(yavas) + "%-i 4 saniyədən uzun</b> çəkib — " +
            "müəllim bunu «yavaş» kimi hiss edir."
          : "Açılışların <b>" + Math.round(yaxsi) + "%-i 2 saniyəyə qədər</b> bitib.") +
        (Number(sr.max) ? " Ən uzunu <b>" + san(sr.max) + "</b>." : "") +
      "</p>" +
      '<details class="fold"><summary>Nə ölçülür?</summary>' +
        '<p class="muted">Səhifə açılmağa başlayandan İcmal ekranı <b>işlək</b> ' +
        "olana qədər keçən vaxt — müəllimin gözlədiyi andır. Ölçü onun " +
        "brauzerində götürülür, bizim serverdə yox: internetin sürəti də, " +
        "telefonun yavaşlığı da rəqəmə daxildir. Sonrakı keçidlər ölçülmür — " +
        "onlar onsuz da sürətlidir. Sessiya başına bir ölçü. " +
        "<b>Yalnız İcmal ilə açılan sessiya sayılır</b> — başqa ekranla " +
        "(məsələn İdarəetmə linki ilə) açılanda ölçü götürülmür: təxmin " +
        "yazmaqdansa yazmamaq düzdür. " +
        "<b>Giriş formasında keçən vaxt sayılmır</b> — orada ölçülən şey " +
        "insanın yazma sürəti olardı; giriş tamamlanandan sonra yenidən " +
        "başlayır. Arxa fonda qalmış səhifənin ölçüsü də atılır. " +
        "<b>Sizin öz açılışlarınız da sayılır</b> (ziyarət sayğacından fərqli " +
        "olaraq): burada sual «neçə nəfər» yox, «nə qədər çəkdi»dir.</p>" +
      "</details>" +
      "</div>" +
      '<div class="spacer"></div>';
  }

  function bazaSection(b) {
    var LIM = 500 * 1024 * 1024;              // Supabase Free heddi
    var db = Number(b.db) || 0;
    //  179: az data olanda server bayt yerine null gonderir - ekran da
    //  «—» yazir.  Yalanci reqem bu kartda en pis seydir: kart elə
    //  plan qurmaq ucundur.
    var olcu = b.olculur !== false;
    function bt(x) { return (x === null || x === undefined) ? "—" : bayt(x); }
    function pay(x) { return db > 0 ? Math.max(0, (Number(x) || 0) / db * 100) : 0; }
    function qr(g) {                          // «12 cavab · 3 şagird»
      g = g || {};
      var a = [];
      if (Number(g.cavab)) a.push(Number(g.cavab) + " cavab");
      if (Number(g.sagird)) a.push(Number(g.sagird) + " şagird");
      return a.length ? a.join(" · ") : "boş";
    }
    function bx(g) {
      g = g || {};
      return (g.bayt === null || g.bayt === undefined) ? null : Number(g.bayt);
    }
    var hisse = [
      ["k1", "Bank", Number(b.bank) || 0, "sabit xərc — istifadəçidən asılı deyil"],
      ["k2", "Pullu hesablar", bx(b.pullu),  qr(b.pullu)],
      ["k3", "Pulsuz hesablar", bx(b.pulsuz), qr(b.pulsuz)],
      ["k4", "Nümunə hesablar", bx(b.demo),   qr(b.demo)],
      ["k5", "Sistem", Number(b.qalan) || 0, "auth, indekslər, jurnal"]
    ];
    var art = Number(b.artim30) || 0;
    var gun = b.gun500 === null || b.gun500 === undefined ? null : Number(b.gun500);
    var qeyd;
    if (!olcu) {
      //  Server "hele olculmur" deyib - uydurma reqem yazmiriq.
      qeyd = "İstifadəçi datası hələ azdır: bölgü <b>ölçülmür</b>. " +
        "Cavab sayı 1000-i keçəndə baytlar da görünəcək — o vaxta qədər " +
        "saylara baxın.";
    } else if (!art) {
      qeyd = "Son 30 gündə yeni cavab yazılmayıb — artım hesablanmır.";
    } else {
      qeyd = "Son 30 gündə <b>+" + bayt(art) + "</b>. Bu sürətlə 500 MB-a " +
        (gun === null ? "çatmır" : "<b>" + muddet(gun) + "</b> qalıb") + ".";
    }
    return '<div class="card bz" id="bazaCard">' +
      '<h2 class="ch">Baza</h2>' +
      '<div class="bzh"><b>' + bayt(db) + "</b>" +
        "<span>500 MB-dan <b>" + Math.round(db / LIM * 100) + "%</b> · " +
        "8 GB-dan " + (db / (8 * 1024 * 1024 * 1024) * 100).toFixed(1).replace(".", ",") +
        "%</span></div>" +
      '<div class="bzbar">' + hisse.map(function (x) {
        return '<i class="' + x[0] + '" style="width:' + pay(x[2]).toFixed(2) + '%"></i>';
      }).join("") + "</div>" +
      '<ul class="bzleg">' + hisse.map(function (x) {
        return '<li><s class="' + x[0] + '"></s><span class="bl">' + x[1] +
          "</span><b>" + bt(x[2]) + "</b><i>" + esc(x[3]) + "</i></li>";
      }).join("") + "</ul>" +
      '<p class="bznote">' + qeyd + "</p>" +
      '<details class="fold"><summary>Rəqəmlər necə hesablanır?</summary>' +
        '<p class="muted">Baytlar <b>təxminidir</b>: Postgres hər sətrin hansı ' +
        "hesaba aid olduğunu bayt-bayt saymır, ona görə cədvəlin orta sətir " +
        "ölçüsü (indekslərlə birlikdə) həmin hesabın sətir sayına vurulur. " +
        "Cavab və şagird <b>sayları dəqiqdir</b> — az data olanda ölçüyə yox, " +
        "onlara baxın. «Sistem» bölünməyən qalıqdır: auth cədvəlləri, " +
        "indeks boşluqları, daxili jurnallar." +
        (Number(b.bpr) ? " Bir cavablanan sual ≈ <b>" + bayt(Number(b.bpr)) + "</b>." : "") +
        " Cavab sayı 1000-dən azdırsa bayt <b>hesablanmır</b>: boş səhifələr " +
        "və indekslər az sətrə bölünəndə rəqəm on dəfələrlə şişir.</p>" +
      "</details>" +
      "</div>" +
      '<div class="spacer"></div>';
  }

  function visitsSection(vs) {
    var t = vs.today || {}, w = vs.d7 || {}, m = vs.d30 || {};
    var days = vs.days || [];
    var ev = vs.events || {};
    var demo = (Number(ev.demo_muellim) || 0) + (Number(ev.demo_sagird) || 0) + (Number(ev.demo_valideyn) || 0);
    //  187: NEFER ve KLIK ayri seylerdir.  Bir nefer ucunu de acirsa
    //  klik 3-dur, adam 1.  Hunide adam sayilir.
    var dnef = Number((vs.d30 || {}).demo_uniq) || 0;
    var mx = 0;
    days.forEach(function (d) { if ((Number(d.uniq) || 0) > mx) mx = Number(d.uniq) || 0; });
    var imax = -1;
    days.forEach(function (d, i) { if (mx > 0 && Number(d.uniq) === mx && imax < 0) imax = i; });
    function tile(cls, a, lbl) {
      return '<div class="tile ' + cls + '"><b>' + (a.views || 0) + "</b><span>" + lbl +
        " · " + (a.uniq || 0) + " unikal</span></div>";
    }
    var bars = days.map(function (d, i) {
      var u = Number(d.uniq) || 0, h = mx ? Math.max(u ? 6 : 2, Math.round(u * 100 / mx)) : 2;
      //  her 7 gunde bir etiket; sonuncu yalniz evvelkinden 4+ gun uzaqdirsa
      var last = days.length - 1;
      var lbl = (i % 7 === 0 || (i === last && last % 7 >= 4)) ? dateAz(d.day) : "";
      return '<div class="vb" title="' + esc(dateAz(d.day)) + ": " + (d.views || 0) + " baxış, " + u +
        " unikal, " + (d.demo || 0) + " demo, " + (d.signup || 0) + ' qeydiyyat">' +
        '<i style="height:' + h + '%"' + (u ? "" : ' class="z"') + "></i>" +
        (i === imax && mx ? "<em>" + u + "</em>" : "") +
        "<s>" + esc(lbl) + "</s></div>";
    }).join("");
    var uniq30 = Number(m.uniq) || 0, sign30 = Number(m.signup) || 0;
    //  faiz yalniz menali olanda (qeydiyyat <= unikal); 162: qeydiyyat
    //  saygac baslayandan sayilir - evvelki hesablar huniye dusmur
    var conv = (uniq30 && sign30 <= uniq30) ? Math.round(sign30 * 100 / uniq30) : -1;
    //  numuneye giren neferin ziyaretcilere nisbeti - huninin BIRINCI
    //  deliyi buradadir: giren coxdursa problem numunede yox, formada;
    //  girmirse problem ana sehifededir.
    var dkon = (uniq30 && dnef <= uniq30) ? Math.round(dnef * 100 / uniq30) : -1;
    return "<h2>Ziyarətlər</h2>" +
      '<div class="tiles" id="vsTiles">' +
        tile("a", t, "bu gün") + tile("b", w, "7 gün") + tile("c", m, "30 gün") +
        '<div class="tile d"><b>' + dnef + "</b><span>nümunəyə girib · 30 gün" +
          (demo ? " · " + demo + " klik" : "") + "</span></div>" +
      "</div>" +
      '<div class="card" id="vsCard">' +
        '<div class="vhead"><b>Unikal ziyarətçi, gün üzrə</b><span class="muted">ana səhifə + bələdçi · son ' + days.length + " gün</span></div>" +
        '<div class="vchart">' + bars + "</div>" +
        '<p class="muted vfun">Son 30 gün: <b>' + uniq30 + "</b> unikal ziyarətçi → <b>" + dnef +
          "</b> nəfər nümunəyə girib" + (dkon >= 0 ? " (" + dkon + "%)" : "") +
          " → <b>" + sign30 + "</b> qeydiyyat" + (conv >= 0 ? " (" + conv + "%)" : "") +
          ". Klik bölgüsü: müəllim " + (ev.demo_muellim || 0) + " · şagird " + (ev.demo_sagird || 0) +
          " · valideyn " + (ev.demo_valideyn || 0) + " · panelə keç " + (ev.panel || 0) +
          " · bələdçi " + (ev.beledci || 0) +
          //  186: altliqdaki elaqe klikleri.  «Bizə yazmağa cəhd etdi»
          //  ayrica siqnaldir - baxib gedenle eyni sey deyil.
          " · WhatsApp " + (ev.wa || 0) + " · e-poçt " + (ev.mail || 0) + ".</p>" +
        //  195: menbe bolgusu - linkdeki ?src=... ; bos = birbasa/bilinmir
        (function () {
          var srcs = vs.src || [];
          if (!srcs.length) return "";
          var SRC_LBL = { wa: "WhatsApp", fb: "Facebook", ig: "Instagram", tg: "Telegram", yt: "YouTube", g: "Google" };
          return '<p class="muted vsrc" style="margin:6px 0 0">Mənbə (30 gün, baxış · nəfər): ' +
            srcs.map(function (x) {
              var k = String(x.src || "");
              return "<b>" + (k ? esc(SRC_LBL[k] || k) : "birbaşa / bilinmir") + "</b> " +
                (x.views || 0) + " · " + (x.uniq || 0);
            }).join(" — ") + '. Paylaşdığınız linkə <code>?src=wa</code> əlavə edin.</p>';
        })() +
        '<p class="muted" style="margin:6px 0 0">IP saxlanmır; unikal = günlük duzla hash. ' +
          'Reklam bağlantıları, botlar da sayılır — meylə bax, rəqəmə yox.' +
          //  189: oz baxislarimiz sayilmir - reqemin niye kicik oldugu
          //  aydin olsun deye ACIQ yazilir (yoxsa «saygac islemir?»
          //  suali yaranir).
          (Number(vs.own_today) > 0
            ? " <b>Bu gün sizin " + Number(vs.own_today) +
              " baxışınız sayılmadı</b> — admin girişi kənarda qalır."
            : "") + "</p>" +
      "</div>" +
      '<div class="spacer"></div>';
  }

  /* --------------------------------------- admin: bildiris kartlari */
  var R_LBL = { cavab: "Cavab səhvdir", sert: "Şərt qüsurludur",
                yazi: "Yazı xətası", diger: "Digər" };

  /* ================================================================
     SUAL KEYFIYYETI (db/134): cehdlerden siqnallar - acar subheli,
     menfi ayirdetme, cox cetin, olu variant.  Kart: variant zolaqlari,
     "Duzelt" (bildiris redaktoru ile eyni forma), "Baxildi".
     ================================================================ */
  var QS_LBL = {
    acar: ["açar şübhəli", "səhv variant düz variantdan çox seçilib — açar yanlış ola bilər"],
    menfi: ["mənfi ayırdetmə", "güclü şagirdlər zəiflərdən çox səhv edir — sual ikimənalı və ya açar səhvdir"],
    cetin: ["çox çətin", "20%-dən az düz cavab"],
    olu: ["ölü variant", "heç seçilməyən variant — distraktor işləmir"],
    zeif: ["zəif ayırdetmə", "güclü və zəif şagird eyni cavab verir"],
    asan: ["çox asan", "95%-dən çox düz — qüsur deyil, məlumatdır"],
    hidden: ["baxılıb", ""]
  };
  var QS_CACHE = [];
  //  ic=true olanda basliq YAZILMIR - admFold onu ozu qoyur.
  function qsSection(qs, ic) {
    var c = qs.counts || {};
    var all = Number(c.all) || 0;
    return (ic ? "" : "<h2>Sual keyfiyyəti" +
             (all ? ' <span class="rcnt">' + all + "</span>" : "") + "</h2>") +
      '<p class="muted" style="margin:-4px 0 10px" id="qsInfo">' + qsInfo(qs) + "</p>" +
      '<div class="chips" id="qsF">' +
        '<button class="chip on" data-qf="">Hamısı' + (all ? " · " + all : "") + "</button>" +
        ["acar", "menfi", "cetin", "olu", "zeif", "asan", "hidden"].map(function (k) {
          var n = Number(c[k]) || 0;
          return '<button class="chip" data-qf="' + k + '">' + QS_LBL[k][0] + (n ? " · " + n : "") + "</button>";
        }).join("") +
        '<button class="chip" id="qsRefresh" title="Yenidən hesabla">↻ Yenilə</button>' +
      "</div>" +
      '<div id="qsList">' + (QS_CACHE = qs.items || [], qsCards(QS_CACHE, "")) + "</div>" +
      '<div class="spacer"></div>';
  }
  function qsInfo(qs) {
    return "Cəhdlərdən hesablanır: " + (Number(qs.rated) || 0) + " sual " + (qs.min_n || 20) +
      "+ cavabla qiymətləndirilib" + (qs.computed_at ? " · " + whenAz(qs.computed_at) : "") +
      ". Ayırdetmə: güclü şagirdlər daha çox düz edirsə müsbət; mənfi — açar səhv ola bilər.";
  }
  function qsCards(items, f) {
    if (!items.length) {
      return '<div class="card"><p class="muted" style="margin:0">' +
        (f === "hidden" ? "Baxılmış sual yoxdur."
          : "Siqnal yoxdur — " + (f ? "bu növdən " : "") + "bank təmizdir. 👌 (20-dən az cavabı olan suallar qiymətləndirilmir.)") +
        "</p></div>";
    }
    return items.map(function (r) {
      var qid = r.question_id;
      var flags = r.flags || [];
      var rpb = r.rpb == null ? "—" : (Number(r.rpb) >= 0 ? "+" : "") + Number(r.rpb).toFixed(2);
      return '<div class="card repc qsc" data-q="' + esc(qid) + '">' +
        '<div class="rhead"><b>' + qt(r.body) + "</b>" +
          '<span class="rcnt" title="cavab sayı">' + r.n + "</span></div>" +
        fig(r.media_url) +
        '<div class="qm">' +
          (r.subject ? "<span>" + esc(r.subject) + "</span>" : "") +
          (r.level ? "<span>·</span><span>" + esc(r.level) + "</span>" : "") +
          (r.topic ? "<span>·</span><span>" + esc(r.topic) + "</span>" : "") +
          "<span>·</span><span>" + (r.owner === "platform" ? "platforma" : "müəllimin öz sualı") + "</span>" +
          "<span>·</span><span><b>" + Math.round(Number(r.p) || 0) + "%</b> düz</span>" +
          "<span>·</span><span>ayırdetmə <b>" + rpb + "</b></span>" +
        "</div>" +
        '<div class="qsflags">' + flags.map(function (k) {
          var l = QS_LBL[k] || [k, ""];
          return '<span class="qsf ' + esc(k) + '" title="' + esc(l[1]) + '">' + esc(l[0]) + "</span>";
        }).join("") + "</div>" +
        (r.options || []).map(function (o) {
          var pct = Number(o.pct) || 0;
          return '<div class="qso' + (o.correct ? " ok" : "") + '">' +
            '<span class="qsb"><i style="width:' + pct + '%"></i></span>' +
            "<span class=\"qst\">" + (o.correct ? ic("check") : "") + qt(o.body) + "</span>" +
            '<span class="qsn">' + pct + "%</span></div>";
        }).join("") +
        '<div class="rbtns">' +
          (r.owner === "platform" ? '<button class="btn sm" data-qfix="' + esc(qid) + '">Düzəlt</button>' : "") +
          (r.hidden
            ? '<button class="btn sm ghost" data-qshow="' + esc(qid) + '">Geri qaytar</button>'
            : '<button class="btn sm ghost" data-qhide="' + esc(qid) + '">Baxıldı</button>') +
        "</div>" +
        '<div class="fslot" id="qs-' + esc(qid) + '"></div>' +
        '<div id="qm-' + esc(qid) + '"></div>' +
      "</div>";
    }).join("");
  }
  function qsLoad(f, force) {
    sb.rpc("rpc_admin_qstats", { p_flag: f || null, p_limit: 50, p_force: !!force }).then(function (qs) {
      QS_CACHE = (qs && qs.items) || [];
      var box = $("qsList");
      if (box) box.innerHTML = qsCards(QS_CACHE, f);
      var inf = $("qsInfo");
      if (inf && qs) inf.textContent = qsInfo(qs);
      //  sayğaclar cipde
      var c = (qs && qs.counts) || {};
      Array.prototype.forEach.call(document.querySelectorAll("#qsF .chip[data-qf]"), function (b) {
        var k = b.getAttribute("data-qf"), n = Number(k ? c[k] : c.all) || 0;
        b.textContent = (k ? QS_LBL[k][0] : "Hamısı") + (n ? " · " + n : "");
      });
    }).catch(function () {});
  }
  /* ================================================================
     938: ETIKET ↔ REAL CETINLIK.  n >= 30 cavabli platforma suallarinda etiket
     (difficulty) real duz faizinin zolagina uymursa siyahida: p < 40 -> 3,
     40-75 -> 2, > 75 -> 1.  'cetin-namized' nisanlilar AYRICA - teklif olunan son
     etiketle; n < 30 olanlar «gözləyir».  Bank etiketi ext_key ile duzeldir -
     «Siyahını kopyala» TSV verir: ext_key, etiket, teklif, n, p.
     ================================================================ */
  var QL_AD = { 1: "asan", 2: "orta", 3: "çətin" };
  function qlRows(list) {
    return list.map(function (x) {
      return '<div class="qlr"><div class="b"><code>' + esc(x.ext_key || "—") + "</code><b>" + qt(x.body || "") + "</b>" +
        "<i>" + esc(x.where || "") + "</i></div>" +
        '<div class="qln"><span>' + esc(QL_AD[x.difficulty] || x.difficulty) + " → <b>" + esc(QL_AD[x.band] || "—") + "</b></span>" +
        "<i>" + Math.round(Number(x.p) || 0) + "% düz · " + (Number(x.n) || 0) + " cavab</i></div></div>";
    }).join("");
  }
  function qlTsv(list) {
    return ["ext_key\tetiket\tteklif\tn\tp"].concat(list.map(function (x) {
      return [x.ext_key || "", x.difficulty, x.band, x.n, x.p].join("\t");
    })).join("\n");
  }
  /*  939: muellim suallarinin sekilleri Storage-de - pulsuz plan 1 GB.
      Bir setir: ne qeder dolub.  Kohne bazada (RPC yoxdur) bolme cixmir.  */
  function loadSk() {
    if (!$("skBox")) return;
    sb.rpc("rpc_admin_sekil", {}).then(function (d) {
      var box = $("skBox");
      if (!box || !d) return;
      var mb = (Number(d.bytes) || 0) / 1048576;
      box.innerHTML = '<div class="card tight skbox"><b>Sual şəkilləri (Storage)</b>' +
        '<p class="muted" style="margin:4px 0 0">' + (Number(d.files) || 0) + " fayl · " +
        (mb < 10 ? mb.toFixed(1) : Math.round(mb)) + " MB / 1 GB (" + Math.round(mb / 10.24) + "%) · " +
        (Number(d.accounts) || 0) + " hesab · " + (Number(d.used_q) || 0) + " şəkilli sual · hesaba limit " +
        (Number(d.limit) || 0) + " fayl</p></div>";
    }).catch(function () {});
  }

  function loadQl() {
    var box = $("qlBox");
    if (!box) return;
    sb.rpc("rpc_admin_qlabels", { p_limit: 200 }).then(function (d) {
      if (!$("qlBox") || !d) return;
      var mm = d.mismatch || [], nm = d.namized || [], mn = Number(d.mismatch_n) || 0, wait = Number(d.namized_wait) || 0;
      box.innerHTML = admFold("Etiket və real çətinlik", mn + nm.length,
        '<p class="muted" style="margin:-4px 0 10px">' + (Number(d.min_n) || 30) + "+ cavabı olan hazır suallar (" + (Number(d.rated) || 0) +
          "): etiket real düz faizinə uymursa burada. Zolaq: 40%-dən az — çətin, 40–75% — orta, 75%-dən çox — asan." +
          (d.computed_at ? " Hesablanıb: " + esc(whenAz(d.computed_at)) + "." : "") + "</p>" +
        "<h3 class=\"qlh\">Etiket uyğun deyil <span class=\"rcnt\">" + mn + "</span></h3>" +
        (mm.length ? '<div class="card pad0 qllist" id="qlMis">' + qlRows(mm) + "</div>" +
            '<button class="btn sm" id="qlCopyM">' + ic("copy") + "Siyahını kopyala</button>" +
            (mn > mm.length ? '<p class="muted">İlk ' + mm.length + " göstərilir (fərqi böyük olanlar əvvəl).</p>" : "")
          : '<p class="muted">Uyğunsuzluq yoxdur.</p>') +
        "<h3 class=\"qlh\">Çətin namizədlər «cetin-namized» <span class=\"rcnt\">" + nm.length + "</span></h3>" +
        '<p class="muted" style="margin:-4px 0 8px">' + (Number(d.min_n) || 30) + "+ cavabı olanlar — son etiket təklifi ilə; " +
          wait + " namizəd hələ cavab gözləyir.</p>" +
        (nm.length ? '<div class="card pad0 qllist" id="qlNam">' + qlRows(nm) + "</div>" +
            '<button class="btn sm" id="qlCopyN">' + ic("copy") + "Siyahını kopyala</button>"
          : '<p class="muted">Hələ 30+ cavabı olan namizəd yoxdur.</p>'), "qlSum");
      on("qlCopyM", "click", function () { copyText(qlTsv(mm), $("qlCopyM")); });
      on("qlCopyN", "click", function () { copyText(qlTsv(nm), $("qlCopyN")); });
    }).catch(function () {});
  }
  function bindQs() {
    on("qsF", "click", function (ev) {
      var b = ev.target.closest ? ev.target.closest(".chip") : null;
      if (!b) return;
      if (b.id === "qsRefresh") {
        var cur0 = document.querySelector("#qsF .chip.on");
        b.disabled = true;
        qsLoad(cur0 ? cur0.getAttribute("data-qf") : "", true);
        setTimeout(function () { b.disabled = false; }, 1500);
        return;
      }
      var cur = document.querySelector("#qsF .chip.on");
      if (cur) cur.classList.remove("on");
      b.classList.add("on");
      qsLoad(b.getAttribute("data-qf"));
    });
    var box = $("qsList");
    if (!box || box.dataset.bound) return;
    box.dataset.bound = "1";
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button") : null;
      if (!b || busy) return;
      var qid = b.getAttribute("data-qfix");
      var curF = document.querySelector("#qsF .chip.on");
      var f = curF ? curF.getAttribute("data-qf") : "";
      if (qid) {
        var slot = $("qs-" + qid);
        if (!slot) return;
        if (slot.innerHTML) { slot.innerHTML = ""; return; }
        var r = null;
        QS_CACHE.forEach(function (x) { if (x.question_id === qid) r = x; });
        if (!r) return;
        //  bildiris redaktoru ile eyni forma - variant sahesi "is_correct" gozleyir
        slot.innerHTML = fixForm({
          question_id: qid, body: r.body, explanation: r.explanation,
          options: (r.options || []).map(function (o) { return { id: o.id, body: o.body, is_correct: !!o.correct }; })
        });
        return;
      }
      qid = b.getAttribute("data-fcancel");
      if (qid) { var s2 = $("qs-" + qid); if (s2) s2.innerHTML = ""; return; }
      qid = b.getAttribute("data-qhide") || b.getAttribute("data-qshow");
      if (qid) {
        busy = true; b.disabled = true;
        sb.rpc("rpc_admin_qstat_hide", { p_question: qid, p_hidden: !!b.getAttribute("data-qhide") })
          .then(function () { busy = false; qsLoad(f); })
          .catch(function (e) {
            busy = false; b.disabled = false;
            var m = $("qm-" + qid); if (m) m.innerHTML = msg("err", fail(e));
          });
        return;
      }
      qid = b.getAttribute("data-save");
      if (qid) {
        var slot3 = $("qs-" + qid);
        if (!slot3) return;
        var opts = [];
        Array.prototype.forEach.call(slot3.querySelectorAll(".fob"), function (inp) {
          var oid = inp.getAttribute("data-oid");
          var rad = slot3.querySelector('input[type="radio"][data-oid="' + oid + '"]');
          opts.push({ id: oid, body: inp.value, is_correct: !!(rad && rad.checked) });
        });
        busy = true; b.disabled = true;
        sb.rpc("rpc_admin_fix_question", {
          p_question: qid,
          p_body: (slot3.querySelector(".fbody") || {}).value || "",
          p_explanation: (slot3.querySelector(".fexp") || {}).value || "",
          p_options: opts
        }).then(function () {
          //  duzeldilen sual siyahidan cixir (kohne cehdler kohne acarla hesablanib)
          return sb.rpc("rpc_admin_qstat_hide", { p_question: qid, p_hidden: true }).catch(function () {});
        }).then(function () {
          busy = false;
          admFlash = msg("ok", "Sual düzəldildi və keyfiyyət siyahısından çıxarıldı.");
          screenAdmin();
        }).catch(function (e) {
          busy = false; b.disabled = false;
          var m2 = $("qm-" + qid); if (m2) m2.innerHTML = msg("err", fail(e));
        });
      }
    });
  }

  function repCards(reps, st) {
    if (!reps.length) {
      return '<div class="card"><p class="muted" style="margin:0">' +
        (st === "new" ? "Yeni bildiriş yoxdur — bank təmizdir. 👌"
                      : "Bu siyahı boşdur.") + "</p></div>";
    }
    return reps.map(function (r) {
      var qid = r.question_id;
      return '<div class="card repc" data-q="' + esc(qid) + '">' +
        '<div class="rhead"><b>' + qt(r.body) + "</b>" +
          '<span class="rcnt">' + r.n + "</span></div>" +
        fig(r.media_url) +
        '<div class="qm">' +
          (r.subject ? "<span>" + esc(r.subject) + "</span>" : "") +
          (r.level ? "<span>·</span><span>" + esc(r.level) + "</span>" : "") +
          (r.topic ? "<span>·</span><span>" + esc(r.topic) + "</span>" : "") +
          "<span>·</span><span>" +
            (r.owner === "platform" ? "platforma" : "müəllimin öz sualı") +
          "</span></div>" +
        (r.options || []).map(function (o) {
          return '<div class="popt' + (o.is_correct ? " ok" : "") + '">' +
            (o.is_correct ? ic("check") : "") + "<span>" + qt(o.body) +
            "</span></div>";
        }).join("") +
        '<div class="rwho">' + (r.reports || []).map(function (x) {
          return '<div class="rline"><b>' + esc(x.who || "") + "</b>" +
            "<span>·</span><span>" + (x.kind === "sagird" ? "şagird" : "müəllim") +
            "</span><span>·</span><span>" + (R_LBL[x.reason] || x.reason) +
            "</span>" + (x.note ? '<i>«' + esc(x.note) + "»</i>" : "") + "</div>";
        }).join("") + "</div>" +
        (st === "new"
          ? '<div class="rbtns">' +
              (r.owner === "platform"
                ? '<button class="btn sm" data-fix="' + esc(qid) + '">Düzəlt</button>'
                : "") +
              '<button class="btn sm ghost" data-rej="' + esc(qid) + '">Rədd et</button>' +
              (r.owner === "platform"
                ? "" : '<button class="btn sm ghost" data-cls="' + esc(qid) +
                       '">Baxıldı</button>') +
            "</div>" +
            '<div class="fslot" id="fs-' + esc(qid) + '"></div>' +
            '<div id="fm-' + esc(qid) + '"></div>'
          : "") +
      "</div>";
    }).join("");
  }

  /* Yerinde duzelis redaktoru: metn + izah + variantlar, duz cavab radio */
  function fixForm(r) {
    return '<div class="ffrm">' +
      "<label>Sual mətni</label>" +
      '<textarea class="fbody" rows="2">' + esc(r.body) + "</textarea>" +
      "<label>İzah</label>" +
      '<textarea class="fexp" rows="2">' + esc(r.explanation || "") + "</textarea>" +
      "<label>Variantlar — düzgün olanı seçin</label>" +
      (r.options || []).map(function (o) {
        return '<div class="fopt"><input type="radio" name="fc-' + esc(r.question_id) +
          '"' + (o.is_correct ? " checked" : "") + ' data-oid="' + esc(o.id) + '">' +
          '<input type="text" class="fob" data-oid="' + esc(o.id) + '" value="' +
          esc(o.body).replace(/"/g, "&quot;") + '"></div>';
      }).join("") +
      '<div class="rbtns">' +
        '<button class="btn go sm" data-save="' + esc(r.question_id) + '">Saxla</button>' +
        '<button class="btn sm ghost" data-fcancel="' + esc(r.question_id) + '">İmtina</button>' +
      "</div></div>";
  }

  var REPS_CACHE = [];

  function bindRep() {
    var box = $("repList");
    if (!box || box.dataset.bound) return;
    box.dataset.bound = "1";
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button") : null;
      if (!b || busy) return;
      var qid = b.getAttribute("data-fix");
      if (qid) {
        var card = b.closest(".repc");
        var slot = $("fs-" + qid);
        if (!slot) return;
        if (slot.innerHTML) { slot.innerHTML = ""; return; }
        //  kartin oz melumatindan forma yigilir - serverden tezeden istemirik
        var r = findRep(qid);
        if (r) slot.innerHTML = fixForm(r);
        return;
      }
      qid = b.getAttribute("data-fcancel");
      if (qid) { var s2 = $("fs-" + qid); if (s2) s2.innerHTML = ""; return; }
      qid = b.getAttribute("data-rej") || b.getAttribute("data-cls");
      if (qid) {
        if (!confirm(b.getAttribute("data-rej")
              ? "Bildirişlər rədd edilsin? Sual olduğu kimi qalır."
              : "Baxıldı kimi bağlansın?")) return;
        busy = true; b.disabled = true;
        sb.rpc("rpc_admin_report_set", { p_question: qid,
            p_status: b.getAttribute("data-rej") ? "rejected" : "fixed" })
          .then(function () { busy = false; screenAdmin(); })
          .catch(function (e) {
            busy = false; b.disabled = false;
            var m = $("fm-" + qid);
            if (m) m.innerHTML = msg("err", fail(e));
          });
        return;
      }
      qid = b.getAttribute("data-save");
      if (qid) {
        var slot3 = $("fs-" + qid);
        if (!slot3) return;
        var opts = [];
        Array.prototype.forEach.call(slot3.querySelectorAll(".fob"), function (inp) {
          var oid = inp.getAttribute("data-oid");
          var rad = slot3.querySelector('input[type="radio"][data-oid="' + oid + '"]');
          opts.push({ id: oid, body: inp.value,
                      is_correct: !!(rad && rad.checked) });
        });
        busy = true; b.disabled = true;
        sb.rpc("rpc_admin_fix_question", {
          p_question: qid,
          p_body: (slot3.querySelector(".fbody") || {}).value || "",
          p_explanation: (slot3.querySelector(".fexp") || {}).value || "",
          p_options: opts
        }).then(function () {
          busy = false;
          admFlash = msg("ok", "Sual düzəldildi, bildirişlər bağlandı.");
          screenAdmin();
        }).catch(function (e) {
          busy = false; b.disabled = false;
          var m2 = $("fm-" + qid);
          if (m2) m2.innerHTML = msg("err", fail(e));
        });
      }
    });
  }

  function findRep(qid) {
    for (var i = 0; i < REPS_CACHE.length; i++) {
      if (REPS_CACHE[i].question_id === qid) return REPS_CACHE[i];
    }
    return null;
  }

  /* --------------------------------------- admin: 2FA karti */
  function secCard() {
    if (F2 && F2.enabled) {
      return '<p style="margin:0 0 10px">' + ic("check", "okic") +
        " İkinci amil (Authenticator) <b>aktivdir</b>. Panel hər 12 saatdan " +
        "bir kod istəyəcək.</p>" +
        '<div class="lrow"><input id="s2Code" maxlength="9" placeholder="Kod">' +
        '<button class="btn sm ghost" id="btn2Off">Söndür</button></div>' +
        '<div id="s2Msg"></div>';
    }
    return '<p style="margin:0 0 10px">İdarəetməni ikinci amillə qoruyun: ' +
      "telefondakı <b>Google Authenticator</b> (və ya bənzər) tətbiqindən " +
      "6 rəqəmli kod istənəcək. Parol oğurlansa belə panel açılmayacaq.</p>" +
      '<button class="btn go sm" id="btn2On">' + ic("lock") + "2FA qur</button>" +
      '<div id="s2Box"></div><div id="s2Msg"></div>';
  }

  function bindSec() {
    on("btn2On", "click", function () {
      if (busy) return;
      busy = true;
      sb.rpc("rpc_admin_2fa_setup", {}).then(function (r) {
        busy = false;
        var box = $("s2Box");
        if (!box) return;
        box.innerHTML =
          '<div class="s2setup">' +
            "<p><b>1.</b> Authenticator tətbiqində «hesab əlavə et» → " +
              "«açarı əl ilə daxil et» seçin və bu açarı yazın:</p>" +
            '<code class="s2key">' + esc(r.secret || "") + "</code>" +
            "<p><b>2.</b> Bu birtəfəlik ehtiyat kodları təhlükəsiz yerdə " +
              "saxlayın — telefon itəndə hər biri bir dəfə giriş verir:</p>" +
            '<div class="s2bkp">' + (r.backup || []).map(function (c) {
              return "<code>" + esc(c) + "</code>";
            }).join("") + "</div>" +
            "<p><b>3.</b> Tətbiqin göstərdiyi kodu daxil edib təsdiqləyin:</p>" +
            '<div class="lrow"><input id="s2New" maxlength="6" placeholder="000000">' +
            '<button class="btn go sm" id="btn2Ok">Təsdiqlə</button></div>' +
          "</div>";
        on("btn2Ok", "click", function () {
          if (busy) return;
          busy = true;
          sb.rpc("rpc_admin_2fa_confirm", { p_code: ($("s2New") || {}).value || "" })
            .then(function (r2) {
              busy = false;
              if (r2 && r2.ok) {
                admFlash = msg("ok", "2FA aktivləşdi. Növbəti girişlər kodla olacaq.");
                return screenAdmin();
              }
              $("s2Msg").innerHTML = msg("err", (r2 && r2.err) || "Kod düzgün deyil.");
            }).catch(function (e) {
              busy = false;
              $("s2Msg").innerHTML = msg("err", fail(e));
            });
        });
      }).catch(function (e) {
        busy = false;
        $("s2Msg").innerHTML = msg("err", fail(e));
      });
    });
    on("btn2Off", "click", function () {
      if (busy) return;
      if (!confirm("2FA söndürülsün? Panel yalnız parolla qalacaq.")) return;
      busy = true;
      sb.rpc("rpc_admin_2fa_disable", { p_code: ($("s2Code") || {}).value || "" })
        .then(function (r) {
          busy = false;
          if (r && r.ok) { admFlash = msg("ok", "2FA söndürüldü."); return screenAdmin(); }
          $("s2Msg").innerHTML = msg("err", (r && r.err) || "Kod düzgün deyil.");
        }).catch(function (e) {
          busy = false;
          $("s2Msg").innerHTML = msg("err", fail(e));
        });
    });
  }


  /* ================================================================
     GENERATOR - suzgece gore avtomatik test
     Secimi SERVER edir (13_generator.sql): movzular arasinda beraber
     boluslur, yerdeyismis tekrarlar ve eyni cavab yigini atilir.
     Burda yalniz suzgec, onizleme ve veraq var.
     ================================================================ */
  var GF = null;

  function genFilter() {
    if (!GF) GF = { pool: (ACC && ACC.plan) ? "all" : "mine",
                    subject: "",
                    //  COX SECIM: muellim 8 ve 7-ni birlikde secе bilir.
                    //  Bos = sinif suzgeci yoxdur (butun sinifler).
                    levels: [], topics: [], difficulty: [],
                    //  937: test seviyyesi - siralama (filtr deyil): mixed | easier | harder
                    mode: "mixed",
                    count: 10, title: "", asg: "",
                    //  «yalniz bu sagirde»: sagird hesabatindan zeif movzulara test yigilanda
                    asgStu: "", asgStuName: "", asgStus: [], asgMode: "some",
                    cls: "", remNames: [],
                    //  tapsiriq ekranindan gelmisiksa hara qayidaq
                    back: "", backName: "",
                    //  08.10: qrupun kartindan gelmisikse - test yigilan kimi HEMIN qrupa verilir (ekran yoxdur)
                    fromG: "", fromName: "" };
    return GF;
  }

  //  Sinif kodundan adi - generatorun oz FAC siyahisindan
  function levelNameByCode2(code) {
    var l = (FAC.levels || []).filter(function (x) { return x.code === code; })[0];
    //  hovuzda o sinifden sual yoxdursa FAC-da da yoxdur - umumi kesden al
    if (!l) l = (LEVELS || []).filter(function (x) { return x.code === code; })[0];
    return l ? l.name : code;
  }

  /*  FAC hazirda hansi suzgec ucun yuklenib.  Iki isi gorur:
      - eyni suzgec ucun ikinci defe server sorgusu getmir;
      - suzgec deyisib, cavab hele gelmeyibse KOHNE movzu nisanlari
        yanlis sinifle gosterilmir.  */
  var GFKEY = null;
  var GFSEQ = 0;

  function genFacKey(f) {
    return (f.pool || "") + "|" + (f.subject || "") + "|" +
           (f.levels.length === 1 ? f.levels[0] : "");
  }

  /*  Suzgeci FONDA yenileyir: ekran silinmir, "Yuklenir" skeleti
      cixmir, surusme yerinde qalir.  Evvel her sinif klikinde
      screenGen() cagirilirdi - butun forma sokulub yeniden qurulurdu
      ve sehife basa qacirdi.  Cavab gelende genRefresh() yalniz
      deyisen hisseleri yerinde tezeleyir.  */
  function genFacets() {
    var f = genFilter();
    var key = genFacKey(f);
    if (key === GFKEY) return;
    var live = guard();
    var seq = ++GFSEQ;
    sb.rpc("rpc_bank_facets", { p_subject: f.subject || null,
                                p_level: f.levels.length === 1 ? f.levels[0] : null,
                                p_pool: f.pool })
      .then(function (fac) {
        //  Ardicilliq nomresi: gec gelen kohne cavab tezesini ezmesin
        if (!live() || seq !== GFSEQ) return;
        FAC = fac || {}; GFKEY = key;
        //  daralmis siyahida bos fenn qalmasin (bax genSubFix)
        if (genSubFix(f)) { genFac(); return; }
        genRefresh();
      })
      .catch(function () {});
  }

  function genRule(f) {
    var r = { pool: f.pool, count: f.count };
    if (f.subject) r.subject = f.subject;
    /*  Sinifler massiv kimi gedir.  Tek sinif secilibse "level" de
        elave olunur - kohne qaydalari oxuyan yerler pozulmasin
        (db/103 ikisini de taniyir).  */
    if (f.levels.length) {
      r.levels = f.levels.slice();
      if (f.levels.length === 1) r.level = f.levels[0];
    }
    if (f.topics.length) r.topics = f.topics;
    if (f.difficulty.length) r.difficulty = f.difficulty;
    if (f.mode === "harder" || f.mode === "easier") r.level_mode = f.mode;
    //  952: «Dəqiq say» - her seviyyeden tam bu qeder; say bolgunun cemidir
    if (f.mode === "exact") { var sp = genSplit(f); r.split = sp; r.count = sp.easy + sp.mid + sp.hard; }
    if (f.cls) r["class"] = f.cls;
    return r;
  }

  /* Hesabatdan gelen "duzelis testi" niyyeti: zeif movzular secili,
     qrup qeyd olunub - generator hemin qrupun sehvlerine benzeyen
     suallari one cekecek. */
  /*  stu = {id, name}: sagird hesabatindan cagirilanda test YALNIZ o sagirde verilir
      (evvel butun qrupa gedirdi - 29.09: qrup secili gelir, «qrupa ver» yazilirdi).  */
  function remedialGen(gid, weak, stu, stus) {
    var f = genFilter();
    //  Sira 3 (934): tovsiyenin sagirdleri.  1 nefer - tek sagird yolu; 2+ - hedefli siyahi.
    stus = stus || [];
    if (!stu && stus.length === 1) stu = stus[0];
    f.asgStus = stus.length > 1 ? stus : [];
    f.asgMode = "some";
    f.difficulty = []; f.mode = "mixed";
    f.topics = weak.map(function (t) { return t.id; });
    f.remNames = weak.map(function (t) { return t.name; });
    f.cls = gid;
    f.asg = gid;   //  qrupun icinden gelinib - hazir olanda hemin qrupa verilsin
    //  26.10: qrup kartindan qalmis kohne gelis (fromG) yeni niyyeti silmesin (screenGen onu temizleyirdi)
    f.fromG = ""; f.fromName = "";
    f.asgStu = stu ? stu.id : "";
    f.asgStuName = stu ? stu.name : "";
    f.count = Math.min(10, Math.max(5, f.topics.length * 3));
    f.title = "Düzəliş testi";
    /* Fenn ve sinif de avtomatik secilir - muellim yalniz "Testi yig"
       basir.  Amma YALNIZ butun zeif movzular eyni fenn/sinifdedirse:
       qarisiq siyahida fenn suzgeci movzularin bir hissesini keserdi
       (qayda fenn VE movzu ile suzur). */
    var subs = {}, levs = {};
    weak.forEach(function (t) {
      if (t.subject_slug) subs[t.subject_slug] = 1;
      if (t.level) levs[t.level] = 1;
    });
    var sk = Object.keys(subs), lk = Object.keys(levs);
    f.subject = sk.length === 1 ? sk[0] : "";
    f.levels  = lk.length === 1 ? [lk[0]] : [];
    nav("#/gen");
  }

  /*  Ilk acilis: muellimin fenni TEK olanda ve butun qruplari eyni
      sinifde olanda suzgec bos qalmasin.  "Butun fenler / Sinif
      secilmeyib" ile baslayan ekran yeni muellimi casdirirdi (UX
      yoxlamasi).  Yalniz BOS saheleri doldurur - tapsiriq ekranindan
      gelende (genForClass) sinif artiq secilidir.  */
  function genInit() {
    var f = genFilter();
    if (f.init) return Promise.resolve();
    f.init = true;
    return Promise.all([
      sb.select("classes", { select: "level_id", eq: { account_id: ACC.id } })
        .catch(function () { return []; }),
      loadLevels()
    ]).then(function (res) {
      var subs = mySubs();
      if (subs.length === 1 && !f.subject) f.subject = subs[0];
      var seen = {};
      (res[0] || []).forEach(function (c) { if (c.level_id) seen[c.level_id] = 1; });
      var ids = Object.keys(seen);
      if (ids.length === 1 && !f.levels.length) {
        var code = levelCode(ids[0]);
        if (code) f.levels = [code];
      }
    }).catch(function () {});
  }

  var GEN_ENTRY = null;
  var GEN_KEEP = false;
  function screenGen() {
    var live = guard();
    var f = genFilter();
    //  08.10: qrup kartindan gelis bir defelikdir; menyudan gelende kohne niyyet daşınmasın
    if (GEN_ENTRY) { f.asg = GEN_ENTRY.id; f.fromG = GEN_ENTRY.id; f.fromName = GEN_ENTRY.name; f.asgStu = ""; f.asgStus = []; GEN_ENTRY = null; }
    //  GEN_KEEP: eyni sehifenin icinden yeniden cizilir (tovsiye formani doldurdu) - secilen alici qalir
    else if (GEN_KEEP) { GEN_KEEP = false; }
    else if (f.fromG) { f.asg = ""; f.fromG = ""; f.fromName = ""; }
    topTitle.textContent = "Test yığ";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    //  Facets tek sinif qebul edir - movzu nisanlari onsuz da
    //  yalniz TEK sinif secilende cixir (asagida).
    genInit().then(function () {
      if (!live()) return;
      return sb.rpc("rpc_bank_facets", { p_subject: f.subject || null,
                                p_level: f.levels.length === 1 ? f.levels[0] : null,
                                p_pool: f.pool });
    })
      .then(function (fac) {
        if (!live()) return;
        FAC = fac || {}; GFKEY = genFacKey(f); GFSEQ++;
        genSubFix(f);
        drawGen();
        loadGenRec(f);
      })
      .catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }

  /*  ---- generatorun HISSELERI --------------------------------------
      Ekran bir defe qurulur; nisan basilanda YALNIZ deyisen hisse
      tezelenir (genSync).  Butun formani yeniden cizmek iki zerer
      verirdi: ekran yanib-sonurdu, ve ara merhelede sehife bir anliq
      QISALDIGI ucun brauzer surusmeni sifira sixirdi - muellim
      yerini itirirdi.  Indi forma yerinde qalir.  */
  /*  22.09 (istifadeci): «yalniz bir fenn secimi var, secmiyende ama
      basqa fenlerin suallari da cixir».  Sebeb: siyahi subFilter ile
      muellimin OZ fennlerine daraldilirdi, «Bütün fənlər» ise hec bir
      suzgec gondermirdi - generator butun banki acirdi.  Ona gore
      riyaziyyat muellimi ingilis dili suali alirdi.
      Qayda: EKRAN NE GOSTERIRSE, HOVUZ O OLMALIDIR.  Siyahi
      daraldilibsa «Bütün fənlər» yoxdur - fenn secilir.  Generator
      qaydasi onsuz da TEK fenn qebul edir (p_rule->>'subject').  */
  function genSubList(f) {
    var hamisi = (FAC.subjects || []).filter(function (x) {
      return Number(x.n) > 0 || f.subject === x.slug;
    });
    return { hamisi: hamisi, gorunen: subFilter(hamisi, f.subject) };
  }
  function genSubOpts(f) {
    var L = genSubList(f);
    //  daralma varsa «hamisi» secimi yalan olardi - cixarilir
    var daralib = L.gorunen.length < L.hamisi.length;
    return (daralib ? "" : '<option value="">Bütün fənlər</option>') +
      L.gorunen.map(function (x) {
        return '<option value="' + esc(x.slug) + '"' +
          (f.subject === x.slug ? " selected" : "") + ">" + esc(x.name) + "</option>";
      }).join("");
  }
  /*  Daralmis siyahida bos secim qala bilmez - ilk fenn secilir.
      FAC gelenden sonra cagirilir, ciziliskden EVVEL.  */
  function genSubFix(f) {
    var L = genSubList(f);
    if (L.gorunen.length < L.hamisi.length && !f.subject && L.gorunen.length) {
      f.subject = L.gorunen[0].slug;
      return true;
    }
    return false;
  }

  /*  Cipde YALNIZ reqem yazilir - basliq onsuz da "Sinif"dir.
      "1-ci sinif" yazsaq 11 cip iki setre dagilir; adi title-dadir.  */
  function genLevChips(f) {
    return (FAC.levels || []).map(function (l) {
      return '<button class="chip' +
        (f.levels.indexOf(l.code) >= 0 ? " on" : "") +
        '" data-l="' + esc(l.code) + '" title="' + esc(l.name) + '">' +
        esc(l.code) + "</button>";
    }).join("");
  }

  function genLevHint(f) {
    if (f.levels.length > 1) {
      //  23.10: «siniflər arasında bərabər» DEYİL - generator mövzular arasında növbə ilə
      //  götürür (9+10 testi 4/6 bölünə bilər).  Mətn bunu deyir.
      return "Suallar seçilmiş " + f.levels.length + " sinfin mövzularından növbə ilə götürülür.";
    }
    if (f.levels.length === 1) {
      return levelNameByCode2(f.levels[0]) + " — başqasını da seçə bilərsiniz.";
    }
    //  26.10 (istifadeci): sinifsiz test yigilmir - «bütün siniflərdən» qarisiq test menasizdir
    return "Sinfi seçin — bir və ya bir neçə.";
  }

  /* Movzu nisanlari yalniz FENN + TEK SINIF secilende cixir.
     Sinifsiz fennin butun siniflerinin movzulari tokulur;
     iki sinif secilende de siyahi ikiqat olur.  Movzu secmek
     onsuz da tek sinif isi ile baglidir. */
  function genTopHtml(f) {
    if (!f.subject || f.levels.length !== 1) {
      return '<p class="muted" style="margin:12px 0 0">' +
        (!f.subject
          ? (f.levels.length === 1 ? "Mövzu seçmək üçün fənn seçin. "
                                   : "Mövzu seçmək üçün fənn və bir sinif seçin. ")
          : (f.levels.length > 1
              ? "Mövzu seçmək üçün tək sinif saxlayın. "
              : "Mövzu seçmək üçün sinif də seçin. ")) +
        "Mövzu seçilməsə, hamısından götürüləcək.</p>";
    }
    //  Suzgec deyisib, movzular hele gelmeyib.  Kohneleri gostermek
    //  olmaz - onlar BASQA sinfin movzularidir.
    if (genFacKey(f) !== GFKEY) {
      return '<p class="muted" style="margin:12px 0 0">Mövzular yüklənir…</p>';
    }
    if (!(FAC.topics || []).length) {
      return '<p class="muted" style="margin:12px 0 0">Bu fənn üçün mövzu yoxdur.</p>';
    }
    return '<div class="chips" id="gTop">' + FAC.topics.map(function (t) {
      return '<button class="chip' + (f.topics.indexOf(t.id) >= 0 ? " on" : "") +
        '" data-t="' + esc(t.id) + '">' +
        esc(topLabel(t, f.levels[0])) + "</button>";
    }).join("") + "</div>";
  }

  /*  Nisan basilanda: formanin ozu YERINDE qalir, yalniz nisanlarin
      yanili-sonuk halı, altindaki izah ve movzu qutusu deyisir.  */
  function genSync() {
    /*  Movzu qutusu bir anliq QISALIR (nisanlar -> bir setirlik yazi).
        Sened qisalanda brauzer surusmeni oz hedine sixir ve geri
        qaytarmir - muellim yerini itirir.  keepY() eyni derdi sual
        formasinda da hell edir.  */
    var back = keepY();
    var f = genFilter();
    var lv = $("gLevs");
    if (lv) {
      [].forEach.call(lv.querySelectorAll("[data-l]"), function (b) {
        var on = f.levels.indexOf(b.getAttribute("data-l")) >= 0;
        if (on) b.classList.add("on"); else b.classList.remove("on");
      });
    }
    var cm = $("gMode");
    if (cm) {
      [].forEach.call(cm.querySelectorAll("[data-v]"), function (b) {
        b.classList.toggle("on", b.getAttribute("data-v") === (f.mode || "mixed"));
      });
    }
    if ($("gModeHint")) $("gModeHint").textContent = genModeHint(f);
    genCntLock(f);
    var h = $("gLevHint");
    if (h) h.textContent = genLevHint(f);
    var tb = $("gTopBox");
    if (tb) tb.innerHTML = genTopHtml(f);
    if ($("gTopSum")) $("gTopSum").textContent = genTopSum(f);
    if ($("gMoreSum")) $("gMoreSum").textContent = genMoreSum(f);
    back();
    genPreview();
  }

  /*  Suzgec cavabi gelende: fenn siyahisi ve sinif nisanlari da
      deyise biler (bos fenn gizledilir), ona gore onlar da
      tezelenir - amma yene YERINDE, ekrani sokmeden.  */
  function genRefresh() {
    var back = keepY();
    var f = genFilter();
    var sub = $("gsub");
    if (sub) sub.innerHTML = genSubOpts(f);
    var lv = $("gLevs");
    if (lv) lv.innerHTML = genLevChips(f);
    genSync();
    back();
  }

  /*  26.10 (son maket, istifadeci): TEST YIG bir formadir - ilk gorunusde yalniz qerar ucun lazim olan:
      Fənn · Sinif · Mövzu · Sual sayı · Kimə veriləcək? · «Suallara bax».  Sual menbeyi, cetinlik,
      testin adi, deqiq sual sayi - «Əlavə seçimlər» altinda.  Test DERHAL VERILMIR: yigilir, vereq
      acilir (suallar acıq, alici / son tarix / cehd secili gelir), muellim yoxlayib «Testi ver» basir.
      Tovsiye (son kecilen movzu) formanin ALTINDADIR ve formani doldurur - ozu test yigmir.  */
  var GMORE = false;    //  «Əlavə seçimlər» acıqdirsa yeniden cizilende de acıq qalsin
  var GSTU = null;      //  qrup id -> aktiv sagird sayi (Kimə setrinin altinda)
  var PSEND = null;     //  vereqe: {test, cls, stu, stus} - bir defelik (drawPaper oxuyur)
  var GCNTS = [5, 10, 15, 20];
  function genTopSum(f) {
    if (!f.topics.length) return "Bütün mövzular";
    if (f.topics.length > 1) return f.topics.length + " mövzu seçilib";
    var t = (FAC.topics || []).filter(function (x) { return x.id === f.topics[0]; })[0];
    return t ? topLabel(t, f.levels[0]) : (f.remNames[0] || "1 mövzu seçilib");
  }
  function genCntSegs(f) {
    return GCNTS.map(function (n) {
      return '<button type="button" class="seg' + (f.count === n ? " on" : "") + '" data-c="' + n + '">' + n + "</button>";
    }).join("");
  }
  function genModeHint(f) {
    return f.mode === "harder" ? "Əvvəl çətin suallar; çatmasa orta, sonra asan."
         : f.mode === "easier" ? "Əvvəl asan suallar; çatmasa orta, sonra çətin."
         : f.mode === "exact" ? "Hər səviyyədən tam bu qədər sual. Çatmasa, nisbət özü dəyişmir — nəyin çatmadığı yazılır."
         : "Asan, orta və çətin suallar qarışıq.";
  }
  /*  952 (GPT 08.12 4-cu bend): DEQIQ BOLGU - asan / orta / cetin ayrica say.  Cetin = difficulty 3
      (bankdaki «cetin-namized» nisani sayilmir).  Ilk acilista indiki saydan 40 / 40 / 20 %.  */
  function genSplit(f) {
    if (!f.split) {
      var c = f.count || 10, h = Math.round(c * 0.2), m = Math.round(c * 0.4);
      f.split = { easy: Math.max(c - h - m, 0), mid: m, hard: h };
    }
    return f.split;
  }
  function genSplitSum(f) { var sp = genSplit(f); return sp.easy + sp.mid + sp.hard; }
  function genSplitText(f) {
    var sp = genSplit(f);
    return sp.easy + " asan + " + sp.mid + " orta + " + sp.hard + " çətin = " + genSplitSum(f) + " sual";
  }
  function genSplitHtml(f) {
    var sp = genSplit(f);
    function fld(k, ad) {
      return '<div><label for="gs_' + k + '">' + ad + '</label><input id="gs_' + k + '" data-k="' + k +
        '" type="number" min="0" max="100" inputmode="numeric" value="' + sp[k] + '"></div>';
    }
    return '<div class="gsplit" id="gSplit"' + (f.mode === "exact" ? "" : " hidden") + ">" +
      '<div class="gsplr">' + fld("easy", "Asan") + fld("mid", "Orta") + fld("hard", "Çətin") + "</div>" +
      '<p class="gssum" id="gSplitSum">Cəmi: <b>' + genSplitSum(f) + "</b> sual</p></div>";
  }
  //  «Sual sayı» setri: deqiq bolgude say bolgunun cemidir - duymeler sonur, ziddiyyet olmur
  function genCntLock(f) {
    var ex = f.mode === "exact";
    Array.prototype.forEach.call(document.querySelectorAll("#gCntS [data-c]"), function (x) {
      x.disabled = ex;
      x.classList.toggle("on", Number(x.getAttribute("data-c")) === f.count);
    });
    if ($("gCnt")) { $("gCnt").disabled = ex; $("gCnt").value = f.count; }
    var h = $("gCntHint");
    if (h) { h.hidden = !ex; h.textContent = ex ? "Dəqiq bölgü: " + genSplitText(f) + "." : ""; }
    var sp = $("gSplit");
    if (sp) sp.hidden = !ex;
    if ($("gSplitSum")) $("gSplitSum").innerHTML = "Cəmi: <b>" + genSplitSum(f) + "</b> sual";
  }
  //  937: «Testdə: X çətin, Y orta, Z asan» - mix = {hard, mid, easy}
  function genMixText(m) {
    m = m || {};
    return "Testdə: " + (Number(m.hard) || 0) + " çətin, " + (Number(m.mid) || 0) + " orta, " + (Number(m.easy) || 0) + " asan";
  }
  function genMoreSum(f) {
    var x = [];
    x.push(f.pool === "mine" ? "öz suallarım" : (f.pool === "platform" ? "hazır suallar" : "bütün suallar"));
    if (f.difficulty.length) x.push(f.difficulty.slice().sort().map(function (d) { return DIFF[d].toLowerCase(); }).join(", "));
    if (f.mode === "harder") x.push("daha çətin");
    if (f.mode === "easier") x.push("daha asan");
    if (f.mode === "exact") { var sp = genSplit(f); x.push("dəqiq: " + sp.easy + " asan, " + sp.mid + " orta, " + sp.hard + " çətin"); }
    if (f.title) x.push("«" + f.title + "»");
    if (GCNTS.indexOf(f.count) < 0 && f.mode !== "exact") x.push(f.count + " sual");
    return x.join(" · ");
  }
  //  «Kimə veriləcək?» - qrup secimi; sagirdden gelende «yalnız Ad», tovsiyeden gelende hedefli siyahi
  function genKimHtml(f, cls) {
    if (f.back) {
      return '<p class="muted gkim0">Hazır olan kimi «' + esc(f.backName || "qrup") +
        "» tapşırıq ekranına qayıdacaqsınız — test orada seçilmiş gələcək.</p>";
    }
    var v = f.asgStu ? "s:" + f.asgStu : (f.asg || "");
    var opts = '<option value="">Heç kimə — yalnız test yığılsın</option>' +
      (f.asgStu ? '<option value="s:' + esc(f.asgStu) + '" selected>yalnız ' + esc(f.asgStuName || "şagird") + "</option>" : "") +
      //  qrup siyahisi hele gelmeyib - secilmis qrup bir anliq da olsa «Heç kimə» gorunmesin
      (!cls && f.asg && !f.asgStu ? '<option value="' + esc(f.asg) + '" selected>' + esc(f.fromName || "Seçilmiş qrup") + "</option>" : "") +
      (cls || []).map(function (c) {
        return '<option value="' + esc(c.id) + '"' + (v === c.id ? " selected" : "") + ">" + esc(c.name) + "</option>";
      }).join("");
    var n = f.asg && GSTU ? GSTU[f.asg] : null;
    var sub = f.asgStu ? "Yalnız bu şagird görəcək — qrupun qalanı yox."
      : (f.asg ? "Bütün qrup" + (n != null ? " · " + n + " şagird" : "")
        : "Test yığılacaq — sonra vərəqdən istədiyiniz qrupa verərsiniz.");
    return '<label for="gAsg">Kimə veriləcək?</label><select id="gAsg">' + opts + "</select>" +
      ((f.asgStus || []).length && f.asg && !f.asgStu ? genWhoHtml(f) : '<p class="muted gkimS" id="gAsgSub">' + sub + "</p>");
  }
  function genNote(f) {
    return f.back ? "" : (f.asg || f.asgStu ? "Baxışdan sonra göndəriləcək." : "Baxışdan sonra istəsəniz qrupa verərsiniz.");
  }
  function drawGen() {
    var f = genFilter();
    show('<div class="genw">' +
      '<header class="phd gph" id="genHd"><div class="phd-t">' +
          '<nav class="crumb" aria-label="Yol"><button type="button" class="cback" id="btnBack">' + ic("back") + "Geri</button></nav>" +
          "<h1>Test yığ</h1><p>Sinfi və mövzunu seçin, suallara baxın.</p></div></header>" +
      '<div id="gFill"></div>' +
      '<section class="card yk genf">' +
        (f.cls && f.topics.length
          ? '<div class="ok gnot">' + ic("check") +
            "<span>Hesabatdan gələn zəif mövzular seçilib: " + esc(f.remNames.join(", ")) +
            ". Qrupun səhv etdiyi suallara bənzəyənlər önə çəkiləcək. " +
            '<a href="#" id="gRemOff">Təmizlə</a></span></div>'
          : "") +
        (f.pool !== "mine" && !(ACC && ACC.plan)
          ? '<div class="warn gnot">' + ic("warn") +
            "<span>Hazır suallar abunə paketinə daxildir. Öz suallarınızdan yığa bilərsiniz.</span></div>"
          : "") +
        '<label for="gsub">Fənn</label><select id="gsub">' + genSubOpts(f) + "</select>" +
        /*  SINIF - COX SECIM (7 + 8 birlikde) - funksiya qalir, nisanlar yigcam bir setirdir  */
        '<label>Sinif</label><div class="chips num" id="gLevs">' + genLevChips(f) + "</div>" +
        '<p class="muted gh" id="gLevHint">' + esc(genLevHint(f)) + "</p>" +
        //  Movzu: bir setir; basanda siyahi + axtaris acilir (cox movzu secmek qalir)
        '<label>Mövzu</label>' +
        '<details class="gpick" id="gTopD"><summary><span id="gTopSum">' + esc(genTopSum(f)) + "</span>" + ic("down", "ar") + "</summary>" +
          '<div class="gpickb"><input id="gTq" autocomplete="off" placeholder="Mövzu axtar — məs. kəsr, zərf…" aria-label="Mövzu axtar">' +
            '<div id="gTqHits"></div><div id="gTopBox">' + genTopHtml(f) + "</div></div></details>" +
        '<label>Sual sayı</label><div class="segs gcnt" id="gCntS">' + genCntSegs(f) + "</div>" +
        '<p class="muted gh" id="gCntHint" hidden></p>' +
        '<details class="gmore" id="gMore"' + (GMORE ? " open" : "") + '><summary><span><b>Əlavə seçimlər</b>' +
            '<i id="gMoreSum">' + esc(genMoreSum(f)) + "</i></span>" + ic("right", "ar") + "</summary>" +
          '<div class="gmoreb">' +
            '<label>Sual mənbəyi</label><div class="segs" id="gPool">' +
              seg("mine", "Öz suallarım", f.pool) + seg("platform", "Hazır suallar", f.pool) + seg("all", "Hamısı", f.pool) + "</div>" +
            //  937: «Asan / Orta / Çətin» FILTRI evezine SEVIYYE (siralama): movzuda sual varsa test hemise yigilir
            '<label>Səviyyə</label><div class="segs" id="gMode">' +
              seg("mixed", "Qarışıq", f.mode || "mixed") + seg("easier", "Daha asan", f.mode || "mixed") + seg("harder", "Daha çətin", f.mode || "mixed") +
              seg("exact", "Dəqiq say", f.mode || "mixed") + "</div>" +
            '<p class="muted gmhint" id="gModeHint">' + esc(genModeHint(f)) + "</p>" +
            genSplitHtml(f) +
            '<div class="fieldrow"><div><label for="gTitle">Testin adı</label>' +
              '<input id="gTitle" maxlength="120" placeholder="boş qalsa: mövzu · sinif · tarix" value="' + esc(f.title) + '"></div>' +
              '<div style="flex:0 0 140px"><label for="gCnt">Dəqiq sual sayı</label>' +
              '<input id="gCnt" type="number" min="1" max="100" inputmode="numeric" value="' + f.count + '"></div></div>' +
          "</div></details>" +
        '<div id="gKim">' + genKimHtml(f, null) + "</div>" +
        '<div id="gPrev" class="gprev"><p class="muted">Hovuz yoxlanılır…</p></div>' +
        '<div id="gErr"></div>' +
        '<button class="btn go wide" id="btnMake">' + makeLabel(f) + ic("right") + "</button>" +
        '<p class="muted gnote2" id="gNote">' + genNote(f) + "</p>" +
      "</section>" +
      '<div id="gRec"></div></div>'
    );
    setBand("");
    main.classList.add("yig"); main.classList.add("yh"); main.classList.add("gpg");
    if (GREC_FILL) {
      $("gFill").innerHTML = '<div class="ok gnot">' + ic("check") + "<span>Forma dolduruldu — " + esc(GREC_FILL) +
        ". Yoxlayıb «Suallara bax» basın.</span></div>";
      GREC_FILL = "";
    }

    on("btnBack", "click", function () {
      //  imtina: geri qayidis niyyetini de temizleyirik
      if (f.back) { var gid = f.back; f.back = ""; f.backName = ""; goTo("#/a/" + gid + (YENI ? "/t" : "")); return; }
      //  GPT 16.12: haradan gelibse ora (Test ver ve ya qrup) - evvel hemise qrupun ozune aparirdi
      if (f.fromG) { var g0 = f.fromG; f.asg = ""; f.fromG = ""; f.fromName = ""; goBack("#/g/" + g0); return; }
      goBack("#/");
    });
    on("gRemOff", "click", function (e) {
      e.preventDefault();
      f.cls = ""; f.remNames = []; f.topics = [];
      drawGen();
    });
    on("gMore", "toggle", function () { GMORE = $("gMore").open; });
    on("gPool", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-v]") : null;
      if (!b) return;
      //  hovuz deyisende siyahilar da deyisir - fenn/sinif/movzu secimleri serverden teze suzulur
      f.pool = b.getAttribute("data-v");
      f.subject = ""; f.levels = []; f.topics = [];
      screenGen();
    });
    on("gMode", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-v]") : null;
      if (!b) return;
      f.mode = b.getAttribute("data-v");
      //  952: deqiq bolgude say bolgunun cemidir
      if (f.mode === "exact") { var n0 = genSplitSum(f); if (n0 >= 1 && n0 <= 100) f.count = n0; }
      genSync();
    });
    var tsp = null;
    on("gSplit", "input", function (e) {
      var k = e.target && e.target.getAttribute ? e.target.getAttribute("data-k") : "";
      if (!k) return;
      var v = String(e.target.value).trim(), n = v === "" ? 0 : Math.floor(Number(v));
      if (!(n >= 0)) return;
      genSplit(f)[k] = Math.min(n, 100);
      var sm = genSplitSum(f);
      if (sm >= 1 && sm <= 100) f.count = sm;
      genCntLock(f);
      if ($("gMoreSum")) $("gMoreSum").textContent = genMoreSum(f);
      clearTimeout(tsp);
      tsp = setTimeout(genPreview, 350);
    });
    //  Dinleyici gTopBox-a baglanir: qutunun ICI genSync-de yeniden yazilir
    on("gTopBox", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-t]") : null;
      if (!b) return;
      var t = b.getAttribute("data-t");
      var i = f.topics.indexOf(t);
      if (i >= 0) f.topics.splice(i, 1); else f.topics.push(t);
      genSync();
    });
    //  908: movzunu adla tap - fenn ve sinif ozu secilir, movzu nisani yanir
    var tq = null;
    on("gTq", "input", function () {
      clearTimeout(tq);
      tq = setTimeout(function () { topicSearch("gTqHits", $("gTq").value, f.pool, "gen"); }, 350);
    });
    on("gTqHits", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-th]") : null;
      if (!b) return;
      var tp = THITS[Number(b.getAttribute("data-i"))];
      if (!tp) return;
      f.subject = tp.subject_slug; f.levels = tp.level ? [tp.level] : [];
      f.topics = [tp.id]; f.cls = ""; f.remNames = [tp.name];
      var inp = $("gTq"); if (inp) inp.value = "";
      var hb = $("gTqHits");
      if (hb) hb.innerHTML = '<div class="ok" style="margin:10px 0 0">' + ic("check") +
        "<span>Seçildi: <b>" + esc(tp.name) + "</b> — " +
        esc([tp.subject, tp.level_name].filter(Boolean).join(", ")) + ".</span></div>";
      var sel = $("gsub"); if (sel) sel.value = f.subject;
      genSync(); genFacets();
    });
    on("gsub", "change", function () {
      //  23.10: fenn deyisende sinif secimi de SIFIRLANIR (kohne fennin sinifleri secili qalmasin)
      f.subject = $("gsub").value; f.topics = []; f.levels = [];
      genSync(); genFacets();
    });
    on("gLevs", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-l]") : null;
      if (!b) return;
      var k = b.getAttribute("data-l");
      var i = f.levels.indexOf(k);
      if (i >= 0) f.levels.splice(i, 1); else f.levels.push(k);
      //  Movzular sinife baglidir - sinif deyisdise secim menasizdir
      f.topics = [];
      genSync(); genFacets();
    });
    on("gTitle", "input", function () { f.title = $("gTitle").value; if ($("gMoreSum")) $("gMoreSum").textContent = genMoreSum(f); });
    var t = null;
    function cntSet(n, fromInput) {
      if (f.mode === "exact") return;
      f.count = n;
      Array.prototype.forEach.call(document.querySelectorAll("#gCntS [data-c]"), function (x) {
        x.classList.toggle("on", Number(x.getAttribute("data-c")) === n);
      });
      if (!fromInput && $("gCnt")) $("gCnt").value = n;
      if ($("gMoreSum")) $("gMoreSum").textContent = genMoreSum(f);
      clearTimeout(t);
      t = setTimeout(genPreview, 350);
    }
    on("gCntS", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-c]") : null;
      if (b) cntSet(Number(b.getAttribute("data-c")), false);
    });
    on("gCnt", "input", function () {
      var n = Number($("gCnt").value);
      if (n >= 1 && n <= 100) cntSet(Math.round(n), true);
    });
    function kimBind() {
      on("gAsg", "change", function () {
        var v = $("gAsg").value;
        if (v.indexOf("s:") === 0) return;
        //  basqa qrup / heç kim: sagird ve hedefli siyahi niyyeti bitir
        f.asg = v; f.asgStu = ""; f.asgStuName = ""; f.asgStus = []; f.fromG = v ? f.fromG : "";
        //  sinif hele secilmeyibse qrupun sinfi secilir (bilinen secim - muellimden yeniden sorusulmur)
        var c0 = v && !f.levels.length ? (CLS || []).filter(function (c) { return c.id === v; })[0] : null;
        var lc = c0 && c0.level_id ? levelCode(c0.level_id) : "";
        if (lc) { f.levels = [lc]; f.topics = []; genSync(); genFacets(); }
        kimDraw();
      });
      on("gWho", "click", function (e) {
        var b = e.target.closest ? e.target.closest("[data-w]") : null;
        if (!b) return;
        f.asgMode = b.getAttribute("data-w");
        Array.prototype.forEach.call($("gWho").querySelectorAll("[data-w]"), function (x) {
          x.classList.toggle("on", x === b);
        });
        if ($("gWhoTxt")) $("gWhoTxt").innerHTML = genWhoTxt(f);
      });
    }
    var CLS = null;
    function kimDraw() {
      if (!$("gKim")) return;
      $("gKim").innerHTML = genKimHtml(f, CLS);
      if ($("gNote")) $("gNote").textContent = genNote(f);
      kimBind();
    }
    kimBind();
    //  qrup siyahisi + sagird saylari ayrica dolur - secim suzgec deyismelerinde itmesin
    if (!f.back) Promise.all([
      sb.select("classes", { select: "id,name,level_id", eq: { account_id: ACC.id }, order: "name" })
        .then(function (r) { return loadLevels().catch(function () {}).then(function () { return r; }); }),
      sb.select("students", { select: "id,class_id", eq: { account_id: ACC.id, is_active: true } }).catch(function () { return []; })
    ]).then(function (rr) {
      CLS = rr[0] || [];
      GSTU = {};
      (rr[1] || []).forEach(function (x) { GSTU[x.class_id] = (GSTU[x.class_id] || 0) + 1; });
      //  30.10: qrupdan gelinib (alici bilinir), sinif hele secilmeyib - qrupun sinfi secilir (yeniden sorusulmur)
      var c1 = f.asg && !f.levels.length && !f.topics.length ? CLS.filter(function (c) { return c.id === f.asg; })[0] : null;
      var l1 = c1 && c1.level_id ? levelCode(c1.level_id) : "";
      if (l1) { f.levels = [l1]; genSync(); genFacets(); }
      kimDraw();
    }).catch(function () {});

    on("btnMake", "click", makeTest);
    genPreview();
  }

  /* Onizleme durust danisir: hovuzda o suzgecle HEQIQETEN nece
     ferqli sual var.  Az cixsa, muellim duymeni basmamis bilir. */
  //  sinif (ve ya konkret movzu) secilmeyibse test yigilmir
  function genNeedLev(f) { return !f.levels.length && !f.topics.length; }
  function genPreview() {
    var live = guard();
    var f = genFilter();
    var mb = $("btnMake");
    if (genNeedLev(f)) {
      if ($("gPrev")) $("gPrev").innerHTML = '<p class="gneed">' + ic("info") + "Əvvəl sinfi seçin — sonra suallara baxa bilərsiniz.</p>";
      if (mb && !busy) mb.disabled = true;
      return;
    }
    if (mb && !busy) mb.disabled = false;
    //  952: bolgunun cemi 1..100 olmalidir - serverden evvel burada deyilir
    if (f.mode === "exact" && (genSplitSum(f) < 1 || genSplitSum(f) > 100)) {
      if ($("gPrev")) $("gPrev").innerHTML = genSplitSum(f) < 1
        ? '<p class="gneed">' + ic("info") + "Bölgüdə ən azı bir sual olsun.</p>"
        : msg("err", "Testdə ən çoxu 100 sual ola bilər — bölgünün cəmi " + genSplitSum(f) + ".");
      if (mb && !busy) mb.disabled = true;
      return;
    }
    var my = JSON.stringify(genRule(f));
    sb.rpc("rpc_generate_preview", { p_rule: genRule(f) })
      .then(function (v) {
        if (!live()) return;
        var box = $("gPrev");
        /* Cavab gelene qeder suzgec deyisibse, kohne cavabi atiriq */
        if (!box || JSON.stringify(genRule(genFilter())) !== my) return;
        v = v || {};
        var found = Number(v.found) || 0, want = Number(v.want) || f.count;
        //  952: deqiq bolgu tutmur - hansi seviyyeden nece istenib / tapilib; nisbet ozu deyismir
        if (f.mode === "exact" && (v.short || []).length) {
          box.innerHTML = msg("err", "Dəqiq bölgü tutmur: " + v.short.map(function (x) {
              return x.ad + " — " + x.want + " lazımdır, yalnız " + x.found + " tapıldı";
            }).join("; ") + ". Nisbət özü dəyişdirilmir: həmin səviyyənin sayını azaldın və ya mövzunu, sinfi genişləndirin.");
          var mb2 = $("btnMake");
          if (mb2 && !busy) mb2.disabled = true;
          return;
        }
        //  26.10: hər şey qaydasindadirsa bir kicik setir (yasil qutu yox) - problem olanda qutu
        box.innerHTML = v.enough
          ? '<p class="gok">' + ic("check") + "Hovuzda kifayət qədər sual var — " + want + " sual yığılacaq.</p>" +
            //  937: «Daha asan / çətin»de terkib deterministikdir - evvelceden yazilir; «Qarışıq»da yalniz vereqde
            (f.mode === "harder" || f.mode === "easier" || f.mode === "exact" ? '<p class="gmix" id="gMix">' + esc(genMixText(v.mix)) + ".</p>" : "")
          //  Yeni muellimin oz suali yoxdur - bu xeta deyil, yol
          //  gostermekdir (evvel ilk aciliska qirmizi xeta cixirdi)
          : (f.pool === "mine" && !(Number((FAC.usage || {}).used) || 0)
              ? msg("warn", "Hələ öz sualınız yoxdur. «Sual bankı»nda yazın" +
                    ((ACC && ACC.plan)
                      ? " və ya yuxarıda «Platforma» seçin."
                      : " — hazır bank abunə paketi ilə açılır."))
              : msg("err", "Bu süzgəclə yalnız " + found + " fərqli sual tapıldı (" +
                    want + " istənilir). Süzgəci genişləndirin və ya sayı azaldın."));
      })
      .catch(function (e) {
        if (!live()) return;
        var box = $("gPrev");
        if (box) box.innerHTML = msg("err", fail(e));
      });
  }

  /*  Ad bos qalanda "Avtomatik test" evezine menali ad: fenn, sinif,
      tarix.  Canlida "1" adli test gorundu - muellim ad yazmaga vaxt
      qoymur, siyahida ise hansi test oldugu bilinmirdi.  */
  /*  UX-09 (GPT 08.12): «Riyaziyyat · 7-ci sinif · 8 dek» mövzunu demirdi - eyni gün iki
      müxtəlif mövzudan test siyahıda eyni adla qarışırdı.  Tək mövzu -> mövzunun adı, bir neçə
      mövzu -> ilk mövzu + «və daha N», mövzu seçilməyibsə fənn (əvvəlki kimi).  Müəllim
      ad sahəsinə yazsa o qalır.  */
  function genAutoTitle(f) {
    var sub = (FAC.subjects || []).filter(function (x) { return x.slug === f.subject; })[0];
    var tops = (f.topics || []).map(function (id) {
      var t = (FAC.topics || []).filter(function (x) { return x.id === id; })[0];
      return t ? t.name : "";
    }).filter(Boolean);
    if (!tops.length && (f.remNames || []).length) tops = f.remNames.slice();
    var parts = [tops.length === 1 ? tops[0]
               : tops.length > 1 ? tops[0] + " və daha " + (tops.length - 1) + " mövzu"
               : (sub ? sub.name : "Test")];
    if (f.levels.length === 1) parts.push(levelNameByCode2(f.levels[0]));
    else if (f.levels.length > 1) parts.push(f.levels.slice().sort(function (a, b) {
      return Number(a) - Number(b); }).join(", ") + " siniflər");
    parts.push(dateAz(new Date().toISOString()));
    return parts.join(" · ");
  }

  /*  «Tövsiyə olunan» - dərs planı olan qruplar üçün son keçilən fəsildən
      10 sual: bir toxunuşla yığılır və tapşırıq ekranına keçir.  Qrupdan
      gəlmişiksə yalnız o qrup, yoxsa hesabın qrupları (5-ə qədər).  */
  var GREC_SEQ = 0;
  var GREC_FILL = "";   //  tovsiyeden doldurulanda formanin ustunde bir defelik qeyd
  function loadGenRec(f) {
    var box = $("gRec");
    if (!box || !(ACC && ACC.plan)) return;
    var seq = ++GREC_SEQ;
    var q = f.back
      ? sb.select("classes", { select: "id,name", eq: { id: f.back } })
      : sb.select("classes", { select: "id,name", eq: { account_id: ACC.id }, order: "name" });
    q.then(function (cls) {
      cls = (cls || []).slice(0, 5);
      return Promise.all(cls.map(function (c) {
        return sb.rpc("rpc_lesson_prep", { p_class_id: c.id })
          .then(function (d) { return { c: c, d: d || {} }; })
          .catch(function () { return null; });
      }));
    }).then(function (rows) {
      if (seq !== GREC_SEQ || !$("gRec")) return;
      rows = (rows || []).filter(function (x) { return x && x.d.last && x.d.subject; });
      if (!rows.length) return;
      //  26.10: tovsiye formanin ALTINDADIR ve formani DOLDURUR (test ozu yigilmir) - muellim baxib «Suallara bax» basir
      $("gRec").innerHTML = '<section class="grec2"><p class="grh">Son keçilən mövzudan hazırla</p>' +
        rows.map(function (x, i) {
          var ch = x.d.last.group || x.d.last.topic;
          return '<button type="button" class="grow2" data-grec="' + i + '"><span><b>' + esc(ch) + "</b><i>" + esc(x.c.name) +
            " · 10 sual</i></span><s>Hazırla " + ic("right") + "</s></button>";
        }).join("") + "</section>";
      Array.prototype.forEach.call($("gRec").querySelectorAll("[data-grec]"), function (b) {
        b.addEventListener("click", function () {
          var x = rows[Number(b.getAttribute("data-grec"))];
          if (!x || busy) return;
          var ff = genFilter();
          ff.pool = "all";
          ff.subject = x.d.subject; ff.levels = x.d.level ? [x.d.level] : [];
          ff.topics = x.d.last.topic_id ? [x.d.last.topic_id] : [];
          ff.difficulty = []; ff.mode = "mixed"; ff.cls = ""; ff.remNames = [x.d.last.topic || ""]; ff.asgStu = ""; ff.asgStuName = ""; ff.asgStus = [];
          ff.count = 10;
          ff.title = (x.d.last.group || x.d.last.topic) + " — ev tapşırığı";
          //  tapsiriq ekranindan gelinibse (hemin qrup) ora qayidis qalir; yoxsa alici - hemin qrup
          if (ff.back && ff.back === x.c.id) { ff.asg = ""; }
          else { ff.back = ""; ff.backName = ""; ff.asg = x.c.id; }
          GREC_FILL = x.c.name + ": «" + (x.d.last.group || x.d.last.topic) + "», 10 sual";
          GEN_KEEP = true;
          screenGen();
          window.scrollTo({ top: 0 });
        });
      });
    }).catch(function () {});
  }

  //  qrup secilibse duymenin adi hemin iki isi deyir: yig VE ver
  /*  Sira 3 (934): tovsiyeden gelen hedefli siyahi - «Kimə» iki secimdir:
      yalniz zeif olanlar (susma) ve ya butun qrup.  Adlar gorunur - muellim
      kime getdiyini duymeni basmazdan EVVEL bilir (alici sayi deyisirse de).  */
  function genWhoHtml(f) {
    var L = f.asgStus || [], all = f.asgMode === "all";
    return '<label>Kimə</label>' +
      '<div class="segs" id="gWho" style="margin-bottom:8px">' +
        '<button type="button" class="seg' + (all ? "" : " on") + '" data-w="some">Yalnız zəif olanlar · ' + L.length + "</button>" +
        '<button type="button" class="seg' + (all ? " on" : "") + '" data-w="all">Bütün qrup</button>' +
      "</div>" +
      '<p class="muted" id="gWhoTxt" style="margin:0 0 14px">' + genWhoTxt(f) + "</p>";
  }
  function genWhoTxt(f) {
    var L = f.asgStus || [];
    if (f.asgMode === "all") {
      return "Baxışdan sonra test <b>bütün qrupa</b> veriləcək.";
    }
    //  26.10: test baxisdan sonra verilir - son tarix ve cehd vereqde secilir
    return "Baxışdan sonra test <b>yalnız bu " + L.length + " şagirdə</b> veriləcək: " +
      L.map(function (x) { return esc(firstName(x.name) || x.name); }).join(", ") +
      " — qrupun qalanı görmür.";
  }
  //  26.10: duyme nece oldugunu deyir - test derhal VERILMIR, evvel suallara baxilir
  function makeLabel(f) {
    return f.back ? "Testi yığ" : "Suallara bax";
  }

  function makeTest() {
    if (busy) return;
    var f = genFilter();
    if (genNeedLev(f)) { genPreview(); return; }
    $("gErr").innerHTML = "";
    setBusy("btnMake", true, makeLabel(f));
    //  26.10: alici YADDA SAXLANIR, tapsiriq verilmir - vereqde secili gelir, muellim yoxlayib verir
    var send = f.back ? null : {
      cls: f.asg || "", stu: f.asgStu || "",
      stus: ((f.asgStus || []).length && f.asgMode !== "all") ? f.asgStus.slice() : null
    };
    sb.rpc("rpc_generate_test", { p_rule: genRule(f), p_title: (f.title || "").trim() || genAutoTitle(f) })
      .then(function (v) {
        busy = false;
        //  niyyet bir defelikdir: sonraki «Test yığ» evvelki alicini daşımasın
        f.asg = ""; f.asgStu = ""; f.asgStuName = ""; f.asgStus = []; f.fromG = ""; f.fromName = "";
        //  Tapsiriq ekranindan gelmisiksa ora qayidiriq - teze test siyahida secili gelsin
        if (f.back) {
          var gid = f.back;
          f.back = ""; f.backName = "";
          PICKNEW = v.test_id;
          goTo("#/a/" + gid + (YENI ? "/t" : ""));
          return;
        }
        MADE = v.test_id;
        if (send) { send.test = v.test_id; PSEND = send; }
        nav("#/t/" + v.test_id);
      })
      .catch(function (e) {
        setBusy("btnMake", false, makeLabel(f));
        var el = $("gErr");
        if (el) el.innerHTML = msg("err", fail(e));
      });
  }

  /* ---------------------------------------------------------- veraq */
  /* ------------------------------------------- sual sehvi bildirisi
     Veraqdaki "Sehv bildir" duymesi: sualin altinda kicik forma acilir,
     rpc_report_question-a gedir.  Sual DEYISMIR - admin baxib qerar
     verir.  Eyni suala tekrar bildiris serverde sakitce udulur. */
  var R_REASONS = [
    ["cavab", "Cavab səhvdir"], ["sert", "Şərt qüsurludur"],
    ["yazi", "Yazı xətası"], ["diger", "Digər"]
  ];

  function reportForm(qid) {
    return '<div class="rfrm">' +
      '<select class="rsel">' + R_REASONS.map(function (r) {
        return '<option value="' + r[0] + '">' + r[1] + "</option>";
      }).join("") + "</select>" +
      '<input class="rnote" maxlength="300" placeholder="Qeyd (istəyə görə)…">' +
      '<button class="btn sm" data-rsend="' + esc(qid) + '">Göndər</button>' +
      '<button class="btn sm ghost" data-rcancel="' + esc(qid) + '">İmtina</button>' +
    "</div>";
  }

  function bindReportLinks() {
    var root = $("main");
    if (!root || root.dataset.rbound) return;
    root.dataset.rbound = "1";
    root.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button") : null;
      if (!b) return;
      var qid = b.getAttribute("data-rq");
      if (qid) {
        var slot = $("rs-" + qid);
        if (slot) slot.innerHTML = slot.innerHTML ? "" : reportForm(qid);
        return;
      }
      qid = b.getAttribute("data-rcancel");
      if (qid) { var s2 = $("rs-" + qid); if (s2) s2.innerHTML = ""; return; }
      qid = b.getAttribute("data-rsend");
      if (qid && !busy) {
        var slot3 = $("rs-" + qid);
        if (!slot3) return;
        busy = true; b.disabled = true;
        sb.rpc("rpc_report_question", {
          p_question: qid,
          p_reason: (slot3.querySelector(".rsel") || {}).value || "diger",
          p_note: (slot3.querySelector(".rnote") || {}).value || ""
        }).then(function () {
          busy = false;
          slot3.innerHTML = '<div class="rok">Bildirildi — təşəkkürlər. ' +
            "Baxılandan sonra düzəldiləcək.</div>";
        }).catch(function (e) {
          busy = false; b.disabled = false;
          slot3.innerHTML = reportForm(qid) +
            '<div class="rerr">' + esc(fail(e)) + "</div>";
        });
      }
    });
  }

  /* ================================================================
     DERS PAKETI (db/135): plan uzre her movzunun uc parcasi - isinme
     (dersden evvel, 5 sual), ev tapsirigi (Kecildi-den sonra, 10 sual),
     rub sinagi (son sinaqdan beri kecilenler, 20 sual).  Hamisi bir
     ekranda, bir toxunusla; neticeler setrin icinde.
     ================================================================ */
  var PKD = null, PK_FLASH = "";
  function screenPack(planId) {
    var live = guard();
    topTitle.textContent = "Dərs paketi";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    sb.rpc("rpc_pack_get", { p_plan_id: planId }).then(function (d) {
      if (!live()) return;
      PKD = d;
      drawPack(planId);
    }).catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }
  function pkCell(x, kind, it, paid) {
    if (x && x.test_id) {
      return '<a href="#/t/' + esc(x.test_id) + '" class="pkc has" title="vərəq">' +
        (x.takers ? '<b class="' + (x.avg >= 80 ? "pvh" : (x.avg >= 60 ? "pvm" : "pvl")) + '">' + Math.round(x.avg || 0) + "%</b><s>" + x.takers + " şagird</s>"
                  : "<b>verilib</b><s>hələ yazan yoxdur</s>") + "</a>";
    }
    if (kind === "warm") {
      return '<button class="pkb" data-pkwarm="' + esc(it.id) + '"' + (paid ? "" : ' disabled title="Abunə paketi ilə"') + ">5 sual</button>";
    }
    //  ev tapsirigi yalniz kecilmis movzuya (movcud qayda)
    return it.done
      ? '<button class="pkb" data-pkhw="' + esc(it.id) + '"' + (paid ? "" : ' disabled title="Abunə paketi ilə"') + ">10 sual</button>"
      : '<span class="pkc no" title="əvvəl «Keçildi»">—</span>';
  }
  function drawPack(planId) {
    var d = PKD, pl = d.plan || {}, items = d.items || [], exams = d.exams || [];
    var pend = Number(d.exam_pending) || 0;
    var PK_WARM = false;
    var h = '<button class="btn sm ghost" id="btnBack">' + ic("back") + esc(backLabel(pl.class || "Qrup")) + "</button>" +
      '<div class="spacer"></div>' +
      '<div class="card">' +
        "<h1>" + esc(pl.subject || "") + " · " + esc(pl.level || "") + "</h1>" +
        '<p class="muted" style="margin:4px 0 0">' + pl.done + " / " + pl.total + " mövzu keçilib · " +
          (d.students || 0) + " şagird. Hazır parçalar: " +
          (DERS_HAZIR ? "<b>isinmə</b> dərsdən əvvəl 5 asan sual (1 gün), " : "") +
          "<b>ev tapşırığı</b> «Keçildi»dən sonra 10 sual (7 gün), <b>rüb sınağı</b> keçilmiş mövzulardan 20 sual (7 gün). " +
          "Bir toxunuş — test yığılır və qrupa tapşırılır.</p>" +
        (d.paid ? "" : '<div class="warn" style="margin-top:10px">' + ic("info") + "<span>Hazır suallardan test yığmaq abunə paketi ilədir.</span></div>") +
      "</div>" +
      '<div class="spacer"></div>' +
      //  sinaq karti
      '<div class="card pkexam">' +
        '<div class="pt"><b>Rüb sınağı</b><span class="muted">' +
          (pend ? "son sınaqdan sonra " + pend + " mövzu keçilib" : "sınaq gözləyən mövzu yoxdur") + "</span></div>" +
        '<div class="plbtns">' +
          '<input id="pkCnt" type="number" min="5" max="50" value="20">' +
          '<button class="btn go sm" id="pkExam"' + (pend && d.paid ? "" : " disabled") + '>Sınaq yığ və tapşır</button>' +
          (pl.done > pend && pl.done > 0
            ? '<button class="btn sm ghost" id="pkExamAll"' + (d.paid ? "" : " disabled") + ' title="Bütün keçilmiş mövzulardan">Hamısından</button>' : "") +
        "</div>" +
        '<div id="pkMsg">' + PK_FLASH + "</div>" +
        (exams.length
          ? '<div class="pkexl">' + exams.map(function (e) {
              return '<a href="#/t/' + esc(e.test_id) + '" class="pkexr"><span>' + esc(e.title) +
                ' <s class="muted">· ' + dateAz(e.created_at) + " · " + e.questions + " sual</s></span>" +
                (e.takers ? '<b class="' + (e.avg >= 80 ? "pvh" : (e.avg >= 60 ? "pvm" : "pvl")) + '">' + Math.round(e.avg || 0) + "% · " + e.takers + "</b>" : "<b>hələ yazan yoxdur</b>") + "</a>";
            }).join("") + "</div>"
          : "") +
      "</div>" +
      '<div class="spacer"></div>' +
      //  movzu cedveli
      (function () {
        //  Sutun sayi CSS-de sabitdir (1fr 92px 92px).  Isinme sutunu
        //  cixanda «nowarm» sinfi qalan iki sutuna kecirir, yoxsa bos
        //  92px asili qalir.  PK_WARM burada hesablanir - basliqdan EVVEL.
        PK_WARM = DERS_HAZIR || items.some(function (x) { return !!x.warm; });
        return '<div class="card pad0 pktab' + (PK_WARM ? "" : " nowarm") + '">';
      })() +
        (function () {
          return '<div class="pkh"><span>Mövzu</span>' +
            (PK_WARM ? "<span>İsinmə</span>" : "") +
            "<span>Ev tapşırığı</span></div>";
        })() +
        (function () {
          var out = "", grp = null;
          items.forEach(function (it) {
            if (it.group && it.group !== grp) { grp = it.group; out += '<div class="pkg">' + esc(grp) + "</div>"; }
            out += '<div class="pkr' + (it.done ? " done" : "") + '" data-i="' + esc(it.id) + '">' +
              "<span><i>" + (it.done ? "✓" : it.ord) + "</i>" + esc(it.topic) +
                (it.examined ? ' <s class="pkex" title="rüb sınağına düşüb">sınaq</s>' : "") + "</span>" +
              //  23.09: isinme sutunu basliqla birlikde cixdi - xana da
              //  cixmalidir, yoxsa cedvel surusur.  Artiq yigilmis
              //  isinme varsa xana qalir: netice itmesin.
              (PK_WARM ? pkCell(it.warm, "warm", it, d.paid) : "") +
              pkCell(it.hw, "hw", it, d.paid) +
            "</div>";
          });
          return out;
        })() +
      "</div>";
    show(h);
    on("btnBack", "click", function () { goBack("#/g/" + pl.class_id); });
    //  yeniden yuklenende mesaj itmesin: bir defelik flash
    PK_FLASH = "";
    function done(msgTxt) {
      busy = false;
      PK_FLASH = msgTxt ? msg("ok", msgTxt) : "";
      screenPack(planId);
    }
    on("pkExam", "click", function () { pkExam(false); });
    on("pkExamAll", "click", function () { pkExam(true); });
    function pkExam(all) {
      if (busy) return;
      var n = Number(($("pkCnt") || {}).value) || 20;
      busy = true; $("pkExam").disabled = true; $("pkMsg").innerHTML = "";
      sb.rpc("rpc_pack_exam", { p_plan_id: planId, p_count: n, p_all: all }).then(function (r) {
        done("Sınaq yığıldı və tapşırıldı: " + r.items + " mövzu, " + r.count + " sual, 7 gün.");
      }).catch(function (e) { busy = false; $("pkExam").disabled = false; $("pkMsg").innerHTML = msg("err", fail(e)); });
    }
    var tab = document.querySelector(".pktab");
    if (tab) tab.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button") : null;
      if (!b || busy) return;
      var wid = b.getAttribute("data-pkwarm"), hid = b.getAttribute("data-pkhw");
      if (!wid && !hid) return;
      busy = true; b.disabled = true; b.textContent = "Yığılır…";
      if ($("pkMsg")) $("pkMsg").innerHTML = "";
      (wid ? sb.rpc("rpc_pack_warm", { p_item_id: wid, p_count: 5 })
           : sb.rpc("rpc_plan_test", { p_item_id: hid, p_count: 10 }))
        .then(function (r) {
          done((wid ? "İsinmə yığıldı və tapşırıldı: " : "Ev tapşırığı yığıldı və tapşırıldı: ") + (r.count || "") + " sual.");
        })
        .catch(function (e) { busy = false; b.disabled = false; b.textContent = wid ? "5 sual" : "10 sual"; alert(fail(e)); });
    });
  }

  /* ================================================================
     NUMUNE HESAB (db/136): anonim giris + rpc_demo_start - ziyaretcinin
     oz nusxesi.  Ust zolaq: numune oldugunu, sagird/valideyn kodlarini
     ve "oz hesabini ac" yolunu gosterir.
     ================================================================ */
  function screenDemo() {
    var live = guard();
    topTitle.textContent = "Nümunə hesab";
    show('<div class="card"><div class="skel">Nümunə hesab hazırlanır…</div>' +
         '<p class="muted" style="margin:8px 0 0">Üç qrup, 25 şagird, 45 günlük nəticə tarixçəsi qurulur — bir neçə saniyə.</p></div>');
    var p = sb.session() ? Promise.resolve() : sb.signInAnon();
    p.then(function () { return sb.rpc("rpc_demo_start", {}); })
     .then(function () { return refreshContext(); })
     .then(function () {
       if (!live()) return;
       btnOut.classList.remove("hide");
       topWho.textContent = (CTX.profile && CTX.profile.full_name) || "";
       demoBar();
       nav("#/");
     })
     .catch(function (e) {
       if (!live()) return;
       var t = fail(e);
       //  159: saatliq hedd (bot mudafiesi) - sakit kart, "Yeniden cehd et"
       if (/yeniden cehd|yenidən cəhd/i.test(t)) {
         show('<div class="card" id="demoLim"><b>Nümunə hazırlanır</b>' +
           '<p class="muted" style="margin:8px 0 14px">Bu saat çox adam baxır. Bir neçə dəqiqədən sonra yenidən cəhd edin, ' +
           'ya da öz hesabınızı 1 dəqiqəyə açın.</p>' +
           '<div class="btns"><button class="btn" id="demoRetry">Yenidən cəhd et</button> ' +
           '<button class="btn ghost" id="demoUp">Hesab aç</button></div></div>');
         on("demoRetry", "click", function () { screenDemo(); });
         on("demoUp", "click", function () { sb.signOut().then(function () { nav("#/"); screenAuth("up"); }); });
         return;
       }
       if (/anonymous|anonim|422|disabled/i.test(t)) {
         t = "Nümunə hesab hazır deyil (anonim giriş bağlıdır).";
       }
       show(msg("warn", t) +
         '<div class="card"><p style="margin:0 0 10px">Öz hesabınızı 1 dəqiqəyə açın — e-poçt və parol kifayətdir.</p>' +
         '<button class="btn go" id="demoUp">Hesab aç</button></div>');
       on("demoUp", "click", function () { sb.signOut().then(function () { nav("#/"); screenAuth("up"); }); });
     });
  }
  /*  Ust zolaqdaki duymenin adi: numunede «Nümunədən çıx».  Ziyaretci
      numuneye baxib sayta qayitmaq isteyende «Çıxış» ona giris formasi
      acirdi - hesabi olmayan adam ucun dalandir.  */
  function markDemo(on) {
    if (!btnOut) return;
    btnOut.textContent = on ? "Nümunədən çıx" : "Çıxış";
    btnOut.classList.toggle("demoout", !!on);
  }

  function demoBar() {
    var old = document.getElementById("demoBar");
    if (old) old.remove();
    markDemo(!!(ACC && ACC.is_demo));
    if (!ACC || !ACC.is_demo) return;
    var c = ACC.demo_codes || {};
    var d = document.createElement("div");
    d.id = "demoBar"; d.className = "demobar";
    d.innerHTML = "<span><b>Nümunə hesab</b> — hər şeyi sınaya bilərsiniz, 24 saat sonra silinir." +
      (c.student ? " Şagird kodu <code>" + esc(c.student) + "</code>" : "") +
      (c.parent ? " · valideyn kodu <code>" + esc(c.parent) + "</code>" : "") + "</span>" +
      '<button class="btn sm go" id="demoOwn">Öz hesabımı aç</button>';
    //  zolaq (#band) varsa onun ustune - zolaq kartla birlesik qalsin
    var main0 = document.getElementById("band") || document.getElementById("main");
    main0.parentNode.insertBefore(d, main0);
    on("demoOwn", "click", function () {
      sb.signOut().then(function () {
        CTX = null; ACC = null;
        var b = document.getElementById("demoBar"); if (b) b.remove();
        var pb = document.getElementById("payBar"); if (pb) pb.remove();
        try { history.replaceState(null, "", location.pathname); } catch (e) {}
        screenAuth("up");
      });
    });
  }

  /*  202: e-poct tesdiqi artiq qeydiyyata maneə deyil (Supabase-de
      «Confirm email» sondurulub; 6 qeydiyyatdan 3-u tesdiqlemirdi, 2-si
      unvani sehv yazmisdi).  Muellim panele dusur; tesdiqlenmeyibse
      sari zolaq xatirladir - parol berpasi ucun lazimdir.  «Sonra» bu
      sessiyada gizledir; novbeti acilisda yene cixir.  */
  function mailBar() {
    var old = document.getElementById("mailBar");
    if (old) old.remove();
    //  yeni qeydiyyatda hesab hele yoxdur (quruluş ekrani) - zolaq yene cixir
    if (ACC && ACC.is_demo) return;
    var hid = false;
    try { hid = sessionStorage.getItem("bil10_mailbar") === "1"; } catch (e) {}
    if (hid) return;
    sb.me().then(function (u) {
      if (!u || !u.email || u.email_confirmed_at) return;
      if (document.getElementById("mailBar")) return;
      var d = document.createElement("div");
      d.id = "mailBar"; d.className = "demobar mailbar";
      d.innerHTML = "<span>" + ic("warn") + "<b>E-poçtunuz təsdiqlənməyib.</b> Parolu unutsanız bərpa " +
          "məktubu <b>" + esc(u.email) + "</b> ünvanına gedəcək — poçtunuzdakı linkə keçin." +
          '<em id="mailMsg"></em></span>' +
        '<div class="mb-acts"><button class="btn sm" id="mailResend">Məktubu yenidən göndər</button>' +
        '<button class="btn sm ghost" id="mailLater">Sonra</button></div>';
      var main0 = document.getElementById("band") || document.getElementById("main");
      main0.parentNode.insertBefore(d, main0);
      on("mailResend", "click", function () {
        var b = $("mailResend"); if (!b) return;
        b.disabled = true;
        sb.resendSignup(u.email).then(function () {
          var m = $("mailMsg"); if (m) m.textContent = " Göndərildi — spam qovluğunu da yoxlayın.";
        }).catch(function (e) {
          b.disabled = false;
          var m = $("mailMsg"); if (m) m.textContent = " " + fail(e);
        });
      });
      on("mailLater", "click", function () {
        try { sessionStorage.setItem("bil10_mailbar", "1"); } catch (e) {}
        var x = document.getElementById("mailBar"); if (x) x.remove();
      });
    }).catch(function () {});
  }

  function screenPaper(id) {
    var live = guard();
    topTitle.textContent = "Test vərəqi";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    Promise.all([
      sb.rpc("rpc_test_preview", { p_test_id: id }),
      sb.select("classes", { select: "id,name,level_id", eq: { account_id: ACC.id }, order: "name" })
        .then(function (r) { return loadLevels().catch(function () {}).then(function () { return r; }); }),
      //  bu testin movcud teyinatlari - "verilib" siyahisi ucun
      sb.select("assignments", { select: "class_id,student_id,closes_at", eq: { test_id: id } })
        .catch(function () { return []; }),
      //  "kime" secimi: hesabin butun aktiv sagirdleri, qrupa gore suzulur
      sb.select("students", {
        select: "id,full_name,class_id",
        eq: { account_id: ACC.id, is_active: true },
        order: "full_name"
      }).catch(function () { return []; })
    ]).then(function (res) {
      if (!live()) return;
      var fresh = MADE === id; MADE = "";
      var qopen = PQOPEN === id; PQOPEN = "";
      //  26.10: Test yigdan gelen alici (bir defelik) - vereqde secili gelir
      PSEND_T = PSEND && PSEND.test === id ? PSEND : null; PSEND = null;
      var verildi = ASG; ASG = null;
      var xeta = ASG_ERR; ASG_ERR = null;
      drawPaper(res[0] || {}, res[1] || [], res[2] || [], res[3] || [], fresh, verildi, xeta);
      if (qopen && $("qFold")) { $("qFold").open = true; $("qFold").scrollIntoView({ block: "start" }); }
    }).catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }

  /* Cap / PDF: veraq ucun temiz nusxe qurulur (ekran metalari -
     movzu, cetinlik, "sehv bildir" - kagiza dusmur), brauzerin oz
     cap pencersi acilir.  Orada "PDF olaraq saxla" da var - elave
     kitabxana lazim deyil.  withKey=true olanda cavab acari AYRICA
     sehifede cixir; sagird nusxesinde duzgun cavab izi yoxdur. */
  /*  204: «Həmkarına göndər» - hazir metn + link.  Telefonda sistem
      paylasma penceresi (WhatsApp ordan secilir), masaustunde metn
      buferə kopyalanir.  Sebeke sorgusu yoxdur.  */
  /*  217: linkde muellimin OZ tovsiye kodu gedir - «kim getirdi»
      bilinsin.  Kod serverden alinir (rpc_ref_link); alinmasa link
      kodsuz gedir - paylasma dayanmir.  */
  function hemkarShare() {
    var box = $("hemkarMsg");
    function said(h) { if (box) box.innerHTML = h; }
    said('<p class="muted" style="margin:8px 0 0">Link hazırlanır…</p>');
    //  08.10: birbaşa WhatsApp (wa.me) açılır, mətn hazır yazılır, kontaktı orada seçirsiniz.
    //  Pəncərə klikin İÇİNDƏ açılmalıdır (kod serverdən gələndən sonra açsaq brauzer bloklayır).
    var w = null;
    try { w = window.open("about:blank", "_blank"); } catch (e) { w = null; }
    sb.rpc("rpc_ref_link", {}).catch(function () { return null; })
      .then(function (r) { hemkarPaylas(r || {}, w); });
  }
  function hemkarPaylas(r, w) {
    var url = "https://bil10.az/?src=hemkar" + (r.code ? "&r=" + r.code : "");
    var say = Number(r.n) || 0;
    //  Link ana səhifəyə aparır (həmkar sualları görmür) - mətn heç bir testə istinad etmir
    var txt = "Bil10 ilə tanış oldum: hazır sual bankından bir dəqiqəyə test yığıram, " +
      "şagird telefonda işləyir, nəticə və zəif mövzular özü gəlir. " +
      "Qrupunda sınaqdan keçir: " + url;
    var wa = "https://wa.me/?text=" + encodeURIComponent(txt);
    var box = $("hemkarMsg");
    //  Neçə həmkar gəlib - paylaşmağın qarşılığı görünsün
    var alt = say ? '<p class="muted" style="margin:8px 0 0">Bu linklə indiyə qədər <b>' +
        say + "</b> həmkar qeydiyyatdan keçib.</p>" : "";
    var acildi = false;
    if (w) {
      try { w.opener = null; w.location.href = wa; acildi = true; } catch (e) { try { w.close(); } catch (e2) {} }
    }
    //  WhatsApp-ı hesab edirik ki, açıldı; amma GÖNDƏRİLDİ demirik - mesajı özünüz göndərirsiniz.
    //  Açılmadısa (pəncərə bloklandı) düymə + mətn qalır.
    box.innerHTML = (acildi
        ? msg("ok", "WhatsApp açıldı — mətn hazırdır, kontaktı seçib göndərin.")
        : msg("warn", "WhatsApp avtomatik açılmadı — aşağıdakı düyməni basın.")) +
      '<p style="margin:8px 0 0"><a class="btn sm" target="_blank" rel="noopener" href="' + esc(wa) + '">' +
        ic("send") + "WhatsApp-da aç</a></p>" +
      '<details class="fold"><summary>Mətn</summary><textarea class="hmtxt" readonly rows="4">' + esc(txt) +
      "</textarea></details>" + alt;
  }

  /*  23.10 (UX yoxlamasi): capda variantlar QARISDIRILIR.  Bankda duzgun
      cavab sualların 97%-de BIRINCI variantdir (ord=1) - vereq bazadaki sira
      ile cap olunanda acar «A, A, A…» cixirdi, kagiz test yararsiz idi.
      Onlayn testde server variantlari her cehdde ozu qarisdirir
      (rpc_start_attempt, shuffle_options) - orada problem yox idi.
      Toxum = test + sual: eyni vereq her cap olunanda EYNI sirani verir
      (muellim iki defe cap etse acar uygun qalir).  Sagird nusxesi ile
      acar eyni massivden qurulur.  */
  function ppMix(seed, arr) {
    var h = 2166136261, a = arr.slice(), i, k, x;
    for (i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    h = h || 1;
    for (i = a.length - 1; i > 0; i--) {
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      k = (h >>> 0) % (i + 1);
      x = a[i]; a[i] = a[k]; a[k] = x;
    }
    return a;
  }

  /*  23.10: cox sinifli test (9 + 10) vereq basliginda «10-cu sinif» yazilirdi -
      testin OZ sinfi en yuxari sinifdir (103: qrup siyahisinda gorunsun deye),
      amma kagizda bu yanlis oxunur.  Baslıq testin adi kimi yazilir: «9, 10 siniflər».  */
  function testLevel(t) {
    var lv = t && t.gen_rule && t.gen_rule.levels;
    if (lv && lv.length > 1) {
      return lv.slice().sort(function (a, b) { return Number(a) - Number(b); }).join(", ") + " siniflər";
    }
    return (t && t.level) || "";
  }

  function paperPrint(t, withKey) {
    var qs = (t.questions || []).map(function (q) {
      if (q.kind === "text" || !(q.options || []).length) return q;
      var c = {}, k;
      for (k in q) c[k] = q[k];
      c.options = ppMix(String(t.id || "") + ":" + String(q.id || q.ord), q.options);
      return c;
    });
    var L = "ABCDEFGH";
    //  Su nisani: veraqi CAP EDEN muellimin adi + tam tarix.  Meqsed
    //  maneе yaratmaq deyil - sual basqa yerde cixsa, kimin cixardigi
    //  bilinsin.  Adi olmayan hesabda sadece "Bil10 · tarix" qalir.
    var d = new Date();
    var dm = function (n) { return (n < 10 ? "0" : "") + n; };
    var stamp = dm(d.getDate()) + "." + dm(d.getMonth() + 1) + "." + d.getFullYear();
    var who = (CTX && CTX.profile && CTX.profile.full_name) || "";
    //  204: reklam - sagird veraqi eve aparir, valideyn haradan
    //  oldugunu gorsun.  Unvan altliqda, her sehifede.
    var foot = "Bil10 ilə hazırlanıb · bil10.az" + (who ? " · " + esc(who) : "") + " · " + stamp;
    var box = $("printBox");
    if (!box) {
      box = document.createElement("div");
      box.id = "printBox";
      document.body.appendChild(box);
    }
    //  09.10 (istifadeci): PDF/cap vereqinde Bil10 loqosu + adi ayrica baslıqda.  Inline SVG (xarici sorgu YOXDUR),
    //  duz reng (cap gradienti itirmesin deye - bayaqkı «tpG» gradient id-si ile de toqquşmur).
    var brand = '<div class="ppbrand"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12.5 3.5 H18 A8.4 8.4 0 0 1 26.4 11.9 A8.4 8.4 0 0 1 18 20.3 H13.1 L8.3 24.6 Q7.1 25.6 7.1 24 V19.1 A8.4 8.4 0 0 1 4.1 11.9 A8.4 8.4 0 0 1 12.5 3.5 Z" fill="#087f75"/><g fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"><path d="M10.2 10.2 12.5 8.4 V16"/><ellipse cx="18.4" cy="12" rx="3.1" ry="4.1"/></g><path d="M22.5 19.5 h4.2 a3.6 3.6 0 0 1 3.6 3.6 a3.6 3.6 0 0 1-3.6 3.6 h-1 l2 3.4 -4.6-3.5 a3.6 3.6 0 0 1-4.2-3.5 a3.6 3.6 0 0 1 3.6-3.6 Z" fill="#f4c94f"/><path d="M23.4 23.2 l1.5 1.5 2.6-3" fill="none" stroke="#173b50" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      "<b>Bil10</b><span>onlayn test sistemi</span><em>bil10.az</em></div>";
    var h = brand + '<div class="pph">' +
      "<h1>" + esc(t.title || "") + "</h1>" +
      '<div class="ppm">' + esc(t.subject || "") +
        (testLevel(t) ? " · " + esc(testLevel(t)) : "") + " · " + qs.length +
        " sual" + (t.time_limit_sec ? " · vaxt: " + Math.round(t.time_limit_sec / 60) + " dəq" : "") +
        "</div>" +
      '<div class="ppf"><span>Ad, soyad: ________________________</span>' +
        "<span>Tarix: ____________</span><span>Bal: ______</span></div>" +
      "</div>" +
      qs.map(function (q) {
        var b = '<div class="ppq"><div class="ppb">' + q.ord + ". " + qt(q.body) +
          (q.kind === "multi"
            ? ' <i class="ppmu">(bir neçə düzgün cavab)</i>' : "") + "</div>" +
          fig(q.media_url);
        if (q.kind === "text") {
          b += '<div class="ppl">Cavab: _______________________________</div>';
        } else {
          b += (q.options || []).map(function (o, i) {
            return '<div class="ppo"><b>' + L.charAt(i) + ")</b> <span>" +
              qt(o.body) + "</span></div>";
          }).join("");
        }
        return b + "</div>";
      }).join("");
    if (withKey) {
      h += '<div class="ppk"><h2>Cavab açarı — ' + esc(t.title || "") + "</h2>" +
        '<div class="ppkn">Bu səhifə şagirdlərə paylanmır.</div>' +
        '<div class="ppkg">' +
        qs.map(function (q) {
          var a;
          if (q.kind === "text") {
            a = (q.options || []).filter(function (o) { return o.correct; })
              .map(function (o) { return qt(o.body); }).join(" / ");
          } else {
            a = (q.options || []).map(function (o, i) {
              return o.correct ? L.charAt(i) : "";
            }).filter(Boolean).join(", ");
          }
          return "<span><b>" + q.ord + ".</b> " + (a || "—") + "</span>";
        }).join("") + "</div></div>";
    }
    //  Tekrarlanan altliq: <tfoot> her cap sehifesinde tekrarlanir VE
    //  ozune yer ayirir - position:fixed kimi suallarin ustune dusmur.
    box.innerHTML = '<table class="ppw"><tfoot><tr><td>' +
      '<div class="ppfoot">' + foot + "</div></td></tr></tfoot>" +
      "<tbody><tr><td>" + h + "</td></tr></tbody></table>";
    //  yigcam: kicik srift, variantlar bir setirde - 30 sual 2 sehifeye sigir
    box.classList.toggle("compact", !!($("prnC") && $("prnC").checked));
    document.body.classList.add("printing");
    function off() {
      document.body.classList.remove("printing");
      window.removeEventListener("afterprint", off);
    }
    window.addEventListener("afterprint", off);
    window.print();
    //  afterprint bezi brauzerlerde gelmir - ehtiyat temizlik
    //  (sinif yalniz @media print-e tesir edir, ekranda gorunmur)
    setTimeout(off, 2000);
  }

  //  «2026-11-02» -> «2 noyabr 2026, bazar ertəsi» (tarix secicisinin yaninda - brauzer formati caşdirmasin)
  function dateLongAz(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
    if (!m) return v || "";
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    var ay = ["yanvar","fevral","mart","aprel","may","iyun","iyul","avqust","sentyabr","oktyabr","noyabr","dekabr"];
    return d.getDate() + " " + ay[d.getMonth()] + " " + d.getFullYear() + ", " + GUNTAM[d.getDay() || 7].toLowerCase();
  }
  function isoLongAz(iso) {
    var d = new Date(iso), z = function (n) { return (n < 10 ? "0" : "") + n; };
    return isNaN(d) ? "—" : dateLongAz(d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()));
  }
  function drawPaper(t, classes, asgs, students, fresh, verildi, xeta) {
    students = students || [];
    //  Yalniz QRUP teyinatlari qrupu secimden cixarir; ferdi teyinat
    //  cixarmir - hemin qrupun basqa sagirdine de vermek olar.
    var asgMap = {}, soloN = {};
    (asgs || []).forEach(function (a) {
      if (a.student_id) soloN[a.class_id] = (soloN[a.class_id] || 0) + 1;
      else asgMap[a.class_id] = a;
    });
    var given = classes.filter(function (c) { return asgMap[c.id]; });
    var freeCls = classes.filter(function (c) { return !asgMap[c.id]; });
    /*  UX-06 (GPT 08.12): «Heç kimə — yalnız test yığılsın» ile yigilan 7-ci sinif testinin
        vereqinde Qrup secimi SESSIZ ilk qrup idi (11-ci sinif — DİM hazırlıq, bütün qrup 5).
        Indi qrup secilmeyib gelir - muellim ozu secir.  Testin sinfine uygun qruplar evvelde
        ve «test sinfinə uyğun» yazilir (teklif, secim yox).  Qrup evvelceden niyyetle gelibse
        (generatorda alici secilib / xeta - PSEND_T, xeta.cid) - o secili qalir (asagida).  */
    var tLv = String(t.level || "");
    function clsFits(c) { return !!tLv && levelName(c.level_id) === tLv; }
    freeCls = freeCls.filter(clsFits).concat(freeCls.filter(function (c) { return !clsFits(c); }));
    var qs = t.questions || [];
    var done = Number(t.done) || 0;
    //  Diaqnostik test (118): "her movzudan 3 sual", yalniz bir sagirde.
    //  "Yeniden yig" ve "Qrupa teyin et" burada menasizdir - server de
    //  redd edir (119); idareetme sagird ekranindaki kartdadir.
    var diag = !!(t.gen_rule && t.gen_rule.kind === "diagnostic");
    var diagStu = diag ? (students || []).filter(function (x) {
      return x.id === t.gen_rule.student; })[0] : null;
    topTitle.textContent = t.title || "Test vərəqi";
    function pMetaHtml() {
      return esc(t.subject || "") + (testLevel(t) ? " · " + esc(testLevel(t)) : "") +
        " · " + qs.length + " sual" +
        (t.time_limit_sec ? " · ⏱ " + Math.round(t.time_limit_sec / 60) + " dəq" : "") +
        (done ? " · " + done + " şagird işləyib" : "");
    }
    /*  GPT 10.12 (Sahibin telefon sikayeti): «Test müddəti» Digər əməliyyatlar içində gizli idi ve secilende
        vereq YENIDEN cizilirdi - secilmis qrup, Kimə, son tarix, cehd sayi itirdi (tapsiriq son tarixsiz getdi).
        Indi muddet gonderme blokundadir (Son tarix ve Cəhd sayı yaninda), secim serverde yazilir, vereq
        yeniden cizilmir.  Forma yoxdursa (test butun qruplara verilib) secim Digər əməliyyatlar-da qalir.  */
    var formShown = !diag && freeCls.length > 0;
    var preCls = (PSEND_T && PSEND_T.cls) || (PDRAFT && PDRAFT.test === t.id && PDRAFT.cls) || "";
    var preOpen = !!preCls && freeCls.some(function (c) { return c.id === preCls; });
    //  953: hazir (platforma) test yalniz oxunur - ad, muddet, yeniden yig, sil yoxdur (kohne bazada 'own' yoxdur - oz test sayilir)
    var own = t.own !== false;
    var LIMS = [0, 5, 10, 15, 20, 30, 45, 60, 90];
    var limNow = Math.round((t.time_limit_sec || 0) / 60);

    show(
      '<button class="btn sm ghost" id="btnBack">' + ic("back") + esc(backLabel("Test yığ")) + "</button>" +
      '<div class="spacer"></div>' +
      '<div class="card">' +
        "<h1>" + esc(t.title || "") + "</h1>" +
        '<p class="muted" id="pMeta" style="margin:8px 0 0">' + pMetaHtml() + "</p>" +
        //  937: faktiki terkib - vereqin oz suallarindan (hemise duz)
        (qs.length ? '<p class="muted pmix" id="pMix">' + esc(genMixText({
            hard: qs.filter(function (q) { return Number(q.difficulty) === 3; }).length,
            mid:  qs.filter(function (q) { return Number(q.difficulty) === 2; }).length,
            easy: qs.filter(function (q) { var d = Number(q.difficulty); return d !== 2 && d !== 3; }).length })) + "</p>" : "") +
        '<div id="pErr"></div>' +
      "</div>" +
      /*  26.10 (istifadeci): ardicilliq - SUALLAR -> alici ve tarix -> «Testi ver»; ikinci derece
          emeliyyatlar (cap, ad, yeniden yig, vaxt, sil) en asagida «Digər əməliyyatlar» altinda.  */
      (diag ? "" :
          (verildi
            ? '<div class="ok pasgok">' + ic("check") + "<span>" +
                "<b>Tapşırıq verildi.</b> " +
                (verildi.hami
                  ? "«" + esc(verildi.qrup) + "» — bütün şagirdlər bu testi indi görür."
                  //  «Kimə» siyahisinda ad onsuz da «yalnız Aysel M.» kimidir -
                  //  bas sozu atiriq, yoxsa «yalnız ... (yalnız o)» cixir.
                  : (verildi.n > 1
                    //  Sira 3: hedefli - say + adlar (alici siyahisi ile tapsiriq EYNI olsun)
                    ? "Yalnız bu " + verildi.n + " şagird bu testi görür: " + esc(verildi.who) +
                      " — qrupun qalanı yox."
                    : "Yalnız " + esc(verildi.who.replace(/^yalnız\s+/i, "")) +
                      " bu testi görür — qrupun qalanı yox.")) +
                (verildi.son
                  ? " Son tarix: " + esc(isoLongAz(verildi.son)) + "."
                  : " Son tarix yoxdur — siz götürənə qədər açıq qalır.") +
                " Cəhd sayı: " +
                (verildi.cehd === 0 ? "limitsiz" : String(verildi.cehd)) + "." +
                "<br>Şagird öz giriş kodu ilə " +
                "<b>bil10.az/sagird</b> ünvanına girəndə test onun " +
                "siyahısında olacaq — ayrıca link, fayl və ya mesaj " +
                "göndərmək lazım deyil. Nəticə həll edən kimi bu panelə düşür." +
              "</span></div>"
            : "") +
          //  Tapsiriq VERILMEDI - sebebi yazilir, forma o qrupu secili acir
          (xeta
            ? msg("warn", "Test yığıldı, amma «" + xeta.qrup + "» qrupuna tapşırıq " +
                "verilə bilmədi: " + xeta.msg + " Aşağıdan özünüz verə bilərsiniz.")
            : "") +
          (fresh && !verildi && !xeta && (freeCls.length || !classes.length)
            ? msg("ok", classes.length
                ? (PSEND_T && PSEND_T.cls
                    ? "Test hazırdır, hələ verilməyib. Suallara baxın — alıcı və son tarix aşağıda seçilib, yoxlayıb «" +
                      asgBtnLabel() + "» basın."
                    : "Test hazırdır. Suallara baxın, sonra aşağıda qrupa verin — şagird dərhal öz siyahısında görəcək.")
                : "Test hazırdır. Bir qrup adı yazın — test ona veriləcək, " +
                  "sonra şagirdləri əlavə edərsiniz.")
            : "")
      ) +
      /*  08.10 (istifadeci): kohne test acilanda suallar BAGLI gelir - 30-50 sualli vereq sehifeni uzadirdi.
          26.10: TEZE yigilmis test (Test yigdan «Suallara bax») - suallar ACIQ, alici formasi onlardan sonra.
          Cap / PDF ayri nusxe qurur (printBox), bu DOM-a baxmir.  */
      '<details class="qfold" id="qFold"' + (fresh ? " open" : "") + '><summary><h2>Suallar</h2><span class="fn">' + qs.length + " sual</span></summary>" +
      '<div class="card pad0 paper">' +
        qs.map(function (q) {
          return '<div class="pq">' +
            '<div class="qh"><b>' + q.ord + ". " + qt(q.body) + "</b></div>" +
            fig(q.media_url) +
            '<div class="qm">' +
              (q.topic ? "<span>" + esc(q.topic) + "</span><span>·</span>" : "") +
              '<span class="dif d' + (Number(q.difficulty) || 2) + '">' +
                DIFF[Number(q.difficulty) || 2] + "</span>" +
              "<span>·</span><span>" + (q.mine ? "öz sualınız" : "hazır bank") + "</span>" +
              (q.remedial
                ? '<span class="rem">səhvə bənzər</span>' : "") +
              //  132: sablon sual - vereqdeki bir variantdir
              (q.tpl ? '<span class="tpl">şablon · hər şagirdə fərqli rəqəm</span>' : "") +
              '<button class="rlink" data-rq="' + esc(q.id) + '">Səhv bildir</button>' +
            "</div>" +
            '<div class="rslot" id="rs-' + esc(q.id) + '"></div>' +
            (q.options || []).map(function (o) {
              return '<div class="popt' + (o.correct ? " ok" : "") + '">' +
                (o.correct ? ic("check") : "") + "<span>" + qt(o.body) + "</span></div>";
            }).join("") +
            (q.explanation
              ? '<div class="pex">' + qt(q.explanation) + "</div>" : "") +
          "</div>";
        }).join("") +
      "</div></details>" +
      '<div class="spacer"></div>' +
      (diag
        ? "<h2>Diaqnostika</h2>" +
          '<div class="card" id="pDiag">' +
            '<div class="pgrow">' + ic("person") + "<span>Hər mövzudan 3 sual — " +
              (diagStu
                ? "yalnız <b>" + esc(diagStu.full_name || "") + "</b> üçün"
                : "yalnız bir şagird üçün") +
              ", bir cəhd.</span></div>" +
            '<p class="muted" style="margin:10px 0 0">Qrupa verilmir və yenidən yığılmır: ' +
              "nəticə, mövzu xəritəsi və «Yenidən diaqnostika» şagirdin öz ekranındadır." +
              //  qisa ad noqte ile bitir ("Huseynov M.") - cumle sonuna ikinci noqte qoyulmur
              (diagStu
                ? ' <a href="#/s/' + esc(diagStu.id) + "/" + esc(diagStu.class_id || "") +
                  '">' + esc(diagStu.full_name || "Şagird") + " → şagird ekranı</a>"
                : "") +
            "</p>" +
          "</div>"
        : '<h2 id="pAsgH">Qrupa təyin et</h2>' +
          /*  Tapsiriq indice verildi - NE BAS VERDIYINI aciq yaziriq.
              Evvel yalniz «verilib» setri qalirdi ve muellim testin
              sagirde catib-catmadigini bilmirdi.  Uc sual cavablanir:
              kime getdi · o necə gorecek · sizin elave is gorməyiniz
              lazimdirmi.  */
          /*  msg() metni ESCAPE edir - burada <b>/<br> lazimdir, ona gore
              qutu elle qurulur.  Istifadeci melumati (qrup adi, sagird
              adi) ayrica esc()-den kecir.  */
      '<div class="card">' +
        (given.length || Object.keys(soloN).length
          ? '<div class="pgiven">' +
            given.map(function (c) {
              var a = asgMap[c.id];
              return '<div class="pgrow">' + ic("check") +
                "<span><b>" + esc(c.name) + "</b> — verilib" +
                (a.closes_at ? " · son tarix " + isoLongAz(a.closes_at) : " · açıq") +
                "</span></div>";
            }).join("") +
            //  ferdi teyinatlar: qrupu bloklamir, amma gorunmelidir
            classes.filter(function (c) { return soloN[c.id]; })
              .map(function (c) {
                return '<div class="pgrow">' + ic("person") +
                  "<span><b>" + esc(c.name) + "</b> — " + soloN[c.id] +
                  " şagirdə fərdi verilib</span></div>";
              }).join("") + "</div>"
          : "") +
        (classes.length && !freeCls.length
          ? '<p class="muted" style="margin:0">Bu test bütün qruplarınıza verilib.</p>'
          : "") +
        (freeCls.length
          ? (given.length || verildi
              //  Verilmis qrup varsa forma BASQA qrup ucundur - yoxsa
              //  muellim «hara verirem?» sorusunda qalir (29.09)
              //  08.10 (istifadeci): tapsiriq artiq verilibse forma «casdirici» idi - indi BAGLI «Başqa qrupa da ver»
              //  (xeta halinda aciq qalir: muellim ozu vermeli olur)
              ? (!xeta
                  //  GPT 16.12: qrupdan gelinib (PSEND_T / PDRAFT) ve hemin qrup hele verilmeyib - bolme ACIQ, yoxsa «Testi ver» gizli qalirdi
                  ? '<details class="fold pother"' + (preOpen ? " open" : "") + '><summary>Başqa qrupa da ver</summary>'
                  : '<p class="muted" style="margin:0 0 10px"><b>Başqa qrupa da vermək üçün:</b></p>')
              : "") +
            //  UX-06: evvel QRUP, sonra «Kimə» (sagird siyahisi qrupdan asilidir)
            '<div><label for="pCls">Qrup</label><select id="pCls">' +
              '<option value=""' + (xeta && xeta.cid ? "" : " selected") + ">— Qrupu seçin —</option>" +
              freeCls.map(function (c) {
                return '<option value="' + esc(c.id) + '"' +
                  (xeta && xeta.cid === c.id ? " selected" : "") + ">" + esc(c.name) +
                  (clsFits(c) ? " · test sinfinə uyğun" : "") +
                  (soloN[c.id] ? " · " + soloN[c.id] + " şagirdə verilib" : "") +
                  "</option>";
              }).join("") + "</select></div>" +
            '<div><label for="pWho">Kimə</label>' +
              '<select id="pWho"></select></div>' +
            '<div id="pWhoMany" class="pwmbox" style="display:none"></div>' +
            '<p class="muted" style="margin:-8px 0 14px">Tək şagird ' +
              "seçsəniz, tapşırığı yalnız o görəcək — qrupun qalanı yox.</p>" +
            '<div class="fieldrow">' +

              //  26.10: brauzerin «11/02/2026» yazisi caşdirirdi - sahede «2 noyabr 2026, bazar ertəsi»
              //  yazilir, altinda hemin tarix secicisi (basanda acilir)
              '<div><label for="pDate">Son tarix</label>' +
                '<div class="dfld"><span id="pDateTxt">Seçilməyib — açıq qalır</span>' + ic("cal") +
                '<input type="date" id="pDate" aria-describedby="pDateTxt"></div></div>' +
              '<div class="pfsm"><label for="pTry">Cəhd sayı</label>' +
                '<select id="pTry"><option value="1">1 cəhd</option>' +
                '<option value="2">2 cəhd</option><option value="3">3 cəhd</option>' +
                '<option value="0">Limitsiz</option></select></div>' +
              //  GPT 10.12: muddet gonderme blokunda - testin ozune aiddir, secende vereq yeniden cizilmir
              (!own ? '<div class="pfsm"><label>Test müddəti</label><p class="pfro">' +
                  (limNow ? limNow + " dəqiqə" : "Vaxtsız") + " · hazır test</p></div>" :
              '<div class="pfsm"><label for="pLimSel">Test müddəti</label>' +
                '<select id="pLimSel">' + LIMS.map(function (m) {
                  return '<option value="' + m + '"' + (m === limNow ? " selected" : "") + ">" +
                    (m ? m + " dəqiqə" : "Vaxtsız") + "</option>";
                }).join("") + "</select></div>") +
            "</div>" +
            '<p class="muted pfhint" id="pLimMsg">' +
              "<b>Son tarix</b> — tapşırıq hansı günə qədər açıqdır (boş qalsa, siz götürənə qədər). " +
              "<b>Test müddəti</b> — şagird başlayandan sonra neçə dəqiqəsi var; testin özünə aiddir. " +
              "<b>Cəhd sayı</b> — testi neçə dəfə işləyə bilər; hesabatda həm ilk, həm ən yaxşı nəticə görünür.</p>" +
            '<div id="pLimSt" aria-live="polite"></div>' +
            '<div id="pAsgMsg"></div>' +
            '<button class="btn go" id="btnPAsg">' + ic("plus") + asgBtnLabel() + "</button>" +
            ((given.length || verildi) && !xeta ? "</details>" : "")
          : (classes.length
              ? ""
              /*  Muellimi basqa ekrana gondermek dalan idi - orada test
                  yaddan cixirdi.  Qrup buradaca yaranir ve test derhal
                  ona verilir: bir forma, bir duyme.  */
              : '<p class="muted" style="margin:0 0 12px">Hələ qrupunuz yoxdur. ' +
                  "Adını yazın — qrup yaranacaq və bu test dərhal ona veriləcək.</p>" +
                '<div class="fieldrow">' +
                  '<div><label for="pNewG">Qrup adı</label>' +
                    '<input id="pNewG" placeholder="məsələn: Cümə qrupu"></div>' +
                  '<div style="flex:0 0 148px"><label for="pNewL">Sinif</label>' +
                    '<select id="pNewL"><option value="">Sinif seçilməyib</option></select></div>' +
                "</div>" +
                '<div id="pNewErr"></div>' +
                '<button class="btn go" id="btnNewG">' + ic("plus") +
                  "Qrup yarat və testi ver</button>")) +
      "</div>") +
      '<div class="spacer"></div>' +
      '<details class="fold pmore" id="pMore"><summary><span><b>Digər əməliyyatlar</b>' +
        '<i>' + (diag || !own ? "çap / PDF" : (formShown ? "çap / PDF, adı dəyiş, yenidən yığ, sil" : "çap / PDF, adı dəyiş, yenidən yığ, vaxt, sil")) + "</i></span>" + ic("right", "ar") + "</summary>" +
        /*  23.09 (istifadeci: «butonlar yan yana qatisiq nedir bele?»).
            Bir setirde 9 element, bes ayri gorunusde idi: yasil, nane,
            sari, ag, checkbox, acilan siyahi.  Uc qusur:
              - uc reng ailesi yan-yana, hansinin vacib oldugu bilinmirdi;
              - «Yigcam» ve «vaxtsiz» EMELIYYAT deyil, AYARDIR - amma
                duyme kimi geyinmisdi;
              - «Sil» «Adi deyis» ile eyni cekide idi: geri qaytarilmayan
                emeliyyat adi duyme ile yan-yana durmamalidir.
            Indi dord zolaq: esas / cap / sakit / tehlukeli.
            «Cavab acari ile» ayrica duyme idi (sari) - indi capin
            AYARIDIR: bir duyme, iki checkbox.  */
        '<div class="tacts">' +
          //  26.10: «Qrupa ver» (formaya surusme) duymesi yoxdur - forma suallardan derhal sonradir
          //  2. CAP - duyme + ayarlari.  Ayarlar duymenin YANINDA deyil,
          //     ALTINDA qruplasir: hansi emeliyyata aid oldugu gorunsun.
          '<div class="tact2">' +
            '<button class="btn sm" id="btnPrn">' + ic("print") + "Çap / PDF</button>" +
            '<label class="prnc"><input type="checkbox" id="prnK"> cavab açarı ilə</label>' +
            '<label class="prnc"><input type="checkbox" id="prnC"> yığcam</label>' +
          "</div>" +
          //  3. SAKIT - hamisi ag, eyni cekide; vaxt limiti de buradadir
          '<div class="tact3">' +
            (own && t.gen_rule && !done && !diag
              ? '<button class="btn sm ghost" id="btnRegen">' + ic("gen") +
                "Yenidən yığ</button>"
              : "") +
            (diag || !own ? "" :
              '<button class="btn sm ghost" id="btnTRen">' + ic("pen") + "Adı dəyiş</button>") +
            /*  192: vaxt limiti - testin ozunde saxlanir, butun
                teyinatlara aiddir.  Sagird geri sayan saat gorur, vaxt
                bitende cavablar ozu gonderilir; qerar serverdedir.  */
            (diag || formShown || !own ? "" :
              //  «set» sinfi: vaxt SECILIBSE cip marka rengine kecir -
              //  secilmeyib ise qonsulari kimi ag qalir (bax .tact3)
              '<details class="plim' + (t.time_limit_sec ? " set" : "") +
                '" id="pLim" data-min="' + Math.round((t.time_limit_sec || 0) / 60) + '">' +
                '<summary title="Vaxt limiti">' + ic("clock") + "<span>" +
                  (t.time_limit_sec ? Math.round(t.time_limit_sec / 60) + " dəq" : "vaxtsız") +
                  "</span>" + ic("right") + "</summary>" +
                '<div class="plimm">' +
                  [0, 5, 10, 15, 20, 30, 45, 60, 90].map(function (m) {
                    return '<button type="button" data-min="' + m + '"' +
                      (Math.round((t.time_limit_sec || 0) / 60) === m ? ' class="on"' : "") + ">" +
                      (m ? m + " dəq" : "vaxtsız") + "</button>";
                  }).join("") +
                "</div></details>") +
          "</div>" +
          //  4. TEHLUKELI - ayrica, sag kenarda, kicik
          (diag || !own ? "" :
            '<div class="tact4"><button class="btn sm ghost tdel" id="btnTDel"' +
              (done ? ' disabled title="Şagird işləyib — silinmir"' : ' title="Testi sil"') + ">" +
              ic("x") + "Sil</button></div>") +
        "</div>" +
        '<p class="muted" style="margin:10px 0 0">Çap pəncərəsində printer ' +
          "əvəzinə «PDF olaraq saxla» seçsəniz, vərəq fayl kimi yüklənəcək. " +
          "«cavab açarı ilə» qeyd etsəniz, açar ayrıca səhifədə çıxır.</p>" +
        (t.gen_rule && done && !diag
          ? '<p class="muted" style="margin:8px 0 0">Bu testi artıq şagird ' +
            "işlədiyi üçün yeniləmək olmaz — yeni test yığın.</p>"
          : "") +
      "</details>"
    );

    on("btnBack", "click", function () { goBack("#/gen"); });
    bindReportLinks();

    function goAsg(focus) {
      var h = $("pAsgH");
      if (h) {
        //  Yapisqan zolagin altinda qalmasin - onun hundurluyu qeder geri
        var bar = document.querySelector(".top");
        var off = (bar ? bar.getBoundingClientRect().height : 0) + 12;
        var y = h.getBoundingClientRect().top + window.scrollY - off;
        window.scrollTo({ top: y < 0 ? 0 : y, behavior: "smooth" });
      }
      if (focus && $("pCls")) $("pCls").focus();
    }
    on("btnGoAsg", "click", function () {
      goAsg(true);
      if (!classes.length && $("pNewG")) $("pNewG").focus();
    });
    //  26.10: teze testde ekran SUALLARDAN baslayir (evvel formaya surusurdu) - forma onlardan sonradir

    /*  Qrupsuz muellim: qrup buradaca yaranir, test derhal ona gedir.  */
    if (!classes.length && !diag) {
      loadLevels().then(function (lv) {
        var sel = $("pNewL");
        if (!sel) return;
        sel.innerHTML = '<option value="">Sinif seçilməyib</option>' +
          (lv || []).map(function (l) {
            return '<option value="' + esc(l.code) + '"' +
              (t.level && l.name === t.level ? " selected" : "") + ">" +
              esc(l.name) + "</option>";
          }).join("");
      });
      on("btnNewG", "click", function () {
        if (busy) return;
        var name = (($("pNewG") || {}).value || "").trim();
        if (!name) {
          $("pNewErr").innerHTML = msg("err", "Qrupun adını yazın.");
          if ($("pNewG")) $("pNewG").focus();
          return;
        }
        $("pNewErr").innerHTML = "";
        setBusy("btnNewG", true, "Qrup yarat və testi ver");
        sb.rpc("rpc_create_class", {
          p_account_id: ACC.id,
          p_name: name,
          p_kind: ACC.type === "school" ? "school_class" : "tutor_group",
          p_level_code: (($("pNewL") || {}).value || null)
        }).then(function (r) {
          if (!r || !r.id) throw new Error("Qrup yaranmadı.");
          return sb.rpc("rpc_assign_test", {
            p_class_id: r.id, p_test_id: t.id,
            p_closes_at: null, p_max_attempts: 1, p_student_id: null
          }).then(function () { return refreshContext(); })
            .then(function () {
              busy = false;
              //  Novbeti addim SAGIRDDIR - muellim birbasa qrupa dusur
              nav("#/g/" + r.id);
            });
        }).catch(function (e) {
          setBusy("btnNewG", false, "Qrup yarat və testi ver");
          $("pNewErr").innerHTML = msg("err", fail(e));
        });
      });
    }

    //  «Cavab acari ile» artiq ayrica duyme deyil - capin ayaridir
    on("btnPrn",  "click", function () {
      paperPrint(t, !!($("prnK") && $("prnK").checked));
    });

    /* "Kime" siyahisi secilen qrupa baglidir - qrup deyisende yenilenir.
       Artiq ferdi teyinat almis sagird tekrar teklif olunmur. */
    function fillWho() {
      var sel = $("pWho"), cls = ($("pCls") || {}).value;
      if (!sel) return;
      var mine = students.filter(function (st) { return st.class_id === cls; });
      var taken = {};
      (asgs || []).forEach(function (a) {
        if (a.student_id && a.class_id === cls) taken[a.student_id] = true;
      });
      mine = mine.filter(function (st) { return !taken[st.id]; });
      //  UX-06: qrup secilmeyib - «Kimə» de bos qalir (sagird siyahisi qrupdan asilidir)
      sel.disabled = !cls;
      if (!cls) {
        sel.innerHTML = '<option value="">Əvvəl qrupu seçin</option>';
        if ($("pWhoMany")) { $("pWhoMany").innerHTML = ""; $("pWhoMany").style.display = "none"; }
        return;
      }
      sel.innerHTML = '<option value="">Bütün qrup' +
        (mine.length ? " (" + mine.length + " şagird)" : "") + "</option>" +
        //  Sira 3 (934): qrupun bir hissesi - secilenler isarelenir
        (mine.length > 2 ? '<option value="__many">Bir neçə şagird seçin…</option>' : "") +
        mine.map(function (st) {
          return '<option value="' + esc(st.id) + '">yalnız ' +
            esc(st.full_name || "") + "</option>";
        }).join("");
      var box = $("pWhoMany");
      if (box) {
        box.innerHTML = mine.map(function (st) {
          return '<label class="pwm"><input type="checkbox" value="' + esc(st.id) + '" data-n="' +
            esc(st.full_name || "") + '"> ' + esc(st.full_name || "") + "</label>";
        }).join("");
        box.style.display = "none";
      }
    }
    fillWho();
    //  26.10: Test yigda secilen alici + son tarix 7 gun (evvel tapsiriq derhal bu qayda ile verilirdi)
    var ps = PSEND_T; PSEND_T = null;
    /*  GPT 16.12: qrupdan gelen yeni test vereqde qrup SECILI acilir.  Test qrupun sinfinden YUXARIDIRSA
        (evvel bele test Test ver siyahisina dusmurdu) - qrup secili qalir, xeberdarliq yazilir.  */
    var psC = ps && ps.cls ? freeCls.filter(function (c) { return c.id === ps.cls; })[0] : null;
    var tCode = (LEVELS || []).filter(function (l) { return l.name === t.level; }).map(function (l) { return Number(l.code); })[0];
    var cCode = psC ? Number(levelCode(psC.level_id)) : NaN;
    //  qrup muellimin oz secimidir (generatorda «Kimə» gorunurdu) - SECILI qalir, yalniz xeberdarliq yazilir
    if (psC && tCode && cCode && tCode > cCode) {
      if ($("pAsgMsg")) $("pAsgMsg").innerHTML = msg("warn", "Diqqət: bu test " + (t.level || "") + " üçündür, «" + (psC.name || "") +
        "» qrupu isə " + (levelName(psC.level_id) || "aşağı sinif") + " — YUXARI sinif testi. Bilərəkdən verirsinizsə, «" +
        asgBtnLabel() + "» basın; yoxsa başqa qrup seçin.");
    }
    if (ps && ps.cls && $("pCls") && freeCls.some(function (c) { return c.id === ps.cls; })) {
      $("pCls").value = ps.cls; fillWho();
      var w = $("pWho"), many = ps.stus && ps.stus.length > 1;
      if (w && many && w.querySelector('option[value="__many"]')) {
        w.value = "__many";
        var ids = ps.stus.map(function (x) { return x.id; });
        Array.prototype.forEach.call(document.querySelectorAll("#pWhoMany input"), function (c) { c.checked = ids.indexOf(c.value) >= 0; });
        if ($("pWhoMany")) $("pWhoMany").style.display = "";
      } else if (w) {
        var one = ps.stu || (ps.stus && ps.stus.length === 1 ? ps.stus[0].id : "");
        if (one && w.querySelector('option[value="' + one + '"]')) w.value = one;
      }
    }
    var pd = PDRAFT && PDRAFT.test === t.id ? PDRAFT : null; PDRAFT = null;
    if (pd && $("pCls")) {
      if (pd.cls && freeCls.some(function (c) { return c.id === pd.cls; })) { $("pCls").value = pd.cls; fillWho(); }
      var pw = $("pWho");
      if (pw && pd.who && pw.querySelector('option[value="' + pd.who + '"]')) {
        pw.value = pd.who;
        if (pd.who === "__many") {
          Array.prototype.forEach.call(document.querySelectorAll("#pWhoMany input"), function (c) { c.checked = pd.many.indexOf(c.value) >= 0; });
          if ($("pWhoMany")) $("pWhoMany").style.display = "";
        }
      }
      if ($("pDate")) $("pDate").value = pd.date;
      if ($("pTry") && pd.tries) $("pTry").value = pd.tries;
    }
    if (fresh && !pd && $("pDate") && !$("pDate").value) {
      var d7 = new Date(Date.now() + 7 * 864e5), z = function (n) { return (n < 10 ? "0" : "") + n; };
      $("pDate").value = d7.getFullYear() + "-" + z(d7.getMonth() + 1) + "-" + z(d7.getDate());
    }
    function pDateShow() {
      var el = $("pDateTxt"), v = ($("pDate") || {}).value;
      if (el) el.textContent = v ? dateLongAz(v) : "Seçilməyib — açıq qalır";
    }
    pDateShow();
    on("pDate", "input", pDateShow);
    on("pDate", "change", pDateShow);
    //  masaustunde sahenin istenilen yerine basanda secici acilsin (yalniz ikon yox)
    on("pDate", "click", function () { try { if ($("pDate").showPicker) $("pDate").showPicker(); } catch (e) {} });
    on("pCls", "change", function () { fillWho(); if ($("pAsgMsg")) $("pAsgMsg").innerHTML = ""; });
    on("pWho", "change", function () {
      var box = $("pWhoMany");
      if (box) box.style.display = $("pWho").value === "__many" ? "" : "none";
    });

    on("btnRegen", "click", function () {
      if (busy) return;
      setBusy("btnRegen", true, "Yenidən yığ");
      sb.rpc("rpc_regenerate_test", { p_test_id: t.id })
        .then(function () { busy = false; PDRAFT = paperDraft(t.id); screenPaper(t.id); })
        .catch(function (e) {
          setBusy("btnRegen", false, "Yenidən yığ");
          var el = $("pErr");
          if (el) el.innerHTML = msg("err", fail(e));
        });
    });

    //  192: vaxt limiti menyusu (details) - secim serverde yazilir, vereq yenilenir
    //  193: adi deyis - basliq yerinde giris qutusu
    on("btnTRen", "click", function () {
      var h = main.querySelector("h1");
      if (!h || $("tTitle")) return;
      var cur = t.title || "";
      h.outerHTML = '<div class="tren"><input id="tTitle" maxlength="120" value="' + esc(cur) + '">' +
        '<button class="btn sm go" id="btnTSave">Saxla</button>' +
        '<button class="btn sm ghost" id="btnTCancel">Ləğv</button></div>';
      $("tTitle").focus(); $("tTitle").select();
      on("btnTCancel", "click", function () { PDRAFT = paperDraft(t.id); screenPaper(t.id); });
      function save() {
        var v = ($("tTitle").value || "").trim();
        if (!v) { $("tTitle").focus(); return; }
        $("btnTSave").disabled = true;
        sb.rpc("rpc_test_rename", { p_test_id: t.id, p_title: v })
          .then(function () { PDRAFT = paperDraft(t.id); screenPaper(t.id); })
          .catch(function (e) { $("btnTSave").disabled = false; show(msg("err", fail(e))); });
      }
      on("btnTSave", "click", save);
      on("tTitle", "keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); save(); } });
    });
    on("btnTDel", "click", function () {
      if (!confirm("«" + (t.title || "Test") + "» silinsin?\n\nTəyinatlar da gedəcək; suallar bankda qalır.")) return;
      $("btnTDel").disabled = true;
      sb.rpc("rpc_test_delete", { p_test_id: t.id })
        .then(function () { nav("#/gen"); })
        .catch(function (e) { $("btnTDel").disabled = false; show(msg("err", fail(e))); });
    });

    on("pLim", "click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-min]") : null;
      if (!b || b.id === "pLim") return;
      ev.preventDefault();
      var d = $("pLim"); d.open = false;
      var m = Number(b.getAttribute("data-min")) || 0;
      if (m === Number(d.getAttribute("data-min"))) return;
      limSave(m);
    });
    //  GPT 10.12: muddet YERINDE yazilir - vereq yeniden cizilmir, gonderme formasi (qrup, Kimə, son tarix, cehd) qalir
    function limSave(m) {
      var sel = $("pLimSel"), was = Math.round((t.time_limit_sec || 0) / 60);
      if (sel) sel.disabled = true;
      sb.rpc("rpc_test_time_limit", { p_test_id: t.id, p_min: m })
        .then(function () {
          t.time_limit_sec = m * 60;
          if ($("pMeta")) $("pMeta").innerHTML = pMetaHtml();
          var d = $("pLim");
          if (d) {
            d.setAttribute("data-min", m);
            d.classList.toggle("set", m > 0);
            var sp = d.querySelector("summary span");
            if (sp) sp.textContent = m ? m + " dəq" : "vaxtsız";
            Array.prototype.forEach.call(d.querySelectorAll(".plimm [data-min]"), function (x) {
              x.classList.toggle("on", Number(x.getAttribute("data-min")) === m);
            });
          }
          if (sel) { sel.disabled = false; sel.value = String(m); }
          var lm = $("pLimSt");
          if (lm) lm.innerHTML = msg("ok", m ? "Test müddəti: " + m + " dəqiqə — saxlanıldı." : "Test vaxtsızdır — saxlanıldı.");
        })
        .catch(function (e) {
          if (sel) { sel.disabled = false; sel.value = String(was); }
          var lm = $("pLimSt") || $("pErr");
          if (lm) lm.innerHTML = msg("err", fail(e));
        });
    }
    on("pLimSel", "change", function () { limSave(Number($("pLimSel").value) || 0); });
    document.addEventListener("click", function (ev) {
      var d = $("pLim");
      if (d && d.open && !d.contains(ev.target)) d.open = false;
    });

    on("btnPAsg", "click", function () {
      if (busy) return;
      var cls = ($("pCls") || {}).value;
      if (!cls) {
        $("pAsgMsg").innerHTML = msg("err", "Qrupu seçin — test hansı qrupa verilsin?");
        if ($("pCls") && $("pCls").focus) $("pCls").focus();
        return;
      }
      var day = ($("pDate") || {}).value || "";
      var closes = null;
      if (day) {
        var d = new Date(day + "T23:59:00");
        if (isNaN(d)) { $("pAsgMsg").innerHTML = msg("err", "Tarix düzgün deyil."); return; }
        if (d.getTime() <= Date.now()) {
          $("pAsgMsg").innerHTML = msg("err", "Son tarix bu gündən sonra olmalıdır."); return;
        }
        closes = d.toISOString();
      }
      //  Sira 3: «Bir neçə şagird» - isarelenenler (1 nefer - tek sagird yolu)
      var many = null;
      if ((($("pWho") || {}).value) === "__many") {
        many = Array.prototype.filter.call(document.querySelectorAll("#pWhoMany input:checked"), function () { return true; })
          .map(function (c) { return { id: c.value, name: c.getAttribute("data-n") }; });
        if (!many.length) { $("pAsgMsg").innerHTML = msg("err", "Şagirdləri seçin."); return; }
      }
      $("pAsgMsg").innerHTML = "";
      setBusy("btnPAsg", true, asgBtnLabel());
      var nTry = Number(($("pTry") || {}).value || 1);
      (many && many.length > 1
        ? sb.rpc("rpc_assign_test_many", {
            p_class_id: cls, p_test_id: t.id, p_student_ids: many.map(function (x) { return x.id; }),
            p_closes_at: closes, p_max_attempts: nTry })
        : sb.rpc("rpc_assign_test", {
            p_class_id: cls, p_test_id: t.id,
            p_closes_at: closes, p_max_attempts: nTry,
            //  bos = butun qrup
            p_student_id: many ? many[0].id : ((($("pWho") || {}).value || null))
          })
      ).then(function (r) {
        //  sehife yenilenir - teze teyinat "verilib" siyahisinda gorunur
        busy = false;
        //  Tesdiq ucun: kime getdi, hansi qrupa, ne vaxta qeder
        var wsel = $("pWho"), csel = $("pCls");
        var wtxt = wsel && wsel.selectedIndex >= 0
          ? wsel.options[wsel.selectedIndex].textContent : "";
        ASG = {
          who:    many ? ((r && r.students) || many.map(function (x) { return x.name; })).join(", ")
                       : ((wsel && wsel.value) ? wtxt : ""),
          n:      many ? many.length : 0,
          hami:   !(wsel && wsel.value),
          qrup:   csel && csel.selectedIndex >= 0
                    ? csel.options[csel.selectedIndex].textContent.split(" · ")[0] : "",
          son:    closes,
          cehd:   Number(($("pTry") || {}).value || 1)
        };
        screenPaper(t.id);
      }).catch(function (e) {
        setBusy("btnPAsg", false, asgBtnLabel());
        $("pAsgMsg").innerHTML = msg("err", fail(e));
      });
    });
  }


  /* ================================================================
     SUAL BANKI
     Sual testden asilı deyil - burda yasayir, sonra generator onu
     testlere yigir.  Ekran iki hissedir: suzgecli siyahi ve forma.
     ================================================================ */
  var BF = null;    // hazirki suzgec
  var FAC = null;   // suzgec siyahilari (fenn/sinif/movzu)

  function bankFilter() {
    if (!BF) BF = { pool: "mine", subject: "", level: "", topics: [], difficulty: [], q: "" };
    return BF;
  }

  /*  Movzu nisanlarinin heddi: bundan cox olanda sinif teleb olunur.
      Telefonda ~20 nisan iki-uc setirdir, 60 nisan ekrani udur.  */
  var TOPCAP = 20;
  //  04.10: «Serbest mesq» sagirde gizlidir -> muellimde bu ayarin menasi yoxdur (kod yerindedir).
  var SERBEST_AYAR = false;

  /*  SORGU NESLI.  guard() yalniz UNVANI tutusdurur - bank ekraninda
      hovuz/suzgec deyisende unvan ("#/b") DEYISMIR, ona gore kohne
      sorgunun cavabi teze render-in ustune dusurdu: seqmentde
      "Platforma" yanirdi, siyahida ise muellimin oz suallari
      qalirdi.  Her sorgu oz neslini goturur; cavab gelende nesil
      hele de sonuncudursa yazilir.  */
  var BFSEQ = 0;   // suzgec (rpc_bank_facets)
  var BOPTS = false;   // siyahida variantlar hamisi aciqdir?  default - baglidir
  var BSEQ  = 0;   // netice sahesi (rpc_bank_list / rpc_bank_coverage)

  /*  Siyahida nece sual atlanir.  rpc_bank_list offset-i onsuz da
      desteklyirdi - ekran hemise 0 gonderirdi, ona gore 51-ci suala
      catmaq MUMKUN DEYILDI.  Suzgec deyisende sifirlanir.  */
  var BOFF = 0;
  //  Siyahi sehifesi: 50 sual telefonda ~8000 px idi (istifadeci: «50 coxdur») - 10-10 artir.
  var BPAGE = 10;

  /*  KATALOG REJIMI.  Platforma hovuzunda duz 50 sual tokmek menasiz
      idi: setirler disabled gelir (muellim platforma sualini ne acir,
      ne redaktə edir), ustelik siralama created_at desc oldugu ucun
      ekranda yalniz EN SON yazilan sinfin kesiyi gorunurdu.
      Muellimin sorusdugu "MENIM sinfimde ne qeder var" sualidir -
      ona siyahi yox, EHATE cavab verir.
      Axtaris yazilanda ve ya movzu/cetinlik secilende adi siyahiya
      qayidiriq: orada muellim konkret sual axtarir.  */
  function catalogMode(f) {
    return f.pool !== "mine" && !(f.q || "").trim() &&
           !f.topics.length && !f.difficulty.length;
  }

  /* Suzgeci RPC-nin gozledi formaya salir - bos sahələr getmir */
  /* ---------------------------------------------------------------
     908: MOVZU AXTARISI.  Muellim movzunun ADINI yazir («frazeoloji
     birlesme»).  Bank siyahisi ve Test yig ekrani eyni RPC-ni cagirir
     (rpc_topic_search): fenn/sinifden asili olmadan movzunu fenni, sinfi
     ve sual sayi ile verir.  RPC canlida yoxdursa (908 isledilmeyib)
     sakitce bos siyahi qayidir - ekran sinmir, sadece kart cixmir.
     --------------------------------------------------------------- */
  var THITS = [];      // son netice (dugmeler indeksle bu siyahiya baxir)
  var TSSEQ = 0;       // gec gelen kohne cavab tezesini ezmesin

  function topicHitsHtml(list, mode) {
    THITS = list || [];
    if (!THITS.length) return "";
    var rows = THITS.map(function (t, i) {
      var meta = [t.subject, t.level_name, (Number(t.n) || 0) + " sual"]
        .filter(Boolean).map(esc).join(" · ");
      return '<div class="thit"><div class="tn"><b>' + esc(t.name) + "</b><i>" + meta + "</i></div>" +
        '<div class="ta">' + (mode === "gen"
          ? '<button class="btn sm go" type="button" data-th="sec" data-i="' + i + '">Seç</button>'
          : '<button class="btn sm go" type="button" data-th="gen" data-i="' + i + '">' + ic("gen") + "Test yığ</button>" +
            '<button class="btn sm ghost" type="button" data-th="q" data-i="' + i + '">Suallar</button>') +
        "</div></div>";
    }).join("");
    return mode === "gen"
      ? '<div class="thits in">' + rows + "</div>"
      : '<div class="card tight thits"><div class="thh">Mövzular</div>' + rows + "</div>" +
        '<div class="spacer"></div>';
  }

  function topicSearch(boxId, q, pool, mode) {
    var box = $(boxId);
    if (!box) return;
    var my = ++TSSEQ;
    q = (q || "").trim();
    if (q.length < 2) { box.innerHTML = ""; THITS = []; return; }
    sb.rpc("rpc_topic_search", { p_q: q, p_pool: pool || "platform", p_limit: 6 })
      .then(function (r) {
        if (my !== TSSEQ || !$(boxId)) return;
        $(boxId).innerHTML = topicHitsHtml(Array.isArray(r) ? r : [], mode);
      })
      .catch(function () { if (my === TSSEQ && $(boxId)) $(boxId).innerHTML = ""; });
  }

  //  bir sualin variantlarini ac / bagla (class .hide - «hidden» atributu CSS-e uduzur)
  function setQOpts(item, open) {
    var ul = item.querySelector(".qopts"), b = item.querySelector(".qtg");
    if (ul) { if (open) ul.classList.remove("hide"); else ul.classList.add("hide"); }
    if (b) { b.classList.toggle("on", !!open); b.setAttribute("aria-expanded", open ? "true" : "false"); }
  }

  function bankRule(f) {
    var r = { pool: f.pool };
    if (f.subject) r.subject = f.subject;
    if (f.level) r.level = f.level;
    if (f.topics.length) r.topics = f.topics;
    if (f.difficulty.length) r.difficulty = f.difficulty;
    if (f.q) r.q = f.q;
    return r;
  }

  var DIFF = ["", "Asan", "Orta", "Çətin"];

  function screenBank() {
    var live = guard();
    var f = bankFilter();
    topTitle.textContent = "Sual bankı";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');

    var myf = ++BFSEQ;
    sb.rpc("rpc_bank_facets", { p_subject: f.subject || null,
                                p_level: f.level || null, p_pool: f.pool || "mine" })
      .then(function (fac) {
        if (!live() || myf !== BFSEQ) return;
        FAC = fac || {};
        //  Ilk acilis: oz suali olmayan muellime bos "Sual tapilmadi"
        //  gostermek evezine platforma bankini aciriq (UX yoxlamasi)
        if (!f.auto) {
          f.auto = true;
          if (f.pool === "mine" && !(Number((FAC.usage || {}).used) || 0)) {
            f.pool = "platform";
            screenBank();
            return;
          }
        }
        drawBank();
      })
      .catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }

  function drawBank() {
    var f = bankFilter();
    var use = (FAC.usage || {});
    var used = Number(use.used) || 0, lim = Number(use.limit) || 0;
    var pct = lim > 0 ? Math.min(100, Math.round(used * 100 / lim)) : 0;

    bandHead({
      back: { id: "btnBack", label: "Əsas səhifə" }, eye: "Suallar",
      title: "Sual bankı",
      sub: "Öz suallarınızı yazın, hazır suallardan seçin — fənn, sinif, mövzu və çətinliyə görə."
    });
    show(
      '<div class="card">' +
        '<div class="seat"><div>' +
          '<div class="num">' + used + ' <s>' + (lim > 100000 ? "· limitsiz" : "/ " + lim) + "</s></div>" +
          '<div class="lbl">öz sualınız</div></div>' +
          '<button class="btn go" id="btnNewQ">' + ic("plus") + "Yeni sual</button>" +
        "</div>" +
        '<div class="' + (pct >= 100 ? "bar full" : (pct >= 80 ? "bar warn" : "bar")) +
          '"><i style="width:' + pct + '%"></i></div>' +
      "</div>" +
      '<div class="spacer"></div>' +

      /* ---- suzgec ---- */
      '<div class="card tight" id="bFilt">' +
        '<div class="segs" id="bPool">' +
          seg("mine", "Öz suallarım", f.pool) +
          seg("platform", "Hazır suallar", f.pool) +
          seg("all", "Hamısı", f.pool) +
        "</div>" +
        '<div class="spacer"></div>' +
        '<input id="bq" aria-label="Sual bankında axtar" placeholder="Mövzu və ya sual mətnində axtar…" value="' + esc(f.q) + '">' +
        /* Telefonda 10 nisan siyahini ekrandan qovurdu.  Hovuz secicisi
           ve axtaris hemise gorunur, qalani yigilir. */
        '<details class="more filt"' + (nFilt(f) ? " open" : "") + ">" +
          "<summary>Süzgəc" +
            (nFilt(f) ? ' <span class="fn">' + nFilt(f) + "</span>" : "") +
          "</summary>" +
        '<div class="fieldrow" style="margin-top:10px">' +
          '<div><select id="bsub" aria-label="Fənn"><option value="">Bütün fənlər</option>' +
            /* Suali olmayan fenn siyahida cixmir - onu secmek menasizdir.
               Sual FORMASINDA ise butun fennler qalir. */
            subFilter((FAC.subjects || []).filter(function (s) {
              return Number(s.n) > 0 || f.subject === s.slug;
            }), f.subject).map(function (s) {
              return '<option value="' + esc(s.slug) + '"' +
                (f.subject === s.slug ? " selected" : "") + ">" + esc(s.name) + "</option>";
            }).join("") + "</select></div>" +
          '<div style="flex:0 0 140px"><select id="blev" aria-label="Sinif">' +
            '<option value="">Bütün siniflər</option>' +
            (FAC.levels || []).map(function (l) {
              return '<option value="' + esc(l.code) + '"' +
                (f.level === l.code ? " selected" : "") + ">" + esc(l.name) + "</option>";
            }).join("") + "</select></div>" +
        "</div>" +
        '<div class="chips" id="bDiff">' +
          [1, 2, 3].map(function (d) {
            return '<button class="chip' + (f.difficulty.indexOf(d) >= 0 ? " on" : "") +
              '" data-d="' + d + '">' + DIFF[d] + "</button>";
          }).join("") +
        "</div>" +
        /* Movzu nisanlari.  Fennsiz 110 nisan cixirdi; platforma
           hovuzunda tek fennle de 11 sinfin movzulari tokulurdu
           (Ingilis dilinde 60 nisan) - suzgec ekrani udurdu.
           Sert SAYA baglidir, hovuza yox: oz banki kicikdir, orada
           sinif istemek lazimsiz maneedir; cox olanda sinif isteyirik. */
        /* KATALOG REJIMINDE nisanlar umumiyyetle cixmir: asagidaki
           ehate siyahisi eyni movzulari sayla, cetinlik bolgusu ve
           numune ile gosterir - eyni 12 ad ekranda IKI DEFE yazilirdi.
           "Sinif secin" ipucunu da ehate panelinin ozu verir.
           Movzu ve ya cetinlik secilen kimi siyahiya keciririk;
           nisanlar orada YENE lazimdir - secimi goturmek ucun. */
        (catalogMode(f) ? "" :
        (!f.subject || (!f.level && (FAC.topics || []).length > TOPCAP)
          ? '<p class="muted" style="margin:12px 0 0">' +
            (!f.subject
              ? "Mövzuları görmək üçün fənn seçin."
              : "Bu fənndə " + (FAC.topics || []).length +
                " mövzu var — siyahını qısaltmaq üçün sinif də seçin.") + "</p>"
          : ((FAC.topics || []).length
              ? '<div class="chips" id="bTop">' + FAC.topics.map(function (t) {
                  return '<button class="chip' + (f.topics.indexOf(t.id) >= 0 ? " on" : "") +
                    '" data-t="' + esc(t.id) + '">' +
                    esc(topLabel(t, f.level)) + "</button>";
                }).join("") + "</div>"
              : '<p class="muted" style="margin:12px 0 0">Bu fənn üçün mövzu yoxdur.</p>'))) +
        "</details>" +
      "</div>" +
      '<div class="spacer"></div>' +
      '<div id="bTopHit"></div>' +
      '<div id="bList" class="card pad0"><div class="skel">Yüklənir…</div></div>'
    );

    on("btnBack", "click", function () { goBack("#/"); });
    on("btnNewQ", "click", function () { nav("#/q/new"); });

    on("bPool", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-v]") : null;
      if (!b) return;
      f.pool = b.getAttribute("data-v");
      f.subject = ""; f.level = ""; f.topics = [];
      screenBank();
    });
    on("bDiff", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-d]") : null;
      if (!b) return;
      var d = Number(b.getAttribute("data-d"));
      var i = f.difficulty.indexOf(d);
      if (i >= 0) f.difficulty.splice(i, 1); else f.difficulty.push(d);
      drawBank();
    });
    on("bTop", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-t]") : null;
      if (!b) return;
      var t = b.getAttribute("data-t");
      var i = f.topics.indexOf(t);
      if (i >= 0) f.topics.splice(i, 1); else f.topics.push(t);
      drawBank();
    });
    on("bsub", "change", function () {
      f.subject = $("bsub").value; f.topics = []; screenBank();
    });
    on("blev", "change", function () {
      f.level = $("blev").value; f.topics = []; screenBank();
    });

    /* Yazarken her herfe sorgu getmesin */
    var t = null;
    on("bq", "input", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        f.q = ($("bq").value || "").trim(); loadBank();
        topicSearch("bTopHit", f.q, f.pool, "bank");
      }, 350);
    });
    //  movzu kartindan: «Test yig» (generator bu movzu secili) ve ya «Suallar» (siyahi bu movzuya daralir)
    on("bTopHit", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-th]") : null;
      if (!b) return;
      var tp = THITS[Number(b.getAttribute("data-i"))];
      if (!tp) return;
      if (b.getAttribute("data-th") === "gen") {
        var g = genFilter();
        g.pool = f.pool; g.subject = tp.subject_slug; g.levels = tp.level ? [tp.level] : [];
        g.topics = [tp.id]; g.difficulty = []; g.mode = "mixed"; g.cls = ""; g.remNames = [];
        g.title = ""; g.count = 10; g.asg = ""; g.asgStu = ""; g.asgStuName = ""; g.asgStus = [];
        g.back = ""; g.backName = "";
        nav("#/gen");
      } else {
        f.subject = tp.subject_slug; f.level = tp.level || ""; f.topics = [tp.id]; f.q = "";
        screenBank();
      }
    });

    loadBank();
    topicSearch("bTopHit", f.q, f.pool, "bank");
  }

  /* Nece suzgec aciqdir - yigilanda da gorunsun deye */
  function nFilt(f) {
    return (f.subject ? 1 : 0) + (f.level ? 1 : 0) +
           f.topics.length + f.difficulty.length;
  }

  function seg(v, label, cur) {
    return '<button class="seg' + (cur === v ? " on" : "") + '" data-v="' + v + '">' +
      label + "</button>";
  }

  /* ================================================================
     EHATE GORUNTUSU — "menim sinfimde ne qeder var?"
     Iki pille:  fenn -> siniflər (sayla)  ->  movzular (sayla,
     cetinlik bolgusu ve 3 numune ile).
     Movzuya basanda numuneler ACILIR - platforma sualinin
     variantlarini ve duz cavabini yalniz burada gormek olur
     (siyahida o setirler disabled-dir).
     ================================================================ */
  function loadCoverage(f, live) {
    var box = $("bList");
    if (box) box.innerHTML = '<div class="skel">Yüklənir…</div>';
    var my = ++BSEQ;
    sb.rpc("rpc_bank_coverage", {
      p_subject: f.subject, p_level: f.level || null, p_pool: f.pool
    }).then(function (d) {
      if (!live() || my !== BSEQ) return;
      drawCoverage(f, d || {});
    }).catch(function (e) {
      if (!live() || my !== BSEQ) return;
      var b = $("bList");
      if (b) b.innerHTML = msg("err", fail(e));
    });
  }

  function subName(slug) {
    var x = (FAC.subjects || []).filter(function (s) { return s.slug === slug; })[0];
    return x ? x.name : slug;
  }

  function drawCoverage(f, d) {
    var box = $("bList");
    if (!box) return;
    var total = Number(d.total) || 0;
    /*  Sinfin ADI serverin oz cavabindan goturulur.  LEVELS kesine
        guvenmek olmaz: onu loadLevels() doldurur, screenBank ise onu
        cagirmir - "#/b" birbasa acilanda kes bos olur ve basliqda
        "Riyaziyyat · 1 · 480 sual" kimi cilpaq kod qalirdi.
        d.levels sinif secilende de tam gelir (server onu suzmur).  */
    var head = '<div class="bcount">' + esc(subName(f.subject)) +
      (f.level ? " · " + esc(covLevelName(d, f.level)) : "") +
      (showBankN() ? " · " + total + " sual" : "") + "</div>";

    if (!total) {
      box.innerHTML = head + '<div class="empty"><div class="ic">' + ic("doc") +
        "</div><b>Bu bölmədə hələ sual yoxdur</b>" +
        "Başqa sinif və ya fənn seçin.</div>";
      bindCovBack(f);
      return;
    }

    //  --- pille 1: siniflər
    if (!f.level) {
      var lv = d.levels || [];
      box.innerHTML = head +
        '<div class="bpick"><p>Sinif seçin — həmin sinfin mövzuları' +
          (showBankN() ? " və hər mövzuda neçə sual olduğu" : "") + " görünəcək.</p>" +
          '<div class="g">' + lv.map(function (l) {
            return '<button class="pkb" data-l="' + esc(l.code) + '">' +
              esc(l.name) + (showBankN() ? "<i>" + (Number(l.n) || 0) + " sual</i>" : "") + "</button>";
          }).join("") + "</div>" +
          (Number(d.no_level) > 0
            ? '<p class="muted" style="margin:12px 0 0">Bundan başqa ' +
              (showBankN() ? Number(d.no_level) + " sual" : "Bəzi suallar") + " sinifsizdir — istənilən sinifdə " +
              "işlənə bilər.</p>"
            : "") +
        "</div>";
      Array.prototype.forEach.call(box.querySelectorAll("[data-l]"), function (b) {
        b.addEventListener("click", function () {
          f.level = b.getAttribute("data-l");
          f.topics = [];
          screenBank();          //  sinif deyisdi - movzu nisanlari da yenilenir
        });
      });
      return;
    }

    //  --- pille 2: movzular
    var tp = d.topics || [];
    var max = tp.reduce(function (a, t) { return Math.max(a, Number(t.n) || 0); }, 0) || 1;
    var min = tp.reduce(function (a, t) {
      return Math.min(a, Number(t.n) || 0); }, max);
    /*  Zolaq movzular arasindaki FERQI gosterir.  Hamisinda eyni say
        varsa (generator movzu basina beraber doldurub) her zolaq 100%
        olur - ekranda 12 dene tam dolu xett qalir, hec ne demir.
        Bele halda zolagi umumiyyetle cizmirik.  */
    var bars = max > min && showBankN();
    box.innerHTML = head +
      '<div class="cov">' + tp.map(function (t) {
        var n = Number(t.n) || 0;
        var parts = [];
        if (showBankN()) {
          if (Number(t.d1)) parts.push("asan " + t.d1);
          if (Number(t.d2)) parts.push("orta " + t.d2);
          if (Number(t.d3)) parts.push("çətin " + t.d3);
        }
        return '<div class="cvw">' +
          '<button class="cvr" data-t="' + esc(t.id) + '">' +
            '<div class="g"><b>' + esc(t.name) + "</b>" +
              (bars
                ? '<div class="cbar"><i style="width:' +
                  Math.round(n * 100 / max) + '%"></i></div>'
                : "") +
              (parts.length ? "<i>" + esc(parts.join(" · ")) + "</i>" : "") + "</div>" +
            (showBankN() ? '<span class="n">' + n + "</span>" : "") +
            '<span class="arrow">' + ic("right") + "</span>" +
          "</button>" +
          '<div class="smp" id="smp-' + esc(t.id) + '"></div>' +
        "</div>";
      }).join("") + "</div>" +
      (Number(d.no_topic) > 0
        ? '<div class="bpick"><p style="margin:0">Bu sinifdə ' +
          (showBankN() ? Number(d.no_topic) + " sual" : "bəzi suallar") + " mövzusuzdur.</p></div>"
        : "");

    Array.prototype.forEach.call(box.querySelectorAll("[data-t]"), function (b) {
      b.addEventListener("click", function () { toggleSamples(f, b); });
    });
    bindCovBack(f);
  }

  //  Sinifden geri qayitmaq ucun basliqdaki "geri" - suzgeci acmaga
  //  ehtiyac qalmasin.  Ayrica setir deyil, movcud .bcount-a qosulur.
  function bindCovBack(f) {
    var c = document.querySelector("#bList .bcount");
    if (!c || !f.level) return;
    c.insertAdjacentHTML("beforeend",
      ' <button class="btn sm ghost" id="covUp">' + ic("back") +
      "bütün siniflər</button>");
    on("covUp", "click", function () {
      f.level = ""; f.topics = [];
      screenBank();
    });
  }

  function covLevelName(d, code) {
    var l = (d.levels || []).filter(function (x) { return x.code === code; })[0];
    if (l && l.name) return l.name;
    //  ehtiyat: suzgecin oz siyahisi, sonra cilpaq kod
    var f2 = (FAC.levels || []).filter(function (x) { return x.code === code; })[0];
    return (f2 && f2.name) || code;
  }

  /*  Numuneler: server en coxu 3 verir (29_bank_katalog.sql).
      Ikinci klik baglayir - eyni movzuya tekrar sorgu getmir.  */
  function toggleSamples(f, btn) {
    var id  = btn.getAttribute("data-t");
    var box = $("smp-" + id);
    if (!box) return;
    if (box.innerHTML) { box.innerHTML = ""; btn.classList.remove("open"); return; }
    btn.classList.add("open");
    box.innerHTML = '<div class="skel">Yüklənir…</div>';
    sb.rpc("rpc_bank_samples", { p_topic: id, p_limit: 3, p_pool: f.pool })
      .then(function (list) {
        if (!$("smp-" + id)) return;
        list = list || [];
        if (!list.length) { box.innerHTML = ""; return; }
        box.innerHTML = list.map(function (q) {
          return '<div class="sq"><b>' + qt(q.body) + "</b>" + fig(q.media_url) +
            ((q.options || []).length
              ? "<ul>" + q.options.map(function (o) {
                  return '<li' + (o.correct ? ' class="c"' : "") + ">" +
                    qt(o.body) + "</li>";
                }).join("") + "</ul>"
              : '<p class="muted">Açıq cavablı sual</p>') +
            "</div>";
        }).join("") +
        '<button class="morebtn" data-all="' + esc(id) + '">' +
          "Bu mövzunun bütün suallarını gör</button>";
        var ab = box.querySelector("[data-all]");
        if (ab) ab.addEventListener("click", function () {
          f.topics = [id];
          screenBank();      //  movzu secildi -> katalogdan siyahiya kecir
        });
      })
      .catch(function (e) { box.innerHTML = msg("err", fail(e)); });
  }

  function loadBank(append) {
    var live = guard();
    var f = bankFilter();
    /*  Suzgecsiz platforma/hamisi: minlerle suali tokmek evezine fenn
        secimi teklif olunur.  Oz banki ise derhal acilir - muellim oz
        suallarini gormek ucun gelir.  */
    //  Fenn secilib, movzu/axtaris yoxdur -> siyahi yox, EHATE
    if (catalogMode(f) && f.subject) return loadCoverage(f, live);

    if (f.pool !== "mine" && nFilt(f) === 0 && !(f.q || "").trim()) {
      BSEQ++;                      //  ucusdaki kohne cavab bura yazmasin
      var box0 = $("bList");
      if (box0) {
        var subs = subFilter((FAC.subjects || []).filter(function (x) {
          return (Number(x.n) || 0) > 0;
        }));
        var total = subs.reduce(function (a, x) {
          return a + (Number(x.n) || 0);
        }, 0);
        box0.innerHTML = subs.length
          ? '<div class="bpick"><p>' +
              (showBankN() ? "Bankda <b>" + total + "</b> sual var. " : "") +
              "Siyahı üçün fənn seçin və ya yuxarıdan axtarın:</p>" +
              '<div class="g">' + subs.map(function (x) {
                return '<button class="pkb" data-s="' + esc(x.slug) + '">' +
                  esc(x.name) + (showBankN() ? "<i>" + x.n + " sual</i>" : "") + "</button>";
              }).join("") + "</div></div>"
          : '<div class="empty"><div class="ic">' + ic("doc") + "</div>" +
            "<b>Bu hovuzda hələ sual yoxdur</b></div>";
        Array.prototype.forEach.call(
          box0.querySelectorAll("[data-s]"), function (b) {
            b.addEventListener("click", function () {
              f.subject = b.getAttribute("data-s");
              f.topics = [];
              screenBank();
            });
          });
      }
      return;
    }
    if (!append) BOFF = 0;
    var my = ++BSEQ;
    sb.rpc("rpc_bank_list", { p_filters: bankRule(f), p_limit: BPAGE, p_offset: BOFF })
      .then(function (d) {
        if (!live() || my !== BSEQ) return;
        var box = $("bList");
        if (!box) return;
        d = d || {};
        var items = d.items || [];
        var total = Number(d.total) || 0;
        if (!items.length && !append) {
          box.innerHTML = '<div class="empty"><div class="ic">' + ic("doc") + "</div>" +
            "<b>Sual tapılmadı</b>" +
            (f.pool === "mine"
              ? "Yuxarıdan «Yeni sual» ilə başlayın."
              : "Süzgəci genişləndirin.") + "</div>";
          return;
        }
        var shown = BOFF + items.length;
        var rows = items.map(function (q) {
          var mine = !!q.mine;
          /*  Suzgecde ONSUZ DA secilmis olani her setirde tekrarlamiriq:
              50 setirde "Ingilis dili · 11-ci sinif" 50 defe yazilirdi
              ve setri iki qat hundur edirdi.  */
          var meta = [];
          if (!f.subject && q.subject) meta.push(esc(q.subject));
          if (!f.level && q.level)     meta.push(esc(q.level));
          if (q.topic)                 meta.push(esc(q.topic));
          if (!mine)                   meta.push("hazır bank");
          if (q.tpl)                   meta.push("şablon");
          /*  Variantlar setrin ALTINDA gosterilir - numune kartlari
              ile eyni gorunusde.  Evvel siyahida yalniz basliq vardi:
              muellim "butun suallari gor" deyende numunede gorduyu
              cavablari ITIRIRDI - genislendirdikce az melumat.
              Duymenin ICINE qoymaq olmaz: platforma suallarinda duyme
              "disabled"-dir, icindeki her sey solgunlasir.  */
          var opts = q.options || [];
          return '<div class="qitem">' +
            '<button class="qrow" data-q="' + esc(q.id) + '"' +
              (mine ? "" : " disabled") + ">" +
              '<div class="g"><b>' + qt(q.body) + "</b>" + fig(q.media_url) + "<i>" +
                meta.map(function (m, i) {
                  return (i ? "<span>·</span>" : "") + "<span>" + m + "</span>";
                }).join("") +
                '<span class="dif d' + (Number(q.difficulty) || 2) + '">' +
                  DIFF[Number(q.difficulty) || 2] + "</span>" +
              "</i></div>" +
              (mine ? '<span class="arrow">' + ic("right") + "</span>" : "") +
            "</button>" +
            /*  908-den sonra: 50 sual x 4 variant sehifeni cox uzadirdi (istifadeci).
                Variantlar DEFAULT BAGLIDIR, «Variantlar · 4» ile acilir; yuxaridaki
                «Hamisini ac» hamisina aiddir.  Variantlar DOM-dadir - yalniz gizlidir.  */
            (opts.length
              ? '<button class="qtg' + (BOPTS ? " on" : "") + '" type="button" data-qtg="1" aria-expanded="' +
                  (BOPTS ? "true" : "false") + '">Variantlar · ' + opts.length + "</button>" +
                '<ul class="qopts' + (BOPTS ? "" : " hide") + '">' + opts.map(function (o) {
                  return '<li' + (o.correct ? ' class="c"' : "") + ">" +
                    qt(o.body) + "</li>";
                }).join("") + "</ul>"
              : "") +
          "</div>";
        }).join("");

        var more = shown < total
          ? '<button class="morebtn" id="bMore">Daha ' +
            Math.min(BPAGE, total - shown) + " sual göstər (" + shown + "/" + total + ")</button>"
          : "";

        if (append) {
          var mb0 = $("bMore");
          if (mb0) mb0.remove();
          box.insertAdjacentHTML("beforeend", rows + more);
        } else {
          box.innerHTML =
            '<div class="bcount"><span>' +
              (f.pool === "mine" || showBankN()
                ? total + " sual" + (shown < total ? " · " + shown + "-i göstərilir" : "")
                : (shown < total ? "İlk " + shown + " sual göstərilir" : "Tapılan suallar")) + "</span>" +
              '<button class="qall" type="button" id="bAll">' + (BOPTS ? "Variantları bağla" : "Variantları aç") + "</button></div>" +
            rows + more;
        }

        //  variantlari ac/bagla: tek sual ve hamisi (dinleyici qutuya BIR defe baglanir)
        if (!box.dataset.qtgBound) {
          box.dataset.qtgBound = "1";
          box.addEventListener("click", function (e) {
            var t = e.target.closest ? e.target.closest("[data-qtg], #bAll") : null;
            if (!t) return;
            if (t.id === "bAll") {
              BOPTS = !BOPTS;
              Array.prototype.forEach.call(box.querySelectorAll(".qitem"), function (it) { setQOpts(it, BOPTS); });
              t.textContent = BOPTS ? "Variantları bağla" : "Variantları aç";
              return;
            }
            var it = t.closest(".qitem"), ul = it && it.querySelector(".qopts");
            if (ul) setQOpts(it, ul.classList.contains("hide"));
          });
        }
        on("bMore", "click", function () {
          var mb = $("bMore");
          if (mb) { mb.disabled = true; mb.textContent = "Yüklənir…"; }
          BOFF += BPAGE;
          loadBank(true);
        });
        Array.prototype.forEach.call(box.querySelectorAll("[data-q]"), function (b) {
          if (b.dataset.bound) return;
          b.dataset.bound = "1";
          b.addEventListener("click", function () {
            nav("#/q/" + b.getAttribute("data-q"));
          });
        });
      })
      .catch(function (e) {
        if (!live() || my !== BSEQ) return;
        var box = $("bList");
        if (box) box.innerHTML = msg("err", fail(e));
      });
  }


  /* ================================================================
     SUAL FORMASI
     Variantlar burda yasayir: elave et / sil / duzgununu isarele.
     Serverde de eyni qaydalar var - bura yalniz erken xeberdarliqdir.
     ================================================================ */
  var QD = null;   // redakte olunan sual
  /*  UX-08 (GPT 08.12): saxlanmamis forma xeberdarliqsiz itirdi.  Indi formadan saxlamadan
      cixanda (menyu, Geri, basqa kecid) DEYISMIS forma qaralama kimi yaddasda qalir; ayni suala
      (yeni sual - «new») qayidanda berpa olunur, ustde «Təmizlə / Dəyişiklikləri at» secimi var.
      Deyisilmeyen formada hec ne saxlanmir ve xeberdarliq cixmir (adi kecid yorulmur).
      Yeni sual: yalniz metn sahelerinden biri doludursa deyismis sayilir; redakte: ilkin haldan ferq.  */
  var QDRAFT = null;      //  {key: "new" | sual id, q: QD sureti}
  var QD_KEY = "";        //  acıq formanin acari
  var QD_BASE = null;     //  acılan anda formanin hali (muqayise ucun); saxlanandan sonra null
  var QD_RESTORED = false;
  function qSnap(q) {
    return JSON.stringify([q.body, q.kind, q.explanation, q.difficulty, q.subject, q.level, q.topic_id,
      q.quarter, q.month, q.options, q.paramsText, q.tags, q.media]);
  }
  function qDirty() {
    if (!QD || QD_BASE == null) return false;
    if (!QD.id) {
      var t = function (x) { return String(x || "").trim(); };
      return !!(t(QD.body) || t(QD.explanation) || t(QD.paramsText) ||
        (QD.options || []).some(function (o) { return t(o.body); }));
    }
    return qSnap(QD) !== QD_BASE;
  }
  function qDraftKeep() {
    if (QD_BASE == null || !$("qbody")) return;
    collect();
    if (qDirty()) {
      var c = JSON.parse(JSON.stringify(QD));
      c.media = c.media0;    //  saxlanmamis sekil faylı cixista silinir (dropPending) - qaralamaya dusmur
      QDRAFT = { key: QD_KEY, q: c };
    }
    QD_BASE = null;
  }
  /*  939: sualin sekli.  Fayl secilen kimi kicildilir ve Storage-e yuklenir
      (IMG_PENDING), sual saxlananda media_url-e yazilir.  Saxlamadan
      cixilsa ve ya sekil deyisdirilse, saxlanmamis fayl silinir - hesabin
      fayl limiti bos yere dolmasin.  */
  var IMG_PENDING = null;
  var IMG_PRE = "/storage/v1/object/public/sual-sekil/";
  function imgName(u) {
    return u && u.indexOf(IMG_PRE) === 0 ? u.slice(IMG_PRE.length) : "";
  }
  function dropPending() {
    if (!IMG_PENDING) return;
    sb.removeFile("sual-sekil", IMG_PENDING).catch(function () {});
    IMG_PENDING = null;
  }
  function uuid4() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }
  /*  Telefon sekli 3-5 MB olur.  <= 1000 px, WebP (bacarmayan brauzerde
      JPEG), ~80 KB-a qeder sixilir.  Seffaf yer ag olur (cedvel/fiqur
      sekilleri ag fonda oxunur).  Bucket 100 KB-dan boyuyunu qebul etmir.  */
  function shrinkImg(file) {
    return new Promise(function (ok, no) {
      if (!file || !/^image\//.test(file.type || "")) { no(new Error("Şəkil faylı seçin (JPG, PNG və ya WebP).")); return; }
      if (file.size > 30e6) { no(new Error("Fayl çox böyükdür (30 MB-dan çox).")); return; }
      var url = URL.createObjectURL(file), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(url); no(new Error("Bu şəkli açmaq olmadı. JPG və ya PNG seçin.")); };
      im.onload = function () {
        URL.revokeObjectURL(url);
        var W = im.naturalWidth, H = im.naturalHeight, sides = [1000, 800, 640], qs = [0.82, 0.68, 0.55];
        function enc(cv, q) {
          return new Promise(function (r) {
            cv.toBlob(function (b) {
              if (b && b.type === "image/webp") return r(b);
              cv.toBlob(function (j) { r(j); }, "image/jpeg", q);
            }, "image/webp", q);
          });
        }
        var last = null;
        (function side(i) {
          if (i >= sides.length) {
            if (last && last.size <= 100 * 1024) ok(last);
            else no(new Error("Şəkil çox iridir — kəsib yenidən yükləyin."));
            return;
          }
          var k = Math.min(1, sides[i] / Math.max(W, H)), cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round(W * k)); cv.height = Math.max(1, Math.round(H * k));
          var cx = cv.getContext("2d");
          cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
          cx.drawImage(im, 0, 0, cv.width, cv.height);
          (function qual(j) {
            if (j >= qs.length) { side(i + 1); return; }
            enc(cv, qs[j]).then(function (b) {
              if (!b) { no(new Error("Şəkli hazırlamaq olmadı.")); return; }
              last = b;
              if (b.size <= 80 * 1024) ok(b); else qual(j + 1);
            });
          })(0);
        })(0);
      };
      im.src = url;
    });
  }
  function qImgHtml() {
    var has = !!QD.media;
    //  numune hesabda yukleme baglidir (server de qebul etmir - db/939)
    if (ACC && ACC.is_demo) {
      return "<label>Şəkil <span class=\"muted\">(istəyə bağlı)</span></label>" + (has ? fig(QD.media) : "") +
        '<p class="muted" style="margin:4px 0 0">Öz hesabınızda suala şəkil (fiqur, qrafik, cədvəl) əlavə edə bilərsiniz. ' +
        "Nümunə hesabda şəkil yüklənmir.</p>";
    }
    return "<label>Şəkil <span class=\"muted\">(istəyə bağlı)</span></label>" +
      (has ? fig(QD.media) : "") +
      '<input type="file" id="qImgIn" accept="image/*" hidden>' +
      '<div class="qimgb">' +
        '<button type="button" class="btn sm ghost" id="qImgPick">' + ic("plus") +
          (has ? "Şəkli dəyiş" : "Şəkil əlavə et") + "</button>" +
        (has ? '<button type="button" class="btn sm ghost" id="qImgDel">' + ic("x") + "Şəkli sil</button>" : "") +
      "</div>" +
      '<div id="qImgMsg"></div>' +
      '<p class="muted" style="margin:8px 0 0">Fiqur, qrafik, cədvəl. Telefonla çəkilmiş şəkil də olar — özü kiçildilir. ' +
        "Yalnız sualın şəklini yükləyin: uşaq üzü və şəxsi məlumat olan şəkil yox.</p>";
  }
  function drawImg() {
    var c = $("qImgCard");
    if (!c) return;
    c.innerHTML = qImgHtml();
    bindImg();
  }
  function bindImg() {
    on("qImgPick", "click", function () { var i = $("qImgIn"); if (i) i.click(); });
    on("qImgIn", "change", function () { var i = $("qImgIn"); pickImg(i && i.files && i.files[0]); });
    on("qImgDel", "click", function () {
      if (IMG_PENDING && imgName(QD.media) === IMG_PENDING) dropPending();
      QD.media = "";
      drawImg();
    });
  }
  function pickImg(file) {
    if (!file || !ACC) return;
    var b = $("qImgPick"), m = $("qImgMsg");
    if (b) b.disabled = true;
    if (m) m.innerHTML = '<p class="muted" style="margin:8px 0 0">Şəkil hazırlanır…</p>';
    sb.rpc("rpc_sekil_yer", { p_account: ACC.id }).then(function (y) {
      if (y && Number(y.used) >= Number(y.limit)) {
        throw new Error("Şəkil limiti dolub (" + y.limit + " fayl). Lazımsız şəkilli sualları silin və ya «Bizə yaz»-dan yazın.");
      }
      return shrinkImg(file);
    }).then(function (blob) {
      var name = ACC.id + "/" + uuid4() + (blob.type === "image/webp" ? ".webp" : ".jpg");
      return sb.upload("sual-sekil", name, blob).then(function () { return name; });
    }).then(function (name) {
      //  yukleme gedende muellim basqa ekrana kecibse - fayl lazim deyil
      if (!$("qImgCard")) { sb.removeFile("sual-sekil", name).catch(function () {}); return; }
      dropPending();
      IMG_PENDING = name;
      QD.media = IMG_PRE + name;
      drawImg();
    }).catch(function (e) {
      var b2 = $("qImgPick"), m2 = $("qImgMsg");
      if (b2) b2.disabled = false;
      if (m2) m2.innerHTML = msg("err", fail(e));
      var i = $("qImgIn"); if (i) i.value = "";
    });
  }

  function screenQuestion(id) {
    var live = guard();
    topTitle.textContent = id === "new" ? "Yeni sual" : "Sualı redaktə et";
    show('<div class="card"><div class="skel">Yüklənir…</div></div>');

    var f = bankFilter();
    Promise.all([
      loadLevels(),
      sb.rpc("rpc_bank_facets", { p_subject: null, p_level: null }),
      /* movzular AYRICA, secilen fenne gore */
      id === "new" ? Promise.resolve(null) : sb.rpc("rpc_bank_question", { p_id: id })
    ]).then(function (res) {
      if (!live()) return;
      FAC = res[1] || {};
      var q = res[2];
      QD = q ? {
        id: q.id, body: q.body || "", kind: q.kind || "single",
        explanation: q.explanation || "", difficulty: Number(q.difficulty) || 2,
        subject: q.subject || "", level: q.level || "",
        topic_id: q.topic_id || "", quarter: q.quarter || "", month: q.month || "",
        tags: q.tags || [],
        options: (q.options || []).map(function (o) {
          return { body: o.body, correct: !!o.correct };
        }),
        used_in: Number(q.used_in) || 0, answered: Number(q.answered) || 0,
        paramsText: paramsToStr(q.params), stats: q.stats || null,
        media: q.media_url || "", media0: q.media_url || ""
      } : {
        id: null, body: "", kind: "single", explanation: "", difficulty: 2,
        subject: f.subject || "riyaziyyat", level: f.level || "",
        topic_id: "", quarter: "", month: "", tags: [],
        options: [{ body: "", correct: true }, { body: "", correct: false }],
        used_in: 0, answered: 0, paramsText: "", media: "", media0: ""
      };
      //  UX-08: muqayise ucun ilkin hal; eyni formanin qaralamasi varsa onu berpa edirik
      QD_KEY = id; QD_BASE = qSnap(QD); QD_RESTORED = false;
      if (QDRAFT && QDRAFT.key === id) { QD = QDRAFT.q; QD_RESTORED = true; }
      QDRAFT = null;
      drawQuestion();
    }).catch(function (e) { if (live()) show(msg("err", fail(e))); });
  }

  function drawQuestion() {
    var q = QD;
    var isNew = !q.id;

    show(
      '<button class="btn sm ghost" id="btnBack">' + ic("back") + esc(backLabel("Sual bankı")) + "</button>" +
      '<div class="spacer"></div>' +
      (QD_RESTORED
        ? '<div class="ok qdraft" id="qDraftN">' + ic("info") + "<span>" +
            (isNew ? "Saxlanmamış qaralama bərpa olundu." : "Saxlanmamış dəyişikliklər bərpa olundu.") +
            '</span><button type="button" class="btn sm ghost" id="qDraftX">' +
            (isNew ? "Təmizlə" : "Dəyişiklikləri at") + "</button></div>"
        : "") +

      '<div class="card">' +
        '<label for="qbody">Sual</label>' +
        '<textarea id="qbody" rows="3" maxlength="2000" ' +
          'placeholder="məsələn: 6 × 7 neçə edər?">' + esc(q.body) + "</textarea>" +

        '<label>Sualın tipi</label>' +
        '<div class="segs" id="qkind">' +
          seg2("single", "Bir cavab", q.kind) +
          seg2("multi", "Çox cavab", q.kind) +
          seg2("text", "Yazılı", q.kind) +
        "</div>" +
        '<p class="muted" style="margin:8px 0 0" id="qkindNote"></p>' +
        //  134: sualin statistikasi (10+ cavab olanda)
        (q.stats && Number(q.stats.n) >= 10 ? '<p class="muted qstat">' + qstatText(q.stats) + "</p>" : "") +
      "</div>" +
      '<div class="spacer"></div>' +
      //  939: sualin sekli (Storage) - fiqur, qrafik, cedvel
      '<div class="card" id="qImgCard">' + qImgHtml() + "</div>" +
      '<div class="spacer"></div>' +

      /*  Sablon (parametrik) sual - db/132.  Deyisenler bir setirde
          yazilir, sualda/variantda {a} {a+b} yer tutucusu.  Server
          yoxlayir; "Numune goster" bir qiymet desti ile render edir.  */
      '<details class="more"' + (q.paramsText ? " open" : "") + ">" +
        "<summary>Şablon — hər şagirdə fərqli rəqəmlər</summary>" +
        '<div class="card" style="margin-top:10px">' +
          '<label for="qpar">Dəyişənlər</label>' +
          '<input id="qpar" maxlength="300" autocomplete="off" ' +
            'placeholder="a = 100..999, b = 100..999; şərt: a > b" value="' + esc(q.paramsText || "") + '">' +
          '<p class="muted" style="margin:8px 0 10px">Sualda və variantlarda ' +
            "<b>{a}</b>, <b>{b}</b>, <b>{a+b}</b> yazın — hər şagird başqa rəqəmlər görür, " +
            "hazır cavabı köçürmək və əzbərləmək çətinləşir. Məsələn sual «{a} + {b} neçə edər?», variantlar " +
            "«{a+b}», «{a+b+10}», «{a-b}». Yazılı sualda cavab «{a*b}» kimi yazılır. " +
            "İfadədə yalnız + − × ÷ olar: + - * / % və mötərizə.</p>" +
          '<button type="button" class="btn sm ghost" id="qparTry">Nümunə göstər</button>' +
          '<div id="qparOut"></div>' +
        "</div>" +
      "</details>" +
      '<div class="spacer"></div>' +

      '<h2 id="optTitle">Variantlar</h2>' +
      '<div class="card" id="qopts"></div>' +
      '<div class="spacer"></div>' +

      '<div class="card">' +
        '<div class="fieldrow">' +
          '<div><label for="qsub">Fənn</label><select id="qsub">' +
            (FAC.subjects || []).map(function (s) {
              return '<option value="' + esc(s.slug) + '"' +
                (q.subject === s.slug ? " selected" : "") + ">" + esc(s.name) + "</option>";
            }).join("") + "</select></div>" +
          '<div style="flex:0 0 140px"><label for="qlev">Sinif</label>' +
            '<select id="qlev"><option value="">Seçilməyib</option>' +
            (FAC.levels || []).map(function (l) {
              return '<option value="' + esc(l.code) + '"' +
                (q.level === l.code ? " selected" : "") + ">" + esc(l.name) + "</option>";
            }).join("") + "</select></div>" +
        "</div>" +

        '<label for="qtop">Mövzu</label>' +
        '<select id="qtop"><option value="">Seçilməyib</option>' +
          (FAC.topics || []).map(function (t) {
            return '<option value="' + esc(t.id) + '"' +
              (q.topic_id === t.id ? " selected" : "") + ">" + esc(t.name) + "</option>";
          }).join("") + "</select>" +
        '<p class="muted" style="margin:-8px 0 14px">Mövzu seçilməsə bu sual ' +
          "«zəif nöqtə» hesabatına düşmür.</p>" +

        '<label>Çətinlik</label>' +
        '<div class="segs" id="qdiff">' +
          [1, 2, 3].map(function (d) {
            return '<button class="seg' + (q.difficulty === d ? " on" : "") +
              '" data-v="' + d + '">' + DIFF[d] + "</button>";
          }).join("") +
        "</div>" +
      "</div>" +
      '<div class="spacer"></div>' +

      '<details class="more"' + (q.explanation || q.quarter ? " open" : "") + ">" +
        "<summary>Əlavə məlumat</summary>" +
        '<div class="card" style="margin-top:10px">' +
          '<label for="qexp">İzah</label>' +
          '<textarea id="qexp" rows="2" maxlength="1000" ' +
            'placeholder="Şagird səhv edəndə bunu görəcək">' + esc(q.explanation) + "</textarea>" +
          '<div class="fieldrow">' +
            '<div><label for="qq">Rüb</label><select id="qq">' +
              '<option value="">—</option>' +
              [1, 2, 3, 4].map(function (n) {
                return '<option value="' + n + '"' +
                  (String(q.quarter) === String(n) ? " selected" : "") + ">" +
                  n + (n > 2 ? "-cü" : "-ci") + " rüb</option>";
              }).join("") + "</select></div>" +
            '<div><label for="qm">Ay</label><select id="qm">' +
              '<option value="">—</option>' +
              [9,10,11,12,1,2,3,4,5,6].map(function (n) {
                var ay = ["","yanvar","fevral","mart","aprel","may","iyun","iyul",
                          "avqust","sentyabr","oktyabr","noyabr","dekabr"];
                return '<option value="' + n + '"' +
                  (String(q.month) === String(n) ? " selected" : "") + ">" +
                  ay[n] + "</option>";
              }).join("") + "</select></div>" +
          "</div>" +
        "</div>" +
      "</details>" +
      '<div class="spacer"></div>' +

      '<div id="qErr"></div>' +
      '<div id="qSim"></div>' +
      '<button class="btn go wide" id="qSave">' + ic("check") +
        (isNew ? "Sualı yadda saxla" : "Dəyişikliyi saxla") + "</button>" +
      (isNew ? "" :
        '<div class="spacer"></div><div class="card tight"><div class="danger">' +
        '<button class="btn sm ghost" id="qDel">' + ic("x") + "Sualı sil</button>" +
        '<span class="muted">' +
          (q.answered > 0
            ? "Şagirdlər cavab verib — sual arxivlənəcək, nəticələr qalacaq."
            : (q.used_in > 0
                ? "Test(lər)də işlənib — arxivlənəcək."
                : "Tamamilə silinəcək.")) +
        "</span></div></div>")
    );

    on("btnBack", "click", function () { goBack("#/b"); });
    //  UX-08: berpa olunmus qaralamani at - forma ilkin hala qayidir
    on("qDraftX", "click", function () {
      QDRAFT = null; QD_BASE = null; QD_RESTORED = false;
      dropPending();
      screenQuestion(QD_KEY);
    });
    on("qparTry", "click", paramsPreview);
    bindImg();
    drawOptions();
    bindOptions();
    kindNote();
    loadTopics(q.subject, q.level);

    on("qkind", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-v]") : null;
      if (!b) return;
      var y0 = keepY();
      collect();
      QD.kind = b.getAttribute("data-v");
      if (QD.kind === "text" && QD.options.length > 1) {
        QD.options = [QD.options[0]];
      }
      if (QD.kind === "single") {
        var seen = false;
        QD.options.forEach(function (o) {
          if (o.correct && seen) o.correct = false;
          if (o.correct) seen = true;
        });
      }
      Array.prototype.forEach.call($("qkind").children, function (x) {
        x.classList.toggle("on", x === b);
      });
      drawOptions();   /* butun forma YOX - yalniz variantlar */
      kindNote();
      y0();            /* sehife yerinde qalsin */
    });
    /* Cetinlik: butun formani yeniden cizmek olmaz - sehife yuxari
       atilir ve muellim yerini itirir.  Yalniz nisan deyisir. */
    on("qdiff", "click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-v]") : null;
      if (!b) return;
      QD.difficulty = Number(b.getAttribute("data-v"));
      Array.prototype.forEach.call($("qdiff").children, function (x) {
        x.classList.toggle("on", x === b);
      });
    });
    on("qSave", "click", saveQuestion);
    if (!isNew) on("qDel", "click", delQuestion);

    /* Fenn deyisende movzular da deyismelidir - riyaziyyat sualina
       "Sait ve samit" teklif etmek olmaz. */
    on("qsub", "change", function () {
      collect(); QD.topic_id = ""; loadTopics(QD.subject, QD.level);
    });
    /* Sinif deyisende de - 3-cu sinif sualina 1-ci sinif movzusu olmaz */
    on("qlev", "change", function () {
      collect(); QD.topic_id = ""; loadTopics(QD.subject, QD.level);
    });

    /* Oxsar sual xeberdarligi - BLOKLAMIR, yalniz gosterir */
    var t = null;
    on("qbody", "input", function () {
      clearTimeout(t);
      t = setTimeout(checkSimilar, 600);
    });
  }

  /* Movzu adi.  Sinif secilmeyibse ada sinifi de yaziriq - eks halda
     "Bolme" iki defe gorunur ve hansini sectiyin bilinmir. */
  function topLabel(t, lev) {
    return t.name + (!lev && t.level_name ? " · " + t.level_name : "");
  }

  /* Movzu siyahisi: secilen FENN ve SINIF uzre */
  function loadTopics(subject, level) {
    var sel = $("qtop");
    if (!sel) return;
    sel.disabled = true;
    sb.rpc("rpc_bank_facets", { p_subject: subject || null, p_level: level || null })
      .then(function (fac) {
        var el = $("qtop");
        if (!el) return;
        FAC.topics = (fac || {}).topics || [];
        el.innerHTML = '<option value="">Seçilməyib</option>' +
          FAC.topics.map(function (t) {
            return '<option value="' + esc(t.id) + '"' +
              (QD.topic_id === t.id ? " selected" : "") + ">" +
              esc(topLabel(t, level)) + "</option>";
          }).join("");
        el.disabled = false;
        if (!FAC.topics.length) {
          el.innerHTML = '<option value="">Bu fənn üçün mövzu yoxdur</option>';
        }
      })
      .catch(function () { var el = $("qtop"); if (el) el.disabled = false; });
  }

  function seg2(v, label, cur) {
    return '<button class="seg' + (cur === v ? " on" : "") + '" data-v="' + v + '">' +
      label + "</button>";
  }

  function kindNote() {
    var n = $("qkindNote"), t = $("optTitle");
    if (!n) return;
    if (QD.kind === "text") {
      n.textContent = "Şagird cavabı yazır. Aşağıda qəbul ediləcək cavabları sadalayın.";
      if (t) t.textContent = "Qəbul ediləcək cavablar";
    } else if (QD.kind === "multi") {
      n.textContent = "Bir neçə variant doğru ola bilər.";
      if (t) t.textContent = "Variantlar";
    } else {
      n.textContent = "Yalnız bir variant doğrudur.";
      if (t) t.textContent = "Variantlar";
    }
  }

  function drawOptions() {
    var box = $("qopts");
    if (!box) return;
    var txt = QD.kind === "text";
    box.innerHTML =
      QD.options.map(function (o, i) {
        return '<div class="opt-row">' +
          (txt ? '<span class="onum">' + (i + 1) + "</span>"
               : '<button class="okmark' + (o.correct ? " on" : "") + '" data-c="' + i + '" ' +
                 'title="Doğru cavab" aria-label="Doğru cavab">' + ic("check") + "</button>") +
          '<input class="obody" data-i="' + i + '" maxlength="500" aria-label="' +
            (txt ? "Qəbul ediləcək cavab " : "Variant ") + (i + 1) + '" value="' +
            esc(o.body) + '" placeholder="' +
            (txt ? "qəbul ediləcək cavab" : "variant " + (i + 1)) + '">' +
          (QD.options.length > (txt ? 1 : 2)
            ? '<button class="btn sm ghost icon" data-rm="' + i + '" ' +
              'title="Sil" aria-label="Sil">' + ic("x") + "</button>"
            : '<span class="rmpad"></span>') +
        "</div>";
      }).join("") +
      (QD.options.length < 8
        ? '<button class="btn sm ghost" id="qAdd">' + ic("plus") +
          (txt ? "Başqa cavab" : "Variant əlavə et") + "</button>"
        : "");

  }

  /*  Sehifenin yerini saxlayir.
      DIQQET: deyeri EMELIYYATDAN EVVEL tutmaq lazimdir - DOM deyisenden
      sonra oxusan artiq sifirlanmis olur.  Berpa hem derhal, hem de
      novbeti kadrda olur: brauzer klampi bir kadr gecikdire biler. */
  function keepY() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    return function () {
      if (!y) return;
      window.scrollTo(0, y);
      if (window.requestAnimationFrame) {
        requestAnimationFrame(function () { window.scrollTo(0, y); });
      }
    };
  }

  /* Variantlari yeniden cizir, sehifenin YERINI saxlayir */
  function redrawOptions() {
    var back = keepY();
    drawOptions();
    back();
  }

  /* Dinleyici EKRAN uzre bir defe baglanir - drawOptions-da yox.
     Eks halda her yeniden cizilisde ustune bir dinleyici de qalir. */
  function bindOptions() {
    var box = $("qopts");
    if (!box || box.dataset.bound) return;
    box.dataset.bound = "1";
    box.addEventListener("click", function (e) {
      var m = e.target.closest ? e.target.closest("[data-c]") : null;
      if (m) {
        collect();
        var i = Number(m.getAttribute("data-c"));
        if (QD.kind === "single") {
          QD.options.forEach(function (o, k) { o.correct = (k === i); });
        } else {
          QD.options[i].correct = !QD.options[i].correct;
        }
        redrawOptions(); return;
      }
      var r = e.target.closest ? e.target.closest("[data-rm]") : null;
      if (r) {
        collect();
        QD.options.splice(Number(r.getAttribute("data-rm")), 1);
        if (QD.kind !== "text" && !QD.options.some(function (o) { return o.correct; })) {
          QD.options[0].correct = true;
        }
        redrawOptions(); return;
      }
      if (e.target.id === "qAdd" || (e.target.closest && e.target.closest("#qAdd"))) {
        collect();
        if (QD.options.length >= 8) return;   // sert hedd
        QD.options.push({ body: "", correct: QD.kind === "text" });
        redrawOptions();
        var last = box.querySelectorAll(".obody");
        if (last.length) last[last.length - 1].focus();
      }
    });
  }

  /* Ekrandaki deyerleri QD-ye yigir - yeniden cizmeden EVVEL cagirilir */
  /*  Sablon parametrleri: "a = 100..999, b = 1..9; şərt: a > b"
      <-> {"vars":{"a":[100,999],"b":[1,9]},"cond":"a > b"}  */
  function parseParams(txt) {
    txt = String(txt || "").trim();
    if (!txt) return { spec: null };
    var vars = {}, cond = "", n = 0, err = "";
    txt.split(/[;\n]+/).forEach(function (part) {
      part = part.trim();
      if (!part || err) return;
      var m = part.match(/^(şərt|şert|sert|cond)\s*[:=]\s*(.+)$/i);
      if (m) { cond = m[2].trim(); return; }
      part.split(",").forEach(function (v) {
        v = v.trim();
        if (!v || err) return;
        var mm = v.match(/^([a-h])\s*=\s*(-?\d+)\s*(?:\.\.|…|–)\s*(-?\d+)$/);
        if (!mm) { err = "Dəyişəni belə yazın: a = 100..999 (yanlış: «" + v + "»)"; return; }
        if (Number(mm[2]) > Number(mm[3])) { err = "Dəyişən " + mm[1] + ": əvvəl kiçik, sonra böyük."; return; }
        vars[mm[1]] = [Number(mm[2]), Number(mm[3])]; n++;
      });
    });
    if (err) return { err: err };
    if (!n) return { err: "Ən azı bir dəyişən yazın: a = 1..9" };
    var spec = { vars: vars };
    if (cond) spec.cond = cond;
    return { spec: spec };
  }
  function paramsToStr(spec) {
    if (!spec || !spec.vars) return "";
    var s = Object.keys(spec.vars).map(function (k) {
      return k + " = " + spec.vars[k][0] + ".." + spec.vars[k][1];
    }).join(", ");
    return s + (spec.cond ? "; şərt: " + spec.cond : "");
  }
  function paramsPreview() {
    collect();
    var out = $("qparOut");
    if (!out) return;
    var pp = parseParams(QD.paramsText);
    if (pp.err) { out.innerHTML = msg("err", pp.err); return; }
    if (!pp.spec) { out.innerHTML = msg("warn", "Əvvəl dəyişənləri yazın: a = 100..999"); return; }
    out.innerHTML = '<div class="skel">Yoxlanılır…</div>';
    sb.rpc("rpc_pq_preview", {
      p_params: pp.spec, p_body: QD.body,
      p_options: QD.options.filter(function (o) { return o.body.trim(); })
                   .map(function (o) { return { body: o.body.trim(), correct: !!o.correct }; }),
      p_explanation: QD.explanation || ""
    }).then(function (r) {
      if (!$("qparOut")) return;
      $("qparOut").innerHTML = '<div class="qsample"><b>' + qt(r.body || "") + "</b>" +
        '<ul class="qopts">' + (r.options || []).map(function (o) {
          return "<li" + (o.correct ? ' class="c"' : "") + ">" + qt(o.body) + "</li>";
        }).join("") + "</ul>" +
        (r.explanation ? '<p class="muted">' + qt(r.explanation) + "</p>" : "") +
        '<p class="muted">Hər açılışda başqa rəqəmlər çıxır — yenə basın.</p></div>';
    }).catch(function (e) { if ($("qparOut")) $("qparOut").innerHTML = msg("err", fail(e)); });
  }

  function qstatText(st) {
    var rpb = st.rpb == null ? null : Number(st.rpb);
    var t = "Statistika: " + st.n + " cavab · " + Math.round(Number(st.p) || 0) + "% düz";
    if (rpb != null) {
      t += " · ayırdetmə " + (rpb >= 0 ? "+" : "") + rpb.toFixed(2) +
        (rpb < 0 ? " (güclü şagirdlər daha çox səhv edir — açarı yoxlayın)" : (rpb < 0.1 ? " (zəif)" : ""));
    }
    (st.flags || []).forEach(function (k) { if (QS_LBL[k] && k !== "menfi") t += " · " + QS_LBL[k][0]; });
    return t;
  }

  function collect() {
    if ($("qbody")) QD.body = $("qbody").value || "";
    if ($("qexp")) QD.explanation = $("qexp").value || "";
    if ($("qpar")) QD.paramsText = $("qpar").value || "";
    if ($("qsub")) QD.subject = $("qsub").value || "";
    if ($("qlev")) QD.level = $("qlev").value || "";
    if ($("qtop")) QD.topic_id = $("qtop").value || "";
    if ($("qq")) QD.quarter = $("qq").value || "";
    if ($("qm")) QD.month = $("qm").value || "";
    var box = $("qopts");
    if (box) {
      Array.prototype.forEach.call(box.querySelectorAll(".obody"), function (inp) {
        var i = Number(inp.getAttribute("data-i"));
        if (QD.options[i]) QD.options[i].body = inp.value || "";
      });
    }
  }

  function checkSimilar() {
    var body = ($("qbody") || {}).value || "";
    var box = $("qSim");
    if (!box) return;
    if (body.trim().length < 6) { box.innerHTML = ""; return; }
    sb.rpc("rpc_bank_similar", { p_body: body, p_exclude: QD.id || null })
      .then(function (list) {
        var b = $("qSim");
        if (!b) return;
        list = list || [];
        if (!list.length) { b.innerHTML = ""; return; }
        b.innerHTML = '<div class="warn">' + ic("warn") + "<span>" +
          (list[0].exact ? "Bankında EYNİ sual var: " : "Bankında buna oxşar sual var: ") +
          "«" + esc(list[0].body) + "»" +
          (list[0].exact ? " — eynisini iki dəfə saxlamaq olmur."
                         : " Yenə də saxlaya bilərsiniz.") +
          "</span></div>";
      })
      .catch(function () {});
  }

  function saveQuestion() {
    if (busy) return;
    collect();
    var q = QD;

    /* Erken yoxlama - serverde de eynisi var, amma bura daha tez deyir */
    var bad = null;
    if (!q.body.trim()) bad = "Sualın mətnini yazın.";
    else if (!q.subject) bad = "Fənni seçin.";
    else {
      var filled = q.options.filter(function (o) { return o.body.trim(); });
      var ok = filled.filter(function (o) { return o.correct; });
      if (q.kind === "text") {
        if (!filled.length) bad = "Ən azı bir qəbul ediləcək cavab yazın.";
      } else if (filled.length < 2) bad = "Ən azı iki variant yazın.";
      else if (q.kind === "single" && ok.length !== 1) bad = "Bir doğru cavab seçin.";
      else if (q.kind === "multi" && ok.length < 1) bad = "Ən azı bir doğru cavab seçin.";
    }
    var pp = parseParams(q.paramsText);
    if (!bad && pp.err) bad = pp.err;
    if (bad) { $("qErr").innerHTML = msg("err", bad); return; }
    $("qErr").innerHTML = "";

    setBusy("qSave", true, q.id ? "Dəyişikliyi saxla" : "Sualı yadda saxla");
    sb.rpc("rpc_bank_save_question", {
      p_id: q.id, p_subject: q.subject, p_body: q.body,
      p_options: q.options.filter(function (o) { return o.body.trim(); })
                   .map(function (o) { return { body: o.body.trim(), correct: !!o.correct }; }),
      p_kind: q.kind,
      p_level: q.level || null,
      p_topic: q.topic_id || null,
      p_explanation: q.explanation || "",
      p_difficulty: q.difficulty,
      p_quarter: q.quarter ? Number(q.quarter) : null,
      p_month: q.month ? Number(q.month) : null,
      p_tags: q.tags || [],
      p_params: pp.spec
    }).then(function (r) {
      //  939: sekil ayrica RPC ile - sual saxlanib, id belli olandan sonra.
      //  Sekil alinmasa sual ITMIR: id yaddasda qalir, ikinci basis yenisini yaratmir.
      if (r && r.id) QD.id = r.id;
      if ((QD.media || "") === (QD.media0 || "")) return;
      return sb.rpc("rpc_bank_question_media", { p_id: QD.id, p_media: QD.media || null }).then(function () {
        var old = imgName(QD.media0);
        IMG_PENDING = null;
        QD.media0 = QD.media;
        if (old) sb.removeFile("sual-sekil", old).catch(function () {});
      });
    }).then(function () { QD_BASE = null; QDRAFT = null; QD_RESTORED = false; nav("#/b"); })
      .catch(function (e) {
        setBusy("qSave", false, q.id ? "Dəyişikliyi saxla" : "Sualı yadda saxla");
        var t = fail(e);
        if (/duplicate key|questions_dup_account/i.test(t)) {
          t = "Bu sual bankınızda artıq var.";
        }
        $("qErr").innerHTML = msg("err", t);
      });
  }

  function delQuestion() {
    if (busy || !QD.id) return;
    var arxiv = QD.answered > 0 || QD.used_in > 0;
    if (!confirm(arxiv
        ? "Sual testlərdə işlənib.\n\nSiyahıdan çıxacaq, amma şagirdlərin " +
          "nəticələri qorunacaq."
        : "Sual tamamilə silinsin?")) return;
    busy = true;
    var gone = !arxiv && imgName(QD.media0);
    sb.rpc("rpc_bank_delete_question", { p_id: QD.id })
      .then(function () {
        busy = false;
        //  939: tamamile silinen sualin sekli de silinir (arxivlenende qalir)
        if (gone) sb.removeFile("sual-sekil", gone).catch(function () {});
        dropPending();
        QD_BASE = null; QDRAFT = null; QD_RESTORED = false;
        nav("#/b");
      })
      .catch(function (e) {
        busy = false;
        $("qErr").innerHTML = msg("err", fail(e));
      });
  }

  function guard() {
    var at = location.hash || "#/";
    return function () { return (location.hash || "#/") === at; };
  }

  function nav(h) {
    if (location.hash === h) route();
    else location.hash = h;
  }

  /*  Geri duymesi HARADAN GELIBSE ora qaytarir.  Evvel her ekranin geri
      duymesi sabit yere gedirdi (vereq -> hemise Test yig): Tapsiriqlar
      siyahisindan vereqe kecen muellim geri basanda basqa yere dusurdu.
      HIST - tetbiq icindeki kecidlerin yigini (route() doldurur); goBack
      sonuncunu cixarir, yoxdursa ekranin oz susma unvanina gedir.
      Alt menyu bolmeleri (Icmal, Qruplar, Test yig, Profil) buna toxunmur -
      onlarin geri duymesi hemise Esas sehifedir.  */
  var HIST = [], BACKING = false, CUR_I = 0;
  function routeTitle(h) {
    var k = (h || "#/").replace(/^#/, "").split("/").filter(Boolean)[0] || "";
    return { g: "Qrup", gs: "Qruplar", r: "Hesabat", a: "Tapşırıqlar", mq: "Dərs məşqi", b: "Suallar", gen: "Test yığ", nt: "Nəticələr", sus: "Test işləməyənlər", zm: "Zəif şagirdlər",
             t: "Vərəq", ar: "Nəticələr", pk: "Dərs paketi", adm: "İdarəetmə", me: "Profil", n: "Bildirişlər", bize: "Bizə yazın",
             q: "Sual", s: "Şagird", p: "Paket", demo: "Nümunə" }[k] || "Əsas səhifə";
  }
  function goBack(fallback) {
    var prev = HIST.pop();
    while (prev && prev === CUR_HASH) prev = HIST.pop();
    if (!prev) { nav(fallback || "#/"); return; }
    /*  ILISME (istifadeci tutdu: «geri niyə getmir? iki səhifə arasında
        qalıb»).  «Geri» location.hash yazirdi - bu, brauzere TEZE yazi
        elave edir.  Qrup -> Hesabat -> «Geri»-den sonra brauzer yigininda
        [qrup, hesabat, qrup] qalirdi; brauzerin oz «geri» duymesi yene
        hesabata qayidirdi ve muellim iki sehife arasinda dolanirdi.
        Indi: gedeceyimiz yer brauzerin ONCEKI yazisidirsa, teze yazi
        yaratmiriq - history.back() ile hemin yaziya qayidiriq, irelidəki
        yazi da oz yerinde qalir.  BACKING qoyuruq ki, route() yigindan
        ikinci defe cixarmasin (biz yuxarida onsuz da cixardiq).  */
    var st = null;
    try { st = history.state; } catch (e) {}
    if (st && st.prev === prev) { BACKING = true; history.back(); return; }
    BACKING = true; nav(prev);
  }
  //  Niyyetli qayidis (Test yig -> Tapsiriqlar, Tapsiriqlar -> sagird karti):
  //  hedef yigindaki sonuncudursa geri gedis kimi (cixarilir), deyilse adi
  //  kecid.  Yoxsa ya dovr yaranir (nav), ya da yanlis yere dusur (goBack).
  function goTo(h) {
    if (HIST.length && HIST[HIST.length - 1] === h) goBack(h); else nav(h);
  }
  function backLabel(fallback) {
    /*  YENI gorunusde duyme hemise «Geri» yazir: o, goBack() isledir -
        yeni GELDIYIN yere qaytarir.  Sabit ve ya kecmise gore ad
        bezen yalan olurdu (istifadeci tutdu).  */
    if (YENI) return "Geri";
    var prev = HIST[HIST.length - 1];
    return prev && prev !== CUR_HASH ? routeTitle(prev) : fallback;
  }

  /* ------------------------------------------ alt naviqasiya (mobil)
     Telefonda bes esas bolme bir toxunusdadir; masaustunde gorunmur.
     Panel yalniz daxil olmus ve hesabi qurulmus istifadecide cixir. */
  /* Zeng - siqnallar ustluk duymesi (nokteli isare = yeni siqnal var) */
  var btnBell = document.createElement("button");
  btnBell.id = "btnBell";
  btnBell.className = "bellbtn hide";
  btnBell.title = "Siqnallar";
  btnBell.setAttribute("aria-label", "Siqnallar");
  btnBell.innerHTML = ic("bell") + '<i id="bellDot" class="hide"></i>';
  topWho.parentNode.insertBefore(btnBell, topWho);
  btnBell.addEventListener("click", function () { nav("#/n"); });
  //  17.09: «Bizə yaz» - her ekrandan bir toxunusla (telefonda yalniz ikon)
  var btnFb = document.createElement("button");
  btnFb.id = "btnFb";
  btnFb.className = "btn sm ghost fbtop hide";
  btnFb.title = "Bizə yazın";
  btnFb.setAttribute("aria-label", "Bizə yazın");
  btnFb.innerHTML = ic("pen") + "<span>Bizə yaz</span>";
  topWho.parentNode.insertBefore(btnFb, btnBell);
  btnFb.addEventListener("click", function () { nav("#/bize"); });
  /*  ZENG = POCT QUTUSU.  Yalniz OXUNMAMIS mesaji sayir.
      22.09, iki addimda:
      (1) Evvel nisan yalniz sagird SIQNALLARINI sayirdi - admin mesaji
          gelende susurdu.  Istifadeci: «bildiris ikonunda 1,2
          yazilmalidirki size mektub var».  Mesaji da elave etdim.
      (2) Onda «2» iki menali oldu: iki mektub, yoxsa iki siqnal?  Biri
          baxmaqla gedir, digeri GETMIR - siqnal sebeb aradan qalxanda
          sonur.  Istifadeci haqli olaraq «baxdiqdan sonra say
          deyismeli deyildi?» sorusdu.
      Qerar: bir reqem - bir qayda.  Zeng mektub sayir, oxunanda dusur.
      Siqnallar onsuz da Icmalin basinda qirmizi kartla gorunur, ikinci
      defe saymaga ehtiyac yoxdur.  */
  var BELL_MSG = 0;
  function bellPaint() {
    var d = $("bellDot");
    if (!d) return;
    var n = Number(BELL_MSG) || 0;
    d.textContent = n > 9 ? "9+" : (n > 0 ? String(n) : "");
    d.classList.toggle("hide", !(n > 0));
    if (btnBell) {
      btnBell.title = n > 0 ? n + " oxunmamış mesaj" : "Mesajlar və siqnallar";
    }
  }
  //  Kohne cagiris yerleri qalir (siqnal sayi ile cagirilir) - reqem
  //  artiq nisana getmir.  Funksiya saxlanilir ki cagiris pozulmasin.
  function bellDot() { bellPaint(); }
  function bellMsg(n) { BELL_MSG = Number(n) || 0; bellPaint(); }

  var bnav = document.createElement("nav");
  bnav.id = "bnav";
  bnav.className = "bnav";
  document.body.appendChild(bnav);
  /*  v2 (16.09): masaustunde SOL MENYU - eyni bendler, lacivərd sutun.
      Ayrica element: #bnav masaustunde gizli qalmalidir (e2e_panel olcur).  */
  var snav = document.createElement("nav");
  snav.id = "snav";
  snav.className = "snav";
  snav.setAttribute("aria-label", "Bölmələr");
  document.body.appendChild(snav);
  var SNAV_LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12.5 3.5 H18 A8.4 8.4 0 0 1 26.4 11.9 A8.4 8.4 0 0 1 18 20.3 H13.1 L8.3 24.6 Q7.1 25.6 7.1 24 V19.1 A8.4 8.4 0 0 1 4.1 11.9 A8.4 8.4 0 0 1 12.5 3.5 Z" fill="#fff"/><g fill="none" stroke="#087f75" stroke-width="2.5" stroke-linecap="round"><path d="M10.2 10.2 12.5 8.4 V16"/><ellipse cx="18.4" cy="12" rx="3.1" ry="4.1"/></g><path d="M22.5 19.5 h4.2 a3.6 3.6 0 0 1 3.6 3.6 a3.6 3.6 0 0 1-3.6 3.6 h-1 l2 3.4 -4.6-3.5 a3.6 3.6 0 0 1-4.2-3.5 a3.6 3.6 0 0 1 3.6-3.6 Z" fill="#f4c94f"/><path d="M23.4 23.2 l1.5 1.5 2.6-3" fill="none" stroke="#173b50" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var BNAV = [
    ["",    "home",   "İcmal"],
    ["gs",  "group",  "Qruplar"],
    ["gen", "gen",    "Test yığ"],
    ["p",   "star",   "Paket"],
    ["me",  "person", "Profil"]
  ].filter(function (it) {
    return it[0] !== "p" || !!(window.CFG && window.CFG.SHOW_PLANS);
  });
  function bnavShow(cur) {
    bnav.innerHTML = BNAV.map(function (it) {
      return '<a href="#/' + it[0] + '"' +
        (cur === it[0] ? ' class="on"' : "") + ">" +
        ic(it[1]) + "<span>" + it[2] + "</span></a>";
    }).join("");
    //  sol menyu: is masasi (eyni bendler) + hesab (siqnallar)
    var isMe = cur === "me";
    snav.innerHTML =
      '<a class="sbb" href="../" title="Ana səhifə">' + SNAV_LOGO + "<b>Bil<em>10</em></b></a>" +
      '<span class="sbl">İş masası</span>' +
      BNAV.filter(function (it) { return it[0] !== "me"; }).map(function (it) {
        return '<a href="#/' + it[0] + '"' + (cur === it[0] ? ' class="on"' : "") + ">" +
          ic(it[1]) + it[2] + "</a>";
      }).join("") +
      //  masaustunde yer var - sual banki ayrica bend
      '<a href="#/b"' + (cur === "b" ? ' class="on"' : "") + ">" + ic("doc") + "Sual bankı</a>" +
      '<span class="sbl">Hesab</span>' +
      '<a href="#/n">' + ic("bell") + "Siqnallar</a>" +
      '<a href="#/bize"' + (cur === "bize" ? ' class="on"' : "") + ">" + ic("pen") + "Bizə yazın</a>" +
      '<a href="#/me"' + (isMe ? ' class="on"' : "") + ">" + ic("person") + "Profil</a>" +
      '<div class="sbtip"><b>Bil10 ipucu</b>' +
      (DERS_HAZIR
        ? "Diaqnostikadan sonra «Bundan başla» sətrinə baxın — " +
          "zəif mövzunun isinmə testi bir toxunuşla gedir."
        : "Fəsil bitəndə başlığındakı «fəsildən test yığ» ilə " +
          "yoxlama bir toxunuşla gedir.") + "</div>";
    document.body.classList.add("bnav-on");
    btnBell.classList.remove("hide");
    btnFb.classList.remove("hide");
  }
  function genMenuClick(ev) {
    var a = ev.target.closest ? ev.target.closest('a[href="#/gen"]') : null;
    if (!a) return;
    var gid = genGroupFromHash(location.hash);
    if (!gid) {
      //  qrupdan kenar: evvelki qrupdan qalmis alici dasinmir
      if (GF) { GF.asg = ""; GF.fromG = ""; GF.fromName = ""; GF.asgStu = ""; GF.asgStus = []; }
      return;
    }
    ev.preventDefault();
    genFromGroup(gid);
  }
  bnav.addEventListener("click", genMenuClick);
  snav.addEventListener("click", genMenuClick);
  function bnavHide() {
    bnav.innerHTML = "";
    snav.innerHTML = "";
    document.body.classList.remove("bnav-on");
    btnBell.classList.add("hide");
    btnFb.classList.add("hide");
  }

  function route() {
    if (!ACC) { bnavHide(); noAccount(); return; }
    if (ACC.locked) { screenLocked(); return; }
    var m = (location.hash || "#/").replace(/^#/, "").split("/").filter(Boolean);
    /*  "Yeni test yig" niyyeti yalniz generator ekraninda yasayir.
        Muellim oradan basqa yere kecirse niyyet de silinir - yoxsa
        sonra adi "Test yig"dan girende gozlenilmeden tapsiriq
        ekranina atilardi.  Suzgec deyisiklikleri screenGen()-i
        birbasa cagirir, ora dusmur. */
    if (GF && m[0] !== "gen") { GF.back = ""; GF.backName = ""; }
    //  UX-08: sual formasindan saxlamadan cixildi - deyismis forma qaralama kimi qalir
    if (m[0] !== "q" || (m[1] || "") !== QD_KEY) qDraftKeep();
    //  939: sual redaktorundan saxlamadan cixildi - yuklenmis fayl silinir
    if (IMG_PENDING && m[0] !== "q") dropPending();
    if (m[0] !== "me" && m[0] !== "adm" && m[0] !== "bize") FB_FROM = FB_PAGE[m[0] || ""] || (m[0] || "İcmal");
    //  "Geri" geldiyi yere qaytarsin deye evvelki unvan yadda saxlanir
    if ((location.hash || "#/") !== CUR_HASH) {
      /*  Brauzerin oz «geri»si ile tetbiqin kecidini ayirmaq: her yeni
          kecide history.state-de sira nomresi vurulur.  location.hash=
          ile yaranan teze yazi state-siz gelir (yeni kecid - yigina
          yazilir); brauzer geri/ireli edende kohne yazi oz nomresi ile
          qayidir - nomre kicikdirse geri gedisdir, yigindan cixarilir.
          (Evvelki cehd «eyni ekrana qayidis = geri» idi - sagird karti ->
          qrup -> sagird karti kimi ireli kecidleri de geri sayirdi.)  */
      var st = null;
      try { st = history.state; } catch (e) {}
      var trav = !!(st && typeof st.i === "number");
      if (TAB_SW) {
        //  qrup sekmesi (tabGo): yazi evezlendi - yigin ve sira nomresi KOHNE yazininkidir
        CUR_I = TAB_SW.i;
        try { history.replaceState({ i: TAB_SW.i, prev: TAB_SW.prev }, ""); } catch (e) {}
        st = { i: TAB_SW.i }; trav = true; TAB_SW = null;
      } else if (BACKING) BACKING = false;
      else if (trav && st.i < CUR_I) HIST.pop();
      else if (CUR_HASH) { HIST.push(CUR_HASH); if (HIST.length > 30) HIST.shift(); }
      //  nomre = vaxt (ms): sehife yenilenende de artan qalir - sayac
      //  sifirlansaydi kohne yazilar «ireli» kimi oxunardi
      if (trav) CUR_I = st.i;
      /*  Yazi ile birlikde ONDAN EVVELKININ unvani da saxlanir (prev).
          goBack() ondan bilir ki, brauzerin onceki yazisi elə getmek
          istediyimiz yerdirmi - onda TEZE yazi yaratmir, history.back()
          isledir.  (Bax: goBack.)  CUR_HASH hele KOHNE unvandir -
          asagida yenilenir.  */
      else {
        CUR_I = Date.now();
        try { history.replaceState({ i: CUR_I, prev: CUR_HASH || null }, ""); } catch (e) {}
      }
      PREV_HASH = CUR_HASH; CUR_HASH = location.hash || "#/";
    }
    //  qrup, hesabat, tapsiriq ekranlari da «Qruplar» bendinin altindadir.
    //  K-13: «İcmal» YALNIZ ana ekranda (#/) secilir.  Evvel xeritede olmayan her unvan
    //  (yeni sual #/q/new, siqnallar, vereq...) «» -> «İcmal» secili gorunurdu.
    //  Sual redaktoru «Sual bankı»nin altindadir (telefonda o bend yoxdur - hec biri secilmir).
    bnavShow(!m[0] ? "" : ({ gs: "gs", g: "gs", r: "gs", a: "gs", s: "gs", nt: "gs", sus: "gs", zm: "gs", ht: "gs", mq: "gs", ar: "gs", b: "b", q: "b", gen: "gen", p: "p", me: "me", bize: "bize" }[m[0]] || null));
    if (m[0] === "nt") return YENI ? screenResults() : nav("#/");
    if (m[0] === "sus") return YENI ? screenSilent() : nav("#/");
    if (m[0] === "ht" && m[1]) return YENI ? screenUndone(m[1], m[2]) : nav("#/g/" + m[1]);
    if (m[0] === "zm" && m[1] && m[2]) return YENI ? screenTopicWeak(m[1], m[2]) : nav("#/r/" + m[1]);
    if (m[0] === "gs") return screenGroups();
    if (m[0] === "g" && m[1]) return screenGroup(m[1], m[2]);
    if (m[0] === "r" && m[1]) return screenReport(m[1], false, m[2]);
    //  936: ders mesqi - vermek (#/a/<qrup>/m) ve hesabat (#/mq/<mesq>)
    if (m[0] === "a" && m[1] && m[2] === "m") return screenMesqGive(m[1], m[3]);
    if (m[0] === "mq" && m[1]) return screenMesqReport(m[1]);
    //  951: tapsiriq neticeleri (#/ar/<tapsiriq id-leri vergulle>)
    if (m[0] === "ar" && m[1]) return screenAsgResults(m[1]);
    if (m[0] === "a" && m[1]) return screenAssign(m[1], m[2]);
    if (m[0] === "b") return screenBank();
    if (m[0] === "gen") return screenGen();
    if (m[0] === "t" && m[1]) return screenPaper(m[1]);
    if (m[0] === "pk" && m[1]) return screenPack(m[1]);
    if (m[0] === "demo") return screenDemo();
    //  gizli olanda unvanla da acilmir - ana sehifeye qaytarilir
    if (m[0] === "p") return plansOn() ? screenPaket() : nav("#/");
    if (m[0] === "adm") return screenAdmin();
    if (m[0] === "me") return screenMe();
    if (m[0] === "bize") return screenBize();
    if (m[0] === "n") return screenNotif();
    if (m[0] === "q" && m[1]) return screenQuestion(m[1]);
    if (m[0] === "s" && m[1] && m[2]) return screenStudent(m[1], m[2]);
    //  girisli muellim «Hesab yarat» linki ile geldi - #/qeyd tarixcede qalmasin (geri ilismesin)
    if (m[0] === "qeyd") { try { history.replaceState(null, "", location.pathname + location.search + "#/"); } catch (e) {} }
    screenHome();
  }

  window.addEventListener("hashchange", function () {
    if (sb.session() && CTX) route();
  });

  /* Ustlukdeki ad profil sehifesini acir */
  topWho.addEventListener("click", function () {
    if (sb.session() && CTX && ACC) nav("#/me");
  });

  /* Muellim basqa tetbiqe kecib qayidanda hesabat ozu yenilenir -
     sehifeni yeniden yukleməye ehtiyac qalmir. */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden || !sb.session() || !CTX) return;
    var m = (location.hash || "").replace(/^#/, "").split("/").filter(Boolean);
    if (m[0] === "r" && m[1]) screenReport(m[1], true, m[2]);
  });

  /* ------------------------------------------------------------- boot */
  function refreshContext() {
    return sb.rpc("rpc_my_context").then(function (c) {
      CTX = c;
      if (CTX && CTX.accounts && CTX.accounts.length) {
        var keep = ACC ? ACC.id : null;
        ACC = CTX.accounts.filter(function (a) { return a.id === keep; })[0] || CTX.accounts[0];
      } else { ACC = null; }
      ozBrauzer(isAdmin());
      if (!ACC) return CTX;
      /*  905: sinagi bitmis hesab BAGLIDIR (1-A).  Server deyir (rpc_account_locked): ayar,
          abune, guzest, numune/admin istisnasi bir yerdedir - brauzer ozu hesablamir.  SQL
          islenmeyibse (funksiya yoxdur) hesab acik sayilir - panel qirilmasin.  */
      return sb.rpc("rpc_account_lock", { p_account: ACC.id }).then(function (l) {
        ACC.locked = !!(l && l.locked === true);
        //  sebeb: sinaq bitib / pullu abune bitib / hec vaxt abunesi olmayib - ekran duz yazsin
        ACC.lockKind = (l && l.kind) || "";
        ACC.lockEnds = (l && l.ends) || null;
        return CTX;
      }).catch(function () { ACC.locked = false; return CTX; });
    });
  }

  /*  Ziyaret saygaci OZUMUZU saymasin (istifadeci: "men tez-tez girib
      cixiram, artima tesir etmesin").  Ana sehife anonimdir - server
      orada kimin geldiyini bilmir, ona gore nisan BRAUZERDE qoyulur;
      assets/visit.js onu gorende rpc_visit-i hec cagirmir.  Eyni usul
      onbaxis sayti (yeni.bil10.az) ucun de isledilir.
      Adi muellim hemin brauzere girse nisan SILINIR - baskasinin
      ziyareti itmesin.  */
  function ozBrauzer(admin) {
    try {
      if (admin) localStorage.setItem("bil10_oz", "1");
      else localStorage.removeItem("bil10_oz");
    } catch (e) {}
  }

  /* ================================================================
     SURET OLCUSU (db/180) - «sayt lengdirmi?» sualinin cavabi
     ISTIFADECININ brauzerindedir, menim serverimde yox.  Olculen sey:
     sehife acilmaga baslayandan Icmal ISLEK olana qeder kecen vaxt.
     Sessiya basina BIR defe gedir; xeta olsa sakitce kecir - olcu
     ucun sehifenin isini pozmaq axmaqliqdir.
     ================================================================ */
  var PERF_SENT = false;
  //  BASLANGIC NOQTESI.  0 = sehifenin oz baslangici (adi hal: sessiya
  //  var, panel birbasa acilir - olculesi de elə odur).
  //
  //  CANLIDA TUTULAN SEHV (2026-09-10): telefonda ILK giris zamani
  //  16 saniye yazildi.  Sebeb saytin yavasligi deyildi - istifadeci
  //  giris formasinda e-poct ve parol YAZIRDI, performance.now() ise
  //  sayirdi.  Insanin yazma sureti olcuye qarisdi.  Ona gore giris
  //  ekrani gorunende olcu SONDURULUR, giris ugurlu olanda ise
  //  baslangic hemin ana kocurulur - "Daxil ol"-dan panele qeder.
  var PERF_T0 = 0;
  //  Arxa fonda qalan tab da olcunu sisirir (brauzer timer-i saxlamir,
  //  amma is gorulmur): sehife bir defe de gizlenibse olcu atilir.
  var PERF_GIZLI = false;
  try {
    if (document.visibilityState === "hidden") PERF_GIZLI = true;
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") PERF_GIZLI = true;
    });
  } catch (e) {}

  function suretYaz() {
    if (PERF_SENT) return;
    PERF_SENT = true;
    if (PERF_T0 === null || PERF_GIZLI) return;   // olcu kirlidir - atilir
    var ms;
    try {
      //  performance.now() sehifenin BASLANGICINDAN sayir - bizim
      //  skriptin yuklenmesi de daxildir, muellimin gordüyü vaxt budur.
      ms = Math.round(performance.now() - PERF_T0);
    } catch (e) { return; }
    if (!ms || ms < 1 || ms > 120000) return;
    try { sb.rpc("rpc_perf", { p_page: "muellim", p_ms: ms }).catch(function () {}); }
    catch (e) {}
  }

  /*  185: giris ekranindaki numune klikini sayir.  Ana sehifedeki
      visit.js ile eyni qaydalar: oz ziyaretimiz sayilmir (bil10_oz
      nisani), xeta olsa sakitce kecir.  Sehife adi 'giris'-dir ki,
      admin ana sehife klikinden ayira bilsin.  */
  function ziyaret(ev) {
    try { if (localStorage.getItem("bil10_oz")) return; } catch (e) {}
    //  195: menbe nisani ana sehifeden sessiyada gelir (assets/visit.js)
    var src = null;
    try { src = sessionStorage.getItem("bil10_src") || null; } catch (e) {}
    try { sb.rpc("rpc_visit", { p_page: "giris", p_ev: ev, p_src: src }).catch(function () {}); }
    catch (e) {}
  }

  function boot() {
    if (!window.CFG || !window.CFG.SUPABASE_URL || !window.CFG.SUPABASE_ANON_KEY) {
      btnOut.classList.add("hide");
      show(msg("err", "config.js doldurulmayıb. SUPABASE_URL və SUPABASE_ANON_KEY yazın.") +
           '<p class="note">Supabase → Settings → API bölməsindən götürün. ' +
           "anon açar ictimaidir, onu gizlətmək lazım deyil.</p>");
      return;
    }
    //  136: "Muellim kimi bax" - sessiyasiz da acilir
    if (!sb.session() && /^#\/demo\b/.test(location.hash || "")) { screenDemo(); return; }
    //  30.11 (rey): ana sehifedeki «Hesab yarat» #/qeyd ile gelir - giris yox, QEYDIYYAT formasi acilsin
    if (!sb.session()) { screenAuth(/^#\/qeyd\b/.test(location.hash || "") ? "up" : "in"); return; }

    show('<div class="card"><div class="skel">Yüklənir…</div></div>');
    refreshContext().then(function () {
      btnOut.classList.remove("hide");
      topWho.textContent = (CTX.profile && CTX.profile.full_name) || "";
      demoBar();
      mailBar();
      route();
      /*  OLCU YALNIZ ICMALINDIR (2026-09-21 duzelisi).
          Burada evvel «setTimeout(suretYaz, 6000)» vardi: Icmaldan
          basqa ekranla acilan sessiyada (#/adm, #/gen, #/g/... linki)
          olcu oz yerinde HEC VAXT goturulmurdu - suretYaz() yalniz
          qruplar cizilende cagirilir.  Alti saniyeden sonra TAYMER
          yazirdi: kontekst vaxti + 6000 ms, yeni ~6-9 s.  Bu reqem
          «4-8 saniye» kovasina dusurdu - idareetmede hemin kova 57%
          idi.  Ustelik dogrudan yavas acilis (mes. 9 s) 6-da KESILIRDI:
          PERF_SENT artiq qalxmis olurdu.
          Indi: olculmeyen sessiya yazilmir.  Dar, amma dogru reqem.  */
      var m0 = (location.hash || "#/").replace(/^#/, "").split("/").filter(Boolean)[0];
      if (m0) PERF_T0 = null;
      //  "son giris" - Idareetme ucun; server 2 deqiqede bir yazir
      sb.rpc("rpc_seen", {}).catch(function () {});
      pulseStart();
      //  zeng noktesi - hansi sehifeden acilmasindan asili olmadan
      if (ACC) homeData().then(function (v) {
        bellDot(v ? (v.alerts ? v.alerts.length : 0) + (v.hw_alerts ? v.hw_alerts.length : 0) : 0);
      }).catch(function () {});
    }).catch(function (e) {
      if (e && e.status === 401) {
        sb.signOut().then(function () { if (/^#\/demo\b/.test(location.hash || "")) demoTeze(); else screenAuth("in"); });
        return;
      }
      show(msg("err", fail(e)));
    });
  }
  //  01.12 (A2): kohne numune sessiyasini sessizce at, yenisini ac (#/demo)
  function demoTeze() {
    var b = document.getElementById("demoBar"); if (b) b.remove();
    markDemo(false);
    try { history.replaceState(null, "", location.pathname + location.search + "#/demo"); } catch (e) {}
    sb.signOut().catch(function () {}).then(function () { screenDemo(); });
  }

  /*  HESABSIZ SESSIYA (203).  Canlida: muellim numuneye girib, nusxe
      qurulan bir nece saniyede sehifeni yenileyib (ya paneli ikinci
      tabda acib).  Sessiya var, hesab hele yox - «Hesabı quraşdırın»
      cixib, adini yazib, anonim istifadecinin ustunde e-poctsuz «real»
      hesab yaranib.  Indi: sessiya anonimdirse (e-poct yoxdur) qurasdirma
      yox, numune acilir - rpc_demo_start hazir nusxeni tapib qaytarir.
      Server de anonime hesab acmir (rpc_create_account).  */
  /*  905 · 1-A: sinaq/abune muddeti bitib - butun panel yerine BIR ekran.  Melumat silinmir; sahib
      muddeti uzadan kimi sehife yenilenende her sey qayidir.  2-B: sagird ve valideyn verilmis
      testlere/neticelere baxir, yeni tapsiriq ve oz basina mesq muddet uzanana qeder baglidir.  */
  function screenLocked() {
    bnavHide();
    topTitle.textContent = "Hesab";
    /*  Sebeb ekranda DUZ yazilir: sinaq bitibse «Sınaq», pullu abune bitibse «Abunə» (server deyir:
        rpc_account_lock.kind).  Hec vaxt abunesi olmayana «sinaq bitib» demek yalan olardi.  */
    var kind = (ACC && ACC.lockKind) || "yox";
    var end = ACC && ACC.lockEnds ? dateAz(ACC.lockEnds) : "";
    var T = kind === "abune"
      ? { h: "Abunə müddəti bitib", c: "Hesabınız müvəqqəti bağlıdır",
          p: "Abunə müddəti başa çatıb" + (end ? " (" + end + ")" : "") + ". Davam etmək üçün bizə yazın — abunəni birlikdə yeniləyək.",
          w: "Salam! Bil10 abunəmi yeniləmək istəyirəm." }
      : (kind === "sinaq"
        ? { h: "Sınaq müddəti bitib", c: "Hesabınız müvəqqəti bağlıdır",
            p: "Sınaq müddəti başa çatıb" + (end ? " (" + end + ")" : "") + ". Davam etmək üçün bizə yazın — müddəti birlikdə uzadaq.",
            w: "Salam! Bil10 hesabımın müddətini uzatmaq istəyirəm." }
        : { h: "Hesab aktiv deyil", c: "Hesabınız hələ aktiv deyil",
            p: "Hesabınızın paketi aktiv deyil. Davam etmək üçün bizə yazın.",
            w: "Salam! Bil10 hesabımı aktivləşdirmək istəyirəm." });
    bandHead({ eye: "Hesab", title: T.h });
    var wa = (window.CFG && window.CFG.CONTACT_WHATSAPP) || "";
    var me = (CTX && CTX.profile && CTX.profile.full_name) || "";
    var href = wa
      ? "https://wa.me/" + wa.replace(/[^0-9]/g, "") + "?text=" +
        encodeURIComponent(T.w + (me ? " Hesab: " + me : ""))
      : "";
    show('<div class="card lockcard" id="lockCard" data-kind="' + esc(kind) + '">' +
      "<h2>" + esc(T.c) + "</h2>" +
      "<p>" + esc(T.p) + "</p>" +
      '<p class="muted">Qruplarınız, şagirdləriniz və testləriniz silinməyib: hesab aktiv olan kimi hər şey ' +
        "qaldığı yerdən davam edir. Şagirdləriniz artıq verilmiş testlərə və öz nəticələrinə baxa bilir; " +
        "yeni tapşırıq və məşq hesab aktiv olana qədər bağlıdır.</p>" +
      (href ? '<a class="btn go wide" id="lockWa" target="_blank" rel="noopener" href="' + esc(href) + '">' +
        ic("right") + "WhatsApp-la yazın</a>" : "") +
    "</div>");
  }

  function noAccount() {
    sb.me().then(function (u) {
      if (u && (u.is_anonymous || !u.email)) { screenDemo(); return; }
      screenSetup();
    }).catch(function () { screenSetup(); });
  }

  /*  NEBZ (206): tab gorunende 3 deqiqede bir rpc_seen - Idareetmede
      «indi saytda».  Arxa planda gondermir; tab qayidanda derhal bir
      defe.  Bir defe qurulur.  */
  var PULSE = null;
  function pulseStart() {
    if (PULSE) return;
    function beat() {
      if (document.hidden || !sb.session() || !CTX) return;
      sb.rpc("rpc_seen", {}).catch(function () {});
    }
    PULSE = setInterval(beat, 3 * 60000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) beat(); });
  }

  /* Sessiya bitende hec bir ekranda dalana diranmirik - giris ekrani
     xos xeberdarliqla acilir */
  window.addEventListener("sb:sessionend", function () {
    /*  01.12 (ortaq qerar, A2): NUMUNE sessiyasi bitibse (dunen acilmis «Müəllim kimi bax») giris formasi
        yox - kohne sessiya SESSIZCE atilir, yeni numune acilir.  Numunenin parolu yoxdur, «yenidən daxil
        olun» ziyaretci ucun dalan idi.  Real muellim sessiyasinda davranis deyismir.  */
    var demo = !!(ACC && ACC.is_demo) || /^#\/demo\b/.test(location.hash || "");
    CTX = null; ACC = null;
    if (demo) { demoTeze(); return; }
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    screenAuth("in", msg("warn",
      "Sessiyanız bitdi — təhlükəsizlik üçün yenidən daxil olun."));
  });

  /* Loqo ve basliq klik = esas sehife */
  (function () {
    var head = document.querySelector(".mark");
    function goHome() {
      if (!sb.session()) { screenAuth("in"); return; }
      if (location.hash === "#/" || location.hash === "") { boot(); }
      else nav("#/");
    }
    if (head) {
      head.style.cursor = "pointer";
      head.addEventListener("click", goHome);
    }
    if (topTitle) {
      topTitle.style.cursor = "pointer";
      topTitle.addEventListener("click", goHome);
    }
  })();

  btnOut.addEventListener("click", function () {
    //  Numunede "cixis" = sayta qayitmaq (yuxarida markDemo-ya bax).
    var numune = !!(ACC && ACC.is_demo);
    sb.signOut().then(function () {
      CTX = null; ACC = null;
      //  Zolaqlar cixisdan sonra ekranda qalirdi - giris formasinin
      //  ustunde «Nümunə hesab» yazisi asili qalmisdi.
      var b = document.getElementById("demoBar"); if (b) b.remove();
      var pb = document.getElementById("payBar"); if (pb) pb.remove();
      markDemo(false);
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
      if (numune) { location.href = "../"; return; }
      screenAuth("in");
    });
  });

  /*  SUPABASE-DEN QAYIDIS.  Poct linkleri tokenleri UNVANIN HASH-inde
      gonderir:  #access_token=...&refresh_token=...&type=...
      Bunlar bizim #/ marsrutlarimiz deyil - evvel tutulur.

      OLCU (2026-09-11): burada yalniz «recovery» tutulurdu.  Qeydiyyat
      tesdiqi ise «signup» ile gelir - onu GORMEZDEN gelirdik.  Netice:
      muellim mektubdaki linke basirdi, Supabase sessiyani acirdi, biz
      onu tullayirdiq ve qarsisina YENIDEN giris formasi cixirdi.  Hemin
      gun bir muellim qeydiyyatdan kecdi, tesdiqledi, sessiyasi acildi
      (bazada gorunur) - hesabi ise yaranmadi.

      Indi HER tokenli qayidis tutulur:
        recovery  -> yeni parol ekrani
        qalanlari (signup, magiclink, invite) -> sessiya qurulur ve
                     adam birbasa ICERI dusur; hesabi yoxdursa
                     route() onu qurasdirma ekranina aparir.
      Link kohnelibse Supabase hash-de «error» qaytarir - sakitce
      udmaq evezine oxunan mesaj gosteririk.  */
  (function () {
    var h = location.hash || "";
    if (!/(^|[#&])access_token=/.test(h) &&
        !/(^|[#&])error(_code|_description)?=/.test(h)) return;
    var q = {};
    h.replace(/^#/, "").split("&").forEach(function (kv) {
      var i = kv.indexOf("=");
      if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " "));
    });
    //  Tokenler unvanda qalmasin - paylasilan linkde sizmasin, geri
    //  duymesi ile tekrar islenmesin.
    function temizle() {
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
    }

    if (!q.access_token) {
      //  Vaxti kecmis, artiq islenmis ve ya legv edilmis link
      temizle();
      var t = /expired|invalid/i.test(q.error_code || q.error_description || "")
        ? "Linkin vaxtı keçib və ya artıq istifadə olunub. Aşağıda daxil olun — parolu unutmusunuzsa «Parolu unutmusunuz?» ilə yenisini qurun."
        : "Link işləmədi. Aşağıda daxil olun.";
      RECOVERY = true;          //  ekran artiq cizildi - boot() tekrar cizmesin
      screenAuth("in", msg("warn", t));
      return;
    }

    sb.setSession(q.access_token, q.refresh_token || "", q.expires_in);
    temizle();
    if (q.type === "recovery") {
      RECOVERY = true;
      screenNewPass();
      return;
    }
    //  signup / magiclink / invite: sessiya var.  RECOVERY qoyulmur -
    //  asagidaki boot() sessiyani goturur ve adami iceri salir.
  })();

  if (!RECOVERY) boot();
})();
