"use client";

import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { useGalleryStore } from '@/store/useGalleryStore';

export default function InitializerOverlay({ onStart }) {
  const [isStarted, setIsStarted] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);
  const introFinished = useGalleryStore((s) => s.isIntroFinished);

  useEffect(() => {
    if (introFinished) return;
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [introFinished]);

  const isHydrated = useStore((s) => s.isHydrated);
  const isReducedMotion = useStore((s) => s.isReducedMotion);
  const autoReason = useStore((s) => s.autoReason);
  const setMotionMode = useStore((s) => s.setMotionMode);
  const setAutoReduced = useStore((s) => s.setAutoReduced);

  useEffect(() => {
    const handleProgress = (e) => {
      setProgress(e.detail.progress);
    };
    window.addEventListener('three-load-progress', handleProgress);
    return () => window.removeEventListener('three-load-progress', handleProgress);
  }, []);

  const enterSite = useCallback(
    (withSound) => {
      if (isStarted) return;
      setIsStarted(true);

      if (withSound) {
        // Lazy-load intro audio only when user clicks INITIALIZE SEQUENCE
        try {
          const audio = new Audio('/sounds/animation_sound.mp3');
          audioRef.current = audio;
          audio.volume = 0;
          audio.play()
            .then(() => {
              let start = null;
              const fade = (now) => {
                if (audioRef.current !== audio) return;
                if (start === null) start = now;
                const t = Math.max(0, Math.min((now - start) / 2000, 1));
                audio.volume = Math.max(0, Math.min(1, t * 0.5));
                if (t < 1) requestAnimationFrame(fade);
              };
              requestAnimationFrame(fade);
            })
            .catch(() => {});
        } catch {
          // Ignore audio playback errors on restricted mobile browsers
        }
      } else {
        useGalleryStore.getState().setIntroFinished(true);
        window.dispatchEvent(new CustomEvent('start-scramble'));
      }

      onStart();
    },
    [isStarted, onStart]
  );

  // Auto-skip overlay when Reduced Motion / Lite Mode is active (e.g. slow Wi-Fi or OS preference)
  useEffect(() => {
    if (!isHydrated || (!isReducedMotion && autoReason !== 'webgl-unavailable')) return;
    if (isStarted) {
      useGalleryStore.getState().setIntroFinished(true);
    } else {
      const id = setTimeout(() => enterSite(false), 0);
      return () => clearTimeout(id);
    }
  }, [isHydrated, isReducedMotion, autoReason, isStarted, enterSite]);

  // Watchdog: if 3D scene hasn't finished loading within 3.5s, fall back to Lite Mode so the user is never stuck
  useEffect(() => {
    if (isStarted || progress >= 100) return;

    const timer = setTimeout(() => {
      setAutoReduced('load-timeout');
      enterSite(false);
    }, 3500);

    return () => clearTimeout(timer);
  }, [isStarted, progress, setAutoReduced, enterSite]);

  const handleStart = () => {
    enterSite(true);
  };

  const handleLiteMode = () => {
    setMotionMode('reduced');
    enterSite(false);
  };

  const isLoaded = progress >= 100;

  return (
    <AnimatePresence>
      {!isStarted && (
        <motion.div
          className="fixed inset-0 z-[10002] flex flex-col items-center justify-center bg-[#050505] px-6 text-center"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.7, 0, 0.84, 0] }}
        >
          <motion.div className="mb-4 text-white/70 font-mono tracking-widest text-sm">
            [ {progress.toString().padStart(3, '0')}% ]
          </motion.div>

          <motion.button
            onClick={handleStart}
            disabled={!isLoaded}
            className={`border border-white/20 px-8 py-4 tracking-[0.2em] font-fira text-sm transition-colors duration-500 ${
              isLoaded
                ? 'text-white hover:bg-white hover:text-black cursor-pointer'
                : 'text-white/30 opacity-50 pointer-events-none'
            }`}
            animate={isLoaded ? { opacity: [0.4, 1, 0.4] } : {}}
            transition={isLoaded ? { duration: 2.5, repeat: Infinity, ease: "easeInOut" } : {}}
            whileHover={isLoaded ? { scale: 1.05, opacity: 1 } : {}}
            whileTap={isLoaded ? { scale: 0.95 } : {}}
          >
            INITIALIZE SEQUENCE
          </motion.button>

          <button
            type="button"
            onClick={handleLiteMode}
            className="mt-6 text-xs font-mono tracking-wider text-white/50 hover:text-accent-primary underline underline-offset-4 transition-colors cursor-pointer"
          >
            Skip Intro &amp; Enter Lite Mode
          </button>

          {autoReason && (
            <p className="mt-3 text-[11px] font-mono text-white/40">
              Adjusting for connection/device ({autoReason})...
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
