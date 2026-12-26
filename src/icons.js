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
