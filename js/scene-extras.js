import * as THREE from "three";

/**
 * 53 Procedural 3D assembly nodes aligned 1:1 with hydroponic_system.glb (Y-up meters).
 * Keeps assets/models/hydroponic_system.glb untouched so UTF-8 MCP deployments preserve the binary asset.
 */

const CUP_COORDS_X = [-0.112, -0.112, 0.0, 0.0, 0.112, 0.112];
const CUP_COORDS_Z = [0.046, -0.046, 0.046, -0.046, 0.046, -0.046];
const FOAM_BOTTOM_Y = { 1: 0.095, 2: 0.349, 3: 0.603 };
const WATER_SURFACE_Y = { 1: 0.075, 2: 0.329, 3: 0.583 };

export const EXTRA_NODE_NAMES = (() => {
  const names = [];
  for (let t = 1; t <= 3; t += 1) {
    for (let p = 1; p <= 6; p += 1) {
      names.push(`WickPad_T${t}_P${p}`);
    }
  }
  for (let t = 1; t <= 3; t += 1) {
    for (let p = 1; p <= 6; p += 1) {
      names.push(`ClayPebble_T${t}_P${p}`);
    }
  }
  names.push(
    "GasketPair_T3_Right",
    "GasketPair_T2_Left",
    "GasketPair_T1_Return",
    "GasketPair_Reservoir_Inlet",
    "OverflowStrainer_T3_Right",
    "OverflowStrainer_T2_Left",
    "OverflowStrainer_T1_Return",
    "HoseClamp_PumpOutlet",
    "HoseClamp_Valve_In",
    "HoseClamp_Valve_Out",
    "HoseClamp_Nozzle_T3",
    "HoseClamp_Overflow_T3",
    "HoseClamp_Overflow_T2",
    "HoseClamp_Return_T1",
    "HoseClamp_Return_Res",
    "DC_Jack_Connector",
    "PowerAdapter_12V_Brick"
  );
  return names;
})();

export function buildExtraAssemblyParts(modelRoot) {
  const existing = modelRoot.getObjectByName("Extra_Practical_Parts");
  if (existing) {
    modelRoot.remove(existing);
  }

  const root = new THREE.Group();
  root.name = "Extra_Practical_Parts";

  const createdNodes = [];
  const register = (obj, name) => {
    obj.name = name;
    root.add(obj);
    createdNodes.push(obj);
    return obj;
  };

  // Shared PBR materials
  const matFeltDry = new THREE.MeshStandardMaterial({
    name: "Mat_WickPad_Felt",
    color: 0xfef3c7,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matWickStripWet = new THREE.MeshStandardMaterial({
    name: "Mat_WickPad_WetStrip",
    color: 0xbae6fd,
    roughness: 0.78,
    metalness: 0.02,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.14,
  });
  const matClayPebble = new THREE.MeshStandardMaterial({
    name: "Mat_ClayPebble_LECA",
    color: 0xb45309,
    roughness: 0.88,
    metalness: 0.02,
  });
  const matClayPebbleDark = new THREE.MeshStandardMaterial({
    name: "Mat_ClayPebble_LECA_Dark",
    color: 0x92400e,
    roughness: 0.9,
    metalness: 0.02,
  });
  const matEpdmRubber = new THREE.MeshStandardMaterial({
    name: "Mat_EPDM_Gasket",
    color: 0x1e293b,
    roughness: 0.82,
    metalness: 0.05,
  });
  const matStrainer = new THREE.MeshStandardMaterial({
    name: "Mat_Overflow_Strainer",
    color: 0x06b6d4,
    roughness: 0.34,
    metalness: 0.18,
    emissive: 0x083344,
    emissiveIntensity: 0.25,
  });
  const matStrainerDark = new THREE.MeshStandardMaterial({
    name: "Mat_Overflow_Strainer_Ring",
    color: 0x0e7490,
    roughness: 0.4,
    metalness: 0.2,
  });
  const matSteelClamp = new THREE.MeshStandardMaterial({
    name: "Mat_Stainless_HoseClamp",
    color: 0xe2e8f0,
    roughness: 0.24,
    metalness: 0.88,
  });
  const matClampScrew = new THREE.MeshStandardMaterial({
    name: "Mat_Clamp_Screw",
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.85,
  });
  const matAdapterBody = new THREE.MeshStandardMaterial({
    name: "Mat_Adapter_Body",
    color: 0x1f2937,
    roughness: 0.48,
    metalness: 0.22,
  });
  const matAdapterLabel = new THREE.MeshStandardMaterial({
    name: "Mat_Adapter_Label",
    color: 0x334155,
    roughness: 0.6,
    metalness: 0.1,
  });
  const matPowerLed = new THREE.MeshStandardMaterial({
    name: "Mat_Adapter_LED",
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const matDcYellow = new THREE.MeshStandardMaterial({
    name: "Mat_DC_Jack_Boot",
    color: 0xf59e0b,
    roughness: 0.45,
    metalness: 0.1,
  });
  const matMetalTip = new THREE.MeshStandardMaterial({
    name: "Mat_DC_Jack_Metal",
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.9,
  });

  // Shared geometries
  const feltDiscGeo = new THREE.CylinderGeometry(0.0135, 0.0135, 0.0032, 20);
  const wickUpperGeo = new THREE.BoxGeometry(0.0082, 0.022, 0.0026);
  const wickLowerGeo = new THREE.BoxGeometry(0.0082, 0.022, 0.0026);
  const wickSideGeo = new THREE.BoxGeometry(0.0026, 0.042, 0.0068);
  const wickLoopBottomGeo = new THREE.CylinderGeometry(0.0034, 0.0034, 0.0085, 10);
  wickLoopBottomGeo.rotateZ(Math.PI / 2);

  // 1. 18 Capillary Wicking Pads & Strips (bridge the 2.0 cm gap between FoamPlug and 4.6 cm water)
  for (let t = 1; t <= 3; t += 1) {
    const foamBottomY = FOAM_BOTTOM_Y[t];
    for (let p = 1; p <= 6; p += 1) {
      const idx = p - 1;
      const g = new THREE.Group();
      g.position.set(CUP_COORDS_X[idx], foamBottomY, CUP_COORDS_Z[idx]);

      const disc = new THREE.Mesh(feltDiscGeo, matFeltDry);
      disc.position.y = -0.0016;
      g.add(disc);

      // Upper dry/damp cotton strip spanning the 2.0 cm air gap
      const upperA = new THREE.Mesh(wickUpperGeo, matFeltDry);
      upperA.position.set(0, -0.012, 0.0042);
      g.add(upperA);

      const upperB = new THREE.Mesh(wickUpperGeo, matFeltDry);
      upperB.position.set(0, -0.012, -0.0042);
      g.add(upperB);

      // Lower submerged capillary strip dipping ~2.2 cm below water surface
      const lowerA = new THREE.Mesh(wickLowerGeo, matWickStripWet);
      lowerA.position.set(0, -0.032, 0.0042);
      g.add(lowerA);

      const lowerB = new THREE.Mesh(wickLowerGeo, matWickStripWet);
      lowerB.position.set(0, -0.032, -0.0042);
      g.add(lowerB);

      const sideBridge = new THREE.Mesh(wickSideGeo, matWickStripWet);
      sideBridge.position.set(0, -0.022, 0);
      g.add(sideBridge);

      const bottomLoop = new THREE.Mesh(wickLoopBottomGeo, matWickStripWet);
      bottomLoop.position.set(0, -0.043, 0);
      g.add(bottomLoop);

      register(g, `WickPad_T${t}_P${p}`);
    }
  }

  // 2. 18 Light-blocking LECA clay pebble collars around FoamPlug inside NetCup
  const pebbleGeo = new THREE.DodecahedronGeometry(0.0042, 1);
  for (let t = 1; t <= 3; t += 1) {
    const baseY = FOAM_BOTTOM_Y[t] + 0.0055;
    for (let p = 1; p <= 6; p += 1) {
      const idx = p - 1;
      const g = new THREE.Group();
      g.position.set(CUP_COORDS_X[idx], baseY, CUP_COORDS_Z[idx]);

      const count = 12;
      for (let k = 0; k < count; k += 1) {
        const angle = (k / count) * Math.PI * 2 + (idx * 0.25 + t * 0.4);
        const radius = k % 2 === 0 ? 0.0172 : 0.0188;
        const peb = new THREE.Mesh(
          pebbleGeo,
          (k + t) % 3 === 0 ? matClayPebbleDark : matClayPebble
        );
        const sy = 0.72 + ((k * 7 + p) % 5) * 0.06;
        peb.scale.set(1.0 + ((k * 3) % 3) * 0.1, sy, 0.92 + ((k * 5) % 3) * 0.08);
        peb.position.set(
          Math.cos(angle) * radius,
          0.001 + ((k + p) % 2) * 0.0022,
          Math.sin(angle) * radius
        );
        peb.rotation.set(k * 0.7, angle, k * 0.4);
        g.add(peb);
      }

      register(g, `ClayPebble_T${t}_P${p}`);
    }
  }

  // 3. 4 Dual EPDM Rubber Bulkhead Gasket Pairs (inner & outer walls)
  const gasketGeo = new THREE.TorusGeometry(0.0098, 0.0022, 12, 24);
  gasketGeo.rotateY(Math.PI / 2);

  const gasketSpecs = [
    { name: "GasketPair_T3_Right", pos: [0.18, 0.578, -0.052], dx: 0.0048 },
    { name: "GasketPair_T2_Left", pos: [-0.18, 0.324, -0.015], dx: 0.0048 },
    { name: "GasketPair_T1_Return", pos: [0.18, 0.072, 0.025], dx: 0.0048 },
    { name: "GasketPair_Reservoir_Inlet", pos: [0.269, 0.056, 0.025], dx: 0.004 },
  ];
  gasketSpecs.forEach((spec) => {
    const g = new THREE.Group();
    g.position.set(...spec.pos);
    const inner = new THREE.Mesh(gasketGeo, matEpdmRubber);
    inner.position.x = -spec.dx;
    const outer = new THREE.Mesh(gasketGeo, matEpdmRubber);
    outer.position.x = spec.dx;
    g.add(inner, outer);
    register(g, spec.name);
  });

  // 4. 3 Slotted Root-Guard Overflow Strainers (inside each tray at 4.6 cm overflow height)
  const strainerBodyGeo = new THREE.CylinderGeometry(0.0086, 0.0076, 0.018, 16);
  strainerBodyGeo.rotateZ(Math.PI / 2);
  const strainerCapGeo = new THREE.CylinderGeometry(0.0088, 0.0088, 0.0028, 16);
  strainerCapGeo.rotateZ(Math.PI / 2);
  const strainerRibGeo = new THREE.BoxGeometry(0.018, 0.0018, 0.0018);

  const strainerSpecs = [
    { name: "OverflowStrainer_T3_Right", pos: [0.167, 0.578, -0.052], dir: -1 },
    { name: "OverflowStrainer_T2_Left", pos: [-0.167, 0.324, -0.015], dir: 1 },
    { name: "OverflowStrainer_T1_Return", pos: [0.167, 0.072, 0.025], dir: -1 },
  ];
  strainerSpecs.forEach((spec) => {
    const g = new THREE.Group();
    g.position.set(...spec.pos);

    const body = new THREE.Mesh(strainerBodyGeo, matStrainer);
    g.add(body);

    const collar = new THREE.Mesh(strainerCapGeo, matStrainerDark);
    collar.position.x = -spec.dir * 0.0085;
    g.add(collar);

    const tip = new THREE.Mesh(strainerCapGeo, matStrainerDark);
    tip.position.x = spec.dir * 0.0085;
    g.add(tip);

    for (let r = 0; r < 6; r += 1) {
      const a = (r / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(strainerRibGeo, matStrainerDark);
      rib.position.set(0, Math.sin(a) * 0.0082, Math.cos(a) * 0.0082);
      rib.rotation.x = a;
      g.add(rib);
    }

    register(g, spec.name);
  });

  // 5. 8 Stainless Hose Clamps
  const clampBandGeo = new THREE.TorusGeometry(0.0068, 0.0015, 10, 24);
  const clampLugGeo = new THREE.BoxGeometry(0.0048, 0.004, 0.005);

  const clampSpecs = [
    { name: "HoseClamp_PumpOutlet", pos: [0.347, 0.06, -0.05], axis: "y" },
    { name: "HoseClamp_Valve_In", pos: [0.205, 0.233, -0.145], axis: "y" },
    { name: "HoseClamp_Valve_Out", pos: [0.205, 0.257, -0.145], axis: "y" },
    { name: "HoseClamp_Nozzle_T3", pos: [-0.165, 0.614, -0.068], axis: "y" },
    { name: "HoseClamp_Overflow_T3", pos: [0.19, 0.578, -0.052], axis: "x" },
    { name: "HoseClamp_Overflow_T2", pos: [-0.19, 0.324, -0.015], axis: "x" },
    { name: "HoseClamp_Return_T1", pos: [0.19, 0.072, 0.025], axis: "x" },
    { name: "HoseClamp_Return_Res", pos: [0.258, 0.056, 0.025], axis: "x" },
  ];
  clampSpecs.forEach((spec) => {
    const g = new THREE.Group();
    g.position.set(...spec.pos);
    const band = new THREE.Mesh(clampBandGeo, matSteelClamp);
    const lug = new THREE.Mesh(clampLugGeo, matClampScrew);
    if (spec.axis === "y") {
      band.rotation.x = Math.PI / 2;
      lug.position.set(0.0076, 0, 0);
    } else {
      band.rotation.y = Math.PI / 2;
      lug.position.set(0, 0.0076, 0);
    }
    g.add(band, lug);
    register(g, spec.name);
  });

  // 6. Waterproof DC 5.5x2.1mm Inline Connector & 12V Power Adapter Brick
  const dcGroup = new THREE.Group();
  dcGroup.position.set(0.402, 0.014, -0.152);
  const dcBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0056, 0.0056, 0.026, 16), matAdapterBody);
  dcBody.rotation.z = Math.PI / 2;
  const dcBootL = new THREE.Mesh(new THREE.CylinderGeometry(0.0064, 0.0044, 0.009, 14), matDcYellow);
  dcBootL.rotation.z = Math.PI / 2;
  dcBootL.position.x = -0.014;
  const dcBootR = new THREE.Mesh(new THREE.CylinderGeometry(0.0044, 0.0064, 0.009, 14), matDcYellow);
  dcBootR.rotation.z = Math.PI / 2;
  dcBootR.position.x = 0.014;
  const dcRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0059, 0.0059, 0.004, 16), matMetalTip);
  dcRing.rotation.z = Math.PI / 2;
  dcGroup.add(dcBody, dcBootL, dcBootR, dcRing);
  register(dcGroup, "DC_Jack_Connector");

  const adapterGroup = new THREE.Group();
  adapterGroup.position.set(0.448, 0.016, -0.184);
  const brick = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.032, 0.046), matAdapterBody);
  const labelPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.001, 0.028), matAdapterLabel);
  labelPlate.position.set(0, 0.0162, 0);
  const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 12, 12), matPowerLed);
  statusLed.position.set(-0.032, 0.0165, 0.015);
  const cordStub = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.042, -0.002, 0.014),
        new THREE.Vector3(-0.034, -0.004, 0.026),
        new THREE.Vector3(-0.032, -0.002, 0.032),
      ]),
      10,
      0.0028,
      8,
      false
    ),
    matAdapterBody
  );
  adapterGroup.add(brick, labelPlate, statusLed, cordStub);
  register(adapterGroup, "PowerAdapter_12V_Brick");

  modelRoot.add(root);
  return { root, nodes: createdNodes };
}

/**
 * Interactive 3D Zig-Zag Water Flow Simulator + X-Ray Tray Cutaway controller.
 */
export function createWaterFlowSimulator(scene, modelRoot) {
  const overlayGroup = new THREE.Group();
  overlayGroup.name = "FlowSimulation_Overlay";
  overlayGroup.visible = false;
  scene.add(overlayGroup);

  const flowPaths = [
    // 1. Pump pressurized supply up back wall to Tier 3 back-left anti-siphon air-break nozzle
    {
      kind: "supply",
      color: 0x38bdf8,
      count: 26,
      speed: 0.28,
      radius: 0.0046,
      tubeRadius: 0.0022,
      points: [
        [0.347, 0.032, -0.046],
        [0.347, 0.082, -0.05],
        [0.275, 0.128, -0.14],
        [0.205, 0.245, -0.145],
        [0.205, 0.625, -0.145],
        [-0.02, 0.628, -0.142],
        [-0.165, 0.626, -0.132],
        [-0.165, 0.608, -0.068],
        [-0.165, 0.583, -0.068],
      ],
    },
    // 2A & 2B. Tier 3 cross-flow Left -> Right (front & back cup rows)
    {
      kind: "tray",
      color: 0x10b981,
      count: 14,
      speed: 0.22,
      radius: 0.0042,
      tubeRadius: 0.0018,
      points: [
        [-0.165, 0.579, -0.066],
        [-0.112, 0.578, -0.044],
        [0.0, 0.578, -0.046],
        [0.112, 0.578, -0.046],
        [0.166, 0.578, -0.052],
      ],
    },
    {
      kind: "tray",
      color: 0x10b981,
      count: 14,
      speed: 0.22,
      radius: 0.0042,
      tubeRadius: 0.0018,
      points: [
        [-0.165, 0.579, -0.06],
        [-0.112, 0.578, 0.044],
        [0.0, 0.578, 0.046],
        [0.112, 0.578, 0.044],
        [0.166, 0.578, -0.052],
      ],
    },
    // 3. Gravity overflow T3 -> T2 (Right side, 23.6 cm drop)
    {
      kind: "overflow",
      color: 0xfbbf24,
      count: 14,
      speed: 0.48,
      radius: 0.0048,
      tubeRadius: 0.0024,
      points: [
        [0.172, 0.578, -0.052],
        [0.194, 0.57, -0.052],
        [0.194, 0.526, -0.052],
        [0.194, 0.37, -0.052],
        [0.164, 0.354, -0.052],
        [0.164, 0.329, -0.052],
      ],
    },
    // 4A & 4B. Tier 2 cross-flow Right -> Left
    {
      kind: "tray",
      color: 0x10b981,
      count: 14,
      speed: 0.22,
      radius: 0.0042,
      tubeRadius: 0.0018,
      points: [
        [0.164, 0.325, -0.052],
        [0.112, 0.324, -0.044],
        [0.0, 0.324, -0.046],
        [-0.112, 0.324, -0.044],
        [-0.166, 0.324, -0.015],
      ],
    },
    {
      kind: "tray",
      color: 0x10b981,
      count: 14,
      speed: 0.22,
      radius: 0.0042,
      tubeRadius: 0.0018,
      points: [
        [0.164, 0.325, -0.044],
        [0.112, 0.324, 0.044],
        [0.0, 0.324, 0.046],
        [-0.112, 0.324, 0.044],
        [-0.166, 0.324, -0.015],
      ],
    },
    // 5. Gravity overflow T2 -> T1 (Left side, 23.6 cm drop)
    {
      kind: "overflow",
      color: 0xfbbf24,
      count: 14,
      speed: 0.48,
      radius: 0.0048,
      tubeRadius: 0.0024,
      points: [
        [-0.172, 0.324, -0.015],
        [-0.194, 0.316, -0.015],
        [-0.194, 0.272, -0.015],
        [-0.194, 0.116, -0.015],
        [-0.164, 0.1, -0.015],
        [-0.164, 0.075, -0.015],
      ],
    },
    // 6A & 6B. Tier 1 cross-flow Left -> Right
    {
      kind: "tray",
      color: 0x10b981,
      count: 14,
      speed: 0.22,
      radius: 0.0042,
      tubeRadius: 0.0018,
      points: [
        [-0.164, 0.071, -0.015],
        [-0.112, 0.071, -0.044],
        [0.0, 0.071, -0.046],
        [0.112, 0.071, -0.044],
        [0.166, 0.072, 0.025],
      ],
    },
    {
      kind: "tray",
      color: 0x10b981,
      count: 14,
      speed: 0.22,
      radius: 0.0042,
      tubeRadius: 0.0018,
      points: [
        [-0.164, 0.071, -0.008],
        [-0.112, 0.071, 0.044],
        [0.0, 0.071, 0.046],
        [0.112, 0.071, 0.044],
        [0.166, 0.072, 0.025],
      ],
    },
    // 7. Sloped return T1 -> Reservoir
    {
      kind: "return",
      color: 0x38bdf8,
      count: 10,
      speed: 0.36,
      radius: 0.0048,
      tubeRadius: 0.0024,
      points: [
        [0.172, 0.072, 0.025],
        [0.225, 0.064, 0.025],
        [0.269, 0.056, 0.025],
        [0.32, 0.048, 0.025],
      ],
    },
  ];

  const guideMatMap = new Map();
  const particleSets = [];
  const sphereGeo = new THREE.SphereGeometry(1, 10, 10);
  const dummy = new THREE.Object3D();

  // Build guide tubes + directional cones + InstancedMesh droplets
  const coneGeo = new THREE.ConeGeometry(0.0068, 0.015, 10);
  coneGeo.rotateX(Math.PI / 2);

  flowPaths.forEach((fp) => {
    const curve = new THREE.CatmullRomCurve3(fp.points.map((p) => new THREE.Vector3(...p)));

    if (!guideMatMap.has(fp.color)) {
      guideMatMap.set(
        fp.color,
        new THREE.MeshBasicMaterial({
          color: fp.color,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        })
      );
    }

    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, fp.tubeRadius, 6, false),
      guideMatMap.get(fp.color)
    );
    tube.renderOrder = 8;
    overlayGroup.add(tube);

    // Direction cone markers at t = 0.5
    const midPt = curve.getPointAt(0.5);
    const midTan = curve.getTangentAt(0.5);
    const coneMat = new THREE.MeshBasicMaterial({
      color: fp.color,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.copy(midPt);
    cone.lookAt(midPt.clone().add(midTan));
    cone.renderOrder = 9;
    overlayGroup.add(cone);

    const dropMat = new THREE.MeshBasicMaterial({
      color: fp.color,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const inst = new THREE.InstancedMesh(sphereGeo, dropMat, fp.count);
    inst.renderOrder = 10;
    overlayGroup.add(inst);

    const phases = Array.from({ length: fp.count }, (_, i) => i / fp.count);
    particleSets.push({
      curve,
      inst,
      tube,
      cone,
      dropMat,
      phases,
      speed: fp.speed,
      radius: fp.radius,
    });
  });

  // 18 Capillary Wicking Upward Pulse Rings showing water climbing UP WickPads to FoamPlug
  const wickRingGeo = new THREE.TorusGeometry(0.009, 0.0014, 8, 20);
  wickRingGeo.rotateX(Math.PI / 2);
  const wickRingMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const wickRings = [];
  for (let t = 1; t <= 3; t += 1) {
    const startY = WATER_SURFACE_Y[t];
    const endY = FOAM_BOTTOM_Y[t];
    for (let p = 1; p <= 6; p += 1) {
      const idx = p - 1;
      const ring = new THREE.Mesh(wickRingGeo, wickRingMat);
      ring.position.set(CUP_COORDS_X[idx], startY, CUP_COORDS_Z[idx]);
      ring.renderOrder = 10;
      overlayGroup.add(ring);
      wickRings.push({
        mesh: ring,
        startY,
        endY,
        phase: (t * 0.27 + p * 0.14) % 1,
      });
    }
  }

  // Static 4.6 cm waterline highlight rim frames (visible when pump is OFF too)
  const weirFrameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const weirFrames = [];
  [1, 2, 3].forEach((t) => {
    const y = WATER_SURFACE_Y[t] + 0.001;
    const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.336, 0.002, 0.172));
    const lines = new THREE.LineSegments(
      borderGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    lines.position.set(0, y, 0);
    lines.renderOrder = 9;
    overlayGroup.add(lines);
    weirFrames.push(lines);
  });

  // Initial pose placement
  const updateParticles = (dtSeconds, animate) => {
    const speedScale = state.valveFlowPct / 100;
    const fadeFactor = state.pumpOn ? 1 : 0;

    particleSets.forEach((set) => {
      set.dropMat.opacity = THREE.MathUtils.lerp(set.dropMat.opacity, fadeFactor * 0.95, 0.14);
      set.tube.material.opacity = state.pumpOn ? 0.3 : 0.08;
      set.cone.material.opacity = state.pumpOn ? 0.85 : 0.14;
      set.inst.visible = set.dropMat.opacity > 0.04;

      for (let i = 0; i < set.phases.length; i += 1) {
        if (animate && state.pumpOn) {
          set.phases[i] = (set.phases[i] + dtSeconds * set.speed * speedScale) % 1;
        }
        const pt = set.curve.getPointAt(set.phases[i]);
        dummy.position.copy(pt);
        dummy.scale.setScalar(set.radius);
        dummy.updateMatrix();
        set.inst.setMatrixAt(i, dummy.matrix);
      }
      set.inst.instanceMatrix.needsUpdate = true;
    });

    // Capillary wick pulses remain gently active even when pump is OFF (passive hydration!)
    wickRings.forEach((w) => {
      if (animate) {
        w.phase = (w.phase + dtSeconds * 0.45) % 1;
      }
      const y = THREE.MathUtils.lerp(w.startY, w.endY, w.phase);
      w.mesh.position.y = y;
      const s = 0.85 + Math.sin(w.phase * Math.PI) * 0.35;
      w.mesh.scale.set(s, 1, s);
    });
    wickRingMat.opacity = state.pumpOn ? 0.82 : 0.65;
  };

  // X-Ray material cache (clones only, never mutating originals)
  const xrayMatCache = new Map();
  const getXrayMat = (origMat) => {
    if (!origMat) return origMat;
    if (Array.isArray(origMat)) return origMat.map(getXrayMat);
    if (xrayMatCache.has(origMat)) return xrayMatCache.get(origMat);
    const cloned = origMat.clone();
    cloned.transparent = true;
    cloned.depthWrite = false;
    const isWater = origMat.name && origMat.name.includes("Water");
    if (isWater) {
      cloned.opacity = Math.max(cloned.opacity || 0.65, 0.7);
    } else if (origMat.name && origMat.name.includes("Mica")) {
      cloned.opacity = 0.08;
    } else {
      cloned.opacity = 0.16;
    }
    xrayMatCache.set(origMat, cloned);
    return cloned;
  };

  const XRAY_NODE_PATTERNS = [
    /^Tray_Tier[123]$/,
    /^TrayLid_Tier[123]$/,
    /^Reservoir_Tank_Body$/,
    /^Reservoir_Lid$/,
    /^Mica_/,
  ];

  const isXrayTarget = (nodeName) => XRAY_NODE_PATTERNS.some((re) => re.test(nodeName));

  const state = {
    enabled: false,
    pumpOn: true,
    valveFlowPct: 70,
    xrayEnabled: false,
    reducedMotion:
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  };

  let lastTime = performance.now();
  // Seed initial matrices immediately
  updateParticles(0, false);

  return {
    overlayGroup,
    getState: () => ({ ...state }),
    setEnabled(val) {
      state.enabled = Boolean(val);
      overlayGroup.visible = state.enabled;
      if (state.enabled) {
        lastTime = performance.now();
        updateParticles(0, false);
      }
    },
    setPumpOn(val) {
      state.pumpOn = Boolean(val);
      updateParticles(0, false);
    },
    setValveFlowPct(val) {
      state.valveFlowPct = Math.max(25, Math.min(100, Number(val) || 70));
    },
    setXrayEnabled(val) {
      state.xrayEnabled = Boolean(val);
    },
    applyXrayIfEnabled(nodeMap, meshCache) {
      if (!state.xrayEnabled || !nodeMap || !meshCache) return;
      nodeMap.forEach((node, name) => {
        if (!isXrayTarget(name) || !node.visible) return;
        node.traverse((child) => {
          if (child.isMesh) {
            const cached = meshCache.get(child);
            if (cached) {
              child.material = getXrayMat(cached.material);
              child.renderOrder = name.startsWith("Mica_") ? 1 : 2;
            }
          }
        });
      });
    },
    tick(now) {
      if (!state.enabled) {
        lastTime = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      updateParticles(dt, !state.reducedMotion);
    },
    // Helper material disposal/unused safeguard kept explicit
    disposeUnused: () => {
      void weirFrameMat;
      void modelRoot;
    },
  };
}
