import type { Layer, LayerContext } from "@/app/components/galaxy/engine/types";

export class RegionsLayer implements Layer<{ id: string }[], { highlight?: string | null }> {
  mount(_ctx: LayerContext) {}
  setData(_data: { id: string }[]) {}
  setOptions(_opts: { highlight?: string | null }) {}
  dispose() {}
}

