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

   Stage 3: pop-ups. One map (the first by Order); published encounters are numbered pins and
   published landmarks are badges. A tap or click opens the stop, its session or the landmark.
   Route, tabs and editor mode come in later stages. */
(function () {
  'use strict';

  var Engine = window.SayariiTrackerEngine;
  var Icons = window.SayariiTrackerIcons;
  var Pop = window.SayariiTrackerPopup;
  var esc = Pop.esc;
  var VERSION = '0.3.0';
  var DEFAULT_GIDS = { maps: 1, sessions: 2, encounters: 3, landmarks: 4 };
  // Where the point of a pin sits inside its drawing (fractions of its width and height).
  var PIN_TIP = { x: 0.4565, y: 0.954 };
  var PIN_SIZE = 30, BADGE_SIZE = 34;

  var CSS = [
    '.sct-tracker{position:relative}',
    '.sct-tracker .sct-markers{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}',
    '.sct-mk{position:absolute;left:0;top:0;line-height:0;will-change:transform;pointer-events:auto;cursor:pointer;outline:none}',
    '.sct-mk svg{display:block;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.25));transition:transform .12s;transform-origin:50% 95%}',
    '.sct-mk-landmark svg{transform-origin:50% 50%}',
    '.sct-mk:hover svg,.sct-mk:focus-visible svg,.sct-mk.sct-active svg{transform:scale(1.18)}',
    '.sct-mk:focus-visible svg{filter:drop-shadow(0 0 0 #fff) drop-shadow(0 0 3px #2B2118)}',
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
    // Inside the map's own view, so a drag or wheel that starts on a marker still moves the map.
    this.map.view.appendChild(this.layer);
    this.map.view.addEventListener('pointerup', function (e) { self.tapEnd(e); });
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
    var self = this, el = document.createElement('div');
    el.className = 'sct-mk sct-mk-' + kind;
    el.innerHTML = svg;
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', label);
    el.title = label;
    var m = { el: el, kind: kind, row: row, anchor: anchor, w: 0, h: 0 };
    // A press that ends where it began (no drag) counts as a tap; see tapEnd.
    el.addEventListener('pointerdown', function (e) {
      self.tap = { m: m, id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now() };
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); self.openMarker(m); }
    });
    this.layer.appendChild(el);
    this.markers.push(m);
  };

  Tracker.prototype.tapEnd = function (e) {
    var t = this.tap;
    this.tap = null;
    if (!t || t.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > 6 || Date.now() - t.t > 700) return;
    this.openMarker(t.m);
  };

  Tracker.prototype.openMarker = function (m) {
    if (m.kind === 'landmark') this.showLandmark(m.row);
    else this.showStop(this.data.encounters.indexOf(m.row));
  };

  // ---------- Pop-ups ----------

  Tracker.prototype.sessionRow = function (n) {
    var s = this.data.sessions;
    for (var i = 0; i < s.length; i++) if (num(s[i].session) === num(n)) return s[i];
    return null;
  };
  Tracker.prototype.landmarkRow = function (id) {
    id = String(id || '').trim().toLowerCase();
    var l = this.data.landmarks;
    for (var i = 0; i < l.length; i++) if ((l[i].landmarkid || '').toLowerCase() === id) return l[i];
    return null;
  };
  Tracker.prototype.stopsOf = function (n) {
    return this.data.encounters.filter(function (e) { return num(e.session) === num(n); });
  };
  Tracker.prototype.sessionNumbers = function () {
    var seen = {}, out = [];
    this.data.sessions.concat(this.data.encounters).forEach(function (r) {
      var n = num(r.session);
      if (isFinite(n) && !seen[n]) { seen[n] = 1; out.push(n); }
    });
    return out.sort(function (a, b) { return a - b; });
  };

  Tracker.prototype.popup = function (content) {
    var self = this;
    var act = function (name, arg) {
      if (name === 'stop') self.showStop(+arg, true);
      else if (name === 'session') self.showSession(arg);
      else if (name === 'landmark') { var l = self.landmarkRow(arg); if (l) self.showLandmark(l); }
    };
    if (Pop.isOpen()) Pop.show(content);
    else Pop.open(content, act, function () { self.highlight(null); });
  };

  // Mark one marker as active (slightly larger) while its pop-up is open.
  Tracker.prototype.highlight = function (row) {
    for (var i = 0; i < this.markers.length; i++) this.markers[i].el.classList.toggle('sct-active', this.markers[i].row === row);
  };

  // Centre the map on a row (keeping the zoom) when it is on this map.
  Tracker.prototype.goTo = function (row) {
    if (!this.map || !this.map.ready || !this.mapRow) return;
    if ((row.mapid || '').toLowerCase() !== this.mapRow.mapid.toLowerCase()) return;
    var b = this.baseSize();
    this.map.setView({ zoom: this.map.current().zoom, px: num(row.x) / b.w, py: num(row.y) / b.h }, true);
  };

  function sessionLabel(n, srow) {
    var date = srow && srow.dateplayed ? ' \u00b7 ' + esc(Pop.fmtDate(srow.dateplayed)) : '';
    return 'Session ' + esc(n) + date;
  }

  function figure(url, caption) {
    var u = Pop.safeURL(url);
    if (!u) return '';
    return '<figure class="sct-fig"><img src="' + esc(u) + '" alt="' + esc(caption || '') + '" loading="lazy">' +
      (caption ? '<figcaption>' + esc(caption) + '</figcaption>' : '') + '</figure>';
  }

  Tracker.prototype.showStop = function (i, move) {
    var E = this.data.encounters, e = E[i];
    if (!e) return;
    var srow = this.sessionRow(e.session), h = '';
    h += '<p class="sct-kicker">' + sessionLabel(e.session, srow) + (e.stop ? ' \u00b7 Stop ' + esc(e.stop) : '') + '</p>';
    h += '<h2>' + esc(e.title || 'Untitled stop') + '</h2>';
    var chips = [e.encountertype, e.travelmode].filter(Boolean);
    if (chips.length) h += '<div class="sct-chips">' + chips.map(function (c) { return '<span class="sct-chip">' + esc(c) + '</span>'; }).join('') + '</div>';
    h += figure(e.imageurl, e.imagecaption);
    h += '<div class="sct-desc">' + Pop.richText(e.description) + '</div>';
    if (e.npcsmet) h += '<p class="sct-meta"><strong>NPCs met:</strong> ' + esc(e.npcsmet) + '</p>';
    var lm = e.linkedlandmark && this.landmarkRow(e.linkedlandmark);
    if (lm) h += '<p class="sct-meta"><strong>Place:</strong> <button type="button" class="sct-link" data-act="landmark" data-arg="' + esc(lm.landmarkid) + '">' + esc(lm.name || lm.landmarkid) + '</button></p>';
    h += '<p class="sct-meta"><button type="button" class="sct-link" data-act="session" data-arg="' + esc(e.session) + '">Session ' + esc(e.session) +
      (srow && srow.title ? ': ' + esc(srow.title) : '') + ' overview</button></p>';
    var foot = '<button type="button" class="sct-pbtn sct-ghost" data-act="stop" data-arg="' + (i - 1) + '"' + (i > 0 ? '' : ' disabled') + '>\u25c0 Previous stop</button>' +
      '<button type="button" class="sct-pbtn" data-act="stop" data-arg="' + (i + 1) + '"' + (i < E.length - 1 ? '' : ' disabled') + '>Next stop \u25b6</button>';
    this.popup({ body: h, foot: foot });
    this.highlight(e);
    if (move) this.goTo(e);
  };

  Tracker.prototype.showSession = function (n) {
    var srow = this.sessionRow(n) || { session: n }, stops = this.stopsOf(n), self = this, h = '';
    var banner = Pop.safeURL(srow.bannerimageurl);
    if (banner) h += '<img class="sct-banner" src="' + esc(banner) + '" alt="">';
    h += '<p class="sct-kicker">' + sessionLabel(n, srow) + '</p>';
    h += '<h2>' + esc(srow.title || 'Session ' + n) + '</h2>';
    if (srow.characterspresent) h += '<p class="sct-meta"><strong>Characters present:</strong> ' + esc(srow.characterspresent) + '</p>';
    var ov = Pop.safeURL(srow.overviewimageurl);
    h += '<div class="sct-overview sct-desc">' + (ov ? '<img class="sct-ov-img" src="' + esc(ov) + '" alt="" loading="lazy">' : '') + Pop.richText(srow.overview) + '</div>';
    var recap = Pop.safeURL(srow.recappagelink, false);
    if (recap) h += '<p><a href="' + esc(recap) + '" target="_blank" rel="noopener">Read the full recap</a></p>';
    if (stops.length) {
      h += '<h3>Stops</h3><ul class="sct-list">' + stops.map(function (e) {
        return '<li><button type="button" class="sct-link" data-act="stop" data-arg="' + self.data.encounters.indexOf(e) + '">' +
          esc(e.session + (e.stop ? '.' + e.stop : '')) + ' ' + esc(e.title || 'Untitled stop') + '</button></li>';
      }).join('') + '</ul>';
    }
    var nums = this.sessionNumbers(), k = nums.indexOf(num(n));
    var foot = '<button type="button" class="sct-pbtn sct-ghost" data-act="session" data-arg="' + (k > 0 ? nums[k - 1] : '') + '"' + (k > 0 ? '' : ' disabled') + '>\u25c0 Previous session</button>' +
      '<button type="button" class="sct-pbtn" data-act="session" data-arg="' + (k >= 0 && k < nums.length - 1 ? nums[k + 1] : '') + '"' + (k >= 0 && k < nums.length - 1 ? '' : ' disabled') + '>Next session \u25b6</button>';
    this.popup({ body: h, foot: foot });
    this.highlight(null);
  };

  Tracker.prototype.showLandmark = function (l) {
    var h = '<div class="sct-lm-head">' + Icons.landmarkBadge(l.type, { status: l.status, size: 44 }) + '<h2>' + esc(l.name || l.landmarkid || 'Landmark') + '</h2></div>';
    var meta = [l.type, l.status && l.status !== 'Active' ? l.status : ''].filter(Boolean);
    if (meta.length) h += '<div class="sct-chips">' + meta.map(function (c) { return '<span class="sct-chip">' + esc(c) + '</span>'; }).join('') + '</div>';
    h += figure(l.imageurl, '');
    h += '<div class="sct-desc">' + Pop.richText(l.description) + '</div>';
    var fv = l.firstvisitedsession;
    if (fv && isFinite(num(fv))) h += '<p class="sct-meta">First visited in <button type="button" class="sct-link" data-act="session" data-arg="' + esc(num(fv)) + '">Session ' + esc(num(fv)) + '</button></p>';
    var site = Pop.safeURL(l.sitepagelink);
    if (site) h += '<p><a href="' + esc(site) + '" target="_blank" rel="noopener">Read more about ' + esc(l.name || 'this place') + '</a></p>';
    this.popup({ body: h, foot: '' });
    this.highlight(l);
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
