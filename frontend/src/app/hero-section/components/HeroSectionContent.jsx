"use client";

import React from "react";
import { heroConfig } from "../config/hero.config";
import Navbar from "./Navbar";
import Background from "./Background";
import HeroText from "./HeroText";
import Portrait from "./Portrait";
import DetailsLeft from "./DetailsLeft";
import DetailsRight from "./DetailsRight";
import CareerTicker from "./CareerTicker";
import ScrollHint from "@/components/ScrollHint/ScrollHint";

export default function HeroSectionContent({ hidePortrait = false, heroHudRef = null }) {
    return (
        <section
            id="home"
            className={`w-full h-[100svh] bg-[#E6DDD2] selection:bg-[#14100E] selection:text-[#F4EDE4] font-sans overflow-x-clip overflow-y-visible relative grid ${
                hidePortrait ? "" : "z-10"
            }`}
            style={{
                color: heroConfig.colors.text,
                gridTemplateRows: "auto 1fr",
                gridTemplateAreas: '"nav" "hero"',
            }}
        >
            <Background />

            <div
                style={{ gridArea: "nav" }}
                className="relative z-50 h-[56px] sm:h-[76px] w-full"
            >
                <Navbar />
            </div>

            <div
                ref={heroHudRef}
                style={{ gridArea: "hero" }}
                className="relative w-full h-full flex flex-col justify-end pb-4 sm:pb-12 px-2 sm:px-6 md:px-12 pointer-events-none"
            >
                <HeroText />
                {!hidePortrait && <Portrait />}

                <DetailsLeft />
                <DetailsRight />
                <CareerTicker />
                <ScrollHint />
            </div>
        </section>
    );
}
