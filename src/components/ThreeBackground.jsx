// ============================================================
// Antigravity Slope Field — Three.js Loading Sequence
// A GPU-accelerated particle morphing intro for Steve Wong's portfolio
// ============================================================

"use client";
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { useReducedMotion, useScroll, useVelocity, useSpring } from 'motion/react';
import { useStore } from '@/store/useStore';
import { useGalleryStore } from '@/store/useGalleryStore';
import { CONSTELLATION_DESIGNS, CONSTELLATION_MAP, resolveVisitorDesign } from '@/lib/constellations';

export default function ThreeBackground({ isStarted }) {
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const dialogRef = useRef(null);
    const scrollerRef = useRef(null);
    const scrubRef = useRef(null);
    const finishRef = useRef(null);
    const introFinished = useGalleryStore((state) => state.isIntroFinished);

    const isPanelOpen = useStore(state => state.isPanelOpen);
    const isPanelOpenRef = useRef(isPanelOpen);
    const shouldReduceMotion = useReducedMotion();
    const reduceMotionRef = useRef(shouldReduceMotion);

    // Framer Motion scroll velocity tracking
    const { scrollY } = useScroll();
    const scrollVelocity = useVelocity(scrollY);
    const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 400 });

    useEffect(() => {
        isPanelOpenRef.current = isPanelOpen;
    }, [isPanelOpen]);

    useEffect(() => {
        reduceMotionRef.current = shouldReduceMotion;
    }, [shouldReduceMotion]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!isStarted || introFinished || !dialog) return;
        dialog.showModal();
        scrollerRef.current.focus({ preventScroll: true });
        return () => dialog.close();
    }, [isStarted, introFinished]);

    useEffect(() => {
        if (!canvasRef.current || !containerRef.current) return;

        let animationId;
        let disposed = false;


        // --- Configuration ---
        const isMobileOrTablet = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 1024;
        const PARTICLE_COUNT = isMobileOrTablet ? 5000 : 16000;
        const BG_PARTICLE_COUNT = isMobileOrTablet ? 2000 : 8000;
        const SHAPE_SCALE = 12;
        const usePostProcessing = !isMobileOrTablet;

        // --- DOM References ---
        const container = containerRef.current;
        const canvas = canvasRef.current;

        if (!container || !canvas) return;

        // ============================================================
        // 1. SIMPLEX NOISE (Compact 3D implementation)
        // ============================================================
        const SimplexNoise = (function () {
            const grad3 = [
                [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
                [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
                [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]
            ];
            const p = [];
            for (let i = 0; i < 256; i++) p[i] = Math.floor(Math.random() * 256);
            const perm = new Array(512);
            for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

            function dot3(g, x, y, z) { return g[0] * x + g[1] * y + g[2] * z; }

            return function noise3D(xin, yin, zin) {
                const F3 = 1.0 / 3.0, G3 = 1.0 / 6.0;
                const s = (xin + yin + zin) * F3;
                const i = Math.floor(xin + s), j = Math.floor(yin + s), k = Math.floor(zin + s);
                const t = (i + j + k) * G3;
                const X0 = i - t, Y0 = j - t, Z0 = k - t;
                const x0 = xin - X0, y0 = yin - Y0, z0 = zin - Z0;

                let i1, j1, k1, i2, j2, k2;
                if (x0 >= y0) {
                    if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
                    else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
                    else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
                } else {
                    if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
                    else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
                    else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
                }

                const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
                const x2 = x0 - i2 + 2.0 * G3, y2 = y0 - j2 + 2.0 * G3, z2 = z0 - k2 + 2.0 * G3;
                const x3 = x0 - 1.0 + 3.0 * G3, y3 = y0 - 1.0 + 3.0 * G3, z3 = z0 - 1.0 + 3.0 * G3;

                const ii = i & 255, jj = j & 255, kk = k & 255;
                const gi0 = perm[ii + perm[jj + perm[kk]]] % 12;
                const gi1 = perm[ii + i1 + perm[jj + j1 + perm[kk + k1]]] % 12;
                const gi2 = perm[ii + i2 + perm[jj + j2 + perm[kk + k2]]] % 12;
                const gi3 = perm[ii + 1 + perm[jj + 1 + perm[kk + 1]]] % 12;

                let n0, n1, n2, n3;
                let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
                n0 = t0 < 0 ? 0.0 : (t0 *= t0, t0 * t0 * dot3(grad3[gi0], x0, y0, z0));
                let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
                n1 = t1 < 0 ? 0.0 : (t1 *= t1, t1 * t1 * dot3(grad3[gi1], x1, y1, z1));
                let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
                n2 = t2 < 0 ? 0.0 : (t2 *= t2, t2 * t2 * dot3(grad3[gi2], x2, y2, z2));
                let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
                n3 = t3 < 0 ? 0.0 : (t3 *= t3, t3 * t3 * dot3(grad3[gi3], x3, y3, z3));

                return 32.0 * (n0 + n1 + n2 + n3);
            };
        })();

        // ============================================================
        // 2. PARAMETRIC SHAPE GENERATORS
        // ============================================================

        function createEmptyArray(count) {
            return new Float32Array(count * 3);
        }

        function getStarSystemPositions(particleCount) {
            const arr = new Float32Array(particleCount * 3);
            const coreCount = Math.floor(particleCount * 0.4);
            const ring1Count = Math.floor(particleCount * 0.3);
            const ring2Count = particleCount - coreCount - ring1Count;

            // Core Sphere
            for (let i = 0; i < coreCount; i++) {
                const u = Math.random();
                const v = Math.random();
                const theta = u * 2.0 * Math.PI;
                const phi = Math.acos(2.0 * v - 1.0);
                const r = Math.pow(Math.random(), 0.3) * 6; // Dense core
                arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
                arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
                arr[i * 3 + 2] = r * Math.cos(phi);
            }

            // Ring 1 (Tilted)
            for (let i = coreCount; i < coreCount + ring1Count; i++) {
                const theta = Math.random() * Math.PI * 2;
                const r = 12 + (Math.random() - 0.5) * 4;
                const x = r * Math.cos(theta);
                const z = r * Math.sin(theta);
                const y = z * Math.sin(0.4) + (Math.random() - 0.5) * 0.5;
                arr[i * 3] = x;
                arr[i * 3 + 1] = y;
                arr[i * 3 + 2] = z * Math.cos(0.4);
            }

            // Ring 2 (Tilted opposite)
            for (let i = coreCount + ring1Count; i < particleCount; i++) {
                const theta = Math.random() * Math.PI * 2;
                const r = 20 + (Math.random() - 0.5) * 6;
                const x = r * Math.cos(theta);
                const z = r * Math.sin(theta);
                const y = z * Math.sin(-0.3) + (Math.random() - 0.5) * 0.5;
                arr[i * 3] = x;
                arr[i * 3 + 1] = y;
                arr[i * 3 + 2] = z * Math.cos(-0.3);
            }
            return arr;
        }

        function getNeuralGraphPositions(particleCount) {
            const arr = new Float32Array(particleCount * 3);
            const nodeCount = 8;
            const nodes = [];
            for (let i = 0; i < nodeCount; i++) {
                nodes.push({
                    x: (Math.random() - 0.5) * 40,
                    y: (Math.random() - 0.5) * 40,
                    z: (Math.random() - 0.5) * 40
                });
            }

            for (let i = 0; i < particleCount; i++) {
                const type = Math.random();
                if (type < 0.6) {
                    // Cluster around a node
                    const node = nodes[Math.floor(Math.random() * nodeCount)];
                    const r = Math.random() * 4;
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2.0 * Math.random() - 1.0);
                    arr[i * 3] = node.x + r * Math.sin(phi) * Math.cos(theta);
                    arr[i * 3 + 1] = node.y + r * Math.sin(phi) * Math.sin(theta);
                    arr[i * 3 + 2] = node.z + r * Math.cos(phi);
                } else {
                    // Connections between random pairs of nodes
                    const nodeA = nodes[Math.floor(Math.random() * nodeCount)];
                    const nodeB = nodes[Math.floor(Math.random() * nodeCount)];
                    const t = Math.random();
                    arr[i * 3] = nodeA.x + (nodeB.x - nodeA.x) * t + (Math.random() - 0.5) * 1.5;
                    arr[i * 3 + 1] = nodeA.y + (nodeB.y - nodeA.y) * t + (Math.random() - 0.5) * 1.5;
                    arr[i * 3 + 2] = nodeA.z + (nodeB.z - nodeA.z) * t + (Math.random() - 0.5) * 1.5;
                }
            }
            return arr;
        }

        function getFluidRipplePositions(particleCount) {
            const arr = new Float32Array(particleCount * 3);
            const size = Math.ceil(Math.sqrt(particleCount));
            const spacing = 1.0;
            const offset = (size * spacing) / 2;

            for (let i = 0; i < particleCount; i++) {
                const row = Math.floor(i / size);
                const col = i % size;
                const x = (col * spacing) - offset;
                const z = (row * spacing) - offset;
                const dist = Math.sqrt(x * x + z * z);
                const y = Math.sin(dist * 0.3) * 4.0;

                arr[i * 3] = x;
                arr[i * 3 + 1] = y;
                arr[i * 3 + 2] = z;
            }
            return arr;
        }

        function getDefaultFieldPositions(particleCount) {
            const arr = new Float32Array(particleCount * 3);
            for (let i = 0; i < particleCount; i++) {
                arr[i * 3] = (Math.random() - 0.5) * 60;
                arr[i * 3 + 1] = (Math.random() - 0.5) * 60;
                arr[i * 3 + 2] = (Math.random() - 0.5) * 60;
            }
            return arr;
        }

        // ============================================================
        // 2b. EASTER EGG SHAPES
        // ============================================================
        function getMatrixShape(particleCount) {
            const arr = new Float32Array(particleCount * 3);
            for (let i = 0; i < particleCount; i++) {
                // Organize in vertical columns
                const colSpacing = 2.5;
                const col = Math.floor((Math.random() - 0.5) * 40);
                const x = col * colSpacing;
                
                // Random height spread in the column
                const y = (Math.random() - 0.5) * 80;
                
                // Depth layers
                const z = (Math.random() - 0.5) * 40;
                
                arr[i * 3] = x;
                arr[i * 3 + 1] = y;
                arr[i * 3 + 2] = z;
            }
            return arr;
        }

        // ============================================================
        // 2b. SPLIT-PARTICLE SHAPES (for section scroll effect)
        // Particles split: first half → left side, second half → right side
        // ============================================================

        function getSplitAILabShape(particleCount) {
            const arr = new Float32Array(particleCount * 3);
            const half = Math.floor(particleCount / 2);
            const xOffset = 35; // Distance from center (world units)

            // Generate mirrored neural constellation on each side
            const nodesPerSide = 4;
            const leftNodes = [];
            const rightNodes = [];
            for (let n = 0; n < nodesPerSide; n++) {
                const y = (Math.random() - 0.5) * 20;
                const z = (Math.random() - 0.5) * 10;
                const xSpread = Math.random() * 10;
                leftNodes.push({ x: -xOffset - xSpread, y, z });
                rightNodes.push({ x: xOffset + xSpread, y, z });
            }

            function fillSide(startIdx, count, nodes, sideSign) {
                for (let i = 0; i < count; i++) {
                    const idx = (startIdx + i) * 3;
                    const type = Math.random();
                    if (type < 0.5) {
                        // Cluster around a node
                        const node = nodes[Math.floor(Math.random() * nodes.length)];
                        const r = Math.random() * 5;
                        const theta = Math.random() * Math.PI * 2;
                        const phi = Math.acos(2.0 * Math.random() - 1.0);
                        arr[idx] = node.x + r * Math.sin(phi) * Math.cos(theta);
                        arr[idx + 1] = node.y + r * Math.sin(phi) * Math.sin(theta);
                        arr[idx + 2] = node.z + r * Math.cos(phi);
                    } else if (type < 0.8) {
                        // Connection streams between nodes
                        const a = nodes[Math.floor(Math.random() * nodes.length)];
                        const b = nodes[Math.floor(Math.random() * nodes.length)];
                        const t = Math.random();
                        arr[idx] = a.x + (b.x - a.x) * t + (Math.random() - 0.5) * 1.5;
                        arr[idx + 1] = a.y + (b.y - a.y) * t + (Math.random() - 0.5) * 1.5;
                        arr[idx + 2] = a.z + (b.z - a.z) * t + (Math.random() - 0.5) * 1.0;
                    } else {
                        // Ambient scatter around the side
                        arr[idx] = sideSign * xOffset + (Math.random() - 0.5) * 20;
                        arr[idx + 1] = (Math.random() - 0.5) * 25;
                        arr[idx + 2] = (Math.random() - 0.5) * 15;
                    }
                }
            }

            fillSide(0, half, leftNodes, -1);
            fillSide(half, particleCount - half, rightNodes, 1);
            return arr;
        }

        function getSplitExperienceShape(particleCount) {
            const arr = new Float32Array(particleCount * 3);
            const half = Math.floor(particleCount / 2);
            const xOffset = 35;

            function fillSide(startIdx, count, sideSign) {
                const rails = 3; // Vertical rail lines per side
                const railSpacing = 5;
                const railHeight = 25;

                for (let i = 0; i < count; i++) {
                    const idx = (startIdx + i) * 3;
                    const type = Math.random();

                    if (type < 0.4) {
                        // Vertical rails — data stream lines
                        const rail = Math.floor(Math.random() * rails);
                        arr[idx] = sideSign * (xOffset + rail * railSpacing) + (Math.random() - 0.5) * 0.8;
                        arr[idx + 1] = (Math.random() - 0.5) * railHeight;
                        arr[idx + 2] = (Math.random() - 0.5) * 3;
                    } else if (type < 0.7) {
                        // Horizontal rungs connecting the rails
                        const rungY = (Math.random() - 0.5) * railHeight;
                        const t = Math.random();
                        const x1 = sideSign * xOffset;
                        const x2 = sideSign * (xOffset + (rails - 1) * railSpacing);
                        arr[idx] = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 0.5;
                        arr[idx + 1] = rungY + (Math.random() - 0.5) * 0.5;
                        arr[idx + 2] = (Math.random() - 0.5) * 2;
                    } else {
                        // Ambient scatter
                        arr[idx] = sideSign * xOffset + (Math.random() - 0.5) * 18;
                        arr[idx + 1] = (Math.random() - 0.5) * 25;
                        arr[idx + 2] = (Math.random() - 0.5) * 12;
                    }
                }
            }

            fillSide(0, half, -1);
            fillSide(half, particleCount - half, 1);
            return arr;
        }

        function getDispersedSkyShape(particleCount) {
            const arr = new Float32Array(particleCount * 3);
            for (let i = 0; i < particleCount; i++) {
                arr[i * 3] = (Math.random() - 0.5) * 180;
                arr[i * 3 + 1] = (Math.random() - 0.5) * 110;
                arr[i * 3 + 2] = (Math.random() - 0.5) * 70 - 15;
            }
            return arr;
        }

        // 1. Water Bottle (from Water bottle.jpeg)
        function generateBottle(particleCount) {
            const arr = createEmptyArray(particleCount);
            for (let i = 0; i < particleCount; i++) {
                let y = (Math.random() - 0.5) * 30;
                let theta = Math.random() * Math.PI * 2;
                let r = 6;

                if (y > 10 && y <= 12) {
                    r = 6 - (y - 10) * 1.5;
                } else if (y > 12 && y <= 14) {
                    r = 3;
                } else if (y > 14) {
                    r = 3.5;
                    if (theta > 0 && theta < Math.PI / 2 && y > 14.5) {
                        r = 3.5 + (Math.random() * 2);
                    }
                }

                let radius = Math.random() > 0.8 ? r * Math.random() : r;

                arr[i * 3] = radius * Math.cos(theta);
                arr[i * 3 + 1] = y;
                arr[i * 3 + 2] = radius * Math.sin(theta);
            }
            return arr;
        }

        // 2. Image Pixel Sampler (supports standard color filter + edge detection mode)
        function generatePointsFromImage(imageSrc, particleCount, scale = 1.0, options = {}) {
            const { edgeDetect = false, edgeThreshold = 15 } = options;
            return new Promise((resolve) => {
                let settled = false;
                const resolveFallback = () => {
                    if (settled) return;
                    settled = true;
                    const arr = new Float32Array(particleCount * 3);
                    for (let i = 0; i < particleCount; i++) {
                        const theta = Math.random() * Math.PI * 2;
                        const r = Math.random() * 10;
                        arr[i * 3] = r * Math.cos(theta);
                        arr[i * 3 + 1] = r * Math.sin(theta);
                        arr[i * 3 + 2] = (Math.random() - 0.5) * 2;
                    }
                    resolve(arr);
                };

                const timeoutId = setTimeout(resolveFallback, 2500);
                const img = new Image();
                img.crossOrigin = "Anonymous";
                img.src = imageSrc;

                img.onload = () => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timeoutId);
                    const c = document.createElement('canvas');
                    const ctx = c.getContext('2d');

                    const width = 200;
                    const height = Math.round((img.height / img.width) * width);
                    c.width = width;
                    c.height = height;

                    ctx.drawImage(img, 0, 0, width, height);
                    const imageData = ctx.getImageData(0, 0, width, height).data;

                    // Helper: get luminance at pixel (x, y)
                    function lum(px, py) {
                        if (px < 0 || px >= width || py < 0 || py >= height) return 0;
                        const idx = (py * width + px) * 4;
                        return 0.299 * imageData[idx] + 0.587 * imageData[idx + 1] + 0.114 * imageData[idx + 2];
                    }

                    const validPoints = [];

                    for (let y = 0; y < height; y++) {
                        for (let x = 0; x < width; x++) {
                            let isValid = false;

                            if (edgeDetect) {
                                // Sobel-like gradient magnitude for edge detection
                                const gx = -lum(x - 1, y - 1) - 2 * lum(x - 1, y) - lum(x - 1, y + 1)
                                    + lum(x + 1, y - 1) + 2 * lum(x + 1, y) + lum(x + 1, y + 1);
                                const gy = -lum(x - 1, y - 1) - 2 * lum(x, y - 1) - lum(x + 1, y - 1)
                                    + lum(x - 1, y + 1) + 2 * lum(x, y + 1) + lum(x + 1, y + 1);
                                const mag = Math.sqrt(gx * gx + gy * gy);
                                isValid = mag > edgeThreshold;
                            } else {
                                // Standard: filter out transparent or pure white pixels
                                const idx = (y * width + x) * 4;
                                const r = imageData[idx];
                                const g = imageData[idx + 1];
                                const b = imageData[idx + 2];
                                const a = imageData[idx + 3];
                                isValid = a > 10 && (r < 245 || g < 245 || b < 245);
                            }

                            if (isValid) {
                                let pX = (x - width / 2) * 0.22 * scale;
                                let pY = -(y - height / 2) * 0.22 * scale;
                                validPoints.push({ x: pX, y: pY });
                            }
                        }
                    }

                    const arr = new Float32Array(particleCount * 3);
                    for (let i = 0; i < particleCount; i++) {
                        const targetPoint = validPoints[Math.floor(Math.random() * validPoints.length)];
                        if (targetPoint) {
                            arr[i * 3] = targetPoint.x;
                            arr[i * 3 + 1] = targetPoint.y;
                            arr[i * 3 + 2] = (Math.random() - 0.5) * 1.5;
                        }
                    }
                    resolve(arr);
                };

                // Fallback if image fails to load
                img.onerror = () => {
                    clearTimeout(timeoutId);
                    console.warn(`Image "${imageSrc}" not found, using fallback shape`);
                    resolveFallback();
                };
            });
        }

        // 3. Object Detection Bounding Box (from computer vision.jpeg)
        function generateCVBox(particleCount) {
            const arr = createEmptyArray(particleCount);
            for (let i = 0; i < particleCount; i++) {
                let type = Math.random();
                let x, y, z;

                if (type < 0.3) {
                    let edge = Math.random();
                    let val = (Math.random() - 0.5) * 20;
                    if (edge < 0.33) { x = val; y = 10 * Math.sign(Math.random() - 0.5); z = 10 * Math.sign(Math.random() - 0.5); }
                    else if (edge < 0.66) { y = val; x = 10 * Math.sign(Math.random() - 0.5); z = 10 * Math.sign(Math.random() - 0.5); }
                    else { z = val; x = 10 * Math.sign(Math.random() - 0.5); y = 10 * Math.sign(Math.random() - 0.5); }
                } else if (type < 0.4) {
                    x = -10 + Math.random() * 6;
                    y = 10 + Math.random() * 2;
                    z = 10;
                } else {
                    let r = Math.random() * 7;
                    let theta = Math.random() * Math.PI * 2;
                    let phi = Math.acos((Math.random() * 2) - 1);
                    x = r * Math.sin(phi) * Math.cos(theta);
                    y = r * Math.sin(phi) * Math.sin(theta) - 2;
                    z = r * Math.cos(phi);
                }

                arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
            }
            return arr;
        }

        // 4. Observatory Telescope (from telescope 3d model.jpg)
        function generateTelescope(particleCount) {
            const arr = createEmptyArray(particleCount);
            for (let i = 0; i < particleCount; i++) {
                let part = Math.random();
                let x, y, z;

                if (part < 0.3) {
                    let theta = Math.random() * Math.PI * 2;
                    let r = 8 + (Math.random() * 2);
                    y = -15 + Math.random() * 10;
                    x = r * Math.cos(theta);
                    z = r * Math.sin(theta);
                } else if (part < 0.5) {
                    x = (Math.random() - 0.5) * 16;
                    y = -5 + Math.random() * 8;
                    z = (Math.random() > 0.5 ? -1 : 1) * 6;
                } else if (part < 0.8) {
                    let length = (Math.random() - 0.5) * 20;
                    let theta = Math.random() * Math.PI * 2;
                    let r = 6;
                    let tubeX = length * 0.707;
                    let tubeY = length * 0.707;
                    x = tubeX + r * Math.cos(theta) * 0.707;
                    y = tubeY - r * Math.cos(theta) * 0.707;
                    z = r * Math.sin(theta);
                } else {
                    let theta = Math.random() * Math.PI * 2;
                    let r = 6.5;
                    x = 10 + r * Math.cos(theta) * 0.707;
                    y = 10 - r * Math.cos(theta) * 0.707;
                    z = r * Math.sin(theta);
                }

                arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
            }
            return arr;
        }

        // Canvas-based text generator for Steve Wong
        // Responsive: sizes the text so it fits within the camera frustum at z=65
        function getTextPositions(text, scale) {
            const positions = new Float32Array(PARTICLE_COUNT * 3);
            const c = document.createElement('canvas');

            // Use a canvas that mirrors the viewport aspect ratio for accurate sampling
            const aspect = window.innerWidth / window.innerHeight;
            const canvasH = 800;
            const canvasW = Math.round(canvasH * Math.max(aspect, 1));
            c.width = canvasW; c.height = canvasH;

            const ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvasW, canvasH);
            ctx.fillStyle = '#fff';

            // Calculate the visible world width at camera z=65 (where the text is shown)
            // FOV is 75 degrees; visible height = 2 * tan(fov/2) * z
            const cameraZ = 65;
            const vFOV = 75 * Math.PI / 180;
            const visibleHeight = 2 * Math.tan(vFOV / 2) * cameraZ;
            const visibleWidth = visibleHeight * aspect;

            // We want the rendered text to occupy at most ~60% of the visible width
            // so it comfortably fits with breathing room on both sides
            const maxTextFraction = 0.60;

            // Measure the text at a reference font size to determine the scale factor
            const refFontSize = 130;
            ctx.font = `900 ${refFontSize}px "Inter", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const measured = ctx.measureText(text);
            const refTextWidthPx = measured.width;

            // Compute what font size keeps the text within the canvas at a size
            // that maps to ≤ maxTextFraction of the visible world width.
            //
            // Pixel-to-world: each canvas pixel of text width → 0.1 world units (before SHAPE_SCALE*scale).
            // So world width of text = refTextWidthPx * 0.1 * SHAPE_SCALE * scale
            // We want: textWorldWidth ≤ maxTextFraction * visibleWidth
            // => fontSize * (refTextWidthPx/refFontSize) * 0.1 * SHAPE_SCALE * scale ≤ maxTextFraction * visibleWidth
            const maxWorldWidth = maxTextFraction * visibleWidth;
            const worldPerPx = 0.1 * SHAPE_SCALE * scale;  // world units per canvas pixel of text width
            const maxTextPx = maxWorldWidth / worldPerPx;   // max text width in canvas pixels
            const fontScale = Math.min(1, maxTextPx / refTextWidthPx);
            const fontSize = Math.round(refFontSize * fontScale);

            console.log('[getTextPositions] viewport:', window.innerWidth, 'x', window.innerHeight,
                '| visibleWidth:', visibleWidth.toFixed(1), '| refTextPx:', refTextWidthPx.toFixed(0),
                '| fontScale:', fontScale.toFixed(3), '| fontSize:', fontSize,
                '| fills:', (fontScale * refTextWidthPx * worldPerPx / visibleWidth * 100).toFixed(1) + '%');

            ctx.font = `900 ${fontSize}px "Inter", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(text, canvasW / 2, canvasH / 2);

            const imgData = ctx.getImageData(0, 0, canvasW, canvasH).data;
            const px = [];
            const halfW = canvasW / 2;
            const halfH = canvasH / 2;
            for (let y = 0; y < canvasH; y += 3) {
                for (let x = 0; x < canvasW; x += 3) {
                    if (imgData[(y * canvasW + x) * 4] > 50) {
                        px.push({ x: (x - halfW) * 0.1, y: -(y - halfH) * 0.1 });
                    }
                }
            }
            for (let i = 0; i < PARTICLE_COUNT; i++) {
                if (px.length > 0) {
                    const p = px[Math.floor(Math.random() * px.length)];
                    positions[i * 3] = (p.x + (Math.random() - 0.5) * 0.5) * SHAPE_SCALE * scale;
                    positions[i * 3 + 1] = (p.y + (Math.random() - 0.5) * 0.5) * SHAPE_SCALE * scale;
                    positions[i * 3 + 2] = (Math.random() - 0.5) * 4 * scale;
                } else {
                    positions[i * 3] = (Math.random() - 0.5) * 50;
                    positions[i * 3 + 1] = (Math.random() - 0.5) * 50;
                    positions[i * 3 + 2] = (Math.random() - 0.5) * 50;
                }
            }
            return positions;
        }

        // ============================================================
        // 3. THREE.JS SCENE SETUP
        // ============================================================

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x0d1117, 0.012);

        const camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        camera.position.z = 50;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({
                canvas: canvas,
                alpha: true,
                antialias: !isMobileOrTablet,
                powerPreference: isMobileOrTablet ? 'low-power' : 'high-performance'
            });
        } catch (err) {
            console.warn('[ThreeBackground] WebGL unavailable, switching to Lite Mode.', err);
            useGalleryStore.getState().setIntroFinished(true);
            useStore.getState().setAutoReduced('webgl-unavailable');
            window.dispatchEvent(new CustomEvent('three-load-progress', { detail: { progress: 100 } }));
            return;
        }

        const handleContextLost = (e) => {
            e.preventDefault();
            useGalleryStore.getState().setIntroFinished(true);
            useStore.getState().setAutoReduced('webgl-unavailable');
        };
        canvas.addEventListener('webglcontextlost', handleContextLost, false);

        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileOrTablet ? 1.25 : 2));
        renderer.setClearColor(0x0d1117, 1);

        // ============================================================
        // 3.5. POST-PROCESSING (Vanilla Implementation)
        // ============================================================

        const renderTarget = usePostProcessing
            ? new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                format: THREE.RGBAFormat,
                samples: 4 // Enable MSAA on desktop render target
            })
            : null;

        const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const quadScene = new THREE.Scene();
        const quadGeo = new THREE.PlaneGeometry(2, 2);

        const postMaterial = new THREE.ShaderMaterial({
            uniforms: {
                tDiffuse: { value: renderTarget ? renderTarget.texture : null },
                uOffset: { value: 0.0 }
            },
            vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = vec4(position, 1.0);
            }
        `,
            fragmentShader: `
            uniform sampler2D tDiffuse;
            uniform float uOffset;
            varying vec2 vUv;

            // Subtle noise function for film grain
            float random(vec2 st) {
                return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
            }

            void main() {
                vec2 uv = vUv;
                
                // Chromatic Aberration split based on scroll velocity
                vec4 cr = texture2D(tDiffuse, uv + vec2(uOffset, uOffset * 0.5));
                vec4 cga = texture2D(tDiffuse, uv);
                vec4 cb = texture2D(tDiffuse, uv - vec2(uOffset, uOffset * 0.5));
                
                // Extract bleeding edges
                vec3 edgeGreenRGB = max(vec3(0.0), cr.rgb - cga.rgb);
                vec3 edgeOrangeRGB = max(vec3(0.0), cb.rgb - cga.rgb);
                
                // Convert edge to a scalar intensity since the base shapes are Cyan (lacking Red)
                float intensityGreen = max(edgeGreenRGB.r, max(edgeGreenRGB.g, edgeGreenRGB.b));
                float intensityOrange = max(edgeOrangeRGB.r, max(edgeOrangeRGB.g, edgeOrangeRGB.b));
                
                // Colorize the edges for Data Telemetry
                vec3 neonGreen = vec3(0.22, 1.0, 0.08); // #39FF14
                vec3 techOrange = vec3(0.91, 0.29, 0.15); // #E84A27
                
                vec3 finalColor = cga.rgb;
                finalColor += intensityGreen * neonGreen * 1.0;
                finalColor += intensityOrange * techOrange * 1.0;
                
                vec4 color = vec4(finalColor, cga.a);
                
                // Subtle film grain noise
                float noise = (random(uv) - 0.5) * 0.05;
                color.rgb += noise;
                
                gl_FragColor = color;
            }
        `
        });

        const quadMesh = new THREE.Mesh(quadGeo, postMaterial);
        quadScene.add(quadMesh);

        // ============================================================
        // 4. PARTICLE SYSTEM WITH CUSTOM SHADERS
        // ============================================================

        const geometry = new THREE.BufferGeometry();

        // Initial random "chaos" state
        const startPositions = new Float32Array(PARTICLE_COUNT * 3);
        const targetPositions = new Float32Array(PARTICLE_COUNT * 3);
        const randomSeed = new Float32Array(PARTICLE_COUNT);

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            startPositions[i * 3] = (Math.random() - 0.5) * 60;
            startPositions[i * 3 + 1] = (Math.random() - 0.5) * 60;
            startPositions[i * 3 + 2] = (Math.random() - 0.5) * 60;
            targetPositions[i * 3] = startPositions[i * 3];
            targetPositions[i * 3 + 1] = startPositions[i * 3 + 1];
            targetPositions[i * 3 + 2] = startPositions[i * 3 + 2];
            randomSeed[i] = Math.random();
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(startPositions, 3));
        geometry.setAttribute('aTarget', new THREE.BufferAttribute(targetPositions, 3));
        geometry.setAttribute('aRandom', new THREE.BufferAttribute(randomSeed, 1));

        // GLSL Simplex noise (compact)
        const noiseGLSL = `
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

        float snoise(vec3 v) {
            const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
            const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

            vec3 i = floor(v + dot(v, C.yyy));
            vec3 x0 = v - i + dot(i, C.xxx);

            vec3 g = step(x0.yzx, x0.xyz);
            vec3 l = 1.0 - g;
            vec3 i1 = min(g.xyz, l.zxy);
            vec3 i2 = max(g.xyz, l.zxy);

            vec3 x1 = x0 - i1 + C.xxx;
            vec3 x2 = x0 - i2 + C.yyy;
            vec3 x3 = x0 - D.yyy;

            i = mod289(i);
            vec4 p = permute(permute(permute(
                i.z + vec4(0.0, i1.z, i2.z, 1.0))
                + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                + i.x + vec4(0.0, i1.x, i2.x, 1.0));

            float n_ = 0.142857142857;
            vec3 ns = n_ * D.wyz - D.xzx;

            vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
            vec4 x_ = floor(j * ns.z);
            vec4 y_ = floor(j - 7.0 * x_);

            vec4 x = x_ * ns.x + ns.yyyy;
            vec4 y = y_ * ns.x + ns.yyyy;
            vec4 h = 1.0 - abs(x) - abs(y);

            vec4 b0 = vec4(x.xy, y.xy);
            vec4 b1 = vec4(x.zw, y.zw);

            vec4 s0 = floor(b0) * 2.0 + 1.0;
            vec4 s1 = floor(b1) * 2.0 + 1.0;
            vec4 sh = -step(h, vec4(0.0));

            vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
            vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

            vec3 p0 = vec3(a0.xy, h.x);
            vec3 p1 = vec3(a0.zw, h.y);
            vec3 p2 = vec3(a1.xy, h.z);
            vec3 p3 = vec3(a1.zw, h.w);

            vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
            p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;

            vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
            m = m * m;
            return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
        }
    `;

        const vertexShader = `
        ${noiseGLSL}

        uniform float uTime;
        uniform float uProgress;
        uniform float uIntro;
        uniform float uDriftStrength;
        uniform float uScale;
        uniform float uTransitX;
        uniform vec3 uBlackHolePos;
        uniform float uBlackHoleStrength;
        uniform float uAlphaOverride;
        attribute vec3 aTarget;
        attribute float aRandom;

        varying float vAlpha;
        varying float vRandom;

        void main() {
            // Interpolate between current position and target shape
            vec3 pos = mix(position, aTarget, uProgress) * uScale;

            // Slope field drift — fades as particles lock into shape
            float driftFactor = uDriftStrength;
            float noiseScale = 0.04;
            float timeScale = 0.3;

            float nx = snoise(pos * noiseScale + vec3(uTime * timeScale, 0.0, 0.0));
            float ny = snoise(pos * noiseScale + vec3(0.0, uTime * timeScale, 100.0));
            float nz = snoise(pos * noiseScale + vec3(0.0, 0.0, uTime * timeScale + 200.0));

            pos.x += nx * 12.0 * driftFactor;
            pos.y += ny * 12.0 * driftFactor;
            pos.z += nz * 6.0 * driftFactor;

            // Subtle continuous breathing even when formed
            // Intro shapes stay luminous as their morph buffers switch at each stop.
            float visibility = mix(uProgress, 1.0, uIntro);
            float breathe = snoise(pos * 0.1 + uTime * 0.15) * 0.5 * visibility;
            pos += vec3(breathe);

            // Black Hole Distortion — strong gravitational pull toward cursor
            if (uBlackHoleStrength > 0.0) {
                vec3 toHole = uBlackHolePos - pos;
                float dist = length(toHole);
                vec3 dir = toHole / max(dist, 0.01);
                // Strong pull that reaches across the whole scene
                // Close particles get sucked in hard, far ones still feel a gentle tug
                float nearPull = smoothstep(50.0, 0.0, dist) * 0.9; // strong close pull
                float farPull = 0.15 * uBlackHoleStrength / max(dist * 0.05, 0.1); // gentle far reach
                float totalPull = clamp(nearPull + farPull, 0.0, 0.95) * uBlackHoleStrength;
                pos = mix(pos, uBlackHolePos, totalPull);
            }

            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);

            // Size attenuation
                        // Size attenuation
            float size = mix(2.0, 3.5, visibility);
            
            // Dynamic Exoplanet Transit Cutout
            // If the point is in the front hemisphere and inside the moving planet radius
            if (pos.z > -2.0) {
                float dist2D = distance(pos.xy, vec2(uTransitX, -2.0));
                if (dist2D < 5.0) {
                    size = 0.0;
                }
            }

            gl_PointSize = size * (50.0 / -mvPosition.z);

            gl_Position = projectionMatrix * mvPosition;

            // Alpha based on distance and progress
            float baseAlpha = mix(0.3, 0.85, visibility) + aRandom * 0.15;
            vAlpha = uAlphaOverride > 0.0 ? max(baseAlpha, uAlphaOverride) : baseAlpha;
            vRandom = aRandom;
        }
    `;

        const fragmentShader = `
        uniform vec3 uColor;
        varying float vAlpha;
        varying float vRandom;

        void main() {
            // Soft dash/vector shape
            vec2 center = gl_PointCoord - vec2(0.5);

            // Rotate to create angled dashes
            float angle = vRandom * 3.14159;
            float cosA = cos(angle);
            float sinA = sin(angle);
            vec2 rotated = vec2(
                center.x * cosA - center.y * sinA,
                center.x * sinA + center.y * cosA
            );

            // Dash shape: narrow rectangle with soft edges
            float dashX = smoothstep(0.5, 0.35, abs(rotated.x));
            float dashY = smoothstep(0.15, 0.05, abs(rotated.y));
            float alpha = dashX * dashY * vAlpha;

            if (alpha < 0.01) discard;

            gl_FragColor = vec4(uColor, alpha);
        }
    `;

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uProgress: { value: 0.0 },
                uIntro: { value: 1.0 },
                uDriftStrength: { value: 1.0 },
                uScale: { value: 1.5 },
                uTransitX: { value: -50.0 },
                uColor: { value: new THREE.Color(0x58a6ff) },
                uBlackHolePos: { value: new THREE.Vector3(0, 0, 0) },
                uBlackHoleStrength: { value: 0.0 },
                uAlphaOverride: { value: 0.0 }
            },
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const particles = new THREE.Points(geometry, material);
        scene.add(particles);

        // ============================================================
        // 4b. BACKGROUND SLOPE FIELD PARTICLES
        // ============================================================

        const bgGeometry = new THREE.BufferGeometry();
        const bgPositions = new Float32Array(BG_PARTICLE_COUNT * 3);
        const bgRandomSeed = new Float32Array(BG_PARTICLE_COUNT);

        // Spread background particles in a wide, flat field around the scene
        for (let i = 0; i < BG_PARTICLE_COUNT; i++) {
            bgPositions[i * 3] = (Math.random() - 0.5) * 120;
            bgPositions[i * 3 + 1] = (Math.random() - 0.5) * 80;
            bgPositions[i * 3 + 2] = (Math.random() - 0.5) * 60 - 15; // pushed slightly behind
            bgRandomSeed[i] = Math.random();
        }

        bgGeometry.setAttribute('position', new THREE.BufferAttribute(bgPositions, 3));
        bgGeometry.setAttribute('aRandom', new THREE.BufferAttribute(bgRandomSeed, 1));

        // Background vertex shader — always drifting, smaller points
        const bgVertexShader = `
        ${noiseGLSL}

        uniform float uTime;
        attribute float aRandom;

        varying float vAlpha;
        varying float vRandom;

        void main() {
            vec3 pos = position;

            // Continuous slope field drift (never locks into shape)
            float noiseScale = 0.02;
            float timeScale = 0.2;

            float nx = snoise(pos * noiseScale + vec3(uTime * timeScale, 0.0, 50.0));
            float ny = snoise(pos * noiseScale + vec3(0.0, uTime * timeScale, 150.0));
            float nz = snoise(pos * noiseScale + vec3(0.0, 0.0, uTime * timeScale + 250.0));

            pos.x += nx * 6.0;
            pos.y += ny * 6.0;
            pos.z += nz * 3.0;

            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);

            // Small points for background
            gl_PointSize = 1.8 * (50.0 / -mvPosition.z);

            gl_Position = projectionMatrix * mvPosition;

            vAlpha = 0.15 + aRandom * 0.1;
            vRandom = aRandom;
        }
    `;

        const bgMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uColor: { value: new THREE.Color(0x58a6ff) }
            },
            vertexShader: bgVertexShader,
            fragmentShader: fragmentShader,  // Reuse the same dash fragment shader
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const bgParticles = new THREE.Points(bgGeometry, bgMaterial);
        scene.add(bgParticles);

        // ============================================================
        // 4c. VISITOR CONSTELLATIONS (World-space web integrated with particles)
        // ============================================================
        const visitorConstellationRoot = new THREE.Group();
        visitorConstellationRoot.visible = false;
        // Anchor in world space at the #connect-the-stars scroll camera target (progress ~0.90)
        // so constellations scroll consistently with the background particles.
        const ANCHOR_PROGRESS = 0.90;
        const anchorTheta = ANCHOR_PROGRESS * (Math.PI / 4);
        const anchorCamY = -(ANCHOR_PROGRESS * 20);
        visitorConstellationRoot.position.set(
            0,
            anchorCamY + 32 * Math.sin(anchorTheta) + 1.5,
            50 - 32 * Math.cos(anchorTheta)
        );
        visitorConstellationRoot.rotation.x = anchorTheta;
        scene.add(visitorConstellationRoot);
        let constellationFade = 0;

        const constellationStarVertexShader = `
            ${noiseGLSL}

            uniform float uTime;
            uniform float uPointScale;
            attribute float aRandom;
            varying float vAlpha;
            varying float vAngle;

            void main() {
                vec3 pos = position;
                // Oscillate along a 3D Simplex Noise slope field like the background particles
                float nx = snoise(pos * 0.18 + vec3(uTime * 0.32, 0.0, 0.0));
                float ny = snoise(pos * 0.18 + vec3(0.0, uTime * 0.32, 100.0));
                float nz = snoise(pos * 0.18 + vec3(0.0, 0.0, uTime * 0.32 + 200.0));

                pos.x += nx * 0.26;
                pos.y += ny * 0.26;
                pos.z += nz * 0.14;

                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                gl_PointSize = uPointScale * (50.0 / max(-mvPosition.z, 1.0));
                gl_Position = projectionMatrix * mvPosition;

                vAlpha = 0.95 + aRandom * 0.05;
                vAngle = aRandom * 3.14159 + uTime * 0.45 + (nx + ny) * 0.55;
            }
        `;

        const constellationStarFragmentShader = `
            uniform vec3 uColor;
            uniform float uOpacityBoost;
            varying float vAlpha;
            varying float vAngle;

            void main() {
                vec2 center = gl_PointCoord - vec2(0.5);
                float cosA = cos(vAngle);
                float sinA = sin(vAngle);
                vec2 rotated = vec2(
                    center.x * cosA - center.y * sinA,
                    center.x * sinA + center.y * cosA
                );
                // High-intensity slim oscillating slope-field vector dash
                float dashX = smoothstep(0.5, 0.22, abs(rotated.x));
                float dashY = smoothstep(0.13, 0.04, abs(rotated.y));
                float alpha = clamp(dashX * dashY * vAlpha * uOpacityBoost * 1.5, 0.0, 1.0);
                if (alpha < 0.01) discard;
                gl_FragColor = vec4(uColor * 1.75, alpha);
            }
        `;

        const constellationGroups = [];
        const constellationHitMeshes = [];
        const constellationHitGeo = new THREE.SphereGeometry(3.5, 10, 10);
        // NOTE: Three.js Raycaster skips materials with visible:false; use opacity:0 instead
        const constellationHitMat = new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0,
            depthWrite: false,
        });
        let webLineSegs = null;
        let webLineGeo = null;
        let webLineMat = null;
        let webPairIndices = [];
        let currentScrollProgress = 0;
        const _labelWorldVec = new THREE.Vector3();
        const _dragPlane = new THREE.Plane();
        const _dragHit = new THREE.Vector3();
        const _dragStartWorld = new THREE.Vector3();
        let draggedGroup = null;
        let dragInitialOffsetX = 0;
        let dragInitialOffsetY = 0;

        function clearVisitorConstellations() {
            if (webLineSegs) {
                visitorConstellationRoot.remove(webLineSegs);
                if (webLineGeo) webLineGeo.dispose();
                if (webLineMat) webLineMat.dispose();
                webLineSegs = null;
                webLineGeo = null;
                webLineMat = null;
            }
            for (let i = 0; i < constellationGroups.length; i++) {
                const g = constellationGroups[i];
                if (g.userData.starGeo) g.userData.starGeo.dispose();
                if (g.userData.starMat) g.userData.starMat.dispose();
                if (g.userData.lineGeo) g.userData.lineGeo.dispose();
                if (g.userData.lineMat) g.userData.lineMat.dispose();
                visitorConstellationRoot.remove(g);
            }
            constellationGroups.length = 0;
            constellationHitMeshes.length = 0;
            webPairIndices = [];
            draggedGroup = null;
        }

        function rebuildVisitorConstellations(visitorList) {
            clearVisitorConstellations();
            if (!Array.isArray(visitorList) || visitorList.length === 0) return;

            const isDesktop = window.innerWidth >= 768;
            const cols = Math.max(2, Math.min(4, Math.ceil(Math.sqrt(Math.max(visitorList.length, 4)))));
            const rows = Math.ceil(visitorList.length / cols);
            const spacingX = isDesktop ? 10.5 : 7.5;
            const spacingY = 7.2;
            const centers = [];
            const PARTICLES_PER_STAR = 3;

            for (let i = 0; i < visitorList.length; i++) {
                const visitor = visitorList[i];
                const design = resolveVisitorDesign(visitor);
                const col = i % cols;
                const row = Math.floor(i / cols);
                const jitterX = Math.sin(i * 2.31) * 1.4;
                const jitterY = Math.cos(i * 1.73) * 1.0;
                const x = (col - (cols - 1) / 2) * spacingX + jitterX;
                const y = ((rows - 1) / 2 - row) * spacingY + jitterY;
                const z = Math.sin(i * 3.17) * 2.5;
                centers.push([x, y, z]);

                const group = new THREE.Group();
                group.position.set(x, y, z);

                const color = new THREE.Color(design.color);
                const starCount = design.stars.length;
                const totalParticles = starCount * PARTICLES_PER_STAR;
                const starPos = new Float32Array(totalParticles * 3);
                const starRand = new Float32Array(totalParticles);
                for (let s = 0; s < starCount; s++) {
                    const baseSx = design.stars[s][0] * 2.3;
                    const baseSy = design.stars[s][1] * 2.3;
                    for (let p = 0; p < PARTICLES_PER_STAR; p++) {
                        const idx = s * PARTICLES_PER_STAR + p;
                        const angle = (p / PARTICLES_PER_STAR) * Math.PI * 2;
                        const r = p === 0 ? 0 : 0.14 + (p % 3) * 0.08;
                        starPos[idx * 3] = baseSx + Math.cos(angle) * r;
                        starPos[idx * 3 + 1] = baseSy + Math.sin(angle) * r;
                        starPos[idx * 3 + 2] = ((p % 3) - 1) * 0.12;
                        starRand[idx] = ((idx * 0.618) % 1);
                    }
                }

                const starGeo = new THREE.BufferGeometry();
                starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
                starGeo.setAttribute('aRandom', new THREE.BufferAttribute(starRand, 1));

                const starMat = new THREE.ShaderMaterial({
                    uniforms: {
                        uTime: { value: 0 },
                        uPointScale: { value: 5.5 },
                        uColor: { value: color },
                        uOpacityBoost: { value: 1.0 },
                    },
                    vertexShader: constellationStarVertexShader,
                    fragmentShader: constellationStarFragmentShader,
                    transparent: true,
                    depthWrite: false,
                    blending: THREE.AdditiveBlending,
                });

                const starPoints = new THREE.Points(starGeo, starMat);
                group.add(starPoints);

                const linePos = new Float32Array(design.edges.length * 6);
                for (let e = 0; e < design.edges.length; e++) {
                    const [a, b] = design.edges[e];
                    const sA = design.stars[a] || [0, 0];
                    const sB = design.stars[b] || [0, 0];
                    linePos[e * 6] = sA[0] * 2.3;
                    linePos[e * 6 + 1] = sA[1] * 2.3;
                    linePos[e * 6 + 2] = 0;
                    linePos[e * 6 + 3] = sB[0] * 2.3;
                    linePos[e * 6 + 4] = sB[1] * 2.3;
                    linePos[e * 6 + 5] = 0;
                }
                const lineGeo = new THREE.BufferGeometry();
                lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
                const whiterLineColor = color.clone().lerp(new THREE.Color('#ffffff'), 0.9);
                const lineMat = new THREE.LineBasicMaterial({
                    color: whiterLineColor,
                    transparent: true,
                    opacity: 0.85,
                    blending: THREE.AdditiveBlending,
                });
                const lineSegs = new THREE.LineSegments(lineGeo, lineMat);
                group.add(lineSegs);

                const hitMesh = new THREE.Mesh(constellationHitGeo, constellationHitMat);
                hitMesh.userData = { visitorId: visitor.id, group };
                group.add(hitMesh);
                constellationHitMeshes.push(hitMesh);

                group.userData = {
                    visitorId: visitor.id,
                    baseX: x,
                    baseY: y,
                    baseZ: z,
                    dragOffsetX: 0,
                    dragOffsetY: 0,
                    phase: i * 1.15,
                    starGeo,
                    starMat,
                    lineGeo,
                    lineMat,
                };

                visitorConstellationRoot.add(group);
                constellationGroups.push(group);
            }

            // Faint white-tinted web filaments connecting adjacent constellations across the sky
            if (centers.length > 1) {
                webPairIndices = [];
                for (let i = 0; i < centers.length; i++) {
                    if (i + 1 < centers.length) webPairIndices.push([i, i + 1]);
                    if (i + cols < centers.length) webPairIndices.push([i, i + cols]);
                }
                const webPos = new Float32Array(webPairIndices.length * 6);
                for (let w = 0; w < webPairIndices.length; w++) {
                    const [idxA, idxB] = webPairIndices[w];
                    const cA = centers[idxA];
                    const cB = centers[idxB];
                    webPos[w * 6] = cA[0];
                    webPos[w * 6 + 1] = cA[1];
                    webPos[w * 6 + 2] = cA[2];
                    webPos[w * 6 + 3] = cB[0];
                    webPos[w * 6 + 4] = cB[1];
                    webPos[w * 6 + 5] = cB[2];
                }
                webLineGeo = new THREE.BufferGeometry();
                webLineGeo.setAttribute('position', new THREE.BufferAttribute(webPos, 3));
                webLineMat = new THREE.LineBasicMaterial({
                    color: new THREE.Color('#ffffff'),
                    transparent: true,
                    opacity: 0.35,
                    blending: THREE.AdditiveBlending,
                });
                webLineSegs = new THREE.LineSegments(webLineGeo, webLineMat);
                visitorConstellationRoot.add(webLineSegs);
            }
        }

        rebuildVisitorConstellations(useGalleryStore.getState().visitors);

        // ============================================================
        // 5. SHAPE UPDATE UTILITY
        // ============================================================

        function updatePositionsToShape(shapeArray) {
            const posAttr = geometry.attributes.position;
            const tgtAttr = geometry.attributes.aTarget;

            // Current interpolated positions become new "from" positions
            for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
                const from = posAttr.array[i];
                const to = tgtAttr.array[i];
                const progress = material.uniforms.uProgress.value;
                posAttr.array[i] = from + (to - from) * progress;
            }
            posAttr.needsUpdate = true;

            // Set new targets
            for (let i = 0; i < tgtAttr.array.length; i++) {
                tgtAttr.array[i] = shapeArray[i] || (Math.random() - 0.5) * 50;
            }
            tgtAttr.needsUpdate = true;

            // Reset progress to 0 for new morph
            material.uniforms.uProgress.value = 0;
        }

        // ============================================================
        // 6. GENERATE ALL SHAPES (async for image loading)
        // ============================================================

        function generateTransit(particleCount) {
            const arr = new Float32Array(particleCount * 3);
            const starRadius = 16;

            let i = 0;
            while (i < particleCount) {
                const u = Math.random();
                const v = Math.random();
                const theta = u * 2.0 * Math.PI;
                const phi = Math.acos(2.0 * v - 1.0);
                const r = Math.pow(Math.random(), 0.5) * starRadius;

                arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
                arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
                arr[i * 3 + 2] = r * Math.cos(phi);
                i++;
            }
            return arr;
        }



        async function initShapesAndTimeline() {
            const dispatchProgress = (val) => {
                if (disposed) return;
                window.dispatchEvent(new CustomEvent('three-load-progress', { detail: { progress: val } }));
            };
            dispatchProgress(10);

            // Emulate some loading time so the user can see the cool loader
            await new Promise(resolve => setTimeout(resolve, 300));
            dispatchProgress(30);

            const bottleShape = generateBottle(PARTICLE_COUNT);
            dispatchProgress(45);

            const cvBoxShape = generateCVBox(PARTICLE_COUNT);
            dispatchProgress(60);

            const textShape = getTextPositions('Steve Wong', 0.2);
            dispatchProgress(75);

            // Await the image-sampled shapes
            const eagleShape = await generatePointsFromImage('boyscout.webp', PARTICLE_COUNT, 1.0);
            dispatchProgress(90);

            const transitShape = generateTransit(PARTICLE_COUNT);
            dispatchProgress(100);



            // ============================================================
            // 7. ANIMATION LOOP
            // ============================================================

            // Section-aware scroll tracking
            let sectionMode = null; // 'ai-lab' | 'experience' | null

            // Elite Performance Monitor
            let frameCount = 0;
            let lastTime = performance.now();
            let hasDegraded = false;
            let staticElapsed = 0; // Frozen time for reduced motion

            // Easter Egg States
            let glitchEndTime = 0;
            let blackHolePos = new THREE.Vector3();
            const glitchCode = ['g', 'l', 'i', 't', 'c', 'h'];
            let glitchIndex = 0;
            const gravityVelocitiesX = new Float32Array(3000);
            const gravityVelocitiesY = new Float32Array(3000);
            let gravityInitialized = false;

            const handleKeyDownEasterEggs = (e) => {
                if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

                // Glitch
                if (e.key.toLowerCase() === glitchCode[glitchIndex]) {
                    glitchIndex++;
                    if (glitchIndex === glitchCode.length) {
                        glitchEndTime = performance.now() + 5000;
                        glitchIndex = 0;
                    }
                } else {
                    glitchIndex = 0;
                }
            };
            window.addEventListener('keydown', handleKeyDownEasterEggs);

            // Black Hole Interaction — Shift+Click to attract particles to cursor
            const raycaster = new THREE.Raycaster();
            const mouse = new THREE.Vector2();
            let blackHoleActive = false;
            let bhStrengthTarget = 0;
            const bhPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

            const handleMouseMoveBH = (e) => {
                mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
                mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
                
                // Continuously update black hole position while active
                if (blackHoleActive) {
                    raycaster.setFromCamera(mouse, camera);
                    raycaster.ray.intersectPlane(bhPlane, blackHolePos);
                    material.uniforms.uBlackHolePos.value.copy(blackHolePos);
                }
            };
            const handleMouseDownBH = (e) => {
                if (e.shiftKey) {
                    // Kill any existing release tweens first
                    gsap.killTweensOf(material.uniforms.uBlackHoleStrength);
                    blackHoleActive = true;
                    bhStrengthTarget = 0.15; // Start gentle
                    raycaster.setFromCamera(mouse, camera);
                    raycaster.ray.intersectPlane(bhPlane, blackHolePos);
                    material.uniforms.uBlackHolePos.value.copy(blackHolePos);
                    material.uniforms.uBlackHoleStrength.value = 0.15;
                }
            };
            const releaseBH = () => {
                if (blackHoleActive) {
                    blackHoleActive = false;
                    bhStrengthTarget = 0;
                    // Smoothly release particles back
                    gsap.killTweensOf(material.uniforms.uBlackHoleStrength);
                    gsap.to(material.uniforms.uBlackHoleStrength, { value: 0.0, duration: 2.0, ease: "power3.out" });
                }
            };
            const handleMouseUpBH = () => releaseBH();
            const handleKeyUpBH = (e) => {
                if (e.key === 'Shift') releaseBH();
            };
            window.addEventListener('mousemove', handleMouseMoveBH);
            window.addEventListener('mousedown', handleMouseDownBH);
            window.addEventListener('mouseup', handleMouseUpBH);
            window.addEventListener('keyup', handleKeyUpBH);

            const handleConstellationClick = (e) => {
                if (sectionMode !== 'connect-the-stars') return;
                if (e.target && e.target.closest && e.target.closest('button, a, input, form, label')) return;
                mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
                mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
                raycaster.setFromCamera(mouse, camera);
                const hits = raycaster.intersectObjects(constellationHitMeshes, false);
                if (hits.length > 0 && hits[0].object.userData.visitorId) {
                    useGalleryStore.getState().setSelectedVisitorId(hits[0].object.userData.visitorId);
                }
            };
            const handleConstellationHover = (e) => {
                if (!visitorConstellationRoot.visible) return;
                mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
                mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

                if (draggedGroup) {
                    raycaster.setFromCamera(mouse, camera);
                    if (raycaster.ray.intersectPlane(_dragPlane, _dragHit)) {
                        const localDelta = _dragHit.clone().sub(_dragStartWorld);
                        const invQuat = visitorConstellationRoot.quaternion.clone().invert();
                        localDelta.applyQuaternion(invQuat);
                        draggedGroup.userData.dragOffsetX = dragInitialOffsetX + localDelta.x;
                        draggedGroup.userData.dragOffsetY = dragInitialOffsetY + localDelta.y;
                    }
                    return;
                }

                if (e.target && e.target.closest && e.target.closest('button, a, input, form, label')) {
                    if (useGalleryStore.getState().hoveredVisitorId !== null) {
                        useGalleryStore.getState().setHoveredVisitorId(null);
                    }
                    return;
                }
                raycaster.setFromCamera(mouse, camera);
                const hits = raycaster.intersectObjects(constellationHitMeshes, false);
                const nextHover = hits.length > 0 ? hits[0].object.userData.visitorId || null : null;
                if (useGalleryStore.getState().hoveredVisitorId !== nextHover) {
                    useGalleryStore.getState().setHoveredVisitorId(nextHover);
                }
            };

            const handleConstellationPointerDown = (e) => {
                if (!visitorConstellationRoot.visible || e.shiftKey) return;
                if (e.target && e.target.closest && e.target.closest('button, a, input, form, label')) return;
                mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
                mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
                raycaster.setFromCamera(mouse, camera);
                const hits = raycaster.intersectObjects(constellationHitMeshes, false);
                if (hits.length > 0 && hits[0].object.userData.group) {
                    draggedGroup = hits[0].object.userData.group;
                    dragInitialOffsetX = draggedGroup.userData.dragOffsetX;
                    dragInitialOffsetY = draggedGroup.userData.dragOffsetY;
                    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(visitorConstellationRoot.quaternion);
                    const groupWorldPos = new THREE.Vector3();
                    draggedGroup.getWorldPosition(groupWorldPos);
                    _dragPlane.setFromNormalAndCoplanarPoint(normal, groupWorldPos);
                    raycaster.ray.intersectPlane(_dragPlane, _dragStartWorld);
                    useGalleryStore.getState().setSelectedVisitorId(draggedGroup.userData.visitorId);
                    useGalleryStore.getState().setHoveredVisitorId(draggedGroup.userData.visitorId);
                }
            };

            const handleConstellationPointerUp = () => {
                draggedGroup = null;
            };

            window.addEventListener('pointermove', handleConstellationHover, { passive: true });
            window.addEventListener('pointerdown', handleConstellationPointerDown);
            window.addEventListener('pointerup', handleConstellationPointerUp);
            window.addEventListener('click', handleConstellationClick);

            let previousFrame = performance.now();

            function animate() {
                animationId = requestAnimationFrame(animate);
                if (document.hidden || isPanelOpenRef.current) return;

                // FPS Monitoring
                const now = performance.now();
                frameCount++;
                if (now - lastTime >= 1000) { // Check every 1 second
                    const fps = frameCount;
                    frameCount = 0;
                    lastTime = now;

                    // If FPS is critically low, trigger elite degradation
                    if (fps < 55 && !hasDegraded && useGalleryStore.getState().isIntroFinished) {
                        console.log("[Elite Performance] Framerate dropped below 55fps. Degrading quality.");
                        hasDegraded = true;
                        // Lower device pixel ratio
                        renderer.setPixelRatio(1);
                        // Slice the particle count from 20,000 to 3,000 without destroying buffers
                        geometry.setDrawRange(0, 3000);
                        bgGeometry.setDrawRange(0, 3000);
                        // Disable expensive drift noise
                        material.uniforms.uDriftStrength.value = 0.0;
                    }
                }

                const dt = Math.min((now - previousFrame) / 1000, 0.1);
                previousFrame = now;

                if (!enteredPortfolio && displayedTime !== targetTime) {
                    const nextTime = THREE.MathUtils.damp(displayedTime, targetTime, 16, dt);
                    displayedTime = reduceMotionRef.current || Math.abs(nextTime - targetTime) < 0.001
                        ? targetTime : nextTime;
                    renderIntro(displayedTime);
                    if (displayedTime === tl.duration()) cleanup();
                }

                if (reduceMotionRef.current) {
                    // Freeze time for reduced motion
                    material.uniforms.uTime.value = staticElapsed;
                    bgMaterial.uniforms.uTime.value = staticElapsed;
                } else {
                    staticElapsed += dt;
                    material.uniforms.uTime.value = staticElapsed;
                    bgMaterial.uniforms.uTime.value = staticElapsed;
                }

                // Sync background color with foreground
                bgMaterial.uniforms.uColor.value.copy(material.uniforms.uColor.value);

                // When in section mode, track particles to camera so they stay visible
                if (sectionMode && useGalleryStore.getState().isIntroFinished && !useGalleryStore.getState().isGravityEnabled) {
                    particles.position.y = camera.position.y;
                }

                // Smoothly fade in/out Visitor Constellations in world space so they scroll with the background particles
                const targetSkyVisible = useGalleryStore.getState().isConstellationVisible && useGalleryStore.getState().isIntroFinished;
                const targetFade = targetSkyVisible ? 1.0 : 0.0;
                constellationFade += (targetFade - constellationFade) * 0.06;
                visitorConstellationRoot.visible = constellationFade > 0.01;

                if (visitorConstellationRoot.visible) {
                    // Move cohesively with scroll & the background particle sway
                    const camForwardY = Math.sin(camera.rotation.x);
                    const camForwardZ = -Math.cos(camera.rotation.x);
                    const scrollOffsetY = (currentScrollProgress - 0.90) * 32.0;
                    visitorConstellationRoot.position.set(
                        0,
                        camera.position.y + 32 * camForwardY + 2.5 + scrollOffsetY,
                        camera.position.z + 32 * camForwardZ
                    );
                    visitorConstellationRoot.rotation.x = camera.rotation.x;
                    visitorConstellationRoot.rotation.y = particles.rotation.y * 0.5;
                    visitorConstellationRoot.updateMatrixWorld(true);

                    const activeVisitorId = useGalleryStore.getState().hoveredVisitorId;
                    const stageEl = document.querySelector('[data-constellation-sky-stage]');
                    const stageRect = stageEl ? stageEl.getBoundingClientRect() : null;
                    const activeLabelEl = document.querySelector('[data-constellation-hover-label]');

                    let foundActiveLabel = false;
                    for (let i = 0; i < constellationGroups.length; i++) {
                        const cg = constellationGroups[i];
                        const isSel = cg.userData.visitorId === activeVisitorId;
                        // Organic multi-axis drift + user cursor drag offset
                        cg.position.x = cg.userData.baseX + cg.userData.dragOffsetX + Math.sin(staticElapsed * 0.42 + cg.userData.phase) * 0.55;
                        cg.position.y = cg.userData.baseY + cg.userData.dragOffsetY + Math.cos(staticElapsed * 0.55 + cg.userData.phase * 1.3) * 0.45;
                        cg.position.z = cg.userData.baseZ + Math.sin(staticElapsed * 0.35 + cg.userData.phase * 0.7) * 0.5;
                        cg.rotation.z = Math.sin(staticElapsed * 0.3 + cg.userData.phase) * 0.06;
                        const targetScale = isSel ? 1.18 : 1.0;
                        cg.scale.x += (targetScale - cg.scale.x) * 0.08;
                        cg.scale.y += (targetScale - cg.scale.y) * 0.08;
                        cg.userData.starMat.uniforms.uTime.value = staticElapsed;
                        cg.userData.starMat.uniforms.uPointScale.value = isSel ? 25.0 : 20.0;
                        cg.userData.starMat.uniforms.uOpacityBoost.value = (isSel ? 1.4 : 1.2) * constellationFade;
                        cg.userData.lineMat.opacity = (isSel ? 1.0 : 0.82) * constellationFade;

                        if (isSel && activeLabelEl && stageRect) {
                            _labelWorldVec.set(0, 0.4, 0).applyMatrix4(cg.matrixWorld).project(camera);
                            const sx = (_labelWorldVec.x * 0.5 + 0.5) * window.innerWidth - stageRect.left;
                            const sy = (-_labelWorldVec.y * 0.5 + 0.5) * window.innerHeight - stageRect.top;
                            const clampedX = Math.max(90, Math.min(stageRect.width - 90, sx));
                            const clampedY = Math.max(24, Math.min(stageRect.height - 56, sy));
                            activeLabelEl.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -50%)`;
                            activeLabelEl.style.opacity = _labelWorldVec.z < 1 ? String(constellationFade) : '0';
                            foundActiveLabel = true;
                        }
                    }

                    // Update web filaments dynamically as constellations drift or are dragged
                    if (webLineGeo && webLineMat && webPairIndices.length > 0) {
                        const webAttr = webLineGeo.attributes.position;
                        for (let w = 0; w < webPairIndices.length; w++) {
                            const [idxA, idxB] = webPairIndices[w];
                            const gA = constellationGroups[idxA];
                            const gB = constellationGroups[idxB];
                            if (gA && gB) {
                                webAttr.array[w * 6] = gA.position.x;
                                webAttr.array[w * 6 + 1] = gA.position.y;
                                webAttr.array[w * 6 + 2] = gA.position.z;
                                webAttr.array[w * 6 + 3] = gB.position.x;
                                webAttr.array[w * 6 + 4] = gB.position.y;
                                webAttr.array[w * 6 + 5] = gB.position.z;
                            }
                        }
                        webAttr.needsUpdate = true;
                        webLineMat.opacity = 0.35 * constellationFade;
                    }

                    if (!foundActiveLabel && activeLabelEl) {
                        activeLabelEl.style.opacity = '0';
                    }
                }

                // Progressive black hole strength ramp while held
                if (blackHoleActive) {
                    bhStrengthTarget = Math.min(bhStrengthTarget + 0.008, 1.0);
                    material.uniforms.uBlackHoleStrength.value = bhStrengthTarget;
                }

                // Gravity Easter Egg
                if (useGalleryStore.getState().isGravityEnabled && !isPanelOpenRef.current) {
                    const posAttr = geometry.attributes.position;
                    const tgtAttr = geometry.attributes.aTarget;
                    const progress = material.uniforms.uProgress.value;
                    const scale = material.uniforms.uScale.value;

                    // Calculate visible screen bounds in world coordinates
                    const vFOV = THREE.MathUtils.degToRad(camera.fov);
                    const visH = 2 * Math.tan(vFOV / 2) * camera.position.z;
                    const visW = visH * camera.aspect;
                    const floorY = -visH / 2 + particles.position.y;
                    const ceilingY = visH / 2 + particles.position.y;
                    const wallL = -visW / 2;
                    const wallR = visW / 2;
                    const drawCount = geometry.drawRange.count || 3000;

                    // Mouse world position for interactive particle bouncing
                    const mouseWorld = new THREE.Vector3();
                    raycaster.setFromCamera(mouse, camera);
                    raycaster.ray.intersectPlane(bhPlane, mouseWorld);

                    // First frame: snapshot the actual rendered positions into the position buffer
                    if (!gravityInitialized) {
                        for (let i = 0; i < drawCount; i++) {
                            const i3 = i * 3;
                            posAttr.array[i3]     = (posAttr.array[i3]     + (tgtAttr.array[i3]     - posAttr.array[i3])     * progress) * scale;
                            posAttr.array[i3 + 1] = (posAttr.array[i3 + 1] + (tgtAttr.array[i3 + 1] - posAttr.array[i3 + 1]) * progress) * scale;
                            posAttr.array[i3 + 2] = (posAttr.array[i3 + 2] + (tgtAttr.array[i3 + 2] - posAttr.array[i3 + 2]) * progress) * scale;
                            // Gentler initial scatter velocity
                            gravityVelocitiesX[i] = (Math.random() - 0.5) * 0.3;
                            gravityVelocitiesY[i] = (Math.random() - 0.2) * 0.1;
                        }
                        // Disable morph so we directly control positions
                        material.uniforms.uProgress.value = 0.0;
                        material.uniforms.uScale.value = 1.0;
                        material.uniforms.uDriftStrength.value = 0.0;
                        // Keep particles fully visible during gravity
                        material.uniforms.uAlphaOverride.value = 0.8;
                        gravityInitialized = true;
                    }

                    // Physics step — floatier gravity (reduced by 50%) & smooth cursor deflection
                    for (let i = 0; i < drawCount; i++) {
                        const i3 = i * 3;
                        // 50% reduced gravity acceleration
                        gravityVelocitiesY[i] -= 0.015;
                        // Terminal velocity cap
                        gravityVelocitiesY[i] = Math.max(gravityVelocitiesY[i], -0.9);

                        // Interactive cursor deflection (gentler bounce off mouse)
                        const mdx = posAttr.array[i3] - mouseWorld.x;
                        const mdy = posAttr.array[i3 + 1] - mouseWorld.y;
                        const mdistSq = mdx * mdx + mdy * mdy;
                        if (mdistSq < 4.0 && mdistSq > 0.0001) {
                            const mdist = Math.sqrt(mdistSq);
                            const kick = (2.0 - mdist) * 0.04;
                            if (kick > 0) {
                                gravityVelocitiesX[i] += (mdx / mdist) * kick;
                                gravityVelocitiesY[i] += (mdy / mdist) * kick;
                            }
                        }

                        // Apply velocity
                        posAttr.array[i3]     += gravityVelocitiesX[i];
                        posAttr.array[i3 + 1] += gravityVelocitiesY[i];

                        // Floor bounce — softer restitution (~0.65 to 0.70)
                        if (posAttr.array[i3 + 1] < floorY) {
                            posAttr.array[i3 + 1] = floorY;
                            gravityVelocitiesY[i] = Math.abs(gravityVelocitiesY[i]) * (0.65 + Math.random() * 0.05);
                            gravityVelocitiesX[i] = gravityVelocitiesX[i] * 0.94 + (Math.random() - 0.5) * 0.04;
                        }

                        // Ceiling bounce
                        if (posAttr.array[i3 + 1] > ceilingY) {
                            posAttr.array[i3 + 1] = ceilingY;
                            gravityVelocitiesY[i] = -Math.abs(gravityVelocitiesY[i]) * 0.65;
                        }

                        // Wall bounce (left)
                        if (posAttr.array[i3] < wallL) {
                            posAttr.array[i3] = wallL;
                            gravityVelocitiesX[i] = Math.abs(gravityVelocitiesX[i]) * (0.65 + Math.random() * 0.05);
                            gravityVelocitiesY[i] += (Math.random() - 0.3) * 0.02;
                        }
                        // Wall bounce (right)
                        if (posAttr.array[i3] > wallR) {
                            posAttr.array[i3] = wallR;
                            gravityVelocitiesX[i] = -Math.abs(gravityVelocitiesX[i]) * (0.65 + Math.random() * 0.05);
                            gravityVelocitiesY[i] += (Math.random() - 0.3) * 0.02;
                        }
                    }
                    posAttr.needsUpdate = true;
                } else if (gravityInitialized) {
                    // Gravity was just turned off — reset
                    gravityInitialized = false;
                    material.uniforms.uAlphaOverride.value = 0.0;
                }

                // Gentle oscillating rotation so text remains front-facing
                if (!reduceMotionRef.current && !useGalleryStore.getState().isGravityEnabled) {
                    const sway = enteredPortfolio ? 0.2 : introSway;
                    particles.rotation.y = Math.sin(staticElapsed * 0.15) * sway;
                }

                // Background oscillates ±15 degrees (0.2618 radians)
                if (!reduceMotionRef.current) {
                    bgParticles.rotation.y = Math.sin(staticElapsed * 0.3) * 0.2618;
                    bgParticles.rotation.x = Math.sin(staticElapsed * 0.2 + 1.0) * 0.08;
                }

                if (usePostProcessing && renderTarget) {
                    // 1. Render main scene to the render target
                    renderer.setRenderTarget(renderTarget);
                    renderer.render(scene, camera);

                    // 2. Track Scroll Velocity for Signature Post-Processing (dampened when constellations are visible)
                    if (!reduceMotionRef.current && useGalleryStore.getState().isIntroFinished) {
                        const velocity = smoothVelocity.get();
                        const aberrationScale = visitorConstellationRoot.visible ? 0.000008 : 0.00003;
                        const maxAberration = visitorConstellationRoot.visible ? 0.025 : 0.1;
                        const targetAberration = Math.min(Math.abs(velocity) * aberrationScale, maxAberration);
                        postMaterial.uniforms.uOffset.value = targetAberration;
                    } else {
                        postMaterial.uniforms.uOffset.value = 0.0;
                    }

                    // Glitch Easter Egg Override
                    if (now < glitchEndTime) {
                        postMaterial.uniforms.uOffset.value = Math.random() * 0.15;
                        material.uniforms.uDriftStrength.value = Math.random() * 2.0;
                    }

                    // 3. Render full-screen quad to the actual screen
                    renderer.setRenderTarget(null);
                    renderer.render(quadScene, orthoCamera);
                } else {
                    renderer.setRenderTarget(null);
                    renderer.render(scene, camera);
                }
            }

            // ============================================================
            // 8. SCROLL-CONTROLLED PARTICLE SEQUENCE
            // ============================================================

            const tl = gsap.timeline({ paused: true });
            const morphs = [];
            const scatteredShape = startPositions.slice();

            function addMorph(target, duration, ease) {
                const at = tl.duration();
                const from = morphs.at(-1)?.target ?? scatteredShape;
                morphs.push({ at, from, target, duration, ease: gsap.parseEase(ease) });
                return at;
            }

            const unsubscribeGallery = useGalleryStore.subscribe(
                (state, prevState) => {
                    if (state.visitors !== prevState.visitors) {
                        rebuildVisitorConstellations(state.visitors);
                    }

                    // Do not interrupt the majestic intro animation
                    if (!state.isIntroFinished) return;

                    if (state.isConstellationVisible !== prevState.isConstellationVisible) {
                        if (state.isConstellationVisible) {
                            sectionMode = 'connect-the-stars';
                            visitorConstellationRoot.visible = true;
                            updatePositionsToShape(getDispersedSkyShape(3000));
                            gsap.killTweensOf(material.uniforms.uProgress);
                            gsap.to(material.uniforms.uProgress, { value: 1.0, duration: 2.5, ease: "power3.out" });
                            gsap.to(material.uniforms.uDriftStrength, { value: 0.35, duration: 2.5, ease: "power3.out" });
                            gsap.to(material.uniforms.uColor.value, { r: 0.44, g: 0.71, b: 1.0, duration: 2.0 });
                        } else if (sectionMode === 'connect-the-stars') {
                            sectionMode = null;
                            visitorConstellationRoot.visible = false;
                            updatePositionsToShape(getDefaultFieldPositions(3000));
                            gsap.killTweensOf(material.uniforms.uProgress);
                            gsap.to(material.uniforms.uProgress, { value: 1.0, duration: 2.0, ease: "power3.out" });
                            gsap.to(material.uniforms.uDriftStrength, { value: 0.1, duration: 2.0, ease: "power3.out" });
                            gsap.to(material.uniforms.uColor.value, { r: 0.345, g: 0.651, b: 1.0, duration: 2.0 });
                        }
                    }

                    if (state.activeShape !== prevState.activeShape) {
                        let newTarget;
                        const SCROLL_PARTICLE_COUNT = 3000;
                        switch (state.activeShape) {
                            case 'STAR_SYSTEM': newTarget = getStarSystemPositions(SCROLL_PARTICLE_COUNT); break;
                            case 'NEURAL_GRAPH': newTarget = getNeuralGraphPositions(SCROLL_PARTICLE_COUNT); break;
                            case 'FLUID_RIPPLE': newTarget = getFluidRipplePositions(SCROLL_PARTICLE_COUNT); break;
                            case 'DEFAULT_FIELD':
                            default: newTarget = getDefaultFieldPositions(SCROLL_PARTICLE_COUNT); break;
                        }

                        // Reset mesh transforms from the intro text alignment so new shapes are visible
                        gsap.to(particles.position, { x: 0, y: 0, z: 0, duration: 2.5, ease: "power3.out" });
                        gsap.to(material.uniforms.uScale, { value: 1.5, duration: 2.5, ease: "power3.out" });
                        gsap.to(bgMaterial.uniforms.uColor.value, { r: 0.345, g: 0.651, b: 1.0, duration: 2.5 });

                        updatePositionsToShape(newTarget);

                        gsap.killTweensOf(material.uniforms.uProgress);
                        gsap.to(material.uniforms.uProgress, {
                            value: 1.0,
                            duration: 3.0,
                            ease: "power3.out"
                        });
                    }
                }
            );

            // We start with a bit of drift, then settle
            material.uniforms.uDriftStrength.value = 1.0;

            // --- Scene 1: Water Bottle (Fluidity/Aquatics) — Water Blue ---
            const bottleAt = addMorph(bottleShape, 2, "power2.inOut");
            tl.to(material.uniforms.uColor.value, { r: 0.1, g: 0.5, b: 0.9, duration: 0.5 }, bottleAt)
                .to(material.uniforms.uDriftStrength, {
                    value: 0.1,
                    duration: 2.0,
                    ease: "power2.inOut"
                }, "<")
                .to(camera.position, { z: 40, duration: 2.0, ease: "power2.inOut" }, "<");

            // --- Transition 1 (Explode): Bottle → Eagle Scout Medal — Metallic Silver-Blue ---
            tl.to(material.uniforms.uDriftStrength, { value: 1.3, duration: 1.0, ease: "power2.in" })
                .to(material.uniforms.uColor.value, { r: 0.85, g: 0.9, b: 0.95, duration: 1.0 }, "<");

            const eagleAt = addMorph(eagleShape, 1.5, "power2.out");
            tl.to(material.uniforms.uDriftStrength, { value: 0.1, duration: 1.5, ease: "power2.out" }, eagleAt)
                .to(camera.position, { z: 45, y: 0, duration: 1.5, ease: "power2.out" }, "<");

            // --- Transition 2 (Implode → Explode): Scout Logo → CV Bounding Box — Green ---
            tl.to(material.uniforms.uScale, { value: 0.01, duration: 1.0, ease: "power3.in" })
                .to(material.uniforms.uColor.value, { r: 0.2, g: 0.9, b: 0.4, duration: 1.0 }, "<");

            const boxAt = addMorph(cvBoxShape, 1.5, "power2.out");
            tl.to(material.uniforms.uScale, { value: 1.5, duration: 0.5, ease: "power4.out" }, boxAt)
                .to(material.uniforms.uDriftStrength, { value: 0.1, duration: 1.5, ease: "power2.out" }, boxAt)
                .to(camera.position, { z: 40, y: 0, duration: 1.5, ease: "power2.out" }, "<");

            tl.to(camera.position, { z: 15, duration: 2.0, ease: "power4.in" }); // Zoom into bounding box

            // --- Transition 3 (Explode): CV Box → Telescope — Purple ---
            tl.to(material.uniforms.uDriftStrength, { value: 1.5, duration: 1.0, ease: "power2.in" })
                .to(material.uniforms.uColor.value, { r: 0.73, g: 0.54, b: 1.0, duration: 1.0 }, "<");

            const transitAt = addMorph(transitShape, 2, "power2.out");
            tl.to(material.uniforms.uDriftStrength, { value: 0.1, duration: 2.0, ease: "power2.out" }, transitAt)
                .to(camera.position, { z: 50, x: 0, y: 0, duration: 2.0, ease: "power2.inOut" }, "<")
                .fromTo(material.uniforms.uTransitX, { value: -20 }, { value: 20, duration: 3.5, ease: "none", immediateRender: false }, transitAt);

            tl.set(material.uniforms.uTransitX, { value: -1000 });

            // --- Transition 4 (Implode → Explode): Telescope → Steve Wong Text — Blue ---
            tl.to(material.uniforms.uScale, { value: 0.01, duration: 1.0, ease: "power3.in" })
                .to(material.uniforms.uColor.value, { r: 0.345, g: 0.651, b: 1.0, duration: 1.0 }, "<");

            const textAt = addMorph(textShape, 2, "power2.out");
            tl.to(material.uniforms.uScale, { value: 1.5, duration: 0.5, ease: "power4.out" }, textAt)
                .to(material.uniforms.uDriftStrength, { value: 0.1, duration: 2, ease: "power2.out" }, textAt)
                .to(camera.position, { z: 65, y: 0, duration: 2.0, ease: "power2.out" }, "<");

            // Land the particle signature on the name in the portfolio heading.
            const landing = { progress: 0 };
            tl.to(landing, { progress: 1, duration: 2, ease: "power2.inOut" })
                .to(container, { opacity: 0, duration: 0.8, ease: "power2.inOut" }, "-=0.5");

            const textBounds = new THREE.Box3().setFromArray(textShape);
            const textWidth = textBounds.max.x - textBounds.min.x;
            const heading = document.querySelector('.hero h1');
            const name = heading?.querySelector('span');
            let currentMorph;
            let introSway = 0.2;
            let enteredPortfolio = false;
            let stopPageScroll;
            let sectionObserver;

            // Each finished shape gets a flat scroll range, like a centered Flowing Gallery card.
            const stops = [...morphs.map(morph => morph.at + morph.duration), tl.duration()];
            let targetTime = stops[0];
            let displayedTime = targetTime;

            function scrubIntro() {
                if (disposed || enteredPortfolio) return;
                const scroller = scrollerRef.current;
                const distance = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
                const offset = scroller?.scrollTop ?? 0;
                const atEnd = distance > 0 && offset >= distance - 1;
                const progress = atEnd ? 1 : THREE.MathUtils.clamp(offset / Math.max(1, distance), 0, 1);
                const position = progress * (stops.length - 1);
                const segment = Math.min(Math.floor(position), stops.length - 2);
                const hold = 0.16;
                const start = segment === 0 ? 0 : hold;
                const end = segment === stops.length - 2 ? 1 : 1 - hold;
                const blend = THREE.MathUtils.smoothstep(position - segment, start, end);
                targetTime = THREE.MathUtils.lerp(stops[segment], stops[segment + 1], blend);
                dialogRef.current?.style.setProperty('--intro-progress', progress);
            }

            function renderIntro(time) {
                tl.time(time, true);
                const morph = morphs.findLast(item => item.at <= time);
                if (morph !== currentMorph) {
                    geometry.attributes.position.array.set(morph.from);
                    geometry.attributes.aTarget.array.set(morph.target);
                    geometry.attributes.position.needsUpdate = true;
                    geometry.attributes.aTarget.needsUpdate = true;
                    currentMorph = morph;
                }

                const blend = morph.ease(Math.min(1, (time - morph.at) / morph.duration));
                material.uniforms.uProgress.value = blend;
                const portraitScale = Math.min(1, camera.aspect / 0.85);
                let scale = portraitScale;
                introSway = 0.2;
                particles.position.set(0, 0, 0);
                if (morph.target === textShape && textWidth > 0) {
                    const height = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
                    const unitsPerPixel = height / window.innerHeight;
                    // Fit the fully formed signature, including its shader scale, on every viewport.
                    const signatureScale = height * camera.aspect * 0.72 / (textWidth * 1.5);
                    scale = THREE.MathUtils.lerp(portraitScale, signatureScale, blend);
                    const fit = landing.progress;
                    introSway = THREE.MathUtils.lerp(0.2, 0.025, blend) * (1 - fit);
                    if (fit > 0 && name) {
                        const rect = name.getBoundingClientRect();
                        particles.position.set(
                            (rect.left + rect.width / 2 - window.innerWidth / 2) * unitsPerPixel * fit,
                            (window.innerHeight / 2 - rect.top - rect.height / 2) * unitsPerPixel * fit, 0
                        );
                        scale = THREE.MathUtils.lerp(scale, rect.width * unitsPerPixel / (textWidth * 1.5), fit);
                    }
                }
                particles.scale.setScalar(scale);
            }

            // ============================================================
            // 9. REVEAL PORTFOLIO & CLEANUP
            // ============================================================

            function cleanup() {
                if (disposed || enteredPortfolio) return;
                enteredPortfolio = true;
                material.uniforms.uIntro.value = 0;
                tl.kill();
                const dialog = dialogRef.current;
                if (dialog?.open) {
                    dialog.close();
                    heading?.focus({ preventScroll: true });
                }

                container.style.zIndex = "-30";
                container.style.backgroundColor = "transparent";
                gsap.fromTo(container, { opacity: 0 }, { opacity: 1, duration: 0.35 });
                particles.position.set(0, 0, 0);
                particles.scale.setScalar(1);
                camera.position.z = 50;
                updatePositionsToShape(getDefaultFieldPositions(3000));
                material.uniforms.uTransitX.value = -1000;
                material.uniforms.uProgress.value = 1;
                material.uniforms.uDriftStrength.value = 0.25;
                material.uniforms.uScale.value = 1.5;
                material.uniforms.uColor.value.setRGB(0.345, 0.651, 1);
                useGalleryStore.getState().setIntroFinished(true);

                // Reduce the number of drawn particles for the scroll effect
                geometry.setDrawRange(0, 3000);
                bgGeometry.setDrawRange(0, isMobileOrTablet ? 1000 : 2500);

                // Import Motion scroll and map page scroll progress to camera
                import('motion').then(({ scroll }) => {
                    if (disposed) return;
                    stopPageScroll = scroll((progress) => {
                        // progress is 0 to 1
                        // Move the camera down and tilt it as the user scrolls
                        currentScrollProgress = progress;
                        camera.position.y = -(progress * 20);
                        camera.rotation.x = progress * (Math.PI / 4);
                    });
                });

                // ============================================================
                // SECTION-AWARE PARTICLE SPLIT OBSERVER
                // When AI Lab or Work Experience sections enter the viewport,
                // particles split to left+right sides to frame the content.
                // ============================================================
                const SCROLL_PC = 3000;
                const intersectingSections = new Set();
                
                sectionObserver = new IntersectionObserver((entries) => {
                    // Update the set of currently intersecting sections
                    for (const entry of entries) {
                        if (entry.isIntersecting) {
                            intersectingSections.add(entry.target.id);
                        } else {
                            intersectingSections.delete(entry.target.id);
                        }
                    }

                    // Determine the active section
                    let activeSection = null;
                    if (intersectingSections.has('connect-the-stars')) {
                        activeSection = 'connect-the-stars';
                    } else if (intersectingSections.has('ai-lab')) {
                        activeSection = 'ai-lab';
                    } else if (intersectingSections.has('experience')) {
                        activeSection = 'experience';
                    }

                    if (activeSection && activeSection !== sectionMode) {
                        sectionMode = activeSection;

                        // Generate the appropriate shape
                        let newTarget;
                        if (activeSection === 'connect-the-stars') {
                            newTarget = getDispersedSkyShape(SCROLL_PC);
                            visitorConstellationRoot.visible = true;
                        } else {
                            visitorConstellationRoot.visible = false;
                            if (activeSection === 'ai-lab') {
                                newTarget = getSplitAILabShape(SCROLL_PC);
                            } else {
                                newTarget = getSplitExperienceShape(SCROLL_PC);
                            }
                        }

                        // Reset mesh transforms and enable normal rotation
                        gsap.to(particles.position, { x: 0, z: 0, duration: 3.0, ease: "power3.out" });
                        gsap.to(particles.rotation, { x: 0, y: 0, z: 0, duration: 3.0, ease: "power3.out" });
                        gsap.to(material.uniforms.uScale, { value: 1.0, duration: 3.0, ease: "power3.out" });
                        gsap.to(material.uniforms.uDriftStrength, { value: activeSection === 'connect-the-stars' ? 0.35 : 0.08, duration: 3.0, ease: "power3.out" });

                        // Morph to the target shape
                        updatePositionsToShape(newTarget);
                        gsap.killTweensOf(material.uniforms.uProgress);
                        gsap.to(material.uniforms.uProgress, {
                            value: 1.0,
                            duration: 3.5,
                            ease: "power3.out"
                        });

                        // Subtle color shift per section
                        if (activeSection === 'connect-the-stars') {
                            gsap.to(material.uniforms.uColor.value, { r: 0.44, g: 0.71, b: 1.0, duration: 2.5 });
                        } else if (activeSection === 'ai-lab') {
                            gsap.to(material.uniforms.uColor.value, { r: 0.45, g: 0.55, b: 1.0, duration: 2.5 });
                        } else {
                            gsap.to(material.uniforms.uColor.value, { r: 0.2, g: 0.9, b: 0.5, duration: 2.5 });
                        }

                        // Make background particles visible again
                        gsap.to(bgMaterial.uniforms.uColor.value, { r: 0.345, g: 0.651, b: 1.0, duration: 2.5 });

                    } else if (!activeSection && sectionMode) {
                        // Sections left viewport — restore default scattered field
                        sectionMode = null;
                        visitorConstellationRoot.visible = false;
                        const defaultTarget = getDefaultFieldPositions(SCROLL_PC);
                        updatePositionsToShape(defaultTarget);
                        gsap.killTweensOf(material.uniforms.uProgress);
                        gsap.to(material.uniforms.uProgress, {
                            value: 1.0,
                            duration: 2.5,
                            ease: "power3.out"
                        });
                        gsap.to(material.uniforms.uColor.value, { r: 0.345, g: 0.651, b: 1.0, duration: 2.5 });
                    }
                }, {
                    threshold: 0.05,
                    rootMargin: "-10% 0px -10% 0px"
                });

                // Observe the target sections
                const aiLabEl = document.getElementById('ai-lab');
                const experienceEl = document.getElementById('experience');
                const constellationEl = document.getElementById('connect-the-stars');
                if (aiLabEl) sectionObserver.observe(aiLabEl);
                if (experienceEl) sectionObserver.observe(experienceEl);
                if (constellationEl) sectionObserver.observe(constellationEl);


            }

            // ============================================================
            // 10. SKIP BUTTON & RESIZE HANDLER
            // ============================================================

            const skipIntro = () => {
                window.dispatchEvent(new CustomEvent('start-scramble'));
                cleanup();
            };

            const handleResize = () => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
                if (renderTarget) renderTarget.setSize(window.innerWidth, window.innerHeight);
                if (!enteredPortfolio) {
                    scrubIntro();
                    renderIntro(displayedTime);
                }
            };
            window.addEventListener('resize', handleResize);

            // If user toggled Full Graphics ON after already entering in Lite Mode,
            // skip the intro overlay and start directly in the ambient background state.
            if (!disposed) {
                scrubRef.current = scrubIntro;
                finishRef.current = skipIntro;
                if (useGalleryStore.getState().isIntroFinished) cleanup();
                else {
                    scrubIntro();
                    renderIntro(displayedTime);
                }
                animate();
            }

            return () => {
                if (scrubRef.current === scrubIntro) scrubRef.current = null;
                if (finishRef.current === skipIntro) finishRef.current = null;
                unsubscribeGallery();
                canvas.removeEventListener('webglcontextlost', handleContextLost, false);
                window.removeEventListener('resize', handleResize);
                window.removeEventListener('keydown', handleKeyDownEasterEggs);
                window.removeEventListener('mousemove', handleMouseMoveBH);
                window.removeEventListener('mousedown', handleMouseDownBH);
                window.removeEventListener('mouseup', handleMouseUpBH);
                window.removeEventListener('keyup', handleKeyUpBH);
                window.removeEventListener('pointermove', handleConstellationHover);
                window.removeEventListener('pointerdown', handleConstellationPointerDown);
                window.removeEventListener('pointerup', handleConstellationPointerUp);
                window.removeEventListener('click', handleConstellationClick);
                clearVisitorConstellations();
                constellationHitGeo.dispose();
                constellationHitMat.dispose();
                sectionObserver?.disconnect();
                stopPageScroll?.();
                if (animationId) cancelAnimationFrame(animationId);
                renderer.dispose();
                geometry.dispose();
                material.dispose();
                bgGeometry.dispose();
                bgMaterial.dispose();
                postMaterial.dispose();
                quadGeo.dispose();
                if (renderTarget) renderTarget.dispose();
                scene.remove(particles);
                scene.remove(bgParticles);
                tl.kill();
            };

        } // end of initShapesAndTimeline

        // Start the async initialization
        const cleanupFnPromise = initShapesAndTimeline();

        return () => {
            disposed = true;
            cleanupFnPromise.then(cleanupFn => {
                if (cleanupFn) cleanupFn();
            });
        };
    }, [smoothVelocity]);

    return (
        <div
            ref={containerRef}
            className={`fixed inset-0 ${introFinished ? '-z-[30] bg-transparent' : 'z-[9999] bg-[#0d1117]'}`}
        >
            <canvas ref={canvasRef} className="w-full h-full block" />
            {!introFinished && (
                <dialog ref={dialogRef} aria-label="Portfolio introduction"
                    className="fixed inset-0 m-0 h-dvh w-screen max-h-none max-w-none border-0 bg-transparent p-0 text-text-main backdrop:bg-transparent"
                    onCancel={event => { event.preventDefault(); finishRef.current?.(); }}>
                    <div ref={scrollerRef} tabIndex={0} role="region" aria-label="Scroll to explore the introduction"
                        className="h-full overflow-y-auto overscroll-contain focus-visible:outline-accent-primary focus-visible:-outline-offset-2"
                        onScroll={() => scrubRef.current?.()}>
                        <div aria-hidden="true" className="h-[1000%]" />
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-linear-to-t from-bg-color to-transparent px-6 pt-10 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-10">
                        <div className="pb-2 font-fira text-sm text-text-bold">
                            Scroll to explore
                            <div aria-hidden="true" className="mt-2 h-px bg-white/25">
                                <div className="h-full origin-left bg-accent-primary" style={{ transform: 'scaleX(var(--intro-progress, 0))' }} />
                            </div>
                        </div>
                        <button type="button" onClick={() => finishRef.current?.()}
                            className="pointer-events-auto min-h-11 rounded border border-accent-primary/60 px-4 text-sm text-accent-primary hover:bg-accent-primary/15 focus-visible:outline-accent-primary">
                            Skip Intro
                        </button>
                    </div>
                </dialog>
            )}
        </div>
    );
}
