"use client";

import { motion, AnimatePresence } from 'motion/react';
import { useEffect } from 'react';

export default function OpenPanel({ project, isOpen, onClose }) {
  // Prevent scrolling on the body and support Escape key dismiss when open
  useEffect(() => {
    if (!isOpen) {
      document.body.style.overflow = 'unset';
      return;
    }

    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && project && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200]"
          />

          {/* Centered Modal */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="open-panel-title"
            initial={{ opacity: 0, scale: 0.96, y: "-46%", x: "-50%" }}
            animate={{
              opacity: 1,
              scale: 1,
              y: "-50%",
              x: "-50%",
              transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] },
            }}
            exit={{
              opacity: 0,
              scale: 0.96,
              y: "-48%",
              x: "-50%",
              transition: { duration: 0.13, ease: [0.7, 0, 0.84, 0] },
            }}
            className="fixed top-1/2 left-1/2 w-[90vw] max-w-3xl max-h-[90vh] bg-card-bg/95 backdrop-blur-xl border border-white/10 shadow-2xl z-[210] overflow-y-auto flex flex-col rounded-sm"
          >
            {/* Close Button */}
            <button
              type="button"
              aria-label="Close project details"
              onClick={onClose}
              className="absolute top-6 right-6 w-11 h-11 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white transition-all duration-150 z-10 backdrop-blur-md cursor-pointer"
            >
              <i className="fa-solid fa-xmark text-lg" aria-hidden="true"></i>
            </button>

            {/* Header Accent Banner */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.4 }}
              className="w-full h-56 bg-gradient-to-br from-accent-primary/15 via-[#0d1117] to-accent-secondary/15 relative flex items-center justify-center border-b border-white/10 overflow-hidden"
            >
              <div
                className="absolute inset-0 opacity-25 pointer-events-none"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.18) 1px, transparent 0)',
                  backgroundSize: '20px 20px',
                }}
              />
              <span className="text-6xl filter drop-shadow-xl scale-150" aria-hidden="true">
                {project.icon}
              </span>
            </motion.div>

            {/* Content Area */}
            <div className="p-6 md:p-8 flex flex-col flex-1">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.4 }}
              >
                <span className="text-xs font-mono tracking-wider uppercase text-[#00FFFF]/80 mb-2 block">
                  {project.category}
                </span>
                <h2 id="open-panel-title" className="text-2xl md:text-3xl font-bold text-white mb-6 tracking-tight">
                  {project.title}
                </h2>

                <div className="flex flex-wrap gap-2 mb-8">
                  {project.tags?.map((tag, i) => (
                    <span
                      key={i}
                      className="text-xs font-mono tracking-wider bg-white/5 text-[#00FFFF]/80 px-3 py-1.5 rounded-sm border border-white/10"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.4 }}
                className="mb-8 text-text-main/90 leading-relaxed font-light"
              >
                <div className="bg-white/5 p-5 rounded-sm border border-white/10 text-base">
                  {project.description}
                </div>
              </motion.div>

              {/* Action Buttons */}
              {(project.demoLink || project.codeLink) && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.4 }}
                  className="mt-auto pt-6 border-t border-white/10 flex flex-wrap gap-4"
                >
                  {project.demoLink && (
                    <a
                      href={project.demoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[200px] text-center bg-[#00FFFF]/20 text-[#00FFFF] py-3 px-6 rounded-sm font-mono tracking-wider font-semibold transition-all hover:bg-[#00FFFF]/30 hover:shadow-glow flex items-center justify-center gap-2 border border-[#00FFFF]/50"
                    >
                      {project.demoText || (
                        <>
                          Launch Demo <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                        </>
                      )}
                    </a>
                  )}
                  {project.codeLink && (
                    <a
                      href={project.codeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[150px] text-center bg-white/5 text-white py-3 px-6 rounded-sm font-mono tracking-wider transition-all hover:bg-white/10 border border-white/10 flex items-center justify-center gap-2"
                    >
                      View Code <i className="fa-brands fa-github" aria-hidden="true"></i>
                    </a>
                  )}
                </motion.div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
