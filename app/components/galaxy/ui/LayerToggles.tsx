"use client";
type Options = {
  showGrid?: boolean;
  showBox?: boolean;
  showRegions?: boolean;
  showLabels?: boolean;
};

type Props = {
  value?: Options;
  onChange?: (opts: Options) => void;
};

export default function LayerToggles({ value, onChange }: Props) {
  const v = {
    showGrid: value?.showGrid ?? true,
    showBox: value?.showBox ?? true,
    showRegions: value?.showRegions ?? false,
    showLabels: value?.showLabels ?? true,
  };
  const upd = (k: keyof Options, val: boolean) => onChange?.({ ...v, [k]: val });
  return (
    <div className="flex flex-wrap gap-3">
      <label className="inline-flex items-center gap-2">
        <input type="checkbox" checked={v.showGrid} onChange={(e) => upd("showGrid", e.currentTarget.checked)} />
        Grid
      </label>
      <label className="inline-flex items-center gap-2">
        <input type="checkbox" checked={v.showBox} onChange={(e) => upd("showBox", e.currentTarget.checked)} />
        Box
      </label>
      <label className="inline-flex items-center gap-2">
        <input type="checkbox" checked={v.showRegions} onChange={(e) => upd("showRegions", e.currentTarget.checked)} />
        Regions
      </label>
      <label className="inline-flex items-center gap-2">
        <input type="checkbox" checked={v.showLabels} onChange={(e) => upd("showLabels", e.currentTarget.checked)} />
        Labels
      </label>
    </div>
  );
}

