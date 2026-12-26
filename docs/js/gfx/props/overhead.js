/** Overhead things every wing can use: visible lamplight, hanging lamps, birds and aircraft. */
import { Euler, Matrix4 } from "../../../vendor/three.bundle.js";
import { PAL, defineProp } from "../kit.js";

/**
 * A ceiling spot whose light you can see, with a pool on the floor. Place it on
 * the thing it lights. `h` is the lamp's height, `r` the pool's radius.
 */
defineProp("downlight", (p, { c = PAL.goldLight, h = 4.6, r = 1.2, a = 0.12, can = true }) => {
  p.grounding = 0;
  if (can) { p.cyl(0.1, 0.13, 0.22, { at: [0, h + 0.1, 0], color: 0x1a161e, mat: "brushed" }); p.disc(0.1, { at: [0, h - 0.015, 0], rot: [Math.PI / 2, 0, 0], color: c, mat: "glow", boost: 2.4 }); }
  p.beam({ at: [0, h, 0], r0: 0.09, r1: r, h, color: c, alpha: a });
  p.picture(r * 2.3, r * 2.3, { key: `pool-${c}`, at: [0, 0.028, 0], rot: [-Math.PI / 2, 0, 0], res: 128, transparent: true, boost: 0.6, finish: {}, draw: (ctx, w) => {
    const hex = `${(c >> 16) & 255},${(c >> 8) & 255},${c & 255}`;
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, `rgba(${hex},0.34)`); g.addColorStop(0.62, `rgba(${hex},0.16)`); g.addColorStop(1, `rgba(${hex},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
  } });
});

/** A cluster of hanging lamps. `kind`: "globe", "lantern", "drum" or "cone". */
defineProp("pendants", (p, { kind = "globe", n = 3, c = 0xffd08a, metal = PAL.brass, spread = 0.7, y = 3.2, light = 5 }) => {
  p.grounding = 0;
  for (let i = 0; i < n; i += 1) {
    const x = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2 * spread; const drop = y + (i % 2 ? 0.28 : 0) + p.rand() * 0.1; const z = (i % 2 ? 0.16 : -0.1) * (n > 1 ? 1 : 0);
    p.cyl(0.008, 0.008, 2.4, { at: [x, drop + 1.4, z], color: metal, mat: "metal", seg: 5 });
    p.cyl(0.03, 0.05, 0.1, { at: [x, drop + 0.22, z], color: metal, mat: "metal", seg: 10 });
    if (kind === "globe") p.sphere(0.17, { at: [x, drop + 0.02, z], color: c, mat: "glow", boost: 1.5 });
    else if (kind === "drum") { p.cyl(0.26, 0.26, 0.26, { at: [x, drop, z], color: c, mat: "glow", boost: 1.05, open: true }); p.torus(0.26, 0.012, { at: [x, drop + 0.13, z], rot: [Math.PI / 2, 0, 0], color: metal, mat: "metal" }); p.torus(0.26, 0.012, { at: [x, drop - 0.13, z], rot: [Math.PI / 2, 0, 0], color: metal, mat: "metal" }); }
    else if (kind === "cone") { p.cone(0.22, 0.24, { at: [x, drop + 0.08, z], color: 0x1c1a20, mat: "satin" }); p.sphere(0.07, { at: [x, drop - 0.05, z], color: c, mat: "glow", boost: 2.4, seg: 10 }); }
    else {
      p.box(0.24, 0.34, 0.24, { at: [x, drop, z], color: c, mat: "glow", boost: 1.1, bevel: 0.02 });
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.box(0.03, 0.4, 0.03, { at: [x + sx * 0.13, drop, z + sz * 0.13], color: metal, mat: "metal", bevel: 0 });
      p.box(0.32, 0.03, 0.32, { at: [x, drop + 0.2, z], color: metal, mat: "metal" }); p.box(0.3, 0.03, 0.3, { at: [x, drop - 0.2, z], color: metal, mat: "metal" });
    }
    p.halo({ at: [x, drop, z], color: c, size: 1.1, alpha: 0.24 });
  }
  if (light) p.light({ at: [0, y - 0.4, 0.2], color: c, intensity: light, distance: 6.5, halo: 0 });
});

/** A few birds wheeling overhead, wings beating. `c` body colour, `r` radius of the circle. */
defineProp("birdFlock", (p, { n = 6, c = 0xf4f0ea, r = 4, h = 6, speed = 0.35, seed = 0 }) => {
  p.grounding = 0; p.shadow = false; const plume = { color: c, mat: "matte" }; const wing = (outline) => (b) => b.extrude(outline, 0.012, { rot: [Math.PI / 2, 0, 0], ...plume });
  const bird = [
    (b) => { b.sphere(0.06, { scale: [0.8, 0.7, 2.2], ...plume, seg: 8 }); b.cone(0.02, 0.06, { at: [0, 0, 0.15], rot: [Math.PI / 2, 0, 0], color: 0xe2a040, mat: "matte", seg: 6 }); },
    wing([[0, -0.05], [0.34, 0.02], [0.3, 0.05], [0, 0.07]]), wing([[0, -0.05], [0, 0.07], [-0.3, 0.05], [-0.34, 0.02]]),
  ];
  const beat = new Matrix4(); const turn = new Euler();
  // The whole flock is one draw: a body and two wings for each bird.
  p.swarm(Array.from({ length: n }, () => bird).flat(), [0, h + 0.8, 0, r * 1.4 + 1.5], (places, t) => {
    for (let i = 0; i < n; i += 1) {
      const phase = (i / n) * 1.6 + seed; const reach = r * (0.75 + ((i * 37) % 10) / 22); const lift = h + ((i * 53) % 10) / 6;
      const a = t * speed + phase + 0.22 * Math.sin(t * 0.23 + i * 1.7) + 0.1 * Math.sin(t * 0.51 + i); const wide = reach * (1 + 0.14 * Math.sin(t * 0.17 + i * 2.1));
      const body = places[i * 3].makeRotationFromEuler(turn.set(0, Math.atan2(Math.cos(a), -Math.sin(a) * 0.6), -0.25 - 0.12 * Math.sin(t * 0.23 + i * 1.7)));
      body.setPosition(Math.sin(a) * wide, lift + Math.sin(t * 0.7 + i) * 0.2 + Math.sin(t * 0.29 + i * 1.9) * 0.3, Math.cos(a) * wide * 0.6);
      // Beats of the wing in bursts, higher for each, and a glide between them.
      const work = Math.min(1, Math.max(0, Math.sin(t * 0.8 + i * 2.7) + 0.6 * Math.sin(t * 0.31 + i * 1.3) + 0.35)); const up = 0.12 + (Math.sin(t * (8.4 + (i % 4) * 0.35) + i * 1.9) * 0.6 - 0.1) * work;
      places[i * 3 + 1].multiplyMatrices(body, beat.makeRotationZ(up)); places[i * 3 + 2].multiplyMatrices(body, beat.makeRotationZ(-up));
    }
  });
});

/**
 * An airliner on approach to the airport behind the Strip, lights blinking. It
 * crosses along local X every `every` seconds. Place it beyond the room, high up.
 */
defineProp("jetliner", (p, { span = 150, every = 46, c = 0xe8ecf2, tail = 0xd8503a, offset = 0, s = 1 }) => {
  p.grounding = 0; p.shadow = false;
  p.move({}, (b) => {
    b.group({ scale: s }, () => {
      b.capsule(0.34, 5, { rot: [0, 0, Math.PI / 2], color: c, mat: "satin" });
      b.extrude([[-0.7, 0], [0.5, 0], [-0.7, 2.9], [-1.1, 2.9]], 0.06, { rot: [Math.PI / 2, 0, 0], color: c, mat: "satin" });
      b.extrude([[-0.7, 0], [-1.1, -2.9], [-0.7, -2.9], [0.5, 0]], 0.06, { rot: [Math.PI / 2, 0, 0], color: c, mat: "satin" });
      b.extrude([[-2.9, 0.2], [-2.0, 0.2], [-2.7, 1.3], [-3.1, 1.3]], 0.06, { color: tail, mat: "satin" });
      b.box(0.5, 0.05, 2, { at: [-2.6, 0.2, 0], color: c });
      for (const z of [-1, 1]) b.capsule(0.15, 0.4, { at: [0, -0.22, z], rot: [0, 0, Math.PI / 2], color: 0x8a92a0, mat: "metal" });
      for (let i = 0; i < 14; i += 1) b.sphere(0.045, { at: [-2 + i * 0.3, 0.08, 0.33], color: 0xffe0a0, mat: "window", boost: 1.6, seg: 6 });
      b.halo({ at: [2.7, -0.1, 0], color: 0xfff4d8, size: 5, alpha: 0.7 }); b.halo({ at: [-0.9, 0, 2.9], color: 0xff3a3a, size: 2.4, alpha: 0.8 }); b.halo({ at: [-0.9, 0, -2.9], color: 0x4aff7a, size: 2.4, alpha: 0.8 });
    });
  }, (o, t) => {
    const k = ((t + offset) % every) / every;
    o.position.set(-span / 2 + span * k, 7 * (1 - k), 0); o.rotation.z = -0.03;
    o.visible = k < 0.98;
  });
});
