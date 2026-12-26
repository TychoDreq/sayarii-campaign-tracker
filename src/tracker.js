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

     data-list="false"                   hide the session list
     data-campaign="kusahaulika"         show one campaign: its sessions and stops, plus maps and
                                         landmarks whose Campaign is that ID or blank (shared)

   Editor mode: on when the page also holds (normally in an HTML block only administrators can see)
     <div class="sayarii-tracker-admin" hidden data-tracker="campaign"></div>
   The editor bar then shows the map's Start zoom / Start center to copy, a click on the map shows its
   Map ID, X and Y with Copy and + Stop / + Landmark, markers show their X and Y on hover, and
   unpublished rows show as faded drafts. Stops, landmarks and session details collect into a
   brief to paste into a chat with Claude, who writes the rows into the sheet.

   Stage 5: map tabs. Every row of the Maps tab is a tab (two or more show a tab bar); each opens at its
   home view: its Start zoom / Start center, or the whole map. Published stops are numbered pins joined by a dashed route, collapsing per session when
   crowded; where the route moves to another map a "Continues on" / "From" link switches tabs.
   Landmarks are badges whose pop-ups can open detail maps. Each map has a Key. Editor mode comes later. */
(function () {
  'use strict';

  var Engine = window.SayariiTrackerEngine;
  var Icons = window.SayariiTrackerIcons;
  var Pop = window.SayariiTrackerPopup;
  var esc = Pop.esc;
  var VERSION = '17.0.0';
  var DEFAULT_GIDS = { maps: 1, sessions: 2, encounters: 3, landmarks: 4 };
  // Where the point of a pin sits inside its drawing (fractions of its width and height).
  var PIN_TIP = { x: 0.4565, y: 0.954 };
  var PIN_SIZE = 30, BADGE_SIZE = 34;
  // World-set markers are sized by rank. A landmark's Size column overrides this.
  var TYPE_SIZE = { 'Capital': 36, 'Major City': 30, 'Floating City': 30, 'Large Settlement': 27, 'Excavation City': 25, 'Ruins': 26, 'Town': 23, 'Village': 19, 'Island': 24 };
  // Places show by level: 1 signposts, 2 landmarks, 3 everyday places. See "Levels of detail".
  var SIGNPOSTS = { 'Region': 1, 'Capital': 1, 'Major City': 1, 'Floating City': 1 };
  var ROOM_PX = 22;        // pins closer than this on screen are touching
  var PLATES_ONLY = 1.3;   // a map with several signposts shows nothing else until zoomed in this far
  var IN_VIEW_PX = 90;     // pins are drawn this far beyond the edge, so panning stays smooth
  var KEEP_MINUTES = 5;    // how long a visitor's browser reuses its copy of the sheet
  var SIZE_WORDS = { 'x-small': 0.6, 'small': 0.8, 'normal': 1, 'medium': 1, 'large': 1.3, 'x-large': 1.6 };
  // A session's stops collapse into one pin when they would sit closer than this on screen.
  var CLUSTER_PX = 56;
  var HIDE_ALL = '<button type="button" class="sct-hideall" data-act="hideall" title="Close this window and hide every marker">Hide all \u2715</button>';
  var COLORS = Icons.COLORS;
  // Route dash pattern by the travel mode of the stop the segment leads to.
  // Older names (Sand-ship, Sea ship, River boat, Cadence airship) still draw, as their nearest match.
  var DASHES = {
    'on foot': [6, 6], 'mounted': [12, 5, 2, 5], 'caravan': [12, 5, 2, 5, 2, 5],
    'ship/boat - water': [18, 9], 'ship/boat - sand': [26, 5], 'airship': [2, 7], 'portal': [1, 10],
    'sea ship': [18, 9], 'river boat': [18, 9], 'sand-ship': [26, 5], 'cadence airship': [2, 7]
  };
  var DEFAULT_DASH = [10, 7];

  var CSS = [
    '.sct-tracker{position:relative;display:flex;flex-direction:column;gap:12px}',
    '.sct-tracker.sct-wide{flex-direction:row;align-items:stretch}',
    '.sct-main{position:relative;flex:1 1 auto;min-width:0;display:flex;flex-direction:column}',
    '.sct-main>.sct-root{width:100%!important}',
    '.sct-tabs{display:flex;gap:4px;padding:0 8px;position:relative;z-index:1;margin-bottom:-1px;overflow-x:auto;scrollbar-width:none}',
    '.sct-tabs::-webkit-scrollbar{display:none}',
    '.sct-tabs:empty{display:none}',
    '.sct-tab{flex:none;white-space:nowrap;border:0;background:#E3D0A8;color:#2B2118;font:600 14px/1.2 system-ui,sans-serif;padding:9px 16px 8px;border-radius:8px 8px 0 0;cursor:pointer;box-shadow:inset 0 -1px 0 rgba(43,33,24,.15)}',
    '.sct-tab:hover{background:#EAD9B6}',
    '.sct-tab.sct-on{background:#1d1a16;color:#F4E8CC;box-shadow:none}',
    '.sct-main.sct-has-tabs>.sct-root{border-top-left-radius:0}',
    '.sct-trail{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;margin:0 0 8px;font:600 14px/1.5 system-ui,sans-serif;color:#2B2118}',
    '.sct-trail:empty{display:none}',
    '.sct-head{display:flex;align-items:flex-start;gap:10px}',
    '.sct-head .sct-trail{flex:1 1 auto;min-width:0}',
    '.sct-showall{display:none;flex:none;margin:-3px 14px 6px auto;border:1px solid rgba(43,33,24,.3);background:#2B2118;color:#F4E8CC;font:600 12px/1 system-ui,sans-serif;padding:6px 10px;border-radius:5px;cursor:pointer}',
    '.sct-showall:hover{background:#4A3B2C}',
    '.sct-cleared .sct-showall{display:block}',
    '.sct-wide .sct-trail:empty+.sct-showall{margin-top:2px}',
    '.sct-wide .sct-has-tabs .sct-trail:empty+.sct-showall{position:absolute;right:0;top:0;z-index:2}',
    '.sct-tracker .sct-trail a,.sct-trail button{color:#8E2A17;text-decoration:underline;text-underline-offset:2px;background:none;border:0;padding:0;font:inherit;cursor:pointer}',
    '.sct-tracker .sct-trail a:hover,.sct-trail button:hover{color:#5E1A0D}',
    '.sct-trail i{font-style:normal;color:#7A6A58}',
    '.sct-side-top h3{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.sct-list-panel .sct-hideall{flex:none;border:1px solid rgba(43,33,24,.3);background:#fffaf0;color:#2B2118;font:600 12px/1 system-ui,sans-serif;padding:6px 9px;border-radius:5px;cursor:pointer}',
    '.sct-list-panel .sct-hideall:hover{background:#fff}',
    '.sct-showside{display:none;left:10px;bottom:10px}',
    '.sct-cleared .sct-showside{display:block}',
    '.sct-cleared .sct-mapbar,.sct-cleared .sct-key{display:none!important}',
    '.sct-admin .sct-showside{bottom:auto;top:10px;left:auto;right:56px}',
    '.sct-routelink{display:inline-flex;align-items:center;gap:6px;font:700 12px system-ui,sans-serif;color:#F4E8CC;background:#2B2118;border:2px solid #F4E8CC;border-radius:14px;padding:4px 10px 4px 8px;box-shadow:0 1px 3px rgba(0,0,0,.35);white-space:nowrap}',
    '.sct-mk-link:hover .sct-routelink,.sct-mk-link:focus-visible .sct-routelink{background:#4A3B2C}',
    '.sct-onmap{position:absolute;z-index:2;border:0;border-radius:6px;background:rgba(255,250,240,.92);color:#2b2118;font:600 13px system-ui,sans-serif;padding:8px 12px;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.35)}',
    '.sct-onmap:hover{background:#fff}',
    '.sct-back{left:10px;top:10px}',
    '.sct-keybtn{left:10px;bottom:10px}',
    '.sct-mapbar{position:absolute;left:10px;bottom:10px;right:60px;z-index:2;display:flex;gap:6px;align-items:center;overflow-x:auto;scrollbar-width:none;pointer-events:none}',
    '.sct-mapbar::-webkit-scrollbar{display:none}',
    '.sct-mapbar .sct-onmap{position:static;flex:none;pointer-events:auto}',
    '.sct-layerbtn{display:flex;align-items:center;gap:6px}',
    '.sct-layerbtn i{display:inline-block;width:14px;height:14px;border-radius:3px;border:2px solid #2b2118;box-sizing:border-box;background:#2b2118;box-shadow:inset 0 0 0 2px #fffaf0}',
    '.sct-layerbtn[aria-pressed=false]{opacity:.7}',
    '.sct-layerbtn[aria-pressed=false] i{background:transparent;box-shadow:none}',
    '.sct-key-row.sct-tog{cursor:pointer;border-radius:4px;padding:1px 3px;margin:1px -3px}',
    '.sct-key-row.sct-tog:hover{background:rgba(43,33,24,.08)}',
    '.sct-key-row.sct-off{opacity:.38}',
    '.sct-key-row.sct-off span{text-decoration:line-through}',
    '.sct-key p{margin:6px 0 0;font-size:11px;color:#7A6A58}',
    '.sct-admin .sct-mapbar{bottom:auto;top:10px;left:auto;right:56px;justify-content:flex-end}',
    '.sct-key{position:absolute;left:10px;bottom:52px;z-index:2;background:rgba(244,232,204,.97);color:#2B2118;border-radius:8px;padding:10px 12px;font:13px/1.3 system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.35);max-height:calc(100% - 70px);overflow-y:auto;min-width:180px}',
    '.sct-key h4{margin:0 0 6px;font:700 12px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#7A6A58}',
    '.sct-key h4+div{margin-bottom:8px}',
    '.sct-key-row{display:flex;align-items:center;gap:8px;margin:3px 0}',
    '.sct-key-row svg{flex:none}',
    '.sct-admin .sct-key{bottom:auto;top:52px;left:auto;right:56px}',
    '.sct-mk.sct-draft svg,.sct-mk.sct-brief svg{opacity:.55}',
    '.sct-mk.sct-brief{outline:2px dashed rgba(200,54,31,.9);outline-offset:2px;border-radius:50%}',
    '.sct-draftnote{display:inline-block;font:700 11px system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;background:#C8361F;color:#fff;border-radius:4px;padding:2px 8px;margin:0 0 8px}',
    '.sct-edbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;background:#2B2118;color:#F4E8CC;font:13px/1.3 system-ui,sans-serif;padding:8px 10px;border-radius:8px;margin-bottom:8px}',
    '.sct-edbar span{flex:1 1 auto;color:#d8c9a8}',
    '.sct-ed-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;flex:1 1 100%}',
    '.sct-edbar .sct-setup{position:static;flex:1 1 100%;background:none;padding:0;border-radius:0;gap:6px 10px}',
    '.sct-edbar .sct-setup>span:first-child{flex:0 1 auto;font-variant-numeric:tabular-nums}',
    '.sct-edbar .sct-setup code{display:none}',
    '.sct-edbar button{border:0;border-radius:5px;background:#4A3B2C;color:#F4E8CC;font:600 13px system-ui,sans-serif;padding:6px 12px;cursor:pointer}',
    '.sct-edbar .sct-ed-main{background:#f3d9a4;color:#2B2118}',
    '.sct-pick-box .sct-pick-add{background:#C8361F;color:#fff}',
    '.sct-form .sct-f{display:block;margin:0 0 10px;flex:1 1 0;min-width:0}',
    '.sct-form .sct-f>span{display:block;font:600 12px system-ui,sans-serif;color:#5C4E40;margin:0 0 4px}',
    '.sct-form input:not([type=checkbox]),.sct-form select,.sct-form textarea{width:100%;box-sizing:border-box;font:15px/1.4 system-ui,sans-serif;color:#2B2118;background:#fffaf0;border:1px solid rgba(43,33,24,.3);border-radius:6px;padding:7px 9px}',
    '.sct-form textarea{resize:vertical}',
    '.sct-form .sct-row{display:flex;gap:12px;flex-wrap:wrap}',
    '.sct-check{display:flex;align-items:center;gap:6px;font:14px system-ui,sans-serif;margin:2px 14px 6px 0}',
    '.sct-checks{display:flex;flex-wrap:wrap}',
    '.sct-pop .sct-brief-text{width:100%;box-sizing:border-box;font:12.5px/1.45 ui-monospace,Menlo,Consolas,monospace!important;background:#fffaf0;border:1px solid rgba(43,33,24,.3);border-radius:6px;padding:8px;margin-top:8px}',
    '.sct-pick{position:absolute;left:0;top:0;z-index:3;pointer-events:none}',
    '.sct-pick-dot{position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;border:2px solid #fff;background:#C8361F;box-shadow:0 0 0 1px #2B2118}',
    '.sct-pick-box{position:absolute;left:12px;top:-16px;pointer-events:auto;background:rgba(29,26,22,.93);color:#fff6e4;font:13px/1.4 system-ui,sans-serif;padding:8px 10px;border-radius:6px;width:max-content;box-sizing:border-box;box-shadow:0 2px 8px rgba(0,0,0,.4);display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}',
    '.sct-pick-box code{font:12px ui-monospace,Menlo,Consolas,monospace;color:#f3d9a4}',
    '.sct-pick-box button{border:0;border-radius:4px;background:#f3d9a4;color:#2b2118;font:600 12px system-ui,sans-serif;padding:5px 10px;cursor:pointer}',
    '.sct-pick-box .sct-pick-x{background:transparent;color:#fff6e4;padding:2px 4px;font-size:15px}',
    '.sct-list-panel{background:#F4E8CC;color:#2B2118;border-radius:8px;overflow-y:auto;max-height:360px;font-size:15px;line-height:1.4;box-shadow:inset 0 0 0 1px rgba(43,33,24,.12)}',
    '.sct-wide .sct-list-panel{flex:0 0 290px;max-height:none;align-self:flex-start;overscroll-behavior:contain}',
    '.sct-side-top{position:sticky;top:0;z-index:1;background:#F4E8CC;border-bottom:1px solid rgba(43,33,24,.12)}',
    '.sct-side-top h3{position:static;border-bottom:0}',
    '.sct-list-panel h3{margin:0;padding:12px 14px 8px;font-size:17px;color:inherit;position:sticky;top:0;background:#F4E8CC;z-index:1;border-bottom:1px solid rgba(43,33,24,.12)}',
    '.sct-ses{border-bottom:1px solid rgba(43,33,24,.1)}',
    '.sct-ses-head{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;background:none;border:0;padding:10px 14px;cursor:pointer;color:inherit;font:inherit}',
    '.sct-ses-head:hover,.sct-ses.sct-open .sct-ses-head{background:rgba(43,33,24,.06)}',
    '.sct-dot{flex:none;width:12px;height:12px;border-radius:50%;margin-top:4px;box-shadow:0 0 0 2px #F4E8CC,0 0 0 3px rgba(43,33,24,.25)}',
    '.sct-ses-t{display:block;font-weight:700}',
    '.sct-ses-m{display:block;font:12px/1.4 system-ui,sans-serif;color:#6E6152;margin-top:2px}',
    '.sct-ses-body{display:none;padding:0 14px 10px 36px}',
    '.sct-ses.sct-open .sct-ses-body{display:block}',
    '.sct-ses-body button{display:block;background:none;border:0;padding:3px 0;color:#8E2A17;text-decoration:underline;font:inherit;font-size:14px;cursor:pointer;text-align:left}',
    '.sct-ses-body .sct-ov{font-weight:700;margin-bottom:2px}',
    '.sct-lay-search{display:block;width:calc(100% - 28px);box-sizing:border-box;margin:10px 14px 6px;font:14px system-ui,sans-serif;color:#2B2118;background:#fffaf0;border:1px solid rgba(43,33,24,.3);border-radius:6px;padding:7px 9px}',
    '.sct-lay{border-bottom:1px solid rgba(43,33,24,.1)}',
    '.sct-lay-head{display:flex;align-items:center;gap:8px;padding:6px 10px 6px 14px}',
    '.sct-lay-tog{flex:1;display:flex;align-items:center;gap:10px;background:none;border:0;padding:4px 0;cursor:pointer;color:inherit;font:inherit;text-align:left;min-width:0}',
    '.sct-lay-tog i{flex:none;width:18px;height:18px;border-radius:4px;border:2px solid #2B2118;box-sizing:border-box;background:#2B2118;box-shadow:inset 0 0 0 3px #F4E8CC}',
    '.sct-lay-tog[aria-pressed=false] i{background:transparent;box-shadow:none}',
    '.sct-lay-tog[aria-pressed=false] .sct-lay-n{opacity:.55}',
    '.sct-lay-n{font-weight:700}',
    '.sct-lay-c{font:12px system-ui,sans-serif;color:#6E6152;margin-left:auto;padding-left:6px}',
    '.sct-lay-exp{flex:none;background:none;border:0;cursor:pointer;color:#5C4E40;font-size:13px;padding:6px 8px;border-radius:4px;transition:transform .15s}',
    '.sct-lay-exp:hover{background:rgba(43,33,24,.08)}',
    '.sct-lay.sct-open .sct-lay-exp{transform:rotate(90deg)}',
    '.sct-lay-body{display:none;padding:0 10px 8px 14px}',
    '.sct-lay.sct-open .sct-lay-body{display:block}',
    '.sct-lay-body button{display:flex;align-items:center;gap:8px;width:100%;background:none;border:0;padding:4px 4px;cursor:pointer;color:inherit;font:14px/1.3 system-ui,sans-serif;text-align:left;border-radius:4px}',
    '.sct-lay-body button:hover{background:rgba(43,33,24,.07)}',
    '.sct-lay-body button svg{flex:none}',
    '.sct-lay-body small{display:block;color:#6E6152;font-size:12px}',
    '.sct-lay-none{padding:8px 14px;font:13px system-ui,sans-serif;color:#6E6152}',
    '.sct-tracker .sct-markers{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}',
    '.sct-mk{position:absolute;left:0;top:0;line-height:0;will-change:transform;pointer-events:auto;cursor:pointer;outline:none}',
    '.sct-mk svg{display:block;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.25));transition:transform .12s;transform-origin:50% 95%}',
    '.sct-mk-landmark svg,.sct-mk-group svg{transform-origin:50% 50%}',
    '.sct-places{position:absolute;inset:0;pointer-events:none}',
    '.sct-lv1{z-index:3}', '.sct-lv2{z-index:2}', '.sct-lv3{z-index:1}',
    '.sct-more{position:absolute;right:10px;bottom:10px;z-index:2;pointer-events:none;background:rgba(43,33,24,.85);color:#F4E8CC;font:600 12px/1.3 system-ui,sans-serif;padding:6px 10px;border-radius:14px}',
    '.sct-more:empty{display:none}',
    '.sct-lay-more{padding:4px 4px 2px;font:12px system-ui,sans-serif;color:#6E6152}',
    '.sct-mk:hover svg,.sct-mk:focus-visible svg,.sct-mk.sct-active svg{transform:scale(1.18)}',
    '.sct-mk:focus-visible svg{filter:drop-shadow(0 0 0 #fff) drop-shadow(0 0 3px #2B2118)}',
    '.sct-plate{display:inline-block;font-family:Georgia,serif;font-weight:700;line-height:1;letter-spacing:.12em;text-transform:uppercase;color:#F4E8CC;background:rgba(30,90,110,.92);border:1.5px solid #F4E8CC;border-radius:4px;padding:.5em .8em;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.4);transition:transform .12s}',
    '.sct-mk:hover .sct-plate,.sct-mk:focus-visible .sct-plate,.sct-mk.sct-active .sct-plate{transform:scale(1.08)}',
    '.sct-mk[data-name]:hover::after,.sct-mk[data-name]:focus-visible::after{content:attr(data-name);position:absolute;left:50%;top:100%;margin-top:4px;transform:translateX(-50%);white-space:nowrap;background:rgba(43,33,24,.9);color:#F4E8CC;font:600 12px/1.3 system-ui,sans-serif;padding:3px 8px;border-radius:4px;pointer-events:none;z-index:5}',
    '.sct-mk[data-name]:hover,.sct-mk[data-name]:focus-visible{z-index:4}', '.sct-mk.sct-active{z-index:4}',
    '.sct-notice{position:absolute;left:10px;top:52px;max-width:70%;background:rgba(29,26,22,.88);color:#fff6e4;font:13px/1.4 system-ui,sans-serif;padding:8px 10px;border-radius:6px;z-index:3}'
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
      if (q) {
        var e = text.indexOf('"', i);
        if (e < 0) { field += text.slice(i); break; }
        field += text.slice(i, e);
        if (text[e + 1] === '"') { field += '"'; i = e + 2; continue; }
        q = false; i = e + 1; continue;
      }
      c = text[i];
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
  // A number from a cell (commas allowed). Zero is a real value (Session 0), so only blank means none.
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : NaN; }

  // Google sends each tab whole, so a visitor's browser keeps its copy for a few minutes and the next
  // map opens without downloading the list again. fresh (editor mode) and a page reload always
  // fetch; if the sheet can't be reached, an older copy is used.
  function fetchCSV(url, fresh) {
    var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'reload') fresh = true;
    var store = window.caches && caches.open ? caches.open('sayarii-tracker').catch(function () { return null; }) : Promise.resolve(null);
    function table(t) { return toObjects(parseCSV(t)); }
    return store.then(function (box) {
      return (box ? box.match(url).catch(function () { return null; }) : Promise.resolve(null)).then(function (kept) {
        var age = kept ? Date.now() - (+kept.headers.get('x-kept') || 0) : Infinity;
        if (kept && !fresh && age >= 0 && age < KEEP_MINUTES * 60000) return kept.text().then(table);
        return fetch(url, { cache: 'no-store' }).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status + ' for ' + url);
          return r.text();
        }).then(function (t) {
          if (box) box.put(url, new Response(t, { headers: { 'x-kept': String(Date.now()) } })).catch(function () { /* no room: fetch next time */ });
          return table(t);
        }, function (e) {
          if (kept) return kept.text().then(table);
          throw e;
        });
      });
    });
  }

  // ---------- Tracker ----------

  function Tracker(el) {
    this.el = el;
    var d = el.dataset;
    this.id = d.tracker || el.id || 'tracker';
    el.classList.add('sct-tracker');
    el.innerHTML = '';
    this.main = document.createElement('div');
    this.main.className = 'sct-main';
    this.tabsEl = document.createElement('div');
    this.tabsEl.className = 'sct-tabs';
    this.tabsEl.setAttribute('role', 'tablist');
    this.trailEl = document.createElement('nav');
    this.trailEl.className = 'sct-trail';
    this.trailEl.setAttribute('aria-label', 'Map trail');
    // The row above the map: the trail and, while everything is hidden, Show all at the right-hand
    // end, where the side window's Hide all was.
    this.headEl = document.createElement('div');
    this.headEl.className = 'sct-head';
    this.headEl.appendChild(this.trailEl);
    var showAll = document.createElement('button'), me = this;
    showAll.type = 'button'; showAll.className = 'sct-showall'; showAll.textContent = 'Show all';
    showAll.title = 'Bring back the markers and the side window';
    showAll.addEventListener('click', function () { me.setCleared(false); });
    this.headEl.appendChild(showAll);
    this.main.appendChild(this.headEl);
    this.main.appendChild(this.tabsEl);
    el.appendChild(this.main);
    this.views = {};
    this.markers = [];
    this.admin = this.findAdmin();
    if (this.admin) el.classList.add('sct-admin');
    // Side-by-side list when the tracker is wide enough, list underneath when it is not.
    // In the side-by-side layout the list is exactly as tall as the map column and scrolls inside
    // itself, so opening sessions or layers never makes the page longer.
    var self = this, wide = function () {
      var isWide = el.clientWidth >= 820;
      el.classList.toggle('sct-wide', isWide);
      if (self.listEl) self.listEl.style.height = isWide ? self.main.offsetHeight + 'px' : '';
    };
    this.fitSide = wide;
    wide();
    if (window.ResizeObserver) { var ro = new ResizeObserver(wide); ro.observe(el); ro.observe(this.main); }
    else window.addEventListener('resize', wide);

    var urls = this.sources();
    if (urls) this.loadSheet(urls);
    else this.buildMap(null);   // no sheet: a plain map from data-src
  }

  // Editor mode: an admin marker for this tracker (same data-tracker) or for every tracker (none given).
  Tracker.prototype.findAdmin = function () {
    var all = document.querySelectorAll('.sayarii-tracker-admin');
    for (var i = 0; i < all.length; i++) {
      var t = all[i].getAttribute('data-tracker');
      if (!t || t === this.id) return all[i];
    }
    return null;
  };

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
      return urls[n] ? fetchCSV(urls[n], !!self.admin).catch(function (e) { self.failed = (self.failed || []).concat(n); console.warn('Sayarii Campaign Tracker:', e); return []; }) : Promise.resolve([]);
    })).then(function (res) {
      // Campaign: sessions and stops must name it; maps and landmarks may name it or be blank (shared).
      var camp = self.campaign = (self.el.dataset.campaign || '').trim().toLowerCase();
      function inCamp(shared) {
        return function (o) { var c = (o.campaign || '').trim().toLowerCase(); return !camp || c === camp || (shared && !c); };
      }
      // Published rows for visitors; in editor mode unpublished rows come too, marked as drafts.
      function keep(o) { o._draft = !published(o); return !o._draft || !!self.admin; }
      var maps = res[0].filter(inCamp(true));
      self.allMaps = res[0];   // every map, any campaign: the trail climbs across pages
      self.data = { maps: maps, sessions: res[1].filter(inCamp(false)).filter(keep),
        encounters: res[2].filter(inCamp(false)).filter(keep), landmarks: res[3].filter(inCamp(true)).concat(linkedLandmarks(maps, res[3])).filter(keep) };
      self.notice(self.failed ? 'Could not read: ' + self.failed.join(', ') + '. Check the sheet is published to the web.' : '');
      self.prepare();
      if (self.admin) self.briefLoad();
      self.buildMap(self.pickMap());
      self.renderTabs();
      self.renderTrail();
      if (self.admin) self.renderEdBar();
      if (self.el.dataset.list !== 'false') self.buildList();
    });
  };

  // Markers from: a map can show the landmarks of other maps (a city showing its districts' places), so
  // each place keeps one row in the sheet. The Maps tab's "Markers from" cell lists the source maps,
  // separated by semicolons: map ID, X,Y where that map's top left corner falls on this one, scale
  // (pixels here per pixel there). When they show is worked out from the room on screen (see Levels of
  // detail). A place listed on two source maps (same name, same spot) appears once.
  function linkedLandmarks(maps, all) {
    var out = [];
    maps.forEach(function (row) {
      var added = {};
      String(row.markersfrom || '').split(';').forEach(function (part) {
        var t = part.trim().split(/[\s,]+/), src = (t[0] || '').toLowerCase(), ox = num(t[1]), oy = num(t[2]), k = num(t[3]);
        if (!src || !isFinite(ox) || !isFinite(oy) || !(k > 0)) {
          if (part.trim()) console.warn('Sayarii Campaign Tracker: Markers from not understood:', part.trim());
          return;
        }
        all.forEach(function (l) {
          if (mapKey(l) !== src || !isFinite(num(l.x)) || !isFinite(num(l.y))) return;
          var c = {}, f, name = String(l.name || '').toLowerCase().replace(/\s*\(.*$/, '').trim();
          for (f in l) c[f] = l[f];
          c.mapid = row.mapid; c.x = String(Math.round(ox + num(l.x) * k)); c.y = String(Math.round(oy + num(l.y) * k));
          c.showfromzoom = ''; c._linked = true;
          if (name && (added[name] || []).some(function (o) { return Math.hypot(num(o.x) - num(c.x), num(o.y) - num(c.y)) < 150; })) return;
          (added[name] = added[name] || []).push(c);
          out.push(c);
        });
      });
    });
    return out;
  }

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
    if (want && this.mapById(want)) return this.mapById(want);
    return this.mapList()[0];
  };

  // Every map row, in Order; a page's data-maps (map IDs, comma-separated) limits which become tabs.
  Tracker.prototype.mapList = function () {
    var only = String(this.el.dataset.maps || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    return this.data.maps.filter(function (m) { return m.mapid && (!only.length || only.indexOf(mapKey(m)) >= 0); })
      .sort(function (a, b) { return (num(a.order) || 999) - (num(b.order) || 999); });
  };
  Tracker.prototype.mapById = function (id) {
    id = String(id || '').trim().toLowerCase();
    var maps = this.data ? this.data.maps : [];
    for (var i = 0; i < maps.length; i++) if ((maps[i].mapid || '').toLowerCase() === id) return maps[i];
    return null;
  };
  Tracker.prototype.mapLabel = function (id) {
    var r = this.mapById(id);
    return r ? (r.tablabel || r.mapid) : id;
  };
  function mapKey(o) { return String(o && o.mapid || '').trim().toLowerCase(); }

  // Make a built map the active one (the tracker's functions work on the active map).
  Tracker.prototype.use = function (v) {
    this.cur = v; this.mapEl = v.mapEl; this.mapRow = v.row; this.map = v.map;
    this.layer = v.layer; this.markers = v.markers; this.groups = v.groups;
  };

  // Show another map tab, building it the first time. focus: rows to zoom to once it is shown.
  Tracker.prototype.switchMap = function (id, focus) {
    var row = this.mapById(id);
    if (!row) return false;
    var key = mapKey(row), v = this.views[key];
    if (this.cur && this.cur !== v) this.cur.mapEl.style.display = 'none';
    if (v) {
      v.mapEl.style.display = ''; this.use(v); v.map.resize();
      if (v.dirty) { v.dirty = false; this.buildMarkers(v.row); }
    }
    else v = this.buildMap(row);
    this.renderTabs();
    this.renderTrail();
    this.placeSetup();
    this.renderSide();
    if (focus && focus.length) {
      if (v.map.ready && v.map.placed) this.zoomTo(focus); else v.focus = focus;
    } else {
      // A tab opens at its home view (the whole map), not wherever it was left.
      v.map.saved = null;
      if (v.map.ready && v.map.placed) v.map.goHome(false);
    }
    return true;
  };

  Tracker.prototype.renderTabs = function () {
    var self = this, maps = this.data ? this.mapList() : [];
    this.tabsEl.innerHTML = '';
    this.main.classList.toggle('sct-has-tabs', maps.length > 1);
    if (maps.length < 2) return;
    maps.forEach(function (r) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sct-tab' + (self.mapRow && mapKey(r) === mapKey(self.mapRow) ? ' sct-on' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', b.className.indexOf('sct-on') > 0 ? 'true' : 'false');
      b.textContent = r.tablabel || r.mapid;
      b.addEventListener('click', function () { self.switchMap(r.mapid); });
      self.tabsEl.appendChild(b);
    });
  };

  // ---------- Trail and links between pages ----------
  // The trail above a map leads back up: Known World > Bara Kusini > Kathira > Chuo Kikuu. It follows the
  // Maps tab's Parent map column, across campaigns; each step links to that map's Site page link, or
  // switches tabs when the map belongs to this page.

  // The page number in a permanent address (index.php?cID=440), or ''.
  function pageNo(url) { var m = /[?&]cID=(\d+)/.exec(String(url || '')); return m ? m[1] : ''; }
  function isThisPage(url) { var n = pageNo(url); return !!n && String(window.CCM_CID || pageNo(location.search)) === n; }
  function sameSite(url) { try { return new URL(url, location.href).host === location.host; } catch (e) { return false; } }

  Tracker.prototype.trail = function () {
    var all = this.allMaps || [], row = this.mapRow, out = [], seen = {};
    function find(id) {
      id = String(id || '').trim().toLowerCase();
      return id ? all.filter(function (m) { return mapKey(m) === id; })[0] : null;
    }
    // A map with no parent of its own (a painted map, or the world map zoomed in on a region's page)
    // takes the place of the map this page belongs to.
    if (row && !find(row.parentmap)) row = all.filter(function (m) { return isThisPage(m.sitepagelink); })[0] || row;
    while (row && !seen[mapKey(row)]) { seen[mapKey(row)] = 1; out.unshift(row); row = find(row.parentmap); }
    return out;
  };

  Tracker.prototype.renderTrail = function () {
    var self = this, steps = this.trail(), box = this.trailEl;
    box.innerHTML = '';
    if (steps.length < 2) return;
    steps.forEach(function (r, i) {
      var text = r.trailname || shortName(r.tablabel || r.mapid), url = Pop.safeURL(r.sitepagelink), el;
      if (i) { el = document.createElement('i'); el.textContent = '\u203a'; el.setAttribute('aria-hidden', 'true'); box.appendChild(el); }
      if (i === steps.length - 1) { el = document.createElement('span'); el.setAttribute('aria-current', 'page'); }
      else if ((!url || isThisPage(url)) && self.mapById(r.mapid)) { el = document.createElement('button'); el.type = 'button'; el.addEventListener('click', function () { self.switchMap(r.mapid); }); }
      else if (url) { el = document.createElement('a'); el.href = url; }
      else el = document.createElement('span');
      el.textContent = text;
      if (r.tablabel && r.tablabel !== text) el.title = r.tablabel;
      box.appendChild(el);
    });
  };

  // ---------- Hide all: a clear map ----------
  // Closes the side window and hides every marker and route on all of this tracker's maps. The layer
  // switches are left as they were, so showing them again restores the same view. It lasts for the visit
  // to the page only: the next map a visitor opens shows its markers.
  Tracker.prototype.setCleared = function (on) {
    this.cleared = !!on;
    this.el.classList.toggle('sct-cleared', this.cleared);
    this.renderSide();
    if (this.fitSide) this.fitSide();
    if (this.map) { this.map.resize(); if (this.map.draw) this.map.draw(); else this.position(); }
    var b = this.cur && this.cur.mapEl.querySelector(on ? '.sct-showside' : '.sct-hidebtn');
    if (b) b.focus({ preventScroll: true });
  };

  Tracker.prototype.buildMap = function (row) {
    var self = this, d = this.el.dataset, mapEl = document.createElement('div'), m = mapEl.dataset;
    // Page settings first, then the Maps row (which wins for the image and grid).
    ['src', 'srcMobile', 'height', 'width', 'maxZoom', 'maxZoomTouch', 'zoom', 'center',
      'grid', 'gridShow', 'gridInset', 'gridOffset', 'setup', 'alt'].forEach(function (k) {
      if (d[k] !== undefined) m[k] = d[k];
    });
    if (!m.height) m.height = '640px';
    if (this.admin) m.setup = 'true';
    if (row) {
      // The page's data-src is only a fallback for the first map; other maps use their own rows.
      if (this.cur) { delete m.src; delete m.srcMobile; delete m.zoom; delete m.center; }
      if (row.imageurl) m.src = row.imageurl;
      if (row.mobileimageurl) m.srcMobile = row.mobileimageurl;
      var g = (row.gridsize || '').trim();
      if (/^\d+$/.test(g)) g = g + 'x' + g;
      if (g) m.grid = g;
      if (row.gridinset) m.gridInset = row.gridinset;
      if (row.gridoffset) m.gridOffset = row.gridoffset;
      // Starting view and zoom limit, as the map viewer's data-zoom / data-center / data-max-zoom.
      // The page's own data-zoom / data-center win for the map it opens with, so one map can be
      // embedded on several pages, each with its own view.
      var first = !this.cur && (!d.map || d.map.toLowerCase() === mapKey(row));
      if (row.startzoom && !(first && d.zoom)) m.zoom = row.startzoom;
      if (row.startcenter && !(first && d.center)) m.center = row.startcenter.replace(/\s*%/g, '');
      if (row.maxzoom) m.maxZoom = row.maxzoom;
      m.alt = row.tablabel || row.mapid;
    }
    this.main.appendChild(mapEl);
    var v = { row: row, mapEl: mapEl, markers: [], groups: [] };
    this.views[row ? mapKey(row) : '_'] = v;
    v.map = new Engine.MapEngine(mapEl);
    v.layer = document.createElement('div');
    v.layer.className = 'sct-markers';
    // Inside the map's own view, so a drag or wheel that starts on a marker still moves the map.
    v.map.view.appendChild(v.layer);
    v.map.view.addEventListener('pointerup', function (e) { self.tapEnd(e); });
    this.use(v);
    if (this.admin) this.editorSetup(v);
    if (this.notEl) mapEl.appendChild(this.notEl);
    if (!m.src && row) this.notice('The Maps tab has no Image URL for "' + row.mapid + '".');
    v.map.afterDraw = function (ctx) {
      if (self.cur !== v) return;
      self.drawRoute(ctx);
      self.position();
      if (v.pick) self.placePick(v);
      if (v.focus) { var f = v.focus; v.focus = null; self.zoomTo(f); }
    };
    if (row) { this.layerSetup(v); this.buildMarkers(row); this.mapButtons(v); }
    return v;
  };

  // Buttons on the map: "Back to [parent map]" and the Key.
  Tracker.prototype.mapButtons = function (v) {
    var self = this, row = v.row;
    function button(cls, text, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sct-onmap ' + cls; b.textContent = text;
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
      v.mapEl.appendChild(b);
      return b;
    }
    if (row.parentmap && this.mapById(row.parentmap)) {
      button('sct-back', '\u25c0 ' + this.mapLabel(row.parentmap), function () { self.switchMap(row.parentmap); });
    }
    var key = this.keyPanel(v), layers = this.layerList(v);
    var side = this.el.dataset.list !== 'false' && layers.length > 0;
    if (side) button('sct-showside', 'Show all', function () { self.setCleared(false); });
    if (!key && layers.length < 2 && !side) return;
    var bar = document.createElement('div');
    bar.className = 'sct-mapbar';
    bar.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    v.mapEl.appendChild(bar);
    if (key) {
      var btn = button('sct-keybtn', 'Key', function () {
        var open = key.style.display === 'none';
        key.style.display = open ? '' : 'none';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      bar.appendChild(btn);
      btn.setAttribute('aria-expanded', 'false');
      key.style.display = 'none';
      v.mapEl.appendChild(key);
    }
    if (side) {
      var hide = button('sct-hidebtn', 'Hide all', function () { self.setCleared(true); });
      hide.title = 'Clear the map: hide every marker and close the side window';
      bar.appendChild(hide);
    }
    // One switch per layer when there is more than one: Sessions, then the Landmarks tab's layers.
    if (layers.length > 1 && !(this.isAnnotated(v.row) && this.el.dataset.list !== 'false')) {
      layers.forEach(function (name) {
        var b = button('sct-layerbtn', '', function () {
          v.off[name] = !v.off[name];
          self.layersChanged(v);
        });
        b.innerHTML = '<i></i>' + esc(name);
        b.dataset.layer = name;
        b.title = 'Show or hide ' + name;
        bar.appendChild(b);
      });
    }
    this.syncLayerUI(v);
  };

  // ---------- Layers ----------
  // Each landmark belongs to the layer named in the Landmarks tab's Layer column (blank = Landmarks);
  // session stops and the route are the Sessions layer. A visitor can switch layers, and single
  // landmark types in the Key, on and off; the Maps tab's Hidden layers column sets what starts off.

  function layerOf(l) { return String(l.layer || '').trim() || 'Landmarks'; }
  // Size multiplier from a Size cell: a word (small, large...) or a number such as 1.5.
  function sizeFactor(v) {
    var t = String(v == null ? '' : v).trim().toLowerCase();
    if (!t) return 1;
    if (SIZE_WORDS[t]) return SIZE_WORDS[t];
    var n = parseFloat(t);
    return isFinite(n) && n > 0 ? Math.min(n, 4) : 1;
  }
  // A landmark's own Show from zoom cell, if it has one.
  function ownZoom(l) { var z = num(l.showfromzoom); return isFinite(z) ? z : null; }
  function levelOf(l) {
    if (SIGNPOSTS[l.type]) return l._linked ? 2 : 1;   // another map's signpost is a landmark here
    if (l.type === 'Village') return 3;
    if (Icons.GLYPHS[l.type] && Icons.GLYPHS[l.type].set === 'world') return 2;
    return layerOf(l) === 'Landmarks' ? 2 : 3;
  }
  // A place name without its English gloss, for name plates: "Hazina Dada (the Rich Sisters)" -> "Hazina Dada".
  function shortName(n) { return String(n || '').replace(/\s*\(.*\)\s*$/, '').trim() || String(n || ''); }

  Tracker.prototype.layerList = function (v) {
    var id = mapKey(v.row), D = this.data, out = [], seen = {};
    if (D.encounters.some(function (e) { return mapKey(e) === id; })) { out.push('Sessions'); seen.sessions = 1; }
    D.landmarks.forEach(function (l) {
      if (mapKey(l) !== id) return;
      var n = layerOf(l);
      if (!seen[n.toLowerCase()]) { seen[n.toLowerCase()] = 1; out.push(n); }
    });
    return out;
  };

  Tracker.prototype.layerStoreKey = function (v) { return 'sct-layers-' + (this.el.getAttribute('data-tracker') || '') + '-' + mapKey(v.row); };

  Tracker.prototype.layerSetup = function (v) {
    v.off = {}; v.offTypes = {};
    var names = this.layerList(v);
    function match(n) { for (var i = 0; i < names.length; i++) if (names[i].toLowerCase() === n.toLowerCase()) return names[i]; return null; }
    String(v.row.hiddenlayers || '').split(',').forEach(function (n) { n = match(n.trim()); if (n) v.off[n] = true; });
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(this.layerStoreKey(v)) || 'null'); } catch (e) { saved = null; }
    if (saved && saved.off) { v.off = saved.off; v.offTypes = saved.offTypes || {}; }
  };

  Tracker.prototype.layersChanged = function (v) {
    try { localStorage.setItem(this.layerStoreKey(v), JSON.stringify({ off: v.off, offTypes: v.offTypes })); } catch (e) { /* storage unavailable */ }
    v.plan = null;
    this.syncLayerUI(v);
    if (this.cur === v && this.map) { this.map.draw ? this.map.draw() : this.position(); }
  };

  Tracker.prototype.syncLayerUI = function (v) {
    Array.prototype.forEach.call(v.mapEl.querySelectorAll('.sct-layerbtn'), function (b) {
      b.setAttribute('aria-pressed', v.off[b.dataset.layer] ? 'false' : 'true');
    });
    if (this.listEl && this.cur === v) Array.prototype.forEach.call(this.listEl.querySelectorAll('.sct-lay-tog'), function (b) {
      b.setAttribute('aria-pressed', v.off[b.dataset.layer] ? 'false' : 'true');
    });
    Array.prototype.forEach.call(v.mapEl.querySelectorAll('.sct-key-row[data-type]'), function (r) {
      var off = !!v.offTypes[r.dataset.type];
      r.classList.toggle('sct-off', off);
      r.setAttribute('aria-pressed', off ? 'false' : 'true');
    });
  };

  // Whether a marker is switched off by its layer or type.
  Tracker.prototype.isOff = function (m) {
    var v = this.cur;
    if (!v || !v.off) return false;
    if (this.cleared && m.kind !== 'briefstop' && m.kind !== 'brieflm') return true;
    if (m.kind === 'landmark') return !!(v.off[layerOf(m.row)] || v.offTypes[m.row.type]);
    if (m.kind === 'stop' || m.kind === 'cluster' || m.kind === 'link') return !!v.off.Sessions;
    return false;
  };

  // The Key: session colours, the route's travel modes and the landmark types on this map.
  Tracker.prototype.keyPanel = function (v) {
    var id = mapKey(v.row), D = this.data, h = '', seen = {};
    var stops = D.encounters.filter(function (e) { return mapKey(e) === id; });
    var lms = D.landmarks.filter(function (l) { return mapKey(l) === id; });
    if (!stops.length && !lms.length) return null;
    function row(svg, text) { return '<div class="sct-key-row">' + svg + '<span>' + esc(text) + '</span></div>'; }
    if (stops.length) {
      h += '<h4>Sessions</h4><div>' + row(Icons.sessionPin('', { state: 'latest', size: 16 }), 'Latest session') +
        row(Icons.sessionPin('', { state: 'past', size: 16 }), 'Earlier sessions') + '</div>';
      var modes = [];
      stops.forEach(function (e) { var t = (e.travelmode || '').trim(); if (t && !seen['m' + t.toLowerCase()]) { seen['m' + t.toLowerCase()] = 1; modes.push(t); } });
      if (modes.length) {
        h += '<h4>Route</h4><div>' + modes.map(function (t) {
          var dash = (DASHES[t.toLowerCase()] || DEFAULT_DASH).join(' ');
          return row('<svg width="34" height="10" viewBox="0 0 34 10"><path d="M2 5H32" stroke="' + COLORS.past + '" stroke-width="3" stroke-linecap="round" stroke-dasharray="' + dash + '" fill="none"/></svg>', t);
        }).join('') + '</div>';
      }
    }
    if (lms.length) {
      var types = [];
      lms.forEach(function (l) { var t = l.type || ''; if (t && !seen['t' + t]) { seen['t' + t] = 1; types.push(t); } });
      h += '<h4>Places</h4><div>' + types.map(function (t) {
        return '<div class="sct-key-row sct-tog" role="button" tabindex="0" data-type="' + esc(t) + '" title="Show or hide ' + esc(t) + '">' +
          Icons.landmarkBadge(t, { size: 22 }) + '<span>' + esc(t) + '</span></div>';
      }).join('') + '</div><p>Tap a place type to hide or show it.</p>';
    }
    var panel = document.createElement('div');
    panel.className = 'sct-key';
    panel.innerHTML = h;
    panel.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    panel.addEventListener('wheel', function (e) { e.stopPropagation(); });
    var self = this;
    function toggle(r) { v.offTypes[r.dataset.type] = !v.offTypes[r.dataset.type]; self.layersChanged(v); }
    panel.addEventListener('click', function (e) {
      var r = e.target.closest && e.target.closest('.sct-key-row[data-type]');
      if (r) toggle(r);
    });
    panel.addEventListener('keydown', function (e) {
      var r = e.target.closest && e.target.closest('.sct-key-row[data-type]');
      if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(r); }
    });
    return panel;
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
    this.markers = this.cur.markers = [];
    function onThisMap(o) { return (o.mapid || '').toLowerCase() === id && isFinite(num(o.x)) && isFinite(num(o.y)); }

    // Landmarks become markers only when they come into view (see Levels of detail).
    this.placeLayer = this.cur.placeLayer = document.createElement('div');
    this.placeLayer.className = 'sct-places';
    this.layer.appendChild(this.placeLayer);
    this.cur.plan = null; this.cur.shown = [];
    this.cur.places = D.landmarks.filter(onThisMap).map(function (l) {
      return { kind: 'landmark', row: l, x: num(l.x), y: num(l.y), level: levelOf(l), own: ownZoom(l), el: null };
    });
    // Earlier sessions first, so the latest pins sit on top.
    this.groups = this.cur.groups = [];
    var bySession = {};
    D.encounters.filter(onThisMap).forEach(function (e) {
      var n = num(e.session), state = n === self.latest ? 'latest' : 'past';
      var label = self.stopsOf(n).length > 1 ? e.session + (e.stop ? '.' + e.stop : '') : String(e.session);
      var m = self.addMarker('stop', e, Icons.sessionPin(label, { state: state, size: PIN_SIZE }),
        PIN_TIP, 'Session ' + label + (e.title ? ': ' + e.title : ''));
      if (!bySession[n]) { bySession[n] = { n: n, state: state, members: [] }; self.groups.push(bySession[n]); }
      bySession[n].members.push(m);
    });
    // Group pins for crowded stops are made as needed while drawing (see clusterSessions).
    this.groups.forEach(function (g) { g.pool = []; });
    // Brief items (editor mode): faded markers with a dashed outline; click to edit.
    if (this.admin && this.brief) {
      this.brief.landmarks.forEach(function (l, i) {
        if (mapKey(l) !== id) return;
        var m = self.addMarker('brieflm', l, Icons.landmarkBadge(l.type, { size: BADGE_SIZE }), { x: 0.5, y: 0.5 }, 'Brief: ' + (l.name || l.type));
        m.el.classList.add('sct-brief'); m.index = i;
      });
      this.brief.stops.forEach(function (e, i) {
        if (mapKey(e) !== id) return;
        var m = self.addMarker('briefstop', e, Icons.sessionPin(e.session + '.' + e.stop, { state: 'latest', size: PIN_SIZE }), PIN_TIP, 'Brief: stop ' + e.session + '.' + e.stop);
        m.el.classList.add('sct-brief'); m.el.style.borderRadius = '0'; m.index = i;
      });
    }
    // Where the route crosses to another map: a link at the last stop here, and at the first stop
    // on the other side.
    var E = D.encounters;
    for (var i = 1; i < E.length; i++) {
      var a = E[i - 1], c = E[i];
      if (mapKey(a) === mapKey(c) || !this.mapById(c.mapid) || !this.mapById(a.mapid)) continue;
      if (mapKey(a) === id && onThisMap(a)) this.addLink(a, 'to', c, 'Continues on ' + this.mapLabel(c.mapid));
      if (mapKey(c) === id && onThisMap(c)) this.addLink(c, 'from', a, 'From ' + this.mapLabel(a.mapid));
    }
    this.position();
  };

  Tracker.prototype.addLink = function (at, dir, target, text) {
    var m = this.addMarker('link', at, Icons.routeLink(esc(text), dir), { x: 0, y: 0 }, text);
    // Hidden while its stop is folded into a collapsed session pin.
    for (var i = 0; i < this.markers.length; i++) if (this.markers[i].kind === 'stop' && this.markers[i].row === at) m.stop = this.markers[i];
    m.dx = 12; m.dy = 6;
    m.target = target;
  };

  Tracker.prototype.addMarker = function (kind, row, svg, anchor, label) {
    var m = this.dress({ kind: kind, row: row, anchor: anchor, w: 0, h: 0 }, svg, label);
    this.layer.appendChild(m.el);
    this.markers.push(m);
    return m;
  };

  // Give a marker its element: artwork, label, and tap and keyboard handling.
  Tracker.prototype.dress = function (m, svg, label) {
    var self = this, kind = m.kind, row = m.row, el = document.createElement('div');
    el.className = 'sct-mk sct-mk-' + kind + (row && row._draft ? ' sct-draft' : '');
    if (row && row._draft) label += ' (draft)';
    el.innerHTML = svg;
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', label);
    el.title = label;
    if (this.admin && row && isFinite(num(row.x)) && (kind === 'stop' || kind === 'landmark')) {
      el.title = label + ' \u2014 X ' + Math.round(num(row.x)) + ', Y ' + Math.round(num(row.y));
    }
    m.el = el;
    // A press that ends where it began (no drag) counts as a tap; see tapEnd.
    el.addEventListener('pointerdown', function (e) {
      self.tap = { m: m, id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now() };
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); self.openMarker(m); }
    });
    return m;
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
    else if (m.kind === 'group') this.openGroup(m);
    else if (m.kind === 'cluster') this.zoomTo(m.rows || [], true);
    else if (m.kind === 'link') this.switchMap(m.target.mapid, [m.target]);
    else if (m.kind === 'briefstop') this.openStopForm(this.brief.stops[m.index], m.index);
    else if (m.kind === 'brieflm') this.openLandmarkForm(this.brief.landmarks[m.index], m.index);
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
      else if (name === 'place') self.showLandmark(self.data.landmarks[+arg]);
      else if (name === 'landmark') { var l = self.landmarkRow(arg); if (l) self.showLandmark(l); }
      else if (name === 'map') { Pop.close(); self.switchMap(arg); }
    };
    if (Pop.isOpen()) Pop.show(content);
    else Pop.open(content, act, function () { self.highlight(null); });
  };

  // Mark one marker as active (slightly larger) while its pop-up is open.
  Tracker.prototype.highlight = function (row) {
    this.active = row;
    this.markers.concat((this.cur && this.cur.shown) || []).forEach(function (m) { if (m.el) m.el.classList.toggle('sct-active', !!row && m.row === row); });
  };

  // Centre the map on a row (keeping the zoom) when it is on this map.
  Tracker.prototype.goTo = function (row) {
    if (!this.mapRow) return;
    if (mapKey(row) !== mapKey(this.mapRow)) { this.switchMap(row.mapid, [row]); return; }
    if (!this.map || !this.map.ready) return;
    var b = this.baseSize(), z = this.map.current().zoom, need = row.landmarkid !== undefined ? this.zoomFor(row) : 0;
    this.map.setView({ zoom: Math.max(z, need), px: num(row.x) / b.w, py: num(row.y) / b.h }, true);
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
    if (e._draft) h += '<span class="sct-draftnote">Draft: not published</span>';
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
    if (srow._draft) h += '<span class="sct-draftnote">Draft: not published</span>';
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
    if (l._draft) h = '<span class="sct-draftnote">Draft: not published</span>' + h;
    var meta = [l.type + (l.subtype ? ' \u00b7 ' + l.subtype : ''), l.status && l.status !== 'Active' ? l.status : ''].filter(Boolean);
    if (meta.length) h += '<div class="sct-chips">' + meta.map(function (c) { return '<span class="sct-chip">' + esc(c) + '</span>'; }).join('') + '</div>';
    h += figure(l.imageurl, '');
    h += '<div class="sct-desc">' + Pop.richText(l.description) + '</div>';
    var fv = l.firstvisitedsession;
    if (fv && isFinite(num(fv))) h += '<p class="sct-meta">First visited in <button type="button" class="sct-link" data-act="session" data-arg="' + esc(num(fv)) + '">Session ' + esc(num(fv)) + '</button></p>';
    var site = Pop.safeURL(l.sitepagelink);
    // A link to the page the map is already on is left out.
    if (site && !isThisPage(site)) {
      var here = sameSite(site);
      h += '<p><a href="' + esc(site) + '"' + (here ? '' : ' target="_blank" rel="noopener"') + '>' +
        (Icons.GLYPHS[l.type] && Icons.GLYPHS[l.type].set === 'world' ? 'Go to ' + esc(shortName(l.name) || 'this place') + ' \u25b6' : 'Read more about ' + esc(l.name || 'this place')) + '</a></p>';
    }
    var self = this, foot = (l.opensmaps || '').split(/[,;]/).map(function (x) { return x.trim(); })
      .filter(function (x) { return x && self.mapById(x); })
      .map(function (x) { return '<button type="button" class="sct-pbtn" data-act="map" data-arg="' + esc(x) + '">Open map: ' + esc(self.mapLabel(x)) + ' \u25b6</button>'; }).join('');
    if (foot) foot = '<span></span><span style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end">' + foot + '</span>';
    this.popup({ body: h, foot: foot });
    this.highlight(l);
  };

  // Move every marker to its spot for the current view. Runs after each frame the map draws.
  Tracker.prototype.position = function () {
    var map = this.map;
    if (!map || !map.ready || !this.layer) return;
    var b = this.baseSize();
    if (!(b.w > 0 && b.h > 0)) return;
    var vw = this.mapEl.clientWidth, vh = this.mapEl.clientHeight, i, j, zoom = map.current().zoom;
    this.clusterSessions(b);
    this.drawPlaces(b, vw, vh, zoom);
    for (i = 0; i < this.markers.length; i++) {
      var m = this.markers[i];
      if (m.stop) m.hidden = !!m.stop.hidden;
      if (m.hidden || this.isOff(m)) { m.el.style.display = 'none'; continue; }
      var p = map.toScreen(num(m.row.x) / b.w, num(m.row.y) / b.h);
      if (!m.w) { m.el.style.display = ''; m.w = m.el.offsetWidth; m.h = m.el.offsetHeight; }
      var x = p.x - m.anchor.x * m.w + (m.dx || 0), y = p.y - m.anchor.y * m.h + (m.dy || 0);
      // A route link that would run off the right edge sits to the left of its stop instead.
      if (m.kind === 'link' && x + m.w > vw - 8) x = Math.max(8, p.x - m.w - (m.dx || 0));
      var off = x > vw + 50 || y > vh + 50 || x + m.w < -50 || y + m.h < -50;
      m.el.style.display = off ? 'none' : '';
      if (!off) m.el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    }
  };

  // ---------- Levels of detail ----------
  // Every landmark has a level: 1 signposts (region and district plates, capitals, major cities),
  // 2 landmarks (the Landmarks layer; towns, ruins and islands on the world map), 3 everyday places
  // (every other layer; villages). Signposts always show. A map with several signposts opens with
  // only those. The other levels appear once most of their pins have room on this screen, so the
  // same rule suits every map, a phone or a wide window, and whichever layers are switched on.
  // Pins still touching are gathered into a numbered group that opens as the map is zoomed in, and
  // only pins in or near the view exist on the page. A Show from zoom cell overrides the level.

  // Scales here are screen pixels per pixel of the full-size image (the sheet's X and Y).
  Tracker.prototype.scaleNow = function (b) {
    var k = this.map.nw / b.w;
    return { now: this.map.scale * k, fit: this.map.fitScale() * k, max: this.map.limits().max * k };
  };

  // Distance from each place to its nearest neighbour, stored on the place as nn.
  function nearest(list) {
    var a = list.slice().sort(function (p, q) { return p.x - q.x; }), i, j, d;
    for (i = 0; i < a.length; i++) {
      var best = Infinity;
      for (j = i - 1; j >= 0 && a[i].x - a[j].x < best; j--) { d = Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y); if (d < best) best = d; }
      for (j = i + 1; j < a.length && a[j].x - a[i].x < best; j++) { d = Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y); if (d < best) best = d; }
      a[i].nn = best;
    }
    return a.map(function (p) { return p.nn; }).sort(function (p, q) { return p - q; });
  }

  // Which places are switched on, and the scale from which levels 2 and 3 have room. Kept until the
  // layers change.
  Tracker.prototype.placePlan = function (v) {
    if (v.plan) return v.plan;
    var self = this, on = v.places.filter(function (p) { return !self.isOff(p); }), n = [0, 0, 0, 0], room = [0, 0, 0, 0], L, mid;
    on.forEach(function (p) { n[p.level]++; });
    for (L = 3; L >= 2; L--) {
      mid = nearest(on.filter(function (p) { return p.level > 1 && p.level <= L; }));
      mid = mid.length > 1 ? mid[Math.floor(mid.length / 2)] : Infinity;
      room[L] = ROOM_PX / Math.max(mid, 0.5);
    }
    // Something always shows: the first levels that add up to a few places need no room.
    var base = n[1] >= 3 ? 1 : n[1] + n[2] >= 3 ? 2 : 3;
    return (v.plan = { on: on, room: room, base: base, plates: n[1] >= 3,
      own: on.filter(function (p) { return p.own != null; }).map(function (p) { return p.own; }), steps: {}, count: 0 });
  };

  // The scale from which a level shows on this screen.
  function levelScale(plan, L, s) {
    if (L <= plan.base) return 0;
    var k = Math.max(plan.room[L], L === 3 ? plan.room[2] : 0);
    if (plan.plates) k = Math.max(k, s.fit * PLATES_ONLY);
    return Math.min(k, Math.max(s.fit * PLATES_ONLY, s.max * 0.6));   // always within reach
  }

  // The pins and groups to draw at this scale, for the whole map. Worked out in steps of scale and
  // kept, so moving the map only has to place them.
  Tracker.prototype.placeStep = function (v, s, zoom) {
    var plan = this.placePlan(v), two = s.now >= levelScale(plan, 2, s) * 0.999, three = s.now >= levelScale(plan, 3, s) * 0.999;
    var step = Math.floor(Math.log(s.now) / Math.LN2 * 3 + 0.001);
    var key = step + (two ? 'b' : '') + (three ? 'c' : '') + plan.own.filter(function (z) { return zoom >= z - 0.001; }).length;
    if (plan.steps[key]) return plan.steps[key];
    if (++plan.count > 24) { plan.steps = {}; plan.count = 1; }
    var draw = [], rest = [], loose = { 2: [], 3: [] }, R = ROOM_PX / Math.pow(2, step / 3);
    plan.on.forEach(function (p) {
      var show = p.own != null ? zoom >= p.own - 0.001 : p.level === 1 || (p.level === 2 ? two : three);
      if (!show) rest.push(p);
      else if (p.level === 1 || p.row.type === 'Region' || p.row._draft) draw.push(p);
      else loose[p.level].push(p);
    });
    [3, 2].forEach(function (L) {
      var cells = {}, out = [];
      loose[L].forEach(function (p) {
        var cx = Math.floor(p.x / R), cy = Math.floor(p.y / R), hit = null, best = R, i, j;
        for (i = cx - 1; i <= cx + 1; i++) for (j = cy - 1; j <= cy + 1; j++) (cells[i + ',' + j] || []).forEach(function (g) {
          var d = Math.hypot(g.x0 - p.x, g.y0 - p.y);
          if (d < best) { best = d; hit = g; }
        });
        if (hit) { hit.members.push(p); return; }
        hit = { kind: 'group', level: L, x0: p.x, y0: p.y, members: [p], el: null };
        (cells[cx + ',' + cy] = cells[cx + ',' + cy] || []).push(hit);
        out.push(hit);
      });
      out.forEach(function (g) {
        if (g.members.length === 1) { draw.push(g.members[0]); return; }
        g.x = g.y = 0;
        g.members.forEach(function (p) { g.x += p.x / g.members.length; g.y += p.y / g.members.length; });
        draw.push(g);
      });
    });
    return (plan.steps[key] = { draw: draw, rest: rest });
  };

  Tracker.prototype.drawPlaces = function (b, vw, vh, zoom) {
    var v = this.cur, self = this;
    if (!v || !v.places) return;
    var map = this.map, shown = [], more = 0, i, p, q;
    if (!this.cleared && v.places.length) {
      var step = this.placeStep(v, this.scaleNow(b), zoom), stamp = v.stamp = (v.stamp || 0) + 1, fresh = null;
      for (i = 0; i < step.draw.length; i++) {
        p = step.draw[i]; q = map.toScreen(p.x / b.w, p.y / b.h);
        if (q.x < -IN_VIEW_PX || q.y < -IN_VIEW_PX || q.x > vw + IN_VIEW_PX || q.y > vh + IN_VIEW_PX) continue;
        if (!p.el) this.dressPlace(p);
        if (!p.el.parentNode) { fresh = fresh || document.createDocumentFragment(); fresh.appendChild(p.el); }
        p.stamp = stamp; p.sx = q.x; p.sy = q.y;
        shown.push(p);
      }
      for (i = 0; i < step.rest.length; i++) {
        q = map.toScreen(step.rest[i].x / b.w, step.rest[i].y / b.h);
        if (q.x >= 0 && q.y >= 0 && q.x <= vw && q.y <= vh) more++;
      }
      if (fresh) this.placeLayer.appendChild(fresh);
      for (i = 0; i < shown.length; i++) {
        p = shown[i];
        if (!p.w) { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; }
        p.el.style.transform = 'translate(' + Math.round(p.sx - p.w / 2) + 'px,' + Math.round(p.sy - p.h / 2) + 'px)';
      }
    }
    (v.shown || []).forEach(function (o) {
      if (o.stamp === stamp && stamp) return;
      if (self.tap && self.tap.m === o) { shown.push(o); return; }   // a press in progress keeps its pin
      if (o.el.parentNode) o.el.parentNode.removeChild(o.el);
    });
    v.shown = shown;
    this.moreNote(v, more);
  };

  Tracker.prototype.dressPlace = function (p) {
    var v = this.cur, l = p.row;
    if (p.kind === 'group') {
      var n = p.members.length, size = n > 99 ? 40 : n > 9 ? 36 : 32;
      this.dress(p, Icons.groupPin(n, size), n + ' places here: zoom in');
      p.el.setAttribute('data-name', n + ' places');
      p.el.removeAttribute('title');
      p.w = p.h = size;
    } else {
      var k = sizeFactor(v.row.markersize) * sizeFactor(l.size), size1 = Math.round((TYPE_SIZE[l.type] || BADGE_SIZE) * k);
      this.dress(p, l.type === 'Region' ? Icons.regionPlate(shortName(l.name || 'Region'), k) : Icons.landmarkBadge(l.type, { status: l.status, size: size1 }),
        (l.name || l.type) + (l.subtype ? ' (' + l.subtype + ')' : ''));
      // The place's name shows on hover (a region's plate already shows it).
      if (l.type !== 'Region') p.el.setAttribute('data-name', l.name || l.type);
      if (!this.admin) p.el.removeAttribute('title');
      if (this.active === l) p.el.classList.add('sct-active');
    }
    p.el.classList.add('sct-lv' + (p.row && p.row.type === 'Region' ? 1 : p.level));
  };

  // "Zoom in for 269 more places", so a map showing only its signposts doesn't look finished.
  Tracker.prototype.moreNote = function (v, n) {
    if (v.more === n) return;
    v.more = n;
    if (!v.moreEl) {
      v.moreEl = document.createElement('div');
      v.moreEl.className = 'sct-more';
      v.mapEl.appendChild(v.moreEl);
    }
    v.moreEl.textContent = n ? 'Zoom in for ' + n + ' more ' + (n === 1 ? 'place' : 'places') : '';
  };

  // The zoom at which one place shows on its own, for going to it from the Layers window or a link.
  Tracker.prototype.zoomFor = function (row) {
    var v = this.cur, p = v && v.places && v.places.filter(function (o) { return o.row === row; })[0];
    if (!p) return 0;
    if (p.own != null) return p.own;
    if (p.level === 1) return 0;
    var s = this.scaleNow(this.baseSize()), plan = this.placePlan(v);
    var k = Math.max(levelScale(plan, p.level, s), p.nn > 0 && isFinite(p.nn) ? ROOM_PX * 1.3 / p.nn : 0);
    return Math.min(k, s.max * 0.6) / s.fit;
  };

  // A group: zoom in until it opens. Places too close to part, even at full zoom, are listed instead.
  Tracker.prototype.openGroup = function (g) {
    var b = this.baseSize(), s = this.scaleNow(b), xs = g.members.map(function (p) { return p.x; }), ys = g.members.map(function (p) { return p.y; });
    var span = Math.max(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys));
    if (s.now >= s.max * 0.95 || span * s.max < ROOM_PX) {
      var D = this.data;
      this.popup({ body: '<h2>' + g.members.length + ' places</h2><ul class="sct-list">' + g.members.map(function (p) {
        return '<li><button type="button" class="sct-link" data-act="place" data-arg="' + D.landmarks.indexOf(p.row) + '">' + esc(p.row.name || p.row.type) + '</button></li>';
      }).join('') + '</ul>' });
      return;
    }
    var gaps = nearest(g.members.map(function (p) { return { x: p.x, y: p.y }; })), gap = gaps[Math.floor(gaps.length / 2)] || 1;
    var k = Math.min(ROOM_PX * 1.6 / gap, Math.min(this.mapEl.clientWidth, this.mapEl.clientHeight) * 0.7 / Math.max(span, 1));
    k = Math.min(Math.max(k, s.now * 1.8), s.max);
    this.map.setView({ zoom: k / s.fit, px: g.x / b.w, py: g.y / b.h }, true);
  };

  // ---------- Editor mode ----------

  Tracker.prototype.editorSetup = function (v) {
    var self = this;
    // Start zoom / Start center, worded for the Maps tab; Copy gives "zoom<tab>center", so one paste fills both columns.
    v.map.setupFormat = function (z, x, y, cell) {
      var c = x + ',' + y;
      return { text: 'Start zoom ' + z + ' \u00b7 Start center ' + c + (cell ? ' (' + cell + ')' : ''), code: z + '\t' + c };
    };
    // A click (not a drag) on an empty part of the map marks the spot and shows its X and Y.
    var down = null;
    v.map.view.addEventListener('pointerdown', function (e) {
      down = e.target.closest && e.target.closest('.sct-mk') ? null : { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
    });
    v.map.view.addEventListener('pointerup', function (e) {
      var d = down; down = null;
      if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || Date.now() - d.t > 700) return;
      var r = v.map.view.getBoundingClientRect(), f = v.map.toImage(e.clientX - r.left, e.clientY - r.top);
      if (f.fx < 0 || f.fy < 0 || f.fx > 1 || f.fy > 1) return;
      self.showPick(v, f.fx, f.fy);
    });
  };

  // ---------- Editor: the brief ----------
  // In editor mode, entries are sketched on the map and collected into a "brief": a block of text
  // to paste into a chat with Claude, who writes the finished rows into the sheet (Publish = no).
  // The brief is kept in this browser until it is cleared.

  var ENC_TYPES = ['Combat', 'Social', 'Discovery', 'Exploration', 'Travel', 'Rest'];
  var TRAVEL_MODES = ['On foot', 'Mounted', 'Caravan', 'Ship/Boat - Water', 'Ship/Boat - Sand', 'Airship', 'Portal'];
  var STATUSES = ['Active', 'Abandoned', 'Destroyed', 'Unknown'];

  Tracker.prototype.briefKey = function () { return 'sct-brief-' + this.id + '-' + (this.campaign || 'all'); };
  Tracker.prototype.briefLoad = function () {
    var b = null;
    try { b = JSON.parse(localStorage.getItem(this.briefKey()) || 'null'); } catch (e) { b = null; }
    this.brief = b && b.stops ? b : { session: {}, stops: [], landmarks: [] };
  };
  Tracker.prototype.briefSave = function () {
    try { localStorage.setItem(this.briefKey(), JSON.stringify(this.brief)); } catch (e) { /* storage unavailable */ }
  };
  Tracker.prototype.briefCount = function () {
    var b = this.brief, s = b.session && (b.session.n || b.session.notes || b.session.title) ? 1 : 0;
    return { session: s, stops: b.stops.length, landmarks: b.landmarks.length };
  };

  // After any change: save, redraw this map's markers (brief items show as faded markers), and
  // mark the other maps to redraw when they are next shown.
  Tracker.prototype.briefChanged = function () {
    this.briefSave();
    for (var k in this.views) if (this.views[k] !== this.cur) this.views[k].dirty = true;
    if (this.mapRow) this.buildMarkers(this.mapRow);
    this.renderEdBar();
  };

  Tracker.prototype.renderEdBar = function () {
    var self = this;
    if (!this.edBar) {
      this.edBar = document.createElement('div');
      this.edBar.className = 'sct-edbar';
      this.main.insertBefore(this.edBar, this.headEl);
      this.edRow = document.createElement('div');
      this.edRow.className = 'sct-ed-row';
      this.edBar.appendChild(this.edRow);
      this.edBar.addEventListener('click', function (e) {
        var a = e.target.closest('[data-ed]');
        if (!a) return;
        if (a.getAttribute('data-ed') === 'session') self.openSessionForm();
        else self.openBrief();
      });
    }
    var c = this.briefCount(), parts = [];
    if (c.session) parts.push('session details');
    if (c.stops) parts.push(c.stops + (c.stops === 1 ? ' stop' : ' stops'));
    if (c.landmarks) parts.push(c.landmarks + (c.landmarks === 1 ? ' landmark' : ' landmarks'));
    this.edRow.innerHTML = '<strong>Editor mode</strong><span>Brief: ' + (parts.length ? esc(parts.join(', ')) : 'empty \u2014 click the map to add a stop or landmark') + '</span>' +
      '<button type="button" data-ed="session">Session details</button><button type="button" data-ed="brief" class="sct-ed-main">Brief' + (parts.length ? ' (' + (c.session + c.stops + c.landmarks) + ')' : '') + '</button>';
    this.placeSetup();
  };

  // The shown map's Start zoom / Start center and its Copy button sit in the editor bar, under
  // "Editor mode", so nothing covers the bottom of the map.
  Tracker.prototype.placeSetup = function () {
    if (!this.edBar) return;
    var bar = this.map && this.map.setupBar, old = this.edBar.querySelector('.sct-setup');
    if (old && old !== bar) this.edBar.removeChild(old);
    if (bar && bar !== old) this.edBar.appendChild(bar);
  };

  Tracker.prototype.nextSession = function () {
    if (this.brief.session && isFinite(num(this.brief.session.n))) return num(this.brief.session.n);
    return isFinite(this.latest) ? this.latest + 1 : 1;
  };
  Tracker.prototype.nextStop = function (n) {
    var max = 0;
    this.data.encounters.concat(this.brief.stops).forEach(function (e) {
      if (num(e.session) === num(n) && num(e.stop) > max) max = num(e.stop);
    });
    return max + 1;
  };

  function opts(list, sel, blank) {
    return (blank ? '<option value="">' + esc(blank) + '</option>' : '') + list.map(function (o) {
      var v = typeof o === 'string' ? o : o.v, t = typeof o === 'string' ? o : o.t;
      return '<option value="' + esc(v) + '"' + (String(sel || '') === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
  }
  function field(label, html, wide) { return '<label class="sct-f' + (wide ? ' sct-f-wide' : '') + '"><span>' + esc(label) + '</span>' + html + '</label>'; }
  function input(name, val, attrs) { return '<input name="' + name + '" value="' + esc(val == null ? '' : val) + '"' + (attrs || '') + '>'; }
  function area(name, val, rows) { return '<textarea name="' + name + '" rows="' + (rows || 4) + '">' + esc(val || '') + '</textarea>'; }
  function check(name, on, text) { return '<label class="sct-check"><input type="checkbox" name="' + name + '"' + (on ? ' checked' : '') + '> ' + esc(text) + '</label>'; }
  function readForm() {
    var out = {}, els = document.querySelectorAll('.sct-pop-body [name]');
    for (var i = 0; i < els.length; i++) out[els[i].name] = els[i].type === 'checkbox' ? els[i].checked : els[i].value.trim();
    return out;
  }

  Tracker.prototype.edPopup = function (body, foot) {
    var self = this;
    Pop.open({ body: '<div class="sct-form">' + body + '</div>', foot: foot }, function (name, arg) { self.edAct(name, arg); }, function () { self.highlight(null); });
  };

  // ---- Stop ----
  Tracker.prototype.openStopForm = function (item, editIndex) {
    var self = this, editing = editIndex != null;
    var landmarks = this.data.landmarks.map(function (l) { return { v: l.landmarkid, t: (l.name || l.landmarkid) + ' (' + l.landmarkid + ')' }; })
      .concat(this.brief.landmarks.map(function (l, i) { return { v: 'new:' + i, t: 'New: ' + (l.name || 'landmark ' + (i + 1)) }; }));
    var h = '<p class="sct-kicker">' + (editing ? 'Edit stop in brief' : 'Add stop to brief') + ' \u00b7 ' + esc(this.mapLabel(item.mapid)) + ' \u00b7 X ' + item.x + ', Y ' + item.y + '</p>';
    h += '<h2>' + (editing ? 'Stop ' + esc(item.session + '.' + item.stop) : 'New stop') + '</h2>';
    h += '<div class="sct-row">' + field('Session #', input('session', item.session, ' type="number" min="1" step="1"')) +
      field('Stop #', input('stop', item.stop, ' type="number" min="1" step="1"')) + '</div>';
    h += '<div class="sct-row">' + field('Encounter type', '<select name="type">' + opts(ENC_TYPES, item.type, '\u2014') + '</select>') +
      field('Travel mode', '<select name="travel">' + opts(TRAVEL_MODES, item.travel, '\u2014') + '</select>') + '</div>';
    h += field('Linked landmark', '<select name="landmark">' + opts(landmarks, item.landmark, 'None') + '</select>', true);
    h += field('NPCs met', input('npcs', item.npcs), true);
    h += field('What happened (notes, shorthand is fine)', area('notes', item.notes, 6), true);
    h += field('Image URL (optional)', input('img', item.img, ' placeholder="/application/files/\u2026"'), true);
    h += check('prompt', item.prompt, 'Suggest an image prompt');
    var foot = (editing ? '<button type="button" class="sct-pbtn sct-ghost" data-act="ed-remove" data-arg="stop:' + editIndex + '">Remove</button>' : '<button type="button" class="sct-pbtn sct-ghost" data-act="ed-cancel">Cancel</button>') +
      '<button type="button" class="sct-pbtn" data-act="ed-save" data-arg="stop:' + (editing ? editIndex : 'new') + '">' + (editing ? 'Save' : 'Add to brief') + '</button>';
    this.edItem = item;
    this.edPopup(h, foot);
  };

  // ---- Landmark ----
  Tracker.prototype.openLandmarkForm = function (item, editIndex) {
    var editing = editIndex != null, self = this;
    var groups = { world: [], desert: [], jungle: [], urban: [], shared: [] };
    Object.keys(Icons.GLYPHS).forEach(function (t) { groups[Icons.GLYPHS[t].set].push(t); });
    var typeSel = '<select name="type">' + ['world', 'desert', 'jungle', 'urban', 'shared'].map(function (g) {
      return '<optgroup label="' + g.charAt(0).toUpperCase() + g.slice(1) + '">' + opts(groups[g], item.type) + '</optgroup>';
    }).join('') + '</select>';
    var others = this.mapList().filter(function (m) { return mapKey(m) !== mapKey(item); });
    var opens = (item.opens || '').split(',').map(function (s) { return s.trim().toLowerCase(); });
    var h = '<p class="sct-kicker">' + (editing ? 'Edit landmark in brief' : 'Add landmark to brief') + ' \u00b7 ' + esc(this.mapLabel(item.mapid)) + ' \u00b7 X ' + item.x + ', Y ' + item.y + '</p>';
    h += '<h2>' + (editing ? esc(item.name || 'Landmark') : 'New landmark') + '</h2>';
    h += field('Name idea', input('name', item.name, ' placeholder="Sayarii name first, English in parentheses"'), true);
    h += '<div class="sct-row">' + field('Type', typeSel) + field('Subtype (optional)', input('subtype', item.subtype, ' placeholder="e.g. Fletcher, Blacksmith"')) + '</div>';
    var layerNames = [];
    this.data.landmarks.concat(this.brief ? this.brief.landmarks : []).forEach(function (l) { var n = layerOf(l); if (layerNames.indexOf(n) < 0) layerNames.push(n); });
    if (layerNames.indexOf('Landmarks') < 0) layerNames.unshift('Landmarks');
    h += '<div class="sct-row">' + field('Status', '<select name="status">' + opts(STATUSES, item.status || 'Active') + '</select>') +
      field('Layer', input('layer', item.layer || 'Landmarks', ' list="sct-layer-names" placeholder="Landmarks"') +
        '<datalist id="sct-layer-names">' + layerNames.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>') + '</div>';
    if (others.length) {
      h += '<div class="sct-f sct-f-wide"><span>Opens maps</span><div class="sct-checks">' + others.map(function (m) {
        return check('open_' + mapKey(m), opens.indexOf(mapKey(m)) >= 0, m.tablabel || m.mapid);
      }).join('') + '</div></div>';
    }
    h += '<div class="sct-row">' + field('First visited (session #)', input('first', item.first, ' type="number" min="1" step="1"')) +
      field('Site page link', input('site', item.site)) + '</div>';
    h += field('Notes', area('notes', item.notes, 5), true);
    h += field('Image URL (optional)', input('img', item.img), true);
    h += check('prompt', item.prompt, 'Suggest an image prompt');
    var foot = (editing ? '<button type="button" class="sct-pbtn sct-ghost" data-act="ed-remove" data-arg="lm:' + editIndex + '">Remove</button>' : '<button type="button" class="sct-pbtn sct-ghost" data-act="ed-cancel">Cancel</button>') +
      '<button type="button" class="sct-pbtn" data-act="ed-save" data-arg="lm:' + (editing ? editIndex : 'new') + '">' + (editing ? 'Save' : 'Add to brief') + '</button>';
    this.edItem = item;
    this.edPopup(h, foot);
  };

  // ---- Session ----
  Tracker.prototype.openSessionForm = function () {
    var s = this.brief.session || {}, today = new Date();
    var iso = today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
    var h = '<p class="sct-kicker">Session details for the brief' + (this.campaign ? ' \u00b7 ' + esc(this.campaign) : '') + '</p><h2>Session</h2>';
    h += '<div class="sct-row">' + field('Session #', input('n', s.n || this.nextSession(), ' type="number" min="1" step="1"')) +
      field('Date played', input('date', s.date || iso, ' type="date"')) + '</div>';
    h += field('Title idea', input('title', s.title), true);
    h += field('Characters present', input('chars', s.chars), true);
    h += field('Session notes', area('notes', s.notes, 7), true);
    h += '<div class="sct-row">' + field('Overview image URL', input('ov', s.ov)) + field('Banner image URL', input('banner', s.banner)) + '</div>';
    h += field('Recap page link', input('recap', s.recap), true);
    h += check('prompt', s.prompt, 'Suggest image prompts (banner and overview)');
    this.edPopup(h, '<button type="button" class="sct-pbtn sct-ghost" data-act="ed-cancel">Cancel</button><button type="button" class="sct-pbtn" data-act="ed-save" data-arg="session">Save</button>');
  };

  // ---- The brief ----
  Tracker.prototype.openBrief = function () {
    var b = this.brief, self = this, c = this.briefCount(), h = '<p class="sct-kicker">Editor mode</p><h2>Brief</h2>';
    if (!c.session && !c.stops && !c.landmarks) {
      h += '<p>The brief is empty. Click the map and choose <b>+ Stop</b> or <b>+ Landmark</b>, and use <b>Session details</b> for the session itself.</p>';
      this.edPopup(h, '<span></span><button type="button" class="sct-pbtn" data-act="ed-session">Session details</button>');
      return;
    }
    h += '<p class="sct-meta">Copy the brief and paste it into a chat with Claude to write the entries. They go into the sheet as drafts (Publish = no) to check on the map first.</p>';
    if (b.stops.length || b.landmarks.length) {
      h += '<ul class="sct-list">' + b.stops.map(function (s, i) {
        return '<li><button type="button" class="sct-link" data-act="ed-edit" data-arg="stop:' + i + '">Stop ' + esc(s.session + '.' + s.stop) + ' \u00b7 ' + esc(self.mapLabel(s.mapid)) + (s.type ? ' \u00b7 ' + esc(s.type) : '') + '</button></li>';
      }).join('') + b.landmarks.map(function (l, i) {
        return '<li><button type="button" class="sct-link" data-act="ed-edit" data-arg="lm:' + i + '">Landmark: ' + esc(l.name || l.type) + ' \u00b7 ' + esc(self.mapLabel(l.mapid)) + '</button></li>';
      }).join('') + '</ul>';
    }
    h += '<textarea class="sct-brief-text" readonly rows="12">' + esc(this.briefText()) + '</textarea>';
    var foot = '<button type="button" class="sct-pbtn sct-ghost" data-act="ed-clear">Clear brief</button>' +
      '<span style="display:flex;gap:8px"><button type="button" class="sct-pbtn sct-ghost" data-act="ed-session">Session details</button>' +
      '<button type="button" class="sct-pbtn" data-act="ed-copy">Copy brief</button></span>';
    this.edPopup(h, foot);
  };

  Tracker.prototype.briefText = function () {
    var b = this.brief, s = b.session || {}, self = this, L = [];
    function add(k, v) { if (v !== undefined && v !== null && String(v).trim() !== '' && v !== false) L.push(k + ': ' + (v === true ? 'yes' : v)); }
    function block(k, v) { if (v && String(v).trim()) { L.push(k + ':'); String(v).trim().split('\n').forEach(function (x) { L.push('    ' + x); }); } }
    L.push('SAYARII CAMPAIGN TRACKER BRIEF');
    L.push('Campaign: ' + (this.campaign || '(none set on the page)'));
    L.push('Sheet: Sayarii Campaign Tracker (Sessions, Encounters, Landmarks tabs). Write new rows with Publish = no.');
    L.push('X and Y are pixels on the full-size map image.');
    if (s.n || s.title || s.notes) {
      L.push('', 'SESSION');
      add('Session #', s.n); add('Date played', s.date); add('Title idea', s.title); add('Characters present', s.chars);
      add('Overview image URL', s.ov); add('Banner image URL', s.banner); add('Recap page link', s.recap);
      if (s.prompt) L.push('Image prompts wanted: banner (1920x600) and overview');
      block('Notes', s.notes);
    }
    if (b.stops.length) {
      L.push('', 'STOPS');
      b.stops.slice().sort(function (a, c) { return (num(a.session) - num(c.session)) || (num(a.stop) - num(c.stop)); }).forEach(function (e) {
        L.push('- Stop ' + e.session + '.' + e.stop);
        L.push('  Map ID: ' + e.mapid + ' (' + self.mapLabel(e.mapid) + ') | X ' + e.x + ' | Y ' + e.y);
        var t = [e.type ? 'Encounter type: ' + e.type : '', e.travel ? 'Travel mode: ' + e.travel : ''].filter(Boolean).join(' | ');
        if (t) L.push('  ' + t);
        if (e.landmark) {
          var lm = /^new:(\d+)$/.exec(e.landmark), name;
          if (lm) name = 'the new landmark "' + ((b.landmarks[+lm[1]] || {}).name || 'unnamed') + '" in this brief';
          else { var r = self.landmarkRow(e.landmark); name = e.landmark + (r && r.name ? ' (' + r.name + ')' : ''); }
          L.push('  Linked landmark: ' + name);
        }
        if (e.npcs) L.push('  NPCs met: ' + e.npcs);
        if (e.img) L.push('  Image URL: ' + e.img);
        if (e.prompt) L.push('  Image prompt wanted: yes');
        if (e.notes) { L.push('  Notes:'); e.notes.split('\n').forEach(function (x) { L.push('    ' + x); }); }
      });
    }
    if (b.landmarks.length) {
      L.push('', 'NEW LANDMARKS');
      b.landmarks.forEach(function (l) {
        L.push('- ' + (l.name ? 'Name idea: ' + l.name : 'Unnamed landmark'));
        L.push('  Map ID: ' + l.mapid + ' (' + self.mapLabel(l.mapid) + ') | X ' + l.x + ' | Y ' + l.y);
        L.push('  Type: ' + l.type + (l.subtype ? ' | Subtype: ' + l.subtype : '') + ' | Status: ' + (l.status || 'Active') +
          (l.layer && l.layer !== 'Landmarks' ? ' | Layer: ' + l.layer : ''));
        if (l.opens) L.push('  Opens maps: ' + l.opens);
        if (l.first) L.push('  First visited: session ' + l.first);
        if (l.site) L.push('  Site page link: ' + l.site);
        if (l.img) L.push('  Image URL: ' + l.img);
        if (l.prompt) L.push('  Image prompt wanted: yes');
        if (l.notes) { L.push('  Notes:'); l.notes.split('\n').forEach(function (x) { L.push('    ' + x); }); }
      });
    }
    return L.join('\n');
  };

  Tracker.prototype.edAct = function (name, arg) {
    var self = this, b = this.brief, f, m;
    if (name === 'ed-cancel') { Pop.close(); return; }
    if (name === 'ed-session') { this.openSessionForm(); return; }
    if (name === 'ed-edit') {
      m = /^(stop|lm):(\d+)$/.exec(arg || '');
      if (m && m[1] === 'stop') this.openStopForm(b.stops[+m[2]], +m[2]);
      else if (m) this.openLandmarkForm(b.landmarks[+m[2]], +m[2]);
      return;
    }
    if (name === 'ed-copy') {
      var btn = document.querySelector('.sct-pop-foot [data-act="ed-copy"]');
      copyText(this.briefText(), function () { if (btn) { btn.textContent = 'Copied!'; setTimeout(function () { btn.textContent = 'Copy brief'; }, 1400); } });
      return;
    }
    if (name === 'ed-clear') {
      var c = document.querySelector('.sct-pop-foot [data-act="ed-clear"]');
      if (c && !c.getAttribute('data-sure')) { c.setAttribute('data-sure', '1'); c.textContent = 'Click again to clear'; return; }
      this.brief = { session: {}, stops: [], landmarks: [] };
      this.briefChanged();
      Pop.close();
      return;
    }
    if (name === 'ed-remove') {
      m = /^(stop|lm):(\d+)$/.exec(arg || '');
      if (!m) return;
      if (m[1] === 'stop') b.stops.splice(+m[2], 1);
      else {
        var gone = +m[2];
        b.landmarks.splice(gone, 1);
        // Keep stops' links to new landmarks pointing at the right ones.
        b.stops.forEach(function (s) {
          var k = /^new:(\d+)$/.exec(s.landmark || '');
          if (k) s.landmark = +k[1] === gone ? '' : (+k[1] > gone ? 'new:' + (+k[1] - 1) : s.landmark);
        });
      }
      this.briefChanged();
      Pop.close();
      return;
    }
    if (name === 'ed-save') {
      f = readForm();
      if (arg === 'session') {
        b.session = { n: f.n, date: f.date, title: f.title, chars: f.chars, notes: f.notes, ov: f.ov, banner: f.banner, recap: f.recap, prompt: f.prompt };
      } else {
        m = /^(stop|lm):(new|\d+)$/.exec(arg || '');
        if (!m) return;
        var base = this.edItem || {};
        if (m[1] === 'stop') {
          var stop = { mapid: base.mapid, x: base.x, y: base.y, session: f.session || base.session, stop: f.stop || base.stop,
            type: f.type, travel: f.travel, landmark: f.landmark, npcs: f.npcs, notes: f.notes, img: f.img, prompt: f.prompt };
          if (m[2] === 'new') b.stops.push(stop); else b.stops[+m[2]] = stop;
          // Session details follow the stops: when every stop in the brief is in one session, use it.
          var ns = {}; b.stops.forEach(function (x) { ns[String(x.session).trim()] = 1; });
          var keys = Object.keys(ns);
          if (keys.length === 1) b.session.n = keys[0];
        } else {
          var open = this.mapList().filter(function (mm) { return f['open_' + mapKey(mm)]; }).map(function (mm) { return mm.mapid; }).join(', ');
          var lmk = { mapid: base.mapid, x: base.x, y: base.y, name: f.name, type: f.type, subtype: f.subtype, status: f.status, layer: (f.layer || '').trim(), opens: open,
            first: f.first, site: f.site, notes: f.notes, img: f.img, prompt: f.prompt };
          if (m[2] === 'new') b.landmarks.push(lmk); else b.landmarks[+m[2]] = lmk;
        }
      }
      this.briefChanged();
      Pop.close();
      if (this.cur && this.cur.pickEl) { this.cur.pick = null; this.cur.pickEl.style.display = 'none'; }
    }
  };

  Tracker.prototype.showPick = function (v, fx, fy) {
    var self = this, b = this.baseSize();
    var X = Math.round(fx * b.w), Y = Math.round(fy * b.h), id = v.row ? v.row.mapid : '';
    if (!v.pickEl) {
      v.pickEl = document.createElement('div');
      v.pickEl.className = 'sct-pick';
      v.pickEl.innerHTML = '<div class="sct-pick-dot"></div><div class="sct-pick-box"><span></span>' +
        '<button type="button" class="sct-pick-copy">Copy X Y</button>' +
        (v.row ? '<button type="button" class="sct-pick-add" data-kind="stop">+ Stop</button><button type="button" class="sct-pick-add" data-kind="lm">+ Landmark</button>' : '') +
        '<button type="button" class="sct-pick-x" aria-label="Close">\u00d7</button></div>';
      var box = v.pickEl.querySelector('.sct-pick-box');
      box.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      box.addEventListener('wheel', function (e) { e.stopPropagation(); });
      v.pickEl.querySelector('.sct-pick-x').addEventListener('click', function () { v.pick = null; v.pickEl.style.display = 'none'; });
      v.pickEl.querySelector('.sct-pick-copy').addEventListener('click', function () {
        var btn = this;
        copyText(v.pick.X + '\t' + v.pick.Y, function () { btn.textContent = 'Copied!'; setTimeout(function () { btn.textContent = 'Copy X Y'; }, 1200); });
      });
      Array.prototype.forEach.call(v.pickEl.querySelectorAll('.sct-pick-add'), function (btn) {
        btn.addEventListener('click', function () {
          var at = { mapid: v.row.mapid, x: v.pick.X, y: v.pick.Y };
          if (btn.getAttribute('data-kind') === 'stop') {
            at.session = self.nextSession(); at.stop = self.nextStop(at.session);
            self.openStopForm(at, null);
          } else {
            var set = { jungle: 'jungle', urban: 'urban' }[(v.row.iconset || '').toLowerCase()] || 'desert';
            at.type = Object.keys(Icons.GLYPHS).filter(function (t) { return Icons.GLYPHS[t].set === set; })[0];
            at.status = 'Active';
            self.openLandmarkForm(at, null);
          }
        });
      });
      v.map.view.appendChild(v.pickEl);
    }
    v.pick = { fx: fx, fy: fy, X: X, Y: Y };
    v.pickEl.querySelector('span').innerHTML = (id ? 'Map ID <code>' + esc(id) + '</code> \u00b7 ' : '') + 'X <code>' + X + '</code> Y <code>' + Y + '</code>';
    v.pickEl.style.display = '';
    this.placePick(v);
  };

  Tracker.prototype.placePick = function (v) {
    if (!v.pickEl || !v.pick) return;
    var p = v.map.toScreen(v.pick.fx, v.pick.fy), box = v.pickEl.querySelector('.sct-pick-box');
    v.pickEl.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px)';
    // Keep the box inside the map: right of the spot, else left of it, else above (or below) it.
    var vw = v.mapEl.clientWidth, vh = v.mapEl.clientHeight;
    box.style.maxWidth = (vw - 12) + 'px';
    var w = box.offsetWidth, h = box.offsetHeight, left = 12, top = -16;
    if (p.x + 12 + w > vw - 50) left = -12 - w;
    if (p.x + left < 6) {
      left = Math.max(6, Math.min(vw - 6 - w, p.x - w / 2)) - p.x;
      top = p.y - 14 - h >= 6 ? -14 - h : 14;
    }
    top = Math.max(6 - p.y, Math.min(top, vh - 6 - h - p.y));
    box.style.left = Math.round(left) + 'px';
    box.style.top = Math.round(top) + 'px';
  };

  function copyText(text, done) {
    function fallback() {
      var t = document.createElement('textarea');
      t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* select by hand */ }
      document.body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  // Within each session, stops that would sit closer than CLUSTER_PX on screen join one group pin
  // (session number + a count). Groups split as the map zooms in; clicking one zooms to its stops.
  Tracker.prototype.clusterSessions = function (b) {
    var self = this, map = this.map;
    (this.groups || []).forEach(function (g) {
      if (g.members.length < 2) return;
      var pts = g.members.map(function (m) { return map.toScreen(num(m.row.x) / b.w, num(m.row.y) / b.h); });
      var taken = [], clusters = [], i, j;
      for (i = 0; i < pts.length; i++) {
        if (taken[i]) continue;
        var c = [i]; taken[i] = true;
        // Grow the group from any member, so a chain of close stops stays together.
        for (var k = 0; k < c.length; k++) {
          for (j = 0; j < pts.length; j++) {
            if (taken[j]) continue;
            if (Math.hypot(pts[c[k]].x - pts[j].x, pts[c[k]].y - pts[j].y) < CLUSTER_PX) { c.push(j); taken[j] = true; }
          }
        }
        clusters.push(c);
      }
      g.members.forEach(function (m) { m.hidden = false; });
      var used = 0;
      clusters.forEach(function (c) {
        if (c.length < 2) return;
        var sx = 0, sy = 0, rows = [];
        c.forEach(function (idx) { var m = g.members[idx]; m.hidden = true; sx += num(m.row.x); sy += num(m.row.y); rows.push(m.row); });
        var pin = g.pool[used];
        if (!pin) {
          pin = self.addMarker('cluster', { session: g.n, x: 0, y: 0 }, '', { x: 0.4545, y: 0.954 }, '');
          pin.group = g; g.pool.push(pin);
        }
        used++;
        pin.row.x = sx / c.length; pin.row.y = sy / c.length;
        pin.rows = rows;
        if (pin.count !== c.length) {
          pin.count = c.length;
          pin.el.innerHTML = Icons.sessionPin(String(g.n), { state: g.state, size: PIN_SIZE, count: c.length });
          var label = 'Session ' + g.n + ', ' + c.length + ' stops';
          pin.el.setAttribute('aria-label', label); pin.el.title = label;
          pin.w = 0;
        }
        pin.hidden = false;
      });
      for (i = used; i < g.pool.length; i++) g.pool[i].hidden = true;
    });
  };

  // ---------- Route ----------

  // The dashed route through every stop on this map, in order. A segment takes the colour of the
  // session it leads into (crimson for the latest) and a dash pattern from that stop's travel mode.
  // Segments between stops on different maps are left out here (tabs come in stage 5).
  Tracker.prototype.drawRoute = function (ctx) {
    var map = this.map, b = this.baseSize();
    if (!this.data || !this.mapRow || !(b.w > 0)) return;
    if (this.cleared || (this.cur && this.cur.off && this.cur.off.Sessions)) return;
    var id = this.mapRow.mapid.toLowerCase(), self = this;
    var E = this.data.encounters.filter(function (e) { return isFinite(num(e.x)) && isFinite(num(e.y)); });
    if (E.length < 2) return;
    function pt(e) { return map.toScreen(num(e.x) / b.w, num(e.y) / b.h); }
    function here(e) { return e && (e.mapid || '').toLowerCase() === id; }
    function handle(p, dx, dy, seg) {
      var len = Math.hypot(dx, dy), max = seg / 3, k = len > max && len > 0 ? max / len : 1;
      return { x: p.x + dx * k, y: p.y + dy * k };
    }
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (var i = 1; i < E.length; i++) {
      var a = E[i - 1], c = E[i];
      if (!here(a) || !here(c)) continue;
      var p1 = pt(a), p2 = pt(c);
      var p0 = here(E[i - 2]) ? pt(E[i - 2]) : p1, p3 = here(E[i + 1]) ? pt(E[i + 1]) : p2;
      // Smooth curve through the stops (Catmull-Rom as a Bezier).
      // Handles are capped at a third of the segment, so a short leg after a long one doesn't hook.
      var seg = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      var c1 = handle(p1, (p2.x - p0.x) / 6, (p2.y - p0.y) / 6, seg), c2 = handle(p2, -(p3.x - p1.x) / 6, -(p3.y - p1.y) / 6, seg);
      var latest = num(c.session) === self.latest;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p2.x, p2.y);
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(244,232,204,.6)'; ctx.lineWidth = 6.5; ctx.stroke();
      ctx.setLineDash(DASHES[(c.travelmode || '').toLowerCase()] || DEFAULT_DASH);
      ctx.strokeStyle = latest ? COLORS.latest : COLORS.past; ctx.lineWidth = latest ? 3.4 : 3; ctx.stroke();
    }
    ctx.restore();
  };

  // Zoom to fit a set of rows (a session's stops), leaving room around them.
  // grow: always zoom in at least a step (for group pins, so each click splits the group further).
  Tracker.prototype.zoomTo = function (rows, grow) {
    var map = this.map, b = this.baseSize();
    if (!map || !map.ready || !rows.length) return;
    var xs = rows.map(function (r) { return num(r.x) / b.w; }), ys = rows.map(function (r) { return num(r.y) / b.h; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var vw = this.mapEl.clientWidth, vh = this.mapEl.clientHeight, fit = map.fitScale();
    var spanW = (x1 - x0) * map.nw, spanH = (y1 - y0) * map.nh;
    var scale = Math.min(spanW > 0 ? vw * 0.55 / spanW : Infinity, spanH > 0 ? vh * 0.55 / spanH : Infinity);
    var zoom = isFinite(scale) ? scale / fit : Math.max(map.current().zoom, 3);
    if (grow) zoom = Math.max(zoom, map.current().zoom * 1.8);
    map.setView({ zoom: zoom, px: (x0 + x1) / 2, py: (y0 + y1) / 2 }, true);
  };

  // ---------- Session list ----------

  // The side window: the session list on a campaign map, the layers window on an annotated map
  // (Maps tab, Map type = Annotated). It follows the map tab that is showing.
  Tracker.prototype.isAnnotated = function (row) { return /annot/i.test(String(row && row.maptype || '')); };

  Tracker.prototype.buildList = function () {
    var self = this, panel = document.createElement('div');
    panel.className = 'sct-list-panel';
    panel.addEventListener('click', function (e) {
      var act = e.target.closest('[data-act]');
      if (act) {
        var a = act.getAttribute('data-act'), arg = act.getAttribute('data-arg');
        if (a === 'stop') self.showStop(+arg, true);
        else if (a === 'session') self.showSession(arg);
        else if (a === 'place') self.showPlace(self.data.landmarks[+arg]);
        else if (a === 'hideall') self.setCleared(true);
        else if (a === 'layer') { var v = self.cur; v.off[arg] = !v.off[arg]; self.layersChanged(v); }
        else if (a === 'expand') {
          var lay = act.closest('.sct-lay'), open = !lay.classList.contains('sct-open');
          if (open && lay.getAttribute('data-filled') !== 'all') self.fillLayer(lay);
          lay.classList.toggle('sct-open', open); act.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
        return;
      }
      var head = e.target.closest('.sct-ses-head');
      if (!head) return;
      var item = head.parentNode, open = !item.classList.contains('sct-open');
      item.classList.toggle('sct-open', open);
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        var here = self.stopsOf(item.getAttribute('data-n')).filter(function (s) {
          return self.mapRow && (s.mapid || '').toLowerCase() === self.mapRow.mapid.toLowerCase();
        });
        if (here.length) self.zoomTo(here);
        else {
          var all = self.stopsOf(item.getAttribute('data-n'));
          if (all.length) self.switchMap(all[0].mapid, all.filter(function (s) { return mapKey(s) === mapKey(all[0]); }));
        }
      }
    });
    panel.addEventListener('input', function (e) { if (e.target.classList.contains('sct-lay-search')) self.filterPlaces(e.target.value); });
    this.listEl = panel;
    this.el.appendChild(panel);
    this.renderSide();
    if (this.fitSide) this.fitSide();
  };

  Tracker.prototype.renderSide = function () {
    if (!this.listEl) return;
    var mode = this.cur && this.isAnnotated(this.cur.row) ? 'layers' : 'sessions';
    // Nothing to list (an annotated map with no layers, or a campaign with no sessions yet):
    // no side window at all, and the map takes the full width.
    var empty = mode === 'layers' ? !this.layerList(this.cur).length : !this.sessionNumbers().length;
    this.listEl.style.display = empty || this.cleared ? 'none' : '';
    this.el.classList.toggle('sct-noside', empty || !!this.cleared);
    if (empty) { this.sideMode = null; return; }
    if (this.sideMode === mode && mode === 'sessions') return;   // the session list is the same on every tab
    this.sideMode = mode;
    this.listEl.innerHTML = mode === 'layers' ? this.layersHTML(this.cur) : this.sessionsHTML();
    if (mode === 'layers') this.syncLayerUI(this.cur);
  };

  Tracker.prototype.sessionsHTML = function () {
    var self = this, nums = this.sessionNumbers().slice().reverse(), h = '<div class="sct-side-top"><h3>Sessions' + HIDE_ALL + '</h3></div>';
    nums.forEach(function (n) {
      var srow = self.sessionRow(n) || {}, stops = self.stopsOf(n);
      var color = n === self.latest ? COLORS.latest : COLORS.past;
      var meta = [srow._draft ? 'Draft' : '', srow.dateplayed ? Pop.fmtDate(srow.dateplayed) : '', stops.length ? stops.length + (stops.length === 1 ? ' stop' : ' stops') : ''].filter(Boolean).join(' \u00b7 ');
      h += '<div class="sct-ses" data-n="' + esc(n) + '"><button type="button" class="sct-ses-head" aria-expanded="false">' +
        '<span class="sct-dot" style="background:' + color + '"></span><span><span class="sct-ses-t">' + esc(n) + '. ' + esc(srow.title || 'Session ' + n) + '</span>' +
        (meta ? '<span class="sct-ses-m">' + esc(meta) + '</span>' : '') + '</span></button><div class="sct-ses-body">' +
        '<button type="button" class="sct-ov" data-act="session" data-arg="' + esc(n) + '">Session overview</button>' +
        stops.map(function (e) {
          return '<button type="button" data-act="stop" data-arg="' + self.data.encounters.indexOf(e) + '">' +
            esc(e.session + (e.stop ? '.' + e.stop : '')) + ' ' + esc(e.title || 'Untitled stop') + '</button>';
        }).join('') + '</div></div>';
    });
    return h;
  };

  // Layers window: a switch per layer, each opening into its places (A to Z), and a search box.
  Tracker.prototype.layersHTML = function (v) {
    var self = this, id = mapKey(v.row), D = this.data, names = this.layerList(v);
    var lms = D.landmarks.filter(function (l) { return mapKey(l) === id && isFinite(num(l.x)) && isFinite(num(l.y)); });
    var h = '<div class="sct-side-top"><h3>Layers' + HIDE_ALL + '</h3>' +
      (lms.length > 8 ? '<input type="search" class="sct-lay-search" placeholder="Find a place\u2026" aria-label="Find a place">' : '') + '</div>';
    names.forEach(function (name) {
      var items = name === 'Sessions' ? D.encounters.filter(function (e) { return mapKey(e) === id; })
        : lms.filter(function (l) { return layerOf(l) === name; });
      h += '<div class="sct-lay" data-layer="' + esc(name) + '"><div class="sct-lay-head">' +
        '<button type="button" class="sct-lay-tog" data-act="layer" data-arg="' + esc(name) + '" data-layer="' + esc(name) + '" aria-pressed="true" title="Show or hide ' + esc(name) + '">' +
        '<i></i><span class="sct-lay-n">' + esc(name) + '</span><span class="sct-lay-c">' + items.length + '</span></button>' +
        '<button type="button" class="sct-lay-exp" data-act="expand" aria-expanded="false" aria-label="List ' + esc(name) + '">\u25b6</button></div>' +
        '<div class="sct-lay-body"></div></div>';
    });
    if (!names.length) h += '<p class="sct-lay-none">Nothing is marked on this map yet.</p>';
    return h;
  };

  // A layer's list, built when it is first opened (a city can hold thousands of places). q: only the
  // places matching a search, up to a screenful or two.
  Tracker.prototype.fillLayer = function (lay, q) {
    var D = this.data, id = mapKey(this.cur.row), name = lay.getAttribute('data-layer'), rows, LIMIT = 60;
    if (name === 'Sessions') {
      rows = D.encounters.filter(function (e) { return mapKey(e) === id; }).map(function (e) {
        var text = e.session + (e.stop ? '.' + e.stop : '') + ' ' + (e.title || 'Untitled stop');
        return { text: text, html: function () { return '<button type="button" data-act="stop" data-arg="' + D.encounters.indexOf(e) + '">' + esc(text) + '</button>'; } };
      });
    } else {
      rows = D.landmarks.filter(function (l) { return mapKey(l) === id && isFinite(num(l.x)) && isFinite(num(l.y)) && layerOf(l) === name; })
        .sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || '')); }).map(function (l) {
          var sub = [l.type, l.subtype].filter(Boolean).join(' \u00b7 ');
          return { text: (l.name || '') + ' ' + sub, html: function () {
            return '<button type="button" data-act="place" data-arg="' + D.landmarks.indexOf(l) + '">' + Icons.landmarkBadge(l.type, { status: l.status, size: 22 }) +
              '<span>' + esc(l.name || l.landmarkid || l.type) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></button>';
          } };
        });
    }
    if (q) rows = rows.filter(function (o) { return o.text.toLowerCase().indexOf(q) >= 0; });
    lay.querySelector('.sct-lay-body').innerHTML = (q ? rows.slice(0, LIMIT) : rows).map(function (o) { return o.html(); }).join('') +
      (q && rows.length > LIMIT ? '<p class="sct-lay-more">and ' + (rows.length - LIMIT) + ' more: keep typing</p>' : '');
    lay.setAttribute('data-filled', q ? '' : 'all');
    return rows.length;
  };

  // Search: show only matching places, with their layers opened; an empty box restores the list.
  Tracker.prototype.filterPlaces = function (q) {
    var self = this;
    q = String(q || '').trim().toLowerCase();
    Array.prototype.forEach.call(this.listEl.querySelectorAll('.sct-lay'), function (lay) {
      var hits = q ? self.fillLayer(lay, q) : 0, open = hits > 0;
      if (!q) { lay.querySelector('.sct-lay-body').innerHTML = ''; lay.setAttribute('data-filled', ''); }
      lay.style.display = q && !hits ? 'none' : '';
      lay.classList.toggle('sct-open', open);
      lay.querySelector('.sct-lay-exp').setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  };

  // From the layers window: switch the place's layer and type on if needed, go there, open it.
  Tracker.prototype.showPlace = function (l) {
    if (!l) return;
    var v = this.cur;
    if (v && (v.off[layerOf(l)] || v.offTypes[l.type])) { v.off[layerOf(l)] = false; v.offTypes[l.type] = false; this.layersChanged(v); }
    this.goTo(l);
    this.showLandmark(l);
  };

  Tracker.prototype.notice = function (text) {
    if (!this.notEl) {
      this.notEl = document.createElement('div');
      this.notEl.className = 'sct-notice';
      (this.mapEl || this.main).appendChild(this.notEl);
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
