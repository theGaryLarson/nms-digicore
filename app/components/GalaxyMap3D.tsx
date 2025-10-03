"use client";

import * as React from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { parsePortalHex, portalPartsToGalactic, PortalParts } from "@/lib/util/coords";
import { logRendererInfo } from "@/lib/util/rendererInfo";

/** Galaxy extents (signal-booster / corner origin) */
const HALF_XZ = 2048; // X/Z are 0..4095 → centered at ±2048
const HALF_Y  = 128;  // Y is 0..255   → centered at ±128

type PointInput =
    | { id?: string; hex12: string; color?: string }
    | { id?: string; galactic: { X: number; Y: number; Z: number }; color?: string };

type Props = {
    height?: number;
    points?: PointInput[];
    background?: number;
    showGrid?: boolean;
    showBox?: boolean;
    /** Called periodically with the current FPS (rounded). */
    onFpsAction?: (fps: number) => void;
    /** Optional vertical scale. Default 1 to match in-game proportions. */
    yScale?: number;
};

/** Minimal renderer interface used by both WebGPU and WebGL renderers */
type CompatibleRenderer = {
    domElement: HTMLCanvasElement;
    setPixelRatio: (n: number) => void;
    setSize: (w: number, h: number) => void;
    render: (scene: THREE.Scene, camera: THREE.Camera) => void;
    dispose: () => void;
};

type WebGPUCtor = new (params: { canvas: HTMLCanvasElement }) => CompatibleRenderer & {
    init: () => Promise<void>;
};

function galacticFromHex(hex12: string) {
    const parts: PortalParts = parsePortalHex(hex12); // portal (center-origin)
    return portalPartsToGalactic(parts);               // → galactic (corner-origin)
}

/** Build the best renderer *on the provided canvas* (WebGPU → WebGL) */
async function createBestRendererOnCanvas(
    canvas: HTMLCanvasElement,
    width: number,
    height: number
): Promise<CompatibleRenderer | null> {
    // 1) WebGPU
    if ("gpu" in navigator) {
        try {
            const mod = (await import("three/examples/jsm/renderers/WebGPURenderer.js")) as unknown as {
                WebGPURenderer: WebGPUCtor;
            };
            const webgpu = new mod.WebGPURenderer({ canvas });
            await webgpu.init();
            webgpu.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            webgpu.setSize(width, height);
            return webgpu;
        } catch {
            /* fall through */
        }
    }

    // Helper to try WebGL with certain attributes on the same canvas
    const tryWebGL = (attrs: WebGLContextAttributes) => {
        const ctx =
            (canvas.getContext("webgl2", attrs) as WebGL2RenderingContext | null) ??
            ((canvas.getContext("webgl", attrs) ||
                canvas.getContext("experimental-webgl", attrs)) as WebGLRenderingContext | null);
        if (!ctx) return null;

        const renderer = new THREE.WebGLRenderer({ canvas, context: ctx });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(width, height);
        return renderer;
    };

    // 2) Prefer high-perf WebGL
    const perf = tryWebGL({
        alpha: false,
        antialias: true,
        depth: true,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance",
        failIfMajorPerformanceCaveat: true,
    });
    if (perf) return perf;

    // 3) Permissive WebGL
    const safe = tryWebGL({
        alpha: false,
        antialias: true,
        depth: true,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        powerPreference: "default",
        failIfMajorPerformanceCaveat: false,
    });
    if (safe) return safe;

    return null;
}

export default function GalaxyMap3D({
                                        height = 460,
                                        points = [],
                                        background = 0x0b1220,
                                        showGrid = true,
                                        showBox = true,
                                        onFpsAction,
                                        yScale = 1, // ⬅️ keep Y unscaled by default
                                    }: Props) {
    const wrapRef = React.useRef<HTMLDivElement | null>(null);
    const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

    const rendererRef = React.useRef<CompatibleRenderer | null>(null);
    const sceneRef = React.useRef<THREE.Scene | null>(null);
    const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = React.useRef<OrbitControls | null>(null);
    const instancedRef = React.useRef<
        THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null
    >(null);
    const rafRef = React.useRef<number | null>(null);
    const [unsupported, setUnsupported] = React.useState(false);

    // FPS sampler refs
    const onFpsRef  = React.useRef<Props["onFpsAction"]>(onFpsAction);
    const lastTsRef = React.useRef<number>(0);
    const accMsRef  = React.useRef(0);
    const framesRef = React.useRef(0);
    const sampleMs  = 500;

    React.useEffect(() => { onFpsRef.current = onFpsAction; }, [onFpsAction]);

    // Init once
    React.useEffect(() => {
        const wrap = wrapRef.current!;
        const canvas = canvasRef.current!;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(background);
        sceneRef.current = scene;

        let ro: ResizeObserver | null = null;

        (async () => {
            const width = Math.max(1, Math.floor(wrap.clientWidth || wrap.getBoundingClientRect().width));
            const r = await createBestRendererOnCanvas(canvas, width, height);
            if (!r) {
                setUnsupported(true);
                return;
            }
            rendererRef.current = r;

            if (process.env.NODE_ENV !== "production") logRendererInfo(r);

            // Camera: Y extent is only 256, so a bit lower Y gives a nicer angle without distortion
            const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 20000);
            camera.position.set(1200, 450, 1200); // ⬅️ was 900; match the shorter vertical extent
            cameraRef.current = camera;

            const controls = new OrbitControls(camera, r.domElement);
            controls.enableDamping = true;
            controls.target.set(0, 0, 0);
            controlsRef.current = controls;

            // Helpers
            if (showGrid) {
                // XZ grid only (4096 size, 16 divisions → step 256)
                const grid = new THREE.GridHelper(4096, 16, 0x4b5563, 0x1f2937);
                grid.position.y = 0;
                scene.add(grid);
            }
            scene.add(new THREE.AxesHelper(400)); // shorter Y axis for the thinner box

            if (showBox) {
                const box = new THREE.Box3(
                    new THREE.Vector3(-HALF_XZ, -HALF_Y * yScale, -HALF_XZ),
                    new THREE.Vector3(+HALF_XZ, +HALF_Y * yScale, +HALF_XZ)
                );
                scene.add(new THREE.Box3Helper(box, 0x374151));
            }

            // Resize
            const measure = () => {
                const w = Math.max(1, Math.floor(wrap.clientWidth || wrap.getBoundingClientRect().width));
                r.setSize(w, height);
                camera.aspect = w / height;
                camera.updateProjectionMatrix();
            };
            requestAnimationFrame(measure);
            ro = new ResizeObserver(measure);
            ro.observe(wrap);

            // Loop + FPS
            const tick = (now: number) => {
                const rr = rendererRef.current, cc = cameraRef.current, sc = sceneRef.current, ctl = controlsRef.current;
                if (rr && cc && sc) {
                    ctl?.update();
                    rr.render(sc, cc);

                    if (lastTsRef.current === 0) lastTsRef.current = now;
                    framesRef.current += 1;
                    accMsRef.current += now - lastTsRef.current;
                    lastTsRef.current = now;
                    if (accMsRef.current >= sampleMs) {
                        const fps = Math.round((framesRef.current * 1000) / accMsRef.current);
                        onFpsRef.current?.(fps);
                        framesRef.current = 0;
                        accMsRef.current = 0;
                    }
                }
                rafRef.current = requestAnimationFrame(tick);
            };
            lastTsRef.current = performance.now();
            rafRef.current = requestAnimationFrame(tick);
        })();

        return () => {
            if (ro) ro.disconnect();
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            controlsRef.current?.dispose();

            if (instancedRef.current) {
                instancedRef.current.geometry.dispose();
                instancedRef.current.material.dispose();
            }
            rendererRef.current?.dispose();

            rendererRef.current = null;
            sceneRef.current = null;
            cameraRef.current = null;
            controlsRef.current = null;
            instancedRef.current = null;

            framesRef.current = 0;
            accMsRef.current = 0;
        };
         
    }, [yScale, background, height, showBox, showGrid]);

    // Plot/rebuild points when they change
    // Plot/rebuild points when they change
    React.useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;

        // Immutable snapshot so downstream work can't observe later mutations.
        const pts: ReadonlyArray<PointInput> = points.map(p =>
            "galactic" in p ? { ...p, galactic: { ...p.galactic } } : { ...p }
        );

        // Remove previous instanced mesh (dispose GPU resources)
        if (instancedRef.current) {
            scene.remove(instancedRef.current);
            instancedRef.current.geometry.dispose();
            instancedRef.current.material.dispose();
            instancedRef.current = null;
        }
        if (!pts.length) return;

        const geom = new THREE.SphereGeometry(10, 16, 16);
        const mat  = new THREE.MeshBasicMaterial({ color: 0xf59e0b, vertexColors: true });
        const mesh = new THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(
            geom,
            mat,
            pts.length
        );
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

        const dummy = new THREE.Object3D();

        // Use a plain for-loop to avoid extra closures flagged by the rule
        for (let i = 0; i < pts.length; i += 1) {
            const p = pts[i];
            const g = "hex12" in p ? galacticFromHex(p.hex12) : p.galactic;
            const x = g.X - HALF_XZ;
            const y = (g.Y - HALF_Y) * yScale; // keep Y unscaled by default unless overridden
            const z = g.Z - HALF_XZ;

            dummy.position.set(x, y, z);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);

            if (p.color) mesh.setColorAt(i, new THREE.Color(p.color));
        }

        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

        scene.add(mesh);
        instancedRef.current = mesh;
    }, [points, yScale]);


    if (unsupported) {
        return (
            <div className="flex items-center justify-center w-full" style={{ height }}>
                <div className="text-xs md:text-sm text-slate-300 bg-slate-800/60 border border-slate-700 rounded p-3">
                    3D map unavailable: your browser doesn’t support WebGPU/WebGL, or hardware acceleration is disabled.
                </div>
            </div>
        );
    }

    return (
        <div ref={wrapRef} style={{ width: "100%", height, position: "relative" }}>
            <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
        </div>
    );
}
