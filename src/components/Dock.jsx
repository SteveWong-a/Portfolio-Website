"use client";

import { motion, AnimatePresence, useMotionValue, useSpring } from 'motion/react';
import { useState, useRef, useEffect } from 'react';
import useSound from 'use-sound';
import { useStore } from '@/store/useStore';

const dockItems = [
  { id: 'home', icon: 'fa-solid fa-house', label: 'Home', href: '#' },
  { id: 'featured', icon: 'fa-solid fa-layer-group', label: 'Gallery', href: '#featured' },
  { id: 'research', icon: 'fa-solid fa-book-open', label: 'Research', href: '#research' },
  { id: 'ai-lab', icon: 'fa-solid fa-flask', label: 'AI Lab', href: '#ai-lab' },
  { id: 'experience', icon: 'fa-solid fa-briefcase', label: 'Experience', href: '#experience' },
  { id: 'skills', icon: 'fa-solid fa-code', label: 'Skills', href: '#skills' },
  { id: 'contact', icon: 'fa-solid fa-envelope', label: 'Contact', href: '#contact' },
];

function DockItem({ item, index, hoveredIndex, setHoveredIndex, playTick, isReducedMotion }) {
  const ref = useRef(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 300, damping: 20 });
  const springY = useSpring(y, { stiffness: 300, damping: 20 });

  const isHovered = hoveredIndex === index;
  const isNeighbor = hoveredIndex !== null && Math.abs(hoveredIndex - index) === 1;

  let scale = 1;
  if (!isReducedMotion) {
    if (isHovered) scale = 1.35;
    else if (isNeighbor) scale = 1.15;
  }

  const handleMouseMove = (e) => {
    if (isReducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set((e.clientX - centerX) * 0.3);
    y.set((e.clientY - centerY) * 0.3);
  };

  const handleMouseEnter = () => {
    setHoveredIndex(index);
    playTick();
  };

  const handleMouseLeave = () => {
    setHoveredIndex(null);
    x.set(0);
    y.set(0);
  };

  return (
    <motion.a
      ref={ref}
      href={item.href}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{ scale }}
      transition={isReducedMotion ? { duration: 0.15 } : { type: "spring", bounce: 0.5, visualDuration: 0.3 }}
      className="relative w-11 h-11 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center rounded-sm bg-white/5 hover:bg-white/20 transition-colors border border-transparent hover:border-white/20 group"
      aria-label={item.label}
    >
      <motion.div style={isReducedMotion ? undefined : { x: springX, y: springY }} className="flex items-center justify-center w-full h-full">
        <i className={`${item.icon} text-base sm:text-lg text-text-main group-hover:text-white transition-colors`}></i>
      </motion.div>

      {isHovered && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="hidden sm:block absolute -top-12 px-3 py-1.5 bg-card-bg border border-card-border rounded-sm text-xs font-mono tracking-wider text-[#00FFFF]/80 whitespace-nowrap shadow-xl"
        >
          {item.label}
        </motion.div>
      )}
    </motion.a>
  );
}

export default function Dock() {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const resumeRef = useRef(null);

  const toggleHud = useStore((state) => state.toggleHud);
  const isHudActive = useStore((state) => state.isHudActive);
  const motionMode = useStore((state) => state.motionMode);
  const isReducedMotion = useStore((state) => state.isReducedMotion);
  const autoReason = useStore((state) => state.autoReason);
  const cycleMotionMode = useStore((state) => state.cycleMotionMode);

  const [playTick] = useSound('/sounds/tick.mp3', {
    volume: 0.15,
    soundEnabled: !isMuted && !isReducedMotion,
  });

  useEffect(() => {
    const handleOutside = (e) => {
      if (resumeRef.current && !resumeRef.current.contains(e.target)) {
        setResumeOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setResumeOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const modeTitle =
    motionMode === 'auto'
      ? `Motion: Auto (${isReducedMotion ? `Lite — ${autoReason || 'detected'}` : 'Full'})`
      : `Motion: ${motionMode === 'reduced' ? 'Lite (Reduced Animations)' : 'Full Graphics'}`;

  const modeIcon =
    motionMode === 'reduced' || (motionMode === 'auto' && isReducedMotion)
      ? 'fa-leaf'
      : motionMode === 'full'
        ? 'fa-wand-magic-sparkles'
        : 'fa-gauge-high';

  const modeColorClass =
    motionMode === 'reduced' || (motionMode === 'auto' && isReducedMotion)
      ? 'bg-accent-green/20 text-accent-green border-accent-green/50 hover:bg-accent-green/30'
      : motionMode === 'full'
        ? 'bg-accent-secondary/20 text-accent-secondary border-accent-secondary/50 hover:bg-accent-secondary/30'
        : 'bg-accent-primary/15 text-accent-primary border-accent-primary/40 hover:bg-accent-primary/25';

  return (
    <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-[100] pointer-events-none max-w-[calc(100vw-1rem)]" data-hud-target="NAVIGATION_DOCK">
      <motion.nav
        initial={isReducedMotion ? { opacity: 1, y: 0 } : { y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={isReducedMotion ? { duration: 0.2 } : { type: "spring", bounce: 0.3, duration: 0.8, delay: 0.5 }}
        className="pointer-events-auto bg-white/5 backdrop-blur-xl border border-white/10 p-2 sm:p-3 rounded-sm flex items-center gap-1.5 sm:gap-2 shadow-[0_10px_30px_rgba(0,0,0,0.5)] overflow-visible"
      >
        {dockItems.map((item, index) => (
          <DockItem
            key={item.id}
            item={item}
            index={index}
            hoveredIndex={hoveredIndex}
            setHoveredIndex={setHoveredIndex}
            playTick={playTick}
            isReducedMotion={isReducedMotion}
          />
        ))}

        <div className="w-[1px] h-7 sm:h-8 bg-white/20 mx-1 sm:mx-2 shrink-0"></div>

        {/* Lite / Reduced Motion Mode Toggle */}
        <motion.button
          whileHover={isReducedMotion ? undefined : { scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={cycleMotionMode}
          title={modeTitle}
          aria-label={modeTitle}
          className={`w-11 h-11 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center rounded-sm transition-colors border cursor-pointer ${modeColorClass}`}
        >
          <i className={`fa-solid ${modeIcon} text-base sm:text-lg`}></i>
        </motion.button>

        {/* Volume Toggle */}
        <motion.button
          whileHover={isReducedMotion ? undefined : { scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsMuted(!isMuted)}
          aria-label={isMuted ? 'Unmute UI sounds' : 'Mute UI sounds'}
          className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center rounded-sm bg-white/5 hover:bg-white/20 text-text-main hover:text-white transition-colors cursor-pointer"
        >
          <i className={`fa-solid ${isMuted || isReducedMotion ? 'fa-volume-xmark' : 'fa-volume-high'} text-base sm:text-lg`}></i>
        </motion.button>

        {/* HUD Mode Toggle */}
        <motion.button
          whileHover={isReducedMotion ? undefined : { scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={toggleHud}
          className={`hidden sm:flex w-12 h-12 shrink-0 items-center justify-center rounded-sm transition-colors border cursor-pointer ${
            isHudActive
              ? 'bg-[#00FFFF]/20 text-[#00FFFF] border-[#00FFFF]/50 shadow-[0_0_15px_rgba(0,255,255,0.4)]'
              : 'bg-white/5 hover:bg-white/20 text-text-main hover:text-white border-transparent hover:border-white/20'
          }`}
          title="Toggle Vision HUD (Press 'H')"
          aria-label="Toggle Vision HUD"
        >
          <i className="fa-solid fa-vr-cardboard text-lg"></i>
        </motion.button>

        {/* Resume Download Dropdown / Button in Dock */}
        <div className="relative pointer-events-auto shrink-0" ref={resumeRef}>
          <motion.button
            whileHover={isReducedMotion ? undefined : { scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setResumeOpen((v) => !v)}
            aria-expanded={resumeOpen}
            aria-haspopup="menu"
            aria-label="Download Resume"
            className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center rounded-sm bg-[#00FFFF]/20 text-[#00FFFF] border border-[#00FFFF]/30 hover:bg-[#00FFFF]/40 transition-colors cursor-pointer"
          >
            <i className="fa-solid fa-file-arrow-down text-base sm:text-lg"></i>
          </motion.button>

          <AnimatePresence>
            {resumeOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.15, ease: [0.16, 1, 0.3, 1] } }}
                exit={{ opacity: 0, scale: 0.94, y: 4, transition: { duration: 0.1, ease: [0.7, 0, 0.84, 0] } }}
                className="origin-bottom-right absolute bottom-full mb-3 right-0 w-56 bg-[#0d1117]/95 border border-white/15 rounded-sm shadow-xl flex flex-col p-2 backdrop-blur-md"
              >
                <a href="/Steve_Wong_AI_Software_Engineer_Resume.pdf" target="_blank" download className="block px-4 py-2 text-sm font-mono tracking-wider text-accent-primary hover:text-white hover:bg-white/5 rounded-sm transition-colors">AI &amp; Software Eng</a>
                <a href="/Steve_Wong_Data_Science_Resume.pdf" target="_blank" download className="block px-4 py-2 text-sm font-mono tracking-wider text-[#00FFFF]/80 hover:text-[#00FFFF] hover:bg-white/5 rounded-sm transition-colors">Data Science / ML</a>
                <a href="/Steve_Wong_UIUX_Resume.pdf" target="_blank" download className="block px-4 py-2 text-sm font-mono tracking-wider text-[#00FFFF]/80 hover:text-[#00FFFF] hover:bg-white/5 rounded-sm transition-colors">UI / UX Design</a>
                <a href="/Steve_Wong_FullStack_Resume.pdf" target="_blank" download className="block px-4 py-2 text-sm font-mono tracking-wider text-[#00FFFF]/80 hover:text-[#00FFFF] hover:bg-white/5 rounded-sm transition-colors">Full-Stack SWE</a>
                <a href="/Steve_Wong_General_Resume.pdf" target="_blank" download className="block px-4 py-2 text-sm font-mono tracking-wider text-[#00FFFF]/80 hover:text-[#00FFFF] hover:bg-white/5 rounded-sm transition-colors">General / Data</a>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.nav>
    </div>
  );
}
