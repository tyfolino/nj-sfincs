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
    initialize: function (s, index) {
      this._index = index;
      L.TileLayer.prototype.initialize.call(this, s.tiles, { pane: "flood", minZoom: 6, maxZoom: 17,
        maxNativeZoom: s.zmax, minNativeZoom: s.zmin, tileSize: 256, keepBuffer: 3, updateWhenZooming: false,
        bounds: L.latLngBounds([s.bounds[1], s.bounds[0]], [s.bounds[3], s.bounds[2]]) });
    },
    getTileUrl: function (c) {
      var z = this._getZoomForUrl(), zi = this._index[String(z)], col = zi && zi[String(c.x)];
      if (!col || col.indexOf(c.y) < 0) return EMPTY;
      return L.TileLayer.prototype.getTileUrl.call(this, c);
    }
  });

  var indexCache = {}, layers = {}, current = null, currentLayer = null;
  function getIndex(s) {
    if (!indexCache[s.id]) indexCache[s.id] = fetch(s.index).then(function (r) { return r.json(); });
    return indexCache[s.id];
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
    try { history.replaceState(null, "", "#" + s.id); } catch (e) {}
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
