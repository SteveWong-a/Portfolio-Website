"use client";

import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/store/useStore';

export default function CursorSpotlight() {
  const dotRef = useRef(null);
  const trailRefs = useRef([]);
  const spotlightRef = useRef(null);
  const isReducedMotion = useStore((s) => s.isReducedMotion);
  const [isFinePointer, setIsFinePointer] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia ? window.matchMedia('(pointer: fine)') : null;
    const update = () => setIsFinePointer(mql ? mql.matches : false);
    update();
    if (mql) mql.addEventListener('change', update);
    return () => {
      if (mql) mql.removeEventListener('change', update);
    };
  }, []);

  const enabled = isFinePointer && !isReducedMotion;

  useEffect(() => {
    if (!enabled) {
      document.body.classList.remove('custom-cursor-active');
      return;
    }

    document.body.classList.add('custom-cursor-active');

    let mouse = { x: -1000, y: -1000 };
    let smoothMouse = { x: -1000, y: -1000 };
    let isHovering = false;
    let currentScale = 1;

    const trail = Array.from({ length: 20 }, () => ({ x: -1000, y: -1000 }));

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;

      const target = e.target;
      isHovering = !!(
        target &&
        target.closest &&
        (target.closest('a') ||
          target.closest('button') ||
          target.closest('[role="button"]') ||
          target.closest('.cursor-pointer'))
      );
    };

    const handleMouseLeave = () => {
      mouse = { x: -1000, y: -1000 };
    };

    window.addEventListener('pointermove', handleMouseMove, { passive: true });
    window.addEventListener('pointerleave', handleMouseLeave);

    let rafId;
    const render = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const targetScale = isHovering ? 10 : 1;
      currentScale += (targetScale - currentScale) * 0.2;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0) translate(-50%, -50%) scale(${currentScale})`;
        dotRef.current.style.backgroundColor = isHovering
          ? 'rgba(255, 255, 255, 0.8)'
          : 'rgba(255, 255, 255, 1)';
      }

      for (let i = 0; i < trail.length; i++) {
        const point = trail[i];
        const prev = i === 0 ? mouse : trail[i - 1];

        if (isHovering) {
          point.x += (mouse.x - point.x) * 0.4;
          point.y += (mouse.y - point.y) * 0.4;
        } else {
          point.x += (prev.x - point.x) * 0.45;
          point.y += (prev.y - point.y) * 0.45;
        }

        if (trailRefs.current[i]) {
          const el = trailRefs.current[i];
          const scale = 1 - i / trail.length;
          const opacity = isHovering ? 0 : scale * 0.8;

          el.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%) scale(${scale})`;
          el.style.opacity = opacity;
        }
      }

      smoothMouse.x += (mouse.x - smoothMouse.x) * 0.15;
      smoothMouse.y += (mouse.y - smoothMouse.y) * 0.15;

      if (spotlightRef.current) {
        spotlightRef.current.style.background = `radial-gradient(circle at ${smoothMouse.x}px ${smoothMouse.y}px, rgba(88, 166, 255, 0.08) 0%, transparent 500px)`;
      }

      rafId = requestAnimationFrame(render);
    };
    render();

    return () => {
      document.body.classList.remove('custom-cursor-active');
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMouseMove);
      window.removeEventListener('pointerleave', handleMouseLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={spotlightRef}
        className="fixed inset-0 pointer-events-none z-[99998]"
      />

      {Array.from({ length: 20 }).map((_, i) => (
        <div
          key={i}
          ref={(el) => (trailRefs.current[i] = el)}
          className="fixed top-0 left-0 w-1.5 h-1.5 bg-white rounded-full pointer-events-none z-[99999]"
          style={{ mixBlendMode: 'difference', opacity: 0 }}
        />
      ))}

      <div
        ref={dotRef}
        className="fixed top-0 left-0 w-1 h-1 bg-white rounded-full pointer-events-none z-[100000]"
        style={{ mixBlendMode: 'difference' }}
      />
    </>
  );
}
