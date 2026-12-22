/* Sayarii Campaign Tracker: the pop-up window, safe HTML, and date formatting. */
(function () {
  'use strict';

  var CSS = [
    '.sct-pop-back{position:fixed;inset:0;background:rgba(20,15,10,.55);z-index:100000;display:flex;align-items:center;justify-content:center;padding:24px;opacity:0;transition:opacity .15s}',
    '.sct-pop-back.sct-open{opacity:1}',
    '.sct-pop{position:relative;background:#F4E8CC;color:#2B2118;width:100%;max-width:660px;max-height:86vh;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.45);display:flex;flex-direction:column;overflow:hidden;font-size:16px;line-height:1.55;transform:translateY(8px);transition:transform .15s}',
    '.sct-open .sct-pop{transform:none}',
    '.sct-pop-x{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;border-radius:50%;background:rgba(43,33,24,.08);color:#2B2118;font:22px/36px system-ui,sans-serif;cursor:pointer;z-index:2;padding:0}',
    '.sct-pop-x:hover{background:rgba(43,33,24,.16)}',
    '.sct-pop-body{overflow-y:auto;padding:22px 26px 18px;-webkit-overflow-scrolling:touch}',
    '.sct-pop-grip{display:none}',
    '.sct-pop-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 14px;border-top:1px solid rgba(43,33,24,.15);background:#EFE0BE}',
    '.sct-pop-foot:empty{display:none}',
    '.sct-pbtn{flex:none;white-space:nowrap;border:0;border-radius:6px;background:#2B2118;color:#F4E8CC;font:600 14px system-ui,sans-serif;padding:9px 14px;cursor:pointer}',
    '.sct-pbtn[disabled]{opacity:.35;cursor:default}',
    '.sct-pbtn.sct-ghost{background:transparent;color:#2B2118;box-shadow:inset 0 0 0 1.5px rgba(43,33,24,.4)}',
    '.sct-kicker{font:600 12px/1.4 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#7A6A58;margin:0 40px 4px 0}',
    '.sct-pop h2{font-size:1.45em;line-height:1.25;margin:0 40px 8px 0}',
    '.sct-pop h3{font-size:1.15em;margin:1.1em 0 .4em}',
    '.sct-pop h4{font-size:1em;margin:1em 0 .3em}',
    '.sct-pop p{margin:0 0 .8em}',
    '.sct-pop p,.sct-pop li,.sct-pop h2,.sct-pop h3,.sct-pop h4,.sct-pop figcaption{color:inherit}',
    '.sct-pop .sct-meta{color:#5C4E40}',
    '.sct-pop .sct-kicker{color:#7A6A58}',
    '.sct-pop .sct-fig figcaption{color:#6E6152}',
    '.sct-pop a{color:#8E2A17}',
    '.sct-pop img{max-width:100%;height:auto}',
    '.sct-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}',
    '.sct-chip{font:600 12px system-ui,sans-serif;background:#E3D0A8;border-radius:12px;padding:3px 10px}',
    '.sct-meta{font-size:.92em;color:#5C4E40;margin:0 0 10px}',
    '.sct-fig{margin:0 0 14px}',
    '.sct-fig img{display:block;width:100%;border-radius:6px}',
    '.sct-fig figcaption{font-size:.85em;color:#6E6152;margin-top:4px}',
    '.sct-banner{display:block;width:calc(100% + 52px);max-width:none!important;margin:-22px -26px 16px;aspect-ratio:16/5;height:auto;object-fit:cover}',
    '.sct-overview::after{content:"";display:block;clear:both}',
    '.sct-ov-img{float:left;width:33%;margin:4px 25px 10px 0;border-radius:4px}',
    '.sct-list{margin:6px 0 0;padding:0;list-style:none}',
    '.sct-list li{margin:0 0 6px}',
    '.sct-link{background:none;border:0;padding:0;color:#8E2A17;text-decoration:underline;font:inherit;cursor:pointer;text-align:left}',
    '.sct-lm-head{display:flex;align-items:center;gap:12px;margin:0 40px 10px 0}',
    '.sct-lm-head h2{margin:0}',
    '.sct-desc{overflow-wrap:break-word}',
    '.sct-desc table{border-collapse:collapse;margin:0 0 .8em}',
    '.sct-desc td,.sct-desc th{border:1px solid rgba(43,33,24,.25);padding:4px 8px}',
    '.sct-desc blockquote{margin:0 0 .8em;padding-left:12px;border-left:3px solid #C9B48A}',
    '@media (max-width:600px){',
    '.sct-pop-back{padding:0;align-items:flex-end}',
    '.sct-pop{max-width:none;max-height:none;height:100%;border-radius:0}',
    '.sct-pop-grip{display:block;width:44px;height:5px;border-radius:3px;background:rgba(43,33,24,.25);margin:8px auto 0;flex:none}',
    '.sct-pop-body{padding:14px 18px 16px}',
    '.sct-banner{width:calc(100% + 36px);margin:-14px -18px 14px}',
    '.sct-pop{transform:translateY(30px)}',
    '}',
    'body.sct-pop-lock{overflow:hidden}'
  ].join('');

  function injectCSS() {
    if (document.getElementById('sct-pop-css')) return;
    var s = document.createElement('style');
    s.id = 'sct-pop-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // A link or image address is allowed if it is web (http/https), site-relative, or (links only) email.
  function safeURL(u, allowMail) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^(https?:)?\/\//i.test(u) || /^[\/.#?]/.test(u) || (allowMail && /^mailto:/i.test(u))) return u;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) return u; // a plain relative address
    return '';
  }

  // ---------- Safe HTML ----------
  var KEEP = { P: 1, BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, S: 1, SMALL: 1, SUP: 1, SUB: 1, SPAN: 1,
    H3: 1, H4: 1, UL: 1, OL: 1, LI: 1, A: 1, IMG: 1, BLOCKQUOTE: 1, HR: 1, FIGURE: 1, FIGCAPTION: 1,
    TABLE: 1, THEAD: 1, TBODY: 1, TR: 1, TH: 1, TD: 1 };
  var DROP = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, FORM: 1, INPUT: 1, BUTTON: 1, SELECT: 1,
    TEXTAREA: 1, SVG: 1, MATH: 1, LINK: 1, META: 1, BASE: 1, NOSCRIPT: 1, TEMPLATE: 1, FRAME: 1, FRAMESET: 1, AUDIO: 1, VIDEO: 1 };
  var ATTRS = { A: ['href', 'title'], IMG: ['src', 'alt', 'title', 'width', 'height'], TD: ['colspan', 'rowspan'], TH: ['colspan', 'rowspan'] };

  function cleanNode(node) {
    var kids = Array.prototype.slice.call(node.childNodes);
    for (var i = 0; i < kids.length; i++) {
      var n = kids[i];
      if (n.nodeType === 3) continue;                 // text
      if (n.nodeType !== 1) { node.removeChild(n); continue; } // comments etc.
      var tag = n.tagName.toUpperCase();
      if (DROP[tag]) { node.removeChild(n); continue; }
      cleanNode(n);
      if (!KEEP[tag]) {                               // unknown tag: keep its text, drop the tag
        while (n.firstChild) node.insertBefore(n.firstChild, n);
        node.removeChild(n);
        continue;
      }
      var allow = ATTRS[tag] || [];
      Array.prototype.slice.call(n.attributes).forEach(function (a) {
        if (allow.indexOf(a.name.toLowerCase()) < 0) n.removeAttribute(a.name);
      });
      if (tag === 'A') {
        var h = safeURL(n.getAttribute('href'), true);
        if (h) { n.setAttribute('href', h); n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener'); }
        else n.removeAttribute('href');
      }
      if (tag === 'IMG') {
        var s = safeURL(n.getAttribute('src'));
        if (s) { n.setAttribute('src', s); n.setAttribute('loading', 'lazy'); } else node.removeChild(n);
      }
    }
  }

  // Text from the sheet as safe HTML. Plain text (no tags) gets paragraphs and line breaks.
  function richText(s) {
    s = String(s || '').trim();
    if (!s) return '';
    if (!/<[a-z!\/]/i.test(s)) {
      return s.split(/\n\s*\n/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
    }
    var doc = new DOMParser().parseFromString('<div>' + s + '</div>', 'text/html');
    var root = doc.body.firstChild;
    cleanNode(root);
    return root.innerHTML;
  }

  // ---------- Dates ----------
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(s) {
    s = String(s || '').trim();
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s), y, mo, d;
    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s))) { mo = +m[1]; d = +m[2]; y = +m[3]; if (y < 100) y += 2000; }
    else return s;
    if (!(mo >= 1 && mo <= 12)) return s;
    return MONTHS[mo - 1] + ' ' + d + ', ' + y;
  }

  // ---------- The window ----------
  var back, box, body, foot, isOpen = false, pushed = false, skipPop = 0, onAct = null, onClose = null;

  function build() {
    injectCSS();
    back = document.createElement('div');
    back.className = 'sct-pop-back';
    back.innerHTML = '<div class="sct-pop" role="dialog" aria-modal="true"><div class="sct-pop-grip"></div>' +
      '<button type="button" class="sct-pop-x" aria-label="Close">\u00d7</button>' +
      '<div class="sct-pop-body"></div><div class="sct-pop-foot"></div></div>';
    box = back.firstChild;
    body = box.querySelector('.sct-pop-body');
    foot = box.querySelector('.sct-pop-foot');
    back.addEventListener('click', function (e) {
      if (e.target === back) { close(); return; }
      var a = e.target.closest ? e.target.closest('[data-act]') : null;
      if (a && box.contains(a) && onAct) { e.preventDefault(); onAct(a.getAttribute('data-act'), a.getAttribute('data-arg')); }
    });
    box.querySelector('.sct-pop-x').addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
    }, true);
    window.addEventListener('popstate', function () {
      // Our own history.back() from close() arrives later; it must not close a newer pop-up.
      if (skipPop > 0) { skipPop--; return; }
      if (isOpen && pushed) { pushed = false; close(true); }
    });
    swipe();
  }

  // Phones: a downward swipe from the top of the window closes it.
  function swipe() {
    var y0 = null, dy = 0;
    box.addEventListener('touchstart', function (e) {
      if (window.innerWidth > 600 || body.scrollTop > 0 || e.touches.length !== 1) { y0 = null; return; }
      y0 = e.touches[0].clientY; dy = 0;
    }, { passive: true });
    box.addEventListener('touchmove', function (e) {
      if (y0 === null) return;
      dy = e.touches[0].clientY - y0;
      if (dy > 0) box.style.transform = 'translateY(' + dy + 'px)';
    }, { passive: true });
    box.addEventListener('touchend', function () {
      if (y0 === null) return;
      box.style.transform = '';
      if (dy > 90) close();
      y0 = null;
    });
  }

  // content: { body: html, foot: html }; act(name, arg) handles [data-act] clicks.
  function open(content, act, closed) {
    if (!back) build();
    onAct = act; onClose = closed;
    show(content);
    if (!isOpen) {
      isOpen = true;
      document.body.appendChild(back);
      document.body.classList.add('sct-pop-lock');
      back.offsetWidth; // start the fade from the closed state
      back.classList.add('sct-open');
      try { history.pushState({ sctPop: 1 }, ''); pushed = true; } catch (e) { pushed = false; }
      box.querySelector('.sct-pop-x').focus({ preventScroll: true });
    }
  }

  function show(content) {
    body.innerHTML = content.body || '';
    foot.innerHTML = content.foot || '';
    body.scrollTop = 0;
  }

  function close(fromHistory) {
    if (!isOpen) return;
    isOpen = false;
    back.classList.remove('sct-open');
    document.body.classList.remove('sct-pop-lock');
    if (back.parentNode) back.parentNode.removeChild(back);
    if (pushed && fromHistory !== true) { pushed = false; skipPop++; try { history.back(); } catch (e) { skipPop--; } }
    if (onClose) onClose();
  }

  window.SayariiTrackerPopup = { open: open, show: show, close: close, isOpen: function () { return isOpen; },
    richText: richText, esc: esc, safeURL: safeURL, fmtDate: fmtDate };
})();
