"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import TypewriterText from "./TypewriterText";

const SIGNATURE_ANUP_PATH =
    "M 135,238 C 145,235 165,185 190,110 C 198,84 204,60 212,58 C 218,58 226,90 236,150 C 244,195 250,228 252,234 C 250,210 238,168 214,170 C 196,172 198,194 220,192 C 236,190 252,185 264,180 C 272,176 280,170 286,182 C 290,192 290,215 292,230 C 294,202 304,172 318,172 C 328,172 332,198 334,228 C 336,234 344,232 352,218 C 358,206 364,176 370,174 C 372,192 374,226 388,226 C 398,226 404,192 408,176 C 410,196 412,216 418,226 C 424,212 430,178 436,174 C 436,195 432,250 428,295 C 424,302 420,285 422,245 C 424,215 430,192 436,180 C 444,168 472,170 470,198 C 468,220 448,224 436,222 C 448,222 468,216 488,206";

const SIGNATURE_RAWAT_PATH =
    "M 522,105 C 520,138 514,195 510,230 C 512,180 526,85 558,58 C 580,40 615,48 622,76 C 628,100 616,132 585,145 C 568,150 562,146 574,156 C 590,176 610,208 624,228 C 628,234 636,234 642,222 C 648,210 654,186 668,174 C 656,174 646,190 646,208 C 646,226 660,230 670,228 C 678,226 684,206 686,176 C 686,202 688,220 694,226 C 700,212 706,180 714,176 C 716,194 720,224 732,224 C 742,224 748,190 754,176 C 756,194 760,224 770,224 C 778,224 786,206 794,182 C 800,174 792,174 782,190 C 778,204 780,222 792,226 C 802,228 808,212 812,176 C 812,202 814,220 820,224 C 826,210 834,158 842,96 C 844,80 848,80 850,94 C 850,138 848,196 848,226 C 848,236 858,242 872,238 C 888,234 904,222 922,210";

const SIGNATURE_UNDERLINE_PATH =
    "M 922,210 C 945,230 955,258 932,282 C 885,322 765,346 610,348 C 450,350 280,342 165,320 C 115,310 85,296 82,282 C 78,268 94,260 114,262 C 138,264 168,276 208,284";

const SIGNATURE_CROSS_PATH = "M 822,144 C 836,140 858,136 878,133";

const PLACES_SHOT = [
    "Commercial shoots for top brands at premium locations.",
    "Music videos with independent artists.",
    "Short films and documentaries.",
    "Travel & lifestyle content across cities and mountains.",
    "Behind-the-scenes for events, ad films and brand campaigns.",
];

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

export default function MobileTabletAbout() {
    const shouldReduceMotion = useReducedMotion();
    const sigContainerRef = useRef<HTMLDivElement>(null);
    const [sigRevealed, setSigRevealed] = useState(false);

    useEffect(() => {
        if (shouldReduceMotion) {
            setSigRevealed(true);
            return;
        }
        const el = sigContainerRef.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        setSigRevealed(true);
                        observer.disconnect();
                        break;
                    }
                }
            },
            { threshold: 0.25 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [shouldReduceMotion]);

    const fadeUp = (delay = 0) => ({
        initial: shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.75, delay, ease: EASE_EDITORIAL },
    });

    return (
        <div
            id="origin"
            className="relative w-full bg-[#E6DDD2] text-[#14100E] selection:bg-[#14100E] selection:text-[#F4EDE4] overflow-x-clip px-5 sm:px-8 md:px-12 pt-2 pb-16 sm:pb-20"
        >
            <div className="max-w-xl sm:max-w-2xl md:max-w-3xl mx-auto">
                {/* ========================================================= */}
                {/* ACT 1: SUPPORTING PARAGRAPHS (BELOW PORTRAIT SLOT)        */}
                {/* ========================================================= */}
                <div className="space-y-4 sm:space-y-5 max-w-[54ch] text-[14.5px] sm:text-[16px] leading-[1.7] text-[#14100E]/85 mb-10 sm:mb-12">
                    <motion.p {...fadeUp(0.05)}>
                        I had no idea what a{" "}
                        <span className="font-semibold text-[#14100E] underline decoration-[#012CEB]/40 underline-offset-4">
                            marketing strategy
                        </span>{" "}
                        was in 9th grade. I was just making YouTube thumbnails and faking
                        whatever freelance gigs I could find through Insta &amp; Discord.
                    </motion.p>
                    <motion.p {...fadeUp(0.12)}>
                        I didn&apos;t know what a &ldquo;value proposition&rdquo; was. I kept
                        making things because{" "}
                        <span className="font-semibold text-[#14100E]">
                            I liked seeing them work.
                        </span>
                    </motion.p>
                </div>

                {/* ========================================================= */}
                {/* ACT 4: TYPEWRITER EDITORIAL QUOTE                         */}
                {/* ========================================================= */}
                <div className="my-10 sm:my-14 py-6 sm:py-8 border-y border-[#14100E]/12">
                    <span className="block font-dm-mono text-[9.5px] uppercase tracking-[0.24em] text-[#6B625A] mb-3">
                        FIELD NOTE // PERSPECTIVE
                    </span>
                    <TypewriterText
                        as="blockquote"
                        className="font-serif-italic italic text-[22px] sm:text-[27px] md:text-[30px] leading-[1.32] text-[#012CEB]"
                        speedMs={24}
                        segments={[
                            { text: "It started as curiosity. " },
                            {
                                text: "Then it became a way of seeing the world. ",
                                className: "text-[#14100E]",
                            },
                            { text: "The craft came later." },
                        ]}
                    />
                </div>

                {/* ========================================================= */}
                {/* ACT 5: SUPPORTING VISUALS (CAMERA OPERATOR + POLAROID)    */}
                {/* ========================================================= */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-8 sm:gap-6 items-center my-12 sm:my-16">
                    {/* Camera Operator Cutout */}
                    <motion.div
                        {...fadeUp(0.05)}
                        className="sm:col-span-6 relative flex flex-col items-center justify-center bg-[#DDD3C6]/55 rounded-2xl p-5 sm:p-6 border border-[#14100E]/8"
                    >
                        <img
                            src="/images/camera_operator.png"
                            alt="Cinematic Camera Operator"
                            className="w-[210px] sm:w-[230px] h-auto object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.22)]"
                        />
                        <div className="mt-3 flex items-center gap-2 font-dm-mono text-[10px] uppercase tracking-[0.2em] text-[#14100E]/70">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#012CEB]" />
                            <span>MANUAL 1250N</span>
                        </div>
                    </motion.div>

                    {/* Polaroid Memory Photo */}
                    <motion.div
                        {...fadeUp(0.14)}
                        className="sm:col-span-6 flex justify-center"
                    >
                        <div className="relative w-[220px] sm:w-[240px] bg-[#FDFBF7] p-3 pb-5 rounded-[3px] shadow-[0_14px_34px_rgba(20,16,14,0.14)] border border-black/5 rotate-[-2deg]">
                            <div className="w-full aspect-[4/3] rounded-[1px] overflow-hidden bg-[#1c1815]">
                                <img
                                    src="/images/polaroid_sunset.webp"
                                    alt="Behind the frame - Golden hour skyline"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="mt-3 text-center">
                                <p className="font-serif-italic italic text-[18px] text-[#14100E]/90 leading-none">
                                    Behind the frame
                                </p>
                                <div className="w-12 h-[1px] bg-[#14100E]/25 mx-auto mt-2" />
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* ========================================================= */}
                {/* ACT 6: CHAPTER 02 — CINEMATOGRAPHY WITH A PURPOSE         */}
                {/* ========================================================= */}
                <motion.div
                    {...fadeUp(0)}
                    className="flex items-center justify-between border-b border-[#14100E]/12 pb-3 mb-7 sm:mb-9 mt-14 sm:mt-16"
                >
                    <span className="font-dm-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#051024]/70 font-semibold">
                        02 — ONE EYE LED TO ANOTHER
                    </span>
                </motion.div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-8 sm:gap-8 items-start mb-12 sm:mb-14">
                    <motion.div {...fadeUp(0.05)} className="sm:col-span-6">
                        <h3 className="font-sans font-extrabold text-[20px] sm:text-[23px] tracking-[-0.02em] uppercase text-[#14100E] leading-tight mb-4">
                            Cinematography
                            <br />
                            <span className="text-[#012CEB]">with a purpose</span>
                        </h3>
                        <p className="font-sans text-[14.5px] sm:text-[15.5px] text-[#14100E]/85 leading-[1.7] mb-3">
                            I am a cinematographer at heart. I observe light, chase real
                            moments, and love turning ordinary stories into cinematic visuals
                            that make people feel something.
                        </p>
                        <p className="font-serif-italic italic text-[17px] sm:text-[19px] text-[#14100E]/75">
                            beautiful visuals that actually work.
                        </p>
                    </motion.div>

                    {/* Places I've Shot At */}
                    <motion.div {...fadeUp(0.1)} className="sm:col-span-6">
                        <span className="inline-block font-dm-mono text-[11px] sm:text-[12px] font-bold uppercase tracking-[0.18em] text-[#14100E] mb-4 bg-[#FACC15]/35 px-2 py-0.5 rounded-sm">
                            // PLACES I&apos;VE SHOT AT
                        </span>
                        <ul className="space-y-2.5 text-[13.5px] sm:text-[14.5px] text-[#14100E]/85 leading-[1.55]">
                            {PLACES_SHOT.map((place, idx) => (
                                <motion.li
                                    key={`place-${idx}`}
                                    initial={
                                        shouldReduceMotion
                                            ? { opacity: 1, x: 0 }
                                            : { opacity: 0, x: -10 }
                                    }
                                    whileInView={{ opacity: 1, x: 0 }}
                                    viewport={{ once: true, amount: 0.2 }}
                                    transition={{
                                        duration: 0.5,
                                        delay: shouldReduceMotion ? 0 : idx * 0.06,
                                        ease: EASE_EDITORIAL,
                                    }}
                                    className="flex items-start gap-2.5"
                                >
                                    <span className="font-dm-mono text-[#012CEB] mt-[1px] select-none">
                                        —
                                    </span>
                                    <span>{place}</span>
                                </motion.li>
                            ))}
                        </ul>
                    </motion.div>
                </div>

                {/* ========================================================= */}
                {/* ACT 7: CREATIVE NOTE & PS// GOAL                          */}
                {/* ========================================================= */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 sm:gap-8 items-start py-8 border-t border-[#14100E]/12">
                    <div className="sm:col-span-6">
                        <TypewriterText
                            as="p"
                            className="font-serif-italic italic text-[20px] sm:text-[23px] text-[#012CEB] leading-[1.3]"
                            speedMs={24}
                            segments={[
                                {
                                    text: "crazy what happens when you just make weirdly creative cinematography stuff.",
                                },
                            ]}
                        />
                    </div>

                    <motion.div
                        {...fadeUp(0.1)}
                        className="sm:col-span-6 bg-[#FAF7F0]/75 border border-[#14100E]/10 rounded-xl p-5"
                    >
                        <span className="font-dm-mono font-bold text-[11px] tracking-[0.2em] text-[#14100E] uppercase block mb-2">
                            PS//
                        </span>
                        <p className="font-sans text-[13.5px] sm:text-[14.5px] text-[#14100E]/85 leading-[1.65]">
                            The goal is simple—find artists and brands making incredible
                            things, and grow, together using our respective arts.
                        </p>
                    </motion.div>
                </div>

                {/* ========================================================= */}
                {/* ACT 8: EPILOGUE & SIGNATURE                               */}
                {/* ========================================================= */}
                <div
                    ref={sigContainerRef}
                    className="mt-10 sm:mt-14 pt-8 border-t border-[#14100E]/12 flex flex-col items-center text-center"
                >
                    <motion.p
                        {...fadeUp(0)}
                        className="font-serif-italic italic text-[20px] sm:text-[22px] text-[#14100E]/70 mb-4"
                    >
                        Still figuring out things...
                    </motion.p>

                    {/* Animated Cursive Signature */}
                    <div className="w-full max-w-[280px] sm:max-w-[340px] my-2">
                        <svg
                            viewBox="50 30 940 340"
                            fill="none"
                            className="w-full h-auto overflow-visible"
                            aria-label="Anup Rawat Signature"
                        >
                            <motion.path
                                d={SIGNATURE_ANUP_PATH}
                                stroke="#14100E"
                                strokeWidth="5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={{ pathLength: shouldReduceMotion ? 1 : 0 }}
                                animate={{ pathLength: sigRevealed ? 1 : 0 }}
                                transition={{ duration: 1.1, ease: "easeInOut" }}
                            />
                            <motion.path
                                d={SIGNATURE_RAWAT_PATH}
                                stroke="#14100E"
                                strokeWidth="5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={{ pathLength: shouldReduceMotion ? 1 : 0 }}
                                animate={{ pathLength: sigRevealed ? 1 : 0 }}
                                transition={{
                                    duration: 1.2,
                                    delay: shouldReduceMotion ? 0 : 0.7,
                                    ease: "easeInOut",
                                }}
                            />
                            <motion.path
                                d={SIGNATURE_UNDERLINE_PATH}
                                stroke="#012CEB"
                                strokeWidth="4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={{ pathLength: shouldReduceMotion ? 1 : 0 }}
                                animate={{ pathLength: sigRevealed ? 1 : 0 }}
                                transition={{
                                    duration: 0.7,
                                    delay: shouldReduceMotion ? 0 : 1.6,
                                    ease: "easeOut",
                                }}
                            />
                            <motion.path
                                d={SIGNATURE_CROSS_PATH}
                                stroke="#14100E"
                                strokeWidth="4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={{ pathLength: shouldReduceMotion ? 1 : 0 }}
                                animate={{ pathLength: sigRevealed ? 1 : 0 }}
                                transition={{
                                    duration: 0.25,
                                    delay: shouldReduceMotion ? 0 : 2.1,
                                    ease: "easeOut",
                                }}
                            />
                        </svg>
                    </div>

                    <motion.p
                        {...fadeUp(0.1)}
                        className="font-sans text-[13.5px] sm:text-[15px] text-[#14100E]/80 max-w-[40ch] leading-relaxed mt-3 mb-4"
                    >
                        {
                            "“If I ever write a book on how I see creativity, it will have infinite pages. And I'll still be figuring it out.”"
                        }
                    </motion.p>

                    <span className="font-dm-mono text-[10px] tracking-[0.25em] uppercase font-bold text-[#012CEB]">
                        CHAPTER 01 // ORIGIN COMPLETE
                    </span>
                </div>
            </div>
        </div>
    );
}
