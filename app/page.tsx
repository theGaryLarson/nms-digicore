// app/page.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import {
    computeGlyphOffset,
    hexToDec,
    MAX_GLYPHS,
} from "@/lib/util/helpers";
import { createAudioCtx, decodeAudio, MECH_BASENAMES, MECH_EXTS } from "@/lib/util/audio";

import PortalAddressDisplay from "@/app/components/PortalAddressDisplay";
import GlyphKeypadPanel from "@/app/components/GlyphKeypadPanel";
import AddressDetailsPanel from "@/app/components/AddressDetailsPanel";
import GalaxyMap3D from "@/app/components/GalaxyMap3D";

export default function Page() {
    const [glyphs, setGlyphs] = useState<string[]>([]);
    const [muted, setMuted] = useState(false);

    // Tabs: calculator vs. map
    const [tab, setTab] = useState<"calc" | "map">("calc");

    // Selected galaxy (GG hex). Default: Euclid
    const [galaxyHex, setGalaxyHex] = useState<string>("00");
    const [fps, setFps] = useState<number | null>(null);

    // --- Sound plumbing (unchanged) -----------------------------------------
    const audioCtxRef = useRef<AudioContext | null>(null);
    const masterGainRef = useRef<GainNode | null>(null);
    const mechBuffersRef = useRef<AudioBuffer[]>([]);
    const DEFAULT_VOL = 0.85;

    const ensureAudioReady = async () => {
        if (typeof window === "undefined") return;
        if (!audioCtxRef.current) audioCtxRef.current = createAudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
            try { await ctx.resume(); } catch {}
        }
        if (!masterGainRef.current) {
            const mg = ctx.createGain();
            mg.gain.value = DEFAULT_VOL;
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
                        break;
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
        osc.frequency.value = 880;
        gain.gain.value = 0.08;
        osc.connect(gain);
        gain.connect(masterGainRef.current ?? ctx.destination);
        osc.start();
        setTimeout(() => { osc.stop(); osc.disconnect(); gain.disconnect(); }, 75);
    }

    async function playClick(): Promise<void> {
        if (muted) return;
        await ensureAudioReady();
        playBeep();
    }

    function onPress(d: string): void {
        if (glyphs.length < MAX_GLYPHS) {
            playClick();
            setGlyphs((g) => [...g, d]);
        }
    }
    function onBackspace(): void {
        playClick();
        setGlyphs((g) => g.slice(0, -1));
    }
    function onClear(): void {
        playClick();
        setGlyphs([]);
    }

    // Dev sanity checks
    useEffect(() => {
        try {
            console.assert(hexToDec("A") === 10, "hexToDec A -> 10");
            console.assert(hexToDec("0") === 0, "hexToDec 0 -> 0");
            const off0 = computeGlyphOffset(0);
            console.assert(off0.row === 0 && off0.col === 0 && off0.posX === 0 && off0.posY === 0, "offset origin");
        } catch {}
    }, []);

    // Convenience for the map: only plot when we have all 12 digits
    const haveFullAddress = glyphs.length === 12;
    const hex12 = haveFullAddress ? glyphs.join("") : null;

    return (
        <div className="min-h-screen w-full text-slate-100 flex items-start justify-center p-3">
            <div className="w-full max-w-[1040px] flex flex-col gap-3">

                {/* Tabs */}
                <div className="flex gap-2 text-xs">
                    <button
                        onClick={() => setTab("calc")}
                        className={`px-3 py-1 rounded ${tab === "calc" ? "bg-slate-800" : "bg-slate-900 border border-slate-800"}`}
                    >
                        Calculator
                    </button>
                    <button
                        onClick={() => setTab("map")}
                        className={`px-3 py-1 rounded ${tab === "map" ? "bg-slate-800" : "bg-slate-900 border border-slate-800"}`}
                    >
                        Map (Euclid)
                    </button>
                </div>

                {tab === "calc" ? (
                    <>
                        <PortalAddressDisplay glyphs={glyphs} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <GlyphKeypadPanel
                                muted={muted}
                                onToggleMute={() => setMuted((m) => !m)}
                                onPress={onPress}
                                onBackspace={onBackspace}
                                onClear={onClear}
                                // galaxy selector lives in the keypad (top-right)
                                galaxyHex={galaxyHex}
                                onGalaxyChange={setGalaxyHex}
                            />
                            <AddressDetailsPanel
                                // downstream panel will handle converting & updating via its converter
                                glyphs={glyphs}
                                onGlyphsChangeAction={setGlyphs}
                                galaxyHex={galaxyHex}
                            />
                        </div>
                    </>
                ) : (
                    // --- Map tab ------------------------------------------------------
                    <div className="panel panel-pad">
                        <div className="flex items-center justify-between mb-2">
                            <div className="text-xs tracking-wide text-slate-400">EUCLID MAP
                                <span className="font-mono text-slate-300"> {fps ?? 0} fps</span>
                            </div>

                            {/* Optional galaxy selector here too (kept in sync via galaxyHex) */}
                            <div className="text-xs">
                                Galaxy:
                                <select
                                    className="ml-2 bg-slate-900 border border-slate-700 rounded px-2 py-1"
                                    value={galaxyHex}
                                    onChange={(e) => setGalaxyHex(e.target.value)}
                                >
                                    {/* For now we only expose Euclid. Wire this to your GALAXY_LIST later. */}
                                    <option value="00">Euclid (00)</option>
                                </select>
                            </div>
                        </div>

                        <GalaxyMap3D
                            onFpsAction={setFps}
                            height={460}
                            points={hex12 ? [{ id: "current", hex12, color: "#22d3ee" }] : []}
                        />

                        <div className="mt-2 text-[10px] md:text-xs text-slate-400">
                            Tip: Map uses signal-booster (corner) coords and a centered galaxy box (no vertical scaling).
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
