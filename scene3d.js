import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// Detect software WebGL rasterizers safely and release probe context immediately
const isSoftwareGl = (() => {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

let activeInstance = null;

function effectiveQuality(requested) {
  if (requested === "eco") return "eco";
  if (requested === "high") return isSoftwareGl ? "balanced" : "high";
  if (requested === "balanced") return "balanced";
  // Auto mode: adapt to hardware memory/cores & WebGL support
  const lowMem = (navigator.deviceMemory || 8) <= 4;
  const lowCpu = (navigator.hardwareConcurrency || 8) <= 4;
  if (!hasWebGLSupport()) return "eco";
  if (isSoftwareGl || (lowMem && lowCpu)) return "balanced";
  return "high";
}

function hasWebGLSupport() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function disposeCityScene() {
  if (activeInstance) {
    activeInstance.dispose();
    activeInstance = null;
  }
}

function drawEco2DCity(container, state, onSelectAsset) {
  container.innerHTML = "";
  const canvas = document.createElement("canvas");
  canvas.className = "hqCanvas2D";
  container.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const clickableZones = [];
  let raf = 0;

  function renderFrame(ts = 0) {
    const rect = container.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Rich isometric skyline night backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#08142b");
    grad.addColorStop(1, "#040915");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Isometric ground grid
    const cx = w / 2;
    const cy = h * 0.56;
    ctx.strokeStyle = "rgba(120, 175, 255, 0.14)";
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 38 - 140, cy - i * 19 + 70);
      ctx.lineTo(cx + i * 38 + 140, cy - i * 19 - 70);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + i * 38 - 140, cy + i * 19 - 70);
      ctx.lineTo(cx + i * 38 + 140, cy + i * 19 + 70);
      ctx.stroke();
    }

    clickableZones.length = 0;
    const allPlots = [...state.businesses.slice(0, 10), ...state.properties.slice(0, 9)];
    const cols = 5;
    allPlots.forEach((asset, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const gx = (col - 2) * 52;
      const gy = (row - 1.5) * 32;
      const sx = cx + (gx - gy) * 0.92;
      const sy = cy + (gx + gy) * 0.44;
      const owned = Boolean(state.own[asset.id]);
      const ready = (state.own[asset.id]?.uncollected || 0) > 0;
      const bh = owned ? 28 + ((idx % 4) * 10 + (state.own[asset.id]?.level || 1) * 3) : 10;

      // Footprint base
      ctx.fillStyle = owned ? "rgba(245, 195, 94, 0.22)" : "rgba(255, 255, 255, 0.06)";
      ctx.beginPath();
      ctx.moveTo(sx, sy - 11);
      ctx.lineTo(sx + 22, sy);
      ctx.lineTo(sx, sy + 11);
      ctx.lineTo(sx - 22, sy);
      ctx.closePath();
      ctx.fill();

      // Extruded isometric block
      ctx.fillStyle = owned
        ? asset.kind === "Business"
          ? "#d6972e"
          : "#2e8b76"
        : "rgba(38, 62, 104, 0.65)";
      ctx.fillRect(sx - 13, sy - bh, 13, bh);
      ctx.fillStyle = owned
        ? asset.kind === "Business"
          ? "#f5c35e"
          : "#4fd6b3"
        : "rgba(56, 86, 138, 0.65)";
      ctx.fillRect(sx, sy - bh, 13, bh);

      if (ready) {
        const bob = Math.sin(ts * 0.004 + idx) * 3;
        ctx.fillStyle = "#ffe58f";
        ctx.beginPath();
        ctx.arc(sx, sy - bh - 10 + bob, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      clickableZones.push({ id: asset.id, x: sx, y: sy - bh / 2, r: 22 });
    });
    if (state.animate !== false) {
      raf = requestAnimationFrame(renderFrame);
    }
  }

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hit = clickableZones.find((z) => Math.hypot(z.x - px, z.y - py) <= z.r);
    if (hit && onSelectAsset) onSelectAsset(hit.id);
  });

  renderFrame(0);
  return {
    setCameraPreset() {},
    dispose() {
      cancelAnimationFrame(raf);
      canvas.remove();
    },
  };
}

// Build composite 3-12 part procedural building groups grounded at y=0
function buildPlotMesh(asset, own, index) {
  const group = new THREE.Group();
  const isOwned = Boolean(own);
  const isBiz = asset.kind === "Business";
  const level = own?.level || 1;
  const ready = (own?.uncollected || 0) > 0;

  // Base concrete/glass plinth (always present)
  const plinthGeo = new THREE.BoxGeometry(2.4, 0.24, 2.4);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: isOwned ? (isBiz ? 0x26344f : 0x1e3b46) : 0x121d33,
    roughness: 0.72,
    metalness: 0.18,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  group.add(plinth);

  if (!isOwned) {
    // Blueprint pad outline for unowned purchase plots
    const padGeo = new THREE.BoxGeometry(1.75, 0.08, 1.75);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x2a4574,
      roughness: 0.85,
      metalness: 0.1,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = 0.28;
    group.add(pad);
  } else if (isBiz) {
    // Multi-part commercial tower / storefront (primary tower + glass facade + crown + sign)
    const height = 1.4 + (index % 4) * 0.45 + level * 0.22;
    const bodyGeo = new THREE.BoxGeometry(1.65, height, 1.65);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a6d,
      roughness: 0.42,
      metalness: 0.45,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.24 + height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Metallic golden architectural fins & crown
    const crownGeo = new THREE.BoxGeometry(1.82, 0.18, 1.82);
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xf5c35e,
      roughness: 0.22,
      metalness: 0.85,
    });
    const crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.y = 0.24 + height + 0.09;
    crown.castShadow = true;
    group.add(crown);

    // Glowing lobby band
    const lobbyGeo = new THREE.BoxGeometry(1.72, 0.26, 1.72);
    const lobbyMat = new THREE.MeshStandardMaterial({
      color: own.paused ? 0x5c677d : 0xffd97d,
      emissive: own.paused ? 0x000000 : 0xd99526,
      emissiveIntensity: own.paused ? 0 : 0.45,
      roughness: 0.18,
      metalness: 0.25,
    });
    const lobby = new THREE.Mesh(lobbyGeo, lobbyMat);
    lobby.position.y = 0.42;
    group.add(lobby);

    // Rooftop antenna / penthouse core
    const spireGeo = new THREE.CylinderGeometry(0.08, 0.14, 0.55, 8);
    const spire = new THREE.Mesh(spireGeo, crownMat);
    spire.position.y = 0.24 + height + 0.44;
    group.add(spire);
  } else {
    // Property estate / residence (main hall + pitched roof + wing + porch)
    const isLux = asset.tier === "luxury" || asset.category === "Commercial Properties";
    const h = isLux ? 1.5 : 0.95;
    const houseMat = new THREE.MeshStandardMaterial({
      color: isLux ? 0x2c4870 : 0x284e57,
      roughness: 0.55,
      metalness: 0.25,
    });
    const hall = new THREE.Mesh(new THREE.BoxGeometry(1.7, h, 1.35), houseMat);
    hall.position.y = 0.24 + h / 2;
    hall.castShadow = true;
    hall.receiveShadow = true;
    group.add(hall);

    const roofMat = new THREE.MeshStandardMaterial({
      color: isLux ? 0xf5c35e : 0x4fd6b3,
      roughness: 0.3,
      metalness: 0.65,
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.26, 0.65, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.24 + h + 0.32;
    roof.castShadow = true;
    group.add(roof);

    // Warm window strip when tenant occupies property
    const winMat = new THREE.MeshStandardMaterial({
      color: own.tenant ? 0xffe49e : 0x1a2842,
      emissive: own.tenant ? 0xf5b342 : 0x000000,
      emissiveIntensity: own.tenant ? 0.6 : 0,
      roughness: 0.2,
    });
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.22, 0.9), winMat);
    win.position.y = 0.24 + h * 0.55;
    group.add(win);
  }

  // Floating collectable beacon diamond above any asset with uncollected BC/Rent
  if (ready) {
    const beaconGeo = new THREE.OctahedronGeometry(0.28, 0);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xffe27a,
      emissive: 0xffae22,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.9,
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    const baseY = isBiz ? 3.5 : 2.6;
    beacon.position.y = baseY;
    beacon.userData.isBeacon = true;
    beacon.userData.baseY = baseY;
    group.add(beacon);
  }

  // Invisible simple proxy collider for crisp raycasting (layers=1)
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 3.6, 2.4),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.8;
  hitMesh.layers.set(1);
  hitMesh.userData.assetId = asset.id;
  group.add(hitMesh);

  return group;
}

export function mountCityScene(container, state, onSelectAsset) {
  disposeCityScene();
  if (!container) return { setCameraPreset() {}, dispose() {} };

  const mode = effectiveQuality(state.quality || "auto");
  if (mode === "eco") {
    activeInstance = drawEco2DCity(container, state, onSelectAsset);
    return activeInstance;
  }

  const high = mode === "high" && !isSoftwareGl;
  container.innerHTML = "";
  const rect = container.getBoundingClientRect();
  const width = Math.max(320, rect.width || 680);
  const height = Math.max(260, rect.height || 360);

  const renderer = new THREE.WebGLRenderer({
    antialias: high,
    powerPreference: high ? "high-performance" : "default",
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(high ? Math.min(window.devicePixelRatio || 1, 2) : 1);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = high;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "hqCanvas3D";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060e1f);
  scene.fog = new THREE.FogExp2(0x060e1f, 0.024);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 160);
  camera.position.set(14.5, 11.5, 14.5);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.45;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.minDistance = 8;
  controls.maxDistance = 30;
  controls.target.set(0, 0.8, 0);

  // Warm key + cool hemisphere lighting rig
  const hemi = new THREE.HemisphereLight(0x7fb4ff, 0x091326, 1.1);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe8c2, 2.2);
  keyLight.position.set(14, 22, 10);
  if (high) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  // Horizon-extending city floor & architectural avenue strips
  const floorGeo = new THREE.PlaneGeometry(140, 140);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x071022,
    roughness: 0.9,
    metalness: 0.1,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(34, 17, 0x294b7d, 0x132647);
  grid.position.y = 0.015;
  scene.add(grid);

  // Golden Central Avenue divider
  const aveGeo = new THREE.BoxGeometry(19, 0.04, 0.85);
  const aveMat = new THREE.MeshStandardMaterial({
    color: 0x15294c,
    roughness: 0.5,
    metalness: 0.4,
  });
  const avenue = new THREE.Mesh(aveGeo, aveMat);
  avenue.position.y = 0.02;
  scene.add(avenue);

  // Plot all 10 Businesses (north boulevard) + 9 Properties (south boulevard)
  const clickableTargets = [];
  const beacons = [];
  state.businesses.slice(0, 10).forEach((b, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const mesh = buildPlotMesh(b, state.own[b.id], i);
    mesh.position.set((col - 2) * 3.4, 0, -2.4 - row * 3.4);
    scene.add(mesh);
    mesh.traverse((c) => {
      if (c.userData?.assetId) clickableTargets.push(c);
      if (c.userData?.isBeacon) beacons.push(c);
    });
  });

  state.properties.slice(0, 9).forEach((pItem, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const mesh = buildPlotMesh(pItem, state.own[pItem.id], i);
    mesh.position.set((col - 2) * 3.4, 0, 2.4 + row * 3.4);
    scene.add(mesh);
    mesh.traverse((c) => {
      if (c.userData?.assetId) clickableTargets.push(c);
      if (c.userData?.isBeacon) beacons.push(c);
    });
  });

  // Ambient cruising city lights (instanced small shuttles along central avenue)
  const carGeo = new THREE.BoxGeometry(0.45, 0.14, 0.22);
  const carMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xf5c35e,
    emissiveIntensity: 0.9,
  });
  const carCount = 6;
  const cars = new THREE.InstancedMesh(carGeo, carMat, carCount);
  cars.frustumCulled = false;
  scene.add(cars);

  const _mat = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3(1, 1, 1);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let camTargetPos = null;
  let camTargetLook = null;
  controls.addEventListener("start", () => {
    camTargetPos = null;
    camTargetLook = null;
  });

  const raycaster = new THREE.Raycaster();
  raycaster.layers.set(1);
  const pointer = new THREE.Vector2();
  let downXY = null;

  function onPointerDown(e) {
    downXY = [e.clientX, e.clientY];
  }
  function onPointerUp(e) {
    if (!downXY) return;
    if (Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) > 7) return;
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickableTargets, false);
    if (hits.length && onSelectAsset) {
      onSelectAsset(hits[0].object.userData.assetId);
    }
  }

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointerup", onPointerUp);

  function onContextLost(e) {
    e.preventDefault();
    disposed = true;
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
  }
  function onContextRestored() {
    if (container.isConnected) {
      mountCityScene(container, state, onSelectAsset);
    }
  }
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);
  renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

  function onResize() {
    if (!container.isConnected) return;
    const r = container.getBoundingClientRect();
    const nw = Math.max(300, r.width);
    const nh = Math.max(240, r.height);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  }
  window.addEventListener("resize", onResize);

  let frameId = 0;
  let disposed = false;
  const clock = new THREE.Clock();

  function afterDraw(cb) {
    const gl = renderer.getContext();
    const sync = gl?.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed || !container.isConnected) return;
    const dt = Math.min(0.1, clock.getDelta());
    const elapsed = clock.elapsedTime;

    if (camTargetPos && camTargetLook) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, camTargetPos.x, 5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, camTargetPos.y, 5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, camTargetPos.z, 5, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, camTargetLook.x, 5, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, camTargetLook.y, 5, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, camTargetLook.z, 5, dt);
      if (camera.position.distanceTo(camTargetPos) < 0.08) {
        camTargetPos = null;
        camTargetLook = null;
      }
    }
    controls.update();

    if (state.animate !== false) {
      for (let i = 0; i < beacons.length; i++) {
        beacons[i].rotation.y += dt * 1.8;
        const baseY = beacons[i].userData.baseY ?? 3.0;
        beacons[i].position.y = baseY + Math.sin(elapsed * 3 + i) * 0.14;
      }
      for (let i = 0; i < carCount; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const speed = 1.9 + (i % 3) * 0.4;
        const raw = ((elapsed * speed + i * 3.1) % 18) - 9;
        _pos.set(raw * dir, 0.11, dir > 0 ? 0.18 : -0.18);
        _mat.compose(_pos, _quat, _scale);
        cars.setMatrixAt(i, _mat);
      }
      cars.instanceMatrix.needsUpdate = true;
    }

    renderer.render(scene, camera);
    if (isSoftwareGl || mode === "balanced") {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }
  tick();

  activeInstance = {
    setCameraPreset(preset) {
      if (preset === "aerial") {
        camTargetPos = new THREE.Vector3(0.1, 21, 9);
        camTargetLook = new THREE.Vector3(0, 0, 0);
      } else if (preset === "street") {
        camTargetPos = new THREE.Vector3(10.5, 4.2, 8.2);
        camTargetLook = new THREE.Vector3(0, 1.2, 0);
      } else {
        camTargetPos = new THREE.Vector3(14.5, 11.5, 14.5);
        camTargetLook = new THREE.Vector3(0, 0.8, 0);
      }
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      envTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
  return activeInstance;
}
