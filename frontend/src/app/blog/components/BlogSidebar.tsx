'use client';

import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Mail,
  MessageCircle,
  Clapperboard,
} from 'lucide-react';
import ProjectInquiryModal from './ProjectInquiryModal';

const PORTFOLIO_EMAIL = process.env.NEXT_PUBLIC_PORTFOLIO_EMAIL || 'Anooprawat123123@gmail.com';
const WHATSAPP_URL =
  'https://wa.me/?text=Hi%20Anup%2C%20I%20am%20reaching%20out%20from%20your%20cinematography%20portfolio%20regarding%20a%20project';

interface BlogSidebarProps {
  onNavigate?: (path: string) => void;
  className?: string;
}

export default function BlogSidebar({ onNavigate, className = '' }: BlogSidebarProps) {
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const handleScrollToContactForm = () => {
    const target = document.getElementById('contact-cta-form');
    if (target) {
      const lenis = (window as unknown as { lenis?: { scrollTo: (el: HTMLElement, opts?: Record<string, unknown>) => void } }).lenis;
      if (lenis && typeof lenis.scrollTo === 'function') {
        lenis.scrollTo(target, { duration: 1.1, offset: -64 });
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    if (onNavigate) {
      onNavigate('/#contact');
    } else {
      setIsInquiryModalOpen(true);
    }
  };

  return (
    <>
      <div className={`space-y-6 sm:space-y-8 ${className}`}>
        {/* 1. STICKY HIRE ANUP CARD */}
        <motion.div
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="relative bg-[#14100E] border-2 border-[#14100E] rounded-2xl p-6 sm:p-7 text-[#F4EDE4] shadow-[4px_4px_0_#14100E] overflow-hidden"
        >
          {/* Subtle Ambient Film Watermark in Background */}
          <div
            aria-hidden="true"
            className="absolute -right-6 -bottom-6 w-32 h-32 opacity-[0.06] pointer-events-none select-none text-[#F4EDE4]"
          >
            <Clapperboard className="w-full h-full stroke-1" />
          </div>

          <div className="relative z-10 space-y-4">
            {/* Small Availability Indicator */}
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#C5A059]/15 border border-[#C5A059]/35 text-[10px] sm:text-[11px] font-mono-tech text-[#C5A059] font-bold tracking-wider uppercase">
                <span className="w-2 h-2 rounded-full bg-[#C5A059] animate-pulse" />
                OPEN FOR PROJECTS
              </span>

              {/* Minimal Cinema Detail */}
              <span className="text-[#C5A059]/60 font-mono-tech text-xs tracking-widest" aria-hidden="true">
                DP // 2026
              </span>
            </div>

            {/* Heading */}
            <h3 className="font-editorial text-2xl sm:text-[1.65rem] font-bold text-[#F4EDE4] leading-snug tracking-tight">
              Let&apos;s create something extraordinary.
            </h3>

            {/* Description */}
            <p className="text-sm text-[#A39E93] leading-relaxed font-sans">
              Have a film, commercial or creative project in mind? Let&apos;s bring your vision to life.
            </p>

            {/* Primary CTA: Discuss Your Project */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsInquiryModalOpen(true)}
                className="group w-full py-3 px-5 rounded-xl bg-[#C5A059] hover:bg-[#D7B673] active:bg-[#B38F48] text-[#14100E] font-semibold text-xs sm:text-sm font-mono-tech inline-flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
              >
                <span>Discuss Your Project</span>
                <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>

            {/* Secondary Contact Options: WhatsApp & Email */}
            <div className="pt-1 flex items-center gap-2.5">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-3 rounded-lg border border-white/10 hover:border-[#C5A059]/60 bg-white/5 hover:bg-white/10 text-xs font-mono-tech text-[#F4EDE4] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                <span>WhatsApp</span>
              </a>

              <a
                href={`mailto:${PORTFOLIO_EMAIL}?subject=Cinematography%20Project%20Inquiry`}
                className="flex-1 py-2 px-3 rounded-lg border border-white/10 hover:border-[#C5A059]/60 bg-white/5 hover:bg-white/10 text-xs font-mono-tech text-[#F4EDE4] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>Email</span>
              </a>
            </div>
          </div>
        </motion.div>

        {/* 2. BOOK A SHOOT PROMO CARD (Replaces Selected Works) */}
        <motion.div
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="relative border-2 border-[#14100E] bg-[#F4EFE6] rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0_#14100E] overflow-hidden"
        >
          {/* Subtle corner arc accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -right-10 w-32 h-32 rounded-full border-[14px] border-[#14100E]/[0.04]"
          />

          {/* Top Camera Image */}
          <div className="relative aspect-[570/460] w-full rounded-xl overflow-hidden bg-[#14100E] border border-[#14100E]/15">
            <img
              src="/images/book-a-shoot-camera.jpg"
              alt="Let's work together — Sony cinema camera mounted on a tripod overlooking mountains at sunset"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Card Content */}
          <div className="relative z-10 pt-5 px-1.5 pb-1 space-y-3">
            <p className="text-[11px] font-mono-tech uppercase tracking-[0.2em] text-[#6B625A] font-semibold">
              BOOK A SHOOT
            </p>

            <h4
              className="font-editorial text-2xl sm:text-[1.75rem] font-semibold text-[#14100E] leading-[1.12] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Let&apos;s Plan Your Next Shoot.
            </h4>

            <p className="text-sm text-[#6B625A] leading-relaxed font-sans">
              From films and commercials to music videos and documentaries — let&apos;s bring your
              vision to life together.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleScrollToContactForm}
                className="group inline-flex items-center gap-3 text-sm font-semibold text-[#14100E] hover:text-[#012CEB] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#012CEB]/40 rounded"
              >
                <span className="border-b border-[#14100E]/30 group-hover:border-[#012CEB] pb-0.5 transition-colors">
                  Get in Touch
                </span>
                <span
                  aria-hidden="true"
                  className="inline-block w-8 h-px bg-[#14100E]/45 group-hover:w-11 group-hover:bg-[#012CEB] transition-all duration-200"
                />
                <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Project Inquiry Modal */}
      <ProjectInquiryModal
        isOpen={isInquiryModalOpen}
        onClose={() => setIsInquiryModalOpen(false)}
      />
    </>
  );
}

