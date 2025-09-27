import React from "react";

export interface InfoCardProps {
    title: string;
    value?: string;
    dec?: number;
    badge?: string;
    className?: string; // optional override
}

export default function InfoCard({
                                     title,
                                     value,
                                     dec,
                                     badge,
                                     className = "",
                                 }: InfoCardProps) {
    return (
        <div className={`rounded-lg bg-slate-800/60 border border-slate-700 p-2 ${className}`}>
            <div className="text-[10px] uppercase tracking-wide text-slate-400">{title}</div>
            <div className="flex items-end gap-2">
                <div className="font-mono text-lg">{value}</div>
                {dec !== undefined && value && (
                    <div className="text-xs text-slate-400">(dec {dec})</div>
                )}
            </div>
            {badge && (
                <div className="mt-1 inline-flex items-center px-2 py-[2px] rounded bg-fuchsia-900/40 border border-fuchsia-700 text-[10px] text-fuchsia-200">
                    {badge}
                </div>
            )}
        </div>
    );
}
