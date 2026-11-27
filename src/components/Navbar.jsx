"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useGalleryStore } from '../store/useGalleryStore';
import { useStore } from '../store/useStore';

const MODE_LABELS = {
  auto: 'Auto',
  reduced: 'Lite',
  full: 'Full',
};

export default function Navbar() {
  const [clickCount, setClickCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);

  const setGravity = useGalleryStore((state) => state.setGravity);
  const isGravityEnabled = useGalleryStore((state) => state.isGravityEnabled);
  const motionMode = useStore((s) => s.motionMode);
  const isReducedMotion = useStore((s) => s.isReducedMotion);
  const autoReason = useStore((s) => s.autoReason);
  const cycleMotionMode = useStore((s) => s.cycleMotionMode);

  const holdTimerRef = useRef(null);
  const resumeRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (resumeRef.current && !resumeRef.current.contains(e.target)) {
        setResumeOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setResumeOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // 5-click activation reset timer
  useEffect(() => {
    if (clickCount > 0 && clickCount < 5) {
      const timer = setTimeout(() => setClickCount(0), 2000);
      return () => clearTimeout(timer);
    }
  }, [clickCount]);

  const handlePointerDown = useCallback((e) => {
    if (!isGravityEnabled) return;
    e.preventDefault();
    holdTimerRef.current = setTimeout(() => {
      setGravity(false);
      document.querySelectorAll('main h1, main h2, main h3, main p, main a, main li, main span, main strong, main .scroll-reveal').forEach((el) => {
        el.style.transition = 'transform 1.2s cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = '';
      });
    }, 600);
  }, [isGravityEnabled, setGravity]);

  const handlePointerUp = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const handleClick = useCallback((e) => {
    e.preventDefault();
    if (!isGravityEnabled) {
      setClickCount((prev) => {
        const next = prev + 1;
        if (next === 5) {
          setGravity(true);
          document.querySelectorAll('main h1, main h2, main h3, main p, main a, main li, main span, main strong, main .scroll-reveal').forEach((el, i) => {
            el.style.transition = `transform ${1.5 + Math.random() * 2}s cubic-bezier(0.55, 0, 1, 0.45)`;
            el.style.transformOrigin = 'center bottom';
            setTimeout(() => {
              el.style.transform = `translateY(${600 + Math.random() * 400}px) rotate(${(Math.random() - 0.5) * 30}deg)`;
            }, i * 30 + Math.random() * 200);
          });
          return 0;
        }
        return next;
      });
    }
  }, [isGravityEnabled, setGravity]);

  const modeBadge =
    motionMode === 'auto' && isReducedMotion
      ? `Auto (Lite)`
      : MODE_LABELS[motionMode];

  const modeIcon =
    motionMode === 'reduced' || (motionMode === 'auto' && isReducedMotion)
      ? 'fa-leaf'
      : motionMode === 'full'
        ? 'fa-wand-magic-sparkles'
        : 'fa-gauge-high';

  const modeColorClass =
    motionMode === 'reduced' || (motionMode === 'auto' && isReducedMotion)
      ? 'border-accent-green/50 text-accent-green bg-accent-green/10 hover:bg-accent-green/20'
      : motionMode === 'full'
        ? 'border-accent-secondary/50 text-accent-secondary bg-accent-secondary/10 hover:bg-accent-secondary/20'
        : 'border-accent-primary/40 text-accent-primary bg-accent-primary/10 hover:bg-accent-primary/20';

  return (
    <nav className="fixed top-0 left-0 w-full z-50 transition-all duration-300 py-3 md:py-4 bg-black/30 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 md:px-6 flex justify-between items-center gap-3">
        <a
          href="#"
          className="text-xl md:text-2xl font-bold text-white tracking-wide no-underline font-fira cursor-pointer select-none shrink-0"
          onClick={handleClick}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          Steve <span className="text-accent-primary">Wong</span>
        </a>

        {/* Desktop Nav */}
        <ul className="hidden lg:flex items-center gap-5 m-0 p-0 list-none">
          <li><a href="#featured" className="text-text-main text-sm font-medium hover:text-white transition-colors duration-200">Projects</a></li>
          <li><a href="#research" className="text-text-main text-sm font-medium hover:text-white transition-colors duration-200">Research</a></li>
          <li><a href="#ai-lab" className="text-text-main text-sm font-medium hover:text-white transition-colors duration-200">AI Lab</a></li>
          <li><a href="#experience" className="text-text-main text-sm font-medium hover:text-white transition-colors duration-200">Experience</a></li>
          <li><a href="#skills" className="text-text-main text-sm font-medium hover:text-white transition-colors duration-200">Skills</a></li>
          <li><a href="#contact" className="text-text-main text-sm font-medium hover:text-white transition-colors duration-200">Contact</a></li>
          <li>
            <button
              type="button"
              onClick={cycleMotionMode}
              title={
                autoReason && motionMode === 'auto'
                  ? `Animation mode: Auto (${autoReason}). Click to switch.`
                  : `Animation mode: ${MODE_LABELS[motionMode]}. Click to switch (Auto / Lite / Full).`
              }
              className={`px-3 py-1.5 rounded-md font-mono text-xs border transition-colors cursor-pointer flex items-center gap-1.5 ${modeColorClass}`}
            >
              <i className={`fa-solid ${modeIcon}`}></i>
              <span>{modeBadge}</span>
            </button>
          </li>
          <li className="relative" ref={resumeRef}>
            <button
              type="button"
              onClick={() => setResumeOpen((v) => !v)}
              aria-expanded={resumeOpen}
              aria-haspopup="menu"
              className="border border-accent-primary text-accent-primary px-4 py-2 rounded-md font-medium text-sm transition-all duration-300 hover:bg-accent-primary/10 cursor-pointer flex items-center gap-1.5"
            >
              Download Resume <i className="fa-solid fa-caret-down"></i>
            </button>
            <AnimatePresence>
              {resumeOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.15, ease: [0.16, 1, 0.3, 1] } }}
                  exit={{ opacity: 0, scale: 0.94, y: -4, transition: { duration: 0.1, ease: [0.7, 0, 0.84, 0] } }}
                  className="origin-top-right absolute right-0 top-full mt-2 w-52 bg-[#0d1117]/95 border border-card-border rounded-lg shadow-xl flex flex-col p-2 backdrop-blur-md"
                >
                  <a href="/Steve_Wong_AI_Software_Engineer_Resume.pdf" target="_blank" download className="block px-4 py-2 text-sm text-accent-primary hover:text-white hover:bg-white/5 rounded-md transition-colors font-medium">AI &amp; Software Engineer</a>
                  <a href="/Steve_Wong_Data_Science_Resume.pdf" target="_blank" download className="block px-4 py-2 text-sm text-text-main hover:text-white hover:bg-white/5 rounded-md transition-colors">Data Science / ML</a>
                  <a href="/Steve_Wong_UIUX_Resume.pdf" target="_blank" download className="block px-4 py-2 text-sm text-text-main hover:text-white hover:bg-white/5 rounded-md transition-colors">UI / UX Design</a>
                  <a href="/Steve_Wong_FullStack_Resume.pdf" target="_blank" download className="block px-4 py-2 text-sm text-text-main hover:text-white hover:bg-white/5 rounded-md transition-colors">Full-Stack SWE</a>
                  <a href="/Steve_Wong_General_Resume.pdf" target="_blank" download className="block px-4 py-2 text-sm text-text-main hover:text-white hover:bg-white/5 rounded-md transition-colors">General / Data</a>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        </ul>

        {/* Mobile / iPad Controls */}
        <div className="flex lg:hidden items-center gap-2">
          <button
            type="button"
            onClick={cycleMotionMode}
            className={`px-2.5 py-1.5 rounded-md font-mono text-xs border transition-colors cursor-pointer flex items-center gap-1.5 ${modeColorClass}`}
            aria-label="Toggle animation mode"
          >
            <i className={`fa-solid ${modeIcon}`}></i>
            <span>{modeBadge}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="w-10 h-10 flex items-center justify-center rounded-md border border-white/15 text-white bg-white/5"
          >
            <i className={`fa-solid ${mobileMenuOpen ? 'fa-xmark' : 'fa-bars'}`}></i>
          </button>
        </div>
      </div>

      {/* Mobile / iPad Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0d1117]/95 backdrop-blur-md px-4 py-4 flex flex-col gap-3">
          <a href="#featured" onClick={() => setMobileMenuOpen(false)} className="text-text-main hover:text-white py-1.5 text-sm font-medium">Projects Gallery</a>
          <a href="#research" onClick={() => setMobileMenuOpen(false)} className="text-text-main hover:text-white py-1.5 text-sm font-medium">Research Papers</a>
          <a href="#ai-lab" onClick={() => setMobileMenuOpen(false)} className="text-text-main hover:text-white py-1.5 text-sm font-medium">AI Lab</a>
          <a href="#experience" onClick={() => setMobileMenuOpen(false)} className="text-text-main hover:text-white py-1.5 text-sm font-medium">Work Experience</a>
          <a href="#skills" onClick={() => setMobileMenuOpen(false)} className="text-text-main hover:text-white py-1.5 text-sm font-medium">Skills &amp; Education</a>
          <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="text-text-main hover:text-white py-1.5 text-sm font-medium">Contact</a>
          <div className="border-t border-white/10 pt-3 flex flex-col gap-1.5">
            <span className="text-xs font-mono text-accent-primary uppercase tracking-wider">Resumes</span>
            <a href="/Steve_Wong_AI_Software_Engineer_Resume.pdf" target="_blank" download className="text-sm text-accent-primary hover:text-white py-1 font-medium">AI &amp; Software Engineer</a>
            <a href="/Steve_Wong_Data_Science_Resume.pdf" target="_blank" download className="text-sm text-text-main hover:text-white py-1">Data Science / ML</a>
            <a href="/Steve_Wong_UIUX_Resume.pdf" target="_blank" download className="text-sm text-text-main hover:text-white py-1">UI / UX Design</a>
            <a href="/Steve_Wong_FullStack_Resume.pdf" target="_blank" download className="text-sm text-text-main hover:text-white py-1">Full-Stack SWE</a>
            <a href="/Steve_Wong_General_Resume.pdf" target="_blank" download className="text-sm text-text-main hover:text-white py-1">General / Data</a>
          </div>
        </div>
      )}
    </nav>
  );
}
