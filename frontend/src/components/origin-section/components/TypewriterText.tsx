"use client";

import React, { useEffect, useRef, useState } from "react";

export interface TypewriterSegment {
    text: string;
    className?: string;
}

interface TypewriterTextProps {
    segments: TypewriterSegment[];
    className?: string;
    speedMs?: number;
    delayMs?: number;
    showCursor?: boolean;
    as?: "p" | "div" | "blockquote" | "span";
}

/**
 * Accessible, viewport-triggered typewriter animation.
 * - Triggers once when entering the viewport (never restarts on scroll up/down).
 * - Respects prefers-reduced-motion.
 * - Keeps full text available to screen readers via sr-only.
 */
export default function TypewriterText({
    segments,
    className = "",
    speedMs = 26,
    delayMs = 120,
    showCursor = true,
    as: Component = "p",
}: TypewriterTextProps) {
    const fullText = segments.map((s) => s.text).join("");
    const containerRef = useRef<HTMLElement | null>(null);
    const hasStartedRef = useRef(false);

    const [charCount, setCharCount] = useState(0);
    const [isDone, setIsDone] = useState(false);
    const [cursorVisible, setCursorVisible] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        if (prefersReducedMotion) {
            hasStartedRef.current = true;
            setCharCount(fullText.length);
            setIsDone(true);
            setCursorVisible(false);
            return;
        }

        const el = containerRef.current;
        if (!el) return;

        let startTimer: ReturnType<typeof setTimeout> | null = null;
        let typeTimer: ReturnType<typeof setTimeout> | null = null;
        let hideCursorTimer: ReturnType<typeof setTimeout> | null = null;

        const runTyping = () => {
            if (hasStartedRef.current) return;
            hasStartedRef.current = true;
            setCursorVisible(showCursor);

            let current = 0;
            const step = () => {
                current += 1;
                setCharCount(current);

                if (current >= fullText.length) {
                    setIsDone(true);
                    hideCursorTimer = setTimeout(() => {
                        setCursorVisible(false);
                    }, 900);
                    return;
                }

                // Subtle natural cadence: brief pause after periods/commas
                const justTyped = fullText[current - 1];
                const extraPause =
                    justTyped === "." || justTyped === "?" || justTyped === "!"
                        ? 140
                        : justTyped === "," || justTyped === "—"
                          ? 70
                          : 0;

                typeTimer = setTimeout(step, speedMs + extraPause);
            };

            startTimer = setTimeout(step, delayMs);
        };

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting && !hasStartedRef.current) {
                        runTyping();
                        observer.disconnect();
                        break;
                    }
                }
            },
            { threshold: 0.25, rootMargin: "0px 0px -40px 0px" }
        );

        observer.observe(el);

        return () => {
            observer.disconnect();
            if (startTimer) clearTimeout(startTimer);
            if (typeTimer) clearTimeout(typeTimer);
            if (hideCursorTimer) clearTimeout(hideCursorTimer);
        };
    }, [fullText, speedMs, delayMs, showCursor]);

    // Render segments up to charCount while preserving layout stability
    let remaining = charCount;

    return (
        <Component
            ref={containerRef as React.RefObject<never>}
            className={`relative ${className}`}
        >
            <span className="sr-only">{fullText}</span>
            <span aria-hidden="true" className="relative">
                {/* Invisible full-text placeholder reserves exact height to prevent CLS */}
                <span className="invisible select-none pointer-events-none">
                    {segments.map((seg, i) => (
                        <span key={`ph-${i}`} className={seg.className}>
                            {seg.text}
                        </span>
                    ))}
                </span>

                {/* Visible typed overlay */}
                <span className="absolute inset-0">
                    {segments.map((seg, i) => {
                        if (remaining <= 0) return null;
                        const sliceLen = Math.min(seg.text.length, remaining);
                        remaining -= sliceLen;
                        return (
                            <span key={`vis-${i}`} className={seg.className}>
                                {seg.text.slice(0, sliceLen)}
                            </span>
                        );
                    })}
                    {cursorVisible && (
                        <span
                            className={`inline-block w-[2px] h-[0.92em] align-middle ml-[2px] bg-[#012CEB] ${
                                isDone ? "animate-pulse" : ""
                            }`}
                        />
                    )}
                </span>
            </span>
        </Component>
    );
}
