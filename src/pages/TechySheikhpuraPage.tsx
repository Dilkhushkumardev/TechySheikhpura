import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Sparkles,
  MapPin,
  Award,
  Clock,
  Ticket,
  CheckCircle2,
  Code2,
  Bot,
  Plane,
  Gamepad2,
  Cpu,
  Bell,
  Trophy,
  ChevronDown,
  Volume2,
  VolumeX,
  Flame,
  Radio,
  Search,
  ShieldCheck,
  Users,
  ArrowUp,
  Compass,
  Pause,
  Play,
  Rocket,
  Star,
  X
} from 'lucide-react';
import { ParticleCanvas } from '../components/common/ParticleCanvas';
import {
  FEST_CLUBS,
  FEST_INFO,
  FEST_EVENTS,
  FEST_ORGANIZERS,
  FEST_PASSES,
  FEST_SCHEDULE,
  FEST_FAQS,
  FEST_RESULTS,
  type CampusClub,
  type FestEvent,
  type FestPass,
  type OrganizerMember,
  type ScheduleItem
} from '../data/techySheikhpuraData';
import {
  fetchFestBundle,
  subscribeFestLiveStream,
  type ActivityItem,
  type AnnouncementRecord,
  type EventResultRecord,
  type FaqItem,
  type FeedbackSummaryRecord,
  type FestInfoPayload,
  type GalleryPhotoRecord,
  type LeaderboardEntryRecord
} from '../services/api';
import {
  getOfflineFeedbackSummary,
  getOfflineGallery,
  getOfflineLeaderboard
} from '../services/offlineStorage';

function renderClubIcon(icon: CampusClub['icon'], colorClass: string) {
  switch (icon) {
    case 'code':
      return <Code2 className={`w-5 h-5 ${colorClass}`} />;
    case 'bot':
      return <Bot className={`w-5 h-5 ${colorClass}`} />;
    case 'plane':
      return <Plane className={`w-5 h-5 ${colorClass}`} />;
    case 'sparkles':
      return <Sparkles className={`w-5 h-5 ${colorClass}`} />;
    case 'gamepad':
      return <Gamepad2 className={`w-5 h-5 ${colorClass}`} />;
    default:
      return <Cpu className={`w-5 h-5 ${colorClass}`} />;
  }
}

interface AudioContextWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

function getCategoryAccent(category: FestEvent['category']): {
  badge: string;
  hoverBorder: string;
} {
  switch (category) {
    case 'Coding':
      return {
        badge: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/45',
        hoverBorder: 'hover:border-fuchsia-400/55',
      };
    case 'Robotics':
      return {
        badge: 'bg-purple-500/20 text-purple-200 border-purple-400/45',
        hoverBorder: 'hover:border-purple-400/55',
      };
    case 'Aero & Drone':
      return {
        badge: 'bg-sky-500/20 text-sky-200 border-sky-400/45',
        hoverBorder: 'hover:border-sky-400/55',
      };
    case 'Esports':
      return {
        badge: 'bg-pink-500/20 text-pink-200 border-pink-400/45',
        hoverBorder: 'hover:border-pink-400/55',
      };
    case 'Startup & Pitch':
      return {
        badge: 'bg-amber-500/20 text-amber-200 border-amber-400/45',
        hoverBorder: 'hover:border-amber-400/55',
      };
    case 'Mechanical & Civil':
      return {
        badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45',
        hoverBorder: 'hover:border-emerald-400/55',
      };
    default:
      return {
        badge: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/45',
        hoverBorder: 'hover:border-indigo-400/55',
      };
  }
}
import { CountdownTimer } from '../components/techy/CountdownTimer';
import { TechyNavbar } from '../components/techy/TechyNavbar';
import { TechyFooter } from '../components/techy/TechyFooter';
import { HelpdeskSection } from '../components/techy/HelpdeskSection';
import { PassBookingModal } from '../components/techy/PassBookingModal';
import { EventDetailModal } from '../components/techy/EventDetailModal';
import { TechyLogo } from '../components/techy/TechyLogo';
import { FestScoreboardSection } from '../components/techy/FestScoreboardSection';
import { FestGallerySection } from '../components/techy/FestGallerySection';
import { CampusVenueModal } from '../components/techy/CampusVenueModal';
import { TechyBotWidget } from '../components/techy/TechyBotWidget';

const INITIAL_ACTIVITY_STREAM: ActivityItem[] = [
  { id: 1, name: "Team CyberKnights", branch: "CSE 3rd Yr", action: "crowned Champions of HackArena (24H Sprint)", time: "Sep 29", createdAt: "" },
  { id: 2, name: "Team BotMasters", branch: "ECE & Mech", action: "secured 1st place in Track-O-Bot Robotics", time: "Sep 28", createdAt: "" },
  { id: 3, name: "Team SkyRaiders", branch: "Mechanical", action: "won AeroStrike Drone Derby Championship", time: "Sep 29", createdAt: "" },
  { id: 4, name: "AgroTech Innovators", branch: "CSE & Civil", action: "awarded Best Startup Pitch & Incubation", time: "Sep 29", createdAt: "" },
  { id: 5, name: "Squad AlphaX", branch: "ECE & CSE", action: "dominated BGMI Esports Battle Royale Finals", time: "Sep 28", createdAt: "" },
  { id: 6, name: "Team TrussBuilders", branch: "Civil Engg", action: "clinched 1st Prize in Nirman Bridge Craft", time: "Sep 29", createdAt: "" },
];

export const TechySheikhpuraPage: React.FC = () => {
  const { hash } = useLocation();
  const [festInfo, setFestInfo] = useState<FestInfoPayload>(FEST_INFO);
  const [events, setEvents] = useState<FestEvent[]>(FEST_EVENTS);
  const [passes, setPasses] = useState<FestPass[]>(FEST_PASSES);
  const [schedule, setSchedule] = useState<ScheduleItem[]>(FEST_SCHEDULE);
  const [faqs, setFaqs] = useState<FaqItem[]>(FEST_FAQS);
  const [clubs, setClubs] = useState<CampusClub[]>(FEST_CLUBS);
  const [organizers, setOrganizers] = useState<OrganizerMember[]>(FEST_ORGANIZERS);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [results, setResults] = useState<EventResultRecord[]>(FEST_RESULTS as unknown as EventResultRecord[]);
  const [activityStream, setActivityStream] = useState<ActivityItem[]>(INITIAL_ACTIVITY_STREAM);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryRecord[]>(() => getOfflineLeaderboard());
  const [gallery, setGallery] = useState<GalleryPhotoRecord[]>(() => getOfflineGallery());
  const [feedbackSummary, setFeedbackSummary] = useState<FeedbackSummaryRecord[]>(() =>
    getOfflineFeedbackSummary()
  );

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDay, setSelectedDay] = useState<'Day 1' | 'Day 2'>('Day 1');
  const [passModalOpen, setPassModalOpen] = useState(false);
  const [selectedPassId, setSelectedPassId] = useState<string>('all-events-pass');
  const [bookingEvent, setBookingEvent] = useState<FestEvent | null>(null);
  const [activeEventForModal, setActiveEventForModal] = useState<FestEvent | null>(null);
  const [campusMapOpen, setCampusMapOpen] = useState(false);
  const [campusMapVenue, setCampusMapVenue] = useState<string | null>(null);
  const [liveToast, setLiveToast] = useState<{ id: number; title: string; detail: string } | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isMarqueePaused, setIsMarqueePaused] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [activeTickerIndex, setActiveTickerIndex] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const scrollBarRef = useRef<HTMLDivElement | null>(null);

  // Hydrate catalog & live registration ticker from SQLite backend
  useEffect(() => {
    let cancelled = false;
    const applyBundle = (bundle: Awaited<ReturnType<typeof fetchFestBundle>>) => {
      if (cancelled) return;
      setFestInfo(bundle.festInfo);
      if (bundle.events.length > 0) setEvents(bundle.events);
      if (bundle.passes.length > 0) setPasses(bundle.passes);
      if (bundle.schedule.length > 0) setSchedule(bundle.schedule);
      if (bundle.faqs.length > 0) setFaqs(bundle.faqs);
      if (bundle.clubs.length > 0) setClubs(bundle.clubs);
      if (bundle.organizers.length > 0) setOrganizers(bundle.organizers);
      setAnnouncements(bundle.announcements);
      if (bundle.results.length > 0) setResults(bundle.results);
      if (bundle.leaderboard && bundle.leaderboard.length > 0) setLeaderboard(bundle.leaderboard);
      if (bundle.gallery && bundle.gallery.length > 0) setGallery(bundle.gallery);
      if (bundle.feedbackSummary && bundle.feedbackSummary.length > 0) {
        setFeedbackSummary(bundle.feedbackSummary);
      }
      if (bundle.activityStream.length > 0) setActivityStream(bundle.activityStream);
    };

    fetchFestBundle()
      .then(applyBundle)
      .catch(() => {
        // Static baseline remains active seamlessly if offline
      });

    const unsubscribe = subscribeFestLiveStream((evt) => {
      if (cancelled || evt.type === 'connected') return;

      let title = 'Live Fest Update';
      let detail = 'Real-time data updated from organizer desk.';
      if (evt.type === 'announcement') {
        title = String(evt.title || 'New Campus Announcement');
        detail = String(evt.message || 'Check notices banner above.');
      } else if (evt.type === 'result') {
        title = `Winner Announced • ${String(evt.eventTitle || '')}`;
        detail = `${String(evt.position || 'Winner')} — ${String(evt.winnerName || '')}`;
      } else if (evt.type === 'leaderboard') {
        title = 'Scoreboard Updated';
        detail = `${String(evt.teamOrPlayer || 'Points updated')} (${String(evt.scorePoints ?? '')} pts)`;
      } else if (evt.type === 'gallery') {
        title = 'New Photo Highlight Added';
        detail = String(evt.title || 'Check out the fest gallery.');
      } else if (evt.type === 'feedback') {
        title = `New ${String(evt.rating ?? 5)}★ Event Review`;
        detail = `${String(evt.studentName || 'Student')} reviewed ${String(evt.eventTitle || 'an event')}`;
      } else if (evt.type === 'registration') {
        title = 'New Free Pass Booked';
        detail = `${String(evt.fullName || 'Delegate')} (${String(evt.passName || 'Pass')})`;
      } else if (evt.type === 'team') {
        title = 'New Squad Registered';
        detail = `${String(evt.teamName || 'Squad')} entered ${String(evt.eventTitle || 'event')}`;
      }

      setLiveToast({ id: Date.now(), title, detail });
      if (evt.type !== 'registration' && evt.type !== 'team') {
        fetchFestBundle().then(applyBundle).catch(() => {});
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!liveToast) return;
    const timer = window.setTimeout(() => setLiveToast(null), 6500);
    return () => window.clearTimeout(timer);
  }, [liveToast]);

  // Mouse spotlight glow tracking
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Zero-rerender scroll progress bar + back-to-top button visibility
  useEffect(() => {
    const handleScrollProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
      if (scrollBarRef.current) {
        scrollBarRef.current.style.transform = `scaleX(${ratio})`;
      }
      setShowBackToTop((prev) => {
        const next = scrollTop > 520;
        return prev === next ? prev : next;
      });
    };

    handleScrollProgress();
    window.addEventListener('scroll', handleScrollProgress, { passive: true });
    return () => window.removeEventListener('scroll', handleScrollProgress);
  }, []);

  // Cycle activity ticker
  useEffect(() => {
    if (activityStream.length === 0) return;
    const interval = setInterval(() => {
      setActiveTickerIndex((prev) => (prev + 1) % activityStream.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [activityStream.length]);

  // Cleanup audio context on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Support scrolling to hash sections when routed from 404 or direct anchor links
  useEffect(() => {
    if (!hash) return;
    let targetId = hash.slice(1);
    try {
      targetId = decodeURIComponent(targetId);
    } catch {
      return;
    }
    const frameId = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [hash]);

  const eventCategories = [
    'All',
    'Coding',
    'Robotics',
    'Aero & Drone',
    'Esports',
    'Startup & Pitch',
    'Mechanical & Civil',
    'Fun & Brain',
  ];

  // Filter events by category AND search query
  const filteredEvents = events.filter((ev) => {
    const matchesCategory = selectedCategory === 'All' || ev.category === selectedCategory;
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = !query || 
      ev.title.toLowerCase().includes(query) ||
      ev.tagline.toLowerCase().includes(query) ||
      ev.category.toLowerCase().includes(query) ||
      ev.description.toLowerCase().includes(query) ||
      ev.venue.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  const filteredSchedule = schedule.filter(s => s.day === selectedDay);

  const handleOpenPass = (passId?: string, event?: FestEvent | null) => {
    if (passId) setSelectedPassId(passId);
    setBookingEvent(event ?? null);
    setPassModalOpen(true);
  };

  const playClickSound = (forceEnable?: boolean) => {
    if (!forceEnable && !soundEnabled) return;
    try {
      const audioWindow = window as AudioContextWindow;
      const AudioCtor = window.AudioContext || audioWindow.webkitAudioContext;
      if (!AudioCtor) return;

      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtor();
      }
      const audioCtx = audioCtxRef.current;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(750, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1250, audioCtx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.08);
    } catch {
      // Audio playback blocked by browser autoplay policy
    }
  };

  return (
    <div className="relative min-h-screen bg-[#020003] text-white font-sans selection:bg-fuchsia-500/30 selection:text-white overflow-x-hidden">
      {/* Cyber Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-[60] h-[2.5px] bg-white/5 pointer-events-none">
        <div
          ref={scrollBarRef}
          className="h-full w-full origin-left bg-gradient-to-r from-fuchsia-500 via-pink-400 to-emerald-400 shadow-[0_0_12px_rgba(232,121,249,0.85)] transition-transform duration-75 ease-out"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Subtle Cyber Architectural Grid + Ambient Kinetic Particle Mesh */}
      <div className="fixed inset-0 cyber-grid-bg opacity-65 pointer-events-none z-0" />
      <ParticleCanvas className="opacity-45" />

      {/* Dynamic Cursor Ambient Glow Spotlight (TechVerse Style) */}
      <div 
        className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-300 hidden md:block"
        style={{
          background: `radial-gradient(650px circle at ${mousePos.x}px ${mousePos.y}px, rgba(212, 93, 140, 0.09), transparent 80%)`
        }}
      />

      {/* Floating Live SSE Event Notification Toast */}
      {liveToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-24 right-4 sm:right-5 z-50 max-w-sm rounded-2xl bg-[#0b0a14]/95 backdrop-blur-xl border border-emerald-400/50 shadow-2xl p-4 flex items-start gap-3 animate-in fade-in slide-in-from-right-4"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping mt-1.5 shrink-0" />
          <div className="flex-1 min-w-0 text-xs font-mono">
            <strong className="text-emerald-300 block uppercase tracking-wide truncate">
              {liveToast.title}
            </strong>
            <p className="text-slate-200 mt-0.5 leading-relaxed">{liveToast.detail}</p>
          </div>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            aria-label="Dismiss live notification"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Floating Bottom-Right HUD Actions (Back to Top + Audio FX) */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex items-center gap-2 print:hidden">
        {showBackToTop && (
          <button
            type="button"
            onClick={() => {
              playClickSound();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-black/80 border border-emerald-400/35 text-emerald-300 hover:text-white hover:border-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.2)] backdrop-blur-xl transition-all hover:scale-105"
            title="Scroll back to top"
            aria-label="Scroll to top"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            const nextState = !soundEnabled;
            setSoundEnabled(nextState);
            if (nextState) playClickSound(true);
          }}
          className="min-h-[44px] min-w-[44px] px-3 rounded-2xl bg-black/80 border border-white/20 text-white hover:text-fuchsia-300 hover:border-fuchsia-400/50 shadow-xl backdrop-blur-xl transition-all hover:scale-105 flex items-center justify-center gap-2 text-xs font-mono"
          title="Toggle Audio Effects"
          aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          aria-pressed={soundEnabled}
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-4 h-4 text-fuchsia-400 animate-pulse" />
              <span className="hidden sm:inline text-[10px] uppercase font-bold text-fuchsia-300">
                AUDIO FX ON
              </span>
            </>
          ) : (
            <>
              <VolumeX className="w-4 h-4 text-slate-400" />
              <span className="hidden sm:inline text-[10px] uppercase font-bold text-slate-400">
                AUDIO FX OFF
              </span>
            </>
          )}
        </button>
      </div>

      {/* Navigation */}
      <TechyNavbar onOpenPassModal={() => { playClickSound(); handleOpenPass('all-events-pass'); }} />

      {/* =========================================================================
          HERO SECTION (USING GEC SHEIKHPURA CAMPUS PHOTO + TECHVERSE DARK VOID)
          ========================================================================= */}
      <section 
        id="hero"
        className="scroll-mt-28 relative min-h-[96vh] flex items-center justify-center pt-14 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden"
      >
        {/* Background Image: Uploaded GEC Sheikhpura Administrative Block */}
        <div className="absolute inset-0 z-0">
          <img
            src={`${import.meta.env.BASE_URL}gecs-campus.jpg`}
            alt="Government Engineering College Sheikhpura - Administrative Block"
            className="w-full h-full object-cover filter brightness-[0.32] contrast-125 scale-105"
          />
          {/* TechVerse Dark Void & Ambient Radial Lighting Overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#020003] via-[#020003]/80 to-[#020003]/60"></div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,93,140,0.25)_0%,rgba(168,85,247,0.15)_40%,transparent_75%)]"></div>
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#020003] to-transparent"></div>
        </div>

        {/* Ambient Subtle Glow Orbs */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[550px] bg-fuchsia-600/10 blur-[170px] rounded-full pointer-events-none z-[1]"></div>
        <div className="absolute top-10 left-10 w-72 h-72 bg-purple-600/15 blur-[130px] rounded-full pointer-events-none"></div>
        <div className="absolute bottom-20 right-10 w-80 h-80 bg-pink-600/15 blur-[140px] rounded-full pointer-events-none"></div>

        <div className="max-w-5xl mx-auto w-full relative z-10 text-center flex flex-col items-center justify-center space-y-6">
          
          {/* Official Emblem & Institution Presenter Pill */}
          <div className="flex flex-col items-center gap-3">
            <TechyLogo size={68} glow={true} className="hover:scale-105 transition-transform" />
            <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-black/60 backdrop-blur-2xl border border-white/25 text-white/90 font-mono text-xs font-bold uppercase tracking-widest">
              <Radio className="w-3.5 h-3.5 text-fuchsia-400 animate-spin" />
              <span>{festInfo.collegeName.toUpperCase()} PRESENTS</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            </div>
          </div>

          {/* Grand Main Title (Centered & Highly Prominent) */}
          <div className="text-center space-y-3 w-full">
            <h1 className="font-display font-black tracking-tight text-white leading-none drop-shadow-[0_0_45px_rgba(255,255,255,0.4)]">
              <span className="block text-5xl sm:text-7xl md:text-8xl lg:text-[6.8rem] text-white">
                Techy <span className="text-gradient-techverse">Sheikhpura</span>
              </span>
              <span className="inline-block mt-3 text-3xl sm:text-5xl md:text-6xl font-extrabold text-fuchsia-400 tracking-[0.2em] drop-shadow-[0_0_30px_rgba(212,93,140,0.85)]">
                '26
              </span>
            </h1>

            {/* Glowing Tagline */}
            <div className="flex items-center justify-center gap-3 pt-2">
              <span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-fuchsia-400"></span>
              <p className="text-base sm:text-2xl font-display text-white font-bold tracking-[0.14em] uppercase">
                {festInfo.tagline}
              </p>
              <span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-fuchsia-400"></span>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed font-sans pt-1">
              The flagship intra-college techno-cultural festival of <strong>Government Engineering College, Sheikhpura</strong>. Featuring 14+ events across 24H hackathons, autonomous robotics, drone derbies, BGMI & Free Fire esports, and startup innovation.
            </p>

            {/* Status Pills */}
            <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-[10px] text-white/80 pt-2">
              <span className="px-3 py-1 rounded-full bg-black/60 border border-white/15">
                LOC: 25.1322° N, 85.8488° E • MEHUS, SHEIKHPURA
              </span>
              <span className="px-3 py-1 rounded-full bg-black/60 border border-emerald-500/35 text-emerald-400 font-bold shadow-[0_0_15px_rgba(16,185,129,0.1)] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                SYSTEM STATUS: EVENT CONCLUDED (SEP 2026)
              </span>
            </div>
          </div>

          {/* Live Countdown Timer (Centered) */}
          <div className="pt-2 flex justify-center w-full">
            <CountdownTimer />
          </div>

          {/* Action CTAs (Centered with clear visual hierarchy) */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3 font-mono">
            <a
              href="#events"
              onClick={() => playClickSound()}
              className="min-h-[44px] px-7 py-3.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-purple-600 text-white font-black text-xs uppercase tracking-wider hover:opacity-95 shadow-glow-fuchsia flex items-center gap-2.5 transition-all hover:scale-[1.03]"
            >
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>Explore 14+ Events</span>
            </a>

            <a
              href="#results"
              onClick={() => playClickSound()}
              className="min-h-[44px] px-6 py-3.5 rounded-xl bg-black/70 hover:bg-black/90 text-white border border-emerald-500/45 hover:border-emerald-400 font-bold text-xs uppercase tracking-wider transition-all hover:scale-[1.02] flex items-center gap-2 backdrop-blur-md shadow-[0_0_20px_rgba(16,185,129,0.12)]"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Hall of Fame</span>
            </a>

            <a
              href="#schedule"
              onClick={() => playClickSound()}
              className="min-h-[44px] px-5 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 border border-white/15 hover:border-emerald-400 font-semibold text-xs uppercase tracking-wider transition-colors flex items-center gap-2"
            >
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Schedule</span>
            </a>

            <button
              type="button"
              onClick={() => {
                playClickSound();
                setCampusMapVenue(null);
                setCampusMapOpen(true);
              }}
              className="min-h-[44px] px-5 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 border border-fuchsia-500/35 hover:border-fuchsia-400 font-semibold text-xs uppercase tracking-wider transition-colors flex items-center gap-2"
            >
              <Compass className="w-4 h-4 text-fuchsia-400" />
              <span>Campus Map</span>
            </button>
          </div>

          {/* Live Activity Toast Banner (Centered) */}
          <div className="pt-1" aria-live="polite">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/60 border border-emerald-500/35 text-xs font-mono backdrop-blur-xl shadow-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-emerald-400 font-bold uppercase text-[10px]">FEST HIGHLIGHTS:</span>
              {activityStream[activeTickerIndex] && (
                <span className="text-slate-200 font-semibold text-[11px]">
                  {activityStream[activeTickerIndex].name} ({activityStream[activeTickerIndex].branch}) {activityStream[activeTickerIndex].action}
                </span>
              )}
            </div>
          </div>

          {/* Quick Stats Grid (Centered) */}
          <div className="pt-4 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto w-full">
            {festInfo.stats.map((stat) => (
              <div 
                key={stat.label}
                className="hud-corners holo-card p-4 rounded-2xl bg-[#0b0b11]/85 backdrop-blur-2xl border border-emerald-500/35 hover:border-emerald-400/70 transition-all shadow-[0_0_25px_rgba(16,185,129,0.1)] glass-card group"
              >
                <div className="text-2xl sm:text-3xl font-black font-display text-emerald-400 tabular-nums drop-shadow-[0_0_15px_rgba(16,185,129,0.35)] group-hover:scale-105 transition-transform">
                  {stat.value}
                </div>
                <span className="text-[11px] font-mono uppercase text-slate-300 font-bold tracking-wider">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          CONTINUOUS GLOWING MARQUEE TICKER (EXACT TECHVERSE FORMAT)
          ========================================================================= */}
      <div className="relative py-3.5 bg-[#050308] border-y border-white/10 overflow-hidden shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-r from-[#020003] via-transparent to-[#020003] z-10 pointer-events-none"></div>
        <button
          type="button"
          onClick={() => setIsMarqueePaused((prev) => !prev)}
          aria-pressed={isMarqueePaused}
          aria-label={isMarqueePaused ? 'Resume event highlights ticker' : 'Pause event highlights ticker'}
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 px-2.5 py-1.5 rounded-lg bg-black/85 hover:bg-black border border-white/20 text-[10px] font-mono font-bold text-slate-200 hover:text-white inline-flex items-center gap-1 shadow-md"
        >
          {isMarqueePaused ? <Play className="w-3 h-3 text-emerald-400" /> : <Pause className="w-3 h-3 text-fuchsia-400" />}
          <span className="hidden sm:inline">{isMarqueePaused ? 'Resume' : 'Pause'}</span>
        </button>
        <div className={`flex whitespace-nowrap animate-marquee font-mono text-xs font-bold text-white/90 tracking-wider ${isMarqueePaused ? 'is-paused' : ''}`}>
          {[0, 1].map((dupIdx) => (
            <div key={dupIdx} aria-hidden={dupIdx === 1} className="flex items-center shrink-0">
              <span className="mx-4 flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" /> HACKARENA: 24-HOUR CODE SPRINT
              </span>
              <span className="mx-4 text-slate-600">•</span>
              <span className="mx-4 flex items-center gap-2">
                <Bot className="w-4 h-4 text-fuchsia-400" /> TRACK-O-BOT: AUTONOMOUS LINE FOLLOWING
              </span>
              <span className="mx-4 text-slate-600">•</span>
              <span className="mx-4 flex items-center gap-2">
                <Plane className="w-4 h-4 text-blue-400" /> AEROSTRIKE: DRONE OBSTACLE DERBY
              </span>
              <span className="mx-4 text-slate-600">•</span>
              <span className="mx-4 flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-emerald-400" /> ESPORTS: BGMI &amp; FREE FIRE SQUAD BATTLE
              </span>
              <span className="mx-4 text-slate-600">•</span>
              <span className="mx-4 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" /> PRO-TO-PITCH: STARTUP ARENA
              </span>
              <span className="mx-4 text-slate-600">•</span>
              <span className="mx-4 flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" /> ₹10,000+ CASH REWARDS POOL
              </span>
              <span className="mx-4 text-slate-600">•</span>
              <span className="mx-4 text-white">
                GOVERNMENT ENGINEERING COLLEGE, SHEIKHPURA
              </span>
              <span className="mx-4 text-slate-600">•</span>
            </div>
          ))}
        </div>
      </div>

      {/* =========================================================================
          SECTION 2: ABOUT TECHYSHEIKHPURA '26
          ========================================================================= */}
      <section id="about" className="scroll-mt-28 py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Visual: Actual GEC Sheikhpura Building Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-3xl overflow-hidden border border-white/20 shadow-2xl group">
              <img
                src={`${import.meta.env.BASE_URL}gecs-campus.jpg`}
                alt="GEC Sheikhpura Campus Administrative Block"
                className="w-full h-[460px] object-cover group-hover:scale-105 transition-transform duration-700 filter brightness-95 contrast-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#020003] via-[#020003]/30 to-transparent"></div>

              <div className="absolute bottom-6 left-6 right-6 p-4 rounded-2xl bg-black/80 backdrop-blur-xl border border-emerald-500/35 shadow-2xl">
                <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-widest flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  FEST HEADQUARTERS
                </span>
                <h4 className="text-sm font-bold text-white font-display mt-0.5">
                  Government Engineering College, Sheikhpura
                </h4>
                <p className="text-[11px] text-slate-300 font-mono">
                  Administrative Block & Central Laboratories • NH-333A
                </p>
              </div>
            </div>
          </div>

          {/* Right Content */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider">
              About The Fest
            </div>

            <h2 className="text-3xl sm:text-5xl font-black font-display text-white leading-tight">
              A Platform Where <br />
              <span className="text-gradient-techverse">Curiosity Meets Engineering.</span>
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed">
              <strong>TechySheikhpura '26</strong> is the official annual intra-college techno-cultural and innovation festival of <strong>Government Engineering College, Sheikhpura (GEC Sheikhpura)</strong>. 
            </p>
            <p className="text-sm text-slate-300 leading-relaxed">
              Designed as a launchpad for future engineers, TechySheikhpura enables students across all engineering departments (CSE, ECE, EE, Civil, and Mechanical) to break free from routine textbooks, construct working autonomous hardware, deploy production software code, pilot drones, pitch startup ideas, and showcase their talents.
            </p>

            {/* 4 Core Pillars */}
            <div className="grid grid-cols-2 gap-4 pt-2 font-mono">
              <div className="p-4 rounded-2xl bg-[#0b0b11]/85 border border-white/10 hover:border-emerald-400/40 hover:shadow-[0_0_20px_rgba(16,185,129,0.08)] transition-all">
                <Code2 className="w-5 h-5 text-fuchsia-400 mb-1" />
                <h4 className="text-xs font-bold text-white uppercase">Code & Deploy</h4>
                <p className="text-[11px] text-slate-400 font-sans mt-0.5">24-Hour hackathon and keyboard speed typing.</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#0b0b11]/85 border border-white/10 hover:border-emerald-400/40 hover:shadow-[0_0_20px_rgba(16,185,129,0.08)] transition-all">
                <Bot className="w-5 h-5 text-purple-400 mb-1" />
                <h4 className="text-xs font-bold text-white uppercase">Robotics & Hardware</h4>
                <p className="text-[11px] text-slate-400 font-sans mt-0.5">Autonomous line tracking and drone obstacles.</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#0b0b11]/85 border border-white/10 hover:border-emerald-400/40 hover:shadow-[0_0_20px_rgba(16,185,129,0.08)] transition-all">
                <Sparkles className="w-5 h-5 text-pink-400 mb-1" />
                <h4 className="text-xs font-bold text-white uppercase">Startup Pitch</h4>
                <p className="text-[11px] text-slate-400 font-sans mt-0.5">Present prototypes to incubator mentors.</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#0b0b11]/85 border border-emerald-500/25 hover:border-emerald-400/50 hover:shadow-[0_0_20px_rgba(16,185,129,0.1)] transition-all">
                <Gamepad2 className="w-5 h-5 text-emerald-400 mb-1" />
                <h4 className="text-xs font-bold text-white uppercase">Esports Arenas</h4>
                <p className="text-[11px] text-slate-400 font-sans mt-0.5">BGMI & Free Fire MAX squad championships.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 3: 14+ EVENTS SHOWCASE (EXACT TECHVERSE FORMAT)
          ========================================================================= */}
      <section id="events" className="scroll-mt-28 py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/5 border border-emerald-500/30 text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider">
              Compete &amp; Conquer • September 28 - 29, 2026
            </div>
            <h2 className="text-3xl sm:text-5xl font-black font-display text-white">
              Fest Events Arena <br />
              <span className="text-gradient-techverse">14+ Engineering Challenges</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Review completed arena challenges, problem statements, team rules, and declared winners.
            </p>
          </div>

          <a
            href="#results"
            onClick={() => playClickSound()}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-purple-600 text-white font-bold text-xs uppercase font-mono tracking-wider shadow-glow-fuchsia shrink-0 hover:opacity-95 flex items-center gap-2"
          >
            <Trophy className="w-4 h-4 text-amber-300" />
            <span>View Hall of Fame</span>
          </a>
        </div>

        {/* Interactive Instant Search Bar */}
        <div className="relative max-w-xl">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search 14+ events by keyword (e.g. Hackathon, BGMI, Drone, Robot, CAD)..."
            aria-label="Search fest events"
            className="w-full min-h-[44px] pl-11 pr-16 py-3 rounded-xl bg-black/60 border border-white/20 text-white text-xs font-mono placeholder:text-slate-400 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/25 transition-all shadow-inner"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 text-[10px] text-slate-300 hover:text-white uppercase font-mono rounded-md bg-white/5"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Pills & Count */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex flex-wrap gap-2">
            {eventCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => { playClickSound(); setSelectedCategory(cat); }}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                  selectedCategory === cat
                    ? 'bg-white text-black font-bold shadow-lg'
                    : 'bg-[#0b0b11] text-slate-300 hover:text-white border border-white/10 hover:border-emerald-500/30'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <span className="text-xs font-mono text-emerald-400 font-bold">
            Showing {filteredEvents.length} of {events.length} Events
          </span>
        </div>

        {/* Event Cards Grid */}
        {filteredEvents.length === 0 ? (
          <div className="py-16 text-center text-slate-400 font-mono space-y-2">
            <p className="text-base text-white">No events matched your search "{searchQuery}"</p>
            <p className="text-xs">Try searching for "Coding", "Drone", "BGMI", or clear the filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredEvents.map((ev) => {
              const catAccent = getCategoryAccent(ev.category);
              return (
              <div
                key={ev.id}
                className={`holo-card rounded-3xl overflow-hidden bg-[#0b0b11]/85 border border-white/10 ${catAccent.hoverBorder} shadow-2xl transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_0_28px_rgba(217,70,239,0.14)] flex flex-col justify-between group glass-card`}
              >
                <div>
                  {/* Image Banner */}
                  <div className="relative h-52 overflow-hidden">
                    <img
                      src={ev.image}
                      alt={ev.title}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = `${import.meta.env.BASE_URL}gecs-campus.jpg`;
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 filter brightness-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b11] via-[#0b0b11]/40 to-transparent"></div>

                    <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-md backdrop-blur-md font-mono text-[10px] font-bold border uppercase ${catAccent.badge}`}>
                      {ev.category}
                    </span>

                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-fuchsia-600/90 text-white font-mono text-[10px] font-bold">
                      {ev.teamSize}
                    </span>

                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-slate-200 bg-black/75 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 font-mono">
                      <span className="text-fuchsia-300 font-bold">{ev.date}</span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[150px]">{ev.venue}</span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-6 space-y-3">
                    <h3 className="text-xl font-bold font-display text-white group-hover:text-fuchsia-300 transition-colors">
                      {ev.title}
                    </h3>
                    <p className="text-xs text-fuchsia-400 font-mono">{ev.tagline}</p>
                    <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                      {ev.description}
                    </p>

                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white font-mono flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold min-w-0">
                        <Award className="w-4 h-4 text-amber-400 shrink-0" />
                        <span className="truncate">{ev.prizes}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(() => {
                          const stat = feedbackSummary.find((f) => f.eventId === ev.id);
                          if (!stat || stat.totalReviews === 0) return null;
                          return (
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-300 font-bold bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-400/35">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              <span>{stat.avgRating}</span>
                            </span>
                          );
                        })()}
                        <span className="text-[10px] text-emerald-300 font-bold bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/35">
                          FREE ENTRY
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="p-6 pt-0 grid grid-cols-2 gap-3 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => { playClickSound(); setActiveEventForModal(ev); }}
                    className="min-h-[44px] py-2.5 rounded-xl bg-white/5 hover:bg-white/10 hover:border-emerald-500/30 text-slate-200 font-semibold border border-white/10 transition-colors"
                  >
                    Rules &amp; Venue
                  </button>
                  {ev.teamSize.toLowerCase().includes('individual') ? (
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        handleOpenPass('all-events-pass', ev);
                      }}
                      className="min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white font-bold uppercase tracking-wider hover:opacity-95 flex items-center justify-center gap-1.5"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      <span>Free Pass</span>
                    </button>
                  ) : (
                    <Link
                      to={`/team-register?event=${ev.id}`}
                      onClick={() => playClickSound()}
                      className="min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white font-bold uppercase tracking-wider hover:opacity-95 flex items-center justify-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Register Squad</span>
                    </Link>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="cyber-section-divider" aria-hidden="true" />

      {/* =========================================================================
          SECTION 4: PASSES & REGISTRATION (100% FREE ACCESS)
          ========================================================================= */}
      <section id="passes" className="scroll-mt-28 py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>100% Free Entry • Zero Registration Fees</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black font-display text-white">
            Official Student Passes <span className="text-gradient-techverse">(Bilkul Free)</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-mono">
            Government Engineering College, Sheikhpura ke sabhi students aur registered teams ke liye fest access 100% FREE hai. Kisi bhi event ya pass ke liye koi payment nahi karna hai.
          </p>
        </div>

        {/* Free Pass & Squad Registration Highlight Banner */}
        <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-emerald-950/40 via-[#070512] to-fuchsia-950/30 border border-emerald-500/35 shadow-[0_0_30px_rgba(16,185,129,0.1)] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <div className="space-y-1 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 text-[10px] font-mono font-bold uppercase tracking-wider">
                  NO PAYMENT REQUIRED
                </span>
                <span className="text-xs font-mono text-emerald-400 font-bold">ALL SQUADS INCLUDED</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold font-display text-white">
                Team Register Kar Liya? Aapka Pass Already 100% Free &amp; Active Hai!
              </h3>
              <p className="text-xs text-slate-300 font-sans leading-relaxed">
                Team registration ke baad kisi bhi squad member ko alag se pass lene ya payment karne ki zaroorat nahi hai. Team ID &amp; QR code hi sabhi members ka verified Gate Entry Pass hai.
              </p>
            </div>
          </div>
          <Link
            to="/team-register"
            onClick={() => playClickSound()}
            className="shrink-0 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:opacity-95 text-white font-mono font-bold text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(16,185,129,0.25)] flex items-center gap-2 transition-transform hover:scale-105"
          >
            <Users className="w-4 h-4" />
            <span>Register Squad (Free Entry)</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {passes.map((pass) => {
            const badgeConfig =
              pass.id === 'esports-pass'
                ? {
                    label: '100% FREE • BGMI & FREE FIRE BATTLE PASS',
                    icon: <Gamepad2 className="w-3.5 h-3.5 shrink-0" />,
                    gradient: 'from-pink-600 via-rose-600 to-fuchsia-600',
                  }
                : pass.id === 'vip-innovator-pass'
                ? {
                    label: '100% FREE • SQUAD LEADER & VIP DELEGATE',
                    icon: <Rocket className="w-3.5 h-3.5 shrink-0" />,
                    gradient: 'from-purple-600 via-fuchsia-600 to-pink-600',
                  }
                : {
                    label: '100% FREE • ALL-ACCESS STUDENT PASS',
                    icon: <Star className="w-3.5 h-3.5 shrink-0 fill-current" />,
                    gradient: 'from-fuchsia-600 via-pink-600 to-purple-600',
                  };

            return (
              <div
                key={pass.id}
                className="techverse-border-glow p-8 rounded-3xl relative flex flex-col justify-between space-y-8 transition-all duration-300 hover:-translate-y-2 bg-gradient-to-b from-[#14081c]/95 via-[#0d0615]/95 to-[#06020c]/95 border-2 border-fuchsia-500/50 hover:border-pink-400 shadow-[0_0_35px_rgba(217,70,239,0.18)] hover:shadow-[0_0_50px_rgba(217,70,239,0.35)] backdrop-blur-xl group"
              >
                <span
                  className={`absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r ${badgeConfig.gradient} text-white font-mono font-black text-[10px] uppercase tracking-wider shadow-[0_0_20px_rgba(217,70,239,0.4)] whitespace-nowrap inline-flex items-center gap-1.5`}
                >
                  {badgeConfig.icon}
                  <span>{badgeConfig.label}</span>
                </span>

                <div className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold font-display text-white group-hover:text-pink-200 transition-colors">
                      {pass.name}
                    </h3>
                    <p className="text-xs text-slate-300">{pass.tagline}</p>
                  </div>

                  <div className="flex items-center gap-2.5 font-mono">
                    <span className="text-3xl sm:text-4xl font-black text-emerald-400 drop-shadow-[0_0_15px_rgba(16,185,129,0.35)]">
                      FREE
                    </span>
                    <span className="text-[10px] text-emerald-300 font-bold uppercase bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-500/35 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      ₹0 Zero Fees
                    </span>
                  </div>

                  <p className="text-[11px] font-mono text-fuchsia-300 pt-2 border-t border-fuchsia-500/20">
                    {pass.accessScope}
                  </p>

                  {/* Features Checklist */}
                  <ul className="space-y-2.5 pt-2 text-xs text-slate-300">
                    {pass.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    handleOpenPass(pass.id);
                  }}
                  className="w-full py-4 rounded-xl font-black text-xs uppercase font-mono tracking-wider transition-all flex items-center justify-center gap-2 bg-gradient-to-r from-fuchsia-600 via-pink-600 to-purple-600 hover:from-fuchsia-500 hover:via-pink-500 hover:to-purple-500 text-white shadow-glow-fuchsia hover:shadow-[0_0_30px_rgba(217,70,239,0.5)] active:scale-[0.99]"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Claim Free {pass.name.split(' ')[0]} Pass</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* =========================================================================
          CAMPUS CLUBS OF GEC SHEIKHPURA
          ========================================================================= */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-mono uppercase text-fuchsia-400 font-bold tracking-widest">
            Organized By The Students & Faculty Of
          </span>
          <h3 className="text-2xl sm:text-3xl font-black font-display text-white">
            GEC Sheikhpura Student Clubs & Chapters
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {clubs.map((club) => (
            <div
              key={club.id}
              className="p-4 rounded-2xl bg-[#0b0b11]/85 border border-white/10 glass-card text-center space-y-2 hover:border-emerald-500/35 hover:shadow-[0_0_15px_rgba(16,185,129,0.06)] transition-all"
            >
              <div className="w-10 h-10 mx-auto rounded-xl bg-black/60 flex items-center justify-center border border-white/10">
                {renderClubIcon(club.icon, club.colorClass)}
              </div>
              <h5 className="text-xs font-bold text-white font-mono">{club.name}</h5>
              <p className="text-[10px] text-slate-400 font-mono">{club.role}</p>
              <span className="inline-block text-[10px] text-fuchsia-300/80 font-mono">
                Lead: {club.leadName}
              </span>
            </div>
          ))}
        </div>

        {announcements.length > 0 && (
          <div className="pt-6 space-y-3">
            <div className="flex items-center justify-center gap-2 text-xs font-mono uppercase tracking-widest text-fuchsia-300 font-bold">
              <Bell className="w-3.5 h-3.5 text-amber-400" />
              <span>Live Noticeboard (SQLite Announcements)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {announcements.slice(0, 3).map((notice) => (
                <div
                  key={notice.id}
                  className={`p-4 rounded-2xl bg-[#0b0b11]/85 border space-y-1.5 ${
                    notice.priority === 'urgent'
                      ? 'border-rose-500/45'
                      : notice.priority === 'important'
                        ? 'border-amber-400/40'
                        : 'border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase font-bold">
                    <span
                      className={
                        notice.priority === 'urgent'
                          ? 'text-rose-300'
                          : notice.priority === 'important'
                            ? 'text-amber-300'
                            : 'text-fuchsia-300'
                      }
                    >
                      {notice.priority}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white font-mono">{notice.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{notice.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* =========================================================================
          SECTION: HALL OF FAME & RESULTS (SEPTEMBER 2026 EDITION)
          ========================================================================= */}
      {results.length > 0 && (
        <section id="results" className="scroll-mt-28 py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 font-mono text-xs font-bold uppercase tracking-wider shadow-lg">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Hall of Fame • Declared Results</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black font-display text-white">
              Champions of TechySheikhpura <br />
              <span className="text-gradient-techverse">'26 Podium Winners</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 font-mono">
              Official winners, top teams, and cash prize recipients of the September 28 - 29, 2026 edition.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((item) => (
              <div
                key={item.id}
                className="holo-card relative p-6 rounded-3xl bg-[#0b0b11]/85 border border-amber-400/35 hover:border-emerald-400/65 shadow-2xl glass-card flex flex-col justify-between space-y-4 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_0_30px_rgba(251,191,36,0.14)] group"
              >
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-400/80 to-transparent pointer-events-none" />
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300 font-mono text-[11px] font-bold uppercase tracking-wider">
                      <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{item.position}</span>
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-lg">
                      {item.prize}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-white font-display group-hover:text-amber-200 transition-colors">
                      {item.eventTitle}
                    </h4>
                    <p className="text-xs font-mono text-fuchsia-300 font-semibold">
                      {item.winnerName}
                      {item.teamName && (
                        <span className="text-white/80 font-normal"> • Team {item.teamName}</span>
                      )}
                    </p>
                  </div>

                  <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                    <p>Department: <span className="text-slate-200">{item.branch}</span></p>
                    {item.rollNo && (
                      <p>Roll No / Reg: <span className="text-slate-200">{item.rollNo}</span></p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>Concluded: Sep 2026</span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    Verified Official
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="cyber-section-divider" aria-hidden="true" />

      {/* =========================================================================
          LIVE ESPORTS & HACKATHON SCOREBOARD + FEST PHOTO GALLERY
          ========================================================================= */}
      <FestScoreboardSection entries={leaderboard} />
      <FestGallerySection photos={gallery} />

      <div className="cyber-section-divider" aria-hidden="true" />

      {/* =========================================================================
          SECTION 5: SCHEDULE & TIMELINE (DAY 1 VS DAY 2)
          ========================================================================= */}
      <section id="schedule" className="scroll-mt-28 py-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/5 border border-emerald-500/30 text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider">
            Fest Itinerary
          </div>
          <h2 className="text-3xl sm:text-5xl font-black font-display text-white">
            Schedule & Timeline
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 font-mono">
            Two days of relentless engineering action across GEC Sheikhpura campus.
          </p>
        </div>

        {/* Day 1 vs Day 2 Switcher */}
        <div className="flex justify-center">
          <div className="flex p-1.5 rounded-xl bg-[#0b0b11] border border-white/15 font-mono text-xs">
            <button
              type="button"
              onClick={() => { playClickSound(); setSelectedDay('Day 1'); }}
              className={`px-6 py-2.5 rounded-lg font-bold transition-all ${
                selectedDay === 'Day 1'
                  ? 'bg-white text-black shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Day 1 • Sep 28, 2026
            </button>
            <button
              type="button"
              onClick={() => { playClickSound(); setSelectedDay('Day 2'); }}
              className={`px-6 py-2.5 rounded-lg font-bold transition-all ${
                selectedDay === 'Day 2'
                  ? 'bg-white text-black shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Day 2 • Sep 29, 2026
            </button>
          </div>
        </div>

        {/* Glowing Vertical Cyber Timeline Track */}
        <div className="relative pl-6 sm:pl-9 space-y-4 before:content-[''] before:absolute before:left-2 sm:before:left-3.5 before:top-3 before:bottom-3 before:w-[2px] before:bg-gradient-to-b before:from-fuchsia-500/80 before:via-purple-500/50 before:to-emerald-500/80">
          {filteredSchedule.map((slot) => (
            <div
              key={`${slot.day}-${slot.time}-${slot.title}`}
              className="holo-card relative p-5 sm:p-6 rounded-2xl bg-[#0b0b11]/85 border border-white/10 hover:border-emerald-400/50 hover:shadow-[0_0_22px_rgba(16,185,129,0.12)] glass-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all group"
            >
              {/* Timeline Node Marker */}
              <span
                aria-hidden="true"
                className="absolute -left-[22px] sm:-left-[28px] top-7 w-3 h-3 rounded-full bg-[#020003] border-2 border-fuchsia-400 group-hover:border-emerald-400 group-hover:scale-125 shadow-[0_0_12px_rgba(232,121,249,0.85)] transition-all"
              />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  <span className="text-fuchsia-300 font-bold text-xs">{slot.time}</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-fuchsia-500/15 border border-fuchsia-400/30 text-fuchsia-200 uppercase font-bold">
                    {slot.category}
                  </span>
                </div>
                <h4 className="text-base font-bold text-white font-display group-hover:text-emerald-200 transition-colors">{slot.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{slot.description}</p>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-300 font-mono shrink-0 bg-black/60 px-3.5 py-2 rounded-xl border border-emerald-500/30">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>{slot.venue}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="cyber-section-divider" aria-hidden="true" />

      {/* =========================================================================
          SECTION 6: FREQUENTLY ASKED QUESTIONS (FAQS)
          ========================================================================= */}
      <section id="faqs" className="scroll-mt-28 py-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/5 border border-emerald-500/30 text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider">
            Clarifications
          </div>
          <h2 className="text-3xl sm:text-5xl font-black font-display text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 font-mono">
            Got questions about passes, rules, or prizes? We have answers.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={faq.q}
                className={`rounded-2xl bg-[#0b0b11]/85 glass-card overflow-hidden transition-all duration-200 ${
                  isOpen
                    ? 'border border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.08)]'
                    : 'border border-white/10 hover:border-emerald-500/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => { playClickSound(); setOpenFaqIndex(isOpen ? null : idx); }}
                  className={`w-full p-5 text-left flex items-center justify-between text-sm font-bold transition-colors ${
                    isOpen ? 'text-emerald-300' : 'text-white hover:text-emerald-300'
                  }`}
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-emerald-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-xs text-slate-300 leading-relaxed border-t border-white/5 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Student Helpdesk Inquiry Form (SQLite Backed) */}
      <HelpdeskSection
        telegramUrl={festInfo.contacts.telegram}
        contactEmail={festInfo.contacts.email}
        leadContact={organizers.find((member) => member.featuredFooter)}
      />

      {/* Footer (Exact TechVerse Aesthetic) */}
      <TechyFooter
        telegramUrl={festInfo.contacts.telegram}
        footerContacts={organizers.filter((member) => member.featuredFooter)}
      />

      {/* Pass Booking Modal */}
      {passModalOpen && (
        <PassBookingModal
          isOpen={passModalOpen}
          onClose={() => setPassModalOpen(false)}
          selectedPassId={selectedPassId}
          selectedEvent={bookingEvent}
          passes={passes}
          onBooked={({ activityStream: updatedFeed }) => {
            if (updatedFeed.length > 0) {
              setActivityStream(updatedFeed);
              setActiveTickerIndex(0);
            }
          }}
        />
      )}

      {/* Event Details Modal */}
      <EventDetailModal
        event={activeEventForModal}
        onClose={() => setActiveEventForModal(null)}
        onOpenCampusMap={(venue) => {
          setCampusMapVenue(venue);
          setCampusMapOpen(true);
        }}
        onRegister={(eventId) => {
          const matched = events.find((e) => e.id === eventId) ?? activeEventForModal;
          handleOpenPass(eventId.startsWith('esports-') ? 'esports-pass' : 'all-events-pass', matched);
        }}
      />

      {/* Interactive GEC Sheikhpura Campus Map & Venue Guide */}
      <CampusVenueModal
        isOpen={campusMapOpen}
        onClose={() => setCampusMapOpen(false)}
        events={events}
        initialVenue={campusMapVenue}
        onSelectEvent={(ev) => setActiveEventForModal(ev)}
      />

      {/* Smart 24x7 TechyBot Assistant (Offline + Live DB Lookup) */}
      <TechyBotWidget
        festInfo={festInfo}
        events={events}
        schedule={schedule}
        faqs={faqs}
        results={results}
        onOpenCampusMap={() => {
          setCampusMapVenue(null);
          setCampusMapOpen(true);
        }}
        onOpenRegister={() => handleOpenPass('all-events-pass', null)}
      />
    </div>
  );
};
