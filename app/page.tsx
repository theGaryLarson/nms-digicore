"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

/**
 * This file is a standalone Next.js App Router page (app/page.tsx).
 * Fixes: previous error `Missing semicolon (6:19)` was caused by non-TSX content
 * being placed in the same file and/or a mismatched closing token. This file
 * contains **only valid TSX**, with all statements properly terminated.
 */

// --- Data --------------------------------------------------------------
const HEX_DIGITS = [
  { d: "0", label: "Sunset" },
  { d: "1", label: "Bird" },
  { d: "2", label: "Face" },
  { d: "3", label: "Diplo" },
  { d: "4", label: "Balloon" },
  { d: "5", label: "Boat" },
  { d: "6", label: "Bug" },
  { d: "7", label: "Dragonfly" },
  { d: "8", label: "Spiral" },
  { d: "9", label: "Hex" },
  { d: "A", label: "Whale" },
  { d: "B", label: "Ship" },
  { d: "C", label: "Tree" },
  { d: "D", label: "Rocket" },
  { d: "E", label: "Tent" },
  { d: "F", label: "Triforce" },
] as const;

// Sprite configuration — provide a 4x4 sheet (0..F) built from the two glyph columns
const SPRITE_URL = "/glyph-sprite.png"; // replace with your sprite path or data URI
const SPRITE_COLS = 4; // 4x4 grid

const MAX_GLYPHS = 12; // P SSS YY ZZZ XXX

// --- Utils --------------------------------------------------------------
function hexToDec(hex: string): number {
  if (!hex) return 0;
  return parseInt(hex, 16);
}

function cx(...c: Array<string | false | null | undefined>): string {
  return c.filter(Boolean).join(" ");
}

function spriteStyle(index: number): React.CSSProperties {
  // assumes a square 4x4 sprite, ordered 0..F left→right, top→bottom
  const row = Math.floor(index / SPRITE_COLS);
  const col = index % SPRITE_COLS;
  const posX = (col / (SPRITE_COLS - 1)) * 100;
  const posY = (row / (SPRITE_COLS - 1)) * 100;
  return {
    backgroundImage: `url(${SPRITE_URL})`,
    backgroundRepeat: "no-repeat",
    backgroundSize: `${SPRITE_COLS * 100}% ${SPRITE_COLS * 100}%`,
    backgroundPosition: `${posX}% ${posY}%`,
  };
}

// Purple system IDs as per Worlds Part II (SSI 0x3E8–0x429)
function isPurpleSystem(sssHex?: string): boolean {
  if (!sssHex || sssHex.length === 0) return false;
  const dec = parseInt(sssHex, 16);
  return dec >= 0x3e8 && dec <= 0x429; // inclusive
}

// Pure function so we can test grouping deterministically
function computeGroups(hex: string) {
  const all = (hex + "".padEnd(MAX_GLYPHS - hex.length, " ")).slice(0, MAX_GLYPHS);
  return {
    P: all.slice(0, 1).trim(),
    SSS: all.slice(1, 4).trim(),
    YY: all.slice(4, 6).trim(),
    ZZZ: all.slice(6, 9).trim(),
    XXX: all.slice(9, 12).trim(),
  } as const;
}

// --- Presentational subcomponent --------------------------------------
function InfoCard({ title, value, dec, badge }: { title: string; value?: string; dec?: number | false; badge?: string }) {
  return (
      <div className="rounded-lg bg-slate-800/60 border border-slate-700 p-2">
        <div className="text-[10px] uppercase tracking-wide text-slate-400">{title}</div>
        <div className="flex items-end gap-2">
          <div className="font-mono text-lg">{value}</div>
          {dec !== undefined && dec !== null && value && (
              <div className="text-xs text-slate-400">(dec {dec})</div>
          )}
        </div>
        {badge && (
            <div className="mt-1 inline-flex items-center px-2 py-[2px] rounded bg-fuchsia-900/40 border border-fuchsia-700 text-[10px] text-fuchsia-200">{badge}</div>
        )}
      </div>
  );
}

// --- Main component -----------------------------------------------------
export default function Page() {
  const [glyphs, setGlyphs] = useState<string[]>([]); // array of hex chars
  const [muted, setMuted] = useState(false);
  const [useSprites, setUseSprites] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const groups = useMemo(() => computeGroups(glyphs.join("")), [glyphs]);
  const hexString = useMemo(() => glyphs.join("").padEnd(MAX_GLYPHS, "_"), [glyphs]);

  function playClick(): void {
    if (muted) return;
    if (typeof window === "undefined") return; // SSR guard
    if (!audioCtxRef.current) {
      const Ctx = (window).AudioContext || (window).webkitAudioContext;
      audioCtxRef.current = new Ctx();
    }
    const ctx = audioCtxRef.current!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = 880; // clicky blip
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      osc.disconnect();
      gain.disconnect();
    }, 75);
  }

  function onPress(d: string): void {
    if (glyphs.length >= MAX_GLYPHS) return;
    playClick();
    setGlyphs((g) => [...g, d]);
  }
  function onBackspace(): void { playClick(); setGlyphs((g) => g.slice(0, -1)); }
  function onClear(): void { playClick(); setGlyphs([]); }

  // --- Dev sanity tests (console) --------------------------------------
  useEffect(() => {
    try {
      // Existing tests
      console.assert(hexToDec("A") === 10, "hexToDec A -> 10");
      console.assert(hexToDec("0") === 0, "hexToDec 0 -> 0");
      console.assert(isPurpleSystem("3E8") === true, "purple lower bound");
      console.assert(isPurpleSystem("429") === true, "purple upper bound");
      console.assert(isPurpleSystem("3E7") === false, "below purple range");
      console.assert(isPurpleSystem("42A") === false, "above purple range");

      // Added tests
      const g1 = computeGroups("0123456789AB");
      console.assert(g1.P === "0" && g1.SSS === "123" && g1.YY === "45" && g1.ZZZ === "678" && g1.XXX === "9AB", "grouping 0123456789AB");
      const g2 = computeGroups("F");
      console.assert(g2.P === "F" && g2.SSS === "" && g2.YY === "" && g2.ZZZ === "" && g2.XXX === "", "grouping single char F");
      console.assert("ABC".padEnd(5, "_") === "ABC__", "padEnd sanity");
      console.assert(!isPurpleSystem(undefined), "purple undefined false");
      // New: ensure spriteStyle returns positional properties
      const s = spriteStyle(5);
      console.assert(typeof s.backgroundPosition === "string", "spriteStyle bg position string");
    } catch {}
  }, []);

  return (
      <div className="min-h-screen w-full text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-[760px] grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Display */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 shadow-lg">
            <div className="text-xs tracking-wide text-slate-400 mb-1">PORTAL ADDRESS (GLYPHS → HEX)</div>
            <div className="font-mono text-2xl md:text-3xl bg-black/40 rounded-lg p-3 select-all">
              {hexString.slice(0, 1)}
              <span className="opacity-50"> </span>
              {hexString.slice(1, 4)}
              <span className="opacity-50"> </span>
              {hexString.slice(4, 6)}
              <span className="opacity-50"> </span>
              {hexString.slice(6, 9)}
              <span className="opacity-50"> </span>
              {hexString.slice(9, 12)}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <InfoCard title="Planet (P)" value={groups.P || "—"} dec={groups.P ? hexToDec(groups.P) : undefined} />
              <InfoCard title="System (SSS)" value={groups.SSS || "—"} dec={groups.SSS ? hexToDec(groups.SSS) : undefined} badge={isPurpleSystem(groups.SSS) ? "Purple system" : undefined} />
              <InfoCard title="Up/Down (YY)" value={groups.YY || "—"} dec={groups.YY ? hexToDec(groups.YY) : undefined} />
              <InfoCard title="North/South (ZZZ)" value={groups.ZZZ || "—"} dec={groups.ZZZ ? hexToDec(groups.ZZZ) : undefined} />
              <InfoCard title="East/West (XXX)" value={groups.XXX || "—"} dec={groups.XXX ? hexToDec(groups.XXX) : undefined} />
            </div>

            {isPurpleSystem(groups.SSS) && (
                <div className="mt-3 text-xs text-fuchsia-300 bg-fuchsia-900/30 border border-fuchsia-700 rounded-lg p-2">
                  Purple star system detected. In Worlds Part II & later, these use system indexes 0x3E8–0x429. Some require story unlocks to travel via portal.
                </div>
            )}

            <div className="mt-3 flex items-center gap-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={muted} onChange={(e) => setMuted(e.target.checked)} />Mute clicks</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={useSprites} onChange={(e) => setUseSprites(e.target.checked)} />Show glyph icons</label>
              <div className="ml-auto flex gap-2">
                <button onClick={onBackspace} className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700">⌫</button>
                <button onClick={onClear} className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700">Reset</button>
              </div>
            </div>
          </div>

          {/* Keypad */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 shadow-lg">
            <div className="text-xs tracking-wide text-slate-400 mb-2">GLYPH KEYPAD</div>
            <div className="grid grid-cols-4 gap-2">
              {HEX_DIGITS.map(({ d, label }, idx) => (
                  <button
                      key={d}
                      onClick={() => onPress(d)}
                      className={cx("relative aspect-square rounded-xl border border-slate-800 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 active:translate-y-[1px] transition-all flex items-center justify-center overflow-hidden")}
                      title={`${label} — ${d}`}
                  >
                    {/* Top label */}
                    <div className="absolute top-1 left-1 right-1 text-[10px] uppercase tracking-wider text-slate-400 text-center pointer-events-none">{label}</div>
                    {/* Center icon / fallback */}
                    {useSprites ? (
                        <div className="w-[64%] h-[64%] rounded-md" style={spriteStyle(idx)} />
                    ) : (
                        <div className="w-[64%] h-[64%] rounded-md border border-slate-700/40" />
                    )}
                    {/* Bottom-right hex digit */}
                    <div className="absolute bottom-1 right-1 text-xs font-mono text-slate-300/90">{d}</div>
                  </button>
              ))}
            </div>

            <div className="mt-3 text-xs text-slate-400">
              Tip: Input order is <span className="font-mono">P SSS YY ZZZ XXX</span> (Planet • System • Height • North/South • East/West).
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="fixed bottom-2 text-[10px] text-slate-400 opacity-80">
          Compact calculator UI • Clicks blip locally (no assets) • Paste/export the 12‑digit HEX above.
        </div>
      </div>
  );
}
