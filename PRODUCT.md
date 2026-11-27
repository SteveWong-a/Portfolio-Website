# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** Tech recruiters and engineering hiring managers evaluating Steve Wong for Software Engineering, AI/ML, Data Science, and UI/UX internships.
- **Secondary:** Research mentors, professors, and collaborators reviewing published work and live ML deployments.
- **Job to be done:** Quickly verify technical depth, real shipped projects, published research credentials, and download the role-specific resume matching the open role—even on constrained Wi-Fi, laptops, or mobile/iPad devices.

## Product Purpose

Present Steve Wong's engineering portfolio, live AI/ML deployments, published research, and work experience in an interactive web experience that converts recruiter and hiring-manager visits into interview outreach and resume downloads.

## Positioning

Combines an interactive 3D/WebGL narrative and playful engineering Easter eggs with live embedded AI/ML deployments (Render & Hugging Face Spaces), peer-reviewed/published research (NASA MARS DOI, Vanderbilt Young Scientist Journal), and four role-tailored PDF resumes—backed by an adaptive Auto/Lite/Full performance system for reliable loading on any connection or device.

## Operating Context

- Visitors frequently open the portfolio from LinkedIn, resumes, or mobile/iPad devices on campus, conference, or limited Wi-Fi networks.
- Recruiters expect immediate access to role-specific PDFs, GitHub/Hugging Face/LinkedIn links, project details, and scannable experience/skills without getting blocked by heavy 3D initialization.

## Capabilities and Constraints

- **Adaptive Performance (`Auto` / `Lite` / `Full`):** Auto-detects slow Wi-Fi (`navigator.connection`, navigation timing, and a 3.5s load-timeout watchdog), `prefers-reduced-motion`, and WebGL availability; allows manual override in both Navbar and Dock, persisted in `localStorage`.
- **Resumes:** Keep all 4 role-specific PDFs (`Data Science / ML`, `UI / UX Design`, `Full-Stack SWE`, `General / Data`) accessible from both the top Navbar and bottom Dock.
- **Interactive AI Lab:** Embedded Gradio / Hugging Face Spaces (`Sketch Retrieval`, `GazeAnywhere`, `AI Drawing Predictor`) with lazy loading and click-to-load deferral in Lite Mode.
- **Interactive Easter Eggs:** Preserve Vision HUD mode (`H` key / Dock toggle), Gravity mode (5-click logo / long-press revert), Glitch (`glitch` sequence), and Black Hole (`Shift` + click/drag).
- **Factual Accuracy:** Preserve all real dates, metrics, affiliations (UIUC Grainger Engineering CS 2026+, Readyfly AI, UCLA COSMOS, NASA GMU, DIYA Vanderbilt, BSA Eagle Scout), and external URLs without inventing claims.

## Brand Commitments

- **Identity:** Steve Wong — Computer Science at UIUC, Software Engineer & AI Researcher.
- **Contact:** `stevealphawong@gmail.com`, LinkedIn (`steveawong`), GitHub (`SteveWong-a`), Hugging Face (`SteveaWong`).

## Evidence on Hand

- **Resumes (`public/`):** `Steve_Wong_AI_Software_Engineer_Resume.pdf`, `Steve_Wong_Data_Science_Resume.pdf`, `Steve_Wong_UIUX_Resume.pdf`, `Steve_Wong_FullStack_Resume.pdf`, `Steve_Wong_General_Resume.pdf`.
- **Media (`public/`):** `boyscout.webp`, `telescope 3d.webp`, `og-image.jpg`, `sounds/animation_sound.mp3`, `sounds/tick.mp3`.
- **Published & Live Links:** Vanderbilt Young Scientist Journal paper, NASA MARS DOI (`10.13021/MARS/15188`), Hydrio web app, Swimming Lap Splits Tracker, Hugging Face `smolvlm-temporal-checkpoints`, GitHub `Progessive-Vision-Language-Model`, Render/HF Gradio demos.

## Product Principles

1. **Never block the visitor:** Content, navigation, and resumes must load fast and remain accessible even on slow Wi-Fi, integrated GPUs, or iPad/mobile Safari.
2. **Proof over hype:** Lead with real shipped apps, live ML demos, and published research rather than generic claims.
3. **Role-specific clarity:** Make it effortless for a recruiter to grab the exact resume and inspect relevant projects for SWE, AI/ML, Data Science, or UI/UX.
4. **Craft with an escape hatch:** Rich 3D/WebGL and Easter eggs elevate the experience when hardware and network allow, and gracefully step aside when they don't.

## Accessibility & Inclusion

- Respect OS `prefers-reduced-motion` and provide an in-app Lite Mode toggle.
- Maintain touch-friendly navigation and dropdowns on iPad/mobile, and preserve the native pointer on touch/fine-pointer fallback states.
