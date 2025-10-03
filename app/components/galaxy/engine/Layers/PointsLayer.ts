import type { Layer, LayerContext } from "@/app/components/galaxy/engine/types";
import * as THREE from "three";

type Data = { positions: Float32Array; colors?: Float32Array | Uint8Array; ids?: string[] };

export class PointsLayer implements Layer<Data, { picking?: boolean }> {
  private mesh: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> | null = null;
  private ctx: LayerContext | null = null;
  private ids: string[] = [];
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  mount(ctx: LayerContext) {
    this.ctx = ctx;
  }

  setData(data: Data) {
    const ctx = this.ctx;
    if (!ctx) return;
    const count = Math.floor(data.positions.length / 3);

    if (this.mesh) {
      ctx.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
      this.mesh = null;
    }
    this.ids = data.ids ?? [];
    if (count <= 0) return;

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(data.positions, 3));

    if (data.colors) {
      // Convert to linear float colors for vibrant additive points
      const colorsF32 = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        let r: number, g: number, b: number;
        if (data.colors instanceof Uint8Array) {
          r = data.colors[ix] / 255;
          g = data.colors[ix + 1] / 255;
          b = data.colors[ix + 2] / 255;
        } else {
          r = data.colors[ix];
          g = data.colors[ix + 1];
          b = data.colors[ix + 2];
        }
        const c = new THREE.Color().setRGB(r, g, b).convertSRGBToLinear();
        colorsF32[ix] = c.r; colorsF32[ix + 1] = c.g; colorsF32[ix + 2] = c.b;
      }
      geom.setAttribute("color", new THREE.Float32BufferAttribute(colorsF32, 3));
    }

    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 2.0,
      sizeAttenuation: false, // constant screen size -> "points of light"
      vertexColors: !!data.colors,
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      map: this.makePointTexture(),
      alphaTest: 0.15,
    });

    const mesh = new THREE.Points(geom, mat);
    ctx.scene.add(mesh);
    this.mesh = mesh;
  }

  update(_ctx: LayerContext) {}

  setOptions(_opts: { picking?: boolean }) {}

  dispose() {
    if (this.mesh && this.mesh.parent) this.mesh.parent.remove(this.mesh);
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
    }
    this.mesh = null;
    this.ctx = null;
    this.ids = [];
  }

  getIdAt(index: number): string | undefined {
    return this.ids[index];
  }

  pick(clientX: number, clientY: number, camera: THREE.PerspectiveCamera, dom: HTMLElement): number | null {
    if (!this.mesh) return null;
    const rect = dom.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
    this.ray.setFromCamera(this.ndc, camera);
    if (this.ray.params.Points) this.ray.params.Points.threshold = 20;
    const hits = this.ray.intersectObject(this.mesh, false);
    if (hits.length === 0) return null;
    return hits[0].index ?? null;
  }

  private makePointTexture(): THREE.Texture {
    const size = 64;
    const cnv = document.createElement("canvas");
    cnv.width = cnv.height = size;
    const ctx2d = cnv.getContext("2d")!;
    const grd = ctx2d.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    grd.addColorStop(0, "rgba(255,255,255,1.0)");
    grd.addColorStop(0.4, "rgba(255,255,255,0.35)");
    grd.addColorStop(1, "rgba(255,255,255,0.0)");
    ctx2d.fillStyle = grd;
    ctx2d.fillRect(0,0,size,size);
    const tex = new THREE.CanvasTexture(cnv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
}
