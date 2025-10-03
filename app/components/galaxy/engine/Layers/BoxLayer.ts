import type { Layer, LayerContext } from "@/app/components/galaxy/engine/types";
import * as THREE from "three";

export class BoxLayer implements Layer<void, unknown> {
  private helper: THREE.Box3Helper | null = null;

  mount(ctx: LayerContext) {
    const box = new THREE.Box3(
      new THREE.Vector3(-2048, -128, -2048),
      new THREE.Vector3(2048, 128, 2048),
    );
    this.helper = new THREE.Box3Helper(box, 0x374151);
    ctx.scene.add(this.helper);
  }

  dispose() {
    if (this.helper && this.helper.parent) this.helper.parent.remove(this.helper);
    this.helper = null;
  }
}
