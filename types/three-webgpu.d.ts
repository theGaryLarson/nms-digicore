declare module "three/examples/jsm/renderers/WebGPURenderer.js" {
    import type { Camera, Scene, WebGLRenderer } from "three";

    // Minimal surface we actually use
    export class WebGPURenderer extends WebGLRenderer {
        init(): Promise<void>;
        render(scene: Scene, camera: Camera): void;
        dispose(): void;
    }
}
