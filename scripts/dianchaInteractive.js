/* ==========================================================================
   宋器茶录 · 写实三维「击拂点茶」互动体验
   复用同源摄影棚 IBL 环境光与建窑黑釉兔毫盏模型，配黑檀木茂密圆头茶刷实时击拂
   ========================================================================== */

import * as THREE from "./vendor/three.module.min.js";
import { buildStudioEnvironment, createDianchaJianAssembly } from "./vessel3d.js?v=4";

function createDenseBristleTexture() {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#241610");   // 刷尖深棕
  grad.addColorStop(0.35, "#4c2c1d"); // 中段棕红
  grad.addColorStop(1, "#6b402a");   // 根部暖棕
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const tone = Math.random();
    ctx.strokeStyle =
      tone > 0.65
        ? `rgba(148, 96, 62, ${0.18 + Math.random() * 0.25})`
        : `rgba(24, 14, 10, ${0.22 + Math.random() * 0.35})`;
    ctx.lineWidth = 0.8 + Math.random() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDenseTeaBrush() {
  const brush = new THREE.Group();

  // 黑檀木温润木质（参考图三：深褐黑檀木，带柔和木蜡光泽）
  const ebonyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#3b3129"),
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.28,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.9,
  });

  // 车削黑檀木刷柄：下半段光滑圆筒 + 上半段 6 道车制凹槽环纹 + 圆润顶珠
  const handlePts = [
    new THREE.Vector2(0.001, 0.42),
    new THREE.Vector2(0.112, 0.42),
    new THREE.Vector2(0.118, 0.44),
    new THREE.Vector2(0.116, 1.02), // 光滑中段
  ];

  // 6 道手工车制防滑凹槽握环（还原图三手柄质感）
  let y = 1.04;
  for (let i = 0; i < 6; i++) {
    handlePts.push(new THREE.Vector2(0.098, y));
    handlePts.push(new THREE.Vector2(0.116, y + 0.045));
    handlePts.push(new THREE.Vector2(0.114, y + 0.085));
    y += 0.115;
  }
  handlePts.push(new THREE.Vector2(0.092, y + 0.04));
  handlePts.push(new THREE.Vector2(0.055, y + 0.085));
  handlePts.push(new THREE.Vector2(0.001, y + 0.095));

  const handleGeo = new THREE.LatheGeometry(handlePts, 40);
  const handleMesh = new THREE.Mesh(handleGeo, ebonyMat);
  brush.add(handleMesh);

  // 茂密圆头刷毛核心（确保从任何角度看都饱满厚实、不露空隙）
  const bristleTex = createDenseBristleTexture();
  const coreMat = new THREE.MeshPhysicalMaterial({
    map: bristleTex,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.45,
    sheenColor: new THREE.Color("#8b5a3c"),
    sheenRoughness: 0.65,
    envMapIntensity: 0.7,
  });

  // 刷头呈自然微张的圆台毛束形态（根部贴合木柄，刷尖略微散开并齐平微弧）
  const corePts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.125, 0.005),
    new THREE.Vector2(0.158, 0.025),
    new THREE.Vector2(0.168, 0.08),
    new THREE.Vector2(0.145, 0.22),
    new THREE.Vector2(0.116, 0.38),
    new THREE.Vector2(0.104, 0.43),
  ];
  const coreGeo = new THREE.LatheGeometry(corePts, 36);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  brush.add(coreMesh);

  // 外层 240 根细密棕毛纤维（InstancedMesh 高性能渲染，呈现真实毛刷的蓬松绒毛层次）
  const hairCount = 240;
  const hairGeo = new THREE.CylinderGeometry(0.0042, 0.0068, 0.42, 5, 1);
  hairGeo.translate(0, -0.21, 0);
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#5c3624"),
    roughness: 0.64,
    sheen: 0.5,
    sheenColor: new THREE.Color("#9e6b4b"),
    sheenRoughness: 0.6,
  });

  const hairs = new THREE.InstancedMesh(hairGeo, hairMat, hairCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = ["#331d14", "#4a2a1c", "#633925", "#7a4930", "#291710"];

  for (let i = 0; i < hairCount; i++) {
    // 分布在 3 层同心环上，外层最密，微向外张开
    const ring = i < 130 ? 1.0 : i < 200 ? 0.78 : 0.52;
    const angle = (i * 2.399963) + (Math.random() - 0.5) * 0.12; // 黄金角均匀排布
    const rootR = 0.098 * ring + (Math.random() - 0.5) * 0.012;
    const flare = 0.14 * ring + (Math.random() - 0.5) * 0.04;
    const lenScale = 0.94 + Math.random() * 0.12;

    dummy.position.set(Math.cos(angle) * rootR, 0.425, Math.sin(angle) * rootR);
    dummy.rotation.set(0, -angle, 0);
    dummy.rotateZ(flare);
    dummy.scale.set(1, lenScale, 1);
    dummy.updateMatrix();
    hairs.setMatrixAt(i, dummy.matrix);

    color.set(palette[i % palette.length]);
    hairs.setColorAt(i, color);
  }
  hairs.instanceMatrix.needsUpdate = true;
  if (hairs.instanceColor) hairs.instanceColor.needsUpdate = true;
  brush.add(hairs);

  brush.scale.setScalar(0.95);
  return brush;
}

export class DianchaWhisk3D {
  constructor(container, { onStageChange, onProgressChange }) {
    this.container = container;
    this.onStageChange = onStageChange;
    this.onProgressChange = onProgressChange;

    this.progress = 0.06;
    this.targetProgress = 0.06;
    this.currentStage = 0;
    this.isWhisking = false;
    this.visible = true;
    this.swirlSpeed = 0;
    this.whiskTargetX = 0.22;
    this.whiskTargetZ = 0.12;
    this.whiskPosX = 0.22;
    this.whiskPosZ = 0.12;
    this.scrollYaw = 0;
    this.targetScrollYaw = 0;

    this.colorPaste = new THREE.Color("#49533e"); // 一汤浓绿茶膏
    this.colorMid = new THREE.Color("#c9ccb8");   // 三四汤初乳
    this.colorSnow = new THREE.Color("#ffffff");  // 七汤纯白雪沫

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const r = this.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setClearColor(0x000000, 0);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.98;
    r.domElement.style.display = "block";
    r.domElement.style.touchAction = "none";
    container.style.userSelect = "none";
    container.style.webkitUserSelect = "none";
    container.appendChild(r.domElement);

    this.scene = new THREE.Scene();
    this.envRT = buildStudioEnvironment(r);
    this.scene.environment = this.envRT.texture;

    // 调远视角，完整呈现整只建盏、口沿、底足阴影与茶刷全貌
    this.camera = new THREE.PerspectiveCamera(31, 1, 0.1, 30);
    this.camera.position.set(0, 4.95, 3.85);
    this.camera.lookAt(0, 0.72, 0);

    const key = new THREE.DirectionalLight(0xfff6ea, 1.15);
    key.position.set(-3.8, 5.2, 3.2);
    this.scene.add(key);

    const aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
    this.bowl = createDianchaJianAssembly(aniso);
    this.scene.add(this.bowl.group);

    this.whisk = createDenseTeaBrush();
    this.whisk.position.set(0.22, 0.65, 0.12);
    this.whisk.rotation.set(0.18, 0, -0.14);
    this.scene.add(this.whisk);

    this._applyFoamVisual(this.progress);
    this._bindEvents();
    this._resize();

    this.clock = new THREE.Clock();
    this._loop = this._loop.bind(this);
    r.setAnimationLoop(this._loop);
  }

  setStage(stageIndex) {
    const stageTargets = [0.06, 0.22, 0.38, 0.54, 0.7, 0.85, 1.0];
    this.targetProgress = stageTargets[stageIndex] ?? 0.06;
    this.currentStage = stageIndex;
    this.swirlSpeed = 4.2;
    this.onProgressChange?.(this.targetProgress);
  }

  nudgeWhisk() {
    this._addEnergy(0.16);
    const angle = Math.random() * Math.PI * 2;
    this.whiskTargetX = Math.cos(angle) * 0.36;
    this.whiskTargetZ = Math.sin(angle) * 0.36;
  }

  reset() {
    this.targetProgress = 0.05;
    this.currentStage = 0;
    this.swirlSpeed = 0.4;
    this.onProgressChange?.(this.targetProgress);
    this.onStageChange?.(0);
  }

  setScrollProgress(p) {
    this.targetScrollYaw = (p - 0.5) * 0.65;
  }

  _addEnergy(amount) {
    this.targetProgress = Math.min(1, this.targetProgress + amount);
    this.swirlSpeed = Math.min(9.0, this.swirlSpeed + amount * 24);
    this.onProgressChange?.(this.targetProgress);

    const newStage = Math.min(6, Math.floor(this.targetProgress * 6.95));
    if (newStage !== this.currentStage) {
      this.currentStage = newStage;
      this.onStageChange?.(newStage);
    }
  }

  _applyFoamVisual(p) {
    const levelY = 0.44 + p * 0.6;
    const targetR = this.bowl.innerRadiusAt(levelY) + 0.008;
    const scaleXZ = Math.max(0.32, targetR / this.bowl.baseR);

    this.bowl.foamMesh.position.y = levelY;
    this.bowl.foamMesh.scale.set(scaleXZ, 0.5 + p * 1.15, scaleXZ);

    const col = new THREE.Color();
    if (p < 0.45) {
      col.copy(this.colorPaste).lerp(this.colorMid, p / 0.45);
    } else {
      col.copy(this.colorMid).lerp(this.colorSnow, (p - 0.45) / 0.55);
    }
    this.bowl.foamMat.color.copy(col);
    this.bowl.foamMat.normalScale.setScalar(0.35 + p * 0.85);
    this.bowl.foamMat.sheen = 0.15 + p * 0.65;
  }

  _bindEvents() {
    const el = this.renderer.domElement;
    let lastX = 0;
    let lastY = 0;

    const mapPointerToBowl = (e) => {
      const rect = el.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      const r = Math.hypot(nx, ny);
      const maxR = 0.56;
      const clamped = r > maxR ? maxR / r : 1;
      return { x: nx * clamped * 0.72, z: ny * clamped * 0.72 };
    };

    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.isWhisking = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
      const p = mapPointerToBowl(e);
      this.whiskTargetX = p.x;
      this.whiskTargetZ = p.z;
    });

    el.addEventListener("pointermove", (e) => {
      const p = mapPointerToBowl(e);
      if (this.isWhisking) {
        this.whiskTargetX = p.x;
        this.whiskTargetZ = p.z;
        const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
        if (dist > 1.5) {
          this._addEnergy(dist * 0.0007);
        }
        lastX = e.clientX;
        lastY = e.clientY;
      }
    });

    const stop = () => {
      this.isWhisking = false;
    };
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
    el.addEventListener("lostpointercapture", stop);

    this._ro = new ResizeObserver(() => {
      window.requestAnimationFrame(() => this._resize());
    });
    this._ro.observe(this.container);

    if ("IntersectionObserver" in window) {
      this._io = new IntersectionObserver((entries) => {
        this.visible = entries.some((en) => en.isIntersecting);
      });
      this._io.observe(this.container);
    }
  }

  _resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _loop() {
    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this.visible) return;

    const smoothStep = 1 - Math.exp(-dt * 7);
    this.progress += (this.targetProgress - this.progress) * smoothStep;
    this._applyFoamVisual(this.progress);

    this.swirlSpeed *= Math.pow(0.92, dt * 60);
    this.scrollYaw += (this.targetScrollYaw - this.scrollYaw) * smoothStep;
    this.bowl.group.rotation.y = this.scrollYaw;
    this.bowl.foamMesh.rotation.y += dt * (0.18 + this.swirlSpeed * 0.75);

    this.whiskPosX += (this.whiskTargetX - this.whiskPosX) * (1 - Math.exp(-dt * 12));
    this.whiskPosZ += (this.whiskTargetZ - this.whiskPosZ) * (1 - Math.exp(-dt * 12));

    const foamY = this.bowl.foamMesh.position.y;
    const bob = Math.sin(performance.now() * 0.004) * 0.012;
    this.whisk.position.set(this.whiskPosX, foamY - 0.04 + bob, this.whiskPosZ);
    this.whisk.rotation.y += dt * (0.35 + this.swirlSpeed * 1.4);
    this.whisk.rotation.x = 0.16 + this.whiskPosZ * 0.22;
    this.whisk.rotation.z = -0.14 - this.whiskPosX * 0.22;

    this.renderer.render(this.scene, this.camera);
  }
}
