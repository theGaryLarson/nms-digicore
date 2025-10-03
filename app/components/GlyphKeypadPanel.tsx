"use client";

import { cx, GLYPH_ORDER, HEX_DIGIT_LABEL } from "@/lib/util/helpers";
import { GALAXY_LIST } from "@/lib/util/galaxies";

type Props = {
    muted: boolean;
    onToggleMute: () => void;
    onPress: (d: string) => void;
    onBackspace: () => void;
    onClear: () => void;

    // NEW: galaxy picker
    galaxyHex: string;                    // "00".."FF" (we use 00..FF subset)
    onGalaxyChange: (hex: string) => void;
};

export default function GlyphKeypadPanel({
                                             muted,
                                             onToggleMute,
                                             onPress,
                                             onBackspace,
                                             onClear,
                                             galaxyHex,
                                             onGalaxyChange,
                                         }: Props) {
    return (
        <div className="panel panel-pad">
            {/* Header: title left, galaxy dropdown right */}
            <div className="mb-2 flex items-center justify-between">
                <div className="text-[10px] md:text-xs tracking-wide text-slate-400">
                    GLYPH KEYPAD
                </div>

                <label className="flex items-center gap-2 text-[10px] md:text-xs text-slate-300">
                    <span className="hidden sm:inline">Galaxy</span>
                    <select
                        className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] md:text-xs"
                        value={galaxyHex}
                        onChange={(e) => onGalaxyChange(e.target.value.toUpperCase())}
                    >
                        {GALAXY_LIST.map((g) => (
                            <option key={g.hex} value={g.hex}>
                                {g.num}. {g.name}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {/* Top row: Back | Mute | Reset */}
            <div className="mb-2 grid grid-cols-3 gap-2">
                <button
                    onClick={onBackspace}
                    className={cx(
                        "h-10 md:h-11 rounded-xl border border-slate-800",
                        "bg-gradient-to-b from-slate-800 to-slate-900",
                        "hover:from-slate-700 hover:to-slate-800",
                        "active:translate-y-[1px] transition-all flex items-center justify-center"
                    )}
                    title="Backspace"
                >
                    ⌫
                </button>

                <button
                    onClick={onToggleMute}
                    aria-pressed={muted}
                    className={cx(
                        "h-10 md:h-11 rounded-xl border transition-all flex items-center justify-center",
                        "bg-gradient-to-b",
                        muted
                            ? "from-slate-700 to-slate-800 border-slate-600 ring-1 ring-slate-500"
                            : "from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 border-slate-800"
                    )}
                    title={muted ? "Unmute" : "Mute"}
                >
                    {muted ? "Muted 🔇" : "Mute 🔊"}
                </button>

                <button
                    onClick={onClear}
                    className={cx(
                        "h-10 md:h-11 rounded-xl border border-slate-800",
                        "bg-gradient-to-b from-slate-800 to-slate-900",
                        "hover:from-slate-700 hover:to-slate-800",
                        "active:translate-y-[1px] transition-all flex items-center justify-center"
                    )}
                    title="Reset"
                >
                    Reset
                </button>
            </div>

            {/* Keypad grid */}
            <div className="grid grid-cols-4 panel-gap">
                {GLYPH_ORDER.map((d) => {
                    const label = HEX_DIGIT_LABEL[d];
                    return (
                        <button
                            key={d}
                            onClick={() => onPress(d)}
                            className={cx(
                                "relative aspect-square box-border overflow-hidden rounded-xl border border-slate-800",
                                "bg-gradient-to-b from-slate-800 to-slate-900",
                                "hover:from-slate-700 hover:to-slate-800",
                                "active:translate-y-[1px] transition-all"
                            )}
                            title={`${label} — ${d}`}
                        >
                            {/* slightly larger inset so corners don't clip inner content */}
                            <div className="keycap absolute inset-1.5 md:inset-2">
                                <div className="text-[9px] md:text-[10px] uppercase tracking-wider text-slate-400 text-center">
                                    {label}
                                </div>
                                <div className="flex items-center justify-center">
                  <span
                      aria-hidden
                      className="nms-glyph keycap-glyph leading-none select-none"
                  >
                    {d}
                  </span>
                                </div>
                            </div>
                            {/* hex nibble in the corner */}
                            <div className="pointer-events-none absolute right-1.5 bottom-1.5 text-[10px] font-mono leading-none text-slate-300/90">
                                {d}
                            </div>
                        </button>
                    );
                })}
            </div>

            <div className="mt-2 text-[10px] md:text-xs text-slate-400">
                Tip: Input order is <span className="font-mono">P SSS YY ZZZ XXX</span>{" "}
                (Planet • System • Height • North/South • East/West).
            </div>
        </div>
    );
}
