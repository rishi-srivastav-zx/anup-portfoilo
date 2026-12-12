"use client";

import React from "react";
import { HeroProvider } from "./provider/HeroProvider";
import { heroConfig } from "./config/hero.config";
import HeroSectionContent from "./components/HeroSectionContent";

export default function HeroSection() {
    return (
        <HeroProvider config={heroConfig}>
            <HeroSectionContent />
        </HeroProvider>
    );
}
