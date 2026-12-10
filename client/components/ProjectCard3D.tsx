import React, { useState, MouseEvent } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProjectData {
  id: string;
  title: string;
  desc: string;
  category: "web" | "mobile";
  tags: string[];
  mockup: string;
  type?: string;
  demoUrl?: string;
}

interface ProjectCard3DProps {
  project: ProjectData;
  index: number;
}

/** A colour per kind of project, so the deck reads at a glance. */
const accentFor = (label: string) => {
  if (/client/i.test(label)) return "#6EE7B7";
  if (/academic|group/i.test(label)) return "#C4B5FD";
  return "#67E8F9";
};

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Fills its parent; the deck decides the card's size. */
export const ProjectCard3D: React.FC<ProjectCard3DProps> = ({ project, index }) => {
  const [isHovered, setIsHovered] = useState(false);

  // 3D Tilt Physics using Motion Values & Springs
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 20, stiffness: 180, mass: 0.5 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  // Rotate mapping for pronounced 3D perspective
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [14, -14]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-16, 16]);

  // Dynamic specular glare position
  const glareX = useTransform(smoothX, [-0.5, 0.5], ["0%", "100%"]);
  const glareY = useTransform(smoothY, [-0.5, 0.5], ["0%", "100%"]);
  const glareOpacity = useTransform(smoothX, [-0.5, 0, 0.5], [0.3, 0.05, 0.3]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  // The laser scanner fires gracefully right after each card finishes settling in its slot!
  const scanDelay = 1.1 + index * 0.18;
  const label = project.type || (project.category === "web" ? "Web System" : "Mobile App");
  const accent = accentFor(label);

  // Layers sit flat (and crisp) at rest, then lift apart in depth while the card tilts
  const lift = (z: number): React.CSSProperties => ({
    transform: `translateZ(${isHovered ? z : 0}px)`,
    transition: `transform 0.7s ${EASE}`,
  });

  return (
    <div
      className="relative h-full w-full select-none"
      style={{ perspective: 1200 }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
    >
      {/* Backlight halo behind the card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-[2rem] blur-2xl transition-opacity duration-700"
        style={{
          background: "radial-gradient(circle at center, rgba(0,238,255,0.55) 0%, rgba(3,43,105,0.5) 50%, transparent 75%)",
          opacity: isHovered ? 0.32 : 0.08,
        }}
      />

      {/* 3D Tilting Card Container */}
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
          background: "linear-gradient(180deg, rgba(16,30,58,0.92) 0%, rgba(6,13,30,0.96) 42%, rgba(3,8,20,0.98) 100%)",
        }}
        className={cn(
          "group relative flex h-full w-full flex-col rounded-[22px] border p-2.5 transition-[border-color,box-shadow] duration-700",
          isHovered
            ? "border-cyan-300/35 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.95),0_0_0_1px_rgba(0,238,255,0.08),0_0_50px_-18px_rgba(0,238,255,0.45)]"
            : "border-white/[0.09] shadow-[0_30px_70px_-28px_rgba(0,0,0,0.95)]",
          project.demoUrl ? "cursor-pointer" : "cursor-default",
        )}
      >
        {/* Glass rim catching the light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />

        {/* Dynamic 3D Specular Sheen (Tracks mouse cursor) */}
        <motion.div
          className="pointer-events-none absolute inset-0 z-30 rounded-[22px]"
          style={{
            background: "radial-gradient(circle 340px at 50% 50%, rgba(255,255,255,0.2), transparent 75%)",
            left: glareX,
            top: glareY,
            transform: "translate(-50%, -50%)",
            opacity: glareOpacity,
          }}
          aria-hidden="true"
        />

        {/* ── Image, framed inside the glass ── */}
        <div
          style={lift(18)}
          className="relative h-[236px] w-full shrink-0 overflow-hidden rounded-[15px] bg-[#020714] ring-1 ring-inset ring-white/[0.06]"
        >
          <motion.img
            src={project.mockup}
            alt={project.title}
            loading="lazy"
            draggable={false}
            initial={{ scale: 1.12, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.0, delay: scanDelay, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full select-none object-cover object-top transition-transform duration-700 group-hover:scale-[1.06]"
          />

          {/* ── SIGNATURE LASER SCANNER LINE EFFECT ── */}
          {/* Sweeps through the image AFTER the card lands in its proper place! */}
          <motion.div
            initial={{ top: "-10%", opacity: 0 }}
            animate={{ top: ["0%", "105%"], opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.2, delay: scanDelay, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-x-0 z-20 h-1.5 bg-gradient-to-r from-transparent via-[#00EEFF] to-transparent shadow-[0_0_24px_#00EEFF,0_0_8px_#FFFFFF]"
            aria-hidden="true"
          />

          {/* Holographic light wash behind the laser line */}
          <motion.div
            initial={{ y: "-100%" }}
            animate={{ y: "100%" }}
            transition={{ duration: 1.2, delay: scanDelay, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-transparent via-cyan-400/20 to-transparent"
            aria-hidden="true"
          />

          {/* Re-scan pulse on hover */}
          {isHovered && (
            <motion.div
              initial={{ top: "-5%", opacity: 0 }}
              animate={{ top: "105%", opacity: [0, 1, 1, 0] }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="pointer-events-none absolute inset-x-0 z-20 h-1 bg-gradient-to-r from-transparent via-[#00EEFF] to-transparent shadow-[0_0_18px_#00EEFF]"
              aria-hidden="true"
            />
          )}

          {/* Soft floor shadow so the chips and the body below read cleanly */}
          <div
            className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-t from-[#050B1A]/80 via-transparent to-[#050B1A]/30"
            aria-hidden="true"
          />

          {/* Chips */}
          <div className="absolute inset-x-3 top-3 z-[25] flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#030816]/65 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.18em] text-white/85 backdrop-blur-md">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: accent, boxShadow: `0 0 8px ${accent}` }}
                aria-hidden="true"
              />
              {label}
            </span>
            <span className="rounded-full border border-white/10 bg-[#030816]/65 px-2.5 py-1 font-mono text-[9.5px] tracking-[0.18em] text-white/60 backdrop-blur-md">
              {String(index + 1).padStart(2, "0")}
            </span>
          </div>
        </div>

        {/* ── Text ── */}
        <div style={lift(36)} className="relative z-20 flex flex-1 flex-col px-3.5 pb-2.5 pt-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-1 font-display text-[1.65rem] leading-tight text-white transition-colors duration-500 group-hover:text-cyan-50">
              {project.title}
            </h3>
            {project.demoUrl && (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Visit ${project.title}`}
                className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 text-slate-300 transition-colors duration-300 hover:border-cyan-300/50 hover:text-white"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <p className="mt-2 line-clamp-3 text-[13px] leading-[1.65] text-slate-400">{project.desc}</p>

          <ul className="mt-auto flex flex-wrap gap-1.5 pt-5">
            {project.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] tracking-[0.04em] text-slate-300 transition-colors duration-500 group-hover:border-white/[0.14]"
              >
                {tag}
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </div>
  );
};
