import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  glow?: "indigo" | "emerald" | "coral" | "none";
};

const glowRing: Record<NonNullable<Props["glow"]>, string> = {
  indigo: "from-dopa-indigo/40 via-violet-500/20 to-transparent",
  emerald: "from-dopa-emerald/35 via-teal-500/15 to-transparent",
  coral: "from-dopa-coral/35 via-rose-400/15 to-transparent",
  none: "from-white/10 via-white/5 to-transparent",
};

export function GlassPanel({ children, className = "", glow = "indigo" }: Props) {
  return (
    <div className={`relative rounded-2xl p-[1px] ${className}`}>
      <div
        className={`pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br opacity-80 blur-sm ${glowRing[glow]}`}
        aria-hidden
      />
      <div className="relative rounded-2xl border border-white/10 bg-white/[0.06] shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl">
        {children}
      </div>
    </div>
  );
}
