import React from "react";
import { cn } from "@/lib/utils";

interface SiteChromeProps {
  current: number;
  labels: readonly string[];
  onNavigate: (index: number) => void;
}

/** Quiet frame around every section: wordmark, availability, and the section rail. */
export const SiteChrome: React.FC<SiteChromeProps> = ({ current, labels, onNavigate }) => (
  <>
    {/* ── Wordmark: a tiny horizon with its point of light ── */}
    <button
      type="button"
      onClick={() => onNavigate(0)}
      aria-label="Manushka D. Dissanayake, back to start"
      className="chrome-in group fixed left-5 top-5 z-[60] flex items-center gap-3 tiny:left-4 sm:left-8 sm:top-7"
    >
      <span
        aria-hidden="true"
        className="relative hidden h-px w-6 bg-gradient-to-r sm:block from-transparent via-cyan-300 to-transparent transition-all duration-500 group-hover:w-9"
      >
        <span className="absolute left-1/2 top-1/2 h-[3px] w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_2px_rgba(0,238,255,0.75)]" />
      </span>
      <span className="whitespace-nowrap font-display text-[clamp(0.85rem,4.2vw,1.05rem)] leading-none tracking-[0.04em] text-white sm:text-[1.4rem]">
        Manushka D. Dissanayake
      </span>
    </button>

    {/* ── Availability ── */}
    <button
      type="button"
      onClick={() => onNavigate(labels.length - 1)}
      className="chrome-in group fixed right-5 top-5 z-[60] flex items-center gap-2.5 rounded-full border border-white/10 bg-[#020817]/40 px-3.5 py-2 backdrop-blur-md transition-colors duration-300 hover:border-white/25 tiny:right-4 tiny:gap-2 tiny:px-2.5 sm:right-8 sm:top-6"
    >
      <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
      </span>
      <span className="whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.14em] text-slate-300 transition-colors duration-300 group-hover:text-white tiny:tracking-[0.06em] sm:tracking-[0.22em]">
        Open to work
      </span>
    </button>

    {/* ── Section rail ── */}
    <nav aria-label="Sections" className="chrome-in fixed right-8 top-1/2 z-[60] hidden -translate-y-1/2 sm:block">
      <ul className="flex flex-col items-end gap-1">
        {labels.map((label, i) => {
          const active = i === current;
          return (
            <li key={label}>
              <button
                type="button"
                onClick={() => onNavigate(i)}
                aria-label={`Go to ${label}`}
                aria-current={active ? "true" : undefined}
                className="group flex h-7 items-center gap-3 pl-2"
              >
                <span
                  className={cn(
                    "hidden font-mono text-[10px] uppercase tracking-[0.24em] transition-all duration-500 sm:block",
                    active
                      ? "translate-x-0 text-white/80 opacity-100"
                      : "translate-x-1 text-slate-400 opacity-0 group-hover:translate-x-0 group-hover:opacity-100",
                  )}
                >
                  {label}
                </span>
                <span
                  className={cn(
                    "block h-px transition-all duration-500",
                    active
                      ? "w-8 bg-[#00EEFF] shadow-[0_0_8px_rgba(0,238,255,0.9)]"
                      : "w-4 bg-white/30 group-hover:w-6 group-hover:bg-white/70",
                  )}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  </>
);
