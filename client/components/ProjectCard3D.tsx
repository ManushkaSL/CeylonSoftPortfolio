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
        className="pointer-events-none absolute -inset-3 rounded-3xl blur-2xl transition-opacity duration-700"
        style={{
          background: "radial-gradient(circle at center, rgba(0,238,255,0.55) 0%, rgba(3,43,105,0.5) 50%, transparent 75%)",
          opacity: isHovered ? 0.3 : 0.1,
        }}
      />

      {/* 3D Tilting Card Container */}
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className={cn(
          "group relative flex h-full w-full flex-col overflow-visible rounded-2xl border border-white/[0.08] bg-[#040A18] shadow-[0_30px_70px_-25px_rgba(0,0,0,0.95)] transition-colors duration-500 hover:border-cyan-300/35",
          project.demoUrl ? "cursor-pointer" : "cursor-default",
        )}
      >
        {/* Dynamic 3D Specular Sheen (Tracks mouse cursor) */}
        <motion.div
          className="pointer-events-none absolute inset-0 z-30 rounded-2xl"
          style={{
            background: "radial-gradient(circle 340px at 50% 50%, rgba(255,255,255,0.2), transparent 75%)",
            left: glareX,
            top: glareY,
            transform: "translate(-50%, -50%)",
            opacity: glareOpacity,
          }}
          aria-hidden="true"
        />

        {/* ── Image ── */}
        <div
          style={{ transform: "translateZ(15px)" }}
          className="relative h-[270px] w-full shrink-0 overflow-hidden rounded-t-2xl bg-[#020714]"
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

          {/* Vignette lighting overlay */}
          <div
            className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-t from-[#040A18] via-transparent to-transparent opacity-80"
            aria-hidden="true"
          />
        </div>

        {/* ── Text (floating in 3D) ── */}
        <div
          style={{ transform: "translateZ(45px)" }}
          className="relative z-20 flex flex-1 flex-col rounded-b-2xl bg-[#040A18]/95 px-6 pb-6 pt-5"
        >
          <div className="flex items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.22em]">
            <span className="text-cyan-300/80">{label}</span>
            <span className="text-slate-500">{String(index + 1).padStart(2, "0")}</span>
          </div>

          <h3 className="mt-3 line-clamp-1 font-display text-[1.7rem] leading-tight text-white transition-colors duration-500 group-hover:text-cyan-50">
            {project.title}
          </h3>

          <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-slate-400">{project.desc}</p>

          <div className="mt-auto flex items-end justify-between gap-4 border-t border-white/[0.07] pt-4">
            <ul className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10.5px] text-slate-400">
              {project.tags.map((tag, tIdx) => (
                <li key={tag} className="flex items-center gap-2">
                  {tag}
                  {tIdx < project.tags.length - 1 && <span className="text-cyan-400/40">·</span>}
                </li>
              ))}
            </ul>

            {project.demoUrl && (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.2em] text-cyan-300 hover:text-white"
              >
                Visit <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
