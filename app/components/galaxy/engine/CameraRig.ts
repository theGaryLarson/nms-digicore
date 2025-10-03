import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type ZoomLimits = { min: number; max: number };

export class CameraRig {
  private limits: ZoomLimits = { min: 50, max: 12000 };
  private controls: OrbitControls | null = null;
  private camera: THREE.PerspectiveCamera | null = null;

  attach(camera: THREE.PerspectiveCamera, domElement: HTMLCanvasElement) {
    this.camera = camera;
    this.controls?.dispose();
    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.minDistance = this.limits.min;
    this.controls.maxDistance = this.limits.max;
    this.controls.target.set(0, 0, 0);
  }

  update() {
    this.controls?.update();
  }

  setTarget(x: number, y: number, z: number) {
    if (!this.controls) return;
    this.controls.target.set(x, y, z);
  }

  setZoomLimits(min: number, max: number) {
    this.limits = { min, max };
    if (this.controls) {
      this.controls.minDistance = min;
      this.controls.maxDistance = max;
    }
  }

  getZoomLimits() {
    return this.limits;
  }

  dispose() {
    this.controls?.dispose();
    this.controls = null;
    this.camera = null;
  }
}
