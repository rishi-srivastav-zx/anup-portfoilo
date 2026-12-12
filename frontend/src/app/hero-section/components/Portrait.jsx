"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useHeroConfig, useHeroMotion } from "../provider/HeroProvider";

export default function Portrait({
    outerClassName = "absolute inset-x-0 top-[52%] -translate-y-[46%] z-20 flex justify-center pointer-events-none",
    frameRef = null,
    backdropRef = null,
    maskRef = null,
    fadeOverlayRef = null,
    mobileNameLeftRef = null,
    mobileNameRightRef = null,
    captionRef = null,
} = {}) {
    const { config } = useHeroConfig();
    const { mousePosition, setHoveringPortrait } = useHeroMotion();
    const { images, content: { heroName } } = config;
    const shouldReduceMotion = useReducedMotion();

    const portraitX = shouldReduceMotion ? 0 : mousePosition.x * 8;
    const portraitY = shouldReduceMotion ? 0 : mousePosition.y * 8;

    const containerVariants = {
        hidden: {},
        visible: {
            transition: { staggerChildren: 0.08, delayChildren: 0.3 }
        },
        hover: {
            transition: { staggerChildren: 0.03 }
        }
    };

    const wordLeftVariants = {
        hidden: { opacity: 0, x: shouldReduceMotion ? 0 : -30 },
        visible: { 
            opacity: 1, 
            x: 0, 
            transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] } 
        },
    };
    
    const wordRightVariants = {
        hidden: { opacity: 0, x: shouldReduceMotion ? 0 : 30 },
        visible: { 
            opacity: 1, 
            x: 0, 
            transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] } 
        },
    };

    const letterHoverVariants = {
        hidden: { filter: shouldReduceMotion ? 'none' : 'blur(12px)' },
        visible: { filter: 'blur(0px)', transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } },
        hover: { y: shouldReduceMotion ? 0 : -4, transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] } }
    };

    return (
        <div className={outerClassName}>
            <motion.div
                animate={{ x: portraitX, y: portraitY }}
                transition={{ type: "spring", stiffness: 50, damping: 25 }}
                className="pointer-events-auto"
            >
            <div ref={frameRef} className="pointer-events-auto">
                <motion.div
                    initial={{ y: shouldReduceMotion ? 0 : 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    whileHover={shouldReduceMotion ? {} : { scale: 1.02 }}
                    onHoverStart={() => setHoveringPortrait(true)}
                    onHoverEnd={() => setHoveringPortrait(false)}
                    transition={{
                        y: { duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.2 },
                        opacity: { duration: 1.2, delay: 0.2 },
                        scale: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
                    }}
                    className="relative w-[clamp(300px,95vw,390px)] sm:w-[clamp(320px,44vw,500px)] lg:w-[clamp(440px,50vw,680px)] max-h-[calc(100svh-120px)] sm:max-h-[calc(100svh-140px)] aspect-[836/712] select-none rounded-[inherit]"
                >
                    {/* Editorial Studio Backdrop (fades in only during mobile/tablet Hero-to-About transition) */}
                    <div
                        ref={backdropRef}
                        aria-hidden="true"
                        className="absolute inset-0 z-0 opacity-0 pointer-events-none rounded-[inherit] border border-[#14100E]/15 shadow-[0_24px_60px_-15px_rgba(20,16,14,0.28)]"
                        style={{
                            background:
                                "radial-gradient(circle at 50% 35%, #2C2520 0%, #171310 75%, #0F0C0A 100%)",
                        }}
                    />

                    {/* Mobile Only Name: ANUP — positioned upward above the hair/forehead */}
                    <motion.div
                        ref={mobileNameLeftRef}
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        whileHover="hover"
                        className="sm:hidden absolute -top-7 sm:-top-8 left-0.5 sm:left-0 z-30 pointer-events-auto"
                        style={{ fontFamily: "'Montserrat', sans-serif" }}
                        aria-hidden="true"
                    >
                        <motion.span
                            variants={wordLeftVariants}
                            className="flex font-black tracking-[-0.03em] uppercase leading-none text-[#14100E]"
                            style={{
                                fontSize: "clamp(22px, 7.2vw, 32px)",
                                fontWeight: 800,
                            }}
                        >
                            {heroName.first.split('').map((char, index) => (
                                <motion.span key={`m-first-${index}`} variants={letterHoverVariants} className="inline-block">
                                    {char}
                                </motion.span>
                            ))}
                        </motion.span>
                    </motion.div>

                    {/* Single Consolidated Portrait Cutout Image */}
                    <div
                        ref={maskRef}
                        className="relative w-full h-full z-10 rounded-[inherit] overflow-hidden"
                        style={{
                            maskImage:
                                "linear-gradient(to bottom, black 0%, black 76%, rgba(0,0,0,0.7) 88%, transparent 100%)",
                            WebkitMaskImage:
                                "linear-gradient(to bottom, black 0%, black 76%, rgba(0,0,0,0.7) 88%, transparent 100%)",
                        }}
                    >
                        <Image
                            src={images?.portrait || "/images/anup_portrait.webp"}
                            alt="Anup Rawat"
                            fill
                            priority
                            sizes="(max-width: 640px) 95vw, (max-width: 1024px) 50vw, 680px"
                            style={{
                                objectFit: "contain",
                                objectPosition: "center center",
                                filter: "contrast(1.02)",
                            }}
                        />
                    </div>

                    {/* Soft natural bottom gradient overlay matching warm beige background */}
                    <div
                        ref={fadeOverlayRef}
                        className="absolute inset-x-0 bottom-0 z-20 pointer-events-none h-16 sm:h-20 md:h-28"
                        style={{
                            background:
                                "linear-gradient(to bottom, rgba(230, 221, 210, 0) 0%, rgba(230, 221, 210, 0.45) 40%, rgba(230, 221, 210, 0.9) 78%, #E6DDD2 100%)",
                        }}
                    />

                    {/* Editorial Plate Caption (fades in once portrait lands in About on mobile/tablet) */}
                    <div
                        ref={captionRef}
                        aria-hidden="true"
                        className="absolute inset-x-4 bottom-3 z-25 flex items-center justify-between opacity-0 pointer-events-none"
                    >
                        <span className="font-dm-mono text-[9px] sm:text-[10px] uppercase tracking-[0.22em] text-[#F4EDE4]/85">
                            ANUP RAWAT
                        </span>
                        <span className="font-dm-mono text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-[#F4EDE4]/65">
                            FTII &apos;24
                        </span>
                    </div>

                    {/* Mobile Only Name: RAWAT — positioned on the right side flanking head/shoulder */}
                    <motion.div
                        ref={mobileNameRightRef}
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        whileHover="hover"
                        className="sm:hidden absolute top-[22%] right-1.5 sm:right-2 z-30 pointer-events-auto"
                        style={{ fontFamily: "'Montserrat', sans-serif" }}
                        aria-hidden="true"
                    >
                        <motion.span
                            variants={wordRightVariants}
                            className="flex font-black tracking-[-0.03em] uppercase leading-none text-[#14100E]"
                            style={{
                                fontSize: "clamp(24px, 8vw, 36px)",
                                fontWeight: 800,
                            }}
                        >
                            {heroName.last.split('').map((char, index) => (
                                <motion.span key={`m-last-${index}`} variants={letterHoverVariants} className="inline-block">
                                    {char}
                                </motion.span>
                            ))}
                        </motion.span>
                    </motion.div>
                </motion.div>
            </div>
            </motion.div>
        </div>
    );
}
