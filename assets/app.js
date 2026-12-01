// NJ flood map, v2. Config in assets/config.js (written by scripts/build_site_v2.py).
(function () {
  "use strict";
  var S = window.SITE;
  var byId = {};
  var sel = document.getElementById("sel-map");
  var note = document.getElementById("note");
  S.scenarios.forEach(function (s) {
    byId[s.id] = s;
    var o = document.createElement("option");
    o.value = s.id; o.textContent = s.label; sel.appendChild(o);
  });

  // ── map ──
  var map = L.map("map", { zoomControl: false, minZoom: 6, maxZoom: 17, zoomSnap: 0.5,
    worldCopyJump: false, attributionControl: true, preferCanvas: false });
  L.control.zoom({ position: "topright" }).addTo(map);
  window.__map = map;
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
  ["basemap", "flood", "labels"].forEach(function (n, i) {
    var p = map.createPane(n);
    p.classList.add(n + "-pane");
    p.style.zIndex = 200 + i * 100;
  });
  L.tileLayer(S.basemap, { pane: "basemap", maxZoom: 17, maxNativeZoom: S.basemap_maxnative,
    attribution: S.basemap_attribution }).addTo(map);
  L.tileLayer(S.labels, { pane: "labels", maxZoom: 17, maxNativeZoom: S.basemap_maxnative }).addTo(map);
  map.attributionControl.addAttribution('Flood model: <a href="about.html">Rutgers</a>');

  var EMPTY = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  var FloodLayer = L.TileLayer.extend({
    initialize: function (s, index, url, pane) {
      this._index = index;
      L.TileLayer.prototype.initialize.call(this, url || s.tiles, { pane: pane || "flood", minZoom: 6, maxZoom: 17,
        maxNativeZoom: s.zmax, minNativeZoom: s.zmin, tileSize: 256, keepBuffer: 3, updateWhenZooming: false,
        bounds: L.latLngBounds([s.bounds[1], s.bounds[0]], [s.bounds[3], s.bounds[2]]) });
    },
    getTileUrl: function (c) {
      var z = this._getZoomForUrl(), zi = this._index[String(z)], col = zi && zi[String(c.x)];
      if (!col || col.indexOf(c.y) < 0) return EMPTY;
      return L.TileLayer.prototype.getTileUrl.call(this, c);
    }
  });

  var indexCache = {}, layers = {}, current = null, currentLayer = null, fadedLayers = {}, currentFaded = null;
  function getIndex(s) {
    if (!indexCache[s.id]) indexCache[s.id] = fetch(s.index).then(function (r) { return r.json(); });
    return indexCache[s.id];
  }
  // the FADED class (river / rain water above the sea's reach): its own tiles, its own pane, no glow
  var fadedPane = map.createPane("faded"); fadedPane.classList.add("faded-pane"); fadedPane.style.zIndex = 310;
  document.getElementById("legend-faded-text").textContent = S.faded.label;
  function showFaded(s) {
    document.getElementById("legend-faded").hidden = !s.faded_index;
    if (currentFaded) { map.removeLayer(currentFaded); currentFaded = null; }
    if (!s.faded_index) return;
    if (!indexCache[s.id + "-faded"]) indexCache[s.id + "-faded"] = fetch(s.faded_index).then(function (r) { return r.json(); });
    indexCache[s.id + "-faded"].then(function (idx) {
      if (current !== s) return;
      var lyr = fadedLayers[s.id] || (fadedLayers[s.id] = new FloodLayer(s, idx, s.faded_tiles, "faded"));
      if (currentFaded && currentFaded !== lyr) map.removeLayer(currentFaded);
      lyr.addTo(map); currentFaded = lyr;
    });
  }

  // ── legend: one segmented bar, the class edges as ticks (m, then ft) ──
  var bar = document.getElementById("legend-bar");
  S.colours.forEach(function (c) {
    var sp = document.createElement("span"); sp.style.background = c; sp.style.boxShadow = "0 0 8px " + c + "aa";
    bar.appendChild(sp);
  });
  function ticks(id, labels) {
    var el = document.getElementById(id);
    labels.forEach(function (t, i) {
      var sp = document.createElement("span"); sp.textContent = t; sp.style.left = (100 * i / S.colours.length) + "%";  // tick i = the LOWER edge of class i (5 equal segments)
      el.appendChild(sp);
    });
  }
  ticks("legend-m", S.ticks_m);
  ticks("legend-ft", S.ticks_ft);

  function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }

  function show(s) {
    current = s;
    note.textContent = "";
    document.getElementById("ground-line").textContent = s.ground_line;
    document.getElementById("sentence").textContent = s.sentence;
    var ul = document.getElementById("numbers"); ul.innerHTML = "";
    s.numbers.forEach(function (n) {
      var li = document.createElement("li");
      li.innerHTML = '<span class="num-value">' + esc(n.value) +
        (n.alt ? '<span class="num-alt">' + esc(n.alt) + "</span>" : "") + "</span>" +
        '<span class="num-text">' + esc(n.text) + "</span>";
      ul.appendChild(li);
    });
    getIndex(s).then(function (idx) {
      if (current !== s) return;
      var lyr = layers[s.id] || (layers[s.id] = new FloodLayer(s, idx));
      if (currentLayer && currentLayer !== lyr) map.removeLayer(currentLayer);
      if (!map.hasLayer(lyr)) lyr.addTo(map);
      currentLayer = lyr;
    });
    showFaded(s);
    try { history.replaceState(null, "", "#" + s.id); } catch (e) {}
    if (typeof syncValidation === "function") syncValidation();
  }

  sel.addEventListener("change", function () { show(byId[sel.value]); });
  window.addEventListener("hashchange", function () {
    var s = byId[(location.hash || "").slice(1)];
    if (s && s !== current) { sel.value = s.id; show(s); }
  });

  // start: #id in the URL (deep link), else the first map
  var start = byId[(location.hash || "").slice(1)] || S.scenarios[0];
  sel.value = start.id;

  var phone = window.matchMedia("(max-width: 759px)").matches;

  // ── checks against Sandy (Sandy 2012-bed map only): tide gauges with their series, high-water marks + scatter ──
  var V = S.validation, vData = null, gaugeLayer = null, hwmLayer = null, hwmDots = [];
  var layersEl = document.getElementById("layers");
  var tgG = document.getElementById("tg-gauges"), tgH = document.getElementById("tg-hwm");
  var drawer = document.getElementById("hwm-drawer");
  var hwmPane = map.createPane("hwm"); hwmPane.style.zIndex = 450;
  var NS = "http://www.w3.org/2000/svg";
  function on(btn) { return btn.getAttribute("aria-pressed") === "true"; }
  function fmtM(cm) { return (cm / 100).toFixed(2).replace("-", "−"); }
  function hwmColour(dcm) {
    var c = V.hwm_colours, k = Math.round((Math.max(-50, Math.min(50, dcm)) + 50) / 100 * (c.length - 1));
    return c[k];
  }
  function loadV() {
    if (!vData) vData = Promise.all([fetch(V.gauges).then(function (r) { return r.json(); }),
                                     fetch(V.hwm).then(function (r) { return r.json(); })]);
    return vData;
  }

  function gaugeSvg(G, g) {
    var W = 340, H = 180, ml = 34, mr = 8, mt = 8, mb = 22, pw = W - ml - mr, ph = H - mt - mb, n = G.n;
    var vals = [];
    [g.obs, g.model, g.nowaves].forEach(function (a) { a.forEach(function (v) { if (v !== null) vals.push(v); }); });
    var lo = Math.floor(Math.min.apply(null, vals) / 100), hi = Math.ceil(Math.max.apply(null, vals) / 100);
    if (hi - lo < 2) hi = lo + 2;
    function X(i) { return ml + pw * i / (n - 1); }
    function Y(c) { return mt + ph * (1 - (c / 100 - lo) / (hi - lo)); }
    function path(a) {
      var d = "", pen = false;
      for (var i = 0; i < a.length; i++) {
        if (a[i] === null) { pen = false; continue; }
        d += (pen ? "L" : "M") + X(i).toFixed(1) + " " + Y(a[i]).toFixed(1); pen = true;
      }
      return d;
    }
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Water level at this gauge, measured and modelled">';
    for (var m = lo; m <= hi; m++) {
      s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(m * 100) + '" y2="' + Y(m * 100) +
        '" stroke="rgba(135,144,176,.22)"/><text x="' + (ml - 5) + '" y="' + (Y(m * 100) + 4) + '" text-anchor="end">' +
        (m < 0 ? "−" + (-m) : m) + "</text>";
    }
    // local midnights (EDT = UTC - 4): 29 and 30 Oct
    var per_h = 60 / G.dt_min;
    [[28, "29 Oct"], [52, "30 Oct"]].forEach(function (t) {
      var x = X(t[0] * per_h);
      s += '<line x1="' + x + '" x2="' + x + '" y1="' + mt + '" y2="' + (H - mb) + '" stroke="rgba(135,144,176,.22)"/>' +
        '<text x="' + x + '" y="' + (H - 6) + '" text-anchor="middle">' + t[1] + "</text>";
    });
    s += '<text x="4" y="' + (mt + 8) + '">m</text>';
    s += '<path d="' + path(g.nowaves) + '" fill="none" stroke="#FE53BB" stroke-width="1.4" stroke-dasharray="4 3" opacity=".85"/>';
    s += '<path d="' + path(g.model) + '" fill="none" stroke="#08F7FE" stroke-width="2.2" style="filter:drop-shadow(0 0 3px rgba(8,247,254,.6))"/>';
    s += '<path d="' + path(g.obs) + '" fill="none" stroke="#ffffff" stroke-width="1.8"/>';
    return s + "</svg>";
  }

  function gaugePopup(G, g) {
    var err;
    if (g.err_m === null) err = "";
    else if (Math.abs(g.err_m) < 0.005) err = '<div class="gp-err">Peak: the model <b>matches</b> the measured peak</div>';
    else err = '<div class="gp-err">Peak: model <b>' + Math.abs(g.err_m).toFixed(2) + " m</b> (" +
      (Math.abs(g.err_m) / 0.3048).toFixed(1) + " ft) " + (g.err_m > 0 ? "higher" : "lower") + " than measured</div>";
    return '<div class="gp"><div class="gp-title">' + esc(g.name) + '</div><div class="gp-sub">' + esc(g.kind) +
      " &middot; m NAVD88 &middot; times EDT</div>" + err + (g.note ? '<div class="gp-note">' + esc(g.note) + "</div>" : "") +
      gaugeSvg(G, g) + '<div class="gp-key"><span><i style="border-color:#fff"></i>Measured</span>' +
      '<span><i style="border-color:#08F7FE"></i>Model</span><span><i style="border-color:#FE53BB;border-top-style:dashed"></i>Model, no waves</span></div></div>';
  }

  function buildGauges(G) {
    gaugeLayer = L.layerGroup();
    G.gauges.forEach(function (g) {
      var mk = L.marker([g.lat, g.lon], { icon: L.divIcon({ className: "gauge-pin", html: "<span></span>", iconSize: phone ? [10, 10] : [12, 12] }),
        title: g.name, keyboard: true, riseOnHover: true });
      mk.bindPopup(function () { return gaugePopup(G, g); },
        { maxWidth: phone ? Math.min(330, window.innerWidth - 40) : 370, minWidth: phone ? 240 : 330, autoPanPadding: [20, 80] });
      gaugeLayer.addLayer(mk);
    });
    window.__gauges = gaugeLayer;  // like window.__map: for checks and screenshots
  }

  function buildHwm(Hm) {
    hwmLayer = L.layerGroup();
    var st = V.hwm_stats;
    document.getElementById("hwm-stats").innerHTML = "<b>" + st.rmse_m.toFixed(2) + " m</b> typical difference (RMSE) &middot; <b>" +
      fmtM(st.bias_m * 100) + " m</b> average &middot; <b>" + st.n + "</b> marks, " + st.within_05_pct + " % within 0.5 m";
    var bar = document.getElementById("hwm-bar");
    V.hwm_colours.forEach(function (c) { var sp = document.createElement("span"); sp.style.background = c; bar.appendChild(sp); });
    // scatter: model vs measured, 1:1 line, +-0.5 m band
    var W = 272, Hh = 272, ml = 36, mr = 8, mt = 8, mb = 34, lo = 0.5, hi = 4.75, pw = W - ml - mr, ph = Hh - mt - mb;
    function X(m) { return ml + pw * (m - lo) / (hi - lo); }
    function Y(m) { return mt + ph * (1 - (m - lo) / (hi - lo)); }
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + Hh);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Model peak against measured high-water mark, metres NAVD88");
    var g0 = '<polygon points="' + [X(lo), Y(lo + .5), X(hi - .5), Y(hi), X(hi), Y(hi), X(hi), Y(hi - .5), X(lo + .5), Y(lo), X(lo), Y(lo)].join(" ") +
      '" fill="rgba(135,144,176,.16)"/><line x1="' + X(lo) + '" y1="' + Y(lo) + '" x2="' + X(hi) + '" y2="' + Y(hi) + '" stroke="rgba(232,236,248,.55)" stroke-width="1.2"/>';
    [1, 2, 3, 4].forEach(function (t) {
      g0 += '<text x="' + X(t) + '" y="' + (Hh - mb + 14) + '" text-anchor="middle">' + t + "</text>" +
        '<text x="' + (ml - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + t + "</text>";
    });
    g0 += '<rect x="' + ml + '" y="' + mt + '" width="' + pw + '" height="' + ph + '" fill="none" stroke="rgba(135,144,176,.45)"/>' +
      '<text x="' + (ml + pw / 2) + '" y="' + (Hh - 4) + '" text-anchor="middle">Measured (m NAVD88)</text>' +
      '<text transform="translate(11 ' + (mt + ph / 2) + ') rotate(-90)" text-anchor="middle">Model (m NAVD88)</text>';
    svg.innerHTML = g0;
    Hm.marks.forEach(function (r, i) {
      var id = r[0], obs = r[3], mod = r[4], lake = r[5], d = mod - obs, col = hwmColour(d);
      var cm = L.circleMarker([r[2], r[1]], { pane: "hwm", radius: 5.5, weight: lake ? 2.2 : 1, color: lake ? col : "#171d33",
        fillColor: col, fillOpacity: lake ? 0 : 0.95 });
      var txt = '<div class="gp"><div class="gp-title">High-water mark ' + esc(id) + '</div><div class="gp-sub">USGS, surveyed after Sandy &middot; m NAVD88</div>' +
        "Measured <b>" + fmtM(obs) + " m</b> &middot; model <b>" + fmtM(mod) + " m</b><div class=\"gp-err\">Model " +
        (Math.abs(d) < 1 ? "matches" : (Math.abs(d) / 100).toFixed(2) + " m " + (d > 0 ? "higher" : "lower")) + "</div>" +
        (lake ? '<div class="gp-note">At a lake the model cuts off from the sea.</div>' : "") + "</div>";
      cm.bindPopup(txt, { maxWidth: 280 });
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", X(obs / 100)); c.setAttribute("cy", Y(Math.max(lo, Math.min(hi, mod / 100))));
      c.setAttribute("r", 4.2);
      c.setAttribute("fill", lake ? "none" : col);
      c.setAttribute("stroke", lake ? col : "#171d33");
      c.setAttribute("stroke-width", lake ? 1.8 : 0.8);
      svg.appendChild(c);
      hwmDots.push(c);
      cm.on("popupopen", function () { hwmDots.forEach(function (x) { x.classList.remove("hwm-dot-sel"); });
        c.classList.add("hwm-dot-sel"); svg.appendChild(c); });
      hwmLayer.addLayer(cm);
    });
    document.getElementById("hwm-plot").appendChild(svg);
  }


  // ── the storm, hour by hour (Sandy 2012-bed map only): flood frames + the wind the model used ──
  var A = S.anim, nF = A.frames.length, kF = A.start, timer = null, animOn = false, overlay = null, preloaded = false;
  var animPane = map.createPane("anim"); animPane.classList.add("anim-pane"); animPane.style.zIndex = 305;
  var windPane = map.createPane("wind"); windPane.classList.add("wind-pane"); windPane.style.zIndex = 420;
  windPane.style.pointerEvents = "none";
  var playBtn = document.getElementById("anim-play"), playTxt = document.getElementById("anim-play-text");
  var playIco = document.getElementById("anim-ico"), exitBtn = document.getElementById("anim-exit");
  var tgW = document.getElementById("tg-wind"), slider = document.getElementById("anim-slider");
  var tLabel = document.getElementById("anim-time"), animRow = document.getElementById("anim-row");
  var windKey = document.getElementById("wind-key");
  slider.max = String(nF - 1);
  var windLayer = null, windCache = {}, velocityReady = null, windShownK = -1;
  var animBounds = L.latLngBounds(A.bounds[0], A.bounds[1]);
  function loadVelocity() {
    if (!velocityReady) velocityReady = new Promise(function (ok, bad) {
      var sc = document.createElement("script");
      sc.src = A.velocity_js; sc.integrity = A.velocity_sri; sc.crossOrigin = "anonymous"; sc.referrerPolicy = "no-referrer";
      sc.onload = ok; sc.onerror = bad; document.head.appendChild(sc);
    });
    return velocityReady;
  }
  function windData(k) {
    if (!windCache[k]) windCache[k] = fetch(A.wind[k]).then(function (r) { return r.json(); });
    return windCache[k];
  }
  function showWind(k) {
    if (!on(tgW) || !animOn) return;
    Promise.all([loadVelocity(), windData(k)]).then(function (r) {
      if (!on(tgW) || !animOn || k !== kF) return;
      if (!windLayer) {
        windLayer = L.velocityLayer({ displayValues: false, data: r[1], paneName: "wind", maxVelocity: A.wind_max,
          minVelocity: 0, velocityScale: 0.006, lineWidth: 1.1, particleAge: 70, particleMultiplier: 1 / 350,
          frameRate: 20, opacity: 0.85,
          colorScale: ["rgba(180,200,230,0.18)", "rgba(190,210,235,0.3)", "rgba(200,222,240,0.45)",
                       "rgba(205,235,245,0.6)", "rgba(170,240,250,0.75)", "rgba(110,245,252,0.85)", "rgba(8,247,254,0.95)"] });
        windLayer.addTo(map);
      } else if (windShownK !== k) {
        windLayer.setData(r[1]);
      }
      windShownK = k;
    }).catch(function () { note.textContent = "The wind layer could not load."; });
  }
  function hideWind() { if (windLayer) { map.removeLayer(windLayer); windLayer = null; windShownK = -1; } }
  function setFrame(k) {
    kF = k; slider.value = String(k); tLabel.textContent = A.labels[k];
    if (overlay) overlay.setUrl(A.frames[k]);
    // wind follows the hour, but not faster than every 3rd frame while playing (each update restarts the particles)
    if (on(tgW) && (!timer || k % 3 === 0)) showWind(k);
  }
  function enterAnim() {
    if (animOn) return;
    animOn = true;
    if (!preloaded) { A.frames.forEach(function (u) { var im = new Image(); im.src = u; }); preloaded = true; }
    overlay = L.imageOverlay(A.frames[kF], animBounds, { pane: "anim", interactive: false }).addTo(map);
    document.body.classList.add("anim-on");
    animRow.hidden = false; exitBtn.hidden = false;
    setFrame(kF);
  }
  function pause() {
    if (timer) { clearInterval(timer); timer = null; }
    playBtn.setAttribute("aria-pressed", "false"); playTxt.textContent = "Play the storm";
    playIco.setAttribute("d", "M3 1.5v9l7.5-4.5z");
    if (on(tgW)) showWind(kF);
  }
  function play() {
    enterAnim();
    if (timer) return;
    playBtn.setAttribute("aria-pressed", "true"); playTxt.textContent = "Pause";
    playIco.setAttribute("d", "M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z");
    timer = setInterval(function () { setFrame((kF + 1) % nF); }, A.ms);
  }
  function exitAnim() {
    pause();
    animOn = false;
    if (overlay) { map.removeLayer(overlay); overlay = null; }
    hideWind();
    tgW.setAttribute("aria-pressed", "false"); windKey.hidden = true;
    document.body.classList.remove("anim-on");
    animRow.hidden = true; exitBtn.hidden = true;
  }
  playBtn.addEventListener("click", function () { if (timer) pause(); else play(); });
  exitBtn.addEventListener("click", exitAnim);
  slider.addEventListener("input", function () {
    var v = +slider.value;  // read first: entering the animation re-sets the slider to the current frame
    kF = v; enterAnim(); pause(); setFrame(v);
  });
  tgW.addEventListener("click", function () {
    var w = !on(tgW);
    tgW.setAttribute("aria-pressed", w ? "true" : "false"); windKey.hidden = !w;
    if (w) { enterAnim(); showWind(kF); } else hideWind();
  });

  function placeDrawer() {  // phones: inside the bottom sheet; wider screens: docked under the map
    var host = phone ? document.getElementById("panel-body") : document.body;
    if (drawer.parentNode !== host) host.appendChild(drawer);
  }

  function syncValidation() {
    var here = current && current.id === V.scenario;
    layersEl.hidden = !here;
    if (!here) {
      exitAnim();
      if (gaugeLayer) map.removeLayer(gaugeLayer);
      if (hwmLayer) map.removeLayer(hwmLayer);
      drawer.hidden = true; document.body.classList.remove("drawer-open");
      map.invalidateSize();
      return;
    }
    loadV().then(function (d) {
      if (!gaugeLayer) buildGauges(d[0]);
      if (!hwmLayer) buildHwm(d[1]);
      if (!(current && current.id === V.scenario)) return;
      if (on(tgG)) gaugeLayer.addTo(map); else map.removeLayer(gaugeLayer);
      var h = on(tgH);
      if (h) hwmLayer.addTo(map); else map.removeLayer(hwmLayer);
      placeDrawer();
      drawer.hidden = !h;
      document.body.classList.toggle("drawer-open", h && !phone);
      map.invalidateSize();
    });
  }
  [tgG, tgH].forEach(function (b) {
    b.addEventListener("click", function () { b.setAttribute("aria-pressed", on(b) ? "false" : "true"); syncValidation(); });
  });
  document.getElementById("drawer-close").addEventListener("click", function () {
    tgH.setAttribute("aria-pressed", "false"); syncValidation();
  });

  var nj = L.latLngBounds([38.92, -75.55], [40.92, -73.9]);
  function fit() {
    var panel = document.getElementById("panel");
    var pad = phone ? { paddingTopLeft: [6, 136], paddingBottomRight: [6, panel.offsetHeight + 36] }
                    : { paddingTopLeft: [panel.offsetWidth + 30, 60], paddingBottomRight: [30, 20] };
    map.fitBounds(nj, pad);
  }
  show(start);
  fit();

  // bottom sheet: tap the handle to fold the details away
  var panel = document.getElementById("panel"), grab = document.getElementById("grab");
  grab.addEventListener("click", function () {
    var c = panel.classList.toggle("collapsed");
    grab.setAttribute("aria-expanded", c ? "false" : "true");
  });

  // locate me (stays in the browser; nothing is sent anywhere)
  var you = null;
  document.getElementById("locate").addEventListener("click", function () {
    map.locate({ setView: true, maxZoom: 14, enableHighAccuracy: false });
  });
  map.on("locationfound", function (ev) {
    if (you) map.removeLayer(you);
    you = L.marker(ev.latlng, { icon: L.divIcon({ className: "you-are-here", iconSize: [16, 16] }), keyboard: false,
      interactive: false }).addTo(map);
  });
  map.on("locationerror", function () { note.textContent = "Your location is not available."; });
})();
