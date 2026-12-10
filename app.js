import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const STORAGE_KEY = "thuy_canh_3_tang_progress_v2";
const DRAG_THRESHOLD_PX = 5;
const CAMERA_EASE_MS = 450;

const TRANSPARENT_RENDER_ORDER = new Map([
  ["Mat_Nutrient_Water", 1],
  ["Mat_Reservoir_Water", 1],
  ["Mat_SupplyPipe_Aqua", 1],
  ["Mat_WaterTube_ClearBlue", 1],
  ["Mat_Reservoir_SmokedClear", 2],
  ["Mat_Mica_Back_FrostedWhite", 2],
  ["Mat_Mica_Back_Edge", 2],
  ["Mat_Mica_L1_Clear", 3],
  ["Mat_Mica_L1_Edge", 3],
  ["Mat_Mica_L2_FrostedMint", 4],
  ["Mat_Mica_L2_Edge", 4],
  ["Mat_Mica_L3_AccentEmerald", 5],
  ["Mat_Mica_L3_Edge", 5],
]);

const GLOBAL_CAMERA_PRESETS = {
  overview: { position: [0.86, 0.56, 1.48], target: [0.06, 0.40, 0.00] },
  front: { position: [0.06, 0.42, 1.45], target: [0.06, 0.40, 0.00] },
  back: { position: [0.06, 0.42, -1.45], target: [0.06, 0.40, 0.00] },
  side: { position: [1.45, 0.44, 0.00], target: [0.06, 0.40, 0.00] },
  top: { position: [0.06, 1.65, 0.25], target: [0.06, 0.40, 0.00] },
};

const state = {
  data: null,
  currentIdx: 0,
  unit: "cm",
  viewMode: "cumulative",
  autoFocus: true,
  cameraPresetKey: "step",
  hoverPartId: null,
  hoverNodeName: null,
  lockedPartId: null,
  completedSteps: {},
  checklistState: {},
};

const els = {
  projectTitle: document.getElementById("project-title"),
  progressText: document.getElementById("progress-text"),
  progressBarFill: document.getElementById("progress-bar-fill"),
  stepPills: document.getElementById("step-pills"),
  btnTimelinePrev: document.getElementById("btn-timeline-prev"),
  btnTimelineNext: document.getElementById("btn-timeline-next"),
  stepBadge: document.getElementById("step-badge"),
  stepMeta: document.getElementById("step-meta"),
  stepPhase: document.getElementById("step-phase"),
  stepPartCount: document.getElementById("step-part-count"),
  stageWrapper: document.getElementById("stage-wrapper"),
  canvas: document.getElementById("viewport-canvas"),
  hoverHud: document.getElementById("hover-hud"),
  hoverHudName: document.getElementById("hover-hud-name"),
  hoverHudMeta: document.getElementById("hover-hud-meta"),
  viewerLoading: document.getElementById("viewer-loading"),
  loadingText: document.getElementById("loading-text"),
  loadingBarFill: document.getElementById("loading-bar-fill"),
  contextLostBanner: document.getElementById("context-lost-banner"),
  viewerFallback: document.getElementById("viewer-fallback"),
  fallbackTitle: document.getElementById("fallback-title"),
  fallbackMessage: document.getElementById("fallback-message"),
  btnRetryLoad: document.getElementById("btn-retry-load"),
  dimLegend: document.getElementById("dim-legend"),
  stepTitle: document.getElementById("step-title"),
  stepSubtitle: document.getElementById("step-subtitle"),
  toolsSection: document.getElementById("tools-section"),
  toolsList: document.getElementById("tools-list"),
  instructionsList: document.getElementById("instructions-list"),
  stepBomBody: document.getElementById("step-bom-body"),
  tipsList: document.getElementById("tips-list"),
  checklistItems: document.getElementById("checklist-items"),
  btnMarkStep: document.getElementById("btn-mark-step"),
  btnPrev: document.getElementById("btn-prev"),
  btnNext: document.getElementById("btn-next"),
  btnAutoFocus: document.getElementById("btn-autofocus"),
  btnResetView: document.getElementById("btn-reset-view"),
  btnSnapshot: document.getElementById("btn-snapshot"),
  btnOpenBom: document.getElementById("btn-open-bom"),
  unitCm: document.getElementById("unit-cm"),
  unitMm: document.getElementById("unit-mm"),
  cameraPresetSelect: document.getElementById("camera-preset-select"),
  bomModal: document.getElementById("bom-modal"),
  summarySpecs: document.getElementById("summary-specs"),
  fullBomBody: document.getElementById("full-bom-body"),
};

// 3D Runtime State
let scene = null;
let camera = null;
let renderer = null;
let controls = null;
let modelRoot = null;
let resizeObserver = null;
let cameraAnim = null;
let rafId = null;

const managedNames = new Set();
const nodeMap = new Map();
const nodeNameToMeta = new Map();
const meshCache = new Map();
const highlightMatCache = new Map();

const ghostMaterial = new THREE.MeshStandardMaterial({
  color: 0x64748b,
  transparent: true,
  opacity: 0.14,
  depthWrite: false,
  roughness: 0.7,
  metalness: 0.1,
});

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let isPointerDown = false;
let pointerDownPos = { x: 0, y: 0 };
let lastBomTriggerEl = null;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    state.completedSteps = saved.completedSteps && typeof saved.completedSteps === "object" ? saved.completedSteps : {};
    state.checklistState = saved.checklistState && typeof saved.checklistState === "object" ? saved.checklistState : {};
    if (saved.unit === "cm" || saved.unit === "mm") {
      state.unit = saved.unit;
    }
  } catch {
    state.completedSteps = {};
    state.checklistState = {};
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        completedSteps: state.completedSteps,
        checklistState: state.checklistState,
        unit: state.unit,
      })
    );
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function toMmNumber(valCm) {
  return Number((Number(valCm) * 10).toFixed(1));
}

function formatValue(valCm) {
  const num = Number(valCm);
  if (!Number.isFinite(num)) return "";
  if (state.unit === "mm") {
    return `${toMmNumber(num)} mm`;
  }
  return `${Number(num.toFixed(2))} cm`;
}

function formatDimension(dim) {
  if (!dim) return "";
  if (state.unit === "cm") {
    if (dim.displayCm) {
      return `${dim.displayCm} cm`;
    }
    return `${Number(Number(dim.valueCm).toFixed(2))} cm`;
  }
  if (dim.displayCm) {
    const converted = String(dim.displayCm)
      .replace(/\d+(?:\.\d+)?/g, (num) => String(toMmNumber(parseFloat(num))))
      .replace(/\s*cm\b/g, "");
    return `${converted} mm`;
  }
  return `${toMmNumber(dim.valueCm)} mm`;
}

function formatSizeString(sizeCmText) {
  if (!sizeCmText) return "";
  if (state.unit === "cm") {
    return sizeCmText.includes("cm") ? sizeCmText : `${sizeCmText} cm`;
  }
  const converted = String(sizeCmText)
    .replace(/\d+(?:\.\d+)?/g, (num) => String(toMmNumber(parseFloat(num))))
    .replace(/\s*cm\b/g, "");
  return `${converted} mm`;
}

function showViewerFallback(title, message, showRetry = true) {
  els.viewerLoading.hidden = true;
  els.fallbackTitle.textContent = title;
  els.fallbackMessage.textContent = message;
  els.btnRetryLoad.hidden = !showRetry;
  els.viewerFallback.hidden = false;
}

function hideViewerFallback() {
  els.viewerFallback.hidden = true;
}

function initThreeScene() {
  if (renderer) return true;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas: els.canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
  } catch (err) {
    showViewerFallback(
      "Không thể khởi tạo trình kết xuất WebGL",
      `Trình duyệt hoặc GPU hiện tại không hỗ trợ WebGL (${err.message}). Phần hướng dẫn lắp ráp và bảng kích thước ở bên cạnh vẫn hoạt động bình thường.`,
      false
    );
    return false;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b121c);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmremGenerator.dispose();

  const width = Math.max(els.stageWrapper.clientWidth, 1);
  const height = Math.max(els.stageWrapper.clientHeight, 1);
  camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 50);
  camera.position.set(0.86, 0.56, 1.48);

  // Studio 3-point lighting + ambient hemisphere
  const hemiLight = new THREE.HemisphereLight(0xe2f1ff, 0x1a2638, 0.55);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.45);
  keyLight.position.set(1.8, 2.4, 2.1);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xbbe6ff, 0.72);
  fillLight.position.set(-2.0, 1.3, 1.4);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.52);
  rimLight.position.set(-0.8, 1.8, -2.2);
  scene.add(rimLight);

  // Subtle floor grid at y = 0
  const grid = new THREE.GridHelper(2.4, 24, 0x26415e, 0x162436);
  grid.position.y = 0;
  if (Array.isArray(grid.material)) {
    grid.material.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.5;
    });
  } else {
    grid.material.transparent = true;
    grid.material.opacity = 0.5;
  }
  scene.add(grid);

  controls = new OrbitControls(camera, els.canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enableRotate = true;
  controls.enableZoom = true;
  controls.enablePan = true;
  controls.minDistance = 0.25;
  controls.maxDistance = 3.5;
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.target.set(0.06, 0.40, 0.0);
  controls.update();

  // Immediately cancel any non-blocking ease when user starts orbiting/zooming/panning
  controls.addEventListener("start", () => {
    cameraAnim = null;
  });

  // WebGL context loss & restoration
  els.canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    els.contextLostBanner.hidden = false;
  });
  els.canvas.addEventListener("webglcontextrestored", () => {
    els.contextLostBanner.hidden = true;
    renderer.render(scene, camera);
  });

  syncRendererSize();
  resizeObserver = new ResizeObserver(() => {
    syncRendererSize();
  });
  resizeObserver.observe(els.stageWrapper);

  startRenderLoop();
  return true;
}

function syncRendererSize() {
  if (!renderer || !camera) return;
  const w = Math.max(els.stageWrapper.clientWidth, 1);
  const h = Math.max(els.stageWrapper.clientHeight, 1);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function startRenderLoop() {
  if (rafId !== null) return;
  const tick = (now) => {
    rafId = requestAnimationFrame(tick);

    if (cameraAnim) {
      const elapsed = now - cameraAnim.startTime;
      const t = clamp(elapsed / cameraAnim.duration, 0, 1);
      const k = easeOutCubic(t);
      camera.position.lerpVectors(cameraAnim.startPos, cameraAnim.endPos, k);
      controls.target.lerpVectors(cameraAnim.startTarget, cameraAnim.endTarget, k);
      if (t >= 1) {
        cameraAnim = null;
      }
    }

    controls.update();
    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(tick);
}

function buildNodeMetadata() {
  managedNames.clear();
  nodeNameToMeta.clear();
  if (!state.data || !Array.isArray(state.data.steps)) return;

  state.data.steps.forEach((step) => {
    if (step.stepNumber > 0 && Array.isArray(step.newObjects)) {
      step.newObjects.forEach((objName) => {
        managedNames.add(objName);
        if (!nodeNameToMeta.has(objName)) {
          nodeNameToMeta.set(objName, {
            nodeName: objName,
            stepNumber: step.stepNumber,
            stepId: step.id,
            partId: null,
            partName: step.shortTitle,
            sizeCm: "",
            qty: "",
          });
        }
      });
    }

    if (Array.isArray(step.bom)) {
      step.bom.forEach((item) => {
        if (Array.isArray(item.nodeNames)) {
          item.nodeNames.forEach((objName) => {
            nodeNameToMeta.set(objName, {
              nodeName: objName,
              stepNumber: step.stepNumber,
              stepId: step.id,
              partId: item.partId,
              partName: item.name,
              sizeCm: item.sizeCm || "",
              qty: item.qty || "",
            });
          });
        }
      });
    }
  });
}

function configureTransparentMaterials(mesh) {
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  let maxOrder = mesh.renderOrder || 0;

  mats.forEach((mat) => {
    if (!mat) return;
    if (TRANSPARENT_RENDER_ORDER.has(mat.name)) {
      mat.depthWrite = false;
      const order = TRANSPARENT_RENDER_ORDER.get(mat.name);
      if (order > maxOrder) maxOrder = order;
    }
  });

  mesh.renderOrder = maxOrder;
}

function cloneSingleHighlightMat(origMat) {
  if (!origMat) return origMat;
  if (highlightMatCache.has(origMat)) {
    return highlightMatCache.get(origMat);
  }
  const cloned = origMat.clone();
  if ("emissive" in cloned) {
    cloned.emissive = new THREE.Color(0x38bdf8);
    cloned.emissiveIntensity = 0.72;
  } else if ("color" in cloned) {
    cloned.color = new THREE.Color(0x7dd3fc);
  }
  if (cloned.transparent && typeof cloned.opacity === "number") {
    cloned.opacity = Math.max(cloned.opacity, 0.48);
  }
  highlightMatCache.set(origMat, cloned);
  return cloned;
}

function getHighlightMaterial(origMat) {
  if (Array.isArray(origMat)) {
    return origMat.map((m) => cloneSingleHighlightMat(m));
  }
  return cloneSingleHighlightMat(origMat);
}

function loadGlbModel() {
  if (!state.data || !initThreeScene()) return;

  hideViewerFallback();
  els.viewerLoading.hidden = false;
  els.loadingText.textContent = "Đang tải mô hình 3D... 0%";
  els.loadingBarFill.style.width = "0%";

  if (modelRoot) {
    scene.remove(modelRoot);
    modelRoot = null;
  }
  nodeMap.clear();
  meshCache.clear();

  const modelUrl = state.data.modelUrl || "./assets/models/hydroponic_system.glb";
  const resolvedUrl = modelUrl.startsWith("./") ? modelUrl : `./${modelUrl}`;

  const loader = new GLTFLoader();
  loader.load(
    resolvedUrl,
    (gltf) => {
      modelRoot = gltf.scene;
      scene.add(modelRoot);

      modelRoot.traverse((obj) => {
        if (obj.isMesh) {
          configureTransparentMaterials(obj);
          meshCache.set(obj, {
            material: obj.material,
            renderOrder: obj.renderOrder,
          });
        }
        if (managedNames.has(obj.name)) {
          nodeMap.set(obj.name, obj);
        }
      });

      els.viewerLoading.hidden = true;
      syncStepTo3D(true);
    },
    (xhr) => {
      if (xhr.lengthComputable && xhr.total > 0) {
        const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
        els.loadingText.textContent = `Đang tải mô hình 3D... ${pct}%`;
        els.loadingBarFill.style.width = `${pct}%`;
      } else {
        els.loadingText.textContent = "Đang nạp dữ liệu hình học 3D...";
      }
    },
    (err) => {
      showViewerFallback(
        "Không tải được tệp mô hình 3D (.glb)",
        `Đã xảy ra lỗi khi nạp ${resolvedUrl}: ${err?.message || "Lỗi kết nối"}. Vui lòng thử lại hoặc kiểm tra kết nối mạng.`,
        true
      );
    }
  );
}

function getStepSets(stepIdx) {
  const steps = state.data.steps;
  const step = steps[stepIdx];
  const pastSet = new Set();
  const currentSet = new Set();
  const visibleSet = new Set();

  if (step.showAllAtStep === true) {
    managedNames.forEach((name) => {
      currentSet.add(name);
      visibleSet.add(name);
    });
    return { pastSet, currentSet, visibleSet };
  }

  for (let i = 1; i < stepIdx; i += 1) {
    (steps[i].newObjects || []).forEach((n) => {
      pastSet.add(n);
      visibleSet.add(n);
    });
  }

  (step.newObjects || []).forEach((n) => {
    currentSet.add(n);
    visibleSet.add(n);
  });

  return { pastSet, currentSet, visibleSet };
}

function getTargetNodeNamesForPartId(partId) {
  const names = new Set();
  if (!partId || !state.data) return names;
  const step = state.data.steps[state.currentIdx];

  const matchIds = new Set([partId]);
  const dimMatch = (step.dimensions || []).find((d) => d.id === partId);
  if (dimMatch && dimMatch.partRef) {
    matchIds.add(dimMatch.partRef);
  }

  (step.bom || []).forEach((item) => {
    if (matchIds.has(item.partId) && Array.isArray(item.nodeNames)) {
      item.nodeNames.forEach((n) => names.add(n));
    }
  });

  if (names.size === 0) {
    state.data.steps.forEach((s) => {
      (s.bom || []).forEach((item) => {
        if (matchIds.has(item.partId) && Array.isArray(item.nodeNames)) {
          item.nodeNames.forEach((n) => names.add(n));
        }
      });
    });
  }

  if (names.size === 0 && nodeMap.has(partId)) {
    names.add(partId);
  }
  return names;
}

function applyStepAppearance() {
  if (!modelRoot) return;
  const step = state.data.steps[state.currentIdx];
  const { pastSet, currentSet, visibleSet } = getStepSets(state.currentIdx);

  // 1. Toggle visibility ONLY on the 311 managed nodeMap roots (never collection groups)
  nodeMap.forEach((node, name) => {
    if (state.viewMode === "full") {
      node.visible = true;
    } else {
      node.visible = visibleSet.has(name);
    }
  });

  // Ensure parent Timer_Controller_Root stays visible whenever any of its child meshes are visible
  const timerRoot = nodeMap.get("Timer_Controller_Root");
  if (timerRoot) {
    let anyChildVisible = timerRoot.visible;
    if (!anyChildVisible) {
      timerRoot.traverse((child) => {
        if (child !== timerRoot && child.isMesh && child.visible) {
          anyChildVisible = true;
        }
      });
    }
    if (anyChildVisible) {
      timerRoot.visible = true;
    }
  }

  // 2. Strictly restore original material & renderOrder on all cached meshes first
  meshCache.forEach((cached, mesh) => {
    mesh.material = cached.material;
    mesh.renderOrder = cached.renderOrder;
  });

  // 3. Apply ghost material to previously installed parts in "step-only" mode
  if (state.viewMode === "step-only" && !step.showAllAtStep) {
    pastSet.forEach((name) => {
      const node = nodeMap.get(name);
      if (!node) return;
      node.traverse((child) => {
        if (child.isMesh) {
          child.material = ghostMaterial;
          child.renderOrder = 0;
        }
      });
    });

    // Re-restore current step objects cleanly in case a parent node (e.g., Timer_Controller_Root) overlapped
    currentSet.forEach((name) => {
      const node = nodeMap.get(name);
      if (!node) return;
      node.traverse((child) => {
        if (child.isMesh) {
          const cached = meshCache.get(child);
          if (cached) {
            child.material = cached.material;
            child.renderOrder = cached.renderOrder;
          }
        }
      });
    });
  }

  // 4. Apply active BOM / Dimension / Hover highlight tint without mutating cached originals
  const activePartId = state.hoverPartId || state.lockedPartId;
  const highlightNodes = new Set();

  if (activePartId) {
    getTargetNodeNamesForPartId(activePartId).forEach((n) => highlightNodes.add(n));
  }
  if (state.hoverNodeName && highlightNodes.size === 0) {
    highlightNodes.add(state.hoverNodeName);
  }

  highlightNodes.forEach((name) => {
    const node = nodeMap.get(name);
    if (!node || !node.visible) return;
    node.traverse((child) => {
      if (child.isMesh) {
        const cached = meshCache.get(child);
        if (cached) {
          child.material = getHighlightMaterial(cached.material);
          child.renderOrder = Math.max(cached.renderOrder, 6);
        }
      }
    });
  });
}

function getCameraPresetVectors(presetKey) {
  const step = state.data?.steps?.[state.currentIdx];
  let raw = GLOBAL_CAMERA_PRESETS.overview;

  if (presetKey === "step" && step?.cameraPreset) {
    raw = step.cameraPreset;
  } else if (GLOBAL_CAMERA_PRESETS[presetKey]) {
    raw = GLOBAL_CAMERA_PRESETS[presetKey];
  }

  const target = new THREE.Vector3(...(raw.target || [0.06, 0.40, 0.0]));
  const position = new THREE.Vector3(...(raw.position || [0.86, 0.56, 1.48]));

  // Aspect-compensated framing for narrow portrait viewports (e.g. 390x844 mobile)
  const w = Math.max(els.stageWrapper.clientWidth, 1);
  const h = Math.max(els.stageWrapper.clientHeight, 1);
  const aspect = w / h;
  if (aspect < 1) {
    const scale = clamp(1 / Math.max(aspect, 0.55), 1, 1.55);
    const offset = position.clone().sub(target).multiplyScalar(scale);
    position.copy(target).add(offset);
  }

  return { position, target };
}

function applyCameraPreset(presetKey, immediate = false) {
  if (!camera || !controls) return;
  state.cameraPresetKey = presetKey;
  syncPresetUI();

  const { position, target } = getCameraPresetVectors(presetKey);
  if (immediate) {
    cameraAnim = null;
    camera.position.copy(position);
    controls.target.copy(target);
    controls.update();
    return;
  }

  cameraAnim = {
    startPos: camera.position.clone(),
    endPos: position,
    startTarget: controls.target.clone(),
    endTarget: target,
    startTime: performance.now(),
    duration: CAMERA_EASE_MS,
  };
}

function syncPresetUI() {
  document.querySelectorAll(".preset-btn[data-preset]").forEach((btn) => {
    const active = btn.dataset.preset === state.cameraPresetKey;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  if (els.cameraPresetSelect) {
    els.cameraPresetSelect.value = state.cameraPresetKey;
  }
}

function syncStepTo3D(immediateCamera = false) {
  applyStepAppearance();
  if (state.autoFocus || immediateCamera) {
    applyCameraPreset("step", immediateCamera);
  }
}

function isEffectivelyVisible(obj) {
  let cur = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

function resolveManagedNodeFromHit(hitObject) {
  let cur = hitObject;
  while (cur && !nodeNameToMeta.has(cur.name)) {
    cur = cur.parent;
  }
  return cur;
}

function raycastAtClientPoint(clientX, clientY) {
  if (!modelRoot || !camera) return null;
  const rect = els.canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObject(modelRoot, true);
  for (const hit of hits) {
    if (!isEffectivelyVisible(hit.object)) continue;
    const managedNode = resolveManagedNodeFromHit(hit.object);
    if (managedNode) {
      return {
        node: managedNode,
        meta: nodeNameToMeta.get(managedNode.name),
      };
    }
  }
  return null;
}

function updateHoverHud(meta) {
  if (!meta) {
    els.hoverHud.hidden = true;
    els.canvas.style.cursor = "grab";
    return;
  }
  els.canvas.style.cursor = "pointer";
  els.hoverHudName.textContent = meta.partName || meta.nodeName;
  const parts = [`Bước ${meta.stepNumber}`];
  if (meta.qty) parts.push(meta.qty);
  if (meta.sizeCm) parts.push(formatSizeString(meta.sizeCm));
  els.hoverHudMeta.textContent = parts.join(" • ");
  els.hoverHud.hidden = false;
}

function syncHighlightUI() {
  const activeId = state.hoverPartId || state.lockedPartId;
  const step = state.data?.steps?.[state.currentIdx];

  document.querySelectorAll(".legend-chip").forEach((chip) => {
    const isMatch =
      Boolean(activeId) &&
      (chip.dataset.dimId === activeId || chip.dataset.partRef === activeId);
    chip.classList.toggle("active", isMatch);
  });

  document.querySelectorAll("#step-bom-body tr[data-part-id]").forEach((row) => {
    const partId = row.dataset.partId;
    const matchedDim = (step?.dimensions || []).find((d) => d.id === activeId);
    const isMatch =
      Boolean(activeId) &&
      (partId === activeId || (matchedDim && matchedDim.partRef === partId));
    const isLocked =
      Boolean(state.lockedPartId) &&
      (partId === state.lockedPartId || (matchedDim && matchedDim.partRef === state.lockedPartId));
    row.classList.toggle("highlighted", isMatch);
    row.classList.toggle("locked", isLocked);
  });

  applyStepAppearance();
}

function setHoverHighlight(partId, nodeName = null) {
  state.hoverPartId = partId;
  state.hoverNodeName = nodeName;
  syncHighlightUI();
}

function toggleLockedHighlight(partId) {
  state.lockedPartId = state.lockedPartId === partId ? null : partId;
  syncHighlightUI();
}

function updateProgressUI() {
  const assemblySteps = state.data.steps.filter((s) => s.stepNumber > 0);
  const doneCount = assemblySteps.filter((s) => state.completedSteps[s.id]).length;
  const total = assemblySteps.length || 16;
  const pct = Math.round((doneCount / total) * 100);
  els.progressText.textContent = `${doneCount}/${total} bước hoàn thành`;
  els.progressBarFill.style.width = `${pct}%`;
}

function renderPills() {
  els.stepPills.innerHTML = "";
  state.data.steps.forEach((step, idx) => {
    const isDone = Boolean(state.completedSteps[step.id]);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `step-pill${idx === state.currentIdx ? " active" : ""}${isDone ? " done" : ""}`;
    btn.setAttribute("aria-current", idx === state.currentIdx ? "step" : "false");

    const badge = document.createElement("span");
    badge.className = "pill-check";
    if (isDone) {
      badge.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;
    } else {
      badge.textContent = String(step.stepNumber);
    }

    const label = document.createElement("span");
    label.textContent = step.shortTitle;

    btn.appendChild(badge);
    btn.appendChild(label);
    btn.addEventListener("click", () => goToStep(idx));
    els.stepPills.appendChild(btn);
  });

  const activePill = els.stepPills.children[state.currentIdx];
  if (activePill && typeof activePill.scrollIntoView === "function") {
    activePill.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }
}

function updateMarkButton(step) {
  const done = Boolean(state.completedSteps[step.id]);
  els.btnMarkStep.classList.toggle("completed", done);
  els.btnMarkStep.innerHTML = done
    ? `<svg class="btn-icon-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg><span>Đã hoàn thành bước này</span>`
    : `<span>Đánh dấu xong bước này</span>`;
}

function renderCurrentStep() {
  if (!state.data) return;
  const steps = state.data.steps;
  const step = steps[state.currentIdx];
  const totalAssembly = steps.filter((s) => s.stepNumber > 0).length;

  renderPills();
  updateProgressUI();

  els.stepBadge.textContent =
    step.stepNumber === 0 ? "TỔNG QUAN" : `BƯỚC ${step.stepNumber}/${totalAssembly}`;

  const partCount = step.showAllAtStep
    ? state.data.summarySpecs?.totalParts || managedNames.size || 311
    : (step.newObjects || []).length;
  els.stepMeta.textContent = `${step.duration} • ${step.difficulty}`;
  els.stepPhase.textContent = step.phase || step.shortTitle;
  els.stepPartCount.textContent = step.showAllAtStep
    ? `${partCount} chi tiết toàn hệ`
    : `+${partCount} chi tiết mới`;

  // Dimension chips
  els.dimLegend.innerHTML = "";
  (step.dimensions || []).forEach((dim) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "legend-chip";
    chip.dataset.dimId = dim.id;
    chip.dataset.partRef = dim.partRef || "";
    chip.innerHTML = `
      <span class="legend-swatch" style="background:${dim.color || "#fbbf24"}"></span>
      <span>${dim.label}:</span>
      <span class="legend-val">${formatDimension(dim)}</span>
    `;
    chip.addEventListener("mouseenter", () => setHoverHighlight(dim.partRef || dim.id));
    chip.addEventListener("mouseleave", () => setHoverHighlight(null));
    chip.addEventListener("click", () => toggleLockedHighlight(dim.partRef || dim.id));
    els.dimLegend.appendChild(chip);
  });

  // Guide header & tools
  els.stepTitle.textContent = step.title;
  els.stepSubtitle.textContent = step.subtitle;

  const tools = step.tools || [];
  els.toolsSection.hidden = tools.length === 0;
  els.toolsList.innerHTML = "";
  tools.forEach((tool) => {
    const chip = document.createElement("span");
    chip.className = "tool-chip";
    chip.textContent = tool;
    els.toolsList.appendChild(chip);
  });

  // Instructions
  els.instructionsList.innerHTML = "";
  (step.instructions || []).forEach((txt) => {
    const li = document.createElement("li");
    li.textContent = txt;
    els.instructionsList.appendChild(li);
  });

  // BOM table
  document.querySelectorAll(".unit-label").forEach((el) => {
    el.textContent = state.unit;
  });

  els.stepBomBody.innerHTML = "";
  (step.bom || []).forEach((item) => {
    const tr = document.createElement("tr");
    tr.dataset.partId = item.partId;
    const tdName = document.createElement("td");
    tdName.textContent = item.name;
    const tdQty = document.createElement("td");
    tdQty.className = "qty-cell";
    tdQty.textContent = item.qty;
    const tdSize = document.createElement("td");
    tdSize.className = "size-cell";
    tdSize.textContent = formatSizeString(item.sizeCm);

    tr.appendChild(tdName);
    tr.appendChild(tdQty);
    tr.appendChild(tdSize);

    tr.addEventListener("mouseenter", () => setHoverHighlight(item.partId));
    tr.addEventListener("mouseleave", () => setHoverHighlight(null));
    tr.addEventListener("click", () => toggleLockedHighlight(item.partId));
    els.stepBomBody.appendChild(tr);
  });

  // Tips
  els.tipsList.innerHTML = "";
  (step.tips || []).forEach((tip) => {
    const li = document.createElement("li");
    li.textContent = tip;
    els.tipsList.appendChild(li);
  });

  // Checklist
  els.checklistItems.innerHTML = "";
  const stepChecks = state.checklistState[step.id] || [];
  (step.checklist || []).forEach((label, idx) => {
    const li = document.createElement("li");
    const lbl = document.createElement("label");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = Boolean(stepChecks[idx]);
    cb.addEventListener("change", () => {
      if (!state.checklistState[step.id]) state.checklistState[step.id] = [];
      state.checklistState[step.id][idx] = cb.checked;
      if (
        step.stepNumber > 0 &&
        step.checklist.every((_, i) => Boolean(state.checklistState[step.id][i]))
      ) {
        state.completedSteps[step.id] = true;
      }
      saveProgress();
      renderPills();
      updateMarkButton(step);
      updateProgressUI();
    });
    const span = document.createElement("span");
    span.textContent = label;
    lbl.appendChild(cb);
    lbl.appendChild(span);
    li.appendChild(lbl);
    els.checklistItems.appendChild(li);
  });

  updateMarkButton(step);

  els.btnPrev.disabled = state.currentIdx === 0;
  els.btnNext.disabled = state.currentIdx === steps.length - 1;

  syncHighlightUI();
  syncStepTo3D(false);
}

function goToStep(idx) {
  if (!state.data) return;
  const clamped = clamp(idx, 0, state.data.steps.length - 1);
  if (clamped === state.currentIdx) return;
  state.currentIdx = clamped;
  state.hoverPartId = null;
  state.hoverNodeName = null;
  state.lockedPartId = null;
  els.hoverHud.hidden = true;
  renderCurrentStep();
}

function renderFullBomModal() {
  if (!state.data) return;
  const specs = state.data.summarySpecs || {};
  const cards = [
    ["Kích thước khung tủ (có mica)", formatSizeString(specs.cabinetSizeCm || "50.5 × 30.9 × 79.8")],
    ["Tổng không gian (kèm trạm tưới)", formatSizeString(specs.totalFootprintCm || "66.9 × 30.9 × 79.8")],
    ["Số tầng & rọ trồng", `${specs.tiers || 3} tầng • ${specs.netCups || 18} rọ`],
    ["Bước tầng (tâm–tâm)", formatValue(specs.tierPitchCm || 25.4)],
    ["Đèn LED & tổng chi tiết 3D", `${specs.ledBars || 6} thanh LED • ${specs.totalParts || 311} chi tiết`],
  ];

  els.summarySpecs.innerHTML = cards
    .map(
      ([label, val]) => `
      <div class="spec-card">
        <div class="spec-label">${label}</div>
        <div class="spec-val">${val}</div>
      </div>`
    )
    .join("");

  els.fullBomBody.innerHTML = "";
  state.data.steps
    .filter((s) => s.stepNumber > 0)
    .forEach((step) => {
      (step.bom || []).forEach((item) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><code>Bước ${step.stepNumber}</code></td>
          <td>${step.phase || step.shortTitle}</td>
          <td>${item.name}</td>
          <td class="qty-cell">${item.qty}</td>
          <td class="size-cell">${formatSizeString(item.sizeCm)}</td>
        `;
        els.fullBomBody.appendChild(tr);
      });
    });
}

function captureSnapshotPng() {
  if (!renderer || !scene || !camera || !state.data) return;
  const step = state.data.steps[state.currentIdx];
  // Guarantee non-blank frame immediately prior to reading canvas pixels
  renderer.render(scene, camera);
  const dataUrl = els.canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `${step.id}-3d.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function openBomModal() {
  lastBomTriggerEl = document.activeElement;
  renderFullBomModal();
  els.bomModal.hidden = false;
  const closeBtn = document.getElementById("btn-close-bom");
  if (closeBtn) closeBtn.focus();
}

function closeBomModal() {
  els.bomModal.hidden = true;
  if (lastBomTriggerEl && typeof lastBomTriggerEl.focus === "function") {
    lastBomTriggerEl.focus();
  }
}

function bindEvents() {
  els.btnPrev.addEventListener("click", () => goToStep(state.currentIdx - 1));
  els.btnNext.addEventListener("click", () => goToStep(state.currentIdx + 1));

  els.btnTimelinePrev.addEventListener("click", () => {
    els.stepPills.scrollBy({ left: -240, behavior: "smooth" });
  });
  els.btnTimelineNext.addEventListener("click", () => {
    els.stepPills.scrollBy({ left: 240, behavior: "smooth" });
  });

  // View modes
  document.querySelectorAll(".mode-btn[data-view-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.viewMode = btn.dataset.viewMode;
      document.querySelectorAll(".mode-btn[data-view-mode]").forEach((b) => {
        const active = b.dataset.viewMode === state.viewMode;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      applyStepAppearance();
    });
  });

  // Camera presets (desktop buttons + mobile select)
  document.querySelectorAll(".preset-btn[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => applyCameraPreset(btn.dataset.preset, false));
  });
  els.cameraPresetSelect.addEventListener("change", () => {
    applyCameraPreset(els.cameraPresetSelect.value, false);
  });

  // AutoFocus toggle
  els.btnAutoFocus.addEventListener("click", () => {
    state.autoFocus = !state.autoFocus;
    els.btnAutoFocus.classList.toggle("active", state.autoFocus);
    els.btnAutoFocus.setAttribute("aria-pressed", String(state.autoFocus));
  });

  // Reset view
  els.btnResetView.addEventListener("click", () => {
    applyCameraPreset("step", false);
  });

  // Snapshot PNG
  els.btnSnapshot.addEventListener("click", captureSnapshotPng);

  // Retry 3D load
  els.btnRetryLoad.addEventListener("click", () => {
    loadGlbModel();
  });

  // Unit switch (cm / mm)
  [els.unitCm, els.unitMm].forEach((btn) => {
    btn.addEventListener("click", () => {
      state.unit = btn.dataset.unit;
      els.unitCm.classList.toggle("active", state.unit === "cm");
      els.unitMm.classList.toggle("active", state.unit === "mm");
      els.unitCm.setAttribute("aria-pressed", String(state.unit === "cm"));
      els.unitMm.setAttribute("aria-pressed", String(state.unit === "mm"));
      saveProgress();
      renderCurrentStep();
      if (!els.bomModal.hidden) renderFullBomModal();
    });
  });

  // Mark step complete
  els.btnMarkStep.addEventListener("click", () => {
    if (!state.data) return;
    const step = state.data.steps[state.currentIdx];
    state.completedSteps[step.id] = !state.completedSteps[step.id];
    saveProgress();
    renderPills();
    updateMarkButton(step);
    updateProgressUI();
  });

  // Modal controls
  els.btnOpenBom.addEventListener("click", openBomModal);
  document.querySelectorAll("[data-close-modal='bom-modal']").forEach((el) => {
    el.addEventListener("click", closeBomModal);
  });

  // Pointer raycast & drag guard on 3D canvas
  els.canvas.addEventListener("pointerdown", (e) => {
    isPointerDown = true;
    pointerDownPos = { x: e.clientX, y: e.clientY };
    els.canvas.style.cursor = "grabbing";
  });

  els.canvas.addEventListener("pointermove", (e) => {
    if (isPointerDown || e.buttons !== 0) {
      els.hoverHud.hidden = true;
      return;
    }
    const hit = raycastAtClientPoint(e.clientX, e.clientY);
    if (hit) {
      updateHoverHud(hit.meta);
      setHoverHighlight(hit.meta.partId || null, hit.meta.nodeName);
    } else {
      updateHoverHud(null);
      setHoverHighlight(null, null);
    }
  });

  els.canvas.addEventListener("pointerup", (e) => {
    const travel = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    isPointerDown = false;
    els.canvas.style.cursor = "grab";

    if (travel < DRAG_THRESHOLD_PX) {
      const hit = raycastAtClientPoint(e.clientX, e.clientY);
      if (hit) {
        updateHoverHud(hit.meta);
        const targetId = hit.meta.partId || hit.meta.nodeName;
        toggleLockedHighlight(targetId);
      } else if (state.lockedPartId) {
        state.lockedPartId = null;
        syncHighlightUI();
      }
    }
  });

  els.canvas.addEventListener("pointerleave", () => {
    isPointerDown = false;
    updateHoverHud(null);
    setHoverHighlight(null, null);
  });

  // Keyboard navigation with focus/modal guards
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els.bomModal.hidden) closeBomModal();
      return;
    }
    if (!els.bomModal.hidden) return;

    const active = document.activeElement;
    const tag = active ? active.tagName : "";
    if (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      (active && active.isContentEditable)
    ) {
      return;
    }

    if (e.key === "ArrowLeft") {
      goToStep(state.currentIdx - 1);
    } else if (e.key === "ArrowRight") {
      goToStep(state.currentIdx + 1);
    }
  });
}

async function init() {
  loadProgress();

  // Reflect loaded unit state in header buttons before data arrives
  els.unitCm.classList.toggle("active", state.unit === "cm");
  els.unitMm.classList.toggle("active", state.unit === "mm");
  els.unitCm.setAttribute("aria-pressed", String(state.unit === "cm"));
  els.unitMm.setAttribute("aria-pressed", String(state.unit === "mm"));

  bindEvents();

  try {
    const resp = await fetch("./data/steps.json");
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    state.data = await resp.json();

    els.projectTitle.textContent = state.data.projectTitle || els.projectTitle.textContent;
    buildNodeMetadata();
    renderCurrentStep();
    loadGlbModel();
  } catch (err) {
    els.stepTitle.textContent = "Không tải được dữ liệu lắp ráp";
    els.stepSubtitle.textContent =
      `Hãy mở trang qua máy chủ HTTP tĩnh (hoặc GitHub Pages) để đọc data/steps.json. Chi tiết: ${err.message}`;
    showViewerFallback(
      "Không tải được dữ liệu hướng dẫn",
      `Không thể đọc tệp data/steps.json (${err.message}).`,
      false
    );
  }
}

init();
