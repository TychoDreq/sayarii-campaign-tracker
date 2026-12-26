/*!
 * Sayarii Campaign Tracker
 * Map-based campaign record: session routes, encounters and landmarks from a Google Sheet.
 * https://github.com/TychoDreq/sayarii-campaign-tracker
 * Built file: edit the files in src/ and run build.py, not this file.
 */
/* Sayarii Campaign Tracker: marker artwork.
   Glyphs are drawn on a 24 x 24 grid as strokes in the current colour.
   Landmark badges, session pins and the route marker are built from them. */
(function (root) {
  'use strict';

  var COLORS = {
    ink: '#2B2118',
    parchment: '#F4E8CC',
    sets: { desert: '#B7772F', jungle: '#2E6B3F', urban: '#3F5A7A', shared: '#5E5568', world: '#1E5A6E' },
    latest: '#C8361F',
    past: '#8A7A66'
  };

  // type label -> { set, d: [path data], fill: [path data drawn filled] }
  var GLYPHS = {
    // World set: navigation markers for the world map, ranked like the painted map's own key
    // (star = capital, diamond = major city, dot = town, circle = village). Region is a name plate.
    'Region': { set: 'world', shape: 'plate', d: [] },
    'Capital': { set: 'world', shape: 'star', d: [] },
    'Major City': { set: 'world', shape: 'diamond', d: [] },
    'Large Settlement': { set: 'world', shape: 'bullseye', d: [] },
    'Floating City': { set: 'world', shape: 'floating', d: [] },
    'Excavation City': { set: 'world', shape: 'hollow', d: [] },
    'Ruins': { set: 'world', d: [
      'M2.5 21h19', 'M4.5 21V8.5', 'M8.5 21V8.5', 'M3.2 8.5h6.6', 'M3.8 8.5V6.6h5.4v1.9',
      'M12 21v-6.5l1.4-1.2 1 1.4 1.5-1.2V21', 'M17.5 21V10.5l1.3-1 .9 1.2 1.3-.8V21', 'M11 18h5', 'M16.8 15.5h4.4'] },
    'Town': { set: 'world', shape: 'dot', d: [] },
    'Village': { set: 'world', shape: 'ring', d: [] },
    'Island': { set: 'world', d: [
      'M2 18.5c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0 3 1 4.5 0', 'M5.5 15.5c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5',
      'M12 11V5.5', 'M12 5.5c-1.8-1.6-4.2-1.4-5.5.2', 'M12 5.5c1.8-1.6 4.2-1.4 5.5.2', 'M12 5.5c-.6 2-2.2 3-3.8 3.2'] },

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

    // Urban set
    'Shop': { set: 'urban', d: [
      'M3 9l2-5h14l2 5', 'M3 9a2.25 2.25 0 0 0 4.5 0a2.25 2.25 0 0 0 4.5 0a2.25 2.25 0 0 0 4.5 0a2.25 2.25 0 0 0 4.5 0',
      'M5 11.5V20h14v-8.5', 'M10 20v-4.5h4V20', 'M2.5 20h19'] },
    'Market': { set: 'urban', d: [
      'M2.5 11L7 5l4.5 6z', 'M12.5 11L17 5l4.5 6z', 'M4 11v9', 'M10 11v9', 'M14 11v9', 'M20 11v9', 'M3 15.5h18', 'M2 20h20'] },
    'Inn / Tavern': { set: 'urban', d: [
      'M6 7.5h9v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z', 'M15 10.5h2.5a2 2 0 0 1 2 2v2.5a2 2 0 0 1-2 2H15',
      'M5.5 7.5c0-2 1.6-3 3-2.4C9.3 3.8 11 3.5 12.2 4.5c1.2-.8 3.3-.3 3.3 3', 'M9 11v6.5', 'M12 11v6.5'] },
    'Stable': { set: 'urban', d: [
      'M6.5 20C5.2 16.5 4.5 14 4.5 11.5a7.5 7.5 0 0 1 15 0c0 2.5-.7 5-2 8.5',
      'M9.5 19.5c-.9-3-1.4-5-1.4-7.6a3.9 3.9 0 0 1 7.8 0c0 2.6-.5 4.6-1.4 7.6', 'M6.5 20h3', 'M14.5 19.5h3'],
      fill: ['M6.2 11.3a.75.75 0 1 1 0 1.5a.75.75 0 1 1 0-1.5z', 'M17.8 11.3a.75.75 0 1 1 0 1.5a.75.75 0 1 1 0-1.5z',
             'M6.9 15.3a.75.75 0 1 1 0 1.5a.75.75 0 1 1 0-1.5z', 'M17.1 15.3a.75.75 0 1 1 0 1.5a.75.75 0 1 1 0-1.5z'] },
    'Bank': { set: 'urban', d: [
      'M3 9.5L12 4l9 5.5z', 'M4.5 11.5h15', 'M6 11.5v6.5', 'M10 11.5v6.5', 'M14 11.5v6.5', 'M18 11.5v6.5', 'M4 19.5h16', 'M3 21h18'],
      fill: ['M12 6.6a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4z'] },
    'Guildhall': { set: 'urban', d: [
      'M5 20v-9h14v9', 'M3.5 11L12 5.5l8.5 5.5', 'M12 5.5v-3', 'M12 2.5h4.2l-1.2 1.3 1.2 1.3H12', 'M10.5 20v-3a1.5 1.5 0 0 1 3 0v3', 'M3 20h18'] },
    'Workshop': { set: 'urban', d: [
      'M3.5 12h12c-.4 1.9-1.9 3-4 3.3V18h2.5v2.5H7V18h2.5v-2.7C6.3 15 4.3 13.9 3.5 12z', 'M14.5 9.5l5-5', 'M17.3 2.6l4.1 4.1-1.4 1.4-4.1-4.1z'] },
    'Warehouse': { set: 'urban', d: [
      'M3 20.5v-7h8v7z', 'M13 20.5v-7h8v7z', 'M8 13.5v-7h8v7', 'M3 13.5l8 7', 'M13 13.5l8 7', 'M8 6.5l8 7'] },
    'Dock / Wharf': { set: 'urban', d: [
      'M2 11.5h20', 'M5 11.5v6', 'M11 11.5v6', 'M17 11.5v6', 'M14 11.5V9a1.5 1.5 0 0 1 3 0v2.5',
      'M2 20.5c1.7-1 3.3-1 5 0s3.3 1 5 0 3.3-1 5 0 3.3 1 5 0'] },
    'Gate': { set: 'urban', d: [
      'M3 21V6h4v4h10V6h4v15', 'M3 6V4.2h1.5V6', 'M5.5 6V4.2H7V6', 'M17 6V4.2h1.5V6', 'M19.5 6V4.2H21V6',
      'M9 21v-5a3 3 0 0 1 6 0v5', 'M11 15.3V21', 'M13 15.3V21', 'M2 21h20'] },
    'Palace / Hall': { set: 'urban', d: [
      'M7 12a5 5 0 0 1 10 0', 'M12 7V5', 'M5 12h14v8H5z', 'M8.5 14v6', 'M12 14v6', 'M15.5 14v6', 'M3 20h18'],
      fill: ['M12 3.2a1 1 0 1 1 0 2a1 1 0 1 1 0-2z'] },
    'Residence': { set: 'urban', d: [
      'M7 21V9l5-5 5 5v12', 'M15 6.8V4.5h1.6v4', 'M9.6 11h1.2', 'M13.2 11h1.2', 'M9.6 14.5h1.2', 'M13.2 14.5h1.2', 'M11 21v-3.2h2V21', 'M4 21h16'] },
    'School / Library': { set: 'urban', d: [
      'M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z', 'M12 6.5v13',
      'M6 8.7c1.6-.1 3 .2 4 .7', 'M6 11.7c1.6-.1 3 .2 4 .7', 'M18 8.7c-1.6-.1-3 .2-4 .7', 'M18 11.7c-1.6-.1-3 .2-4 .7'] },
    'Watch Post': { set: 'urban', d: [
      'M8 21l1-11h6l1 11', 'M6.5 10h11', 'M7.5 10L12 4.8 16.5 10', 'M10 14.5h4', 'M2.8 5.5l2.2 1', 'M21.2 5.5l-2.2 1', 'M5 21h14'],
      fill: ['M12 6.9a1.1 1.1 0 1 1 0 2.2a1.1 1.1 0 1 1 0-2.2z'] },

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

  // World-set shapes (star, diamond, dot, ring, plate), drawn in the world colour with a parchment edge.
  function worldShape(shape, type, size, faded) {
    var c = COLORS.sets.world, p = COLORS.parchment;
    var body = {
      star: '<path d="M20 3.5l4.6 10.2 11.1 1.1-8.3 7.4 2.4 10.9L20 27.4l-9.8 5.7 2.4-10.9-8.3-7.4 11.1-1.1z" fill="' + c + '" stroke="' + p + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<circle cx="20" cy="19.2" r="3" fill="' + p + '"/>',
      diamond: '<path d="M20 3.5L35.5 20 20 36.5 4.5 20z" fill="' + c + '" stroke="' + p + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M20 13.5L26.5 20 20 26.5 13.5 20z" fill="' + p + '"/>',
      dot: '<circle cx="20" cy="20" r="14" fill="' + c + '" stroke="' + p + '" stroke-width="3"/>',
      bullseye: '<circle cx="20" cy="20" r="15" fill="' + c + '" stroke="' + p + '" stroke-width="2.6"/>' +
        '<circle cx="20" cy="20" r="8" fill="' + p + '"/><circle cx="20" cy="20" r="4" fill="' + c + '"/>',
      floating: '<path d="M20 3.5L35.5 20 20 36.5 4.5 20z" fill="#5B3F7A" stroke="' + p + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M20 12.5L27.5 20 20 27.5 12.5 20z" fill="' + p + '"/>',
      hollow: '<path d="M20 3.5L35.5 20 20 36.5 4.5 20z" fill="' + p + '" stroke="' + c + '" stroke-width="4.5" stroke-linejoin="round"/>',
      ring: '<circle cx="20" cy="20" r="13.5" fill="' + p + '" stroke="' + c + '" stroke-width="5"/>',
      plate: '<rect x="2" y="11" width="36" height="18" rx="3" fill="' + c + '" stroke="' + p + '" stroke-width="2"/>' +
        '<path d="M8 20h24" stroke="' + p + '" stroke-width="2.4" stroke-linecap="round"/>'
    }[shape];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="' + size + '" height="' + size + '"' +
      (faded ? ' opacity="0.6"' : '') + ' role="img" aria-label="' + type + '">' +
      '<g transform="translate(.8 1.2)" opacity=".35">' + body.replace(/fill="#[0-9A-Fa-f]{6}"/g, 'fill="' + COLORS.ink + '"').replace(/stroke="#[0-9A-Fa-f]{6}"/g, 'stroke="' + COLORS.ink + '"') + '</g>' +
      body + '</svg>';
  }

  // A region's name plate on the map: an HTML label, sized by scale (1 = normal).
  function regionPlate(name, scale) {
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); };
    return '<span class="sct-plate" style="font-size:' + (13 * (scale || 1)).toFixed(1) + 'px">' + esc(name) + '</span>';
  }

  // Round landmark badge. size = rendered pixels. status: Active | Abandoned | Destroyed | Unknown
  function landmarkBadge(type, opts) {
    opts = opts || {};
    var size = opts.size || 36;
    var g = GLYPHS[type] || GLYPHS['Wonder'];
    if (g.shape) return worldShape(g.shape, type, size, opts.status === 'Abandoned' || opts.status === 'Destroyed');
    var frame = COLORS.sets[g.set];
    var faded = opts.status === 'Abandoned' || opts.status === 'Destroyed';
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="' + size + '" height="' + size + '"' +
      (faded ? ' opacity="0.6"' : '') + ' role="img" aria-label="' + type + '">' +
      '<circle cx="20" cy="20" r="18.5" fill="' + COLORS.ink + '" fill-opacity="0.35"/>' +
      '<circle cx="20" cy="20" r="17" fill="' + COLORS.parchment + '" stroke="' + frame + '" stroke-width="3"/>' +
      '<g transform="translate(8 8)">' + glyphPaths(GLYPHS[type] ? type : 'Wonder', COLORS.ink) + '</g>';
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

  // Several places too close together to show apart: a dark disc with their number.
  function groupPin(n, size) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="' + size + '" height="' + size + '" role="img" aria-label="' + n + ' places">' +
      '<circle cx="18" cy="18" r="16.5" fill="' + COLORS.parchment + '" stroke="' + COLORS.ink + '" stroke-width="1.5"/>' +
      '<circle cx="18" cy="18" r="13" fill="' + COLORS.ink + '"/>' +
      '<text x="18" y="22.6" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="' + (n > 99 ? 11 : 13) + '" fill="' + COLORS.parchment + '">' + n + '</text></svg>';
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
    landmarkBadge: landmarkBadge, regionPlate: regionPlate, sessionPin: sessionPin, groupPin: groupPin, routeLink: routeLink };
})(typeof window !== 'undefined' ? window : this);

/* Map engine for the Sayarii Campaign Tracker.
   Copied from the Sayarii Map Viewer v8 (TychoDreq/sayarii-tools) and renamed (sct- classes,
   no auto-start) so the tracker and the site-wide map viewer can run on the same page. */
(function () {
  'use strict';

  // Above this many pixels, phones and tablets may run short of memory just holding the picture.
  var LARGE_PIXELS = 40e6;
  // Upper bound on canvas size (device pixels), to stay inside iOS canvas limits.
  var MAX_CANVAS_PIXELS = 16e6;

  var CSS = [
    '.sct-root{position:relative;overflow:hidden;background:#1d1a16;border-radius:8px;user-select:none;-webkit-user-select:none;box-sizing:border-box;max-width:100%}',
    '.sct-view{position:absolute;inset:0;overflow:hidden;cursor:grab;touch-action:none}',
    '.sct-view.sct-drag{cursor:grabbing}',
    '.sct-canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}',
    '.sct-ctrl{position:absolute;top:10px;right:10px;display:flex;flex-direction:column;gap:6px;z-index:2}',
    '.sct-btn{width:36px;height:36px;border:0;border-radius:6px;background:rgba(255,250,240,.92);color:#2b2118;font:600 20px/36px system-ui,sans-serif;text-align:center;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.35);padding:0}',
    '.sct-btn:hover{background:#fff}',
    '.sct-btn.sct-on{background:#2b2118;color:#fff6e4}',
    '.sct-btn svg{width:18px;height:18px;vertical-align:middle}',
    '.sct-msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#d8c9a8;font:14px system-ui,sans-serif;text-align:center;padding:20px}',
    '.sct-setup{position:absolute;left:10px;bottom:10px;right:56px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;background:rgba(29,26,22,.88);color:#fff6e4;font:13px/1.4 system-ui,sans-serif;padding:8px 10px;border-radius:6px;z-index:2;user-select:text;-webkit-user-select:text}',
    '.sct-setup code{font:12px ui-monospace,Menlo,Consolas,monospace;color:#f3d9a4;overflow-wrap:anywhere}',
    '.sct-setup button{border:0;border-radius:4px;background:#f3d9a4;color:#2b2118;font:600 12px system-ui,sans-serif;padding:5px 10px;cursor:pointer}',
    '.sct-warn{flex-basis:100%;color:#ffb38a}',
    '.sct-cross{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;pointer-events:none;z-index:1}',
    '.sct-cross:before,.sct-cross:after{content:"";position:absolute;background:#fff;box-shadow:0 0 0 1px #2b2118}',
    '.sct-cross:before{left:10px;top:0;width:2px;height:22px}',
    '.sct-cross:after{top:10px;left:0;height:2px;width:22px}',
    '.sct-full{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;z-index:99999;border-radius:0}',
    'body.sct-lock{overflow:hidden}'
  ].join('');

  function injectCSS() {
    if (document.getElementById('sct-engine-css')) return;
    var s = document.createElement('style');
    s.id = 'sct-engine-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round1(v) { return Math.round(v * 10) / 10; }
  function isTrue(v) { return v !== undefined && v !== 'false' && v !== '0'; }
  function isTouchDevice() {
    return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || '')); // iPad reporting as a Mac
  }
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };

  // "50px", "0.3%", "50" (px) -> { v, pct }. Order: left, top, right, bottom.
  // One value = all sides; two = across, down; three = left, top, right; four = left, top, right, bottom.
  function parseInset(str) {
    var parts = (str || '').trim().split(/[\s,]+/).filter(Boolean).map(function (t) {
      var m = /^(-?[\d.]+)\s*(%|px)?$/i.exec(t);
      return m ? { v: parseFloat(m[1]), pct: m[2] === '%' } : { v: 0, pct: false };
    });
    if (!parts.length) return null;
    if (parts.length === 1) return [parts[0], parts[0], parts[0], parts[0]];
    if (parts.length === 2) return [parts[0], parts[1], parts[0], parts[1]];
    if (parts.length === 3) return [parts[0], parts[1], parts[2], parts[1]];
    return parts.slice(0, 4);
  }

  // Column letters like a spreadsheet: A..Z, AA, AB...
  function colName(i) {
    var s = '';
    i += 1;
    while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }
  function colIndex(letters) {
    var n = 0;
    letters = letters.toUpperCase();
    for (var i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
    return n - 1;
  }

  var ICON_FIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  var ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/><path d="M4 4l6 6M20 4l-6 6M4 20l6-6M20 20l-6-6"/></svg>';
  var ICON_HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/></svg>';
  var ICON_GRID = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="4" width="16" height="16"/><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/></svg>';

  // One decoded image per address, shared by every map that uses it.
  var images = {};
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

  function acquireImage(src, done, fail) {
    var e = images[src];
    if (!e) {
      e = images[src] = { img: new Image(), users: 0, ready: false, failed: false, waiting: [] };
      e.img.decoding = 'async';
      e.img.onload = function () {
        var go = function () {
          e.ready = true;
          var w = e.waiting; e.waiting = [];
          for (var i = 0; i < w.length; i++) w[i].done(e.img);
        };
        // Decode before the first paint so the first frame is smooth.
        if (e.img.decode) e.img.decode().then(go, go); else go();
      };
      e.img.onerror = function () {
        e.failed = true;
        var w = e.waiting; e.waiting = [];
        for (var i = 0; i < w.length; i++) w[i].fail();
      };
      e.img.src = src;
    }
    e.users++;
    if (e.ready) done(e.img);
    else if (e.failed) fail();
    else e.waiting.push({ done: done, fail: fail });
  }

  function releaseImage(src) {
    var e = images[src];
    if (!e) return;
    e.users--;
    if (e.users > 0) return;
    // Nobody is using it: drop it so the browser can free the memory.
    e.img.onload = e.img.onerror = null;
    e.img.src = BLANK;
    delete images[src];
  }

  function SayariiMap(el) {
    var d = el.dataset;
    var touch = isTouchDevice();
    this.el = el;
    // Phones and tablets get the smaller copy when one is given. Zoom and centre are
    // proportions of the image, so both copies should have the same shape.
    this.src = touch && d.srcMobile ? d.srcMobile : d.src;
    var desk = parseFloat(d.maxZoom || '2');
    this.maxZoom = touch && d.maxZoomTouch ? parseFloat(d.maxZoomTouch) : desk;
    if (!(this.maxZoom > 0)) this.maxZoom = 2;
    this.scale = 1;   // on-screen (CSS) pixels per image pixel
    this.x = 0; this.y = 0;
    this.pointers = {};
    this.ready = false;
    this.placed = false;   // has the starting view been applied yet?

    // Grid: "12x8" = 12 columns (A-L) by 8 rows (1-8).
    var g = /^\s*(\d+)\s*[x\u00d7,]\s*(\d+)\s*$/i.exec(d.grid || '');
    this.grid = g ? { cols: Math.max(1, +g[1]), rows: Math.max(1, +g[2]) } : null;
    this.inset = parseInset(d.gridInset);
    // Offset in fractions of one square, across and down.
    var off = (d.gridOffset || '').trim().split(/[\s,]+/).filter(Boolean).map(function (t) { return (parseFloat(t) || 0) / 100; });
    this.offset = { x: off.length ? off[0] : 0, y: off.length > 1 ? off[1] : (off.length ? off[0] : 0) };

    // Starting view.
    this.home = this.parseView(d.zoom, d.center);
    this.setup = isTrue(d.setup);

    el.classList.add('sct-root');
    el.style.width = d.width || el.style.width || '100%';
    el.style.height = d.height || el.style.height || '500px';
    el.innerHTML = '';

    this.view = document.createElement('div');
    this.view.className = 'sct-view';
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'sct-canvas';
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', d.alt || 'Map');
    this.ctx = this.canvas.getContext('2d');
    this.msg = document.createElement('div');
    this.msg.className = 'sct-msg';
    this.msg.textContent = this.src ? 'Loading map\u2026' : 'No map image set (add data-src).';
    this.view.appendChild(this.canvas);
    el.appendChild(this.view);
    el.appendChild(this.msg);
    this.buildControls();
    if (this.setup) this.buildSetup();
    if (this.grid && isTrue(d.gridShow)) this.setGrid(true);
    this.bind();
    this.watchVisibility();
  }

  // Load the image when the map comes within reach of the screen, and let go of it when the
  // map is far away (after a short pause, so quick scrolling back and forth doesn't reload).
  SayariiMap.prototype.watchVisibility = function () {
    var self = this;
    if (!this.src) return;
    if (!('IntersectionObserver' in window)) { this.load(); return; }
    var io = new IntersectionObserver(function (entries) {
      var near = false;
      for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) near = true;
      clearTimeout(self._unloadT);
      if (near) self.load();
      else self._unloadT = setTimeout(function () { self.unload(); }, 2000);
    }, { rootMargin: '1200px 0px' });
    io.observe(this.el);
  };

  SayariiMap.prototype.load = function () {
    if (this.holding) return;
    var self = this, src = this.src;
    this.holding = true;
    this.msg.textContent = 'Loading map\u2026';
    this.msg.style.display = '';
    acquireImage(src, function (img) {
      if (!self.holding || self.src !== src) return;
      self.img = img;
      self.nw = img.naturalWidth;
      self.nh = img.naturalHeight;
      self.msg.style.display = 'none';
      self.ready = true;
      self.tooBig = self.nw * self.nh > LARGE_PIXELS;
      if (self.tooBig && window.console && !self.warned) {
        self.warned = true;
        console.warn('Sayarii Map Viewer: ' + src + ' is ' + self.nw + ' x ' + self.nh +
          ' pixels. Maps over about 40 megapixels may struggle on phones and tablets; add a smaller data-src-mobile copy.');
      }
      self.resize();
      self.place();
    }, function () {
      self.msg.textContent = 'Could not load the map image. Check the Image URL on the Maps tab (or data-src).';
    });
  };

  // Let go of the image (keeping the current view) while the map is far off screen.
  SayariiMap.prototype.unload = function () {
    if (!this.holding || this.el.classList.contains('sct-full')) return;
    // Remember the last real view. (A hidden map measures 0 x 0, which would read as infinite zoom.)
    if (this.ready && this.placed) { var sz = this.size(); this.saved = sz.w && sz.h ? this.current() : (this.lastView || null); }
    this.stopTween();
    this.holding = false;
    this.ready = false;
    this.placed = false;
    this.img = null;
    releaseImage(this.src);
    // Shrink the canvas too, so it holds no memory while away.
    this.canvas.width = 1; this.canvas.height = 1;
  };

  // Apply the starting view the first time the map has both its image and a real size.
  SayariiMap.prototype.place = function () {
    if (this.placed || !this.ready) return;
    var s = this.size();
    if (!s.w || !s.h) return;
    this.placed = true;
    if (this.saved) { var v = this.saved; this.saved = null; this.setView(v, false); }
    else this.goHome(false);
  };

  // Turns data-zoom / data-center into { zoom, px, py } (px, py as 0-1 fractions of the image), or null.
  SayariiMap.prototype.parseView = function (zoomAttr, centerAttr) {
    if (zoomAttr === undefined && centerAttr === undefined) return null;
    var v = { zoom: parseFloat(zoomAttr) || 1, px: 0.5, py: 0.5 };
    var c = (centerAttr || '').trim();
    var cell = /^([A-Za-z]{1,3})\s*(\d+)$/.exec(c);
    var pct = /^(-?[\d.]+)\s*[, ]\s*(-?[\d.]+)$/.exec(c);
    if (cell) {
      var grid = this.grid || { cols: 10, rows: 10 };
      var col = clamp(colIndex(cell[1]), 0, grid.cols - 1);
      var row = clamp(parseInt(cell[2], 10) - 1, 0, grid.rows - 1);
      v.cell = { col: col, row: row, cols: grid.cols, rows: grid.rows };
    } else if (pct) {
      v.px = clamp(parseFloat(pct[1]) / 100, 0, 1);
      v.py = clamp(parseFloat(pct[2]) / 100, 0, 1);
    }
    return v;
  };

  SayariiMap.prototype.buildControls = function () {
    var self = this;
    var c = document.createElement('div');
    c.className = 'sct-ctrl';
    function btn(html, title, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sct-btn'; b.title = title;
      b.setAttribute('aria-label', title);
      b.innerHTML = html;
      b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      c.appendChild(b);
      return b;
    }
    btn('+', 'Zoom in', function () { self.zoomCenter(1.6); });
    btn('&minus;', 'Zoom out', function () { self.zoomCenter(1 / 1.6); });
    if (this.home) btn(ICON_HOME, 'Starting view', function () { self.goHome(true); });
    btn(ICON_FIT, 'Whole map', function () { self.fit(true); });
    if (this.grid) this.gridBtn = btn(ICON_GRID, 'Show grid', function () { self.setGrid(!self.gridOn); });
    btn(ICON_FULL, 'Full screen', function () { self.toggleFull(); });
    this.el.appendChild(c);
  };

  SayariiMap.prototype.buildSetup = function () {
    var self = this;
    var cross = document.createElement('div');
    cross.className = 'sct-cross';
    this.el.appendChild(cross);
    var bar = document.createElement('div');
    bar.className = 'sct-setup';
    this.setupBar = bar;
    this.setupText = document.createElement('span');
    this.setupCode = document.createElement('code');
    this.setupWarn = document.createElement('span');
    this.setupWarn.className = 'sct-warn';
    this.setupWarn.style.display = 'none';
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Copy';
    copy.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    copy.addEventListener('click', function (e) {
      e.stopPropagation();
      var text = self.setupCode.textContent;
      function done() { copy.textContent = 'Copied!'; setTimeout(function () { copy.textContent = 'Copy'; }, 1200); }
      function fallback() {
        var t = document.createElement('textarea');
        t.value = text; document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); done(); } catch (err) { /* select manually */ }
        document.body.removeChild(t);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else fallback();
    });
    bar.appendChild(this.setupText);
    bar.appendChild(this.setupCode);
    bar.appendChild(copy);
    bar.appendChild(this.setupWarn);
    this.el.appendChild(bar);
  };

  SayariiMap.prototype.setGrid = function (on) {
    this.gridOn = on;
    if (this.gridBtn) {
      this.gridBtn.classList.toggle('sct-on', on);
      this.gridBtn.title = on ? 'Hide grid' : 'Show grid';
      this.gridBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    this.render();
  };

  SayariiMap.prototype.size = function () {
    return { w: this.el.clientWidth, h: this.el.clientHeight };
  };

  // Match the canvas to the frame at the screen's pixel density (capped for memory).
  SayariiMap.prototype.resize = function () {
    var s = this.size();
    if (!s.w || !s.h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (s.w * s.h * dpr * dpr > MAX_CANVAS_PIXELS) dpr = Math.sqrt(MAX_CANVAS_PIXELS / (s.w * s.h));
    var cw = Math.round(s.w * dpr), ch = Math.round(s.h * dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    this.dpr = cw / s.w;
  };

  SayariiMap.prototype.fitScale = function () {
    var s = this.size();
    return Math.min(s.w / this.nw, s.h / this.nh);
  };

  SayariiMap.prototype.limits = function () {
    var f = this.fitScale();
    return { min: f, max: Math.max(f, this.maxZoom) };
  };

  // Keep the image on screen: centre it when smaller than the frame, otherwise no gaps at the edges.
  SayariiMap.prototype.constrain = function () {
    var s = this.size();
    var iw = this.nw * this.scale, ih = this.nh * this.scale;
    this.x = iw <= s.w ? (s.w - iw) / 2 : clamp(this.x, s.w - iw, 0);
    this.y = ih <= s.h ? (s.h - ih) / 2 : clamp(this.y, s.h - ih, 0);
  };

  // Ask for a redraw on the next frame (many changes per frame cost one draw).
  SayariiMap.prototype.render = function () {
    var self = this;
    if (this._raf) return;
    this._raf = raf(function () { self._raf = 0; self.draw(); });
  };

  SayariiMap.prototype.draw = function () {
    if (!this.ready || !this.placed) return;
    var s = this.size();
    if (!s.w || !s.h) return;
    this.constrain();
    var ctx = this.ctx, k = this.scale, dpr = this.dpr || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = this.busy ? 'medium' : 'high';

    // Copy only the part of the image that is in view.
    var sx0 = Math.max(0, -this.x / k), sy0 = Math.max(0, -this.y / k);
    var sx1 = Math.min(this.nw, (s.w - this.x) / k), sy1 = Math.min(this.nh, (s.h - this.y) / k);
    if (sx1 > sx0 && sy1 > sy0) {
      ctx.drawImage(this.img, sx0, sy0, sx1 - sx0, sy1 - sy0,
        this.x + sx0 * k, this.y + sy0 * k, (sx1 - sx0) * k, (sy1 - sy0) * k);
    }

    if (this.grid && this.gridOn) this.drawGrid(s);
    if (this.setup) this.updateSetup();
    this.lastView = this.current();
    if (this.afterDraw) this.afterDraw(ctx, s);
  };

  // The part of the image the grid covers, as 0-1 fractions: { x0, y0, x1, y1 }.
  // Pixel insets are measured on the image that is loaded, so use % when a mobile copy is used.
  SayariiMap.prototype.gridArea = function () {
    var a = { x0: 0, y0: 0, x1: 1, y1: 1 }, ins = this.inset, self = this;
    if (!ins || !this.nw) return a;
    function f(item, size) { return item.pct ? item.v / 100 : item.v / size; }
    a.x0 = f(ins[0], self.nw); a.y0 = f(ins[1], self.nh);
    a.x1 = 1 - f(ins[2], self.nw); a.y1 = 1 - f(ins[3], self.nh);
    if (a.x1 <= a.x0 || a.y1 <= a.y0) return { x0: 0, y0: 0, x1: 1, y1: 1 };
    return a;
  };

  // Where square A1 starts and how big a square is, as 0-1 fractions of the image.
  SayariiMap.prototype.gridLayout = function () {
    var a = this.gridArea(), g = this.grid || { cols: 10, rows: 10 };
    var cw = (a.x1 - a.x0) / g.cols, ch = (a.y1 - a.y0) / g.rows;
    return { x0: a.x0 + this.offset.x * cw, y0: a.y0 + this.offset.y * ch, cw: cw, ch: ch, cols: g.cols, rows: g.rows };
  };

  SayariiMap.prototype.drawGrid = function (s) {
    var ctx = this.ctx, k = this.scale, L = this.gridLayout();
    var IW = this.nw * k, IH = this.nh * k;           // image size on screen
    var cw = L.cw * IW, ch = L.ch * IH;               // square size on screen
    var ox = this.x + L.x0 * IW, oy = this.y + L.y0 * IH; // top-left of A1 on screen
    // Lines stay inside the image (and the inset area, if one is set).
    var A = this.gridArea();
    var left = Math.max(0, this.x + A.x0 * IW), right = Math.min(s.w, this.x + A.x1 * IW);
    var top = Math.max(0, this.y + A.y0 * IH), bottom = Math.min(s.h, this.y + A.y1 * IH);
    if (right <= left || bottom <= top || cw < 3 || ch < 3) return;
    var i, j, X, Y;

    ctx.beginPath();
    for (i = Math.ceil((left - ox) / cw); ox + i * cw <= right + 0.5; i++) {
      X = Math.round(ox + i * cw) + 0.5; ctx.moveTo(X, top); ctx.lineTo(X, bottom);
    }
    for (j = Math.ceil((top - oy) / ch); oy + j * ch <= bottom + 0.5; j++) {
      Y = Math.round(oy + j * ch) + 0.5; ctx.moveTo(left, Y); ctx.lineTo(right, Y);
    }
    ctx.strokeStyle = 'rgba(255,250,240,.7)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(43,33,24,.75)'; ctx.lineWidth = 1; ctx.stroke();

    // Labels in the top-left corner of each visible square (A1 to the last column and row).
    if (cw < 28 || ch < 20) return;
    ctx.font = '600 12px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textBaseline = 'top';
    var c0 = Math.max(0, Math.floor((left - ox) / cw)), c1 = Math.min(L.cols - 1, Math.floor((right - ox) / cw));
    var r0 = Math.max(0, Math.floor((top - oy) / ch)), r1 = Math.min(L.rows - 1, Math.floor((bottom - oy) / ch));
    for (j = r0; j <= r1; j++) {
      for (i = c0; i <= c1; i++) {
        var t = colName(i) + (j + 1), lx = ox + i * cw + 1, ly = oy + j * ch + 1;
        if (lx < left - 1 || ly < top - 1) continue;
        var tw = ctx.measureText(t).width;
        ctx.fillStyle = 'rgba(255,250,240,.85)';
        ctx.fillRect(lx, ly, tw + 10, 18);
        ctx.fillStyle = '#2b2118';
        ctx.fillText(t, lx + 5, ly + 3);
      }
    }
  };

  // Current view as { zoom, px, py }.
  SayariiMap.prototype.current = function () {
    var s = this.size();
    return {
      zoom: this.scale / this.fitScale(),
      px: clamp((s.w / 2 - this.x) / (this.nw * this.scale), 0, 1),
      py: clamp((s.h / 2 - this.y) / (this.nh * this.scale), 0, 1)
    };
  };

  SayariiMap.prototype.updateSetup = function () {
    var v = this.current();
    var z = round1(v.zoom), x = round1(v.px * 100), y = round1(v.py * 100);
    var cell = '';
    if (this.grid) {
      var G = this.gridLayout();
      var ci = Math.floor((v.px - G.x0) / G.cw), ri = Math.floor((v.py - G.y0) / G.ch);
      if (ci >= 0 && ci < G.cols && ri >= 0 && ri < G.rows) cell = colName(ci) + (ri + 1);
      else cell = 'outside grid';
    }
    if (this.setupFormat) {
      // The tracker words the bar for the sheet's Start zoom / Start center columns.
      var f = this.setupFormat(z, x, y, cell);
      this.setupText.textContent = f.text;
      this.setupCode.textContent = f.code;
    } else {
      this.setupText.textContent = 'Setup: centre ' + (cell ? cell + ' \u00b7 ' : '') + x + '%, ' + y + '% \u00b7 zoom ' + z;
      this.setupCode.textContent = 'data-zoom="' + z + '" data-center="' + x + ',' + y + '"';
    }
    var notes = [];
    if (this.inset && this.inset.some(function (i) { return !i.pct; })) {
      var a = this.gridArea(), r3 = function (n) { return Math.round(n * 1000) / 1000; };
      notes.push('Grid inset as percentages (works with a mobile copy too): data-grid-inset="' +
        r3(a.x0 * 100) + '% ' + r3(a.y0 * 100) + '% ' + r3((1 - a.x1) * 100) + '% ' + r3((1 - a.y1) * 100) + '%"');
    }
    if (notes.length) {
      this.setupWarn.textContent = notes.join(' ');
      this.setupWarn.style.display = '';
    }
  };

  // Mark the map as moving (faster, slightly softer drawing), and settle to full quality shortly after.
  SayariiMap.prototype.touchBusy = function () {
    var self = this;
    this.busy = true;
    clearTimeout(this._busyT);
    this._busyT = setTimeout(function () {
      if (Object.keys(self.pointers).length || self._tween) return self.touchBusy();
      self.busy = false;
      self.render();
    }, 160);
  };

  // Smoothly move from the current view to the one produced by change().
  SayariiMap.prototype.tween = function (change) {
    var self = this;
    var a = { s: this.scale, x: this.x, y: this.y };
    change();
    this.constrain();
    var b = { s: this.scale, x: this.x, y: this.y };
    this.scale = a.s; this.x = a.x; this.y = a.y;
    var t0 = null, dur = 300, id = {};
    this._tween = id;
    this.touchBusy();
    function step(t) {
      if (self._tween !== id) return; // replaced by a newer move
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      // Zoom moves evenly on a log scale; position follows.
      self.scale = a.s * Math.pow(b.s / a.s, e);
      self.x = a.x + (b.x - a.x) * e;
      self.y = a.y + (b.y - a.y) * e;
      self.draw();
      if (p < 1) raf(step); else self._tween = null;
    }
    raf(step);
  };

  SayariiMap.prototype.stopTween = function () { this._tween = null; };

  // Show a view: zoom (1 = whole map) centred on px, py (0-1 fractions of the image).
  SayariiMap.prototype.setView = function (v, anim) {
    if (!this.ready) return;
    var self = this;
    if (v.cell) {
      var G = this.gridLayout(), c = v.cell;
      v = { zoom: v.zoom, px: G.x0 + (c.col + 0.5) * G.cw, py: G.y0 + (c.row + 0.5) * G.ch };
    }
    function change() {
      var s = self.size(), L = self.limits();
      self.scale = clamp(self.fitScale() * v.zoom, L.min, L.max);
      self.x = s.w / 2 - v.px * self.nw * self.scale;
      self.y = s.h / 2 - v.py * self.nh * self.scale;
    }
    if (anim) this.tween(change);
    else { this.stopTween(); change(); this.render(); }
  };

  SayariiMap.prototype.fit = function (anim) {
    this.setView({ zoom: 1, px: 0.5, py: 0.5 }, anim);
  };

  SayariiMap.prototype.goHome = function (anim) {
    if (this.home) this.setView(this.home, anim);
    else this.fit(anim);
  };

  // Zoom keeping the map point under (cx, cy) fixed on screen.
  SayariiMap.prototype.zoomAt = function (factor, cx, cy) {
    if (!this.ready) return;
    var L = this.limits();
    var ns = clamp(this.scale * factor, L.min, L.max);
    var k = ns / this.scale;
    this.x = cx - (cx - this.x) * k;
    this.y = cy - (cy - this.y) * k;
    this.scale = ns;
  };

  SayariiMap.prototype.zoomCenter = function (factor) {
    var self = this, s = this.size();
    this.tween(function () { self.zoomAt(factor, s.w / 2, s.h / 2); });
  };

  // Full screen keeps the same spot in the middle of the view.
  SayariiMap.prototype.toggleFull = function () {
    var v = this.ready && this.placed ? this.current() : null;
    var on = !this.el.classList.contains('sct-full');
    this.el.classList.toggle('sct-full', on);
    document.body.classList.toggle('sct-lock', on);
    this.resize();
    if (v) this.setView(v, false);
  };

  SayariiMap.prototype.local = function (e) {
    var r = this.view.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  SayariiMap.prototype.bind = function () {
    var self = this, v = this.view;

    v.addEventListener('wheel', function (e) {
      if (!self.ready) return;
      e.preventDefault();
      self.stopTween();
      self.touchBusy();
      var p = self.local(e);
      // Normalise trackpads (small deltas) and mouse wheels (big deltas).
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      self.zoomAt(Math.exp(-dy * 0.0015), p.x, p.y);
      self.render();
    }, { passive: false });

    v.addEventListener('dblclick', function (e) {
      if (!self.ready) return;
      var p = self.local(e);
      self.tween(function () { self.zoomAt(e.shiftKey ? 1 / 2 : 2, p.x, p.y); });
    });

    var lastTap = 0;

    v.addEventListener('pointerdown', function (e) {
      if (!self.ready) return;
      v.setPointerCapture(e.pointerId);
      self.pointers[e.pointerId] = self.local(e);
      v.classList.add('sct-drag');
      self.stopTween();
      self.touchBusy();
      // Double-tap to zoom on touch screens.
      if (e.pointerType === 'touch' && Object.keys(self.pointers).length === 1) {
        var now = Date.now();
        if (now - lastTap < 300) {
          var p = self.local(e);
          self.tween(function () { self.zoomAt(2, p.x, p.y); });
          lastTap = 0;
        } else lastTap = now;
      }
      self.gesture = null;
    });

    v.addEventListener('pointermove', function (e) {
      var prev = self.pointers[e.pointerId];
      if (!prev) return;
      var cur = self.local(e);
      var ids = Object.keys(self.pointers);
      self.touchBusy();

      if (ids.length === 1) {
        if (self._tween) return;
        self.x += cur.x - prev.x;
        self.y += cur.y - prev.y;
        self.pointers[e.pointerId] = cur;
        self.render();
      } else if (ids.length >= 2) {
        self.pointers[e.pointerId] = cur;
        var a = self.pointers[ids[0]], b = self.pointers[ids[1]];
        var mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        var dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        if (self.gesture) {
          self.stopTween();
          self.x += mid.x - self.gesture.mid.x;
          self.y += mid.y - self.gesture.mid.y;
          self.zoomAt(dist / self.gesture.dist, mid.x, mid.y);
          self.render();
        }
        self.gesture = { mid: mid, dist: dist };
      }
    });

    function end(e) {
      delete self.pointers[e.pointerId];
      self.gesture = null;
      if (!Object.keys(self.pointers).length) v.classList.remove('sct-drag');
    }
    v.addEventListener('pointerup', end);
    v.addEventListener('pointercancel', end);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && self.el.classList.contains('sct-full')) self.toggleFull();
    });

    // Window resize, rotation, full screen, or a hidden map becoming visible.
    var onResize = function () {
      self.resize();
      if (!self.ready) return;
      if (!self.placed) { self.place(); return; }
      var L = self.limits();
      self.scale = clamp(self.scale, L.min, L.max);
      self.draw();
    };
    if (window.ResizeObserver) new ResizeObserver(onResize).observe(this.el);
    else window.addEventListener('resize', onResize);
  };

  // Extra hooks for the tracker: draw an overlay after each frame, and convert between
  // screen points and image fractions (0-1 across and down the image).
  SayariiMap.prototype.afterDraw = null;
  SayariiMap.prototype.toScreen = function (fx, fy) {
    return { x: this.x + fx * this.nw * this.scale, y: this.y + fy * this.nh * this.scale };
  };
  SayariiMap.prototype.toImage = function (sx, sy) {
    return { fx: (sx - this.x) / (this.nw * this.scale), fy: (sy - this.y) / (this.nh * this.scale) };
  };

  window.SayariiTrackerEngine = { MapEngine: SayariiMap, injectCSS: injectCSS };
})();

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
