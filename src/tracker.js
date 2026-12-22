/* Sayarii Campaign Tracker: page setup.
   Stage 1 (foundation): each .sayarii-tracker element gets a map engine.
   Later stages add the sheet data, markers, pop-ups, route, tabs and editor mode. */
(function () {
  'use strict';

  var Engine = window.SayariiTrackerEngine;
  var VERSION = '0.1.0';

  function Tracker(el) {
    this.el = el;
    this.id = el.getAttribute('data-tracker') || el.id || 'tracker';
    el.classList.add('sct-tracker');
    var mapEl = document.createElement('div');
    // Pass the map settings straight through to the engine.
    ['src', 'srcMobile', 'height', 'width', 'maxZoom', 'maxZoomTouch', 'zoom', 'center',
      'grid', 'gridShow', 'gridInset', 'gridOffset', 'setup', 'alt'].forEach(function (k) {
      if (el.dataset[k] !== undefined) mapEl.dataset[k] = el.dataset[k];
    });
    el.innerHTML = '';
    el.appendChild(mapEl);
    this.map = new Engine.MapEngine(mapEl);
  }

  function init() {
    Engine.injectCSS();
    var els = document.querySelectorAll('.sayarii-tracker:not([data-sct-ready])');
    for (var i = 0; i < els.length; i++) {
      els[i].setAttribute('data-sct-ready', '1');
      els[i]._sayariiTracker = new Tracker(els[i]);
    }
  }

  window.SayariiTracker = { version: VERSION, init: init, icons: window.SayariiTrackerIcons };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
