"use client";
import { useEffect, useRef, useState } from "react";

export function useFpsMeter(sampleMs = 500) {
  const [fps, setFps] = useState(0);
  const frames = useRef(0);
  const lastTick = useRef(0);
  const lastSample = useRef(0);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      frames.current += 1;
      if (lastTick.current === 0) lastTick.current = now;
      if (lastSample.current === 0) lastSample.current = now;
      if (now - lastSample.current >= sampleMs) {
        const dt = now - lastTick.current;
        const f = frames.current / (dt / 1000);
        setFps(Math.round(f));
        frames.current = 0;
        lastTick.current = now;
        lastSample.current = now;
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [sampleMs]);

  return fps;
}
