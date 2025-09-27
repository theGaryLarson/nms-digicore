"use client";

import React, { useEffect, useRef, useState } from "react";
import { computeGlyphOffset, computeGroups, cx, HEX_DIGITS, hexToDec, isPurpleSystem, MAX_GLYPHS } from "@/lib/util/helpers";
import InfoCard from "@/app/components/InfoCard";
import {createAudioCtx, decodeAudio, MECH_BASENAMES, MECH_EXTS, SoundMode} from "@/lib/util/audio";


// --- Sound plumbing -----------------------------------------------------

export default function Page() {
  const [glyphs, setGlyphs] = useState<string[]>([]); // array of hex chars
  const [muted, setMuted] = useState(false);
  const [useGlyphFont, setUseGlyphFont] = useState(true);
  const [soundMode, setSoundMode] = useState<SoundMode>("mech");

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const mechBuffersRef = useRef<AudioBuffer[]>([]);
  const [volume, setVolume] = useState(0.85); // master volume 0..1

  const groups = computeGroups(glyphs.join(""));
  const hexString = glyphs.join("").padEnd(MAX_GLYPHS, "_");

  // Lazy-load mechanical samples after first user interaction (reduces cold-start work)
  const ensureAudioReady = async () => {
    if (typeof window === "undefined") return;
    if (!audioCtxRef.current) audioCtxRef.current = createAudioCtx();
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") { try { await ctx.resume(); } catch {} }

    // Create a single master gain and connect to destination
    if (!masterGainRef.current) {
      const mg = ctx.createGain();
      mg.gain.value = volume;
      mg.connect(ctx.destination);
      masterGainRef.current = mg;
    }

    if (!mechBuffersRef.current.length) {
      const buffs: AudioBuffer[] = [];
      for (const base of MECH_BASENAMES) {
        let decoded: AudioBuffer | null = null;
        for (const ext of MECH_EXTS) {
          try {
            const url = `/audio/keyboard/mech/${base}.${ext}`;
            const res = await fetch(url);
            if (!res.ok) continue;
            const ab = await res.arrayBuffer();
            decoded = await decodeAudio(ctx, ab);
            break; // first format that decodes wins
          } catch {}
        }
        if (decoded) buffs.push(decoded);
      }
      mechBuffersRef.current = buffs;
    }
  };

  function playBeep() {
    if (!audioCtxRef.current) audioCtxRef.current = createAudioCtx();
    const ctx = audioCtxRef.current!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = 880; // clicky blip
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(masterGainRef.current ?? ctx.destination);
    osc.start();
    setTimeout(() => { osc.stop(); osc.disconnect(); gain.disconnect(); }, 75);
  }

  function playMech() {
    const ctx = audioCtxRef.current!;
    const bufs = mechBuffersRef.current;
    if (!bufs.length) { playBeep(); return; }
    const idx = (Math.random() * bufs.length) | 0;
    const src = ctx.createBufferSource();
    src.buffer = bufs[idx];
    src.playbackRate.value = 0.97 + Math.random() * 0.06; // ±3% pitch var

    const gain = ctx.createGain();
    gain.gain.value = 0.4 + Math.random() * 0.2; // slight loudness var

    const hpf = ctx.createBiquadFilter();
    hpf.type = "highpass";
    hpf.frequency.value = 200;

    const panner = (ctx).createStereoPanner() as StereoPannerNode;
    if (panner) panner.pan.value = (Math.random() * 0.4 - 0.2);

    src.connect(hpf);
    if (panner) { hpf.connect(panner); panner.connect(gain); } else { hpf.connect(gain); }
    gain.connect(masterGainRef.current ?? ctx.destination);

    const now = ctx.currentTime;
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    src.start();
  }

 async function playClick(): Promise<void> {
    if (muted) return;
    await ensureAudioReady();
    if (!audioCtxRef.current) return;
    if (soundMode === "mech") { playMech(); } else { playBeep(); }
  }

  function onPress(d: string): void { if (glyphs.length < MAX_GLYPHS) { playClick(); setGlyphs((g) => [...g, d]); } }
  function onBackspace(): void { playClick(); setGlyphs((g) => g.slice(0, -1)); }
  function onClear(): void { playClick(); setGlyphs([]); }

  // --- Dev sanity tests (console) --------------------------------------
  useEffect(() => {
    try {
      // Existing tests (from utils)
      console.assert(hexToDec("A") === 10, "hexToDec A -> 10");
      console.assert(hexToDec("0") === 0, "hexToDec 0 -> 0");
      console.assert(isPurpleSystem("3E8"), "purple lower bound");
      console.assert(isPurpleSystem("429"), "purple upper bound");
      console.assert(!isPurpleSystem("3E7"), "below purple range");
      console.assert(!isPurpleSystem("42A"), "above purple range");

      // Grouping tests
      const g1 = computeGroups("0123456789AB");
      console.assert(g1.P === "0" && g1.SSS === "123" && g1.YY === "45" && g1.ZZZ === "678" && g1.XXX === "9AB", "grouping 0123456789AB");
      const g2 = computeGroups("F");
      console.assert(g2.P === "F" && g2.SSS === "" && g2.YY === "" && g2.ZZZ === "" && g2.XXX === "", "grouping single char F");
      const g0 = computeGroups("");
      console.assert(g0.P === "" && g0.SSS === "" && g0.YY === "" && g0.ZZZ === "" && g0.XXX === "", "grouping empty");

      // Offset helper sanity
      const off0 = computeGlyphOffset(0);
      console.assert(off0.row === 0 && off0.col === 0 && off0.posX === 0 && off0.posY === 0, "offset origin");
      const off5 = computeGlyphOffset(5);
      console.assert(off5.row === 1 && off5.col === 1 && off5.posX > 0 && off5.posY > 0, "offset center");

      // Mech filenames generation sanity
      console.assert(HEX_DIGITS.length === 16 && MAX_GLYPHS === 12, "util constants");
      console.assert(MECH_BASENAMES.length === 32 && MECH_BASENAMES[0] === "keypress-001" && MECH_BASENAMES[31] === "keypress-032", "mech basenames");
      console.assert(MECH_EXTS[0] === "ogg" && MECH_EXTS[1] === "wav", "ext order");
      console.assert(volume >= 0 && volume <= 1, "volume in range 0..1");
    } catch {}
  }, []);

  // Keep master volume synced when user moves the slider
  useEffect(() => {
    const mg = masterGainRef.current;
    const ctx = audioCtxRef.current;
    if (mg && ctx) {
      mg.gain.setTargetAtTime(volume, ctx.currentTime, 0.01);
      }
    }, [volume]);

  return (
      <div className="min-h-screen w-full text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-[760px] grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Display */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 shadow-lg">
            <div className="text-xs tracking-wide text-slate-400 mb-1">PORTAL ADDRESS (GLYPHS → HEX)</div>
            <div className="bg-black/40 rounded-lg p-3">
              <div className="flex items-end">
                {Array.from({ length: MAX_GLYPHS }).map((_, i) => {
                  const d = glyphs[i]; // entered hex digit (0–F) or undefined
                  const showSpacer = i === 0 || i === 3 || i === 5 || i === 8; // P | SSS | YY | ZZZ | XXX
                  return (
                        <React.Fragment key={i}>
                            <div className="w-10 md:w-11 flex flex-col items-center mx-[2px]">
                              {/* Glyph icon (font) or subtle placeholder */}
                              {useGlyphFont && d ? (
                                  <span aria-hidden className="nms-glyph text-2xl md:text-3xl leading-none select-none">{d}</span>
                                ) : (
                                  <div className="w-6 h-6 md:w-7 md:h-7 rounded border border-slate-700/50 bg-slate-800/40" />
                                )}
                              {/* Hex label underneath */}
                              <div className="font-mono text-xs md:text-sm mt-1 text-slate-200/90">
                                {d ?? "_"}
                              </div>
                            </div>
                            {showSpacer && <div className="w-2" />}
                          </React.Fragment>
                      );
                })}
              </div>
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
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={muted} onChange={(e) => setMuted(e.target.checked)}/>
                Mute
              </label>
              <label className="flex items-center gap-2">
                Sound
                <select
                    className="bg-slate-800 border border-slate-700 rounded px-2 py-1"
                    value={soundMode}
                    onChange={(e) => setSoundMode(e.target.value as SoundMode)}
                >
                  <option value="mech">Mechanical</option>
                  <option value="beep">Beep</option>
                </select>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={useGlyphFont} onChange={(e) => setUseGlyphFont(e.target.checked)}/>
                Use glyph font
              </label>
              <div className="ml-auto flex gap-2">
                <button onClick={onBackspace} className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700">  ⌫
                </button>
                <button onClick={onClear} className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700">Reset
                </button>
              </div>
            </div>
            <label className="flex items-center gap-2 w-40">
              Vol
              <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(volume * 100)}
                  onChange={(e) => setVolume(Number((e.target as HTMLInputElement).value) / 100)}
                  className="w-full accent-fuchsia-500"
              />
              <span className="tabular-nums w-8 text-right">{Math.round(volume * 100)}</span>
            </label>
          </div>

          {/* Keypad */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 shadow-lg">
            <div className="text-xs tracking-wide text-slate-400 mb-2">GLYPH KEYPAD</div>
            <div className="grid grid-cols-4 gap-2">
              {HEX_DIGITS.map(({d, label}) => (
                  <button
                      key={d}
                      onClick={() => onPress(d)}
                      className={cx("relative aspect-square rounded-xl border border-slate-800 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 active:translate-y-[1px] transition-all flex items-center justify-center overflow-hidden")}
                      title={`${label} — ${d}`}
                  >
                    {/* Top label */}
                    <div className="absolute top-1 left-1 right-1 text-[10px] uppercase tracking-wider text-slate-400 text-center pointer-events-none">{label}</div>
                    {/* Center icon via webfont, or minimal fallback box */}
                    {useGlyphFont ? (
                        <span aria-hidden className="nms-glyph text-4xl md:text-5xl leading-none select-none">{d}</span>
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
          Compact calculator UI • Mechanical key sounds • Paste/export the 12‑digit HEX above.
        </div>
      </div>
  );
}
