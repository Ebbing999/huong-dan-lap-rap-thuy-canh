import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildExtraAssemblyParts, createWaterFlowSimulator } from "./js/scene-extras.js";

const STORAGE_KEY = "thuy_canh_3_tang_progress_v3";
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
  overview: { position: [0.88, 0.56, 1.48], target: [0.06, 0.4, 0.0] },
  front: { position: [0.06, 0.42, 1.45], target: [0.06, 0.4, 0.0] },
  back: { position: [0.06, 0.42, -1.45], target: [0.06, 0.4, 0.0] },
  side: { position: [1.45, 0.44, 0.0], target: [0.06, 0.4, 0.0] },
  top: { position: [0.06, 1.65, 0.25], target: [0.06, 0.4, 0.0] },
};

const FOCUS_CAMERAS = {
  zigzag: { position: [0.82, 0.52, 1.38], target: [0.06, 0.34, 0.0] },
  weir: { position: [0.34, 0.62, 0.22], target: [0.168, 0.578, -0.052] },
  wick: { position: [0.16, 0.69, 0.28], target: [0.0, 0.59, 0.046] },
  antisiphon: { position: [-0.28, 0.68, 0.22], target: [-0.165, 0.6, -0.068] },
};

const state = {
  data: null,
  activeTab: "assembly",
  currentIdx: 0,
  unit: "cm",
  viewMode: "cumulative",
  autoFocus: true,
  xrayEnabled: false,
  flowEnabled: false,
  pumpOn: true,
  valveFlowPct: 70,
  overflowType: "bulkhead",
  plantStage: "seedling",
  cameraPresetKey: "step",
  hoverPartId: null,
  hoverNodeName: null,
  lockedPartId: null,
  completedSteps: {},
  checklistState: {},
  practicalState: {},
  bomSearch: "",
  bomPhase: "all",
};

const els = {
  projectTitle: document.getElementById("project-title"),
  progressText: document.getElementById("progress-text"),
  progressBarFill: document.getElementById("progress-bar-fill"),
  stepNav: document.getElementById("step-nav"),
  stepPills: document.getElementById("step-pills"),
  btnTimelinePrev: document.getElementById("btn-timeline-prev"),
  btnTimelineNext: document.getElementById("btn-timeline-next"),
  mainWorkspace: document.getElementById("main-workspace"),
  guidePanel: document.getElementById("guide-panel"),
  howItWorksPanel: document.getElementById("howitworks-panel"),
  bomWorkspace: document.getElementById("bom-workspace"),
  viewModeGroup: document.getElementById("view-mode-group"),
  viewerFooter: document.getElementById("viewer-footer"),
  simControlBar: document.getElementById("sim-control-bar"),
  flowLegend: document.getElementById("flow-legend"),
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
  btnXray: document.getElementById("btn-xray"),
  btnFlow: document.getElementById("btn-flow"),
  btnAutoFocus: document.getElementById("btn-autofocus"),
  btnResetView: document.getElementById("btn-reset-view"),
  btnSnapshot: document.getElementById("btn-snapshot"),
  btnPumpOn: document.getElementById("btn-pump-on"),
  btnPumpOff: document.getElementById("btn-pump-off"),
  valveSlider: document.getElementById("valve-slider"),
  valvePctVal: document.getElementById("valve-pct-val"),
  svgZigzag: document.getElementById("svg-zigzag"),
  svgPumpNote: document.getElementById("svg-pump-note"),
  diagramFlowStatus: document.getElementById("diagram-flow-status"),
  overflowExplain: document.getElementById("overflow-explain"),
  stageExplain: document.getElementById("stage-explain"),
  troubleshootingList: document.getElementById("troubleshooting-list"),
  unitCm: document.getElementById("unit-cm"),
  unitMm: document.getElementById("unit-mm"),
  cameraPresetSelect: document.getElementById("camera-preset-select"),
  diySummaryCards: document.getElementById("diy-summary-cards"),
  practicalChecklistGrid: document.getElementById("practical-checklist-grid"),
  practicalProgress: document.getElementById("practical-progress"),
  comparisonTbody: document.getElementById("comparison-tbody"),
  plan1aTbody: document.getElementById("plan1a-tbody"),
  bomSearch: document.getElementById("bom-search"),
  bomPhaseFilter: document.getElementById("bom-phase-filter"),
  fullBomBody: document.getElementById("full-bom-body"),
};

// 3D Runtime State
let scene = null;
let camera = null;
let renderer = null;
let controls = null;
let modelRoot = null;
let flowSim = null;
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
  opacity: 0.13,
  depthWrite: false,
  roughness: 0.7,
  metalness: 0.1,
});

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let isPointerDown = false;
let pointerDownPos = { x: 0, y: 0 };

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    state.completedSteps = saved.completedSteps && typeof saved.completedSteps === "object" ? saved.completedSteps : {};
    state.checklistState = saved.checklistState && typeof saved.checklistState === "object" ? saved.checklistState : {};
    state.practicalState = saved.practicalState && typeof saved.practicalState === "object" ? saved.practicalState : {};
    if (saved.unit === "cm" || saved.unit === "mm") state.unit = saved.unit;
  } catch {
    state.completedSteps = {};
    state.checklistState = {};
    state.practicalState = {};
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        completedSteps: state.completedSteps,
        checklistState: state.checklistState,
        practicalState: state.practicalState,
        unit: state.unit,
      })
    );
  } catch {
    // Ignore storage errors
  }
}

function toMmNumber(valCm) {
  return Number((Number(valCm) * 10).toFixed(1));
}

function formatValue(valCm) {
  const num = Number(valCm);
  if (!Number.isFinite(num)) return "";
  return state.unit === "mm" ? `${toMmNumber(num)} mm` : `${Number(num.toFixed(2))} cm`;
}

function formatDimension(dim) {
  if (!dim) return "";
  if (state.unit === "cm") {
    return dim.displayCm ? `${dim.displayCm} cm` : `${Number(Number(dim.valueCm).toFixed(2))} cm`;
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
      `Trình duyệt không hỗ trợ WebGL (${err.message}). Các sơ đồ mặt cắt 2D & bảng vật tư vẫn hoạt động đầy đủ.`,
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

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const w = Math.max(els.stageWrapper.clientWidth, 1);
  const h = Math.max(els.stageWrapper.clientHeight, 1);
  camera = new THREE.PerspectiveCamera(40, w / h, 0.04, 50);
  camera.position.set(0.88, 0.56, 1.48);

  scene.add(new THREE.HemisphereLight(0xe2f1ff, 0x1a2638, 0.6));
  const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.45);
  keyLight.position.set(1.8, 2.4, 2.1);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xbbe6ff, 0.72);
  fillLight.position.set(-2.0, 1.3, 1.4);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.52);
  rimLight.position.set(-0.8, 1.8, -2.2);
  scene.add(rimLight);

  const grid = new THREE.GridHelper(2.4, 24, 0x26415e, 0x162436);
  grid.position.y = 0;
  scene.add(grid);

  controls = new OrbitControls(camera, els.canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 0.14;
  controls.maxDistance = 3.6;
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.target.set(0.06, 0.4, 0.0);
  controls.update();
  controls.addEventListener("start", () => {
    cameraAnim = null;
  });

  els.canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    els.contextLostBanner.hidden = false;
  });
  els.canvas.addEventListener("webglcontextrestored", () => {
    els.contextLostBanner.hidden = true;
    renderer.render(scene, camera);
  });

  syncRendererSize();
  resizeObserver = new ResizeObserver(() => syncRendererSize());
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
      const t = clamp((now - cameraAnim.startTime) / cameraAnim.duration, 0, 1);
      const k = easeOutCubic(t);
      camera.position.lerpVectors(cameraAnim.startPos, cameraAnim.endPos, k);
      controls.target.lerpVectors(cameraAnim.startTarget, cameraAnim.endTarget, k);
      if (t >= 1) cameraAnim = null;
    }
    if (flowSim) flowSim.tick(now);
    controls.update();
    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(tick);
}

function buildNodeMetadata() {
  managedNames.clear();
  nodeNameToMeta.clear();
  if (!state.data?.steps) return;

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

    (step.bom || []).forEach((item) => {
      (item.nodeNames || []).forEach((objName) => {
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
    });
  });
}

function configureTransparentMaterials(mesh) {
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  let maxOrder = mesh.renderOrder || 0;
  mats.forEach((mat) => {
    if (!mat) return;
    if (TRANSPARENT_RENDER_ORDER.has(mat.name)) {
      mat.depthWrite = false;
      maxOrder = Math.max(maxOrder, TRANSPARENT_RENDER_ORDER.get(mat.name));
    }
  });
  mesh.renderOrder = maxOrder;
}

function cloneSingleHighlightMat(origMat) {
  if (!origMat) return origMat;
  if (highlightMatCache.has(origMat)) return highlightMatCache.get(origMat);
  const cloned = origMat.clone();
  if ("emissive" in cloned) {
    cloned.emissive = new THREE.Color(0x38bdf8);
    cloned.emissiveIntensity = 0.78;
  } else if ("color" in cloned) {
    cloned.color = new THREE.Color(0x7dd3fc);
  }
  if (cloned.transparent && typeof cloned.opacity === "number") {
    cloned.opacity = Math.max(cloned.opacity, 0.55);
  }
  highlightMatCache.set(origMat, cloned);
  return cloned;
}

function getHighlightMaterial(origMat) {
  return Array.isArray(origMat) ? origMat.map(cloneSingleHighlightMat) : cloneSingleHighlightMat(origMat);
}

function loadGlbModel() {
  if (!state.data || !initThreeScene()) return;

  els.viewerFallback.hidden = true;
  els.viewerLoading.hidden = false;
  els.loadingText.textContent = "Đang tải mô hình 3D... 0%";
  els.loadingBarFill.style.width = "0%";

  if (modelRoot) {
    scene.remove(modelRoot);
    modelRoot = null;
  }
  nodeMap.clear();
  meshCache.clear();

  const modelUrl = (state.data.modelUrl || "./assets/models/hydroponic_system.glb").replace(/^(?!\.\/)/, "./");
  const loader = new GLTFLoader();
  loader.load(
    modelUrl,
    (gltf) => {
      modelRoot = gltf.scene;
      // Inject 53 real-world practical 3D components (wick pads, LECA pebbles, EPDM gaskets, root strainers, clamps, 12V adapter)
      buildExtraAssemblyParts(modelRoot);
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

      if (flowSim?.overlayGroup) scene.remove(flowSim.overlayGroup);
      flowSim = createWaterFlowSimulator(scene, modelRoot);
      flowSim.setEnabled(state.flowEnabled);
      flowSim.setPumpOn(state.pumpOn);
      flowSim.setValveFlowPct(state.valveFlowPct);
      flowSim.setXrayEnabled(state.xrayEnabled);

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
        `Lỗi nạp ${modelUrl}: ${err?.message || "Lỗi kết nối"}. Hãy thử lại hoặc kiểm tra tab Nguyên lý & Dòng chảy.`,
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

  if (state.activeTab === "howitworks" || step.showAllAtStep === true) {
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
  if (dimMatch?.partRef) matchIds.add(dimMatch.partRef);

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
  if (names.size === 0 && nodeMap.has(partId)) names.add(partId);
  return names;
}

function applyStepAppearance() {
  if (!modelRoot) return;
  const step = state.data.steps[state.currentIdx];
  const { pastSet, currentSet, visibleSet } = getStepSets(state.currentIdx);

  nodeMap.forEach((node, name) => {
    if (state.activeTab === "howitworks" || state.viewMode === "full") {
      node.visible = true;
    } else {
      node.visible = visibleSet.has(name);
    }
  });

  // Always keep Timer_Controller_Root visible if any child is visible
  const timerRoot = nodeMap.get("Timer_Controller_Root");
  if (timerRoot) {
    let anyVisible = timerRoot.visible;
    if (!anyVisible) {
      timerRoot.traverse((child) => {
        if (child !== timerRoot && child.isMesh && child.visible) anyVisible = true;
      });
    }
    if (anyVisible) timerRoot.visible = true;
  }

  // Restore cached originals strictly
  meshCache.forEach((cached, mesh) => {
    mesh.material = cached.material;
    mesh.renderOrder = cached.renderOrder;
  });

  // Apply ghost fade in step-only mode
  if (state.activeTab === "assembly" && state.viewMode === "step-only" && !step.showAllAtStep) {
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
    currentSet.forEach((name) => {
      const node = nodeMap.get(name);
      if (!node) return;
      node.traverse((child) => {
        if (child.isMesh && meshCache.has(child)) {
          const cached = meshCache.get(child);
          child.material = cached.material;
          child.renderOrder = cached.renderOrder;
        }
      });
    });
  }

  // Apply X-Ray cutaway if enabled
  if (flowSim) {
    flowSim.applyXrayIfEnabled(nodeMap, meshCache);
  }

  // Apply BOM / hover / locked highlights
  const activePartId = state.hoverPartId || state.lockedPartId;
  const highlightNodes = new Set();
  if (activePartId) getTargetNodeNamesForPartId(activePartId).forEach((n) => highlightNodes.add(n));
  if (state.hoverNodeName && highlightNodes.size === 0) highlightNodes.add(state.hoverNodeName);

  highlightNodes.forEach((name) => {
    const node = nodeMap.get(name);
    if (!node || !node.visible) return;
    node.traverse((child) => {
      if (child.isMesh && meshCache.has(child)) {
        const cached = meshCache.get(child);
        child.material = getHighlightMaterial(cached.material);
        child.renderOrder = Math.max(cached.renderOrder, 6);
      }
    });
  });
}

function animateCameraTo(posArr, targetArr, immediate = false) {
  if (!camera || !controls) return;
  const target = new THREE.Vector3(...targetArr);
  const position = new THREE.Vector3(...posArr);

  const w = Math.max(els.stageWrapper.clientWidth, 1);
  const h = Math.max(els.stageWrapper.clientHeight, 1);
  const aspect = w / h;
  if (aspect < 1) {
    const scale = clamp(1 / Math.max(aspect, 0.55), 1, 1.5);
    position.copy(target).add(position.clone().sub(target).multiplyScalar(scale));
  }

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

function applyCameraPreset(presetKey, immediate = false) {
  state.cameraPresetKey = presetKey;
  document.querySelectorAll(".preset-btn[data-preset]").forEach((btn) => {
    const active = btn.dataset.preset === presetKey;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  if (els.cameraPresetSelect) els.cameraPresetSelect.value = presetKey;

  const step = state.data?.steps?.[state.currentIdx];
  const raw =
    presetKey === "step" && step?.cameraPreset
      ? step.cameraPreset
      : GLOBAL_CAMERA_PRESETS[presetKey] || GLOBAL_CAMERA_PRESETS.overview;
  animateCameraTo(raw.position || [0.88, 0.56, 1.48], raw.target || [0.06, 0.4, 0.0], immediate);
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
      return { node: managedNode, meta: nodeNameToMeta.get(managedNode.name) };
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
    const isMatch = Boolean(activeId) && (chip.dataset.dimId === activeId || chip.dataset.partRef === activeId);
    chip.classList.toggle("active", isMatch);
  });

  document.querySelectorAll("#step-bom-body tr[data-part-id]").forEach((row) => {
    const partId = row.dataset.partId;
    const matchedDim = (step?.dimensions || []).find((d) => d.id === activeId);
    const isMatch = Boolean(activeId) && (partId === activeId || (matchedDim && matchedDim.partRef === partId));
    const isLocked = Boolean(state.lockedPartId) && (partId === state.lockedPartId || (matchedDim && matchedDim.partRef === state.lockedPartId));
    row.classList.toggle("highlighted", isMatch);
    row.classList.toggle("locked", isLocked);
  });

  applyStepAppearance();
}

function setXray(enabled) {
  state.xrayEnabled = Boolean(enabled);
  els.btnXray.classList.toggle("active", state.xrayEnabled);
  els.btnXray.setAttribute("aria-pressed", String(state.xrayEnabled));
  if (flowSim) flowSim.setXrayEnabled(state.xrayEnabled);
  applyStepAppearance();
}

function setFlow(enabled) {
  state.flowEnabled = Boolean(enabled);
  els.btnFlow.classList.toggle("active", state.flowEnabled);
  els.btnFlow.setAttribute("aria-pressed", String(state.flowEnabled));
  els.flowLegend.hidden = !state.flowEnabled;
  els.simControlBar.hidden = !(state.flowEnabled || state.activeTab === "howitworks");
  if (flowSim) flowSim.setEnabled(state.flowEnabled);
}

function setPumpOn(val) {
  state.pumpOn = Boolean(val);
  els.btnPumpOn.classList.toggle("active", state.pumpOn);
  els.btnPumpOn.setAttribute("aria-pressed", String(state.pumpOn));
  els.btnPumpOff.classList.toggle("active", !state.pumpOn);
  els.btnPumpOff.setAttribute("aria-pressed", String(!state.pumpOn));
  if (flowSim) flowSim.setPumpOn(state.pumpOn);

  els.svgZigzag.classList.toggle("pump-stopped", !state.pumpOn);
  if (state.pumpOn) {
    els.diagramFlowStatus.textContent = `Trạng thái: Bơm 12V ĐANG BẬT (${state.valveFlowPct}%) — Nước tuần hoàn liên tục qua 3 khay`;
    els.svgPumpNote.textContent = "Khi bơm BẬT: nước dư vượt ngưỡng 4.6 cm tự tràn zíc-zắc xuống tầng dưới & quay về bình chứa.";
    els.svgPumpNote.setAttribute("fill", "#6ee7b7");
  } else {
    els.diagramFlowStatus.textContent = "Trạng thái: Bơm 12V ĐANG TẮT — Nước giữ tĩnh 4.6 cm mỗi khay, không hút ngược";
    els.svgPumpNote.textContent = "Khi bơm TẮT / cúp điện: nước khóa giữ lại 4.6 cm trong 3 khay, bình chứa KHÔNG tràn & bấc vẫn hút ẩm 24/7.";
    els.svgPumpNote.setAttribute("fill", "#fde68a");
  }
}

function setOverflowDiagramType(type) {
  state.overflowType = type;
  document.querySelectorAll("[data-overflow-type]").forEach((btn) => {
    const active = btn.dataset.overflowType === type;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  els.svgZigzag.querySelectorAll(".ov-bulkhead").forEach((el) => {
    el.style.display = type === "bulkhead" ? "" : "none";
  });
  els.svgZigzag.querySelectorAll(".ov-standpipe").forEach((el) => {
    el.style.display = type === "standpipe" ? "" : "none";
  });
  els.overflowExplain.innerHTML =
    type === "bulkhead"
      ? "<strong>Kiểu chuẩn 3D (Bulkhead thành bên):</strong> Khoan tâm lỗ cách đáy khay đúng <strong>4.6 cm</strong>, kẹp cặp gioăng EPDM trong–ngoài và gắn chụp lưới chắn rễ bên trong."
      : "<strong>Kiểu ống đứng đáy (Standpipe DIY):</strong> Khoan lỗ sát mép đáy khay rồi cắm đoạn ống đứng cao đúng <strong>4.6 cm</strong>. Nước chỉ tràn vào miệng trên của ống đứng để rơi thẳng xuống khay dưới!";
}

function setPlantStage(stage) {
  state.plantStage = stage;
  document.querySelectorAll("[data-plant-stage]").forEach((btn) => {
    const active = btn.dataset.plantStage === stage;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  document.getElementById("stage-seedling").style.display = stage === "seedling" ? "" : "none";
  document.getElementById("stage-mature").style.display = stage === "mature" ? "" : "none";
  els.stageExplain.innerHTML =
    stage === "seedling"
      ? "<strong>Giai đoạn cây con (Ngày 1–10):</strong> Rễ chưa dài tới mặt nước. <strong>Miếng đệm &amp; dải bấc cotton</strong> hút nước mao dẫn đi ngược lên vượt khoảng hở 2.0 cm, giữ ẩm liên tục cho mút xốp."
      : "<strong>Giai đoạn cây lớn (Ngày 11–30):</strong> Rễ đâm xuyên qua mút xốp ngập trực tiếp trong <strong>4.6 cm nước dinh dưỡng</strong>. Phần cổ rễ ở <strong>khoảng khí 2.6 cm</strong> thở oxy khỏe mạnh, chống úng thối!";
}

function switchTab(tabKey) {
  state.activeTab = tabKey;
  document.querySelectorAll(".ws-tab").forEach((btn) => {
    const active = btn.dataset.tab === tabKey;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  const isBom = tabKey === "bom";
  const isHow = tabKey === "howitworks";
  els.mainWorkspace.hidden = isBom;
  els.bomWorkspace.hidden = !isBom;
  els.stepNav.hidden = tabKey !== "assembly";
  els.guidePanel.hidden = isHow;
  els.howItWorksPanel.hidden = !isHow;
  els.viewModeGroup.style.display = isHow ? "none" : "";
  els.viewerFooter.hidden = isHow;
  els.simControlBar.hidden = !(isHow || state.flowEnabled);

  if (isHow) {
    els.stepBadge.textContent = "NGUYÊN LÝ";
    els.stepMeta.textContent = "Mặt cắt X-Ray & mô phỏng zíc-zắc 4.6 cm";
    setXray(true);
    setFlow(true);
    animateCameraTo(FOCUS_CAMERAS.zigzag.position, FOCUS_CAMERAS.zigzag.target, false);
    applyStepAppearance();
  } else if (tabKey === "assembly") {
    renderCurrentStep();
  } else if (isBom) {
    renderBomWorkspace();
  }

  if (!isBom) {
    requestAnimationFrame(() => syncRendererSize());
  }
}

function updateProgressUI() {
  const assemblySteps = state.data.steps.filter((s) => s.stepNumber > 0);
  const doneCount = assemblySteps.filter((s) => state.completedSteps[s.id]).length;
  const total = assemblySteps.length || 19;
  els.progressText.textContent = `${doneCount}/${total} bước xong`;
  els.progressBarFill.style.width = `${Math.round((doneCount / total) * 100)}%`;
}

function renderPills() {
  els.stepPills.innerHTML = "";
  const highlightedNewSteps = new Set([6, 8, 14, 15, 18]);
  state.data.steps.forEach((step, idx) => {
    const isDone = Boolean(state.completedSteps[step.id]);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `step-pill${idx === state.currentIdx ? " active" : ""}${isDone ? " done" : ""}${highlightedNewSteps.has(step.stepNumber) ? " highlight-step" : ""}`;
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
    btn.append(badge, label);
    btn.addEventListener("click", () => goToStep(idx));
    els.stepPills.appendChild(btn);
  });

  const activePill = els.stepPills.children[state.currentIdx];
  if (activePill?.scrollIntoView) {
    activePill.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }
}

function updateMarkButton(step) {
  const done = Boolean(state.completedSteps[step.id]);
  els.btnMarkStep.classList.toggle("completed", done);
  els.btnMarkStep.innerHTML = done
    ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg><span>Đã xong bước này</span>`
    : `<span>Đánh dấu xong bước này</span>`;
}

function renderCurrentStep() {
  if (!state.data) return;
  const steps = state.data.steps;
  const step = steps[state.currentIdx];
  const totalAssembly = steps.filter((s) => s.stepNumber > 0).length;

  renderPills();
  updateProgressUI();

  if (state.activeTab === "assembly") {
    els.stepBadge.textContent = step.stepNumber === 0 ? "TỔNG QUAN" : `BƯỚC ${step.stepNumber}/${totalAssembly}`;
    els.stepMeta.textContent = `${step.duration} • ${step.difficulty}`;
  }

  const partCount = step.showAllAtStep
    ? state.data.summarySpecs?.totalParts || 364
    : (step.newObjects || []).length;
  els.stepPhase.textContent = step.phase || step.shortTitle;
  els.stepPartCount.textContent = step.showAllAtStep ? `${partCount} chi tiết toàn hệ` : `+${partCount} chi tiết mới`;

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
    chip.addEventListener("mouseenter", () => {
      state.hoverPartId = dim.partRef || dim.id;
      syncHighlightUI();
    });
    chip.addEventListener("mouseleave", () => {
      state.hoverPartId = null;
      syncHighlightUI();
    });
    chip.addEventListener("click", () => {
      const target = dim.partRef || dim.id;
      state.lockedPartId = state.lockedPartId === target ? null : target;
      syncHighlightUI();
    });
    els.dimLegend.appendChild(chip);
  });

  els.stepTitle.textContent = step.title;
  els.stepSubtitle.textContent = step.subtitle;

  const tools = step.tools || [];
  els.toolsSection.hidden = tools.length === 0;
  els.toolsList.innerHTML = "";
  tools.forEach((t) => {
    const chip = document.createElement("span");
    chip.className = "tool-chip";
    chip.textContent = t;
    els.toolsList.appendChild(chip);
  });

  els.instructionsList.innerHTML = "";
  (step.instructions || []).forEach((txt) => {
    const li = document.createElement("li");
    li.textContent = txt;
    els.instructionsList.appendChild(li);
  });

  document.querySelectorAll(".unit-label").forEach((el) => {
    el.textContent = state.unit;
  });
  document.querySelectorAll(".dyn-val[data-cm]").forEach((el) => {
    el.textContent = formatValue(el.dataset.cm);
  });

  els.stepBomBody.innerHTML = "";
  (step.bom || []).forEach((item) => {
    const tr = document.createElement("tr");
    tr.dataset.partId = item.partId;
    tr.innerHTML = `
      <td>${item.name}</td>
      <td class="qty-cell">${item.qty}</td>
      <td class="size-cell">${formatSizeString(item.sizeCm)}</td>
    `;
    tr.addEventListener("mouseenter", () => {
      state.hoverPartId = item.partId;
      syncHighlightUI();
    });
    tr.addEventListener("mouseleave", () => {
      state.hoverPartId = null;
      syncHighlightUI();
    });
    tr.addEventListener("click", () => {
      state.lockedPartId = state.lockedPartId === item.partId ? null : item.partId;
      syncHighlightUI();
    });
    els.stepBomBody.appendChild(tr);
  });

  els.tipsList.innerHTML = "";
  (step.tips || []).forEach((tip) => {
    const li = document.createElement("li");
    li.textContent = tip;
    els.tipsList.appendChild(li);
  });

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
      if (step.stepNumber > 0 && step.checklist.every((_, i) => Boolean(state.checklistState[step.id][i]))) {
        state.completedSteps[step.id] = true;
      }
      saveProgress();
      renderPills();
      updateMarkButton(step);
      updateProgressUI();
    });
    const span = document.createElement("span");
    span.textContent = label;
    lbl.append(cb, span);
    li.appendChild(lbl);
    els.checklistItems.appendChild(li);
  });

  updateMarkButton(step);
  els.btnPrev.disabled = state.currentIdx === 0;
  els.btnNext.disabled = state.currentIdx === steps.length - 1;

  syncHighlightUI();
  syncStepTo3D(false);
}

function goToStep(idx, lockPartId = null) {
  if (!state.data) return;
  state.currentIdx = clamp(idx, 0, state.data.steps.length - 1);
  state.hoverPartId = null;
  state.hoverNodeName = null;
  state.lockedPartId = lockPartId;
  els.hoverHud.hidden = true;
  if (state.activeTab !== "assembly") {
    switchTab("assembly");
  } else {
    renderCurrentStep();
  }
}

function renderTroubleshooting() {
  if (!state.data?.troubleshooting) return;
  els.troubleshootingList.innerHTML = state.data.troubleshooting
    .map(
      (item) => `
      <div class="trouble-item">
        <div class="trouble-q">${item.symptom}</div>
        <div class="trouble-a"><strong>Nguyên nhân:</strong> ${item.cause}<br><strong>Cách xử lý:</strong> ${item.fix}</div>
      </div>`
    )
    .join("");
}

function renderBomWorkspace() {
  if (!state.data) return;
  const diy = state.data.diyPlans || {};
  const sum = diy.summary || {};

  els.diySummaryCards.innerHTML = `
    <div class="diy-card accent-blue">
      <div class="diy-label">Bản chuẩn đẹp như mô hình 3D</div>
      <div class="diy-price">${sum.showcaseTotal || "2.05 – 2.97 triệu ₫"}</div>
      <p class="diy-desc">${sum.showcaseDesc || ""}</p>
    </div>
    <div class="diy-card accent-green">
      <div class="diy-label">Phương án 1A — Siêu tiết kiệm (Giảm ${sum.savingsPct || "~68%"})</div>
      <div class="diy-price">${sum.diyTotal || "640,818 ₫"}</div>
      <p class="diy-desc">${sum.diyDesc || ""}</p>
    </div>
    <div class="diy-card">
      <div class="diy-label">Tổng quy mô kỹ thuật 3D</div>
      <div class="diy-price">364 chi tiết</div>
      <p class="diy-desc">311 khối Blender gốc + 53 phụ kiện thực tế (đệm thấm hút, LECA, gioăng EPDM, lưới lọc, đai siết, Adapter 12V).</p>
    </div>
  `;

  // Practical checklist
  const list = state.data.practicalChecklist || [];
  let checkedCount = 0;
  els.practicalChecklistGrid.innerHTML = "";
  list.forEach((item) => {
    const isChecked = Boolean(state.practicalState[item.id]);
    if (isChecked) checkedCount += 1;
    const lbl = document.createElement("label");
    lbl.className = `practical-card${isChecked ? " checked" : ""}`;
    lbl.innerHTML = `
      <input type="checkbox" ${isChecked ? "checked" : ""}>
      <div>
        <div class="practical-cat">${item.category}</div>
        <div class="practical-name">${item.name}</div>
        <div class="practical-meta">SL: ${item.qty}</div>
        <div class="practical-purpose">${item.purpose}</div>
      </div>
    `;
    const cb = lbl.querySelector("input");
    cb.addEventListener("change", () => {
      state.practicalState[item.id] = cb.checked;
      saveProgress();
      renderBomWorkspace();
    });
    els.practicalChecklistGrid.appendChild(lbl);
  });
  els.practicalProgress.textContent = `${checkedCount}/${list.length} đã có`;

  // Comparison table
  els.comparisonTbody.innerHTML = (diy.comparisonRows || [])
    .map(
      (r) => `
      <tr>
        <td><strong>${r.category}</strong></td>
        <td>${r.showcase}</td>
        <td class="price-cell showcase">${r.showcasePrice}</td>
        <td>${r.diy}</td>
        <td class="price-cell diy">${r.diyPrice}</td>
      </tr>`
    )
    .join("");

  // Plan 1A Shopee/Lazada links
  els.plan1aTbody.innerHTML = (diy.plan1aItems || [])
    .map(
      (it) => `
      <tr>
        <td class="qty-cell">${it.stt}</td>
        <td><strong>${it.name}</strong></td>
        <td>${it.spec}</td>
        <td>${it.store}</td>
        <td class="qty-cell">${it.qty}</td>
        <td class="price-cell diy">${it.price}</td>
        <td><a class="ext-link" href="${it.url}" target="_blank" rel="noopener noreferrer">Mở link ↗</a></td>
      </tr>`
    )
    .join("");

  // Populate phase filter once
  if (els.bomPhaseFilter.options.length <= 1) {
    const phases = Array.from(new Set(state.data.steps.slice(1).map((s) => s.phase)));
    phases.forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p;
      opt.textContent = p;
      els.bomPhaseFilter.appendChild(opt);
    });
  }

  renderFullBomRows();
}

function renderFullBomRows() {
  const q = state.bomSearch.trim().toLowerCase();
  const phase = state.bomPhase;
  els.fullBomBody.innerHTML = "";

  state.data.steps
    .filter((s) => s.stepNumber > 0)
    .forEach((step) => {
      if (phase !== "all" && step.phase !== phase) return;
      (step.bom || []).forEach((item) => {
        if (
          q &&
          !item.name.toLowerCase().includes(q) &&
          !(step.phase || "").toLowerCase().includes(q) &&
          !item.partId.toLowerCase().includes(q)
        ) {
          return;
        }
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><code>Bước ${step.stepNumber}</code></td>
          <td>${step.phase || step.shortTitle}</td>
          <td>${item.name}</td>
          <td class="qty-cell">${item.qty}</td>
          <td class="size-cell">${formatSizeString(item.sizeCm)}</td>
          <td><button type="button" class="btn btn-jump-3d">Xem trên 3D</button></td>
        `;
        tr.querySelector("button").addEventListener("click", () => {
          goToStep(step.stepNumber, item.partId);
        });
        els.fullBomBody.appendChild(tr);
      });
    });
}

function captureSnapshotPng() {
  if (!renderer || !scene || !camera || !state.data) return;
  renderer.render(scene, camera);
  const a = document.createElement("a");
  a.href = els.canvas.toDataURL("image/png");
  a.download = `${state.activeTab === "howitworks" ? "nguyen-ly-dong-chay" : state.data.steps[state.currentIdx].id}-3d.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function bindEvents() {
  // Workspace tabs
  document.querySelectorAll(".ws-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Timeline & Step navigation
  els.btnPrev.addEventListener("click", () => goToStep(state.currentIdx - 1));
  els.btnNext.addEventListener("click", () => goToStep(state.currentIdx + 1));
  els.btnTimelinePrev.addEventListener("click", () => els.stepPills.scrollBy({ left: -240, behavior: "smooth" }));
  els.btnTimelineNext.addEventListener("click", () => els.stepPills.scrollBy({ left: 240, behavior: "smooth" }));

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

  // Camera presets
  document.querySelectorAll(".preset-btn[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => applyCameraPreset(btn.dataset.preset, false));
  });
  els.cameraPresetSelect.addEventListener("change", () => applyCameraPreset(els.cameraPresetSelect.value, false));

  // X-Ray & Flow 3D toggles
  els.btnXray.addEventListener("click", () => setXray(!state.xrayEnabled));
  els.btnFlow.addEventListener("click", () => setFlow(!state.flowEnabled));

  // Simulation bar controls
  els.btnPumpOn.addEventListener("click", () => setPumpOn(true));
  els.btnPumpOff.addEventListener("click", () => setPumpOn(false));
  els.valveSlider.addEventListener("input", () => {
    state.valveFlowPct = Number(els.valveSlider.value);
    els.valvePctVal.textContent = `${state.valveFlowPct}%`;
    if (flowSim) flowSim.setValveFlowPct(state.valveFlowPct);
    if (state.pumpOn) setPumpOn(true);
  });
  document.querySelectorAll(".focus-chip[data-focus-cam]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.focusCam;
      const cam = FOCUS_CAMERAS[key];
      if (!cam) return;
      setXray(true);
      setFlow(true);
      animateCameraTo(cam.position, cam.target, false);
    });
  });

  // 2D SVG diagram toggles
  document.querySelectorAll("[data-overflow-type]").forEach((btn) => {
    btn.addEventListener("click", () => setOverflowDiagramType(btn.dataset.overflowType));
  });
  document.querySelectorAll("[data-plant-stage]").forEach((btn) => {
    btn.addEventListener("click", () => setPlantStage(btn.dataset.plantStage));
  });

  // Auto-focus, reset, snapshot, retry
  els.btnAutoFocus.addEventListener("click", () => {
    state.autoFocus = !state.autoFocus;
    els.btnAutoFocus.classList.toggle("active", state.autoFocus);
    els.btnAutoFocus.setAttribute("aria-pressed", String(state.autoFocus));
  });
  els.btnResetView.addEventListener("click", () => {
    if (state.activeTab === "howitworks") {
      animateCameraTo(FOCUS_CAMERAS.zigzag.position, FOCUS_CAMERAS.zigzag.target, false);
    } else {
      applyCameraPreset("step", false);
    }
  });
  els.btnSnapshot.addEventListener("click", captureSnapshotPng);
  els.btnRetryLoad.addEventListener("click", loadGlbModel);

  // Unit switch cm / mm
  [els.unitCm, els.unitMm].forEach((btn) => {
    btn.addEventListener("click", () => {
      state.unit = btn.dataset.unit;
      els.unitCm.classList.toggle("active", state.unit === "cm");
      els.unitMm.classList.toggle("active", state.unit === "mm");
      els.unitCm.setAttribute("aria-pressed", String(state.unit === "cm"));
      els.unitMm.setAttribute("aria-pressed", String(state.unit === "mm"));
      saveProgress();
      renderCurrentStep();
      if (state.activeTab === "bom") renderBomWorkspace();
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

  // BOM filters
  els.bomSearch.addEventListener("input", () => {
    state.bomSearch = els.bomSearch.value;
    renderFullBomRows();
  });
  els.bomPhaseFilter.addEventListener("change", () => {
    state.bomPhase = els.bomPhaseFilter.value;
    renderFullBomRows();
  });

  // Canvas pointer raycast & drag guard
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
      state.hoverPartId = hit.meta.partId || null;
      state.hoverNodeName = hit.meta.nodeName;
      syncHighlightUI();
    } else if (state.hoverPartId || state.hoverNodeName) {
      updateHoverHud(null);
      state.hoverPartId = null;
      state.hoverNodeName = null;
      syncHighlightUI();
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
        state.lockedPartId = state.lockedPartId === targetId ? null : targetId;
        syncHighlightUI();
      } else if (state.lockedPartId) {
        state.lockedPartId = null;
        syncHighlightUI();
      }
    }
  });
  els.canvas.addEventListener("pointerleave", () => {
    isPointerDown = false;
    updateHoverHud(null);
    state.hoverPartId = null;
    state.hoverNodeName = null;
    syncHighlightUI();
  });

  // Keyboard navigation
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (state.activeTab !== "assembly") return;
    if (e.key === "ArrowLeft") goToStep(state.currentIdx - 1);
    else if (e.key === "ArrowRight") goToStep(state.currentIdx + 1);
  });
}

async function init() {
  loadProgress();
  els.unitCm.classList.toggle("active", state.unit === "cm");
  els.unitMm.classList.toggle("active", state.unit === "mm");
  els.unitCm.setAttribute("aria-pressed", String(state.unit === "cm"));
  els.unitMm.setAttribute("aria-pressed", String(state.unit === "mm"));

  bindEvents();

  try {
    const [resp1, resp2] = await Promise.all([
      fetch("./data/steps.json"),
      fetch("./data/steps-ext.json"),
    ]);
    if (!resp1.ok) throw new Error(`HTTP ${resp1.status} (steps.json)`);
    if (!resp2.ok) throw new Error(`HTTP ${resp2.status} (steps-ext.json)`);
    const part1 = await resp1.json();
    const part2 = await resp2.json();
    state.data = {
      ...part1,
      steps: [...(part1.steps || []), ...(part2.steps || [])],
      practicalChecklist: part2.practicalChecklist || [],
      diyPlans: part2.diyPlans || {},
      troubleshooting: part2.troubleshooting || [],
    };

    els.projectTitle.textContent = state.data.projectTitle || els.projectTitle.textContent;
    buildNodeMetadata();
    renderTroubleshooting();
    renderCurrentStep();
    loadGlbModel();
  } catch (err) {
    els.stepTitle.textContent = "Không tải được dữ liệu lắp ráp";
    els.stepSubtitle.textContent = `Hãy mở trang qua máy chủ HTTP tĩnh (hoặc GitHub Pages). Chi tiết: ${err.message}`;
    showViewerFallback("Không tải được dữ liệu hướng dẫn", `Không đọc được data/steps.json (${err.message}).`, false);
  }
}

init();
