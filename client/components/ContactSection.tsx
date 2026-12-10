import React, { useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

const EMAIL = "manushkadivyan@gmail.com";

interface ContactSectionProps {
  isActive: boolean;
  onViewWork: () => void;
  onBackToTop: () => void;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ isActive, onViewWork, onBackToTop }) => {
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number>();

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  const reveal = (order: number, className?: string) => ({
    className: cn("reveal-up", isActive && "is-in", className),
    style: { animationDelay: `${0.2 + order * 0.1}s` },
  });

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-6">
      {/* ── Horizon reprise: the hero's light, rising again at the end ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] transition-opacity duration-[1600ms]"
        style={{
          opacity: isActive ? 1 : 0,
          background:
            "radial-gradient(ellipse 50% 62% at 50% 100%, rgba(0, 238, 255, 0.16) 0%, rgba(0, 119, 182, 0.08) 42%, transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-[17%] h-px transition-transform duration-[1800ms] ease-[cubic-bezier(0.65,0,0.35,1)]",
          isActive ? "scale-x-100" : "scale-x-0",
        )}
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0, 238, 255, 0.22) 22%, #00EEFF 50%, rgba(0, 238, 255, 0.22) 78%, transparent 100%)",
          boxShadow: "0 0 12px rgba(0, 238, 255, 0.45)",
        }}
      />

      <div className="relative z-10 flex max-w-4xl flex-col items-center text-center">
        <div {...reveal(0)}>
          <span className="eyebrow">Contact</span>
        </div>

        <h2
          {...reveal(
            1,
            "mt-6 font-display text-[clamp(3rem,8.2vw,8rem)] leading-[0.98] text-white [text-shadow:0_0_40px_rgba(0,200,225,0.18)]",
          )}
        >
          Let's create <span className="text-gradient sm:block">together.</span>
        </h2>

        <p {...reveal(2, "mt-7 max-w-xl text-base font-light leading-relaxed text-slate-400 sm:text-lg short:mt-5")}>
          I'm open to software engineering roles. Have an opportunity, or just want to talk tech? My inbox is
          always open.
        </p>

        <div {...reveal(3, "mt-10 flex items-center gap-3 sm:gap-4 short:mt-7")}>
          <a
            href={`mailto:${EMAIL}?subject=${encodeURIComponent("Hello from your portfolio")}`}
            className="group inline-flex items-center gap-2 text-[clamp(1.15rem,2.3vw,1.9rem)] font-light tracking-tight text-white sm:gap-3"
          >
            <span className="link-underline pb-1">{EMAIL}</span>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-cyan-300 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 sm:h-6 sm:w-6" />
          </a>
          <button
            type="button"
            onClick={copyEmail}
            aria-label={copied ? "Email copied" : "Copy email address"}
            title={copied ? "Copied" : "Copy email"}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 text-slate-400 transition-colors duration-300 hover:border-white/25 hover:text-white"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>

        <div {...reveal(4, "mt-8 short:mt-6")}>
          <button
            type="button"
            onClick={onViewWork}
            className="group inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.28em] text-slate-500 transition-colors duration-300 hover:text-white"
          >
            <span className="link-underline pb-0.5">View work</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Email address copied to clipboard" : ""}
      </span>

      {/* ── Footer ── */}
      <div className="absolute inset-x-0 bottom-6 hidden items-center justify-between px-8 font-mono text-[10px] uppercase tracking-[0.26em] text-slate-500 sm:flex">
        <span>© {new Date().getFullYear()} Manushka D. Dissanayake</span>
        <button
          type="button"
          onClick={onBackToTop}
          className="group inline-flex items-center gap-2 transition-colors duration-300 hover:text-white"
        >
          Back to top
          <ArrowUp className="h-3 w-3 transition-transform duration-500 group-hover:-translate-y-0.5" />
        </button>
      </div>
    </div>
  );
};
