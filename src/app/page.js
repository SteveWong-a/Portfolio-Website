"use client";

import { useEffect, useRef, useState } from 'react';
import { inView, animate } from 'motion';
import Dock from '@/components/Dock';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import ProjectCard from '@/components/ProjectCard';
import dynamic from 'next/dynamic';
const ThreeBackground = dynamic(() => import('@/components/ThreeBackground'), { ssr: false });
import InitializerOverlay from '@/components/InitializerOverlay';
import OpenPanel from '@/components/OpenPanel';
import CursorSpotlight from '@/components/CursorSpotlight';
import { useStore } from '@/store/useStore';
import AILab from '@/components/AILab';
import FlowingGallery from '@/components/FlowingGallery';
import VisionHudOverlay from '@/components/VisionHudOverlay';
import PerformanceWatcher from '@/components/PerformanceWatcher';
import VisitorConstellation from '@/components/VisitorConstellation';

const RESEARCH_PAPERS = [
  {
    category: "Machine Learning & Econometrics",
    venue: "Vanderbilt Young Scientist Journal",
    icon: <i className="fa-solid fa-chart-line" style={{ color: 'var(--color-accent-green)' }} aria-hidden="true"></i>,
    title: "Identifying Reliable Clients for Microlending: A Data-Driven Approach",
    description: "Research paper published in the Vanderbilt Young Scientist Journal (DIYA & Vanderbilt). Developed machine learning risk classification models removing credit-history bias to help financial institutions safely serve underserved communities.",
    tags: ["Python", "Scikit-Learn", "Predictive Modeling", "Data Analysis"],
    demoLink: "https://wp0.vanderbilt.edu/youngscientistjournal/article/identifying-reliable-clients-for-microlending-a-data-driven-approach",
    demoText: <>Read Published Paper <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></>
  },
  {
    category: "Astrophysics & Data Analysis",
    venue: "NASA MARS Repository · DOI: 10.13021/MARS/15188",
    icon: <i className="fa-solid fa-satellite" style={{ color: 'var(--color-accent-secondary)' }} aria-hidden="true"></i>,
    title: "NASA GMU Exoplanet Transit Research (TOI-3649.01)",
    description: "Published astronomical research analyzing exoplanet candidate transit observations from the GMU Telescope. Mastered AstroImageJ for multi-aperture photometry and transit depth modeling, classifying TOI-3649.01 within the MARS repository in collaboration with NASA and GMU mentors.",
    tags: ["Python", "AstroImageJ", "Photometry", "NASA MARS Repository"],
    demoLink: "https://doi.org/10.13021/MARS/15188",
    demoText: <>Read Research Paper (DOI) <i className="fa-solid fa-book-open" aria-hidden="true"></i></>
  }
];

const FEATURED_PROJECTS = [
  {
    category: "Civic Tech & Web",
    icon: <i className="fa-solid fa-bus" style={{ color: 'var(--color-accent-secondary)' }}></i>,
    title: "School Traffic & Transit Platform",
    description: "MTC Norman Mineta Transportation Project Bronze Award-winning platform. Researched Bay Area transit accessibility, designed an LLM-powered transit navigation tool, and presented recommendations to SF City Council members.",
    tags: ["Wix / Web", "Transit LLM", "MTC Bronze Award"],
    demoLink: "https://steveawong.wixsite.com/transform-transport",
    demoText: <>Visit Transit Blog <i className="fa-solid fa-arrow-up-right-from-square"></i></>
  },
  {
    category: "Education & Web Design",
    icon: <i className="fa-solid fa-laptop-code" style={{ color: 'var(--color-accent-green)' }}></i>,
    title: "Academic Leadership Web Portals",
    description: "Designed and managed web portals and digital materials for Dougherty Valley High School's Academic Leadership program, streamlining peer tutoring scheduling, student resources, and community outreach.",
    tags: ["Web Design", "Tutoring Portal", "DVHS Leadership"]
  },
];

const OTHER_PROJECTS = [
  {
    category: "Web Application & Health Tech",
    icon: <i className="fa-solid fa-glass-water" style={{ color: 'var(--color-accent-primary)' }}></i>,
    title: "Hydrio — Water Intake Tracker",
    description: "A real-time web application designed to help users establish healthy hydration habits. Features real-time water logging, customizable daily goals, interactive hydration visualizers, automated reminder triggers, and user account persistence.",
    tags: ["JavaScript", "Firebase", "HTML5/CSS3", "Responsive Web"],
    demoLink: "https://water-drinking-reminder-933bf.web.app/",
    demoText: <>Launch Application <i className="fa-solid fa-arrow-up-right-from-square"></i></>
  },
  {
    category: "Sports Analytics Web App",
    icon: <i className="fa-solid fa-stopwatch" style={{ color: 'var(--color-accent-primary)' }}></i>,
    title: "Swimming Lap Splits Tracker",
    description: "Full-stack web application built for competitive swim coaches and athletes to record, track, and visualize lap split times, race pace distributions, and swimmer progression metrics over time.",
    tags: ["JavaScript", "Firebase Auth & Database", "Data Analytics"],
    demoLink: "https://swimming-splits.web.app/login",
    demoText: <>Launch Swimming App <i className="fa-solid fa-arrow-up-right-from-square"></i></>
  },
  {
    category: "Engineering & Community Leadership",
    icon: <i className="fa-solid fa-campground" style={{ color: 'var(--color-accent-primary)' }}></i>,
    title: "Eagle Scout Sports Storage Project",
    description: "Directed a 120-hour engineering leadership project managing material budget, design, and directing 430+ volunteer hours to build custom weatherproof sports storage structures for IFGF Church.",
    tags: ["BSA Eagle Scout", "Project Management", "430+ Vol. Hours"]
  },
  {
    category: "Machine Learning & Vision Models",
    icon: <i className="fa-solid fa-eye" style={{ color: 'var(--color-accent-green)' }}></i>,
    title: "Progressive Vision Language Model",
    description: "Developed and trained a progressive vision-language model using temporal checkpoints. Integrated with Hugging Face for robust model deployment and inference.",
    tags: ["PyTorch", "Vision Language Model", "Hugging Face"],
    demoLink: "https://huggingface.co/SteveaWong/smolvlm-temporal-checkpoints",
    demoText: <>View Checkpoints <i className="fa-solid fa-arrow-up-right-from-square"></i></>,
    codeLink: "https://github.com/SteveWong-a/Progessive-Vision-Language-Model"
  }
];

const EXPERIENCES = [
  {
    category: "Data Analyst and Researcher",
    icon: <i className="fa-solid fa-database" style={{ color: 'var(--color-accent-primary)' }}></i>,
    title: "Readyfly AI Startup",
    description: "November 2023 – August 2026. Designed and implemented data cleanup and sorting algorithms for a large dataset of job listings. Developed a database schema and queries to organize and retrieve job listing data. Automated data processing and visualization using Python scripts. Collaborated with team members to integrate data analysis into an AI Job report.",
    tags: ["Python", "Data Analysis", "SQL / Databases", "Automation"]
  },
  {
    category: "Student Researcher @COSMOS",
    icon: <i className="fa-solid fa-brain" style={{ color: 'var(--color-accent-secondary)' }}></i>,
    title: "UCLA",
    description: "July 2025 – August 2025. Modeled rat neural spatial navigation by applying single and multi-layer perceptrons to decode complex biological place-cell signals. Collaborated within a brain-inspired computing cohort to analyze direction-sensing data, bridging biological neural networks with computational models.",
    tags: ["Machine Learning", "Perceptrons", "Neural Networks", "Biological Computing"]
  }
];

export default function Home() {
  const [selectedProject, setSelectedProject] = useState(null);
  const [isStarted, setIsStarted] = useState(false);
  const setPanelOpen = useStore((state) => state.setPanelOpen);
  const isHudActive = useStore((state) => state.isHudActive);
  const toggleHud = useStore((state) => state.toggleHud);
  const isReducedMotion = useStore((state) => state.isReducedMotion);
  const isHydrated = useStore((state) => state.isHydrated);

  useEffect(() => {
    setPanelOpen(!!selectedProject);
  }, [selectedProject, setPanelOpen]);

  useEffect(() => {
    console.log(
      `%c
   _____ _______ ________      ________ 
  / ____|__   __|  ____\\ \\    / /  ____|
 | (___    | |  | |__   \\ \\  / /| |__   
  \\___ \\   | |  |  __|   \\ \\/ / |  __|  
  ____) |  | |  | |____   \\  /  | |____ 
 |_____/   |_|  |______|   \\/   |______|
                                        
 Ah, a fellow developer! Looking under the hood? 
 Try typing the Konami Code... 
 Or maybe try typing 'glitch' ;)
      `,
      'color: #00FF41; font-family: monospace; font-size: 14px; font-weight: bold;'
    );
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger if user is typing in an input
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 'h') {
        toggleHud();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleHud]);

  useEffect(() => {
    if (isReducedMotion) {
      document.querySelectorAll('.scroll-reveal').forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    // Scroll reveal animation using Motion
    const stop = inView(".scroll-reveal:not(header.hero.scroll-reveal, header.hero *)", (element) => {
      animate(
        element,
        { opacity: 1, y: [40, 0] },
        { type: "spring", bounce: 0.15, visualDuration: 0.7, delay: 0.1 }
      );
      return () => { };
    });
    return () => {
      if (typeof stop === 'function') stop();
    };
  }, [isReducedMotion]);

  return (
    <>
      <PerformanceWatcher />
      <InitializerOverlay onStart={() => setIsStarted(true)} />
      {isHydrated && !isReducedMotion && <ThreeBackground isStarted={isStarted} />}
      <CursorSpotlight />

      <Navbar />
      <Dock />
      <OpenPanel isOpen={!!selectedProject} project={selectedProject} onClose={() => setSelectedProject(null)} />
      <VisionHudOverlay />

      <main
        className={`max-w-6xl mx-auto px-6 pt-24 pb-24 relative z-10 transition-all duration-1000 ${isHudActive ? 'contrast-[1.2] brightness-90 hue-rotate-90 saturate-[1.5]' : ''
          }`}
      >
        <div data-hud-target="HERO_SECTION">
          <Hero />
        </div>

        <FlowingGallery projects={[...FEATURED_PROJECTS, ...OTHER_PROJECTS]} onSelectProject={setSelectedProject} />

        {/* Research Papers */}
        <section id="research" className="pt-24 mt-20 border-t border-card-border/50">
          <div className="mb-12 scroll-reveal">
            <h2 className="text-3xl font-bold text-white mb-2 font-fira tracking-tight">Research Papers</h2>
            <p className="text-text-muted">Peer-reviewed publications and astronomical data analysis.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {RESEARCH_PAPERS.map((paper, idx) => (
              <article
                key={idx}
                data-hud-target="RESEARCH_PAPER"
                className="relative group overflow-hidden bg-white/5 backdrop-blur-md border border-white/10 rounded-sm p-8 scroll-reveal hover:-translate-y-1 hover:shadow-glow hover:border-accent-secondary/50 transition-all duration-300 flex flex-col"
              >
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1px] bg-gradient-to-r from-transparent via-accent-secondary to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
                <div className="flex justify-between items-start gap-4 mb-3">
                  <span className="text-xs font-mono tracking-wider uppercase text-accent-primary/80">
                    {paper.category}
                  </span>
                  <span className="text-xl shrink-0">{paper.icon}</span>
                </div>
                <p className="text-xs font-mono text-accent-secondary/90 mb-3">
                  {paper.venue}
                </p>
                <h3 className="text-xl md:text-2xl font-bold text-white mb-3 tracking-tight group-hover:text-accent-secondary transition-colors">
                  {paper.title}
                </h3>
                <p className="text-sm text-text-main/85 leading-relaxed font-light mb-6">
                  {paper.description}
                </p>
                <div className="flex flex-wrap gap-2 mb-6">
                  {paper.tags.map((tag, tIdx) => (
                    <span
                      key={tIdx}
                      className="text-xs font-mono tracking-wider text-accent-primary/80 bg-white/5 px-2.5 py-1 rounded-sm border border-white/10"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-auto pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href={paper.demoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-mono tracking-wider text-accent-primary hover:text-white transition-colors"
                  >
                    {paper.demoText}
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedProject(paper)}
                    className="text-xs font-mono tracking-wider text-text-muted hover:text-white transition-colors cursor-pointer"
                  >
                    View Abstract <i className="fa-solid fa-expand ml-1" aria-hidden="true"></i>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <AILab />

        {/* Work Experience */}
        <section id="experience" className="pt-24 mt-20 border-t border-card-border/50">
          <div className="mb-12 scroll-reveal">
            <h2 className="text-3xl font-bold text-white mb-2 font-fira tracking-tight">Work Experience</h2>
            <p className="text-text-muted">Professional internships and research roles.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {EXPERIENCES.map((proj, idx) => (
              <ProjectCard key={idx} {...proj} onClick={() => setSelectedProject(proj)} />
            ))}
          </div>
        </section>

        {/* Skills & Education */}
        <section id="skills" className="pt-24 mt-20 border-t border-card-border/50">
          <div className="mb-12 scroll-reveal">
            <h2 className="text-3xl font-bold text-white mb-2 font-fira tracking-tight">Skills &amp; Education</h2>
            <p className="text-text-muted">Technical proficiencies, academic background, and leadership roles.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div data-hud-target="EDUCATION" className="relative group overflow-hidden bg-white/5 backdrop-blur-md border border-white/10 rounded-sm p-8 scroll-reveal hover:-translate-y-1 hover:shadow-glow hover:border-accent-primary/50 transition-all duration-300">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1px] bg-gradient-to-r from-transparent via-accent-primary to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
              <div className="absolute inset-0 z-[-1] opacity-5 bg-gradient-to-br from-white/10 to-transparent transition-opacity group-hover:opacity-10"></div>
              <h3 className="text-xl font-bold text-white mb-6 border-b border-white/10 pb-4 relative z-10"><i className="fa-solid fa-university" style={{ color: 'var(--color-accent-primary)' }}></i> Education</h3>
              <ul className="space-y-4 relative z-10">
                <li className="flex flex-col">
                  <strong className="text-text-bold">UIUC (Grainger Engineering)</strong>
                  <span className="text-text-muted text-sm font-mono text-cyan-400/80 tracking-wider mt-1">Computer Science (2026+)</span>
                </li>
                <li className="flex flex-col">
                  <strong className="text-text-bold">Dougherty Valley High School</strong>
                  <span className="text-text-muted text-sm font-mono text-cyan-400/80 tracking-wider mt-1">Senior / High Honors</span>
                </li>
                <li className="flex flex-col">
                  <strong className="text-text-bold">Community College Coursework</strong>
                  <span className="text-text-muted text-sm font-mono text-cyan-400/80 tracking-wider mt-1">DVC & Compton (CS & Math)</span>
                </li>
              </ul>
            </div>

            <div data-hud-target="SKILLS" className="relative group overflow-hidden bg-white/5 backdrop-blur-md border border-white/10 rounded-sm p-8 scroll-reveal hover:-translate-y-1 hover:shadow-glow hover:border-accent-secondary/50 transition-all duration-300">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1px] bg-gradient-to-r from-transparent via-accent-secondary to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
              <div className="absolute inset-0 z-[-1] opacity-5 bg-gradient-to-br from-white/10 to-transparent transition-opacity group-hover:opacity-10"></div>
              <h3 className="text-xl font-bold text-white mb-6 border-b border-white/10 pb-4 relative z-10"><i className="fa-solid fa-code" style={{ color: 'var(--color-accent-secondary)' }}></i> Languages & Frameworks</h3>
              <ul className="space-y-4 relative z-10">
                <li className="flex flex-col">
                  <strong className="text-text-bold">Programming Languages</strong>
                  <span className="text-text-muted text-sm font-mono text-cyan-400/80 tracking-wider mt-1">Python, C++, JavaScript, C, Assembly</span>
                </li>
                <li className="flex flex-col">
                  <strong className="text-text-bold">AI & Data Science</strong>
                  <span className="text-text-muted text-sm font-mono text-cyan-400/80 tracking-wider mt-1">PyTorch, CNNs, OpenCV, Pandas, NumPy</span>
                </li>
                <li className="flex flex-col">
                  <strong className="text-text-bold">Web & Cloud</strong>
                  <span className="text-text-muted text-sm font-mono text-cyan-400/80 tracking-wider mt-1">HTML5/CSS3, Firebase, Git, Hugging Face</span>
                </li>
              </ul>
            </div>

            <div data-hud-target="EXPERIENCE" className="relative group overflow-hidden bg-white/5 backdrop-blur-md border border-white/10 rounded-sm p-8 scroll-reveal hover:-translate-y-1 hover:shadow-glow hover:border-cyan-400/50 transition-all duration-300">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
              <div className="absolute inset-0 z-[-1] opacity-5 bg-gradient-to-br from-white/10 to-transparent transition-opacity group-hover:opacity-10"></div>
              <h3 className="text-xl font-bold text-white mb-6 border-b border-white/10 pb-4 relative z-10"><i className="fa-solid fa-briefcase text-cyan-400"></i> Experience & Honors</h3>
              <ul className="space-y-4 relative z-10">
                <li className="flex flex-col">
                  <strong className="text-text-bold">Readyfly AI Startup</strong>
                  <span className="text-text-muted text-sm font-mono text-cyan-400/80 tracking-wider mt-1">Data Analyst Intern (Nov 2023 – Aug 2026)</span>
                </li>
                <li className="flex flex-col">
                  <strong className="text-text-bold">Research Internships</strong>
                  <span className="text-text-muted text-sm font-mono text-cyan-400/80 tracking-wider mt-1">NASA GMU & DIYA Vanderbilt</span>
                </li>
                <li className="flex flex-col">
                  <strong className="text-text-bold">Boy Scouts of America</strong>
                  <span className="text-text-muted text-sm font-mono text-cyan-400/80 tracking-wider mt-1">BSA Eagle Scout & Troop Guide</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section id="contact" className="pt-24 mt-20 border-t border-card-border/50">
          <div data-hud-target="CONTACT_TERMINAL" className="bg-white/5 backdrop-blur-md border border-white/10 rounded-sm p-12 text-center scroll-reveal hover:shadow-[0_0_40px_rgba(88,166,255,0.2)] transition-shadow duration-500 relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent-primary via-accent-secondary to-cyan-400"></div>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
            <h2 className="text-3xl font-bold text-white mb-4">Let&apos;s Connect</h2>
            <p className="text-text-muted mb-8 max-w-xl mx-auto">Feel free to reach out for research opportunities, software engineering collaborations, or project inquiries!</p>
            <div className="flex flex-wrap justify-center gap-4 mb-8">
              <a href="mailto:stevealphawong@gmail.com" className="bg-white/10 border border-white/10 text-white px-6 py-3 rounded-full font-medium hover:bg-white/20 transition-colors inline-flex items-center gap-2">
                <i className="fa-solid fa-paper-plane"></i> stevealphawong@gmail.com
              </a>
            </div>
            <div className="flex flex-wrap justify-center gap-6">
              <a href="https://www.linkedin.com/in/steveawong/" target="_blank" className="text-text-muted hover:text-white transition-colors inline-flex items-center gap-2 text-lg">
                <i className="fa-brands fa-linkedin"></i> LinkedIn
              </a>
              <a href="https://github.com/SteveWong-a" target="_blank" className="text-text-muted hover:text-white transition-colors inline-flex items-center gap-2 text-lg">
                <i className="fa-brands fa-github"></i> GitHub
              </a>
              <a href="https://huggingface.co/SteveaWong" target="_blank" className="text-text-muted hover:text-white transition-colors inline-flex items-center gap-2 text-lg">
                <i className="fa-solid fa-robot"></i> Hugging Face
              </a>
            </div>
          </div>
        </section>

        <VisitorConstellation />

        <footer className="text-center py-12 pb-28 mt-20 text-text-muted text-sm border-t border-card-border/50">
          <p>© {new Date().getFullYear()} Steve Wong. Built with Next.js, Tailwind CSS, Three.js, and Motion.</p>
        </footer>
      </main>
    </>
  );
}
