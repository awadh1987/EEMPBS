/* EEMP BRAND STUDIO — procedural editorial plates.
   Classic script. Exposes window.MEDIA (manifest) and window.Plates (renderer).
   Every entry carries imageUrl: null — set a real photograph URL and the slot swaps with zero layout change. */
(function () {
  'use strict';

  /* ---------- palettes (warm studio grade, low contrast) ---------- */
  var PAL = {
    brera:     { wall: '#d8cbc0', floor: '#b8a395', obj: '#6e2f2a', obj2: '#b08a5a', dark: '#2a2220' },
    sable:     { wall: '#e6ddd0', floor: '#d6c0a0', obj: '#5d7b80', obj2: '#a9bdbc', dark: '#2c3b3d' },
    kestrel:   { wall: '#e4dacd', floor: '#c6b4a1', obj: '#8a6a52', obj2: '#cfc2ae', dark: '#3b3330' },
    vespera:   { wall: '#d9c7b0', floor: '#a88a6a', obj: '#9a5e2c', obj2: '#e3d1b4', dark: '#221a15' },
    lente:     { wall: '#e3dfda', floor: '#c4c3bd', obj: '#7c7f7c', obj2: '#d9d2c8', dark: '#232120' },
    forno:     { wall: '#ece0cc', floor: '#d6b78c', obj: '#b8703f', obj2: '#7f98a6', dark: '#3a2a20' },
    meridian:  { wall: '#e2ddd2', floor: '#bcb2a1', obj: '#3b4a49', obj2: '#c9a57a', dark: '#1d1c1b' },
    calma:     { wall: '#e8e3dc', floor: '#cfd0c4', obj: '#7f8c79', obj2: '#d8c3b3', dark: '#2b2d29' },
    stone:     { wall: '#e7e0da', floor: '#cdbfb3', obj: '#a2836d', obj2: '#e0d2c4', dark: '#2a2526' },
    night:     { wall: '#3a3332', floor: '#2a2424', obj: '#8a6f5c', obj2: '#c9b5a2', dark: '#141112' }
  };

  /* ---------- manifest ---------- */
  var MEDIA = {};
  function add(id, scene, pal, seed, alt) {
    MEDIA[id] = { id: id, scene: scene, palette: pal, seed: seed, imageUrl: null, alt: alt };
  }
  // Project plates
  add('palazzo-brera-hero', 'room', 'brera', 11, 'Oxblood leather armchair in afternoon Milan window light with an unlacquered brass room key resting on the armrest');
  add('palazzo-brera-banner', 'room', 'brera', 111, 'Sunlit 1920s Milanese hotel lobby with Venetian plaster walls, terrazzo floor, walnut concierge desk, and warm amber lamp');
  add('palazzo-brera-a', 'arch', 'brera', 12, 'Porter walking quietly down an amber-lit Milanese hotel corridor');
  add('palazzo-brera-cs1', 'still', 'brera', 112, 'Sand-cast unlacquered brass key fob, oxblood saddle leather swatch, lime plaster tile, and linen-stitched cotton menu stock');
  add('palazzo-brera-b', 'still', 'brera', 13, 'Intimate dining table at dusk with oxblood leather check presenter, crystal water glass, and porcelain espresso cup');
  add('palazzo-brera-c', 'drape', 'brera', 14, 'Linen-bound material specification book and sand-cast brass hardware samples laid out on the Milan studio table');

  add('sable-tide-hero', 'horizon', 'sable', 21, 'Low dawn sun over a calm Ligurian shoreline with a solitary early swimmer');
  add('sable-tide-banner', 'horizon', 'sable', 121, 'Empty coastal dunes and maritime pines meeting a glassy Mediterranean horizon at 6:30 AM');
  add('sable-tide-a', 'drape', 'sable', 22, 'Bare feet in cold morning surf holding damp sea-green and cream linen fabric');
  add('sable-tide-cs1', 'drape', 'sable', 122, 'Early swimmer wrapped in a salt-bleached oatmeal linen towel by a pale cedar boardwalk at sunrise');
  add('sable-tide-b', 'horizon', 'sable', 23, 'Matte sea-green and terracotta coastal fabrics draped across a sunlit limestone ledge beside reeds');
  add('sable-tide-c', 'stems', 'sable', 24, 'Salt-bleached linen swatches, uncoated cotton garment hangtags, and dawn prints on the Milan worktable');

  add('kestrel-kilns-hero', 'vessels', 'kestrel', 31, 'Potter placing a hand-thrown stoneware bowl onto a high pine drying shelf');
  add('kestrel-kilns-banner', 'vessels', 'kestrel', 131, 'Long rough-sawn pine drying racks filled with leather-hard thrown stoneware bowls and pitchers in diagonal sunlight');
  add('kestrel-kilns-a', 'tiles', 'kestrel', 32, 'Glaze test tiles arranged in a sunlit studio grid');
  add('kestrel-kilns-cs1', 'still', 'kestrel', 132, 'Clay-dusted hands pressing a solid brass foundry stamp into the damp foot-ring of a freshly thrown stoneware bowl');
  add('kestrel-kilns-b', 'vessels', 'kestrel', 33, 'Three finished hand-thrown stoneware vessels in oat glaze, wood-ash umber, and raw clay on a limestone plinth');
  add('kestrel-kilns-c', 'fold', 'kestrel', 34, 'Linen-bound chef sample box with unglazed clay shards alongside scored corrugated plastic-free shipping cradles');

  add('vespera-reserve-hero', 'bottle', 'vespera', 41, 'Amber rye bottle resting on a rickhouse timber bench in warm raking light');
  add('vespera-reserve-banner', 'arch', 'vespera', 141, 'Central wooden aisle of a historic whiskey rickhouse lined with towering charred oak barrels in slanting golden light');
  add('vespera-reserve-a', 'arch', 'vespera', 42, 'Bartender executing a slow pour of amber rye whiskey over clear ice at a dim timber bar');
  add('vespera-reserve-cs1', 'still', 'vespera', 142, 'Hand-turned charred oak barrel-stave bottle stopper beside whole golden rye grains, blank cotton label stock, and raw beeswax');
  add('vespera-reserve-b', 'still', 'vespera', 43, 'Hand-cut crystal rocks glass with amber rye over a carved ice sphere on a dark walnut tasting counter');
  add('vespera-reserve-c', 'bottle', 'vespera', 44, 'Wet-strength cotton label proofs, heavy flint glass bottle profiles, and charred oak stoppers tested beside a pewter ice bucket');

  add('lente-studio-hero', 'bust', 'lente', 51, 'Portrait in warm Montreal loft window light wearing translucent amber acetate eyeglasses');
  add('lente-studio-banner', 'room', 'lente', 151, 'Minimalist eyewear atelier with six handcrafted acetate frames aligned on a honed pale travertine consultation table');
  add('lente-studio-a', 'still', 'lente', 52, 'Artisan hands shaping a tortoiseshell acetate frame beside ground optical lenses');
  add('lente-studio-cs1', 'still', 'lente', 152, 'Translucent tortoiseshell, smoked-amber, and celadon acetate slabs overlapping beside convex glass lenses casting caustic light arcs');
  add('lente-studio-b', 'bust', 'lente', 53, 'Natural-light loft portrait wearing sculptural matte olive-horn acetate eyeglasses');

  add('forno-navigli-hero', 'tiles', 'forno', 61, 'Baker carrying a wooden tray of fresh loaves past ochre and cobalt glazed street tiles');
  add('forno-navigli-banner', 'room', 'forno', 161, 'Sun-drenched neighbourhood corner bakery with ochre and blue tiled counter and shelves of crusty sourdough loaves');
  add('forno-navigli-a', 'still', 'forno', 62, 'Flour-dusted baker hands scoring a proofed country sourdough boule on worn timber');
  add('forno-navigli-cs1', 'tiles', 'forno', 162, 'Hand-glazed ceramic architectural tiles in cobalt, ochre, sage, and terracotta arranged beside unbleached linen bread bags');
  add('forno-navigli-b', 'still', 'forno', 63, 'Dark-caramelized crusty sourdough loaves cooling on a wrought-iron rack in morning window light');

  add('meridian-editions-hero', 'fold', 'meridian', 71, 'Hand resting on a stack of muted cloth-bound architectural monographs');
  add('meridian-editions-banner', 'room', 'meridian', 171, 'Sunlit Montreal reading room oak table lined with cloth-bound editions in muted slate, terracotta, and sand linen');
  add('meridian-editions-a', 'horizon', 'meridian', 72, 'Solitary figure walking along a quiet coastal highway at dusk');
  add('meridian-editions-cs1', 'tiles', 'meridian', 172, 'Woven bookcloth swatches in slate, ochre, olive, and brick red beside smyth-sewn paper signatures and a bone folder');
  add('meridian-editions-b', 'horizon', 'meridian', 73, 'Open cream notebook and cloth-bound paperback on a train compartment window ledge passing misty hills at dusk');

  add('calma-care-hero', 'arch', 'calma', 81, 'Calm sage plaster architectural study in soft northern Italian daylight');
  add('calma-care-banner', 'room', 'calma', 181, 'Tranquil clinic reception lounge with curved bone and sage lime-plaster arches, oak seating, and olive branches');
  add('calma-care-a', 'stems', 'calma', 82, 'Fresh eucalyptus stems in a clear glass vase on a sunlit stone windowsill');
  add('calma-care-cs1', 'still', 'calma', 182, 'Folded oatmeal and sage linen beside a stoneware cup of herbal tea and smooth river stone on warm travertine');
  add('calma-care-b', 'bust', 'calma', 83, 'Two women in unhurried conversation over tea across a sunlit oak consultation table in a calm plaster room');
  // Method
  add('m-audit', 'bust', 'night', 91, 'Portrait study in low studio light');
  add('m-frame', 'fold', 'night', 92, 'Folded archival sheets on a dark table');
  add('m-craft', 'vessels', 'night', 93, 'Material vessels on a dark shelf');
  add('m-steward', 'stems', 'night', 94, 'Botanical stems in evening shadow');
  // Studio inline plates
  add('s-room', 'room', 'stone', 101, 'Studio corner with tall north window light');
  add('s-sea', 'horizon', 'sable', 102, 'Coastal morning horizon');
  add('s-pots', 'vessels', 'stone', 103, 'Material library shelf of stoneware objects');
  add('s-stems', 'stems', 'stone', 104, 'Branches in a glass vessel');
  add('s-arch', 'arch', 'stone', 105, 'Plaster archway');
  // People portraits
  var ppals = ['stone', 'kestrel', 'lente', 'brera', 'calma', 'forno', 'sable', 'vespera', 'meridian', 'stone'];
  for (var i = 0; i < 10; i++) add('p-' + i, 'bust', ppals[i], 200 + i * 7, 'Studio partner and lead portrait');

  /* ---------- utils ---------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hex(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function rgb(c, a) { return a == null ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')' : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return rgb([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); }
  function shade(h, amt, alpha) {
    var c = hex(h), t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    return rgb([c[0] + (t - c[0]) * p, c[1] + (t - c[1]) * p, c[2] + (t - c[2]) * p], alpha);
  }

  var noiseTile = null;
  function getNoise() {
    if (noiseTile) return noiseTile;
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d'), d = x.createImageData(128, 128), r = rng(7);
    for (var i = 0; i < d.data.length; i += 4) {
      var v = 128 + (r() - 0.5) * 120;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0); noiseTile = c; return c;
  }

  function wallFloor(ctx, w, h, p, hy, lightX) {
    var g = ctx.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, shade(p.wall, -0.12)); g.addColorStop(1, p.wall);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, hy);
    var f = ctx.createLinearGradient(0, hy, 0, h);
    f.addColorStop(0, shade(p.floor, 0.08)); f.addColorStop(1, shade(p.floor, -0.18));
    ctx.fillStyle = f; ctx.fillRect(0, hy, w, h - hy);
    // key light pool
    var lx = lightX == null ? w * 0.3 : lightX;
    var rg = ctx.createRadialGradient(lx, hy * 0.55, 0, lx, hy * 0.55, w * 0.9);
    rg.addColorStop(0, 'rgba(255,248,238,0.32)'); rg.addColorStop(1, 'rgba(255,248,238,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
    // horizon softening
    var hz = ctx.createLinearGradient(0, hy - 6, 0, hy + 10);
    hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(0.5, 'rgba(0,0,0,0.06)'); hz.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hz; ctx.fillRect(0, hy - 6, w, 16);
  }

  function softShadow(ctx, cx, cy, rx, ry, a, skew) {
    ctx.save(); ctx.translate(cx, cy); if (skew) ctx.transform(1, 0, skew, 1, 0, 0); ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, 'rgba(30,20,18,' + a + ')'); g.addColorStop(0.55, 'rgba(30,20,18,' + a * 0.45 + ')'); g.addColorStop(1, 'rgba(30,20,18,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  function sphere(ctx, cx, cy, r, base) {
    var g = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.42, r * 0.05, cx, cy, r * 1.05);
    g.addColorStop(0, shade(base, 0.45)); g.addColorStop(0.35, shade(base, 0.1)); g.addColorStop(0.8, shade(base, -0.3)); g.addColorStop(1, shade(base, -0.5));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    // bounce light
    var b = ctx.createRadialGradient(cx + r * 0.5, cy + r * 0.55, 0, cx + r * 0.5, cy + r * 0.55, r * 0.6);
    b.addColorStop(0, 'rgba(255,240,225,0.14)'); b.addColorStop(1, 'rgba(255,240,225,0)');
    ctx.fillStyle = b; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }

  function hGrad(ctx, x0, x1, base) {
    var g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, shade(base, -0.22)); g.addColorStop(0.22, shade(base, 0.2)); g.addColorStop(0.45, base); g.addColorStop(1, shade(base, -0.48));
    return g;
  }

  function cylinder(ctx, x, y, w, h, base) {
    var ry = w * 0.12;
    ctx.fillStyle = hGrad(ctx, x, x + w, base);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.ellipse(x + w / 2, y + h, w / 2, ry, 0, Math.PI, 0, true); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(base, 0.22); ctx.beginPath(); ctx.ellipse(x + w / 2, y, w / 2, ry, 0, 0, Math.PI * 2); ctx.fill();
  }

  function box(ctx, x, y, w, h, base) {
    var d = h * 0.08;
    ctx.fillStyle = hGrad(ctx, x, x + w, base); ctx.fillRect(x, y, w, h);
    ctx.fillStyle = shade(base, 0.24); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d, y - d); ctx.lineTo(x + w + d, y - d); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(base, -0.52); ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + d, y - d); ctx.lineTo(x + w + d, y + h - d); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  }

  // Lathe profile: pts = [[dy (0=base, up negative), halfWidth], ...] from base upward
  function lathe(ctx, cx, by, pts, base) {
    var maxW = 0; pts.forEach(function (q) { maxW = Math.max(maxW, q[1]); });
    ctx.fillStyle = hGrad(ctx, cx - maxW, cx + maxW, base);
    ctx.beginPath(); ctx.moveTo(cx, by);
    for (var i = 0; i < pts.length; i++) {
      var q = pts[i];
      if (i === 0) ctx.lineTo(cx + q[1], by + q[0]);
      else { var pq = pts[i - 1]; ctx.quadraticCurveTo(cx + pq[1] + (q[1] - pq[1]) * 0.1, by + (pq[0] + q[0]) / 2, cx + q[1], by + q[0]); }
    }
    for (var j = pts.length - 1; j >= 0; j--) {
      var r = pts[j];
      if (j === pts.length - 1) ctx.lineTo(cx - r[1], by + r[0]);
      else { var nr = pts[j + 1]; ctx.quadraticCurveTo(cx - nr[1] - (r[1] - nr[1]) * 0.1, by + (nr[0] + r[0]) / 2, cx - r[1], by + r[0]); }
    }
    ctx.closePath(); ctx.fill();
    var top = pts[pts.length - 1];
    ctx.fillStyle = shade(base, -0.55); ctx.beginPath(); ctx.ellipse(cx, by + top[0], top[1], Math.max(2, top[1] * 0.2), 0, 0, Math.PI * 2); ctx.fill();
  }

  /* ---------- scenes ---------- */
  var SCENES = {
    room: function (ctx, w, h, p, r) {
      var hy = h * (0.66 + r() * 0.06);
      wallFloor(ctx, w, h, p, hy, w * 0.25);
      // window light parallelogram
      var wx = w * (0.08 + r() * 0.12), ww = w * 0.42, wy = h * 0.12, wh = hy * 0.62, sk = w * 0.12;
      ctx.save();
      ctx.fillStyle = 'rgba(255,246,230,0.38)';
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + ww, wy + sk * 0.2); ctx.lineTo(wx + ww + sk * 0.3, wy + wh + sk * 0.4); ctx.lineTo(wx + sk * 0.3, wy + wh); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shade(p.wall, -0.06); ctx.lineWidth = Math.max(4, w * 0.016);
      ctx.beginPath(); ctx.moveTo(wx + ww * 0.5 + sk * 0.08, wy + sk * 0.1); ctx.lineTo(wx + ww * 0.5 + sk * 0.22, wy + wh + sk * 0.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx + sk * 0.12, wy + wh * 0.48); ctx.lineTo(wx + ww + sk * 0.14, wy + wh * 0.5 + sk * 0.3); ctx.stroke();
      ctx.restore();
      // floor light spill
      ctx.fillStyle = 'rgba(255,246,230,0.16)';
      ctx.beginPath(); ctx.moveTo(w * 0.1, hy + 4); ctx.lineTo(w * 0.55, hy + 4); ctx.lineTo(w * 0.8, h); ctx.lineTo(w * 0.2, h); ctx.closePath(); ctx.fill();
      // bench / bed block
      var bx = w * 0.42, bw = w * 0.5, bh = h * 0.13, by = hy + h * 0.06;
      softShadow(ctx, bx + bw * 0.6, by + bh + 4, bw * 0.62, bh * 0.35, 0.45);
      box(ctx, bx, by, bw, bh, p.obj);
      // lamp
      var lx = w * (0.2 + r() * 0.08), ly = hy - h * 0.06;
      ctx.strokeStyle = p.dark; ctx.lineWidth = Math.max(1.5, w * 0.004);
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, hy + h * 0.1); ctx.stroke();
      var gl = ctx.createRadialGradient(lx, ly, 0, lx, ly, w * 0.22);
      gl.addColorStop(0, 'rgba(255,226,180,0.55)'); gl.addColorStop(1, 'rgba(255,226,180,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, w, h);
      sphere(ctx, lx, ly, w * 0.045, shade(p.obj2, 0.35));
      softShadow(ctx, lx + w * 0.04, hy + h * 0.105, w * 0.06, h * 0.012, 0.5);
    },

    arch: function (ctx, w, h, p, r) {
      var hy = h * 0.8;
      wallFloor(ctx, w, h, p, hy, w * 0.2);
      var aw = w * (0.44 + r() * 0.08), ax = (w - aw) / 2, at = h * 0.16, ab = hy - h * 0.06;
      // niche
      ctx.save();
      ctx.beginPath(); ctx.moveTo(ax, ab); ctx.lineTo(ax, at + aw / 2); ctx.arc(ax + aw / 2, at + aw / 2, aw / 2, Math.PI, 0); ctx.lineTo(ax + aw, ab); ctx.closePath();
      var g = ctx.createLinearGradient(0, at, 0, ab);
      g.addColorStop(0, shade(p.wall, -0.3)); g.addColorStop(0.6, shade(p.wall, -0.14)); g.addColorStop(1, shade(p.wall, -0.04));
      ctx.fillStyle = g; ctx.fill();
      ctx.clip();
      var side = ctx.createLinearGradient(ax, 0, ax + aw, 0);
      side.addColorStop(0, 'rgba(30,20,18,0.28)'); side.addColorStop(0.25, 'rgba(30,20,18,0)'); side.addColorStop(0.85, 'rgba(255,245,230,0.05)'); side.addColorStop(1, 'rgba(255,245,230,0.18)');
      ctx.fillStyle = side; ctx.fillRect(ax, at, aw, ab - at);
      // vessel inside
      var vx = ax + aw / 2, vy = ab - 2, vs = aw * 0.32;
      softShadow(ctx, vx + vs * 0.25, vy, vs * 0.9, vs * 0.12, 0.5);
      lathe(ctx, vx, vy, [[0, vs * 0.32], [-vs * 0.5, vs * 0.55], [-vs * 0.95, vs * 0.38], [-vs * 1.25, vs * 0.16], [-vs * 1.4, vs * 0.2]], p.obj2);
      ctx.restore();
      // ledge
      ctx.fillStyle = shade(p.wall, 0.1); ctx.fillRect(ax - w * 0.03, ab, aw + w * 0.06, h * 0.012);
      ctx.fillStyle = shade(p.wall, -0.2); ctx.fillRect(ax - w * 0.03, ab + h * 0.012, aw + w * 0.06, h * 0.008);
      // diagonal beam
      ctx.fillStyle = 'rgba(255,247,232,0.16)';
      ctx.beginPath(); ctx.moveTo(-w * 0.1, 0); ctx.lineTo(w * 0.25, 0); ctx.lineTo(w * 0.95, h); ctx.lineTo(w * 0.55, h); ctx.closePath(); ctx.fill();
    },

    still: function (ctx, w, h, p, r) {
      var hy = h * (0.6 + r() * 0.06);
      wallFloor(ctx, w, h, p, hy);
      // back tall cylinder
      var cx = w * (0.56 + r() * 0.1), cw = w * 0.2, ch = h * 0.34;
      softShadow(ctx, cx + cw * 0.9, hy + h * 0.1, cw * 1.1, h * 0.02, 0.35, 1.4);
      cylinder(ctx, cx, hy + h * 0.1 - ch, cw, ch, p.obj2);
      // plinth box
      var px = w * 0.16, pw = w * 0.38, ph = h * 0.2, py = hy + h * 0.2 - ph;
      softShadow(ctx, px + pw * 0.85, py + ph + 4, pw * 0.75, h * 0.03, 0.45, 1.2);
      box(ctx, px, py, pw, ph, p.obj);
      // sphere on plinth
      var sr = w * (0.09 + r() * 0.03);
      softShadow(ctx, px + pw * 0.55, py - 2, sr * 0.9, sr * 0.18, 0.55);
      sphere(ctx, px + pw * 0.48, py - sr * 0.98, sr, shade(p.obj2, -0.1));
      // small sphere floor
      var s2 = w * 0.05;
      softShadow(ctx, w * 0.82, hy + h * 0.28, s2 * 1.4, s2 * 0.3, 0.45, 1);
      sphere(ctx, w * 0.8, hy + h * 0.28 - s2, s2, shade(p.obj, 0.15));
    },

    fold: function (ctx, w, h, p, r) {
      var g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, shade(p.floor, 0.12)); g.addColorStop(1, shade(p.floor, -0.16));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      var cols = [p.wall, p.obj2, shade(p.wall, 0.2), p.obj, shade(p.obj2, 0.15)];
      for (var i = 0; i < 6; i++) {
        var sw = w * (0.36 + r() * 0.3), sh = sw * (1.25 + r() * 0.2);
        var x = w * (0.05 + r() * 0.6), y = h * (-0.05 + r() * 0.65), a = (r() - 0.5) * 0.7;
        var c = cols[i % cols.length];
        ctx.save(); ctx.translate(x + sw / 2, y + sh / 2); ctx.rotate(a);
        ctx.shadowColor = 'rgba(30,20,15,0.32)'; ctx.shadowBlur = w * 0.035; ctx.shadowOffsetX = w * 0.012; ctx.shadowOffsetY = w * 0.02;
        var pg = ctx.createLinearGradient(-sw / 2, 0, sw / 2, 0);
        pg.addColorStop(0, shade(c, 0.12)); pg.addColorStop(0.5, c); pg.addColorStop(0.5, shade(c, -0.12)); pg.addColorStop(1, shade(c, -0.04));
        ctx.fillStyle = pg; ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
        ctx.shadowColor = 'transparent';
        if (r() > 0.4) { // folded corner
          var fs = sw * 0.22;
          ctx.fillStyle = shade(c, -0.25); ctx.beginPath(); ctx.moveTo(sw / 2 - fs, -sh / 2); ctx.lineTo(sw / 2, -sh / 2 + fs); ctx.lineTo(sw / 2 - fs, -sh / 2 + fs); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      var light = ctx.createRadialGradient(w * 0.25, h * 0.2, 0, w * 0.25, h * 0.2, w);
      light.addColorStop(0, 'rgba(255,248,236,0.24)'); light.addColorStop(1, 'rgba(255,248,236,0)');
      ctx.fillStyle = light; ctx.fillRect(0, 0, w, h);
    },

    horizon: function (ctx, w, h, p, r) {
      var hy = h * (0.5 + r() * 0.1);
      var sky = ctx.createLinearGradient(0, 0, 0, hy);
      sky.addColorStop(0, shade(p.obj2, -0.05)); sky.addColorStop(0.7, shade(p.wall, 0.08)); sky.addColorStop(1, shade(p.floor, 0.25));
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, hy);
      var sx = w * (0.3 + r() * 0.4), sy = hy - h * (0.04 + r() * 0.1), sr = w * 0.07;
      var glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, w * 0.6);
      glow.addColorStop(0, 'rgba(255,236,206,0.7)'); glow.addColorStop(0.15, 'rgba(255,230,200,0.35)'); glow.addColorStop(1, 'rgba(255,230,200,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,244,228,0.85)'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      var sea = ctx.createLinearGradient(0, hy, 0, h);
      sea.addColorStop(0, shade(p.obj, 0.2)); sea.addColorStop(1, shade(p.obj, -0.25));
      ctx.fillStyle = sea; ctx.fillRect(0, hy, w, h - hy);
      // shimmer
      for (var i = 0; i < 70; i++) {
        var yy = hy + Math.pow(r(), 1.6) * (h - hy) * 0.7;
        var len = w * (0.02 + r() * 0.08) * (1 + (yy - hy) / h * 3);
        var xx = sx + (r() - 0.5) * w * 0.35 * (1 + (yy - hy) / (h - hy));
        ctx.fillStyle = 'rgba(255,240,215,' + (0.12 + r() * 0.3) + ')';
        ctx.fillRect(xx - len / 2, yy, len, Math.max(1, h * 0.002));
      }
      // dune foreground
      ctx.fillStyle = p.floor;
      ctx.beginPath(); ctx.moveTo(0, h);
      var dy = h * (0.82 + r() * 0.06);
      ctx.lineTo(0, dy); ctx.bezierCurveTo(w * 0.3, dy - h * 0.08, w * 0.55, dy + h * 0.04, w, dy - h * 0.05); ctx.lineTo(w, h); ctx.closePath();
      var dg = ctx.createLinearGradient(0, dy - h * 0.08, 0, h); dg.addColorStop(0, shade(p.floor, 0.12)); dg.addColorStop(1, shade(p.floor, -0.25));
      ctx.fillStyle = dg; ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.05)'; ctx.fillRect(0, hy, w, 1);
    },

    drape: function (ctx, w, h, p, r) {
      var img = ctx.createImageData(w, h), d = img.data;
      var A = hex(shade(p.obj, -0.45).replace(/rgb\(|\)/g, '').split(',').map(function (v) { return ('0' + (+v).toString(16)).slice(-2); }).join(''));
      var B = hex(p.obj), C = hex(shade(p.obj, 0.35).replace(/rgb\(|\)/g, '').split(',').map(function (v) { return ('0' + (+v).toString(16)).slice(-2); }).join(''));
      var f1 = 3 + r() * 3, f2 = 7 + r() * 5, ph = r() * 6, sw = 0.6 + r() * 0.8;
      for (var y = 0; y < h; y++) {
        var yn = y / h;
        for (var x = 0; x < w; x++) {
          var xn = x / w;
          var u = xn + Math.sin(yn * 3.1 + ph) * 0.06 * sw + Math.sin(yn * 7.3 + xn * 2) * 0.012;
          var v = Math.sin(u * f1 * 6.283 + ph) * 0.65 + Math.sin(u * f2 * 6.283 + yn * 2) * 0.35;
          var l = v * 0.5 + 0.5; l = l * (0.85 + 0.15 * (1 - yn)) - xn * 0.12;
          var c0, c1, t;
          if (l < 0.5) { c0 = A; c1 = B; t = l / 0.5; } else { c0 = B; c1 = C; t = (l - 0.5) / 0.5; }
          t = Math.max(0, Math.min(1, t));
          var i = (y * w + x) * 4;
          d[i] = c0[0] + (c1[0] - c0[0]) * t; d[i + 1] = c0[1] + (c1[1] - c0[1]) * t; d[i + 2] = c0[2] + (c1[2] - c0[2]) * t; d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      var lg = ctx.createRadialGradient(w * 0.2, h * 0.1, 0, w * 0.2, h * 0.1, w * 1.1);
      lg.addColorStop(0, 'rgba(255,244,230,0.22)'); lg.addColorStop(1, 'rgba(255,244,230,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);
    },

    stems: function (ctx, w, h, p, r) {
      var hy = h * 0.74;
      wallFloor(ctx, w, h, p, hy, w * 0.2);
      var vx = w * (0.4 + r() * 0.1), vy = hy + h * 0.08, vs = w * 0.16;
      function drawStems(dx, dy, col, blur, alpha) {
        ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round';
        if (blur) { ctx.filter = 'blur(' + blur + 'px)'; }
        var rr = rng(p.seed || 5);
        for (var i = 0; i < 7; i++) {
          var a = (rr() - 0.5) * 1.3, len = h * (0.35 + rr() * 0.3);
          var sx = vx + dx, sy = vy - vs * 1.3 + dy;
          var ex = sx + Math.sin(a) * len, ey = sy - Math.cos(a) * len;
          var mx = sx + Math.sin(a) * len * 0.5 + (rr() - 0.5) * w * 0.12, my = sy - Math.cos(a) * len * 0.55;
          ctx.lineWidth = Math.max(1.2, w * 0.004);
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
          for (var k = 0; k < 7; k++) {
            var t = 0.3 + k * 0.1;
            var lx = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * ex;
            var ly = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * ey;
            ctx.save(); ctx.translate(lx, ly); ctx.rotate(a + (k % 2 ? 0.9 : -0.9));
            ctx.beginPath(); ctx.ellipse(0, -w * 0.022, w * 0.009, w * 0.024, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          }
        }
        ctx.restore();
      }
      p.seed = Math.floor(r() * 1e6);
      drawStems(w * 0.16, -h * 0.02, 'rgba(40,28,24,1)', Math.max(2, w * 0.008), 0.18);
      drawStems(0, 0, shade(p.obj, -0.25), 0, 1);
      softShadow(ctx, vx + vs * 0.5, vy, vs * 1.2, vs * 0.16, 0.5);
      lathe(ctx, vx, vy, [[0, vs * 0.4], [-vs * 0.6, vs * 0.62], [-vs * 1.1, vs * 0.36], [-vs * 1.3, vs * 0.24]], p.obj2);
    },

    bust: function (ctx, w, h, p, r) {
      var bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, shade(p.wall, 0.06)); bg.addColorStop(1, shade(p.wall, -0.16));
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      var lg = ctx.createRadialGradient(w * 0.2, h * 0.2, 0, w * 0.2, h * 0.2, w * 0.9);
      lg.addColorStop(0, 'rgba(255,246,234,0.3)'); lg.addColorStop(1, 'rgba(255,246,234,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);
      var cx = w * (0.48 + (r() - 0.5) * 0.08), hr = w * 0.16, hyc = h * 0.4;
      var skin = mix(p.obj2, p.obj, 0.3 + r() * 0.5);
      skin = '#' + skin.replace(/rgb\(|\)/g, '').split(',').map(function (v) { return ('0' + (+v).toString(16)).slice(-2); }).join('');
      var cloth = r() > 0.5 ? p.dark : p.obj;
      // wall shadow
      ctx.save(); ctx.filter = 'blur(' + Math.max(4, w * 0.03) + 'px)';
      ctx.fillStyle = 'rgba(30,20,18,0.22)';
      ctx.beginPath(); ctx.ellipse(cx + w * 0.12, hyc + h * 0.03, hr * 1.05, hr * 1.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(cx - w * 0.2 + w * 0.12, h * 0.68, w * 0.7, h * 0.4);
      ctx.restore();
      // shoulders
      ctx.fillStyle = hGrad(ctx, cx - w * 0.42, cx + w * 0.42, cloth);
      ctx.beginPath(); ctx.moveTo(cx - w * 0.44, h); ctx.bezierCurveTo(cx - w * 0.42, h * 0.74, cx - w * 0.2, h * 0.7, cx, h * 0.7);
      ctx.bezierCurveTo(cx + w * 0.2, h * 0.7, cx + w * 0.42, h * 0.74, cx + w * 0.44, h); ctx.closePath(); ctx.fill();
      // neck
      ctx.fillStyle = hGrad(ctx, cx - hr * 0.42, cx + hr * 0.42, skin);
      ctx.fillRect(cx - hr * 0.42, hyc + hr * 0.8, hr * 0.84, h * 0.72 - (hyc + hr * 0.8));
      ctx.fillStyle = 'rgba(30,20,18,0.25)'; ctx.beginPath(); ctx.ellipse(cx, hyc + hr * 1.18, hr * 0.44, hr * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      // head
      var hg = ctx.createRadialGradient(cx - hr * 0.45, hyc - hr * 0.4, hr * 0.1, cx, hyc, hr * 1.35);
      hg.addColorStop(0, shade(skin, 0.3)); hg.addColorStop(0.5, skin); hg.addColorStop(1, shade(skin, -0.45));
      ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(cx, hyc, hr * 0.86, hr * 1.12, 0, 0, Math.PI * 2); ctx.fill();
      // hair variants
      var hairC = shade(p.dark, r() * 0.25), v = Math.floor(r() * 3);
      ctx.fillStyle = hairC;
      ctx.beginPath();
      if (v === 0) { ctx.ellipse(cx + hr * 0.05, hyc - hr * 0.42, hr * 0.95, hr * 0.78, -0.1, Math.PI * 0.95, Math.PI * 2.08); ctx.fill(); ctx.beginPath(); ctx.arc(cx + hr * 0.55, hyc - hr * 0.9, hr * 0.42, 0, Math.PI * 2); }
      else if (v === 1) { ctx.ellipse(cx, hyc - hr * 0.3, hr * 0.98, hr * 0.98, 0, Math.PI * 0.92, Math.PI * 2.08); ctx.lineTo(cx + hr * 1.05, hyc + hr * 1.6); ctx.lineTo(cx + hr * 0.62, hyc + hr * 1.6); ctx.lineTo(cx + hr * 0.7, hyc); ctx.lineTo(cx - hr * 0.7, hyc - hr * 0.2); ctx.lineTo(cx - hr * 0.9, hyc + hr * 1.5); ctx.lineTo(cx - hr * 1.1, hyc + hr * 1.4); }
      else { ctx.ellipse(cx, hyc - hr * 0.5, hr * 0.9, hr * 0.68, 0, Math.PI * 1.02, Math.PI * 1.98); }
      ctx.fill();
      // soft facial plane shadow (abstract, no features)
      ctx.fillStyle = 'rgba(30,20,18,0.12)';
      ctx.beginPath(); ctx.ellipse(cx + hr * 0.42, hyc + hr * 0.1, hr * 0.32, hr * 0.8, 0.1, 0, Math.PI * 2); ctx.fill();
    },

    bottle: function (ctx, w, h, p, r) {
      var hy = h * 0.7;
      wallFloor(ctx, w, h, p, hy, w * 0.7);
      var bx = w * (0.46 + (r() - 0.5) * 0.08), by = hy + h * 0.12, bw = w * 0.15;
      // plinth
      box(ctx, bx - w * 0.22, by, w * 0.44, h * 0.2, shade(p.wall, -0.08));
      // caustic
      var cg = ctx.createRadialGradient(bx + w * 0.2, by + h * 0.01, 0, bx + w * 0.2, by + h * 0.01, w * 0.2);
      cg.addColorStop(0, 'rgba(230,150,60,0.4)'); cg.addColorStop(1, 'rgba(230,150,60,0)');
      ctx.save(); ctx.translate(0, by); ctx.scale(1, 0.18); ctx.fillStyle = cg; ctx.fillRect(0, -h * 2, w, h * 4); ctx.restore();
      softShadow(ctx, bx - bw * 0.6, by - 2, bw * 1.2, bw * 0.16, 0.45);
      var pts = [[0, bw], [-h * 0.3, bw], [-h * 0.36, bw * 0.92], [-h * 0.41, bw * 0.34], [-h * 0.48, bw * 0.3], [-h * 0.5, bw * 0.32]];
      lathe(ctx, bx, by, pts, p.obj);
      // liquid line & glass highlights
      ctx.fillStyle = 'rgba(255,240,220,0.35)'; ctx.fillRect(bx - bw * 0.72, by - h * 0.33, bw * 0.08, h * 0.3);
      ctx.fillStyle = 'rgba(255,240,220,0.15)'; ctx.fillRect(bx - bw * 0.5, by - h * 0.34, bw * 0.04, h * 0.31);
      // paper band (no text)
      ctx.fillStyle = hGrad(ctx, bx - bw, bx + bw, p.obj2); ctx.fillRect(bx - bw, by - h * 0.22, bw * 2, h * 0.09);
      ctx.fillStyle = 'rgba(30,20,18,0.25)'; ctx.fillRect(bx - bw * 0.5, by - h * 0.18, bw, Math.max(1, h * 0.003));
      // cap
      ctx.fillStyle = hGrad(ctx, bx - bw * 0.36, bx + bw * 0.36, p.dark); ctx.fillRect(bx - bw * 0.36, by - h * 0.56, bw * 0.72, h * 0.07);
    },

    tiles: function (ctx, w, h, p, r) {
      ctx.fillStyle = shade(p.wall, -0.1); ctx.fillRect(0, 0, w, h);
      var n = 4 + Math.floor(r() * 2), gap = w * 0.012, ts = (w - gap * (n + 1)) / n, rows = Math.ceil(h / (ts + gap));
      var glazes = [p.obj, p.obj2, p.wall, shade(p.obj, 0.25), shade(p.obj2, -0.15), p.floor];
      for (var y = 0; y < rows; y++) for (var x = 0; x < n; x++) {
        var tx = gap + x * (ts + gap), ty = gap + y * (ts + gap), c = glazes[Math.floor(r() * glazes.length)];
        var g = ctx.createLinearGradient(tx, ty, tx + ts, ty + ts);
        g.addColorStop(0, shade(c, 0.18)); g.addColorStop(0.6, c); g.addColorStop(1, shade(c, -0.22));
        ctx.fillStyle = g; ctx.fillRect(tx, ty, ts, ts);
        var m = r();
        if (m > 0.55) { ctx.fillStyle = shade(c, m > 0.8 ? -0.35 : 0.3, 0.75); ctx.beginPath(); ctx.arc(m > 0.7 ? tx : tx + ts, ty + ts, ts * 0.62, 0, Math.PI * 2); ctx.save(); ctx.clip(); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(tx, ty, ts, ts); ctx.clip(); ctx.beginPath(); ctx.arc(m > 0.7 ? tx : tx + ts, ty + ts, ts * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        else if (m > 0.35) { ctx.save(); ctx.beginPath(); ctx.rect(tx, ty, ts, ts); ctx.clip(); ctx.fillStyle = shade(c, -0.3, 0.6); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + ts, ty + ts); ctx.lineTo(tx, ty + ts); ctx.closePath(); ctx.fill(); ctx.restore(); }
        var sp = ctx.createRadialGradient(tx + ts * 0.3, ty + ts * 0.25, 0, tx + ts * 0.3, ty + ts * 0.25, ts * 0.5);
        sp.addColorStop(0, 'rgba(255,250,240,0.35)'); sp.addColorStop(1, 'rgba(255,250,240,0)');
        ctx.fillStyle = sp; ctx.fillRect(tx, ty, ts, ts);
      }
      var lg = ctx.createLinearGradient(0, 0, w, h);
      lg.addColorStop(0, 'rgba(255,245,230,0.12)'); lg.addColorStop(1, 'rgba(30,20,15,0.2)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);
    },

    vessels: function (ctx, w, h, p, r) {
      var hy = h * 0.72;
      wallFloor(ctx, w, h, p, hy, w * 0.25);
      // shelf plank
      var sy = hy - h * 0.02;
      ctx.fillStyle = shade(p.floor, 0.1); ctx.fillRect(0, sy, w, h * 0.035);
      ctx.fillStyle = shade(p.floor, -0.3); ctx.fillRect(0, sy + h * 0.035, w, h * 0.03);
      var x = w * 0.1, count = 3 + Math.floor(r() * 2);
      var cols = [p.obj, p.obj2, shade(p.obj, 0.3), shade(p.wall, -0.06)];
      for (var i = 0; i < count; i++) {
        var s = w * (0.07 + r() * 0.06), type = Math.floor(r() * 3), c = cols[i % cols.length];
        var cx = x + s * 1.1;
        if (cx + s > w * 0.95) break;
        softShadow(ctx, cx + s * 0.9, sy - h * 0.04, s * 1.2, h * 0.08, 0.22, 0.8);
        if (type === 0) lathe(ctx, cx, sy + 2, [[0, s * 0.5], [-s * 0.35, s * 0.95], [-s * 0.62, s * 1.05]], c);
        else if (type === 1) lathe(ctx, cx, sy + 2, [[0, s * 0.42], [-s * 0.9, s * 0.8], [-s * 1.8, s * 0.42], [-s * 2.3, s * 0.28], [-s * 2.45, s * 0.34]], c);
        else lathe(ctx, cx, sy + 2, [[0, s * 0.6], [-s * 1.3, s * 0.62], [-s * 1.45, s * 0.55]], c);
        x = cx + s * 1.25 + w * 0.02;
      }
    }
  };

  /* ---------- renderer ---------- */
  var cache = {};
  var MAXW = 760;

  function render(id, ratio) {
    var m = MEDIA[id];
    if (!m) return '';
    if (m.imageUrl) return m.imageUrl;
    ratio = ratio || 1.25;
    var key = id + '|' + ratio.toFixed(3);
    if (cache[key]) return cache[key];
    var w = MAXW, h = Math.round(MAXW * ratio);
    if (h > 1100) { h = 1100; w = Math.round(h / ratio); }
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    var pal = {}, src = PAL[m.palette] || PAL.stone;
    for (var k in src) pal[k] = src[k];
    try {
      (SCENES[m.scene] || SCENES.still)(ctx, w, h, pal, rng(m.seed));
    } catch (e) {
      ctx.fillStyle = pal.wall; ctx.fillRect(0, 0, w, h);
    }
    ctx.filter = 'none';
    // grain
    ctx.save(); ctx.globalAlpha = 0.09; ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(getNoise(), 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore();
    // vignette
    var v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(20,14,12,0)'); v.addColorStop(1, 'rgba(20,14,12,0.18)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    var url;
    try { url = c.toDataURL('image/jpeg', 0.84); } catch (e2) { url = ''; }
    cache[key] = url;
    return url;
  }

  /* Hydrate every [data-media] img inside root, lazily. */
  var io = null;
  function paint(img) {
    if (img.__painted) return;
    img.__painted = true;
    var id = img.getAttribute('data-media');
    var ratio = parseFloat(img.getAttribute('data-ratio')) || 1.25;
    var m = MEDIA[id];
    img.crossOrigin = 'anonymous';
    img.alt = m ? m.alt : '';
    img.onerror = function () {
      if (img.__fallback || !m) return;
      img.__fallback = true;
      var prev = m.imageUrl;
      m.imageUrl = null;
      img.src = render(id, ratio);
      m.imageUrl = prev;
    };
    img.src = render(id, ratio);
  }
  function hydrate(root) {
    var imgs = (root || document).querySelectorAll('img[data-media]');
    for (var i = 0; i < imgs.length; i++) {
      if (!imgs[i].__painted) {
        imgs[i].loading = 'lazy';
        imgs[i].decoding = 'async';
        paint(imgs[i]);
      }
    }
  }

  window.MEDIA = MEDIA;
  window.Plates = { render: render, hydrate: hydrate, paint: paint };
})();
