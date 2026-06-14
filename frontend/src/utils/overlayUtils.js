/**
 * AR Overlay — uses real Cap.obj for hat, procedural for others
 * Hat model: Cap.obj must be in frontend/public/models/Cap.obj
 */

let THREE       = null;
let renderer    = null;
let scene       = null;
let camera      = null;
let animAngle   = 0;
const meshCache = {};
let glassesLoaded = false;
const S         = {};

function lerp(a, b, t) { return (a === null || a === undefined) ? b : a + (b - a) * t; }
function sm(key, val, t = 0.28) { S[key] = lerp(S[key], val, t); return S[key]; }

async function ensureThree() {
  if (THREE) return;
  THREE = await import("three");

  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene  = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(50, 1, 0.01, 1000);
  camera.position.set(0, 0, 3);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const k = new THREE.DirectionalLight(0xfff8e0, 2.0); k.position.set(1, 3, 4); scene.add(k);
  const f = new THREE.DirectionalLight(0xc8d8ff, 0.6); f.position.set(-3, 1, 3); scene.add(f);
  const r = new THREE.DirectionalLight(0xffd080, 0.4); r.position.set(0, -3, -2); scene.add(r);
}

// ── Load Cap.obj ─────────────────────────────────────────────
async function loadCapModel(T) {
  if (meshCache.hatObj) return meshCache.hatObj;

  console.log("Loading Cap.obj...");

  try {
    const { OBJLoader } = await import("three/addons/loaders/OBJLoader.js");
    const loader = new OBJLoader();

    return new Promise((resolve) => {
      loader.load(
        "/models/Cap.obj",
        (obj) => {
          console.log("✅ Cap.obj loaded!", obj);
          const mat = new T.MeshPhysicalMaterial({
            color: 0xffffff, roughness: 0.75, metalness: 0.05,
          });
          const logoMat = new T.MeshPhysicalMaterial({
            color: 0xcc2200, roughness: 0.45,
          });
          obj.traverse((child) => {
            if (child.isMesh) {
              const name = (child.parent?.name || child.name || "").toLowerCase();
              child.material = mat;
            }
          });

          const scale = 1.4 / 410;
          obj.scale.setScalar(scale);
          obj.position.set(
              0,
              -13 * scale - 0.20,
              204 * scale
          );
          obj.rotation.set(0.32, Math.PI, 0);  // tilt forward so brim is visible

          meshCache.hatObj = obj;
          resolve(obj);
        },
        (progress) => {
          console.log("Loading:", Math.round(progress.loaded / progress.total * 100) + "%");
        },
        (err) => {
          console.error("❌ Cap.obj error:", err);
          const fallback = buildProceduralHat(T);
          meshCache.hatObj = fallback;
          resolve(fallback);
        }
      );
    });
  } catch (err) {
    console.error("OBJLoader import failed:", err);
    const fallback = buildProceduralHat(T);
    meshCache.hatObj = fallback;
    return fallback;
  }
}

// ── Procedural hat fallback ───────────────────────────────────
function buildProceduralHat(T) {
  const g     = new T.Group();
  const main  = new T.MeshPhysicalMaterial({ color: 0x111111, roughness: 0.85 });
  const under = new T.MeshPhysicalMaterial({ color: 0x1e1e1e, roughness: 0.92 });
  const sweat = new T.MeshPhysicalMaterial({ color: 0x1a1a0a, roughness: 0.96 });
  const logo  = new T.MeshPhysicalMaterial({ color: 0xcc2200, roughness: 0.45 });
  const white = new T.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0x777777, roughness: 0.3 });

  const crownGeo = new T.CylinderGeometry(0.52, 0.65, 0.85, 52, 4);
  const cp = crownGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const y = cp.getY(i);
    const bulge = 1.0 + 0.03 * Math.sin(((y + 0.425) / 0.85) * Math.PI);
    cp.setX(i, cp.getX(i) * bulge); cp.setZ(i, cp.getZ(i) * bulge);
  }
  crownGeo.computeVertexNormals();
  const crown = new T.Mesh(crownGeo, main); crown.position.y = 0.425;
  const top   = new T.Mesh(new T.CylinderGeometry(0.52, 0.52, 0.018, 52), main); top.position.y = 0.859;
  const brimGeo = new T.CylinderGeometry(0.65, 1.10, 0.045, 52, 1, false, -Math.PI*0.12, Math.PI*1.24);
  const brim  = new T.Mesh(brimGeo, main); brim.position.set(0, 0.008, 0.10);
  const ubGeo = new T.CylinderGeometry(0.645, 1.095, 0.008, 52, 1, false, -Math.PI*0.12, Math.PI*1.24);
  const ub    = new T.Mesh(ubGeo, under); ub.position.set(0, -0.010, 0.10);
  const sb    = new T.Mesh(new T.CylinderGeometry(0.655, 0.655, 0.055, 52, 1, true), sweat); sb.position.y = 0.048;
  const patch = new T.Mesh(new T.BoxGeometry(0.34, 0.13, 0.012), logo); patch.position.set(0, 0.46, 0.652);
  const lbar  = new T.Mesh(new T.BoxGeometry(0.18, 0.056, 0.016), white); lbar.position.set(0, 0.46, 0.658);
  const btn   = new T.Mesh(new T.CylinderGeometry(0.048, 0.048, 0.038, 16),
    new T.MeshPhysicalMaterial({ color: 0x080808, metalness: 0.5 })); btn.position.y = 0.879;
  g.add(crown, top, brim, ub, sb, patch, lbar, btn);
  return g;
}

// ── Load glasses2.obj ─────────────────────────────────────────
async function loadGlassesModel(T) {
  if (meshCache.glassesObj) return meshCache.glassesObj;
  console.log("🔄 Loading glasses...");
  try {
    const { OBJLoader } = await import("three/addons/loaders/OBJLoader.js");
    const { MTLLoader } = await import("three/addons/loaders/MTLLoader.js");

    return new Promise((resolve) => {
      const mtlLoader = new MTLLoader();
      mtlLoader.setResourcePath("/models/");
      mtlLoader.load(
        "/models/glasses2.mtl",
        (materials) => {
          materials.preload();

          const objLoader = new OBJLoader();
          objLoader.setMaterials(materials);
          objLoader.load(
            "/models/glasses2.obj",
            (obj) => {
              console.log("✅ Glasses loaded!");

              obj.traverse((child) => {
                if (child.isMesh) {
                  console.log("MESH:", child.name, child.material?.name);
                  const name = (child.name || "").toLowerCase();

                  if (name.includes("object001") || name === "") {
                    // Lenses — yellow tint transparent
                    child.material = new T.MeshPhysicalMaterial({
                      color: 0xffdd88,
                      transparent: true,
                      opacity: 0.25,
                      side: T.DoubleSide,
                      roughness: 0.0,
                      metalness: 0.0,
                      depthWrite: false,
                    });
                  } else {
                    // Frame — metal
                    child.material = new T.MeshPhysicalMaterial({
                      color: 0x888888,
                      metalness: 0.95,
                      roughness: 0.08,
                      clearcoat: 1.0,
                    });
                  }
                  child.material.needsUpdate = true;
                }
              });

              // Model is 12.3 units wide, center Y=-5.49
              // Scale to 1.8 units wide
              const scale = 1.8 / 12.30;
obj.scale.setScalar(scale);
obj.rotation.x = Math.PI / 2;
obj.rotation.y = 0;
obj.rotation.z = 0;
obj.position.set(0, -1.24 * scale, 0);
              meshCache.glassesObj = obj;
              resolve(obj);
            },
            undefined,
            (err) => {
              console.error("OBJ error:", err);
              resolve(buildGlasses(T));
            }
          );
        },
        undefined,
        (err) => {
          console.error("MTL error:", err);
          // Load without MTL
          const loader = new OBJLoader();
          loader.load("/models/glasses2.obj", (obj) => {
            obj.traverse((child) => {
              if (child.isMesh) {
                child.material = new T.MeshPhysicalMaterial({
                  color: 0x888888, metalness: 0.9, roughness: 0.1,
                });
              }
            });
            const scale = 1.8 / 12.30;
            obj.scale.setScalar(scale);
            obj.rotation.x = Math.PI / 2;
            obj.rotation.y = 0;
            obj.rotation.z = 0;
            obj.position.set(0, -1.24 * scale, 0);
            meshCache.glassesObj = obj;
            resolve(obj);
          }, undefined, () => resolve(buildGlasses(T)));
        }
      );
    });
  } catch (err) {
    console.error("Import failed:", err);
    return buildGlasses(T);
  }
}

// ── Glasses ───────────────────────────────────────────────────
function buildGlasses(T) {
  const g  = new T.Group();
  const fr = new T.MeshPhysicalMaterial({ color: 0x111122, metalness: 0.8, roughness: 0.1, clearcoat: 1 });
  const ln = new T.MeshPhysicalMaterial({ color: 0x88bbee, transparent: true, opacity: 0.22, side: T.DoubleSide });
  const mt = new T.MeshPhysicalMaterial({ color: 0xb0bcc8, metalness: 1, roughness: 0.05, clearcoat: 1 });
  const pd = new T.MeshPhysicalMaterial({ color: 0x99bbdd, transparent: true, opacity: 0.5 });

  const tGeo = new T.TorusGeometry(0.34, 0.042, 28, 100);
  const lf = new T.Mesh(tGeo, fr); lf.position.set(-0.48, 0, 0);
  const rf = new T.Mesh(tGeo, fr); rf.position.set( 0.48, 0, 0);
  const cGeo = new T.CircleGeometry(0.298, 80);
  const lg = new T.Mesh(cGeo, ln); lg.position.set(-0.48, 0, 0.01);
  const rg = new T.Mesh(cGeo, ln); rg.position.set( 0.48, 0, 0.01);
  const iGeo = new T.TorusGeometry(0.310, 0.009, 12, 100);
  const li = new T.Mesh(iGeo, mt); li.position.set(-0.48, 0, 0.020);
  const ri = new T.Mesh(iGeo, mt); ri.position.set( 0.48, 0, 0.020);
  const bGeo = new T.CapsuleGeometry(0.015, 0.18, 10, 16);
  const br = new T.Mesh(bGeo, fr); br.rotation.z = Math.PI/2; br.position.set(0, 0.028, 0);
  const pGeo = new T.SphereGeometry(0.024, 10, 10);
  const lp = new T.Mesh(pGeo, pd); lp.position.set(-0.11, -0.076, 0.062);
  const rp = new T.Mesh(pGeo, pd); rp.position.set( 0.11, -0.076, 0.062);
  const aGeo = new T.CapsuleGeometry(0.013, 0.80, 10, 12);
  const la = new T.Mesh(aGeo, fr); la.rotation.z = Math.PI/2; la.rotation.x = 0.20; la.position.set(-0.96, 0.009, -0.18);
  const ra = new T.Mesh(aGeo, fr); ra.rotation.z = Math.PI/2; ra.rotation.x = 0.20; ra.position.set( 0.96, 0.009, -0.18);
  const hGeo = new T.CylinderGeometry(0.022, 0.022, 0.055, 12);
  const lh = new T.Mesh(hGeo, mt); lh.rotation.x = Math.PI/2; lh.position.set(-0.835, 0.009, -0.020);
  const rh = new T.Mesh(hGeo, mt); rh.rotation.x = Math.PI/2; rh.position.set( 0.835, 0.009, -0.020);
  g.add(lf, rf, lg, rg, li, ri, br, lp, rp, la, ra, lh, rh);
  return g;
}

// ── Earring ───────────────────────────────────────────────────
function buildEarring(T) {
  const gold = new T.MeshPhysicalMaterial({ color: 0xffc830, metalness: 0.97, roughness: 0.04, clearcoat: 1 });
  const gem  = new T.MeshPhysicalMaterial({ color: 0xff2255, transparent: true, opacity: 0.90, roughness: 0 });
  const e    = new T.Group();
  const hoop  = new T.Mesh(new T.TorusGeometry(0.36, 0.048, 24, 120, Math.PI * 1.80), gold);
  hoop.rotation.z = -Math.PI * 0.10;
  const clasp = new T.Mesh(new T.CylinderGeometry(0.044, 0.044, 0.088, 16), gold); clasp.position.set(0, 0.38, 0);
  const g2 = new T.Mesh(new T.OctahedronGeometry(0.075, 1), gem); g2.position.set(0, -0.38, 0);
  e.add(hoop, clasp, g2);
  return e;
}

// ── Watch ─────────────────────────────────────────────────────
function buildWatch(T) {
  const g      = new T.Group();
  const silver = new T.MeshPhysicalMaterial({ color: 0xd2d2d2, metalness: 0.97, roughness: 0.06, clearcoat: 1 });
  const glass  = new T.MeshPhysicalMaterial({ color: 0xaaccff, transparent: true, opacity: 0.13 });
  const dialM  = new T.MeshPhysicalMaterial({ color: 0x020206, roughness: 0.32 });
  const band   = new T.MeshPhysicalMaterial({ color: 0x0e0e0e, roughness: 0.97 });
  const accent = new T.MeshPhysicalMaterial({ color: 0x0088ff, emissive: 0x002255, metalness: 0.4 });
  const white  = new T.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0x404040 });

  const cas  = new T.Mesh(new T.CylinderGeometry(0.44, 0.44, 0.11, 64), silver); cas.rotation.x = Math.PI/2;
  const knob = new T.Mesh(new T.CylinderGeometry(0.040, 0.040, 0.090, 16), silver);
  knob.rotation.z = Math.PI/2; knob.position.set(0.484, 0, 0);
  const gl = new T.Mesh(new T.CircleGeometry(0.39, 64), glass); gl.position.z = 0.058;
  const di = new T.Mesh(new T.CircleGeometry(0.37, 64), dialM); di.position.z = 0.055;
  for (let i = 0; i < 12; i++) {
    const a = (i/12)*Math.PI*2;
    const m = new T.Mesh(new T.BoxGeometry(i%3===0?0.038:0.018, i%3===0?0.092:0.058, 0.004), i%3===0?accent:white);
    m.position.set(Math.sin(a)*0.28, Math.cos(a)*0.28, 0.058); m.rotation.z = -a; g.add(m);
  }
  const hH = new T.Mesh(new T.BoxGeometry(0.028, 0.165, 0.005), white); hH.position.set(0.028, 0.058, 0.062); hH.rotation.z = 0.55;
  const mH = new T.Mesh(new T.BoxGeometry(0.018, 0.245, 0.005), white); mH.position.set(-0.023, 0.088, 0.062); mH.rotation.z = -0.22;
  const sH = new T.Mesh(new T.BoxGeometry(0.007, 0.280, 0.004), accent); sH.position.z = 0.064;
  const dot= new T.Mesh(new T.CylinderGeometry(0.021, 0.021, 0.007, 16), silver); dot.rotation.x = Math.PI/2; dot.position.z = 0.066;
  const bt = new T.Mesh(new T.BoxGeometry(0.40, 0.52, 0.058), band); bt.position.y =  0.50;
  const bb = new T.Mesh(new T.BoxGeometry(0.36, 0.42, 0.058), band); bb.position.y = -0.48;
  for (let i = 0; i < 5; i++) {
    const h = new T.Mesh(new T.CylinderGeometry(0.016,0.016,0.074,12), new T.MeshPhysicalMaterial({color:0x030303}));
    h.rotation.x = Math.PI/2; h.position.set(0,-0.32-i*0.055,0); g.add(h);
  }
  g.add(cas, knob, gl, di, hH, mH, sH, dot, bt, bb);
  return g;
}

// ── Render mesh to offscreen canvas ──────────────────────────
function renderMesh(mesh, rx, ry, rz, camZ = 3, fov = 50, camPos = null) {
  const size = 512;
  renderer.setSize(size, size, false);
  camera.fov    = fov;
  camera.aspect = 1;
  if (camPos) {
    camera.position.set(camPos.x, camPos.y, camPos.z);
    camera.lookAt(0, 0, 0);
  } else {
    camera.position.set(0, 0, camZ);
    camera.lookAt(0, 0, 0);
  }
  camera.updateProjectionMatrix();
  while (scene.children.length > 4) scene.remove(scene.children[scene.children.length - 1]);
  mesh.rotation.set(rx, ry, rz);
  scene.add(mesh);
  renderer.render(scene, camera);
  const out = document.createElement("canvas");
  out.width = size; out.height = size;
  out.getContext("2d").drawImage(renderer.domElement, 0, 0);
  return out;
}

function getAngles(lm) {
  const emx  = (lm[33].x + lm[263].x) / 2;
  const yaw  = (lm[1].x - emx) * 3.5;
  const emy  = (lm[33].y + lm[263].y) / 2;
  const pitch= (lm[1].y - emy - 0.07) * 2.8;
  const roll = Math.atan2(lm[263].y - lm[33].y, lm[263].x - lm[33].x) * 1.8;
  return { yaw, pitch, roll };
}

export function tickAnimation() { animAngle += 0.014; }

export async function draw3DOverlay(ctx, product, landmarks, vidW, vidH) {
  if (!landmarks || !product) return;
  await ensureThree();
  console.log("draw3DOverlay called:", product.category, product.name);

  const lm  = landmarks;
  const cat = product.category || "eyewear";
  const px  = (l) => ({ x: l.x * vidW, y: l.y * vidH });

  const lEye = px(lm[33]);  const rEye = px(lm[263]);
  const lEar = px(lm[234]); const rEar = px(lm[454]);
  const chin = px(lm[152]); const topH = px(lm[10]);

  const eyeCX = (lEye.x + rEye.x) / 2;
  const eyeW  = Math.abs(rEye.x - lEye.x);
  const faceW = Math.abs(rEar.x - lEar.x);
  const faceH = Math.abs(chin.y  - topH.y);
  const eyeCY = (lEye.y + rEye.y) / 2;
  const { yaw, pitch, roll } = getAngles(lm);
  const sway = Math.sin(animAngle * 0.38) * 0.020;

  // ── EYEWEAR ────────────────────────────────────────────────
 if (cat === "eyewear") {
    const glassesMesh = await loadGlassesModel(THREE);
    // Log mesh names once
    if (!window._glassesLogged) {
        window._glassesLogged = true;
          glassesMesh.traverse((child) => {
        if (child.isMesh) {
          console.log("MESH:", child.name, "| parent:", child.parent?.name, "| mat color:", child.material?.color);
        }
      });
    }
    // Camera looks from -Y direction since glasses face -Y
    const off = renderMesh(glassesMesh, pitch*0.22, yaw*0.32+sway, 0, 3, 50, {x: 0, y: -3, z: 0});
    const tw      = sm("ew_w", eyeW * 1.3);
    const canvasFill = 0.686;
    const drawW   = tw / canvasFill;
    const drawH   = drawW * 0.90;
    const tx      = sm("ew_x", eyeCX);
    const ty      = sm("ew_y", eyeCY - eyeW * -0.15);
    const ta      = sm("ew_a", roll);
    ctx.save();
    ctx.translate(tx, ty); ctx.rotate(ta);
    ctx.drawImage(off, -drawW/2, -drawH/2, drawW, drawH);
    ctx.restore();

  // ── HAT (real OBJ model) ───────────────────────────────────
  } else if (cat === "hat") {
    const hatMesh = await loadCapModel(THREE);

    const off = renderMesh(hatMesh, 0.32 + pitch*0.15, yaw*0.35 + sway, roll * 2.5, 3, 50);
    const modelFillX   = 1.4 / 2.797;
    const brimFracDown = 0.75;  // brim now higher in canvas due to tilt

    const tw = sm("hat_w", faceW / modelFillX);
    const th = tw;

    const hatCX  = sm("hat_x", (lEar.x + rEar.x) / 2);
    const drawTop= topH.y - brimFracDown * th + faceH * 0.30;
    const hatCY  = sm("hat_y", drawTop + th / 2);
    const ta     = roll;

    ctx.save();
    ctx.translate(hatCX, hatCY);
    ctx.rotate(roll);  // direct roll, no smoothing
    ctx.drawImage(off, -tw/2, -th/2, tw, th);
    ctx.restore();

  // ── JEWELRY ────────────────────────────────────────────────
  } else if (cat === "jewelry") {
    if (!meshCache.le) meshCache.le = buildEarring(THREE);
    if (!meshCache.re) meshCache.re = buildEarring(THREE);

    // Earring: hoop radius 0.36, total height ~1.5 units
    // fills 1.5/2.797 = 53.6% of canvas height
    const earCanvasFill = 0.536;
    const earH   = faceH * 0.26;
    const drawH  = earH / earCanvasFill;
    const drawW  = drawH * 0.65;

    const lAlpha = Math.max(0, Math.min(0.95, 0.95 - yaw * 2.8));
    const rAlpha = Math.max(0, Math.min(0.95, 0.95 + yaw * 2.8));
    const lx = sm("le_x", lEar.x); const ly = sm("le_y", lEar.y);
    const rx = sm("re_x", rEar.x); const ry = sm("re_y", rEar.y);

    if (lAlpha > 0.04) {
      const lo = renderMesh(meshCache.le, 0, sway, 0, 3, 50);
      ctx.save(); ctx.globalAlpha = lAlpha;
      ctx.translate(lx - drawW * 0.20, ly + faceH * 0.04);
      ctx.rotate(roll);
      ctx.drawImage(lo, -drawW/2, 0, drawW, drawH);
      ctx.restore(); ctx.globalAlpha = 1;
    }
    if (rAlpha > 0.04) {
      const ro = renderMesh(meshCache.re, 0, sway, 0, 3, 50);
      ctx.save(); ctx.globalAlpha = rAlpha;
      ctx.translate(rx + drawW * 0.20, ry + faceH * 0.04);
      ctx.rotate(roll);
      ctx.drawImage(ro, -drawW/2, 0, drawW, drawH);
      ctx.restore(); ctx.globalAlpha = 1;
    }

  // ── WATCH ──────────────────────────────────────────────────
  } else if (cat === "watch") {
    if (!meshCache.wt) meshCache.wt = buildWatch(THREE);
    // Watch: case radius 0.44, total height ~1.44
    // fills 1.44/2.797 = 51.5% of canvas
    const watchCanvasFill = 0.515;
    const wPx  = faceW * 0.46;
    const drawS= wPx / watchCanvasFill;

    const off = renderMesh(meshCache.wt, -0.26+pitch*0.16, sway, 0, 3, 50);
    const tx  = sm("wt_x", eyeCX + faceW*0.18);
    const ty  = sm("wt_y", chin.y + faceH*0.26);
    ctx.save();
    ctx.translate(tx, ty); ctx.rotate(roll*0.28);
    ctx.drawImage(off, -drawS/2, -drawS/2, drawS, drawS);
    ctx.restore();
  }
}