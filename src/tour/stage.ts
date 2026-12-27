// Runs the tour: turns the scroll position into a walk through the building.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Room } from "@/data/content";
import { clamp, inQuad, lerp, outQuad, smooth, span } from "./kit";
import { makeDuck } from "./duck";
import { makeFilm, type Film } from "./film";
import { makeFront, makeSegment, SEG, type Segment } from "./corridor";
import { loadScreenFonts } from "./screens";
import { ACTS, INTRO, PER_ROOM } from "./timing";

export type TourState = {
  /** -1 outside, then the room number. */
  room: number;
  act: number;
  /** Is the text on the wall readable right now? */
  copy: boolean;
};

const LEAD = 5.8; // how far Pip walks ahead of the camera

export async function createTour(canvas: HTMLCanvasElement, rooms: Room[], onState: (s: TourState) => void, onProgress: (act: number) => void) {
  await loadScreenFonts();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(rooms[0].trim);
  scene.environment = env;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 90);
  const hemi = new THREE.HemisphereLight("#fffaf0", "#b9a98f", 1);
  const sun = new THREE.DirectionalLight("#fff1da", 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 1536);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 34 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(hemi, sun, sun.target);

  const rt = new THREE.WebGLRenderTarget(16, 16, { samples: 4, type: THREE.HalfFloatType });
  const tiny = new THREE.WebGLRenderTarget(32, 20, { samples: 4, type: THREE.HalfFloatType });
  const front = makeFront(rooms);
  scene.add(front.group);
  const pip = makeDuck("#ffd02e", "none", "#ffd02e", true);
  pip.root.scale.setScalar(1.12);
  scene.add(pip.root);

  // Bright daylight behind the very last door.
  const paper = getComputedStyle(document.body).backgroundColor;
  const daylight = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshBasicMaterial({ color: paper, toneMapped: false }));
  daylight.position.set(0, 4, -rooms.length * SEG - 9);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.MeshBasicMaterial({ color: paper, toneMapped: false }));
  outside.rotation.x = -Math.PI / 2;
  outside.position.set(0, 0, -rooms.length * SEG - 6.02);
  scene.add(daylight, outside);

  // Quality steps down by itself when a computer cannot keep up.
  const QUALITY = [{ scale: 1, film: 1 / 40 }, { scale: 0.85, film: 1 / 30 }, { scale: 0.7, film: 1 / 24 }];
  let tier = 0, slow = 0, frames = 0;
  let W = 1, H = 1, tall = false, bw = 8.4, bh = 5.25, dist = 10, shiftX = 0, shiftY = 0;
  const segs: (Segment | undefined)[] = [], films: (Film | undefined)[] = [];
  const seg = (i: number) => {
    if (!segs[i]) {
      segs[i] = makeSegment(rooms[i], rooms[i + 1], i, bw, bh);
      segs[i]!.board.uniforms.uFilm.value = rt.texture;
      scene.add(segs[i]!.group);
    }
    return segs[i]!;
  };
  const film = (i: number) => (films[i] ??= makeFilm(rooms[i], env));

  function resize() {
    W = canvas.clientWidth || 1;
    H = canvas.clientHeight || 1;
    const a = W / H, dpr = Math.min(devicePixelRatio || 1, W < 700 ? 1.6 : 1.75) * QUALITY[tier].scale;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    const t = a < 0.95;
    camera.fov = t ? 55 : 40;
    camera.aspect = a;
    const nw = t ? 5.4 : 8.4, nh = t ? 5.7 : 5.25;
    if (nw !== bw) {
      bw = nw;
      bh = nh;
      segs.forEach((s) => {
        s?.resize(bw, bh);
        if (s) s.board.uniforms.uFilm.value = rt.texture;
      });
    }
    tall = t;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    // Stand back far enough to fit the board plus, on wide screens, the text beside it.
    dist = Math.max((bw + 0.9) / (t ? 0.98 : 0.645) / (2 * half * a), (t ? (bh + 0.6) / 0.6 : (bh + 1.7) / (1 - 134 / H)) / (2 * half));
    shiftX = t ? 0 : 0.15;
    // Lift the picture to show the floor, but never push the board under the header.
    const eye = t ? 3.7 : 3.35;
    shiftY = Math.min(t ? 0.165 : 0.035, 0.5 - (1.35 + bh - eye) / (2 * half * dist) - 72 / H);
    const px = Math.min(1300, ((bh / (2 * half * dist)) * H * dpr) * 1.05);
    rt.setSize(Math.round((px * bw) / bh), Math.round(px));
    
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // Scroll target in screens; the shown value eases after it.
  let target = 0, shown = 0, raf = 0, running = false, last = 0, clock = 0;
  let phase = 0, yaw = 0, walk = 0, still = 0, stillAct = -1, filmClock = 1, sentAct = -1;
  let mx = 0, my = 0, cx = 0, cy = 0;
  const prev = new THREE.Vector3(), pos = new THREE.Vector3(), look = new THREE.Vector3();
  let sent = "";

  // Build the rooms ahead of time, one small piece whenever the browser is free.
  const queue: (() => void)[] = [];
  let idle = 0;
  const later = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 900 }) : setTimeout(f, 200) as unknown as number);
  const warm = () => {
    queue.shift()?.();
    if (queue.length) idle = later(warm);
  };
  rooms.forEach((_, i) => {
    queue.push(() => {
      const g = seg(i);
      renderer.compile(g.group, camera, scene);
      g.group.visible = false;
      g.board.art.forEach((a) => renderer.initTexture(a));
      g.group.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (m?.map) renderer.initTexture(m.map);
      });
    });
    // Drawing each film set once, very small, gets its shapes and shaders onto the graphics card.
    [0, 1, 2].forEach((act) => queue.push(() => {
      const shot = film(i).shot(act);
      shot.update(0.5, 0, 1.6);
      renderer.shadowMap.needsUpdate = true;
      renderer.setRenderTarget(tiny);
      renderer.render(shot.scene, shot.camera);
      renderer.setRenderTarget(null);
    }));
  });
  idle = later(warm);

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const gap = (now - last) / 1000 || 0.016, dt = Math.min(0.05, gap);
    // Count slow frames, ignoring single hiccups and time spent in another tab.
    if (!queue.length && gap < 0.5) slow = Math.max(0, slow + (gap > 0.03 ? 1 : -0.6));
    if (slow > 24 && tier < QUALITY.length - 1) {
      tier++;
      slow = 0;
      resize();
    }
    last = now;
    clock += dt;
    const t = clock;
    shown += (target - shown) * (1 - Math.exp(-dt * 6.5));
    if (Math.abs(target - shown) < 0.0004) shown = target;
    cx += (mx - cx) * (1 - Math.exp(-dt * 3));
    cy += (my - cy) * (1 - Math.exp(-dt * 3));

    const out = shown < INTRO;
    const r = out ? -1 : Math.min(rooms.length - 1, Math.floor((shown - INTRO) / PER_ROOM));
    const q = out ? shown / INTRO : clamp((shown - INTRO - r * PER_ROOM) / PER_ROOM);
    let s: number, sx: number, sy: number, height: number, act = 0, copy = false, face: number | null = null, point = 0, wave = 0;

    if (out) {
      const start = tall ? 12.6 : 10.6, go = inQuad(span(q, 0.3, 1));
      s = lerp(-start, 1, go);
      const c = smooth(span(q, 0.22, 0.75));
      sx = lerp(tall ? 0 : 0.125, 0, c);
      sy = lerp(tall ? 0.2 : 0.05, 0, c);
      height = lerp(tall ? 2.6 : 2.55, 1.95, c);
      const step = smooth(span(q, 0.22, 0.46));
      pos.set(lerp(tall ? 1.25 : -1.15, 0, step), 0, lerp(2.3, 1.3, step) - inQuad(span(q, 0.42, 1)) * (1.3 + 1 + LEAD));
      pos.y = pos.z > 0 && pos.z < 1.25 ? 0.1 : 0;
      front.door.open(smooth(span(q, 0.24, 0.46)));
      copy = q < 0.24;
      face = q < 0.2 ? 0.12 : null;
      wave = q < 0.2 ? 1 : 0;
    } else {
      const g = seg(r), view = SEG - dist;
      // On narrow screens the camera stops inside the corridor, right behind the lamps.
      g.lamps.visible = !tall || q < 0.07;
      s = q < 0.2 ? lerp(1, view, outQuad(span(q, 0, 0.2))) : view + smooth(span(q, 0.24, 0.76)) * 0.25;
      if (q > 0.85) s = lerp(view + 0.25, SEG + 1, inQuad(span(q, 0.85, 1)));
      const c = smooth(span(q, 0.08, 0.2)) - smooth(span(q, 0.78, 0.9));
      sx = shiftX * c;
      sy = shiftY * c;
      height = lerp(1.95, tall ? 3.7 : 3.35, c);
      const px = tall ? 1.55 : -5, pz = tall ? 1.3 : 1.7;
      const enter = outQuad(span(q, 0, 0.185)), side = smooth(span(q, 0.09, 0.185)), back = smooth(span(q, 0.785, 0.86));
      const z = q < 0.78 ? lerp(1 + LEAD, SEG - pz, enter) : lerp(SEG - pz, SEG - 1.5, back) + inQuad(span(q, 0.87, 1)) * (2.5 + LEAD);
      pos.set(px * (side - back), 0, -(r * SEG + z));
      const shut = 1 - smooth(span(q, 0.2, 0.245)) + smooth(span(q, 0.755, 0.79));
      g.board.setShutter(q > 0.5);
      g.board.uniforms.uShut.value = shut;
      g.lift(smooth(span(q, 0.795, 0.855)));
      g.door.open(smooth(span(q, 0.84, 0.895)));
      copy = q > 0.17 && q < 0.785;
      act = q < ACTS[1] ? 0 : q < ACTS[2] ? 1 : 2;
      const p = span(q, ACTS[act], ACTS[act + 1]);
      if (q > 0.185 && q < 0.785) {
        face = 0.42;
        point = 0.5 + 0.14 * Math.sin(t * 2.2);
        if (act === 2 && p > 0.7) wave = 1;
      }
      // Wipe between parts, centred on each cut.
      let w = 1;
      for (const cut of [ACTS[1], ACTS[2]]) if (Math.abs(q - cut) < 0.013) w = span(q, cut - 0.013, cut + 0.013);
      g.board.uniforms.uWipe.value = w;
      if (q < 0.8) g.board.chase(t);

      filmClock += dt;
      if (shut < 1 && filmClock > QUALITY[tier].film) {
        filmClock = 0;
        const f = film(r);
        if (stillAct !== r * 3 + act) {
          stillAct = r * 3 + act;
          f.still(act);
        }
        const shot = f.shot(act);
        shot.update(p, t, bw / bh);
        renderer.shadowMap.needsUpdate = true;
        renderer.setRenderTarget(rt);
        renderer.render(shot.scene, shot.camera);
        renderer.setRenderTarget(null);
      }
      if (sentAct !== act || copy) {
        sentAct = act;
        onProgress(act + p);
      }
    }

    // Only the rooms that can be seen are drawn.
    front.group.visible = r < 1;
    if (front.group.visible) front.update(t);
    if (out && q > 0.02) seg(0);
    if (!out && q > 0.4 && r + 1 < rooms.length) seg(r + 1);
    segs.forEach((g, i) => g && (g.group.visible = i === r || (i === r + 1 && (out || q > 0.8))));
    daylight.visible = outside.visible = r === rooms.length - 1;

    // Pip walks where the scroll takes him and looks back when you stop.
    const dx = pos.x - prev.x, dz = pos.z - prev.z, moved = Math.hypot(dx, dz);
    prev.copy(pos);
    const moving = moved > dt * 0.12;
    still = moving ? 0 : still + dt;
    phase += Math.min(moved * 6.5, 19 * dt);
    walk += ((moving ? 1 : 0) - walk) * (1 - Math.exp(-dt * 12));
    let want = moving && moved < 6 ? Math.atan2(dx, dz) : yaw;
    if (!moving && face !== null) want = face;
    else if (!moving && still > 0.6) want = 0.5;
    const turn = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
    yaw += turn * (1 - Math.exp(-dt * 8));
    pip.root.position.copy(pos);
    pip.root.rotation.y = yaw;
    const calm = 1 - walk, hello = wave * calm * (0.82 + Math.sin(t * 9) * 0.12);
    pip.pose({
      t, phase, walk,
      left: Math.max(point * calm, out ? 0 : hello), right: out ? hello : hello * 0.9,
      look: calm * Math.sin(t * 0.9) * 0.22, nod: -0.08 * calm,
      hop: out ? 0 : hello > 0.3 ? Math.abs(Math.sin(t * 5)) * 0.14 : 0,
    });

    const z = -(Math.max(0, r) * SEG + s);
    camera.position.set(cx * 0.35, height - cy * 0.18, z);
    look.set(cx * 0.12, height - cy * 0.05 + (out ? 0 : 0), z - 12);
    camera.lookAt(look);
    camera.setViewOffset(W, H, -sx * W, sy * H, W, H);
    sun.position.set(-4.5, 11, z + 3);
    sun.target.position.set(0.5, 0, z - 8);
    const night = !out && rooms[r].id === "motion";
    scene.environmentIntensity += ((night ? 0.3 : 0.5) - scene.environmentIntensity) * 0.08;
    hemi.intensity += ((night ? 0.8 : 1.15) - hemi.intensity) * 0.08;

    // Shadows move slowly enough to redraw every other frame.
    renderer.shadowMap.needsUpdate = ++frames % 2 === 0;
    renderer.render(scene, camera);
    const key = `${r}|${act}|${copy}`;
    if (key !== sent) {
      sent = key;
      onState({ room: r, act, copy });
    }
  }

  const point = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mx = (e.clientX / innerWidth) * 2 - 1;
    my = (e.clientY / innerHeight) * 2 - 1;
  };
  addEventListener("pointermove", point);

  return {
    /** Scroll position in screens from the top of the tour. */
    scroll(u: number, snap = false) {
      target = u;
      if (snap) shown = u;
    },
    run(on: boolean) {
      if (on === running) return;
      running = on;
      if (on) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else cancelAnimationFrame(raf);
    },
    dispose() {
      cancelAnimationFrame(raf);
      queue.length = 0;
      window.cancelIdleCallback?.(idle);
      ro.disconnect();
      removeEventListener("pointermove", point);
      rt.dispose();
      tiny.dispose();
      pm.dispose();
      renderer.dispose();
    },
  };
}
export type Tour = Awaited<ReturnType<typeof createTour>>;
