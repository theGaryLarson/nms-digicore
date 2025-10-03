"use client";

import React, { useRef } from "react";

export type ConverterRowProps = {
    label: string;
    value: string;                 // value to copy
    initialValue: string;          // default text shown in the input
    onCommitAction: (text: string) => void;
    placeholder?: string;
    mono?: boolean;
};

function copy(text: string) {
    if (!text) return;
    try { void navigator.clipboard.writeText(text); } catch {}
}

export default function ConverterRow({
                                         label,
                                         value,
                                         initialValue,
                                         onCommitAction,
                                         placeholder,
                                         mono = false,
                                     }: ConverterRowProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    return (
        <div className="flex items-center gap-2">
            <div className="text-[10px] shrink-0 uppercase tracking-wide text-slate-400 w-28">
                {label}
            </div>

            <input
                ref={inputRef}
                defaultValue={initialValue}
                placeholder={placeholder}
                spellCheck={false}
                autoComplete="off"
                onBlur={(e) => onCommitAction(e.currentTarget.value)}
                onKeyDown={(e) => {
                    if (e.key === "Enter") onCommitAction((e.target as HTMLInputElement).value);
                }}
                className={`flex-1 rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-1 text-sm outline-none focus:ring-1 focus:ring-fuchsia-600 ${mono ? "font-mono" : ""}`}
            />

            <button
                type="button"
                onClick={() => copy(value)}
                className="px-2 py-1 text-xs rounded border border-slate-700 bg-slate-800 hover:bg-slate-700"
                title="Copy"
            >
                Copy
            </button>
        </div>
    );
}
