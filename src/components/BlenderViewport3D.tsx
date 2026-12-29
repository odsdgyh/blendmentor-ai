"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type ShadingMode = "wireframe" | "solid" | "rendered";

interface BlenderViewport3DProps {
  scrollProgress?: number;
}

export function BlenderViewport3D({ scrollProgress = 0 }: BlenderViewport3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<ShadingMode>("solid");
  const scrollRef = useRef(scrollProgress);
  const [mode, setMode] = useState<ShadingMode>("solid");
  const [reducedMotion, setReducedMotion] = useState(false);

  scrollRef.current = scrollProgress;

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 440;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 5.4);
    camera.lookAt(0, 0, 0);

    // 3-point Blender studio lighting
    const ambient = new THREE.AmbientLight(0xd9e1ec, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.2);
    keyLight.position.set(4.5, 5.5, 4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7caee6, 1.15);
    fillLight.position.set(-5, 2, 3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe87d2e, 1.9);
    rimLight.position.set(-1.5, 3, -5);
    scene.add(rimLight);

    // Subtle Blender floor grid
    const gridHelper = new THREE.GridHelper(10, 16, 0x3b4048, 0x262a2f);
    gridHelper.position.y = -1.35;
    scene.add(gridHelper);

    // Main sculpted TorusKnot hero mesh
    const group = new THREE.Group();
    scene.add(group);

    const knotGeo = new THREE.TorusKnotGeometry(1.0, 0.31, 128, 28, 2, 3);

    const solidMat = new THREE.MeshStandardMaterial({
      color: 0x8f96a0,
      roughness: 0.48,
      metalness: 0.18,
    });

    const renderedMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97328,
      roughness: 0.22,
      metalness: 0.65,
      clearcoat: 0.6,
      clearcoatRoughness: 0.18,
    });

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xe87d2e,
      wireframe: true,
      transparent: true,
      opacity: 0.82,
    });

    const mainMesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(
      knotGeo,
      solidMat
    );
    group.add(mainMesh);

    // Crisp selection outline wireframe overlay (Blender Active Selection look)
    const overlayGeo = new THREE.TorusKnotGeometry(1.008, 0.313, 64, 16, 2, 3);
    const overlayWire = new THREE.Mesh(
      overlayGeo,
      new THREE.MeshBasicMaterial({
        color: 0xe87d2e,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
      })
    );
    group.add(overlayWire);

    // Orbiting vertex markers
    const icoGeo = new THREE.IcosahedronGeometry(0.11, 0);
    const satMat = new THREE.MeshStandardMaterial({
      color: 0x4d88c4,
      roughness: 0.35,
      metalness: 0.4,
    });
    const sat1 = new THREE.Mesh(icoGeo, satMat);
    sat1.position.set(1.9, 0.7, 0.5);
    group.add(sat1);

    const sat2 = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      new THREE.MeshStandardMaterial({
        color: 0xe87d2e,
        roughness: 0.3,
        metalness: 0.5,
      })
    );
    sat2.position.set(-1.85, -0.4, 0.75);
    group.add(sat2);

    // Subtle pointer tilt
    let pointerX = 0;
    let pointerY = 0;
    let currentPointerX = 0;
    let currentPointerY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    container.addEventListener("pointermove", handlePointerMove);

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const renderLoop = () => {
      const elapsed = clock.getElapsedTime();
      const targetMode = modeRef.current;

      if (targetMode === "wireframe") {
        mainMesh.material = wireMat;
        overlayWire.visible = false;
      } else if (targetMode === "rendered") {
        mainMesh.material = renderedMat;
        overlayWire.visible = false;
      } else {
        mainMesh.material = solidMat;
        overlayWire.visible = true;
      }

      currentPointerX += (pointerX - currentPointerX) * 0.06;
      currentPointerY += (pointerY - currentPointerY) * 0.06;

      const s = scrollRef.current;
      const autoY = reducedMotion ? 0.4 : elapsed * 0.28;
      const autoX = reducedMotion ? 0.2 : Math.sin(elapsed * 0.35) * 0.14;

      group.rotation.y = autoY + currentPointerX * 0.45 + s * 1.1;
      group.rotation.x = autoX + currentPointerY * 0.28 + s * 0.35;

      sat1.position.y = 0.7 + Math.sin(elapsed * 1.2) * 0.16;
      sat2.position.y = -0.4 + Math.cos(elapsed * 1.1) * 0.14;

      renderer?.render(scene, camera);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderLoop);
      }
    };

    renderLoop();

    // If reduced motion is enabled, still re-render when shading mode changes
    const modeInterval = reducedMotion
      ? window.setInterval(() => {
          renderLoop();
        }, 250)
      : 0;

    return () => {
      cancelAnimationFrame(rafId);
      if (modeInterval) window.clearInterval(modeInterval);
      resizeObs.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      knotGeo.dispose();
      overlayGeo.dispose();
      icoGeo.dispose();
      solidMat.dispose();
      renderedMat.dispose();
      wireMat.dispose();
      satMat.dispose();
      renderer?.dispose();
    };
  }, [reducedMotion]);

  const modes: Array<{ id: ShadingMode; label: string; key: string }> = [
    { id: "wireframe", label: "Wireframe", key: "Z 1" },
    { id: "solid", label: "Solid", key: "Z 2" },
    { id: "rendered", label: "Rendered", key: "Z 3" },
  ];

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.1] bg-[#1a1d20] shadow-[0_24px_80px_rgba(0,0,0,0.5)]">
      {/* Blender Viewport Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#23272c] px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs text-[#a7aeb8]">
          <span className="h-2 w-2 rounded-full bg-[#e87d2e]" />
          <span className="font-mono-key text-[#d8dee6]">3D Viewport</span>
          <span className="hidden text-[#6e7681] sm:inline">Blender 4.3</span>
        </div>

        <div
          className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#17191b] p-0.5"
          role="group"
          aria-label="Режим отображения вьюпорта"
        >
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`btn-press rounded px-2.5 py-1 text-xs font-medium ${
                mode === m.id
                  ? "bg-[#e87d2e] text-[#141618]"
                  : "text-[#a7aeb8] hover:text-[#f1f3f5]"
              }`}
              aria-pressed={mode === m.id}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive WebGL Canvas */}
      <div className="relative h-[340px] w-full sm:h-[420px]">
        <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

        {/* Authentic Axis Gizmo overlay (bottom-left) */}
        <div
          className="pointer-events-none absolute bottom-3.5 left-4 flex items-center gap-3 font-mono-key text-[11px]"
          aria-hidden="true"
        >
          <span className="flex items-center gap-1 text-[#d6554e]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d6554e]" />X
          </span>
          <span className="flex items-center gap-1 text-[#7aa846]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7aa846]" />Y
          </span>
          <span className="flex items-center gap-1 text-[#4d88c4]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4d88c4]" />Z
          </span>
        </div>

        {/* Viewport telemetry (top-left, subtle) */}
        <div
          className="pointer-events-none absolute left-4 top-3.5 font-mono-key text-[11px] leading-relaxed text-[#8d96a2]"
          aria-hidden="true"
        >
          <div>Verts 3,584</div>
          <div>Faces 3,584 (Quads)</div>
          <div className="text-[#e87d2e]">TorusKnot.001</div>
        </div>

        {/* Bottom hint */}
        <div className="pointer-events-none absolute bottom-3.5 right-4 hidden text-[11px] text-[#7c8591] sm:block">
          Подвигайте курсор для обзора модели
        </div>
      </div>
    </div>
  );
}
