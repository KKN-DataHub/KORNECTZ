"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type Mascot3DAction = "idle" | "wave" | "spin" | "alert" | "celebrate" | "working" | "present";

/**
 * โมเดล 3D จริงของ "น้องคอร์นนี่" (Three.js WebGL PBR Rigged Character)
 * - แขนใบข้าวโพด 3D ขยับโบกมือได้จริง (Articulated Shoulder Pivots)
 * - หมุนดูได้รอบตัว 360° จริง (ลากหมุนด้วยเมาส์ หรือกดปุ่มหมุน 360°)
 * - กะพริบตาอัตโนมัติ + มองตามเมาส์ + เมล็ดทีมงาน 4 สีโคจร 3D ผ่านหน้า-หลังจริง
 * - รองรับคำสั่งท่าทาง: wave (โบกมือ), spin (หมุน 360°), alert (แจ้งเตือน+ไฟสัญญาณ 3D), celebrate (เต้นฉลอง+พลุ 3D)
 */
export default function CornNect3DModel({
  size = 240,
  initialAction = "idle",
  onInteract,
  className = "",
}: {
  size?: number;
  initialAction?: Mascot3DAction;
  onInteract?: () => void;
  className?: string;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const actionRef = useRef<{ type: Mascot3DAction; startedAt: number; duration: number }>({
    type: initialAction,
    startedAt: 0,
    duration: 0,
  });
  useEffect(() => {
    actionRef.current = { type: initialAction, startedAt: performance.now(), duration: 0 };
  }, [initialAction]);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || size;
    const height = container.clientHeight || size;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.35, 5.4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // ── Studio 3-Point Pixar-Style Lighting ──
    const hemi = new THREE.HemisphereLight(0xfffbeb, 0xc7d2fe, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5d6, 1.65);
    keyLight.position.set(3.2, 4.5, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.05);
    rimLight.position.set(-3.8, 2.2, -3.2);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xfde047, 0.55, 10);
    fillLight.position.set(0, -1.6, 2.8);
    scene.add(fillLight);

    // ── PBR Glossy Toy Materials ──
    const cornMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      roughness: 0.22,
      metalness: 0.03,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
    });
    const cornWarmMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      roughness: 0.26,
      metalness: 0.03,
      clearcoat: 0.6,
    });
    const helmetMat = new THREE.MeshPhysicalMaterial({
      color: 0xf97316,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: 0x4ade80,
      roughness: 0.28,
      metalness: 0.02,
      clearcoat: 0.5,
      clearcoatRoughness: 0.22,
    });
    const leafDarkMat = new THREE.MeshPhysicalMaterial({
      color: 0x22c55e,
      roughness: 0.32,
      clearcoat: 0.4,
    });
    const eyeMat = new THREE.MeshPhysicalMaterial({
      color: 0x261610,
      roughness: 0.06,
      clearcoat: 1.0,
    });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blushMat = new THREE.MeshPhysicalMaterial({ color: 0xfb7185, roughness: 0.45 });

    // ── Root Mascot Rig ──
    const mascotRoot = new THREE.Group();
    scene.add(mascotRoot);

    const bodyGroup = new THREE.Group();
    mascotRoot.add(bodyGroup);

    // 1. Central Golden Cob Core
    const coreGeo = new THREE.CapsuleGeometry(0.66, 0.72, 16, 28);
    const coreMesh = new THREE.Mesh(coreGeo, cornMat);
    coreMesh.position.y = 0.08;
    bodyGroup.add(coreMesh);

    // 2. Real 3D Corn Kernel Rows wrapping 360° around the cob (back, sides, crown, lower belly)
    const kernelGeo = new THREE.SphereGeometry(0.185, 16, 14);
    const rows = [
      { y: 0.62, r: 0.44, count: 9 },
      { y: 0.38, r: 0.58, count: 11 },
      { y: 0.12, r: 0.61, count: 12 },
      { y: -0.14, r: 0.58, count: 11 },
      { y: -0.38, r: 0.50, count: 10 },
    ];
    rows.forEach((row, rIdx) => {
      for (let i = 0; i < row.count; i++) {
        const angle = (i / row.count) * Math.PI * 2 + (rIdx % 2 ? Math.PI / row.count : 0);
        // Leave clean front window for Captain's chubby face pad
        const isFrontFace = Math.abs(Math.sin(angle)) < 0.58 && Math.cos(angle) > 0.5 && row.y > -0.05 && row.y < 0.48;
        if (isFrontFace) continue;
        const k = new THREE.Mesh(kernelGeo, (i + rIdx) % 3 === 0 ? cornWarmMat : cornMat);
        k.position.set(Math.sin(angle) * row.r, row.y, Math.cos(angle) * row.r);
        k.scale.set(1.05, 0.92, 0.86);
        k.lookAt(0, row.y, 0);
        bodyGroup.add(k);
      }
    });

    // Chubby Front Captain Face Cushion
    const facePad = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 20), cornMat);
    facePad.scale.set(1.08, 0.9, 0.65);
    facePad.position.set(0, 0.16, 0.38);
    bodyGroup.add(facePad);

    // 3. Expressive 3D Face (Blinking Eyes + Catchlights + Cheeks + Smile / Surprise Mouth)
    const faceGroup = new THREE.Group();
    faceGroup.position.set(0, 0.16, 0.72);
    bodyGroup.add(faceGroup);

    function makeEye(x: number) {
      const g = new THREE.Group();
      g.position.set(x, 0.06, 0);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 16), eyeMat);
      ball.scale.set(1, 1.08, 0.72);
      g.add(ball);
      const spec1 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), whiteMat);
      spec1.position.set(-0.035, 0.04, 0.065);
      g.add(spec1);
      const spec2 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), whiteMat);
      spec2.position.set(0.03, -0.03, 0.072);
      g.add(spec2);
      return g;
    }

    const leftEye = makeEye(-0.22);
    const rightEye = makeEye(0.22);
    faceGroup.add(leftEye, rightEye);

    const blushGeo = new THREE.SphereGeometry(0.09, 14, 12);
    const leftBlush = new THREE.Mesh(blushGeo, blushMat);
    leftBlush.scale.set(1.25, 0.65, 0.35);
    leftBlush.position.set(-0.33, -0.07, -0.02);
    const rightBlush = new THREE.Mesh(blushGeo, blushMat);
    rightBlush.scale.set(1.25, 0.65, 0.35);
    rightBlush.position.set(0.33, -0.07, -0.02);
    faceGroup.add(leftBlush, rightBlush);

    // Smile arc
    const smileMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.024, 10, 20, Math.PI),
      eyeMat
    );
    smileMesh.rotation.z = Math.PI;
    smileMesh.position.set(0, -0.03, 0.03);
    faceGroup.add(smileMesh);

    // Surprise 'o' mouth (shown during alert!)
    const oMouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.022, 10, 20), eyeMat);
    oMouth.position.set(0, -0.08, 0.03);
    oMouth.visible = false;
    faceGroup.add(oMouth);

    // 4. Glossy Orange Safety Hard Hat (Helmet Group)
    const helmetGroup = new THREE.Group();
    helmetGroup.position.set(0, 0.56, 0.04);
    bodyGroup.add(helmetGroup);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
      helmetMat
    );
    dome.scale.set(1.04, 0.92, 1.06);
    helmetGroup.add(dome);

    // Hard hat sculpted center ridge
    const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.55, 10, 14), helmetMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.set(0, 0.56, 0);
    helmetGroup.add(ridge);

    // Hard hat brim
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.075, 14, 36), helmetMat);
    brim.rotation.x = Math.PI / 2;
    brim.scale.set(1.03, 1.08, 0.72);
    brim.position.set(0, 0.02, 0.05);
    helmetGroup.add(brim);

    // 5. Blooming Green Husk Skirt (360° wrapping around lower cob)
    const huskGroup = new THREE.Group();
    huskGroup.position.set(0, -0.45, 0);
    bodyGroup.add(huskGroup);

    const petalGeo = new THREE.SphereGeometry(0.62, 22, 18);
    const petalAngles = [0.55, -0.55, 2.25, -2.25, Math.PI];
    petalAngles.forEach((ang, idx) => {
      const p = new THREE.Mesh(petalGeo, idx % 2 === 0 ? leafMat : leafDarkMat);
      p.scale.set(0.72, 1.15, 0.34);
      p.position.set(Math.sin(ang) * 0.42, 0.12, Math.cos(ang) * 0.42);
      p.rotation.y = ang;
      p.rotation.x = 0.28;
      huskGroup.add(p);
    });

    // Cute Golden Feet
    const footGeo = new THREE.SphereGeometry(0.22, 16, 14);
    const leftFoot = new THREE.Mesh(footGeo, cornWarmMat);
    leftFoot.scale.set(1.0, 0.75, 1.25);
    leftFoot.position.set(-0.28, -0.88, 0.08);
    const rightFoot = new THREE.Mesh(footGeo, cornWarmMat);
    rightFoot.scale.set(1.0, 0.75, 1.25);
    rightFoot.position.set(0.28, -0.88, 0.08);
    bodyGroup.add(leftFoot, rightFoot);

    // 6. ARTICULATED 3D GREEN LEAF ARMS (Shoulder Pivots so arms genuinely wave & cheer!)
    function makeArm(side: -1 | 1) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.76, -0.05, 0.06);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.38, 12, 16), leafMat);
      upper.position.set(side * 0.16, -0.14, 0.04);
      upper.rotation.z = side * 0.55;
      pivot.add(upper);

      // Cute little thumb/leaf lobe at hand tip
      const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), leafMat);
      thumb.position.set(side * 0.28, -0.26, 0.1);
      pivot.add(thumb);

      return pivot;
    }

    const leftArmPivot = makeArm(-1); // Viewer's left (waving arm!)
    const rightArmPivot = makeArm(1); // Viewer's right
    bodyGroup.add(leftArmPivot, rightArmPivot);

    // 7. 3D Alert Beacon (Amber Warning Pyramid + Sphere spinning above helmet on `alert`)
    const alertBeacon = new THREE.Group();
    alertBeacon.position.set(0, 1.52, 0);
    alertBeacon.visible = false;
    const coneMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      clearcoat: 1.0,
    });
    const alertBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 8, 12), coneMat);
    alertBar.position.y = 0.14;
    const alertDot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), coneMat);
    alertDot.position.y = -0.1;
    const alertRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.03, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.8 })
    );
    alertRing.rotation.x = Math.PI / 2;
    alertBeacon.add(alertBar, alertDot, alertRing);
    bodyGroup.add(alertBeacon);

    // 8. 4 Real 3D Glossy Orbiting Team Kernel Buddies (Pass in front AND behind the cob!)
    const teamOrbitGroup = new THREE.Group();
    scene.add(teamOrbitGroup);

    const buddySpecs = [
      { color: 0x38bdf8, radius: 1.52, yBase: 0.55, angle: 0.4, speed: 0.9 },
      { color: 0x34d399, radius: 1.58, yBase: -0.15, angle: 2.0, speed: 1.05 },
      { color: 0xa78bfa, radius: 1.48, yBase: 0.35, angle: 3.6, speed: 0.85 },
      { color: 0xfb7185, radius: 1.55, yBase: -0.35, angle: 5.1, speed: 0.98 },
    ];

    const buddies = buddySpecs.map((spec) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshPhysicalMaterial({
        color: spec.color,
        roughness: 0.18,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 16), mat);
      body.scale.set(1.05, 1.0, 0.92);
      g.add(body);
      const eL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
      eL.position.set(-0.065, 0.02, 0.185);
      const eR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
      eR.position.set(0.065, 0.02, 0.185);
      g.add(eL, eR);
      teamOrbitGroup.add(g);
      return { group: g, ...spec };
    });

    // 9. 3D Celebration Confetti Kernels (Burst in true 3D space!)
    const confettiPool: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3; life: number }> = [];
    const confettiGeo = new THREE.OctahedronGeometry(0.11, 1);
    const confettiColors = [0x38bdf8, 0x34d399, 0xa78bfa, 0xfb7185, 0xfacc15, 0xf97316];

    function spawn3DConfetti() {
      for (let i = 0; i < 16; i++) {
        const m = new THREE.Mesh(
          confettiGeo,
          new THREE.MeshPhysicalMaterial({ color: confettiColors[i % confettiColors.length], roughness: 0.2, clearcoat: 0.8 })
        );
        m.position.set(0, 0.4, 0.2);
        scene.add(m);
        const theta = Math.random() * Math.PI * 2;
        const speed = 0.045 + Math.random() * 0.055;
        confettiPool.push({
          mesh: m,
          vel: new THREE.Vector3(Math.cos(theta) * speed, 0.065 + Math.random() * 0.06, Math.sin(theta) * speed),
          life: 1.0,
        });
      }
    }

    // ── Pointer Drag-to-Rotate 360° & Mouse Tracking ──
    let isPointerDown = false;
    let pointerStartX = 0;
    let userYawOffset = 0;
    let targetYawOffset = 0;
    let mouseLookX = 0;
    let mouseLookY = 0;
    let movedDrag = false;

    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      movedDrag = false;
      pointerStartX = e.clientX;
      setDragging(true);
      dom.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      const r = dom.getBoundingClientRect();
      mouseLookX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouseLookY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (isPointerDown) {
        const dx = e.clientX - pointerStartX;
        if (Math.abs(dx) > 4) movedDrag = true;
        targetYawOffset += dx * 0.014;
        pointerStartX = e.clientX;
      }
    };
    const onPointerUp = () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      setDragging(false);
      if (!movedDrag) {
        // Click without dragging triggers wave + callback!
        actionRef.current = { type: "wave", startedAt: performance.now(), duration: 1700 };
        onInteract?.();
      }
    };
    const onPointerLeave = () => {
      mouseLookX = 0;
      mouseLookY = 0;
    };

    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("pointerleave", onPointerLeave);

    // ── Listen to Global Mascot Event Bus ──
    const onReact = (ev: Event) => {
      const detail = (ev as CustomEvent<{ type?: Mascot3DAction }>).detail;
      if (!detail?.type) return;
      const dur =
        detail.type === "spin" ? 1350 :
        detail.type === "wave" ? 1850 :
        detail.type === "alert" ? 2000 :
        detail.type === "celebrate" ? 1900 : 2000;
      actionRef.current = { type: detail.type, startedAt: performance.now(), duration: dur };
      if (detail.type === "celebrate" || detail.type === "spin") {
        spawn3DConfetti();
      }
    };
    window.addEventListener("korn-mascot-react", onReact);

    // ── Animation Loop (60fps Articulated 3D Motion) ──
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const nowMs = performance.now();

      // Check if current action finished
      let act = actionRef.current.type;
      let actElapsed = (nowMs - actionRef.current.startedAt) / 1000;
      if (act !== "idle" && actionRef.current.duration > 0 && nowMs - actionRef.current.startedAt > actionRef.current.duration) {
        actionRef.current.type = "idle";
        act = "idle";
        actElapsed = 0;
      }

      // Smooth user drag yaw interpolation
      userYawOffset += (targetYawOffset - userYawOffset) * 0.14;
      if (!isPointerDown && act === "idle") {
        // Gently drift back toward front if not actively dragging
        targetYawOffset *= 0.988;
      }

      // Automatic Eye Blinking every ~3.4s
      const blinkCycle = t % 3.6;
      const blinkScaleY = blinkCycle > 3.44 ? Math.max(0.1, Math.abs(Math.cos(((blinkCycle - 3.44) / 0.16) * Math.PI))) : 1;
      leftEye.scale.y = blinkScaleY;
      rightEye.scale.y = blinkScaleY;

      // Default Idle Pose
      let bodyY = Math.sin(t * 2.4) * 0.08;
      let bodyRotY = userYawOffset + mouseLookX * 0.22 + Math.sin(t * 1.1) * 0.08;
      let bodyRotX = mouseLookY * 0.12;
      let bodyRotZ = Math.sin(t * 1.4) * 0.03;
      let leftArmZ = 0.08 + Math.sin(t * 2.4) * 0.06;
      let leftArmX = 0;
      let rightArmZ = -0.08 - Math.sin(t * 2.4) * 0.06;
      let rightArmX = 0;
      let orbitSpeedMult = 1.0;

      alertBeacon.visible = false;
      smileMesh.visible = true;
      oMouth.visible = false;

      // ── Action 1: WAVE (Actual 3D Left Arm raises high and waves smoothly!) ──
      if (act === "wave") {
        const waveEnv = Math.sin(Math.min(1, actElapsed / 1.85) * Math.PI);
        leftArmZ = -2.25 * waveEnv + Math.sin(actElapsed * 15) * 0.42 * waveEnv;
        leftArmX = -0.35 * waveEnv;
        rightArmZ = -0.25 * waveEnv;
        bodyRotZ = -0.1 * waveEnv;
        bodyY = Math.abs(Math.sin(actElapsed * 5)) * 0.12 * waveEnv;
      }

      // ── Action 2: SPIN 360° (True Full 3D Y-Axis Turnaround + Hop!) ──
      if (act === "spin") {
        const p = Math.min(1, actElapsed / 1.35);
        // Smooth easeInOutCubic for 2π (360°)
        const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        bodyRotY = userYawOffset + eased * Math.PI * 2;
        bodyY = Math.sin(p * Math.PI) * 0.52;
        leftArmZ = -1.1 * Math.sin(p * Math.PI);
        rightArmZ = 1.1 * Math.sin(p * Math.PI);
        orbitSpeedMult = 3.2;
      }

      // ── Action 3: ALERT (Rapid Bell Wiggle + Arms Raised + 3D Spinning Amber Beacon!) ──
      if (act === "alert") {
        alertBeacon.visible = true;
        alertBeacon.rotation.y = actElapsed * 7;
        alertRing.scale.setScalar(1 + Math.sin(actElapsed * 12) * 0.22);
        smileMesh.visible = false;
        oMouth.visible = true;
        bodyRotZ = Math.sin(actElapsed * 28) * 0.16;
        bodyY = Math.abs(Math.sin(actElapsed * 14)) * 0.16;
        leftArmZ = -1.75 + Math.sin(actElapsed * 24) * 0.2;
        rightArmZ = 1.75 - Math.sin(actElapsed * 24) * 0.2;
        orbitSpeedMult = 2.2;
      }

      // ── Action 4: CELEBRATE (Double-Jump Victory Dance + Both 3D Arms Cheering!) ──
      if (act === "celebrate") {
        const hop = Math.abs(Math.sin(actElapsed * 6.5));
        bodyY = hop * 0.44;
        bodyRotZ = Math.sin(actElapsed * 6.5) * 0.16;
        leftArmZ = -2.35 + Math.sin(actElapsed * 14) * 0.35;
        rightArmZ = 2.35 - Math.sin(actElapsed * 14) * 0.35;
        orbitSpeedMult = 2.6;
      }

      // ── Action 5: PRESENT (Spreads Both 3D Corn-Leaf Arms Wide Open for Radial Shortcut Menu!) ──
      if (act === "present") {
        bodyY = 0.08 + Math.sin(t * 3.1) * 0.09;
        bodyRotY = userYawOffset + mouseLookX * 0.28 + Math.sin(t * 1.4) * 0.14;
        leftArmZ = -1.28 + Math.sin(t * 4.2) * 0.14;
        leftArmX = -0.34;
        rightArmZ = 1.28 - Math.sin(t * 4.2) * 0.14;
        rightArmX = -0.34;
        orbitSpeedMult = 2.0;
      }

      // Apply articulated transforms
      bodyGroup.position.y = bodyY;
      bodyGroup.rotation.set(bodyRotX, bodyRotY, bodyRotZ);
      helmetGroup.position.y = 0.56 + Math.max(0, bodyY * 0.16);
      leftArmPivot.rotation.set(leftArmX, 0, leftArmZ);
      rightArmPivot.rotation.set(rightArmX, 0, rightArmZ);

      // Update 4 Real 3D Orbiting Team Kernels
      buddies.forEach((b) => {
        b.angle += 0.012 * b.speed * orbitSpeedMult;
        b.group.position.set(
          Math.cos(b.angle) * b.radius,
          b.yBase + Math.sin(t * 2.2 + b.angle) * 0.16,
          Math.sin(b.angle) * (b.radius * 0.65)
        );
        b.group.lookAt(camera.position);
      });

      // Update 3D Confetti Particles
      for (let i = confettiPool.length - 1; i >= 0; i--) {
        const c = confettiPool[i];
        c.mesh.position.add(c.vel);
        c.vel.y -= 0.0026; // gravity
        c.mesh.rotation.x += 0.12;
        c.mesh.rotation.y += 0.15;
        c.life -= 0.016;
        c.mesh.scale.setScalar(Math.max(0.01, c.life));
        if (c.life <= 0) {
          scene.remove(c.mesh);
          confettiPool.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("korn-mascot-react", onReact);
      renderer.dispose();
    };
  }, [size, onInteract]);

  return (
    <div
      ref={mountRef}
      style={{ width: size, height: size }}
      className={`relative select-none touch-none ${dragging ? "cursor-grabbing" : "cursor-grab"} ${className}`}
      aria-label="โมเดล 3D น้องคอร์นนี่ ลากหมุนได้ 360 องศา"
      title="ลากเพื่อหมุนน้องคอร์นนี่ 360° หรือคลิกเพื่อโบกมือ"
    />
  );
}
