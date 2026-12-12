"use client";

import React, { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HeroProvider } from "@/app/hero-section/provider/HeroProvider";
import { heroConfig } from "@/app/hero-section/config/hero.config";
import HeroSectionContent from "@/app/hero-section/components/HeroSectionContent";
import Portrait from "@/app/hero-section/components/Portrait";
import { OriginSection } from "@/components/origin-section/components/OriginSection";
import MobileTabletAbout from "@/components/origin-section/components/MobileTabletAbout";

if (typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothRange = (v, min, max) => {
    const t = clamp01((v - min) / (max - min));
    return t * t * (3 - 2 * t);
};

export default function HeroToAboutStage() {
    const trackRef = useRef(null);
    const stickyRef = useRef(null);
    const portraitSlotRef = useRef(null);
    const frameRef = useRef(null);
    const backdropRef = useRef(null);
    const maskRef = useRef(null);
    const fadeOverlayRef = useRef(null);
    const mobileNameLeftRef = useRef(null);
    const mobileNameRightRef = useRef(null);
    const captionRef = useRef(null);
    const heroHudRef = useRef(null);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        let ctx = null;
        let lastWidth = window.innerWidth;
        let resizeTimer = null;

        const resetInlineStyles = () => {
            if (frameRef.current) {
                frameRef.current.style.transform = "";
                frameRef.current.style.borderRadius = "";
                frameRef.current.style.overflow = "";
            }
            if (backdropRef.current) backdropRef.current.style.opacity = "";
            if (maskRef.current) {
                maskRef.current.style.maskImage =
                    "linear-gradient(to bottom, black 0%, black 76%, rgba(0,0,0,0.7) 88%, transparent 100%)";
                maskRef.current.style.webkitMaskImage =
                    "linear-gradient(to bottom, black 0%, black 76%, rgba(0,0,0,0.7) 88%, transparent 100%)";
            }
            if (fadeOverlayRef.current) fadeOverlayRef.current.style.opacity = "";
            if (mobileNameLeftRef.current) {
                mobileNameLeftRef.current.style.opacity = "";
                mobileNameLeftRef.current.style.transform = "";
            }
            if (mobileNameRightRef.current) {
                mobileNameRightRef.current.style.opacity = "";
                mobileNameRightRef.current.style.transform = "";
            }
            if (captionRef.current) captionRef.current.style.opacity = "";
            if (heroHudRef.current) heroHudRef.current.style.opacity = "";
        };

        const computeTargetMetrics = () => {
            const track = trackRef.current;
            const stickyEl = stickyRef.current;
            const slot = portraitSlotRef.current;
            const frame = frameRef.current;
            const stickyH = stickyEl?.offsetHeight || window.innerHeight || 800;
            const isTablet = window.innerWidth >= 640;

            if (!track || !slot || !frame) {
                return { targetY: 0, targetScale: isTablet ? 0.8 : 0.85 };
            }

            const trackRect = track.getBoundingClientRect();
            const slotRect = slot.getBoundingClientRect();
            const frameHeight = frame.offsetHeight || 300;
            const frameWidth = frame.offsetWidth || 320;

            // Scale portrait so it fits cleanly inside the dedicated slot width & height
            const scaleByWidth = (slotRect.width * 0.94) / frameWidth;
            const scaleByHeight = (slotRect.height * 0.96) / frameHeight;
            const targetScale = Math.min(
                isTablet ? 0.84 : 0.88,
                Math.max(0.62, Math.min(scaleByWidth, scaleByHeight))
            );

            // Exact center of slot inside the sticky container when track hits bottom (p = 1)
            const slotCenterInTrack = slotRect.top - trackRect.top + slotRect.height / 2;
            const slotCenterInStickyAtEnd = slotCenterInTrack - (trackRect.height - stickyH);

            // Portrait natural center inside the sticky container (top-[52%] -translate-y-[46%])
            const frameNaturalCenterInSticky = stickyH * 0.52 + frameHeight * 0.04;

            const targetY = slotCenterInStickyAtEnd - frameNaturalCenterInSticky;
            return { targetY, targetScale };
        };

        let metrics = computeTargetMetrics();

        const applyProgress = (p) => {
            const isTablet = window.innerWidth >= 640;
            const eased = smoothRange(p, 0, 1);

            const scale = 1 - eased * (1 - metrics.targetScale);
            const y = eased * metrics.targetY;
            const radius = Math.round(eased * (isTablet ? 22 : 20));

            if (frameRef.current) {
                frameRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
                frameRef.current.style.borderRadius = `${radius}px`;
                frameRef.current.style.overflow = p > 0.02 ? "hidden" : "visible";
            }

            if (backdropRef.current) {
                backdropRef.current.style.opacity = smoothRange(p, 0.12, 0.72).toFixed(3);
            }

            if (maskRef.current) {
                const mProg = clamp01(p * 1.8);
                const midAlpha = (0.7 + 0.3 * mProg).toFixed(3);
                const bottomAlpha = mProg.toFixed(3);
                const grad = `linear-gradient(to bottom, black 0%, black 76%, rgba(0,0,0,${midAlpha}) 88%, rgba(0,0,0,${bottomAlpha}) 100%)`;
                maskRef.current.style.maskImage = grad;
                maskRef.current.style.webkitMaskImage = grad;
            }

            if (fadeOverlayRef.current) {
                fadeOverlayRef.current.style.opacity = (
                    1 - smoothRange(p, 0.05, 0.55)
                ).toFixed(3);
            }

            const nameFade = 1 - smoothRange(p, 0.0, 0.25);
            const nameShift = smoothRange(p, 0.0, 0.25) * -14;
            if (mobileNameLeftRef.current) {
                mobileNameLeftRef.current.style.opacity = nameFade.toFixed(3);
                mobileNameLeftRef.current.style.transform = `translate3d(0, ${nameShift.toFixed(1)}px, 0)`;
            }
            if (mobileNameRightRef.current) {
                mobileNameRightRef.current.style.opacity = nameFade.toFixed(3);
                mobileNameRightRef.current.style.transform = `translate3d(0, ${nameShift.toFixed(1)}px, 0)`;
            }

            if (captionRef.current) {
                captionRef.current.style.opacity = smoothRange(p, 0.65, 0.96).toFixed(3);
            }

            if (heroHudRef.current) {
                heroHudRef.current.style.opacity = (
                    1 - smoothRange(p, 0.08, 0.45)
                ).toFixed(3);
            }
        };

        const initMobileTabletScroll = () => {
            if (ctx) {
                ctx.revert();
                ctx = null;
            }

            if (window.innerWidth > 1024) {
                resetInlineStyles();
                return;
            }

            if (prefersReducedMotion) {
                resetInlineStyles();
                return;
            }

            const track = trackRef.current;
            if (!track) return;

            metrics = computeTargetMetrics();

            ctx = gsap.context(() => {
                ScrollTrigger.create({
                    trigger: track,
                    start: "top top",
                    end: "bottom bottom",
                    scrub: true,
                    invalidateOnRefresh: true,
                    onRefresh: () => {
                        metrics = computeTargetMetrics();
                    },
                    onUpdate: (self) => {
                        applyProgress(self.progress);
                    },
                });
            }, track);
        };

        initMobileTabletScroll();

        const handleResize = () => {
            const w = window.innerWidth;
            if (w === lastWidth && w <= 1024) return;
            lastWidth = w;
            initMobileTabletScroll();
            ScrollTrigger.refresh();
        };

        const handleOrientation = () => {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                lastWidth = window.innerWidth;
                initMobileTabletScroll();
                ScrollTrigger.refresh();
            }, 160);
        };

        window.addEventListener("resize", handleResize, { passive: true });
        window.addEventListener("orientationchange", handleOrientation, {
            passive: true,
        });

        return () => {
            if (resizeTimer) clearTimeout(resizeTimer);
            window.removeEventListener("resize", handleResize);
            window.removeEventListener("orientationchange", handleOrientation);
            if (ctx) ctx.revert();
        };
    }, []);

    return (
        <HeroProvider config={heroConfig}>
            {/* Shared Hero-to-About Transition Track */}
            <div ref={trackRef} className="relative w-full bg-[#E6DDD2]">
                {/* Single Portrait Layer:
                    - Mobile/Tablet (<=1024px): Inside an absolute inset-0 overlay spanning trackRef, stickyRef (top-0 h-[100svh], zero negative margin) sticks cleanly and stops at trackRef's bottom.
                    - Desktop (>=1025px): Absolute top-0 100svh inside Hero, 100% identical to original layout. */}
                <div className="max-[1024px]:absolute max-[1024px]:inset-0 min-[1025px]:static max-[1024px]:z-[35] min-[1025px]:z-20 pointer-events-none">
                    <div
                        ref={stickyRef}
                        className="max-[1024px]:sticky max-[1024px]:top-0 max-[1024px]:h-[100svh] min-[1025px]:absolute min-[1025px]:inset-x-0 min-[1025px]:top-0 min-[1025px]:h-[100svh] pointer-events-none"
                    >
                        <Portrait
                            frameRef={frameRef}
                            backdropRef={backdropRef}
                            maskRef={maskRef}
                            fadeOverlayRef={fadeOverlayRef}
                            mobileNameLeftRef={mobileNameLeftRef}
                            mobileNameRightRef={mobileNameRightRef}
                            captionRef={captionRef}
                        />
                    </div>
                </div>

                {/* Hero Section (without duplicate Portrait) */}
                <HeroSectionContent hidePortrait heroHudRef={heroHudRef} />

                {/* Mobile & Tablet About Opening + Dedicated Portrait Landing Slot (hidden on Desktop >=1025px) */}
                <div
                    id="about-mobile-anchor"
                    className="min-[1025px]:hidden relative w-full bg-[#E6DDD2] text-[#14100E] px-5 sm:px-8 md:px-12 pt-3 pb-4"
                >
                    <div className="max-w-xl sm:max-w-2xl md:max-w-3xl mx-auto">
                        <div className="flex items-center justify-between border-b border-[#14100E]/12 pb-2.5 mb-5 sm:mb-6">
                            <span className="font-dm-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#051024]/70 font-semibold">
                                01 — THE BEGINNING
                            </span>
                            <span className="font-dm-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#6B625A]">
                                DIRECTOR OF PHOTOGRAPHY
                            </span>
                        </div>

                        <div className="mb-5 sm:mb-6 pl-4 border-l-2 border-[#012CEB]/60">
                            <p className="font-serif-italic italic text-[20px] sm:text-[24px] text-[#14100E] leading-snug">
                                I&apos;m an open book.
                            </p>
                            <p className="font-sans text-[13px] sm:text-[14.5px] text-[#14100E]/75 mt-1 leading-relaxed">
                                Here&apos;s the unfiltered timeline of how I figured things out.
                            </p>
                        </div>

                        <div className="mb-4">
                            <span className="inline-block font-serif-italic italic text-[20px] sm:text-[24px] text-[#012CEB] leading-none">
                                how it all started.
                            </span>
                            <svg
                                className="w-36 sm:w-44 h-2 mt-1 overflow-visible"
                                viewBox="0 0 160 8"
                                fill="none"
                                aria-hidden="true"
                            >
                                <path
                                    d="M 2,4 Q 80,7 158,3"
                                    stroke="#012CEB"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                />
                            </svg>
                        </div>

                        {/* Dedicated Portrait Landing Slot — NO text here, only the landed Hero image */}
                        <div
                            ref={portraitSlotRef}
                            className="w-full h-[290px] sm:h-[360px] md:h-[400px]"
                            aria-hidden="true"
                        />
                    </div>
                </div>
            </div>

            {/* About Section */}
            <section id="about" aria-label="About Anup Rawat">
                {/* Mobile & Tablet Editorial Story Experience (<= 1024px) */}
                <div className="min-[1025px]:hidden">
                    <MobileTabletAbout />
                </div>

                {/* Desktop Original 2-Page Diary Spread (>= 1025px) — UNCHANGED */}
                <div className="hidden min-[1025px]:block">
                    <OriginSection />
                </div>
            </section>
        </HeroProvider>
    );
}
