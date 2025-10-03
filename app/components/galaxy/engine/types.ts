import type * as THREE from "three";

export type CompatibleRenderer = THREE.WebGLRenderer; // placeholder

export interface LayerContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: CompatibleRenderer;
  yScale: number;
}

export interface Layer<Data = unknown, Options = unknown> {
  mount(ctx: LayerContext): void;
  update?(ctx: LayerContext): void;
  setData?(data: Data): void;
  setOptions?(opts: Partial<Options>): void;
  dispose(): void;
}

export interface MapOptions {
  showGrid?: boolean;
  showBox?: boolean;
  yScale?: number; // 1 by default, no vertical stretch
}

