/* Sayarii Campaign Tracker: reads the published Google Sheet and draws the campaign on the map.

   Page code:
     <div class="sayarii-tracker"
          data-tracker="campaign"
          data-sheet="https://docs.google.com/spreadsheets/d/e/…/pub"   (the sheet's "Publish to web" link)
          data-height="640px"></div>

   Optional:
     data-gids="maps:1, sessions:2, encounters:3, landmarks:4"   tab numbers, if they ever change
     data-maps-csv / data-sessions-csv / data-encounters-csv / data-landmarks-csv
                                         full CSV addresses, used instead of data-sheet (demo and testing)
     data-map="world"                    which map to open first (default: Order 1 in the Maps tab)
     data-src="…"                        a plain map with no sheet (stage 1 behaviour)

   Stage 2: data and markers. One map (the first by Order); every published encounter on it
   becomes a numbered pin, every published landmark a badge. Clicks, route, tabs and editor
   mode come in later stages. */
(function () {
  'use strict';

  var Engine = window.SayariiTrackerEngine;
  var Icons = window.SayariiTrackerIcons;
  var VERSION = '0.2.0';
  var DEFAULT_GIDS = { maps: 1, sessions: 2, encounters: 3, landmarks: 4 };
  // Where the point of a pin sits inside its drawing (fractions of its width and height).
  var PIN_TIP = { x: 0.4565, y: 0.954 };
  var PIN_SIZE = 30, BADGE_SIZE = 34;

  var CSS = [
    '.sct-tracker{position:relative}',
    '.sct-tracker .sct-markers{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}',
    '.sct-mk{position:absolute;left:0;top:0;line-height:0;will-change:transform}',
    '.sct-mk svg{display:block;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.25))}',
    '.sct-notice{position:absolute;left:10px;bottom:10px;max-width:70%;background:rgba(29,26,22,.88);color:#fff6e4;font:13px/1.4 system-ui,sans-serif;padding:8px 10px;border-radius:6px;z-index:3}'
  ].join('');

  function injectCSS() {
    if (document.getElementById('sct-tracker-css')) return;
    var s = document.createElement('style');
    s.id = 'sct-tracker-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // ---------- CSV ----------

  // Full CSV parser: quoted fields, doubled quotes, commas and line breaks inside quotes.
  function parseCSV(text) {
    var rows = [], row = [], field = '', i = 0, q = false, c;
    text = text.replace(/^\ufeff/, '');
    while (i < text.length) {
      c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
          q = false; i++; continue;
        }
        field += c; i++; continue;
      }
      if (c === '"') { q = true; i++; continue; }
      if (c === ',') { row.push(field); field = ''; i++; continue; }
      if (c === '\r') { i++; continue; }
      if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
      field += c; i++;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  // Column names are matched loosely ("Session #", "session", "SESSION #" all become "session"),
  // so a form's Timestamp column or a changed column order makes no difference.
  function key(h) { return String(h).toLowerCase().replace(/[^a-z0-9]/g, ''); }

  function toObjects(rows) {
    if (!rows.length) return [];
    var keys = rows[0].map(key), out = [];
    for (var r = 1; r < rows.length; r++) {
      var o = {}, any = false;
      for (var c = 0; c < keys.length; c++) {
        var v = (rows[r][c] || '').trim();
        if (keys[c]) o[keys[c]] = v;
        if (v) any = true;
      }
      if (any) out.push(o);
    }
    return out;
  }

  function published(o) { return /^(yes|y|true|x|1)$/i.test(o.publish || ''); }
  function num(v) { var n = parseFloat(String(v || '').replace(/,/g, '')); return isFinite(n) ? n : NaN; }

  function fetchCSV(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' for ' + url);
      return r.text();
    }).then(function (t) { return toObjects(parseCSV(t)); });
  }

  // ---------- Tracker ----------

  function Tracker(el) {
    this.el = el;
    var d = el.dataset;
    this.id = d.tracker || el.id || 'tracker';
    el.classList.add('sct-tracker');
    el.innerHTML = '';
    this.mapEl = document.createElement('div');
    el.appendChild(this.mapEl);
    this.markers = [];

    var urls = this.sources();
    if (urls) this.loadSheet(urls);
    else this.buildMap(null);   // no sheet: a plain map from data-src
  }

  // The four CSV addresses, from data-sheet (+ tab numbers) or the per-tab overrides.
  Tracker.prototype.sources = function () {
    var d = this.el.dataset, gids = {}, k;
    for (k in DEFAULT_GIDS) gids[k] = DEFAULT_GIDS[k];
    (d.gids || '').split(',').forEach(function (p) {
      var m = /^\s*(\w+)\s*[:=]\s*(\d+)\s*$/.exec(p);
      if (m && m[1].toLowerCase() in gids) gids[m[1].toLowerCase()] = +m[2];
    });
    var base = (d.sheet || '').trim();
    if (base) base = base.replace(/\?.*$/, '').replace(/\/pub(html)?$/, '/pub');
    var out = {}, any = false;
    for (k in gids) {
      var own = d[k + 'Csv'];
      out[k] = own || (base ? base + '?gid=' + gids[k] + '&single=true&output=csv' : null);
      if (out[k]) any = true;
    }
    return any ? out : null;
  };

  Tracker.prototype.loadSheet = function (urls) {
    var self = this, names = ['maps', 'sessions', 'encounters', 'landmarks'];
    this.notice('Loading campaign\u2026');
    Promise.all(names.map(function (n) {
      return urls[n] ? fetchCSV(urls[n]).catch(function (e) { self.failed = (self.failed || []).concat(n); console.warn('Sayarii Campaign Tracker:', e); return []; }) : Promise.resolve([]);
    })).then(function (res) {
      self.data = { maps: res[0], sessions: res[1].filter(published), encounters: res[2].filter(published), landmarks: res[3].filter(published) };
      self.notice(self.failed ? 'Could not read: ' + self.failed.join(', ') + '. Check the sheet is published to the web.' : '');
      self.prepare();
      self.buildMap(self.pickMap());
    });
  };

  // Work out the latest session and sort the stops.
  Tracker.prototype.prepare = function () {
    var D = this.data, latest = -Infinity;
    D.sessions.forEach(function (s) { var n = num(s.session); if (n > latest) latest = n; });
    D.encounters.forEach(function (e) { var n = num(e.session); if (n > latest) latest = n; });
    this.latest = latest;
    D.encounters.sort(function (a, b) { return (num(a.session) - num(b.session)) || (num(a.stop) - num(b.stop)); });
  };

  // The map to show: data-map, else the lowest Order, else the first row.
  Tracker.prototype.pickMap = function () {
    var maps = this.data.maps.filter(function (m) { return m.mapid; });
    if (!maps.length) return null;
    var want = (this.el.dataset.map || '').toLowerCase();
    if (want) for (var i = 0; i < maps.length; i++) if (maps[i].mapid.toLowerCase() === want) return maps[i];
    return maps.slice().sort(function (a, b) { return (num(a.order) || 999) - (num(b.order) || 999); })[0];
  };

  Tracker.prototype.buildMap = function (row) {
    var self = this, d = this.el.dataset, m = this.mapEl.dataset;
    // Page settings first, then the Maps row (which wins for the image and grid).
    ['src', 'srcMobile', 'height', 'width', 'maxZoom', 'maxZoomTouch', 'zoom', 'center',
      'grid', 'gridShow', 'gridInset', 'gridOffset', 'setup', 'alt'].forEach(function (k) {
      if (d[k] !== undefined) m[k] = d[k];
    });
    if (!m.height) m.height = '640px';
    this.mapRow = row;
    if (row) {
      if (row.imageurl) m.src = row.imageurl;
      if (row.mobileimageurl) m.srcMobile = row.mobileimageurl;
      var g = (row.gridsize || '').trim();
      if (/^\d+$/.test(g)) g = g + 'x' + g;
      if (g) m.grid = g;
      if (row.gridinset) m.gridInset = row.gridinset;
      if (row.gridoffset) m.gridOffset = row.gridoffset;
      m.alt = row.tablabel || row.mapid;
    }
    if (!m.src && row) this.notice('The Maps tab has no Image URL for "' + row.mapid + '".');
    this.map = new Engine.MapEngine(this.mapEl);
    this.layer = document.createElement('div');
    this.layer.className = 'sct-markers';
    this.mapEl.insertBefore(this.layer, this.mapEl.querySelector('.sct-ctrl'));
    if (this.notEl) this.mapEl.appendChild(this.notEl);
    this.map.afterDraw = function () { self.position(); };
    if (row) this.buildMarkers(row);
  };

  // Image size the X and Y columns are measured on: the Maps tab's width and height,
  // or (if blank) the image that is loaded.
  Tracker.prototype.baseSize = function () {
    var r = this.mapRow || {}, w = num(r.imagewidthpx), h = num(r.imageheightpx);
    return { w: w > 0 ? w : this.map.nw, h: h > 0 ? h : this.map.nh };
  };

  Tracker.prototype.buildMarkers = function (row) {
    var self = this, id = row.mapid.toLowerCase(), D = this.data;
    this.layer.innerHTML = '';
    this.markers = [];
    function onThisMap(o) { return (o.mapid || '').toLowerCase() === id && isFinite(num(o.x)) && isFinite(num(o.y)); }

    D.landmarks.filter(onThisMap).forEach(function (l) {
      self.addMarker('landmark', l, Icons.landmarkBadge(l.type, { status: l.status, size: BADGE_SIZE }),
        { x: 0.5, y: 0.5 }, l.name || l.type);
    });
    // Earlier sessions first, so the latest pins sit on top.
    D.encounters.filter(onThisMap).forEach(function (e) {
      var latest = num(e.session) === self.latest;
      var label = e.session + (e.stop ? '.' + e.stop : '');
      self.addMarker('stop', e, Icons.sessionPin(label, { state: latest ? 'latest' : 'past', size: PIN_SIZE }),
        PIN_TIP, 'Session ' + label + (e.title ? ': ' + e.title : ''));
    });
    this.position();
  };

  Tracker.prototype.addMarker = function (kind, row, svg, anchor, label) {
    var el = document.createElement('div');
    el.className = 'sct-mk sct-mk-' + kind;
    el.innerHTML = svg;
    el.setAttribute('aria-label', label);
    this.layer.appendChild(el);
    this.markers.push({ el: el, row: row, anchor: anchor, w: 0, h: 0 });
  };

  // Move every marker to its spot for the current view. Runs after each frame the map draws.
  Tracker.prototype.position = function () {
    var map = this.map;
    if (!map || !map.ready || !this.layer) return;
    var b = this.baseSize();
    if (!(b.w > 0 && b.h > 0)) return;
    var vw = this.mapEl.clientWidth, vh = this.mapEl.clientHeight;
    for (var i = 0; i < this.markers.length; i++) {
      var m = this.markers[i];
      if (!m.w) { m.w = m.el.offsetWidth; m.h = m.el.offsetHeight; }
      var p = map.toScreen(num(m.row.x) / b.w, num(m.row.y) / b.h);
      var x = p.x - m.anchor.x * m.w, y = p.y - m.anchor.y * m.h;
      var off = x > vw + 50 || y > vh + 50 || x + m.w < -50 || y + m.h < -50;
      m.el.style.display = off ? 'none' : '';
      if (!off) m.el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    }
  };

  Tracker.prototype.notice = function (text) {
    if (!this.notEl) {
      this.notEl = document.createElement('div');
      this.notEl.className = 'sct-notice';
      this.mapEl.appendChild(this.notEl);
    }
    this.notEl.textContent = text;
    this.notEl.style.display = text ? '' : 'none';
  };

  function init() {
    Engine.injectCSS();
    injectCSS();
    var els = document.querySelectorAll('.sayarii-tracker:not([data-sct-ready])');
    for (var i = 0; i < els.length; i++) {
      els[i].setAttribute('data-sct-ready', '1');
      els[i]._sayariiTracker = new Tracker(els[i]);
    }
  }

  window.SayariiTracker = { version: VERSION, init: init, icons: Icons, parseCSV: parseCSV };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
