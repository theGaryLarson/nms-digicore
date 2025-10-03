"use client";

import React, { useEffect, useRef, useState } from "react";
import {
    computeGlyphOffset,
    hexToDec,
    MAX_GLYPHS,
} from "@/lib/util/helpers";
import { createAudioCtx, decodeAudio, MECH_BASENAMES, MECH_EXTS } from "@/lib/util/audio";
import GlyphKeypadPanel from "@/app/components/GlyphKeypadPanel";
import AddressDetailsPanel from "@/app/components/AddressDetailsPanel";
import PortalAddressDisplay from "@/app/components/PortalAddressDisplay";
import {isPurpleSystem} from "@/lib/util/coords";

export default function Page() {
    const [glyphs, setGlyphs] = useState<string[]>([]);
    const [muted, setMuted] = useState(false);

    // NEW: selected galaxy (GG hex); default Euclid = "00"
    const [galaxyHex, setGalaxyHex] = useState<string>("00");

    const audioCtxRef = useRef<AudioContext | null>(null);
    const masterGainRef = useRef<GainNode | null>(null);
    const mechBuffersRef = useRef<AudioBuffer[]>([]);
    const DEFAULT_VOL = 0.85;

    const ensureAudioReady = async () => {
        if (typeof window === "undefined") return;
        if (!audioCtxRef.current) audioCtxRef.current = createAudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") { try { await ctx.resume(); } catch {} }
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

    useEffect(() => {
        try {
            console.assert(hexToDec("A") === 10, "hexToDec A -> 10");
            console.assert(hexToDec("0") === 0, "hexToDec 0 -> 0");
            console.assert(isPurpleSystem("3E8"), "purple lower bound");
            console.assert(isPurpleSystem("429"), "purple upper bound");
            console.assert(!isPurpleSystem("3E7"), "below purple range");
            console.assert(!isPurpleSystem("42A"), "above purple range");
            const off0 = computeGlyphOffset(0);
            console.assert(off0.row === 0 && off0.col === 0 && off0.posX === 0 && off0.posY === 0, "offset origin");
        } catch {}
    }, []);

    return (
        <div className="min-h-screen w-full text-slate-100 flex items-start justify-center p-3">
            <div className="w-full max-w-[1040px] flex flex-col gap-3">
                <PortalAddressDisplay glyphs={glyphs} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <GlyphKeypadPanel
                        muted={muted}
                        onToggleMute={() => setMuted((m) => !m)}
                        onPress={onPress}
                        onBackspace={onBackspace}
                        onClear={onClear}
                        galaxyHex={galaxyHex}
                        onGalaxyChange={setGalaxyHex}
                    />

                    <AddressDetailsPanel
                        glyphs={glyphs}
                        onGlyphsChangeAction={(digits) => setGlyphs(digits)}
                        galaxyHex={galaxyHex}
                    />
                </div>
            </div>
        </div>
    );
}
