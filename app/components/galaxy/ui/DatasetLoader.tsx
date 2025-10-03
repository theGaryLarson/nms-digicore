"use client";
import { useCallback } from "react";
import type { Dataset } from "@/app/components/galaxy/data/schema";

type Props = {
  onLoad?: (ds: Dataset) => void;
};

export default function DatasetLoader({ onLoad }: Props) {
  const handleFile = useCallback(async (f: File) => {
    try {
      const text = await f.text();
      const { parseJsonPoints } = await import("@/app/components/galaxy/data/loaders");
      onLoad?.(parseJsonPoints(text));
    } catch {
      onLoad?.({ points: [] });
    }
  }, [onLoad]);

  return (
    <label className="inline-flex items-center gap-2 cursor-pointer">
      <input
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          if (f) handleFile(f);
        }}
      />
      <span className="underline">Load Dataset JSON</span>
    </label>
  );
}

