/* Aluma floating salon tools: cut-out photos of salon accessories scattered in the
   page margins. They bob, tilt and skip away from the cursor. Desktop only.
   Images live in the charms/ folder. Usage: AlumaGems.start({column: element}) */
(function () {
  'use strict';
  /* name, natural width, natural height, display size (longest side, px) */
  var TOOLS = [
    ['scissors', 139, 200, 80], ['dryer', 139, 180, 76], ['comb', 180, 177, 64], ['chair', 154, 180, 84],
    ['round-brush', 180, 150, 66], ['spray', 93, 180, 66], ['trimmer', 109, 180, 64], ['flat-iron', 180, 117, 70],
    ['colour-bowl', 168, 180, 64], ['clip', 180, 114, 58], ['cape', 140, 180, 74], ['clipper', 114, 180, 66],
    ['rollers', 150, 180, 62], ['tail-comb', 30, 180, 70], ['neck-pillow', 180, 141, 62], ['wash-basin', 180, 137, 74],
    ['tint-brush', 39, 180, 66], ['mixing-jug', 180, 133, 62], ['tool-pouch', 137, 180, 70], ['straight-razor', 180, 150, 66],
    ['neck-duster', 105, 180, 62], ['razor', 110, 180, 62]
  ];

  function start(opts) {
    var column = (opts || {}).column;
    if (!column) return;
    var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var layer = document.createElement('div');
    layer.className = 'tools-layer'; layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;display:none;perspective:900px';
    document.body.insertBefore(layer, document.body.firstChild);

    var items = [], active = false, pointer = { x: -9999, y: -9999 }, lastScroll = scrollY;
    function r(i, a) { var x = Math.sin(i * 12.9898 + a * 78.233) * 43758.5453; return x - Math.floor(x); }
    function make(i) {
      var t = TOOLS[(i * 7) % TOOLS.length], img = new Image();
      var k = t[3] / Math.max(t[1], t[2]);
      img.src = 'charms/' + t[0] + '.png'; img.alt = ''; img.decoding = 'async'; img.draggable = false;
      img.width = Math.round(t[1] * k); img.height = Math.round(t[2] * k);
      img.style.cssText = 'position:absolute;left:0;top:0;will-change:transform;filter:drop-shadow(0 10px 12px rgba(0,0,0,.18));user-select:none;' +
        'margin:' + (-img.height / 2) + 'px 0 0 ' + (-img.width / 2) + 'px';
      layer.appendChild(img);
      return { el: img, base: (r(i, 4) * 36 - 18), ph: r(i, 1) * 6.28, sp: .55 + r(i, 2) * .5, flip: r(i, 3) > .5 ? 1 : -1,
        x: 0, y: 0, ox: 0, oy: 0, vx: 0, vy: 0, spin: 0, spinV: 0, R: t[3] * .7 + 50 };
    }
    function rand(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

    function layout() {
      var vw = innerWidth, vh = innerHeight, margin = column.getBoundingClientRect().left;
      active = margin >= 110 && vw >= 900;
      layer.style.display = active ? 'block' : 'none';
      if (!active) return;
      /* even honeycomb grid in each margin, same count on both sides, a little jitter so it feels hand-placed */
      var rnd = rand(20241012), pts = [], edge = 44, top = 64, bot = vh - 54, cell = 140;
      var cols = Math.min(3, Math.max(1, Math.floor((margin - edge * 1.4) / 118))), rows = Math.max(3, Math.min(6, Math.floor((bot - top) / cell)));
      var cw = (margin - edge * 1.4) / cols, ch = (bot - top) / rows, sides = [[], []];
      for (var sd2 = 0; sd2 < 2; sd2++) for (var ry2 = 0; ry2 < rows; ry2++) {
        var odd = ry2 % 2 === 1 && cols > 1, n2 = odd ? cols - 1 : cols;
        for (var cx = 0; cx < n2; cx++) {
          var px = edge + (cx + .5 + (odd ? .5 : 0)) * cw + (rnd() - .5) * cw * .22;
          var py = top + (ry2 + .5) * ch + (rnd() - .5) * ch * .22;
          if (cols === 1) px = edge + cw * (ry2 % 2 ? .62 : .38);
          sides[sd2].push({ x: sd2 ? vw - px : px, y: py });
        }
      }
      /* interleave left and right so every tool shows up on both sides over the set */
      for (var q = 0; q < sides[0].length; q++) { pts.push(sides[0][q]); pts.push(sides[1][q]); }
      while (items.length < pts.length) items.push(make(items.length));
      items.forEach(function (it, i) {
        var p = pts[i]; it.el.style.display = p ? '' : 'none';
        if (p) { it.x = p.x; it.y = p.y; }
      });
    }

    function frame(t) {
      t *= .001;
      var sd = scrollY - lastScroll; lastScroll = scrollY;
      for (var i = 0; i < items.length; i++) {
        var it = items[i]; if (it.el.style.display === 'none') continue;
        var fx = reduced ? 0 : Math.cos(t * it.sp * .7 + it.ph) * 6, fy = reduced ? 0 : Math.sin(t * it.sp + it.ph) * 7;
        /* skip away from the cursor, then spring back */
        var dx = it.x + it.ox - pointer.x, dy = it.y + it.oy - pointer.y, d = Math.hypot(dx, dy), tx = 0, ty = 0;
        if (d < it.R && d > .01) { var f = 1 - d / it.R; tx = dx / d * f * 26; ty = dy / d * f * 26; it.spinV += f * (.5 + (pointer.v || 0) * .09) * it.flip; }
        it.vx = (it.vx + (tx - it.ox) * .05) * .88; it.vy = (it.vy + (ty - it.oy) * .05) * .88; it.ox += it.vx; it.oy += it.vy;
        /* spin only when you play with it (never on scroll); then settle back upright after a full turn */
        it.spinV = Math.max(-28, Math.min(28, it.spinV)) * .955; it.spin += it.spinV;
        if (Math.abs(it.spinV) < .6) it.spin += (Math.round(it.spin / 360) * 360 - it.spin) * .05;
        var rot = it.base + (reduced ? 0 : Math.sin(t * .6 * it.sp + it.ph) * 3) + it.spin;
        var ry = reduced ? 0 : Math.sin(t * .45 * it.sp + it.ph * 1.7) * 8;
        it.el.style.transform = 'translate3d(' + (it.x + fx + it.ox).toFixed(1) + 'px,' + (it.y + fy + it.oy).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) rotateY(' + ry.toFixed(1) + 'deg)';
      }
    }
    function loop(t) { requestAnimationFrame(loop); pointer.v = (pointer.v || 0) * .85; if (active && !document.hidden) frame(t); }
    addEventListener('pointermove', function (e) { var d = Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y); pointer.v = Math.min(60, d > 400 ? 0 : d); pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
    document.addEventListener('mouseleave', function () { pointer.x = pointer.y = -9999; });
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 120); });
    layout(); requestAnimationFrame(loop);
    window.__gems = { items: items, active: function () { return active; } };
  }
  window.AlumaGems = { start: start };
})();
