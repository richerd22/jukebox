(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };
  var norm = function (s) { return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  function readJSON(id) { try { return JSON.parse($(id).textContent); } catch (e) { return null; } }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* theme: system by default, remembered per viewer */
  var tb = $("theme-btn"), root = document.documentElement;
  function isDark() { var t = root.dataset.theme; return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }
  function label() { if (tb) tb.textContent = isDark() ? "Lights on" : "Bar light"; }
  if (tb) { label(); tb.addEventListener("click", function () { var n = isDark() ? "light" : "dark"; root.dataset.theme = n; store("jukebox-theme", n); label(); }); }

  /* reading progress */
  var pr = $("progress");
  if (pr) window.addEventListener("scroll", function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    pr.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }, { passive: true });

  /* footnotes: hover or focus shows the source title */
  all("sup.fn a").forEach(function (a) {
    var li = $("src-" + a.dataset.n); if (li) a.title = li.textContent.trim();
  });

  /* chip groups + search filter helper */
  function filter(input, chipsSel, items, attrS, attrK) {
    var q = $(input), k = "", chips = all(chipsSel);
    function go() {
      var t = norm(q ? q.value.trim() : ""), n = 0;
      items.forEach(function (el) {
        var m = (!t || norm(el.dataset[attrS] || el.textContent).indexOf(t) > -1) && (!k || el.dataset[attrK] === k);
        el.classList.toggle("hide", !m); if (m) n++;
      });
      return n;
    }
    chips.forEach(function (b) { b.addEventListener("click", function () { k = b.dataset[attrK]; chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); after(go()); }); });
    var cnt = null, after = function (n) { if (cnt) cnt.textContent = n + " of " + items.length; };
    if (q) q.addEventListener("input", function () { after(go()); });
    return function (c) { cnt = c; after(go()); };
  }
  [["ma", "#machines"], ["nu", "#numbers"]].forEach(function (t) {
    var rows = all("#" + t[0] + "-list tr");
    if (rows.length) filter(t[0] + "-q", t[1] + " .chips button", rows, "s", "k")($(t[0] + "-cnt"));
  });
  var gl = all("#gl-list li");
  if (gl.length) filter("gl-q", "#glossary .chips button", gl, "s", "x")(null);
  var tl = all("#tl-list li");
  if (tl.length) filter(null, "#timeline .chips button", tl, "s", "era")(null);

  /* the selector: eight records on edge, a carriage and a coin. It plays them in the order the carriage reaches them, not the order you chose, as a mechanical jukebox does. Tunes are original and synthesized. */
  (function () {
    var c = document.getElementById("jk-c"); if (!c) return;
    var g = c.getContext("2d"), coin = document.getElementById("jk-coin"), crEl = document.getElementById("jk-cr"), out = document.getElementById("jk-o"), keys = document.querySelectorAll(".jk-s");
    var W = 560, H = 200, N = 8, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var credits = 0, picked = [], counts = [], pos = 0, dir = 1, playing = -1, t0 = 0, raf = 0, ac = null, order = [], spin = 0, last = 0;
    for (var i = 0; i < N; i++) { picked.push(false); counts.push(0); }
    c.width = W; c.height = H;
    var LAB = ["#e23a2f", "#ffb52e", "#2bb7a3", "#f08a4b", "#7c5cff", "#ff6f91", "#3d8bfd", "#f3ead6"];
    /* each tune: beats a minute, wave, bass wave, melody and bass as semitones above a root (null is a rest), root in hertz */
    var T = [
      {bpm: 132, w: "square", b: "triangle", r: 196, m: [0, 4, 7, 9, 10, 9, 7, 4, 5, 9, 12, 14, 15, 14, 12, 9], l: [0, 0, 7, 7, 5, 5, 7, 7]},
      {bpm: 176, w: "triangle", b: "square", r: 262, m: [0, 4, 7, 4, 2, 5, 9, 5, 7, 11, 14, 11, 12, 7, 4, 0], l: [0, 7, 0, 7, -5, 2, -5, 2]},
      {bpm: 84, w: "sawtooth", b: "triangle", r: 147, m: [0, null, 3, 5, 6, 5, 3, null, 0, null, 10, 7, 5, 3, 0, null], l: [0, 0, 5, 5, 7, 5, 0, 0]},
      {bpm: 108, w: "sine", b: "triangle", r: 220, m: [0, 4, 7, 12, 11, 7, 5, 2, 0, 4, 9, 12, 14, 11, 7, 4], l: [0, 4, 7, -5, 2, 5, 0, 0]},
      {bpm: 160, w: "square", b: "sawtooth", r: 175, m: [0, 0, 4, 4, 7, 7, 9, 7, 10, 10, 9, 7, 4, 2, 0, null], l: [0, 4, 7, 9, 10, 9, 7, 4]},
      {bpm: 144, w: "triangle", b: "square", r: 233, m: [7, null, 7, 9, 7, 4, 0, null, 5, null, 5, 7, 5, 2, -1, null], l: [0, 0, 0, 0, 5, 5, 7, 7]},
      {bpm: 66, w: "sine", b: "sine", r: 196, m: [12, 11, 9, 7, 9, 7, 4, 0, 5, 4, 2, 0, 2, 4, 0, null], l: [0, -3, -7, -5, 0, -3, -5, 0]},
      null
    ];
    function say(t) { out.textContent = t; }
    function note(f, at, len, w, vol) {
      var o = ac.createOscillator(), a = ac.createGain(); o.type = w; o.frequency.value = f;
      a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(vol, at + .015); a.gain.exponentialRampToValueAtTime(.001, at + len);
      o.connect(a); a.connect(ac.destination); o.start(at); o.stop(at + len + .02);
    }
    function tune(i) {
      var t = T[i]; if (!t) return 5;
      var beat = 60 / t.bpm / 2, at = ac.currentTime + .25, k;
      for (var rep = 0; rep < 2; rep++) {
        for (k = 0; k < t.m.length; k++) if (t.m[k] !== null) note(t.r * 2 * Math.pow(2, t.m[k] / 12), at + (rep * 16 + k) * beat, beat * 1.7, t.w, .07);
        for (k = 0; k < t.l.length; k++) note(t.r / 2 * Math.pow(2, t.l[k] / 12), at + (rep * 16 + k * 2) * beat, beat * 1.9, t.b, .09);
      }
      return 32 * beat + .6;
    }
    function x(i) { return 56 + i * (W - 112) / (N - 1); }
    function draw(now) {
      g.clearRect(0, 0, W, H); g.fillStyle = "#12080a"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#3a1a15"; g.fillRect(24, 150, W - 48, 10);
      for (var i = 0; i < N; i++) {
        var on = playing === i, px = x(i);
        if (on) {
          g.save(); g.translate(px, 84); g.fillStyle = "#050303"; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill();
          g.rotate(spin); g.fillStyle = LAB[i]; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.fillStyle = "#12080a"; g.fillRect(-14, -3, 12, 6); g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.restore();
        } else {
          g.fillStyle = "#050303"; g.beginPath(); g.ellipse(px, 96, 7, 54, 0, 0, 7); g.fill(); g.fillStyle = LAB[i]; g.beginPath(); g.ellipse(px, 96, 3, 20, 0, 0, 7); g.fill();
        }
        g.fillStyle = picked[i] ? "#ffb52e" : "#5a3a30"; g.beginPath(); g.arc(px, 176, 5, 0, 7); g.fill();
      }
      var cx = 56 + pos * (W - 112) / (N - 1);
      g.strokeStyle = "#d9d2c5"; g.lineWidth = 4; g.strokeRect(cx - 16, 26, 32, 128); g.fillStyle = "#d9d2c5"; g.fillRect(cx - 22, 150, 44, 12);
    }
    function any() { return picked.indexOf(true) > -1; }
    function step(now) {
      raf = 0; var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (playing > -1) {
        spin += dt * 4.7;
        if (now - t0 > playing_len * 1000) { playing = -1; if (!any()) { done(); draw(now); return; } }
      } else if (any()) {
        pos += dir * dt * 2.6;
        if (pos >= N - 1) { pos = N - 1; dir = -1; } if (pos <= 0) { pos = 0; dir = 1; }
        var near = Math.round(pos);
        if (picked[near] && Math.abs(pos - near) < .06) { pos = near; picked[near] = false; playing = near; t0 = now; playing_len = tune(near); keys[near].classList.remove("on"); say(near === N - 1 ? "Playing D2. You paid for this." : "Playing " + keys[near].getAttribute("data-k") + "."); }
      }
      draw(now); if (playing > -1 || any()) raf = requestAnimationFrame(step);
    }
    var playing_len = 0;
    function done() {
      var got = order.join(", "); order = [];
      say(got ? "You chose " + got + ". It played them as the carriage reached them." : "Drop a coin.");
    }
    function go() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }
    coin.addEventListener("click", function () {
      if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
      if (ac && ac.state === "suspended") ac.resume();
      credits += 3; crEl.textContent = credits; say("Three plays for a quarter. Pick some.");
    });
    Array.prototype.forEach.call(keys, function (k, i) {
      k.addEventListener("click", function () {
        if (!credits) { say("Drop a coin first."); return; }
        if (picked[i] || playing === i) { say("Already chosen. It only remembers yes or no."); return; }
        if (!ac) { say("Drop a coin first."); return; }
        credits--; crEl.textContent = credits; picked[i] = true; counts[i]++; order.push(k.getAttribute("data-k")); k.classList.add("on");
        k.querySelector("i").textContent = counts[i]; go();
      });
    });
    draw(0);
  })();

  /* quiz */
  var qd = readJSON("quiz-data"), qz = $("quiz");
  if (qd && qz) {
    var score = 0, done = 0;
    qd.forEach(function (q, i) {
      var d = document.createElement("div"); d.className = "q";
      d.innerHTML = "<p><b>" + (i + 1) + ".</b> " + q.q.replace(/</g, "&lt;") + "</p>";
      q.options.forEach(function (o, j) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = o;
        b.addEventListener("click", function () {
          if (d.dataset.done) return; d.dataset.done = 1; done++;
          if (j === q.answer) { score++; b.classList.add("right"); } else { b.classList.add("wrong"); d.querySelectorAll("button")[q.answer].classList.add("right"); }
          var w = document.createElement("p"); w.className = "why";
          w.innerHTML = q.why.replace(/</g, "&lt;") + (q.section ? ' <a href="/' + q.section + '/">Read more</a>' : "") + (done === qd.length ? " <b>Score: " + score + " of " + qd.length + ".</b>" : "");
          d.appendChild(w);
        });
        d.appendChild(b);
      });
      qz.appendChild(d);
    });
  }

  /* search: built for people who can't name the thing. Loads its text on first use. */
  (function () {
    var q = $("fq"), out = $("fo"), wall = $("fn"), say = $("fs"), rnd = $("fr"), data = null, wait = null;
    if (!q) return;
    var STOP = {}; "a an the of in on at to is it its was were are be do does did and or that this there thing things what why how when who where which my i you they he she so with for from jukebox jukeboxes juke box machine machines song songs music record records bar some something one have has had like about because can".split(" ").forEach(function (w) { STOP[w] = 1; });
    function stem(w) { return w.replace(/'s$/, "").replace(/(ing|ed|es|s)$/, function (m) { return w.length - m.length > 2 ? "" : m; }); }
    function words(s) { return norm(s).replace(/[^a-z0-9']+/g, " ").trim().split(" ").filter(Boolean); }
    function load() {
      if (!wait) wait = fetch("/finds.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        d.forEach(function (x) { x.h = words(x.heading).map(stem); x.a = words(x.also).map(stem); x.t = words(x.text).map(stem); }); data = d; return d;
      }).catch(function (e) { wait = null; throw e; });
      return wait;
    }
    function hit(list, w) { var n = 0; for (var i = 0; i < list.length; i++) if (list[i] === w || (w.length > 3 && list[i].indexOf(w) === 0)) n++; return n; }
    function find(text) {
      var raw = words(text), ws = raw.filter(function (w) { return !STOP[w]; }); if (!ws.length) ws = raw; ws = ws.map(stem);
      if (!ws.length) return [];
      var df = ws.map(function (w) { return data.filter(function (x) { return hit(x.h, w) || hit(x.a, w) || hit(x.t, w); }).length; });
      return data.map(function (x) {
        var s = 0, got = 0;
        ws.forEach(function (w, i) { var v = 9 * Math.min(1, hit(x.h, w)) + 8 * Math.min(1, hit(x.a, w)) + Math.min(3, hit(x.t, w)); if (v) { got++; s += v * Math.log(1 + data.length / df[i]); } });
        return { x: x, s: s * Math.pow(got / ws.length, 1.5), ws: ws };
      }).filter(function (r) { return r.s > 0; }).sort(function (a, b) { return b.s - a.s; }).filter(function (r, i, l) { return i < 2 || r.s > l[0].s * 0.3; }).slice(0, 6);
    }
    window.jukeboxFind = function (t) { return load().then(function () { return find(t).map(function (r) { return { heading: r.x.heading, url: r.x.url }; }); }); };
    function snip(r) {
      var ss = r.x.text.match(/[^.?!]+[.?!]*/g) || [r.x.text], best = 0, top = -1;
      ss.forEach(function (t, i) { var ts = words(t).map(stem), n = r.ws.filter(function (w) { return hit(ts, w); }).length; if (n > top) { top = n; best = i; } });
      var t = ss.slice(best, best + 2).join("").trim(); return t.length > 190 ? t.slice(0, 187).replace(/\s\S*$/, "") + "..." : t;
    }
    function put(el, text, ws) { text.split(/(\s+)/).forEach(function (p) { var w = words(p).map(stem)[0]; if (w && ws.some(function (k) { return hit([w], k); })) { var m = document.createElement("mark"); m.textContent = p; el.appendChild(m); } else el.appendChild(document.createTextNode(p)); }); }
    function show() {
      var t = q.value.trim();
      if (!t) { out.hidden = true; wall.hidden = false; say.textContent = ""; return; }
      load().then(function () {
        if (q.value.trim() !== t) return;
        var rs = find(t); out.textContent = "";
        rs.forEach(function (r) { var li = document.createElement("li"), a = document.createElement("a"), b = document.createElement("b"), s = document.createElement("span"); a.href = r.x.url; b.textContent = r.x.heading; put(s, snip(r), r.ws); a.appendChild(b); a.appendChild(s); li.appendChild(a); out.appendChild(li); });
        if (!rs.length) { var li = document.createElement("li"); li.textContent = "Nothing matches that. Try one plain word for what you saw or heard."; li.style.padding = "1rem 0"; out.appendChild(li); }
        var l2 = document.createElement("li"), a2 = document.createElement("a"); a2.href = "https://deepdive.cold.fyi/#q-" + encodeURIComponent(t); a2.textContent = "Search every guide"; l2.appendChild(a2); out.appendChild(l2);
        out.hidden = false; wall.hidden = rs.length > 0; say.textContent = rs.length + " results";
      }).catch(function () { out.textContent = ""; var li = document.createElement("li"); li.textContent = "Search didn't load. Check your connection and type again."; li.style.padding = "1rem 0"; out.appendChild(li); out.hidden = false; });
    }
    q.addEventListener("input", show); q.addEventListener("focus", function () { load().catch(function () {}); });
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") { var a = out.querySelector("a"); if (a && !out.hidden) location.href = a.href; } });
    rnd.addEventListener("click", function () { load().then(function (d) { location.href = d[Math.floor(Math.random() * d.length)].url; }).catch(function () { location.href = "/odd/"; }); });
    function jump() { if (location.hash === "#find") setTimeout(function () { q.focus(); }, 60); } jump(); window.addEventListener("hashchange", jump);
    if (q.value) show();
  })();
})();
