import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, X } from "lucide-react";
import { ProjectCard3D, ProjectData } from "@/components/ProjectCard3D";
import { useViewport } from "@/hooks/use-viewport";
import type { Platform } from "@/components/WorkShowcase";

const CARD_W = 328;
const CARD_H = 500;
const CARD_GAP = 20;

const TITLES: Record<Platform, string> = {
  web: "Web Systems & Platforms",
  mobile: "Mobile Applications",
};

interface ProjectDeckProps {
  type: Platform;
  projects: ProjectData[];
  isClosing: boolean;
  onClose: () => void;
}

export const ProjectDeck: React.FC<ProjectDeckProps> = ({ type, projects, isClosing, onClose }) => {
  const { w, h } = useViewport();
  const closeRef = useRef<HTMLButtonElement>(null);
  const total = projects.length;
  const title = TITLES[type];

  // Phones get a swipeable row; everything wider gets the dealt deck, scaled to fit.
  const compact = w < 768;
  const spacing = CARD_W + CARD_GAP;
  const deckWidth = (total - 1) * spacing + CARD_W;
  const chromeHeight = compact ? 210 : h < 760 ? 220 : 270;
  const scale = compact
    ? Math.min(1, (w - 56) / CARD_W, (h - chromeHeight) / CARD_H)
    : Math.min(1, (w - 200) / deckWidth, (h - chromeHeight) / CARD_H);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[100] flex flex-col"
      style={{
        background:
          "radial-gradient(ellipse 80% 60% at 50% 48%, rgba(6, 22, 52, 0.96) 0%, rgba(2, 6, 18, 0.985) 70%)",
        backdropFilter: "blur(14px)",
        animation: isClosing ? "fadeOut 0.4s ease-out forwards" : "fadeIn 0.6s ease-out both",
      }}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close projects"
        className="absolute right-5 top-5 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-slate-300 transition-all duration-500 hover:rotate-90 hover:border-white/30 hover:text-white sm:right-8 sm:top-6"
      >
        <X className="h-4 w-4" />
      </button>

      <div
        className="flex min-h-0 flex-1 flex-col"
        style={{ animation: "popIn 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) both" }}
      >
        <header className="flex flex-col items-center px-6 pt-16 text-center sm:pt-14 short:pt-9">
          <span className="eyebrow">{type === "web" ? "01 — Web" : "02 — Mobile"}</span>
          <h2 className="mt-4 font-display text-[clamp(2.1rem,4.4vw,3.75rem)] leading-none text-white short:mt-3">
            {title}
            <sup className="ml-2 align-super font-mono text-[11px] tracking-normal text-cyan-300/80">
              {String(total).padStart(2, "0")}
            </sup>
          </h2>
        </header>

        {compact ? (
          <div
            data-native-scroll
            className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory items-center gap-4 overflow-x-auto overscroll-x-contain"
            style={{ paddingInline: Math.max(16, (w - CARD_W * scale) / 2) }}
          >
            {projects.map((project, idx) => (
              <motion.div
                key={project.id}
                className="shrink-0 snap-center"
                style={{ width: CARD_W * scale, height: CARD_H * scale }}
                initial={{ opacity: 0, x: 60 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.15 + idx * 0.1 }}
              >
                <div style={{ width: CARD_W, height: CARD_H, transform: `scale(${scale})`, transformOrigin: "top left" }}>
                  <ProjectCard3D project={project} index={idx} />
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            {/* The hero's horizon returns: the cards stand on a line of light */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0"
              style={{ top: `calc(50% + ${(CARD_H * scale) / 2 + 26}px)` }}
            >
              <motion.div
                initial={{ opacity: 0, scaleX: 0.2 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1], delay: 0.35 }}
                className="absolute inset-x-0 -top-24 mx-auto h-48 max-w-5xl"
                style={{
                  background: "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0,200,225,0.16) 0%, transparent 70%)",
                }}
              />
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.6, ease: [0.65, 0, 0.35, 1], delay: 0.3 }}
                className="h-px w-full"
                style={{
                  background:
                    "linear-gradient(90deg, transparent 0%, rgba(0,238,255,0.15) 18%, rgba(0,238,255,0.9) 50%, rgba(0,238,255,0.15) 82%, transparent 100%)",
                  boxShadow: "0 0 14px rgba(0,238,255,0.45)",
                }}
              />
            </div>

            {/* Stage-dealt 3D cards, scaled as one so the whole hand always fits the screen */}
            <div
              className="relative"
              style={{ width: CARD_W, height: CARD_H, transform: `scale(${scale})`, perspective: 1200 }}
            >
              {projects.map((project, idx) => {
                // Dynamically centers any number of cards (e.g. 5 for Web, 2 for Mobile)
                const centerOffset = (idx - (total - 1) / 2) * spacing;
                return (
                  <motion.div
                    key={project.id}
                    initial={{ x: 0, scale: 0.8, opacity: 0, rotateZ: (idx - (total - 1) / 2) * 3 }}
                    animate={{ x: centerOffset, scale: 1, opacity: 1, rotateZ: 0 }}
                    transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.15 + idx * 0.18 }}
                    className="absolute inset-0"
                    style={{ zIndex: 10 - Math.abs(idx - Math.floor(total / 2)), transformStyle: "preserve-3d" }}
                  >
                    <ProjectCard3D project={project} index={idx} />
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        <footer className="flex flex-col items-center gap-3 px-6 pb-8 pt-5 sm:pb-10 short:pb-6 short:pt-3">
          {compact && total > 1 && (
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-slate-500">Swipe to browse</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="group inline-flex items-center gap-3 rounded-full border border-white/10 px-5 py-2.5 font-mono text-[10.5px] uppercase tracking-[0.26em] text-slate-300 transition-colors duration-500 hover:border-cyan-300/40 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-translate-x-1" />
            Change platform
          </button>
        </footer>
      </div>
    </div>
  );
};
