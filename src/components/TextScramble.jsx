"use client";

import { useEffect, useState, useRef } from "react";
import { useStore } from "@/store/useStore";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";

export default function TextScramble({ text, className }) {
  const [displayText, setDisplayText] = useState(text);
  const [isTriggered, setIsTriggered] = useState(false);
  const requestRef = useRef();
  const isReducedMotion = useStore((s) => s.isReducedMotion);

  useEffect(() => {
    const handleStart = () => setIsTriggered(true);
    window.addEventListener("start-scramble", handleStart);
    return () => window.removeEventListener("start-scramble", handleStart);
  }, []);

  useEffect(() => {
    if (!isTriggered || isReducedMotion) {
      return;
    }

    let startTime;
    const duration = 2500;
    const length = text.length;

    const animate = (time) => {
      if (!startTime) startTime = time;
      const elapsed = time - startTime;
      const t = Math.min(elapsed / duration, 1);
      const progress = 1 - Math.pow(1 - t, 4);

      let currentText = "";
      for (let i = 0; i < length; i++) {
        const resolvePoint = (i / length) * 0.9;

        if (progress > resolvePoint) {
          currentText += text[i];
        } else if (text[i] === " ") {
          currentText += " ";
        } else {
          currentText += CHARS[Math.floor(Math.random() * CHARS.length)];
        }
      }

      setDisplayText(currentText);

      if (progress < 1) {
        requestRef.current = requestAnimationFrame(animate);
      }
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(requestRef.current);
  }, [isTriggered, isReducedMotion, text]);

  const renderedText = !isTriggered || isReducedMotion ? text : displayText;
  return <span className={className}>{renderedText}</span>;
}
