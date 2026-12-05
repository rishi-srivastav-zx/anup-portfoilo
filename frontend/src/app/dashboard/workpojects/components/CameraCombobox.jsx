"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { CAMERA_OPTIONS } from "../config/workProjectsConfig";

/**
 * Combined editable input + preset dropdown for Camera Package.
 * Lets users pick from preset cameras or type their own custom camera.
 */
export default function CameraCombobox({ value, onChange, disabled = false }) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div ref={containerRef} className="relative">
            <div className="flex items-center bg-[#EAE2D7] border border-[#D6CDC2] rounded-lg focus-within:border-[#14100E] transition-colors">
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="Select or type camera..."
                    disabled={disabled}
                    className="w-full px-2.5 py-1.5 text-xs bg-transparent text-[#14100E] placeholder-[#8C8278] focus:outline-none"
                />
                <button
                    type="button"
                    onClick={() => !disabled && setOpen((prev) => !prev)}
                    disabled={disabled}
                    className="px-2 py-1.5 text-[#6B625A] hover:text-[#14100E] border-l border-[#D6CDC2]/70 transition-colors disabled:opacity-40"
                    title="Choose preset camera"
                >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
            </div>

            {open && (
                <div className="absolute z-30 mt-1 w-full max-h-48 overflow-y-auto rounded-lg bg-[#F4EDE4] border border-[#D6CDC2] shadow-lg py-1">
                    {CAMERA_OPTIONS.map((option) => {
                        const isSelected = value === option;
                        return (
                            <button
                                key={option}
                                type="button"
                                onClick={() => {
                                    onChange(option);
                                    setOpen(false);
                                }}
                                className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${
                                    isSelected
                                        ? "bg-[#14100E] text-[#F4EDE4] font-semibold"
                                        : "text-[#14100E] hover:bg-[#EAE2D7]"
                                }`}
                            >
                                {option}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
