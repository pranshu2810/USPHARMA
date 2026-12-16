"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface AtomDef {
  pos: [number, number, number];
  radius: number;
  kind: "navy" | "blue" | "sky" | "green" | "slate";
}

interface BondDef {
  from: number;
  to: number;
  double?: boolean;
}

// Clean bicyclic & side-chain pharmaceutical molecular scaffold
const ATOMS: AtomDef[] = [
  // Primary 6-membered aromatic ring
  { pos: [-1.15, 0.72, 0.15], radius: 0.25, kind: "navy" }, // 0
  { pos: [-0.32, 1.32, -0.08], radius: 0.22, kind: "blue" }, // 1
  { pos: [0.58, 0.78, -0.25], radius: 0.24, kind: "navy" }, // 2
  { pos: [0.62, -0.32, -0.1], radius: 0.26, kind: "navy" }, // 3
  { pos: [-0.25, -0.92, 0.18], radius: 0.23, kind: "blue" }, // 4
  { pos: [-1.14, -0.38, 0.28], radius: 0.22, kind: "navy" }, // 5

  // Fused 5/6-membered hetero-cycle
  { pos: [1.56, 1.18, -0.52], radius: 0.21, kind: "sky" }, // 6
  { pos: [2.25, 0.34, -0.45], radius: 0.24, kind: "green" }, // 7 (bio-active green node)
  { pos: [1.62, -0.62, -0.18], radius: 0.22, kind: "blue" }, // 8

  // Upper substituent arm
  { pos: [-0.32, 2.38, -0.12], radius: 0.19, kind: "green" }, // 9
  { pos: [-1.12, 2.95, 0.32], radius: 0.15, kind: "slate" }, // 10

  // Left polar arm
  { pos: [-2.12, 1.24, 0.42], radius: 0.2, kind: "sky" }, // 11
  { pos: [-2.88, 0.65, 0.74], radius: 0.15, kind: "slate" }, // 12

  // Lower bio-chain
  { pos: [-0.22, -2.02, 0.36], radius: 0.21, kind: "blue" }, // 13
  { pos: [0.68, -2.55, 0.72], radius: 0.18, kind: "sky" }, // 14
  { pos: [-1.08, -2.56, 0.08], radius: 0.15, kind: "slate" }, // 15

  // Right terminal group
  { pos: [3.26, 0.46, -0.66], radius: 0.18, kind: "blue" }, // 16
  { pos: [3.85, -0.35, -0.32], radius: 0.14, kind: "slate" }, // 17
];

const BONDS: BondDef[] = [
  { from: 0, to: 1, double: true },
  { from: 1, to: 2 },
  { from: 2, to: 3, double: true },
  { from: 3, to: 4 },
  { from: 4, to: 5, double: true },
  { from: 5, to: 0 },
  { from: 2, to: 6 },
  { from: 6, to: 7 },
  { from: 7, to: 8 },
  { from: 8, to: 3 },
  { from: 1, to: 9 },
  { from: 9, to: 10 },
  { from: 0, to: 11 },
  { from: 11, to: 12 },
  { from: 4, to: 13 },
  { from: 13, to: 14, double: true },
  { from: 13, to: 15 },
  { from: 7, to: 16 },
  { from: 16, to: 17 },
];

export function MolecularStructure() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 520;
    renderer.setSize(width, height);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0.15, 0.1, 9.6);

    // Three-point editorial studio lighting
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(5, 7, 8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 1.25);
    fillLight.position.set(-6, -3, 5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.75);
    rimLight.position.set(3, -5, -6);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    rootGroup.position.set(-0.2, 0.05, 0);
    rootGroup.rotation.set(0.16, -0.28, 0.08);
    scene.add(rootGroup);

    const materials: Record<AtomDef["kind"], THREE.MeshPhysicalMaterial> = {
      navy: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#0B1F3A"),
        roughness: 0.22,
        metalness: 0.18,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      }),
      blue: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#1D4ED8"),
        roughness: 0.18,
        metalness: 0.1,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
      }),
      sky: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#0284C7"),
        roughness: 0.15,
        metalness: 0.08,
        clearcoat: 0.95,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.92,
      }),
      green: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#15803D"),
        roughness: 0.2,
        metalness: 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      }),
      slate: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#E2E8F0"),
        roughness: 0.25,
        metalness: 0.22,
        clearcoat: 0.7,
        clearcoatRoughness: 0.18,
      }),
    };

    const bondMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#94A3B8"),
      roughness: 0.34,
      metalness: 0.42,
    });

    const disposables: { dispose: () => void }[] = [
      ...Object.values(materials),
      bondMat,
    ];

    const sphereGeo = new THREE.SphereGeometry(1, 36, 36);
    disposables.push(sphereGeo);

    const atomMeshes: { mesh: THREE.Mesh; basePos: THREE.Vector3; phase: number }[] = [];

    ATOMS.forEach((atom, i) => {
      const mesh = new THREE.Mesh(sphereGeo, materials[atom.kind]);
      mesh.scale.setScalar(atom.radius);
      const basePos = new THREE.Vector3(...atom.pos);
      mesh.position.copy(basePos);
      rootGroup.add(mesh);
      atomMeshes.push({ mesh, basePos, phase: i * 0.45 });
    });

    const bondGeo = new THREE.CylinderGeometry(1, 1, 1, 16, 1);
    disposables.push(bondGeo);
    const up = new THREE.Vector3(0, 1, 0);

    const addBondCylinder = (a: THREE.Vector3, b: THREE.Vector3, radius: number) => {
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const mesh = new THREE.Mesh(bondGeo, bondMat);
      mesh.position.copy(mid);
      mesh.scale.set(radius, len, radius);
      mesh.quaternion.setFromUnitVectors(up, dir.clone().normalize());
      rootGroup.add(mesh);
    };

    BONDS.forEach((bond) => {
      const a = new THREE.Vector3(...ATOMS[bond.from].pos);
      const b = new THREE.Vector3(...ATOMS[bond.to].pos);
      if (bond.double) {
        const dir = new THREE.Vector3().subVectors(b, a).normalize();
        const perp = new THREE.Vector3(-dir.y, dir.x, 0.25).normalize().multiplyScalar(0.055);
        addBondCylinder(a.clone().add(perp), b.clone().add(perp), 0.032);
        addBondCylinder(a.clone().sub(perp), b.clone().sub(perp), 0.032);
      } else {
        addBondCylinder(a, b, 0.044);
      }
    });

    // Precision architectural orbital ring
    const ringGeo = new THREE.TorusGeometry(3.25, 0.011, 12, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1e3a8a,
      transparent: true,
      opacity: 0.14,
    });
    const orbitalRing = new THREE.Mesh(ringGeo, ringMat);
    orbitalRing.rotation.set(Math.PI / 2.6, 0.35, 0);
    rootGroup.add(orbitalRing);
    disposables.push(ringGeo, ringMat);

    const outerRingGeo = new THREE.TorusGeometry(3.9, 0.008, 10, 128);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0x15803d,
      transparent: true,
      opacity: 0.12,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.set(-Math.PI / 3.2, -0.4, 0.2);
    rootGroup.add(outerRing);
    disposables.push(outerRingGeo, outerRingMat);

    // Subtle suspended micro-nodes (minimal, clean)
    const particleCount = 26;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const r = 2.6 + (i % 4) * 0.55;
      particlePositions[i * 3] = Math.cos(angle) * r;
      particlePositions[i * 3 + 1] = Math.sin(angle * 1.4) * 2.1;
      particlePositions[i * 3 + 2] = Math.sin(angle) * 1.6 - 0.8;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x0f2444,
      size: 0.045,
      transparent: true,
      opacity: 0.25,
    });
    const particles = new THREE.Points(pGeo, pMat);
    rootGroup.add(particles);
    disposables.push(pGeo, pMat);

    // Pointer & Scroll tracking
    const targetPointer = { x: 0, y: 0 };
    const currentPointer = { x: 0, y: 0 };
    let scrollFactor = 0;
    let isVisible = true;
    let rafId = 0;
    const clock = new THREE.Clock();

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetPointer.x = nx * 0.28;
      targetPointer.y = ny * 0.18;
    };

    const handleScroll = () => {
      scrollFactor = Math.min(window.scrollY / 700, 1);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    if (!prefersReducedMotion) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      window.addEventListener("scroll", handleScroll, { passive: true });
    }

    const renderFrame = () => {
      rafId = requestAnimationFrame(renderFrame);
      if (!isVisible) return;

      const t = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        currentPointer.x += (targetPointer.x - currentPointer.x) * 0.045;
        currentPointer.y += (targetPointer.y - currentPointer.y) * 0.045;

        rootGroup.rotation.y = -0.28 + t * 0.14 + currentPointer.x + scrollFactor * 0.45;
        rootGroup.rotation.x = 0.16 + Math.sin(t * 0.45) * 0.06 + currentPointer.y + scrollFactor * 0.18;
        rootGroup.position.y = 0.05 + Math.sin(t * 0.8) * 0.08 - scrollFactor * 0.25;

        orbitalRing.rotation.z = t * 0.12;
        outerRing.rotation.z = -t * 0.09;
      }

      renderer.render(scene, camera);
    };

    if (prefersReducedMotion) {
      renderer.render(scene, camera);
    } else {
      renderFrame();
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative flex h-[380px] w-full items-center justify-center sm:h-[460px] lg:h-[540px]">
      {/* Subtle laboratory ambient halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle_at_45%_42%,rgba(29,78,216,0.085),rgba(16,185,129,0.04)_52%,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[76%] w-[76%] rounded-full border border-slate-200/70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[56%] w-[56%] rounded-full border border-dashed border-blue-900/10"
      />

      {webglReady ? (
        <div
          ref={containerRef}
          aria-label="Interactive 3D pharmaceutical molecular structure"
          className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing"
        />
      ) : (
        <div className="relative z-10 flex h-56 w-56 items-center justify-center rounded-full border border-slate-200 bg-white/80 text-center text-xs font-medium text-slate-500">
          Molecular Precision
        </div>
      )}
    </div>
  );
}
