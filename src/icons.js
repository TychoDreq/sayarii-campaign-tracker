/* Sayarii Campaign Tracker: marker artwork.
   Glyphs are drawn on a 24 x 24 grid as strokes in the current colour.
   Landmark badges, session pins and the route marker are built from them. */
(function (root) {
  'use strict';

  var COLORS = {
    ink: '#2B2118',
    parchment: '#F4E8CC',
    sets: { desert: '#B7772F', jungle: '#2E6B3F', shared: '#5E5568' },
    latest: '#C8361F',
    past: '#8A7A66'
  };

  // type label -> { set, d: [path data], fill: [path data drawn filled] }
  var GLYPHS = {
    // Desert set
    'City': { set: 'desert', d: [
      'M9 21V6h1V4.5h1.25V6h1.5V4.5H14V6h1v15',
      'M9 12H7.5v-1.5H6V12H4.5v-1.5H3V21',
      'M15 12h1.5v-1.5H18V12h1.5v-1.5H21V21',
      'M2 21h20', 'M11 21v-2.5a1 1 0 0 1 2 0V21', 'M12 9v1.5'] },
    'Town / Village': { set: 'desert', d: [
      'M4 20V11l8-6 8 6v9z', 'M10 20v-5h4v5', 'M2.5 20h19'] },
    'Camp / Oasis': { set: 'desert', d: [
      'M7 21c0-4.5.8-8.5 2-11.5', 'M9 9.5C7.5 7.5 4.5 7.2 3 9', 'M9 9.5c.8-2.8 3.6-3.8 5.8-2.8',
      'M9 9.5C8.6 6.8 6.8 5 4.5 5', 'M12.5 21l4.25-8L21 21z', 'M16.75 17.5V21', 'M2 21h20'] },
    'Port / Sand-port': { set: 'desert', d: [
      'M12 3.4a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2z', 'M12 6.6V20.5', 'M8.5 9.5h7',
      'M5 14c0 3.6 3.1 6.5 7 6.5s7-2.9 7-6.5', 'M3.5 15.5L5 14l1.5 1.5', 'M17.5 15.5L19 14l1.5 1.5'] },
    'Ruin': { set: 'desert', d: [
      'M2.5 21h19', 'M6 21V9', 'M10 21V9', 'M4.8 9h6.4', 'M5.5 9V6.8h5V9',
      'M14 21v-7.2l1.3-1.3 1.1 1.7 1.6-1.4V21', 'M18.6 21v-1.8h2.6V21'] },
    'Shrine / Temple': { set: 'desert', d: [
      'M12 21c-3.4 0-6-2.3-6-5.5 0-3 2-4.6 3-7.2 1 1.5 1.5 2.6 1.5 4.1 1.1-1 1.6-3.1 1.1-6.4 3 2 6.4 5.6 6.4 9.5 0 3.2-2.6 5.5-6 5.5z',
      'M12 21c-1.5 0-2.6-1-2.6-2.5 0-1.5 1.5-2.6 2.6-4.1 1.1 1.5 2.6 2.6 2.6 4.1S13.5 21 12 21z'] },
    'Lair / Dungeon': { set: 'desert', d: [
      'M2 20h20', 'M3.5 20c1-6 4.3-11 8.5-11s7.5 5 8.5 11'],
      fill: ['M7.8 20c0-3.7 1.9-6.2 4.2-6.2s4.2 2.5 4.2 6.2z'] },
    'Wreck': { set: 'desert', d: [
      'M2.5 14.5h7.5l-1.2 4.2H4.6z', 'M12.5 13.4l8-2.2-1.4 5-5.3 1.3z', 'M7.5 14.5V7.5l2.5 2.2',
      'M2 21.3c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0 3 1 4.5 0'] },

    // Jungle set
    'Permanent Camp': { set: 'jungle', d: [
      'M3 21v-8l1.5-2L6 13v8', 'M18 21v-8l1.5-2L21 13v8', 'M6 15.5h2.5', 'M15.5 15.5H18',
      'M8 21l4-7 4 7z', 'M12 14V8.5l3.2 1.1L12 10.7', 'M2 21h20'] },
    'Facility': { set: 'jungle', d: [
      'M3 20.5h18', 'M5 20.5a7 7 0 0 1 14 0', 'M12 13.5V8', 'M10 20.5v-2h4v2'],
      raw: '<ellipse cx="12" cy="15.6" rx="10" ry="2.7" transform="rotate(-14 12 15.6)"/>',
      fill: ['M12 4.6a1.4 1.4 0 1 1 0 2.8a1.4 1.4 0 1 1 0-2.8z'] },
    'Camp': { set: 'jungle', d: [
      'M3.5 20l8.5-13 8.5 13z', 'M9.5 20L12 15.5l2.5 4.5', 'M11 5.4l1 1.6 1-1.6', 'M2 20h20'] },
    'Stilt Village': { set: 'jungle', d: [
      'M4.5 10.5L12 4.5l7.5 6z', 'M7 10.5V15h10v-4.5', 'M4.5 15h15', 'M7 15v6', 'M12 15v6', 'M17 15v6',
      'M2.5 19.5c1.2.8 2.3.8 3.5 0', 'M18 19.5c1.2.8 2.3.8 3.5 0'] },
    'Overgrown Ruin': { set: 'jungle', d: [
      'M5 21V10a7 7 0 0 1 9.2-6.6', 'M19 21V9.5', 'M9 21v-8.5a3 3 0 0 1 6 0V21', 'M3 21h18',
      'M14.2 3.4c2.6 1 3.6 3.6 2.6 5.6', 'M19 11c1.6.8 1.6 2.2 0 3s-1.6 2.2 0 3', 'M20.3 12.3l1.5-.9', 'M20.3 15.7l1.5.6',
      'M5 13.5l-2-1.3', 'M5 16.8l-2.1-.2', 'M6.6 6.4c-1 1.2-.6 2.6.6 3.1'] },
    'River Crossing': { set: 'jungle', d: [
      'M3 5.5v7', 'M21 5.5v7', 'M3 7c3 3.4 15 3.4 18 0', 'M3 10.5c3 3.4 15 3.4 18 0',
      'M7.5 8.9v3.6', 'M12 9.6v3.6', 'M16.5 8.9v3.6',
      'M2 17.5c1.7-1 3.3-1 5 0s3.3 1 5 0 3.3-1 5 0 3.3 1 5 0',
      'M2 21c1.7-1 3.3-1 5 0s3.3 1 5 0 3.3-1 5 0 3.3 1 5 0'] },
    'Waterfall / Spring': { set: 'jungle', d: [
      'M3 5h18', 'M9 5v10.5', 'M12 5v12.5', 'M15 5v10.5', 'M4 19.5c2.5 1.7 13.5 1.7 16 0',
      'M6.8 16.8L5.6 15.4', 'M17.2 16.8l1.2-1.4'] },
    'Great Tree': { set: 'jungle', d: [
      'M12 3c-2.5 0-4 1.6-4 3.2C6 6.5 4.5 8 4.5 10c0 2.2 1.8 3.5 4 3.5h7c2.2 0 4-1.3 4-3.5 0-2-1.5-3.5-3.5-3.8C16 4.6 14.5 3 12 3z',
      'M10.5 21c.5-2.8.5-5.4 0-7.5', 'M13.5 21c-.5-2.8-.5-5.4 0-7.5', 'M7.5 21c1.4-.6 2.4-.9 3-.9', 'M16.5 21c-1.4-.6-2.4-.9-3-.9'] },
    'Lair / Nest': { set: 'jungle', d: [
      'M6.5 4c1.2 5 1 10.5-1.3 16', 'M12 3c1.2 6 1 11.5-1.3 18', 'M17.5 4c1.2 5 1 10.5-1.3 16'] },
    'Trail Marker': { set: 'jungle', d: [
      'M12 3v18', 'M9 21h6', 'M12 5.5h6.5l2 2-2 2H12', 'M12 12H5.5l-2 2 2 2H12'] },

    // Shared
    'Wonder': { set: 'shared', d: [
      'M11 4c.8 4.5 3.3 7 8.5 8.5-5.2 1.5-7.7 4-8.5 8.5-.8-4.5-3.3-7-8.5-8.5C7.7 11 10.2 8.5 11 4z',
      'M19 2.5v4', 'M17 4.5h4'] },
    'Danger': { set: 'shared', d: [
      'M12 3.5c-4.2 0-7 2.8-7 6.5 0 2.2 1 3.8 2.5 4.8V18h9v-3.2c1.5-1 2.5-2.6 2.5-4.8 0-3.7-2.8-6.5-7-6.5z',
      'M10 18v2.5', 'M12 18v2.5', 'M14 18v2.5', 'M8.5 20.5h7'],
      fill: ['M9.3 9a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2z', 'M14.7 9a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2z',
             'M12 13.2l.9 1.7h-1.8z'] }
  };

  function glyphPaths(type, color) {
    var g = GLYPHS[type];
    if (!g) return '';
    var out = '<g fill="none" stroke="' + color + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">';
    g.d.forEach(function (p) { out += '<path d="' + p + '"/>'; });
    out += (g.raw || '') + '</g>';
    (g.fill || []).forEach(function (p) { out += '<path d="' + p + '" fill="' + color + '"/>'; });
    return out;
  }

  // Round landmark badge. size = rendered pixels. status: Active | Abandoned | Destroyed | Unknown
  function landmarkBadge(type, opts) {
    opts = opts || {};
    var size = opts.size || 36;
    var g = GLYPHS[type] || GLYPHS['Wonder'];
    var frame = COLORS.sets[g.set];
    var faded = opts.status === 'Abandoned' || opts.status === 'Destroyed';
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="' + size + '" height="' + size + '"' +
      (faded ? ' opacity="0.6"' : '') + ' role="img" aria-label="' + type + '">' +
      '<circle cx="20" cy="20" r="18.5" fill="' + COLORS.ink + '" fill-opacity="0.35"/>' +
      '<circle cx="20" cy="20" r="17" fill="' + COLORS.parchment + '" stroke="' + frame + '" stroke-width="3"/>' +
      '<g transform="translate(8 8)">' + glyphPaths(type, COLORS.ink) + '</g>';
    if (opts.status === 'Destroyed') {
      s += '<path d="M9 31L31 9" stroke="' + COLORS.latest + '" stroke-width="2.6" stroke-linecap="round"/>';
    }
    if (opts.status === 'Unknown') {
      s += '<circle cx="32" cy="8" r="6" fill="' + COLORS.ink + '"/>' +
        '<text x="32" y="11.2" text-anchor="middle" font-family="Georgia,serif" font-size="9" font-weight="700" fill="' + COLORS.parchment + '">?</text>';
    }
    return s + '</svg>';
  }

  // Teardrop session pin. label like "12.2"; state: latest | past; count adds a stop-count bubble.
  function sessionPin(label, opts) {
    opts = opts || {};
    var color = opts.state === 'latest' ? COLORS.latest : COLORS.past;
    var w = opts.size || 34, h = Math.round(w * 44 / 34);
    var fs = String(label).length > 3 ? 10.5 : 12.5;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -8 46 54" width="' + (w + 12) + '" height="' + (h + 10) + '" role="img" aria-label="Session ' + label + '">' +
      '<path d="M17 43.5S2 28.6 2 17.4C2 9 8.7 2.5 17 2.5S32 9 32 17.4C32 28.6 17 43.5 17 43.5z" fill="' + COLORS.ink + '" fill-opacity="0.3" transform="translate(1 1.5)"/>' +
      '<path d="M17 43.5S2 28.6 2 17.4C2 9 8.7 2.5 17 2.5S32 9 32 17.4C32 28.6 17 43.5 17 43.5z" fill="' + color + '" stroke="' + COLORS.parchment + '" stroke-width="2"/>' +
      '<text x="17" y="' + (17.4 + fs / 2.9) + '" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="' + fs + '" fill="#FFFFFF">' + label + '</text>';
    if (opts.count) {
      s += '<circle cx="31" cy="3" r="7.5" fill="' + COLORS.parchment + '" stroke="' + color + '" stroke-width="2"/>' +
        '<text x="31" y="6.4" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="9.5" fill="' + COLORS.ink + '">' + opts.count + '</text>';
    }
    return s + '</svg>';
  }

  // Small chip where the route leaves for (or arrives from) another map.
  function routeLink(text, dir) {
    var arrow = dir === 'from'
      ? '<path d="M14 6H4M8 2L4 6l4 4" />'
      : '<path d="M2 6h10M8 2l4 4-4 4" />';
    return '<span class="sct-routelink"><svg viewBox="0 0 14 12" width="14" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      arrow + '</svg>' + text + '</span>';
  }

  root.SayariiTrackerIcons = { COLORS: COLORS, GLYPHS: GLYPHS, glyphPaths: glyphPaths,
    landmarkBadge: landmarkBadge, sessionPin: sessionPin, routeLink: routeLink };
})(typeof window !== 'undefined' ? window : this);
