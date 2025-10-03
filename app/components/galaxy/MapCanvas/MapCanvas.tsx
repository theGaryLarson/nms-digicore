"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { Dataset, RegionDef } from "@/app/components/galaxy/data/schema";
import type { MapOptions } from "@/app/components/galaxy/engine/types";
import { SceneEngine } from "@/app/components/galaxy/engine/SceneEngine";
import { GridLayer } from "@/app/components/galaxy/engine/Layers/GridLayer";
import { BoxLayer } from "@/app/components/galaxy/engine/Layers/BoxLayer";
import { useResizeObserverRef } from "@/app/components/galaxy/MapCanvas/useResizeObserver";
import { PointsLayer } from "@/app/components/galaxy/engine/Layers/PointsLayer";
import { parsePortalHex, portalPartsToGalactic } from "@/lib/util/coords";
import { Color } from "three";

export type MapCanvasHandle = {
  setDataset(ds: Dataset): void;
  setRegions(regions: RegionDef[]): void;
  highlightRegion(id: string | null): void;
  setOptions(opts: Partial<MapOptions>): void;
  dispose(): void;
};

type PointInput =
  | { id?: string; hex12: string; color?: string }
  | { id?: string; galactic: { X: number; Y: number; Z: number }; color?: string };

type Props = {
  height?: number;
  points?: PointInput[];
  yScale?: number;
  onFpsAction?: (fps: number) => void;
  onStarClick?: (id: string) => void;
};

const MapCanvas = forwardRef<MapCanvasHandle, Props>(function MapCanvas(
  { height = 460, points = [], yScale = 1, onFpsAction, onStarClick },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SceneEngine | null>(null);
  const pointsLayerRef = useRef<PointsLayer | null>(null);

  useImperativeHandle(ref, () => ({
    setDataset: () => {},
    setRegions: () => {},
    highlightRegion: () => {},
    setOptions: (opts) => engineRef.current?.setOptions(opts),
    dispose: () => engineRef.current?.dispose(),
  }), []);

  useEffect(() => {
    const containerEl = containerRef.current;
    if (!containerEl) return;
    const engine = new SceneEngine();
    engineRef.current = engine;
    engine.mount(containerEl);
    const pts = new PointsLayer();
    pointsLayerRef.current = pts;
    engine.setLayers([new GridLayer(), new BoxLayer(), pts]);
    engine.setZoomLimits(50, 12000);
    engine.start();
    const handleClick = (ev: MouseEvent) => {
      if (!onStarClick) return;
      const cam = engine.getCamera();
      const dom = engine.getRendererDomElement();
      if (!cam || !dom) return;
      const idx = pointsLayerRef.current?.pick(ev.clientX, ev.clientY, cam, dom) ?? null;
      if (idx != null) {
        const id = pointsLayerRef.current?.getIdAt(idx);
        if (id) onStarClick(id);
      }
    };
    containerEl.addEventListener("click", handleClick);
    return () => {
      engine.dispose();
      engineRef.current = null;
      pointsLayerRef.current = null;
      containerEl.removeEventListener("click", handleClick);
      if (containerEl) {
        const canvas = containerEl.querySelector("canvas");
        if (canvas) canvas.remove();
      }
    };
  }, [onStarClick]);

  // Update FPS callback when prop changes
  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.setFpsCallback(onFpsAction ?? null);
  }, [onFpsAction]);

  useResizeObserverRef(containerRef, (rect) => {
    engineRef.current?.resize(rect.width, rect.height);
  });

  // Push points to layer as world positions
  useEffect(() => {
    const layer = pointsLayerRef.current;
    if (!layer) return;
    if (!points.length) {
      layer.setData({ positions: new Float32Array(0) });
      return;
    }
    const positions = new Float32Array(points.length * 3);
    const colors = new Uint8Array(points.length * 3);
    const ids: string[] = new Array(points.length);
    for (let i = 0; i < points.length; i++) {
      const p = points[i]!;
      const g = ("hex12" in p) ? portalPartsToGalactic(parsePortalHex(p.hex12)) : p.galactic;
      const x = g.X - 2048;
      const y = (g.Y - 128) * yScale;
      const z = g.Z - 2048;
      const ix = i * 3;
      positions[ix] = x; positions[ix + 1] = y; positions[ix + 2] = z;
      const c = new Color(p.color ?? "#f59e0b");
      colors[ix] = Math.round(c.r * 255);
      colors[ix + 1] = Math.round(c.g * 255);
      colors[ix + 2] = Math.round(c.b * 255);
      const Xh = g.X.toString(16).toUpperCase().padStart(4, "0");
      const Yh = g.Y.toString(16).toUpperCase().padStart(4, "0");
      const Zh = g.Z.toString(16).toUpperCase().padStart(4, "0");
      ids[i] = `${Xh}:${Yh}:${Zh}`;
    }
    layer.setData({ positions, colors, ids });
  }, [points, yScale]);

  return (
    <div
      ref={containerRef}
      style={{ height, width: "100%", position: "relative" }}
      aria-label="Galaxy Map Canvas"
    />
  );
});

export default MapCanvas;
