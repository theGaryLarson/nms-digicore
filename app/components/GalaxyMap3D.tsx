"use client";

import * as React from "react";
import * as THREE from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import {parsePortalHex, portalPartsToGalactic, PortalParts} from "@/lib/util/coords";

/**
 * World scaling:
 * - Game galactic ranges: X/Z = 0..4095, Y = 0..255 (signal-booster/corner origin).
 * - We center the galaxy at (0,0,0) by subtracting (2048,128,2048).
 * - To keep proportions visually cubic, we multiply Y by 16 (since 4096/256 = 16).
 */
const HALF_XZ = 2048;
const HALF_Y = 128;
const Y_STRETCH = 16; // make the box visually “cubic”

type PointInput =
    | { id?: string; hex12: string; color?: string }
    | { id?: string; galactic: { X: number; Y: number; Z: number }; color?: string };

type Props = {
    height?: number;
    points?: PointInput[];
    background?: number;   // hex color
    showGrid?: boolean;
    showBox?: boolean;
};

function galacticFromHex(hex12: string) {
    // parsePortalHex expects portal (center-origin) parts; portalPartsToGalactic returns corner-origin (SB) coords.
    const parts: PortalParts = parsePortalHex(hex12);
    return portalPartsToGalactic(parts);
}

function toWorldXYZ(g: { X: number; Y: number; Z: number }) {
    // Convert galactic corner-origin -> centered world coords
    const x = g.X - HALF_XZ;
    const y = (g.Y - HALF_Y) * Y_STRETCH;
    const z = g.Z - HALF_XZ;
    return new THREE.Vector3(x, y, z);
}

export default function GalaxyMap3D({
                                        height = 460,
                                        points = [],
                                        background = 0x0b1220,
                                        showGrid = true,
                                        showBox = true,
                                    }: Props) {
    const containerRef = React.useRef<HTMLDivElement | null>(null);
    const rafRef = React.useRef<number | null>(null);
    const rendererRef = React.useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = React.useRef<THREE.Scene | null>(null);
    const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = React.useRef<OrbitControls | null>(null);
    const instancedRef = React.useRef<
        THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null
    >(null);

    // init once
    React.useEffect(() => {
        const container = containerRef.current!;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(background);

        const renderer = new THREE.WebGLRenderer({antialias: true, alpha: false});
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(container.clientWidth, height);
        container.appendChild(renderer.domElement);

        const camera = new THREE.PerspectiveCamera(55, container.clientWidth / height, 0.1, 20000);
        camera.position.set(1200, 900, 1200);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.target.set(0, 0, 0);

        // Helpers: grid (XZ) + axes + bounding box
        if (showGrid) {
            const grid = new THREE.GridHelper(4096, 16, 0x4b5563, 0x1f2937); // lines every 256 (4096/16)
            grid.position.y = 0;
            scene.add(grid);
        }
        const axes = new THREE.AxesHelper(800);
        // X:red (east/west), Y:green (up/down), Z:blue (north/south)
        scene.add(axes);

        if (showBox) {
            const box = new THREE.Box3(
                new THREE.Vector3(-HALF_XZ, -HALF_Y * Y_STRETCH, -HALF_XZ),
                new THREE.Vector3(+HALF_XZ, +HALF_Y * Y_STRETCH, +HALF_XZ)
            );
            const boxHelper = new THREE.Box3Helper(box, 0x374151);
            scene.add(boxHelper);
        }

        sceneRef.current = scene;
        rendererRef.current = renderer;
        cameraRef.current = camera;
        controlsRef.current = controls;

        // resize
        const ro = new ResizeObserver(() => {
            if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
            const w = containerRef.current.clientWidth;
            const h = height;
            rendererRef.current.setSize(w, h);
            cameraRef.current.aspect = w / h;
            cameraRef.current.updateProjectionMatrix();
        });
        ro.observe(container);

        // animation loop
        const tick = () => {
            controls.update();
            renderer.render(scene, camera);
            rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);

        return () => {
            ro.disconnect();
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            controls.dispose();
            renderer.dispose();
            container.removeChild(renderer.domElement);
            // Dispose instanced mesh if present
            if (instancedRef.current) {
                instancedRef.current.geometry.dispose();
                (instancedRef.current.material as THREE.Material).dispose();
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // plot points (rebuild instanced mesh when points change)
    React.useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;

        // Remove any old instanced mesh
        if (instancedRef.current) {
            scene.remove(instancedRef.current);
            instancedRef.current.geometry.dispose();
            (instancedRef.current.material as THREE.Material).dispose();
            instancedRef.current = null;
        }

        if (!points.length) return;

        const count = points.length;
        const geom = new THREE.SphereGeometry(10, 16, 16);
        const mat  = new THREE.MeshBasicMaterial({ color: 0xf59e0b, vertexColors: true });
        const mesh = new THREE.InstancedMesh<
            THREE.BufferGeometry,
            THREE.MeshBasicMaterial
        >(geom, mat, count);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

        const dummy = new THREE.Object3D();

        points.forEach((p, i) => {
            let g;
            if ("hex12" in p) g = galacticFromHex(p.hex12);
            else g = p.galactic;

            const v = toWorldXYZ(g);
            dummy.position.set(v.x, v.y, v.z);
            dummy.updateMatrix();

            if (p.color) {
                const c = new THREE.Color(p.color);
                mesh.setColorAt(i, c);
                if (!Array.isArray(mesh.material)) {
                    (mesh.material as THREE.MeshBasicMaterial).vertexColors = true;
                }
            }

            mesh.setMatrixAt(i, dummy.matrix);
        });

        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) {
            mesh.instanceColor.needsUpdate = true;
        }
        scene.add(mesh);
        instancedRef.current = mesh;
    }, [points]);

    return <div ref={containerRef} style={{width: "100%", height}}/>;
}
