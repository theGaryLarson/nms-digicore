import type { Layer, LayerContext } from "@/app/components/galaxy/engine/types";
import * as THREE from "three";

export class GridLayer implements Layer<void, { step?: number }> {
  private grid: THREE.GridHelper | null = null;

  mount(ctx: LayerContext) {
    this.grid = new THREE.GridHelper(4096, 16, 0x334155, 0x334155);
    this.grid.position.y = 0;
    (this.grid.material as THREE.Material).depthWrite = false;
    ctx.scene.add(this.grid);
  }

  setOptions(_opts: { step?: number }) {}

  dispose() {
    if (this.grid && this.grid.parent) this.grid.parent.remove(this.grid);
    this.grid = null;
  }
}
