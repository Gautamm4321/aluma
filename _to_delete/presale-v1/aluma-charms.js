/* Aluma charms: small 3D salon objects (scissors, dryer, comb, chair, hair patch,
   extensions and accessories) that float in the page margins, tilt gently and
   drift away from the cursor. Needs three.min.js loaded first.
   Usage: AlumaCharms.start({column: element, hero: element}) */
(function () {
  'use strict';
  var T = window.THREE;
  if (!T) return;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false; /* true colours (sRGB) */

  /* ---------- geometry helpers ---------- */
  function merge(list) {
    var pos = [], nor = [], idx = [], off = 0;
    list.forEach(function (g) {
      if (!g.index) g = g.toNonIndexed ? g : g;
      var p = g.attributes.position.array, n = g.attributes.normal.array;
      for (var i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
      if (g.index) { var a = g.index.array; for (var j = 0; j < a.length; j++) idx.push(a[j] + off); }
      else { for (var k = 0; k < p.length / 3; k++) idx.push(k + off); }
      off += p.length / 3;
    });
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    out.setIndex(idx);
    return out;
  }
  function placed(g, x, y, z, rx, ry, rz, s) {
    var m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0));
    var sc = typeof s === 'number' ? new T.Vector3(s, s, s) : (s || new T.Vector3(1, 1, 1));
    m.compose(new T.Vector3(x || 0, y || 0, z || 0), q, sc);
    g.applyMatrix4(m); return g;
  }
  function roundRect(w, h, r) {
    var s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  function rbox(w, h, d, r) { /* rounded box, centred */
    var b = Math.min(r, d / 2.2);
    var g = new T.ExtrudeGeometry(roundRect(w - 2 * b, h - 2 * b, Math.min(r, (w - 2 * b) / 2.1, (h - 2 * b) / 2.1)),
      { depth: Math.max(d - 2 * b, .001), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 8 });
    g.translate(0, 0, -(d - 2 * b) / 2); return g;
  }
  function extrude(shape, depth, bevel) {
    var g = new T.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel || 0, bevelSegments: 3, curveSegments: 18 });
    g.translate(0, 0, -depth / 2); return g;
  }
  function strand(points, r, seg) {
    return new T.TubeGeometry(new T.CatmullRomCurve3(points), seg || 24, r, 5, false);
  }
  function mesh(g, m) { var o = new T.Mesh(g, m); return o; }

  /* ---------- materials ---------- */
  var M = {};
  function makeMaterials() {
    var S = function (o) { return new T.MeshStandardMaterial(o); };
    var P = function (o) { return new T.MeshPhysicalMaterial(o); };
    M.chrome = S({ color: 0xf4f4f4, metalness: 1, roughness: .14 });
    M.gold = S({ color: 0xe9c47c, metalness: 1, roughness: .2 });
    M.rose = S({ color: 0xedb9a8, metalness: 1, roughness: .22 });
    M.black = P({ color: 0x0b0b0c, metalness: 0, roughness: .3, clearcoat: 1, clearcoatRoughness: .06 });
    M.pearl = P({ color: 0xf4efe7, metalness: 0, roughness: .32, clearcoat: 1, clearcoatRoughness: .1 });
    M.blush = P({ color: 0xf1c3c0, metalness: 0, roughness: .34, clearcoat: 1, clearcoatRoughness: .08 });
    M.oxblood = P({ color: 0x5b141c, metalness: 0, roughness: .42, clearcoat: .6, clearcoatRoughness: .2 });
    M.leather = P({ color: 0x141212, metalness: 0, roughness: .45, clearcoat: .5, clearcoatRoughness: .25 });
    M.mirror = S({ color: 0xffffff, metalness: 1, roughness: .02 });
    M.lace = S({ color: 0xe6c8ad, metalness: 0, roughness: .75 });
    M.brunette = S({ color: 0x3b2416, metalness: .15, roughness: .38 });
    M.honey = S({ color: 0xb98a4e, metalness: .2, roughness: .36 });
    M.bristle = S({ color: 0x1b1b1b, metalness: 0, roughness: .6 });
    M.polish = P({ color: 0x9e0f22, metalness: 0, roughness: .08, clearcoat: 1, clearcoatRoughness: .02 });
    M.glass = P({ color: 0xffffff, metalness: 0, roughness: .05, transmission: 0, transparent: true, opacity: .35, clearcoat: 1 });
    M.frost = P({ color: 0xe9e4dd, metalness: 0, roughness: .55, clearcoat: .4 });
  }

  /* ---------- models (each roughly fits a unit box) ---------- */
  var MODELS = {
    scissors: function (metal) {
      var g = new T.Group();
      var bl = new T.Shape();
      bl.moveTo(-.42, -.05); bl.lineTo(0, -.11); bl.quadraticCurveTo(.6, -.1, 1.05, -.005);
      bl.quadraticCurveTo(.6, .045, 0, .05); bl.lineTo(-.42, .045); bl.closePath();
      var blade = extrude(bl, .04, .012);
      var ring = new T.TorusGeometry(.17, .05, 14, 40); ring.scale(1.15, 1, 1);
      var shank = placed(merge([blade, placed(ring, -.58, -.06, 0)]), 0, 0, 0);
      var a = mesh(shank, metal), b = mesh(shank.clone(), metal);
      a.rotation.z = .16; b.scale.y = -1; b.rotation.z = -.16; b.position.z = .045;
      var screw = mesh(new T.CylinderGeometry(.05, .05, .1, 20), M.chrome); screw.rotation.x = Math.PI / 2; screw.position.z = .022;
      g.add(a, b, screw); g.position.x = -.25; var w = new T.Group(); w.add(g); return w;
    },
    dryer: function (body, accent) {
      var g = new T.Group();
      var prof = [[0, 0], [.2, 0], [.27, .03], [.3, .12], [.3, .72], [.27, .8], [.2, .86], [.17, .9], [0, .9]].map(function (p) { return new T.Vector2(p[0], p[1]); });
      var shell = mesh(new T.LatheGeometry(prof, 40), body); shell.rotation.z = -Math.PI / 2; shell.position.x = -.45;
      var noz = mesh(new T.CylinderGeometry(.13, .17, .26, 36, 1, true), accent); noz.rotation.z = -Math.PI / 2; noz.position.x = .58;
      var nozIn = mesh(new T.CircleGeometry(.13, 30), M.bristle); nozIn.rotation.y = Math.PI / 2; nozIn.position.x = .71;
      var back = mesh(new T.TorusGeometry(.21, .035, 12, 40), accent); back.rotation.y = Math.PI / 2; back.position.x = -.46;
      var grille = mesh(new T.CircleGeometry(.2, 30), M.bristle); grille.rotation.y = -Math.PI / 2; grille.position.x = -.465;
      var band = mesh(new T.TorusGeometry(.302, .018, 10, 44), accent); band.rotation.y = Math.PI / 2; band.position.x = .1;
      var handle = mesh(new T.CapsuleGeometry(.085, .5, 8, 16), body); handle.position.set(-.08, -.5, 0); handle.rotation.z = -.28;
      var btn = mesh(new T.CapsuleGeometry(.025, .08, 4, 8), accent); btn.position.set(-.02, -.42, .085); btn.rotation.z = -.28;
      g.add(shell, noz, nozIn, back, grille, band, handle, btn); g.position.y = .18; var w = new T.Group(); w.add(g); return w;
    },
    comb: function (mat) {
      var s = new T.Shape(), L = .3;
      s.moveTo(-.62, 0); s.lineTo(-.62, .1); s.quadraticCurveTo(-.62, .15, -.57, .15); s.lineTo(.57, .15); s.quadraticCurveTo(.62, .15, .62, .1); s.lineTo(.62, 0);
      for (var x = .6, i = 0; x > -.6; x -= .056, i++) { var len = i < 11 ? L : L * .82; s.lineTo(x, 0); s.lineTo(x, -len); s.lineTo(x - .026, -len); s.lineTo(x - .026, 0); }
      s.closePath();
      var g = mesh(extrude(s, .045, .008), mat); g.position.y = .07; var w = new T.Group(); w.add(g); return w;
    },
    chair: function (leather) {
      var g = new T.Group();
      var seat = mesh(rbox(.72, .16, .66, .07), leather); seat.position.set(0, .02, 0); seat.rotation.x = -Math.PI / 2;
      var backr = mesh(rbox(.64, .72, .14, .08), leather); backr.position.set(0, .44, -.3); backr.rotation.x = -.18;
      var head = mesh(rbox(.34, .16, .1, .06), leather); head.position.set(0, .93, -.4); head.rotation.x = -.18;
      var hs = mesh(new T.CylinderGeometry(.018, .018, .14, 10), M.chrome); hs.position.set(0, .82, -.39);
      var armG = rbox(.11, .07, .58, .03), armL = mesh(armG, leather), armR = mesh(armG.clone(), leather);
      armL.position.set(-.42, .26, .02); armR.position.set(.42, .26, .02);
      var sup = new T.CylinderGeometry(.02, .02, .24, 10), sl = mesh(sup, M.chrome), sr = mesh(sup.clone(), M.chrome);
      sl.position.set(-.42, .13, .18); sr.position.set(.42, .13, .18);
      var pole = mesh(new T.CylinderGeometry(.07, .08, .36, 24), M.chrome); pole.position.y = -.24;
      var base = mesh(new T.LatheGeometry([[0, 0], [.4, 0], [.42, .02], [.36, .06], [.1, .1], [0, .1]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 40), M.chrome); base.position.y = -.5;
      var foot = mesh(new T.TorusGeometry(.18, .02, 8, 30, Math.PI), M.chrome); foot.position.set(0, -.12, .28); foot.rotation.x = -Math.PI / 2 + .3;
      g.add(seat, backr, head, hs, armL, armR, sl, sr, pole, base, foot); g.position.y = -.12; var w = new T.Group(); w.add(g); return w;
    },
    patch: function (hair) {
      var g = new T.Group();
      var base = mesh(new T.SphereGeometry(.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.lace); base.scale.set(1.1, .16, .82);
      var rim = mesh(new T.TorusGeometry(.5, .02, 8, 50), M.lace); rim.rotation.x = Math.PI / 2; rim.scale.set(1.1, .82, 1);
      var hs = [];
      for (var i = 0; i < 26; i++) {
        var z = -.36 + i * .029, ww = Math.sqrt(Math.max(0, 1 - Math.pow(z / .42, 2))) * .58, yb = .09 * Math.sqrt(Math.max(0, 1 - Math.pow(z / .42, 2)));
        var pts = [];
        for (var k = 0; k <= 6; k++) { var t = k / 6, x = -ww + t * ww * 2.25; pts.push(new T.Vector3(x, yb + .03 + Math.sin(t * Math.PI) * .07 + Math.sin(t * 9 + i) * .012, z + Math.sin(t * 5 + i * .7) * .02 + t * .05)); }
        hs.push(strand(pts, .024, 20));
      }
      var hairM = mesh(merge(hs), hair);
      g.add(base, rim, hairM); g.rotation.x = .5; var w = new T.Group(); w.add(g); return w;
    },
    extension: function (hair) {
      var g = new T.Group();
      var bandM = mesh(rbox(.9, .07, .06, .03), M.leather); bandM.position.y = .5;
      var hs = [];
      for (var i = 0; i < 30; i++) {
        var x0 = -.42 + (i % 15) * .06, zf = (i < 15 ? -.012 : .012), ph = i * .6, pts = [];
        for (var k = 0; k <= 10; k++) { var t = k / 10; pts.push(new T.Vector3(x0 + Math.sin(t * 7 + ph) * .05 * t + (x0 * .18 * t), .48 - t * 1.05, zf + Math.cos(t * 6 + ph) * .04 * t)); }
        hs.push(strand(pts, .022, 30));
      }
      var hairM = mesh(merge(hs), hair);
      var clips = [];
      [-.3, 0, .3].forEach(function (x) { clips.push(placed(rbox(.12, .05, .03, .012), x, .5, .05)); });
      var clipM = mesh(merge(clips), M.chrome);
      g.add(bandM, hairM, clipM); var w = new T.Group(); w.add(g); return w;
    },
    spray: function (body) {
      var g = new T.Group();
      var bottle = mesh(new T.LatheGeometry([[0, 0], [.2, 0], [.23, .03], [.23, .62], [.2, .7], [.1, .76], [.09, .8], [0, .8]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 36), body);
      var collar = mesh(new T.CylinderGeometry(.1, .1, .08, 24), M.gold); collar.position.y = .83;
      var head = mesh(rbox(.18, .14, .14, .05), M.gold); head.position.set(.02, .95, 0);
      var noz = mesh(new T.CylinderGeometry(.025, .03, .12, 12), M.gold); noz.rotation.z = Math.PI / 2; noz.position.set(.15, .96, 0);
      var label = mesh(new T.CylinderGeometry(.232, .232, .2, 36, 1, true), M.gold); label.position.y = .34;
      g.add(bottle, collar, head, noz, label); g.position.y = -.5; var w = new T.Group(); w.add(g); return w;
    },
    brush: function (handleM) {
      var g = new T.Group();
      var handle = mesh(new T.CapsuleGeometry(.065, .52, 8, 16), handleM); handle.position.y = -.42;
      var ferrule = mesh(new T.CylinderGeometry(.075, .075, .08, 20), M.gold); ferrule.position.y = -.1;
      var barrel = mesh(new T.CylinderGeometry(.11, .11, .7, 24), M.chrome); barrel.position.y = .3;
      var br = [];
      for (var r = 0; r < 12; r++) for (var a = 0; a < 12; a++) {
        var ang = a / 12 * Math.PI * 2 + (r % 2) * .26, y = -.02 + r * .058;
        var c = new T.CylinderGeometry(.009, .009, .14, 4); c.rotateZ(Math.PI / 2); c.translate(.17, 0, 0); c.rotateY(ang); c.translate(0, y + .02, 0); br.push(c);
      }
      var bristles = mesh(merge(br), M.bristle); bristles.position.y = .0;
      var cap = mesh(new T.SphereGeometry(.11, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.chrome); cap.position.y = .65;
      g.add(handle, ferrule, barrel, bristles, cap); g.position.y = .02; var w = new T.Group(); w.add(g); return w;
    },
    razor: function (handleM) {
      var g = new T.Group();
      var bl = new T.Shape(); bl.moveTo(0, -.04); bl.lineTo(.62, -.07); bl.quadraticCurveTo(.72, .02, .64, .12); bl.lineTo(0, .06); bl.closePath();
      var blade = mesh(extrude(bl, .02, .006), M.chrome);
      var h = new T.Shape(); h.moveTo(-.02, -.05); h.quadraticCurveTo(-.4, -.1, -.78, -.03); h.quadraticCurveTo(-.82, .03, -.76, .07); h.quadraticCurveTo(-.4, .04, -.02, .06); h.closePath();
      var handle = mesh(extrude(h, .05, .012), handleM);
      var pin = mesh(new T.CylinderGeometry(.025, .025, .09, 14), M.gold); pin.rotation.x = Math.PI / 2;
      g.add(blade, handle, pin); g.position.x = .06; var w = new T.Group(); w.add(g); return w;
    },
    mirror: function (frameM) {
      var g = new T.Group();
      var frame = mesh(new T.TorusGeometry(.3, .045, 16, 56), frameM); frame.position.y = .22;
      var glass = mesh(new T.CircleGeometry(.29, 48), M.mirror); glass.position.set(0, .22, .005);
      var back = mesh(new T.CircleGeometry(.3, 48), frameM); back.rotation.y = Math.PI; back.position.set(0, .22, -.01);
      var handle = mesh(new T.CapsuleGeometry(.045, .38, 8, 14), frameM); handle.position.y = -.33;
      var knot = mesh(new T.SphereGeometry(.06, 16, 12), frameM); knot.position.y = -.1;
      g.add(frame, glass, back, handle, knot); var w = new T.Group(); w.add(g); return w;
    },
    iron: function (body) {
      var g = new T.Group();
      var arm = rbox(.13, .95, .07, .05);
      var a = mesh(arm, body), b = mesh(arm.clone(), body);
      a.position.set(-.06, 0, 0); a.rotation.z = .07; b.position.set(.06, 0, 0); b.rotation.z = -.07;
      var plate = rbox(.02, .42, .05, .008), pa = mesh(plate, M.rose), pb = mesh(plate.clone(), M.rose);
      pa.position.set(-.012, .2, 0); pb.position.set(.012, .2, 0);
      var hinge = mesh(new T.CylinderGeometry(.06, .06, .1, 20), M.gold); hinge.rotation.x = Math.PI / 2; hinge.position.y = -.46;
      g.add(a, b, pa, pb, hinge); g.rotation.z = .25; var w = new T.Group(); w.add(g); return w;
    },
    polish: function () {
      var g = new T.Group();
      var bottle = mesh(rbox(.36, .34, .36, .07), M.polish); bottle.position.y = -.18;
      var neck = mesh(new T.CylinderGeometry(.07, .07, .06, 20), M.polish); neck.position.y = .02;
      var cap = mesh(new T.CylinderGeometry(.08, .09, .44, 24), M.gold); cap.position.y = .26;
      g.add(bottle, neck, cap); var w = new T.Group(); w.add(g); return w;
    }
  };

  /* catalogue: model + finish. Order is the placement order. */
  var CATALOGUE = [
    ['scissors', 'gold'], ['dryer', 'blush'], ['comb', 'pearl'], ['chair', 'oxblood'], ['patch', 'brunette'],
    ['extension', 'honey'], ['mirror', 'gold'], ['spray', 'black'], ['brush', 'black'], ['razor', 'black'],
    ['scissors', 'chrome'], ['dryer', 'black'], ['comb', 'black'], ['chair', 'leather'], ['iron', 'black'],
    ['polish', ''], ['extension', 'brunette'], ['patch', 'honey'], ['mirror', 'rose'], ['spray', 'frost']
  ];
  function build(name, fin) {
    switch (name) {
      case 'scissors': return MODELS.scissors(M[fin]);
      case 'dryer': return fin === 'black' ? MODELS.dryer(M.black, M.gold) : MODELS.dryer(M.blush, M.rose);
      case 'comb': return MODELS.comb(M[fin]);
      case 'chair': return MODELS.chair(M[fin]);
      case 'patch': return MODELS.patch(M[fin]);
      case 'extension': return MODELS.extension(M[fin]);
      case 'spray': return MODELS.spray(M[fin]);
      case 'brush': return MODELS.brush(M[fin]);
      case 'razor': return MODELS.razor(M[fin]);
      case 'mirror': return MODELS.mirror(M[fin]);
      case 'iron': return MODELS.iron(M[fin]);
      case 'polish': return MODELS.polish();
    }
  }
  /* a pleasant 3/4 view for each model */
  var POSE = {
    scissors: [.5, .3, .6], dryer: [.25, -.55, .05], comb: [.45, .35, -.35], chair: [.25, .6, 0], patch: [.2, .4, 0],
    extension: [.15, .45, .1], spray: [.15, .5, .15], brush: [.2, .4, .5], razor: [.5, .35, .3], mirror: [.15, .5, -.25],
    iron: [.25, .5, 0], polish: [.25, .6, .1]
  };

  /* ---------- studio light for reflections ---------- */
  function studio(renderer) {
    var s = new T.Scene();
    var room = new T.Mesh(new T.BoxGeometry(10, 10, 10), new T.MeshBasicMaterial({ color: 0x3a3734, side: T.BackSide }));
    s.add(room);
    var lights = [[0, 4.9, 0, 5, 5, 6], [-4.9, 1, 1, 1.2, 4, 7], [4.9, 0, -1, 1, 4, 4], [0, .5, 4.9, 3.5, 1.2, 3.5], [1, -2, -4.9, 3, 1, 1.6]];
    lights.forEach(function (l) {
      var p = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: new T.Color(l[5], l[5], l[5] * .96), side: T.DoubleSide }));
      p.position.set(l[0], l[1], l[2]); p.lookAt(0, 0, 0); p.scale.set(l[3] || 1, l[4] || 1, 1); s.add(p);
    });
    var floor = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshBasicMaterial({ color: 0x2a2826 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -4.9; s.add(floor);
    var pm = new T.PMREMGenerator(renderer);
    var tex = pm.fromScene(s, .03).texture; pm.dispose(); return tex;
  }

  /* ---------- engine ---------- */
  function start(opts) {
    opts = opts || {};
    var column = opts.column, hero = opts.hero;
    var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canvas = document.createElement('canvas');
    canvas.className = 'charms'; canvas.setAttribute('aria-hidden', 'true');
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { return; }
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    makeMaterials();
    var scene = new T.Scene();
    scene.environment = studio(renderer);
    var key = new T.DirectionalLight(0xffffff, .9); key.position.set(-.5, 1, 1); scene.add(key);
    scene.add(new T.AmbientLight(0xffffff, .25));
    var cam = new T.OrthographicCamera(0, 1, 0, -1, -500, 500);

    var items = CATALOGUE.map(function (c, i) {
      var root = build(c[0], c[1]);
      var box = new T.Box3().setFromObject(root), size = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3());
      root.children[0].position.sub(ctr);
      var norm = 1 / Math.max(size.x, size.y, size.z);
      var holder = new T.Group(); holder.add(root); scene.add(holder);
      var pose = POSE[c[0]] || [0, 0, 0];
      var rnd = function (a) { return (Math.sin(i * 12.9898 + a * 78.233) * 43758.5453) % 1; };
      return { holder: holder, root: root, norm: norm, pose: pose, ph: Math.abs(rnd(1)) * 6.28, sp: .55 + Math.abs(rnd(2)) * .5,
        x: 0, y: 0, size: 60, ox: 0, oy: 0, vx: 0, vy: 0, spin: 0, spinV: 0, on: false, flip: rnd(3) > 0 ? 1 : -1 };
    });

    var mode = '', W = 0, H = 0, host = null, visible = true, pointer = { x: -9999, y: -9999 }, lastScroll = scrollY;

    function layout() {
      var vw = innerWidth, vh = innerHeight, col = column.getBoundingClientRect();
      var margin = col.left;
      var next = margin >= 150 ? 'margin' : 'hero';
      if (next !== mode) {
        mode = next;
        host = mode === 'margin' ? document.body : hero;
        canvas.style.cssText = mode === 'margin'
          ? 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none'
          : 'position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';
        host.insertBefore(canvas, host.firstChild);
      }
      if (mode === 'margin') { W = vw; H = vh; } else { var r = hero.getBoundingClientRect(); W = r.width; H = r.height; }
      var dpr = Math.min(devicePixelRatio || 1, W * H > 1500000 ? 1.5 : 2);
      renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
      cam.left = 0; cam.right = W; cam.top = 0; cam.bottom = -H; cam.updateProjectionMatrix();
      var slots = [];
      if (mode === 'margin') {
        /* jittered grid inside each side margin, clear of the header and the buy bar */
        var top = 110, bot = vh - 110, sz = Math.max(58, Math.min(84, margin * .2));
        var cols = margin > 330 ? 2 : 1, rows = Math.max(3, Math.min(5, Math.floor((bot - top) / (sz * 2.1))));
        [0, 1].forEach(function (side) {
          for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
            var cellW = (margin - 40) / cols, cellH = (bot - top) / rows, k = slots.length;
            var jx = (Math.sin(k * 3.7 + side) * .5 + .5) * .5 + .25, jy = (Math.cos(k * 2.3 + side * 2) * .5 + .5) * .5 + .25;
            var x = 20 + c * cellW + cellW * jx; if (side) x = vw - x;
            slots.push({ x: x, y: top + r * cellH + cellH * jy, s: sz * (.85 + ((k * 7) % 5) * .06) });
          }
        });
      } else {
        /* around the 3D pass in the hero: leave the centre clear */
        var art = hero.querySelector('[data-charm-art]'), hr = hero.getBoundingClientRect(), ar = art ? art.getBoundingClientRect() : hr;
        var ax = ar.left - hr.left, ay = ar.top - hr.top, aw = ar.width, ah = ar.height, s2 = Math.max(46, Math.min(64, W * .13));
        var ring = [[.07, .16], [.93, .14], [.03, .52], [.97, .54], [.1, .9], [.9, .92], [.3, 1.0], [.7, 1.0]];
        ring.forEach(function (p, k) { slots.push({ x: ax + aw * p[0], y: ay + ah * p[1], s: s2 * (.9 + (k % 3) * .08) }); });
      }
      items.forEach(function (it, i) {
        var sl = slots[i];
        it.on = !!sl; it.holder.visible = it.on;
        if (sl) { it.x = sl.x; it.y = sl.y; it.size = sl.s; it.holder.scale.setScalar(sl.s * it.norm); }
      });
      pointer.x = pointer.y = -9999;
    }

    function frame(t) {
      t *= .001;
      var sd = scrollY - lastScroll; lastScroll = scrollY;
      var off = mode === 'hero' ? hero.getBoundingClientRect() : { left: 0, top: 0 };
      items.forEach(function (it) {
        if (!it.on) return;
        var fx = reduced ? 0 : Math.cos(t * it.sp * .7 + it.ph) * 6, fy = reduced ? 0 : Math.sin(t * it.sp + it.ph) * 7;
        /* move away from the cursor, spring back */
        var px = pointer.x - off.left, py = pointer.y - off.top, dx = it.x + it.ox - px, dy = it.y + it.oy - py, d = Math.hypot(dx, dy), R = it.size * 1.6 + 30;
        var tx = 0, ty = 0;
        if (d < R && d > .01) { var f = (1 - d / R); tx = dx / d * f * 26; ty = dy / d * f * 26; it.spinV += f * .012 * it.flip; }
        it.vx = (it.vx + (tx - it.ox) * .06) * .86; it.vy = (it.vy + (ty - it.oy) * .06) * .86; it.ox += it.vx; it.oy += it.vy;
        it.spinV += sd * .0009 * it.flip; it.spinV *= .95; it.spin += it.spinV;
        it.holder.position.set(it.x + fx + it.ox, -(it.y + fy + it.oy), 0);
        var w = reduced ? 0 : 1;
        it.root.rotation.set(it.pose[0] + Math.sin(t * .5 * it.sp + it.ph) * .14 * w, it.pose[1] + Math.sin(t * .37 * it.sp + it.ph * 1.3) * .38 * w + it.spin, it.pose[2] + Math.sin(t * .43 + it.ph) * .06 * w);
      });
      renderer.render(scene, cam);
    }

    var raf = 0;
    function loop(t) { raf = requestAnimationFrame(loop); if (visible) frame(t); }
    function onMove(e) { var p = e.touches ? e.touches[0] : e; if (p) { pointer.x = p.clientX; pointer.y = p.clientY; } }
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('touchmove', onMove, { passive: true });
    addEventListener('pointerleave', function () { pointer.x = pointer.y = -9999; });
    document.addEventListener('mouseleave', function () { pointer.x = pointer.y = -9999; });
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 120); });
    document.addEventListener('visibilitychange', function () { visible = !document.hidden && inView; });
    var inView = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = mode === 'margin' || es[0].isIntersecting; visible = inView && !document.hidden; }).observe(hero);
    layout(); requestAnimationFrame(loop);
    window.__charms = { items: items, layout: layout, mode: function () { return mode; } };
  }

  window.AlumaCharms = { start: start, _build: function (n, f) { if (!M.chrome) makeMaterials(); return build(n, f); }, _studio: studio, CATALOGUE: CATALOGUE, POSE: POSE };
})();
