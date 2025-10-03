import * as THREE from "three";
import type { CompatibleRenderer, Layer, LayerContext, MapOptions } from "./types";
import { CameraRig } from "./CameraRig";

export class SceneEngine {
  private renderer: CompatibleRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private layers: Layer[] = [];
  private frame = 0 as number | 0;
  private yScale = 1;
  private rig = new CameraRig();
  private onFpsAction: ((fps: number) => void) | null = null;
  private fpsFrames = 0;
  private fpsLastTs = 0;
  private fpsAccMs = 0;
  private fpsSampleMs = 500;

  constructor() {}

  mount(_container: HTMLElement) {
    const container = _container;
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 460;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    container.appendChild(renderer.domElement);
    // Ensure canvas fills container like the legacy map
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 20000);
    camera.position.set(1200, 450, 1200);
    scene.add(camera);

    this.renderer = renderer as unknown as CompatibleRenderer;
    this.scene = scene;
    this.camera = camera;

    this.rig.attach(camera, renderer.domElement);
    this.rig.setZoomLimits(50, 12000);
  }

  setOptions(opts: Partial<MapOptions>) {
    if (opts.yScale != null) this.yScale = opts.yScale;
    this.layers.forEach((l) => l.setOptions?.(opts));
  }

  setLayers(layers: Layer[]) {
    this.layers = layers;
    const ctx = this.makeCtx();
    if (!ctx) return;
    this.layers.forEach((l) => l.mount(ctx));
  }

  start() {
    const tick = () => {
      this.update();
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  stop() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  resize(_w: number, _h: number) {
    if (!this.renderer || !this.camera) return;
    const w = Math.max(1, Math.floor(_w));
    const h = Math.max(1, Math.floor(_h));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.stop();
    this.layers.forEach((l) => l.dispose());
    this.layers = [];
  }

  private update() {
    const ctx = this.makeCtx();
    if (!ctx) return;
    this.layers.forEach((l) => l.update?.(ctx));
    this.rig.update();
    this.renderer!.render(this.scene!, this.camera!);

    // FPS sampling
    const now = performance.now();
    if (this.fpsLastTs === 0) this.fpsLastTs = now;
    this.fpsFrames += 1;
    this.fpsAccMs += now - this.fpsLastTs;
    this.fpsLastTs = now;
    if (this.onFpsAction && this.fpsAccMs >= this.fpsSampleMs) {
      const fps = Math.round((this.fpsFrames * 1000) / this.fpsAccMs);
      this.onFpsAction(fps);
      this.fpsFrames = 0;
      this.fpsAccMs = 0;
    }
  }

  private makeCtx(): LayerContext | null {
    if (!this.scene || !this.camera || !this.renderer) return null;
    return { scene: this.scene, camera: this.camera, renderer: this.renderer, yScale: this.yScale };
  }

  setZoomLimits(min: number, max: number) {
    this.rig.setZoomLimits(min, max);
  }

  setFpsCallback(cb: ((fps: number) => void) | null) {
    this.onFpsAction = cb;
    this.fpsFrames = 0;
    this.fpsAccMs = 0;
    this.fpsLastTs = 0;
  }

  getCamera(): THREE.PerspectiveCamera | null {
    return this.camera;
  }

  getRendererDomElement(): HTMLCanvasElement | null {
    return this.renderer?.domElement ?? null;
  }
}
