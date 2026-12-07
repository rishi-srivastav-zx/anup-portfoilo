"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BEST_WORK_CONFIG,
  BestWorkConfig,
  ProjectConfig,
  TransitStationConfig,
} from '../config/bestWorkConfig';
import { workProjectService } from '@/api';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
  window.gsap = gsap;
  window.ScrollTrigger = ScrollTrigger;
}

declare global {
  interface Window {
    gsap?: any;
    ScrollTrigger?: any;
    Tone?: any;
    lucide?: any;
    stepOutToCaseStudy?: (event: React.MouseEvent | Event | null, dataIndex: number) => void;
  }
}

interface TransitContextValue {
  config: BestWorkConfig;
  transitStations: TransitStationConfig[];
  activeStationIdx: number;
  areDoorsHidden: boolean;
  isLoadingProjects: boolean;
  projectsError: boolean;
  // Refs for DOM elements animated by GSAP
  transitWorldRef: React.RefObject<HTMLDivElement | null>;
  transitTrainRef: React.RefObject<HTMLDivElement | null>;
  metroDoorsOverlayRef: React.RefObject<HTMLDivElement | null>;
  metroDoorLeftRef: React.RefObject<HTMLDivElement | null>;
  metroDoorRightRef: React.RefObject<HTMLDivElement | null>;
  metroDoorTextRef: React.RefObject<HTMLDivElement | null>;
  transitMapViewRef: React.RefObject<HTMLDivElement | null>;
  transitCsViewRef: React.RefObject<HTMLDivElement | null>;
  transitCsContentRef: React.RefObject<HTMLDivElement | null>;
  // Interactive actions
  triggerMetroEntrance: () => void;
  navigateTransit: (index: number, userInitiated?: boolean) => void;
  nextStation: () => void;
  prevStation: () => void;
  stepOutToCaseStudy: (event: React.MouseEvent | Event | null, dataIndex: number) => void;
  returnToTransit: () => void;
}

const TransitContext = createContext<TransitContextValue | null>(null);

// Module-level deduplication prevents duplicate GET /api/work-projects calls
// across React Strict Mode double-mounts and TransitProvider remounts.
let inFlightWorkProjectsPromise: Promise<any> | null = null;
let cachedWorkProjectsRes: any = null;
let cachedWorkProjectsAt = 0;
const CLIENT_WORK_PROJECTS_TTL_MS = 60_000;

function fetchWorkProjectsDeduped() {
  if (
    cachedWorkProjectsRes &&
    Date.now() - cachedWorkProjectsAt < CLIENT_WORK_PROJECTS_TTL_MS
  ) {
    return Promise.resolve(cachedWorkProjectsRes);
  }
  if (inFlightWorkProjectsPromise) {
    return inFlightWorkProjectsPromise;
  }
  inFlightWorkProjectsPromise = workProjectService
    .getProjects()
    .then((res) => {
      if (res?.success) {
        cachedWorkProjectsRes = res;
        cachedWorkProjectsAt = Date.now();
      }
      return res;
    })
    .finally(() => {
      inFlightWorkProjectsPromise = null;
    });
  return inFlightWorkProjectsPromise;
}

export const TransitProvider: React.FC<{
  config?: BestWorkConfig;
  children: React.ReactNode;
}> = ({ config = BEST_WORK_CONFIG, children }) => {
  const [activeConfig, setActiveConfig] = useState<BestWorkConfig>(config);
  const [activeStationIdx, setActiveStationIdx] = useState<number>(0);
  const [areDoorsHidden, setAreDoorsHidden] = useState<boolean>(false);
  const [isLoadingProjects, setIsLoadingProjects] = useState<boolean>(true);
  const [projectsError, setProjectsError] = useState<boolean>(false);

  const activeStationIdxRef = useRef<number>(0);
  activeStationIdxRef.current = activeStationIdx;

  useEffect(() => {
    let isMounted = true;
    const loadDynamicProjects = async () => {
      setIsLoadingProjects(true);
      setProjectsError(false);
      try {
        const res = await fetchWorkProjectsDeduped();
        if (isMounted) {
          if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
            const mappedProjects: ProjectConfig[] = res.data.map((item: any, idx: number) => ({
              id: item.id,
              client: item.client || "ANUP WORKS",
              name: item.title,
              stationName: item.station_name || item.title.toUpperCase(),
              tags: [item.floating_tag || "FEATURED"],
              stat: item.title,
              bg: "#14100E",
              text: "#FFFFFF",
              sysId: `WP-${idx + 1}`,
              summary: item.summary || item.seo_description || "CINEMATOGRAPHY SHOWCASE",
              points: [
                `CAMERA: ${item.camera || "ARRI LF"}`,
                `OPTICS: ${item.lens || "ANAMORPHIC"}`,
                `FORMAT: ${item.format_ratio || "2.39:1"}`,
              ],
              metrics: [
                item.camera || "ARRI LF",
                item.lens || "ANAMORPHIC",
                item.format_ratio || "2.39:1",
              ] as [string, string, string],
              metricLabels: ["CAMERA", "LENS", "RATIO"] as [string, string, string],
              keyword: item.keyword || "Cinematography",
              customHTML: "",
              videoMp4: item.video_url || undefined,
              videoWebm: item.video_url || undefined,
              videoMov: item.video_mov_url || undefined,
              imageUrl: item.thumbnail_url || undefined,
              floatingTag: item.floating_tag || "FEATURED",
            }));

            setActiveConfig((prev) => ({
              ...prev,
              originStation: {
                ...prev.originStation,
                name: mappedProjects[0]?.name || prev.originStation.name,
                videoMp4: mappedProjects[0]?.videoMp4,
                videoWebm: mappedProjects[0]?.videoWebm,
                videoMov: mappedProjects[0]?.videoMov,
                imageUrl: mappedProjects[0]?.imageUrl,
              },
              projects: mappedProjects,
              routeBoard: {
                ...prev.routeBoard,
                dummyStationsList: mappedProjects.map((p: any) => p.floatingTag || "FEATURED"),
              },
            }));
            setIsLoadingProjects(false);
          } else {
            // Empty response from API
            setIsLoadingProjects(false);
            setProjectsError(true);
            setActiveConfig((prev) => ({
              ...prev,
              originStation: {
                ...prev.originStation,
                videoMp4: undefined,
                videoWebm: undefined,
                videoMov: undefined,
                imageUrl: undefined,
              },
              projects: [],
            }));
          }
        }
      } catch (err) {
        console.warn("[TransitContext] Dynamic projects load error:", err);
        if (isMounted) {
          setIsLoadingProjects(false);
          setProjectsError(true);
          setActiveConfig((prev) => ({
            ...prev,
            originStation: {
              ...prev.originStation,
              videoMp4: undefined,
              videoWebm: undefined,
              videoMov: undefined,
              imageUrl: undefined,
            },
            projects: [],
          }));
        }
      }
    };
    loadDynamicProjects();
    return () => {
      isMounted = false;
    };
  }, []);

  // Element refs
  const transitWorldRef = useRef<HTMLDivElement | null>(null);
  const transitTrainRef = useRef<HTMLDivElement | null>(null);
  const metroDoorsOverlayRef = useRef<HTMLDivElement | null>(null);
  const metroDoorLeftRef = useRef<HTMLDivElement | null>(null);
  const metroDoorRightRef = useRef<HTMLDivElement | null>(null);
  const metroDoorTextRef = useRef<HTMLDivElement | null>(null);
  const transitMapViewRef = useRef<HTMLDivElement | null>(null);
  const transitCsViewRef = useRef<HTMLDivElement | null>(null);
  const transitCsContentRef = useRef<HTMLDivElement | null>(null);

  // Audio synths ref
  const audioRef = useRef<{
    initialized: boolean;
    arrivalSynth?: any;
    gearSynth?: any;
    f1MetroSynth?: any;
    hoverTickSynth?: any;
    popSynth?: any;
  }>({ initialized: false });

  // Scroll lock handler ref while case study is open
  const dissectScrollLockRef = useRef<((e: Event) => void) | null>(null);

  const transitStations = useMemo<TransitStationConfig[]>(() => {
    if (activeConfig.projects.length > 0) {
      return activeConfig.projects.map((project) => ({
        ...project,
        isOrigin: false,
      }));
    }
    const { instructions: _unused, ...originStationData } = activeConfig.originStation;
    return [originStationData];
  }, [activeConfig]);

  const ensureMetroAudio = useCallback(async () => {
    if (audioRef.current.initialized || typeof window === 'undefined' || !window.Tone) {
      return;
    }
    try {
      const Tone = window.Tone;
      await Tone.start();

      const arrivalSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.1, decay: 0.2, sustain: 0.3, release: 2 },
      }).toDestination();
      arrivalSynth.volume.value = -12;

      const gearSynth = new Tone.MembraneSynth({
        pitchDecay: 0.01,
        octaves: 4,
        oscillator: { type: 'square' },
        envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.01 },
      }).toDestination();
      gearSynth.volume.value = -18;

      const f1MetroSynth = new Tone.FMSynth({
        harmonicity: 3.5,
        modulationIndex: 15,
        oscillator: { type: 'sawtooth' },
        modulation: { type: 'square' },
        envelope: { attack: 0.8, decay: 0.2, sustain: 0.8, release: 1.5 },
      }).toDestination();
      f1MetroSynth.volume.value = -18;

      const hoverTickSynth = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.001, decay: 0.02, sustain: 0, release: 0.02 },
      }).toDestination();
      hoverTickSynth.volume.value = -24;

      const popSynth = new Tone.MembraneSynth({
        pitchDecay: 0.05,
        octaves: 6,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.001, decay: 0.2, sustain: 0, release: 0.1 },
      }).toDestination();
      popSynth.volume.value = -8;

      audioRef.current = {
        initialized: true,
        arrivalSynth,
        gearSynth,
        f1MetroSynth,
        hoverTickSynth,
        popSynth,
      };
    } catch {
      // Audio context requires user gesture
    }
  }, []);

  const lockDissectScroll = useCallback(() => {
    const csView = transitCsViewRef.current;
    const handler = (e: Event) => {
      if (csView && csView.contains(e.target as Node)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    dissectScrollLockRef.current = handler;
    window.addEventListener('wheel', handler, { passive: false });
    window.addEventListener('touchmove', handler, { passive: false });
  }, []);

  const unlockDissectScroll = useCallback(() => {
    if (dissectScrollLockRef.current) {
      window.removeEventListener('wheel', dissectScrollLockRef.current);
      window.removeEventListener('touchmove', dissectScrollLockRef.current);
      dissectScrollLockRef.current = null;
    }
  }, []);

  const triggerMetroEntrance = useCallback(() => {
    ensureMetroAudio();
    const gsap = window.gsap;
    if (!gsap) {
      setAreDoorsHidden(true);
      return;
    }

    const enterBtn = document.getElementById('metro-enter-btn');
    if (enterBtn) enterBtn.style.pointerEvents = 'none';

    const tl = gsap.timeline({
      onComplete: () => {
        if (metroDoorsOverlayRef.current) {
          metroDoorsOverlayRef.current.style.display = 'none';
        }
        setAreDoorsHidden(true);
      },
    });

    tl.to('#metro-door-text', { opacity: 0, duration: 0.3 })
      .to('#metro-door-left', { x: '-100%', duration: 1.5, ease: 'power3.inOut' }, '-=0.1')
      .to('#metro-door-right', { x: '100%', duration: 1.5, ease: 'power3.inOut' }, '<');
  }, [ensureMetroAudio]);

  const navigateTransit = useCallback(
    (index: number, userInitiated = false) => {
      if (index < 0 || index >= transitStations.length) return;
      setActiveStationIdx(index);
      activeStationIdxRef.current = index;

      const targetX = -(index * 100);
      const gsap = window.gsap;

      // Real physical device vibration (Haptics) only following valid user interaction
      if (userInitiated && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          const hasActivation = typeof navigator.userActivation !== 'undefined'
            ? navigator.userActivation.isActive || navigator.userActivation.hasBeenActive
            : true;
          if (hasActivation) {
            navigator.vibrate([40, 50, 40, 50, 60, 50, 200]);
          }
        } catch {
          // Gracefully ignore vibration failure when unsupported or restricted by browser policy
        }
      }

      // Train remains static at the platform - moving animation removed
      const trainEl = transitTrainRef.current || document.getElementById('transit-train');
      if (gsap && trainEl) {
        gsap.killTweensOf(trainEl);
        gsap.set(trainEl, { x: 0, y: 0, rotationZ: 0 });
      }

      if (gsap && transitWorldRef.current) {
        gsap.to(transitWorldRef.current, {
          x: `${targetX}vw`,
          duration: 1.8,
          ease: 'power3.inOut',
        });
      }

      const progressText = document.getElementById('transit-progress-text');
      if (progressText) {
        progressText.innerText = `0${index + 1} / 0${transitStations.length}`;
      }

      // Step Out Button visibility
      if (gsap) {
        if (document.querySelector('.step-out-btn')) {
          gsap.to('.step-out-btn', {
            opacity: 0,
            pointerEvents: 'none',
            duration: 0.3,
          });
        }
        if (index > 0) {
          const activeBtn = document.getElementById(`step-out-btn-${index}`);
          if (activeBtn) {
            gsap.to(activeBtn, {
              opacity: 1,
              pointerEvents: 'auto',
              duration: 0.5,
              delay: 1.5,
            });
          }
        }
      }
    },
    [transitStations.length]
  );

  const nextStation = useCallback(() => {
    ensureMetroAudio();
    if (activeStationIdxRef.current < transitStations.length - 1) {
      navigateTransit(activeStationIdxRef.current + 1, true);
    }
  }, [ensureMetroAudio, navigateTransit, transitStations.length]);

  const prevStation = useCallback(() => {
    ensureMetroAudio();
    if (activeStationIdxRef.current > 0) {
      navigateTransit(activeStationIdxRef.current - 1, true);
    }
  }, [ensureMetroAudio, navigateTransit]);

  const stepOutToCaseStudy = useCallback(
    (event: React.MouseEvent | Event | null, dataIndex: number) => {
      if (event && 'stopPropagation' in event) {
        event.stopPropagation();
      }
      ensureMetroAudio();

      const data: ProjectConfig | undefined = activeConfig.projects[dataIndex];
      if (!data) return;

      document.body.style.overflow = 'hidden';
      lockDissectScroll();

      if (audioRef.current.initialized && audioRef.current.arrivalSynth) {
        audioRef.current.arrivalSynth.triggerAttackRelease(['E4', 'G4', 'C5'], '8n');
      }

      const bgHex = data.bg || '#F4EFE6';
      const textHex = data.text || '#051024';
      const gsap = window.gsap;
      const ScrollTrigger = window.ScrollTrigger;

      const overlay = document.createElement('div');
      overlay.id = 'step-out-overlay';
      overlay.className = 'fixed inset-0 z-[9998] transform translate-y-full';
      overlay.style.backgroundColor = bgHex;
      document.body.appendChild(overlay);

      if (!gsap) return;

      gsap.to(overlay, {
        y: '0%',
        duration: 0.55,
        ease: 'power3.inOut',
        onComplete: () => {
          const csContent = transitCsContentRef.current;
          const mapView = transitMapViewRef.current;
          const csView = transitCsViewRef.current;

          if (csContent) {
            csContent.innerHTML = data.customHTML;
            csContent.style.backgroundColor = bgHex;
            csContent.style.borderColor = textHex;
            csContent.style.boxShadow = `16px 16px 0px ${textHex}`;
          }

          if (mapView) {
            gsap.set(mapView, { height: 0, opacity: 0 });
            mapView.classList.add('hidden');
          }

          if (csView) {
            csView.classList.remove('hidden');
            gsap.set(csView, { opacity: 0, y: 20 });
          }

          gsap.to(overlay, {
            y: '-100%',
            duration: 0.55,
            ease: 'power3.inOut',
            onComplete: () => overlay.remove(),
          });

          if (csView) {
            gsap.to(csView, {
              opacity: 1,
              y: 0,
              duration: 0.45,
              delay: 0.1,
              ease: 'power3.out',
              onComplete: () => {
                if (ScrollTrigger && csContent) {
                  ScrollTrigger.refresh();
                  const revealElements = csContent.querySelectorAll(
                    '.reveal-text, .reveal-blur, .mockup-scene'
                  );
                  revealElements.forEach((el) => {
                    ScrollTrigger.create({
                      trigger: el,
                      scroller: csView,
                      start: 'top 90%',
                      toggleClass: 'is-visible',
                      once: false,
                    });
                  });
                }

                if (csContent && 'IntersectionObserver' in window) {
                  const spreadObserver = new IntersectionObserver(
                    (entries) => {
                      entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                          entry.target.classList.add('is-spread');
                          spreadObserver.unobserve(entry.target);
                        }
                      });
                    },
                    { root: csView, threshold: 0.4 }
                  );
                  csContent
                    .querySelectorAll('.spread-deck, .spread-reels')
                    .forEach((el) => spreadObserver.observe(el));
                }
              },
            });
          }
        },
      });
    },
    [config.projects, ensureMetroAudio, lockDissectScroll]
  );

  const returnToTransit = useCallback(() => {
    document.body.style.overflow = '';
    unlockDissectScroll();

    if (audioRef.current.initialized && audioRef.current.popSynth) {
      audioRef.current.popSynth.triggerAttackRelease('C4', '8n');
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const csContent = transitCsContentRef.current;
    const csView = transitCsViewRef.current;
    const mapView = transitMapViewRef.current;

    if (ScrollTrigger && csContent) {
      ScrollTrigger.getAll().forEach((st: any) => {
        if (st.trigger && csContent.contains(st.trigger)) {
          st.kill();
        }
      });
    }

    const overlay = document.createElement('div');
    overlay.id = 'step-out-overlay';
    overlay.className =
      'fixed inset-0 bg-[#F4EFE6] z-[9998] transform translate-y-full opacity-0';
    document.body.appendChild(overlay);

    if (!gsap) return;

    gsap.to(overlay, {
      y: '0%',
      opacity: 1,
      duration: 0.4,
      ease: 'power3.inOut',
      onComplete: () => {
        if (csView) csView.classList.add('hidden');
        if (csContent) csContent.innerHTML = '';

        if (mapView) {
          mapView.classList.remove('hidden');
          gsap.set(mapView, { height: '100%', opacity: 1 });
        }

        gsap.to(overlay, {
          y: '100%',
          duration: 0.5,
          ease: 'power3.inOut',
          onComplete: () => {
            overlay.remove();
            if (ScrollTrigger) ScrollTrigger.refresh();
          },
        });
      },
    });
  }, [unlockDissectScroll]);

  // Initial setup matching buildTransitSystem()
  useEffect(() => {
    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    window.stepOutToCaseStudy = stepOutToCaseStudy;

    const doorText = metroDoorTextRef.current;
    if (doorText) {
      doorText.style.pointerEvents = 'auto';
      if (window.gsap) {
        window.gsap.to(doorText, { opacity: 1, duration: 0.5 });
      } else {
        doorText.style.opacity = '1';
      }
    }

    const timer = setTimeout(() => {
      navigateTransit(0);
    }, 500);

    return () => clearTimeout(timer);
  }, [navigateTransit, stepOutToCaseStudy]);

  // Keyboard & touch swipe navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const csView = transitCsViewRef.current;
      if (csView && !csView.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          returnToTransit();
        }
        return;
      }

      if (!areDoorsHidden) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerMetroEntrance();
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        nextStation();
      } else if (e.key === 'ArrowLeft') {
        prevStation();
      }
    };

    let touchStartX = 0;
    let touchStartY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      touchStartX = e.changedTouches[0].screenX;
      touchStartY = e.changedTouches[0].screenY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const csView = transitCsViewRef.current;
      if (csView && !csView.classList.contains('hidden')) return;
      if (!areDoorsHidden) return;

      const diffX = e.changedTouches[0].screenX - touchStartX;
      const diffY = e.changedTouches[0].screenY - touchStartY;

      // Detect horizontal swipe if deltaX > 40px and dominant over deltaY
      if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 40) {
        if (diffX < 0) {
          nextStation();
        } else {
          prevStation();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [areDoorsHidden, nextStation, prevStation, returnToTransit, triggerMetroEntrance]);

  const value = useMemo<TransitContextValue>(
    () => ({
      config: activeConfig,
      transitStations,
      activeStationIdx,
      areDoorsHidden,
      isLoadingProjects,
      projectsError,
      transitWorldRef,
      transitTrainRef,
      metroDoorsOverlayRef,
      metroDoorLeftRef,
      metroDoorRightRef,
      metroDoorTextRef,
      transitMapViewRef,
      transitCsViewRef,
      transitCsContentRef,
      triggerMetroEntrance,
      navigateTransit,
      nextStation,
      prevStation,
      stepOutToCaseStudy,
      returnToTransit,
    }),
    [
      activeConfig,
      transitStations,
      activeStationIdx,
      areDoorsHidden,
      isLoadingProjects,
      projectsError,
      triggerMetroEntrance,
      navigateTransit,
      nextStation,
      prevStation,
      stepOutToCaseStudy,
      returnToTransit,
    ]
  );

  return <TransitContext.Provider value={value}>{children}</TransitContext.Provider>;
};

export function useTransit(): TransitContextValue {
  const ctx = useContext(TransitContext);
  if (!ctx) {
    throw new Error('useTransit must be used within a TransitProvider');
  }
  return ctx;
}
