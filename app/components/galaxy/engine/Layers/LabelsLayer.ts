import type { Layer, LayerContext } from "@/app/components/galaxy/engine/types";

export class LabelsLayer implements Layer<void, { enabled?: boolean }> {
  mount(_ctx: LayerContext) {}
  setOptions(_opts: { enabled?: boolean }) {}
  dispose() {}
}

