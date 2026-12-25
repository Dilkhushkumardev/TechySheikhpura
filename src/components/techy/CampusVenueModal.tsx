import React, { useRef, useState } from 'react';
import { Compass, ExternalLink, MapPin, Navigation, Sparkles, X } from 'lucide-react';
import { FEST_EVENTS, FEST_INFO, type FestEvent } from '../../data/techySheikhpuraData';
import { useDialogA11y } from '../../hooks/useDialogA11y';

interface CampusZone {
  id: string;
  name: string;
  shortLabel: string;
  badge: string;
  walkHint: string;
  venues: string[];
  accent: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const CAMPUS_ZONES: CampusZone[] = [
  {
    id: 'admin-block',
    name: 'Administrative Block & Central Auditorium',
    shortLabel: 'Admin Block & Auditorium',
    badge: 'Gate Check-In Hub',
    walkHint: '100m straight from GEC Sheikhpura Main Gate (NH-333A Entrance).',
    venues: [
      'Central Computing Center, Admin Block',
      'Main Auditorium, GEC Sheikhpura',
      'Starts at Administrative Block Porch',
    ],
    accent: '#d946ef',
    x: 40,
    y: 45,
    w: 225,
    h: 110,
  },
  {
    id: 'academic-cse-ece',
    name: 'Academic Block — CSE, ECE & Civil Labs',
    shortLabel: 'CSE / ECE / Civil Block',
    badge: 'Tech & Seminar Wing',
    walkHint: 'Right corridor behind Administrative Block (1st & 2nd floor wings).',
    venues: [
      'Lab-2, CSE Department',
      'Lab-3, CSE Department',
      'CAD/CAM Computing Studio',
      'Main Smart Seminar Hall',
      'Seminar Hall-2',
      'Hardware Electronics Lab, ECE Block',
      'Academic Hall A-204',
      'Civil Concrete Testing Bay',
    ],
    accent: '#34d399',
    x: 315,
    y: 45,
    w: 245,
    h: 110,
  },
  {
    id: 'robotics-lawn',
    name: 'Central Campus Lawn & Robotics Arena',
    shortLabel: 'Robotics Arena Lawn',
    badge: 'Outdoor Track Arena',
    walkHint: 'Open quadrangle between Admin Porch and Academic Building.',
    venues: ['Central Robotic Arena (Near Admin Lawn)'],
    accent: '#38bdf8',
    x: 40,
    y: 195,
    w: 225,
    h: 115,
  },
  {
    id: 'amphitheater-grounds',
    name: 'Main Amphitheater, Theater-2 & Sports Grounds',
    shortLabel: 'Amphitheater & Grounds',
    badge: 'Esports & Drone Zone',
    walkHint: 'Left campus pathway towards Open Amphitheater and College Grounds.',
    venues: [
      'College Main Sports Grounds',
      'Main Amphitheater & Live Streaming Screen',
      'Digital Theater-2',
    ],
    accent: '#f59e0b',
    x: 315,
    y: 195,
    w: 245,
    h: 115,
  },
];

function matchZoneByVenue(venueText?: string | null): string {
  if (!venueText) return CAMPUS_ZONES[0].id;
  const v = venueText.toLowerCase();
  if (v.includes('robot')) return 'robotics-lawn';
  if (v.includes('ground') || v.includes('amphitheater') || v.includes('theater-2')) {
    return 'amphitheater-grounds';
  }
  if (
    v.includes('lab') ||
    v.includes('cad') ||
    v.includes('seminar') ||
    v.includes('a-204') ||
    v.includes('concrete') ||
    v.includes('ece') ||
    v.includes('cse')
  ) {
    return 'academic-cse-ece';
  }
  return 'admin-block';
}

interface CampusVenueModalProps {
  isOpen: boolean;
  onClose: () => void;
  events: FestEvent[];
  initialVenue?: string | null;
  onSelectEvent?: (event: FestEvent) => void;
}

export const CampusVenueModal: React.FC<CampusVenueModalProps> = ({
  isOpen,
  onClose,
  events,
  initialVenue,
  onSelectEvent,
}) => {
  const [zoneOverride, setZoneOverride] = useState<{
    forVenue: string | null | undefined;
    zoneId: string;
  } | null>(null);

  const selectedZoneId =
    zoneOverride && zoneOverride.forVenue === initialVenue
      ? zoneOverride.zoneId
      : matchZoneByVenue(initialVenue);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogA11y(isOpen, dialogRef, onClose);

  const setSelectedZoneId = (zoneId: string) => {
    setZoneOverride({ forVenue: initialVenue, zoneId });
  };

  if (!isOpen) return null;

  const activeZone = CAMPUS_ZONES.find((z) => z.id === selectedZoneId) ?? CAMPUS_ZONES[0];
  const zoneEvents = events.filter((ev) => matchZoneByVenue(ev.venue) === activeZone.id);
  const googleMapsUrl =
    'https://www.google.com/maps/search/?api=1&query=Government+Engineering+College+Sheikhpura+Mehus+Bihar+811105';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="campus-map-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative max-w-4xl w-full bg-[#0b0b11] border border-fuchsia-500/40 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/10 bg-gradient-to-r from-[#050308] via-[#0b0b11] to-[#050308] flex items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-300">
              <Compass className="w-3.5 h-3.5" />
              <span>Interactive GEC Sheikhpura Venue Locator</span>
            </div>
            <h3 id="campus-map-title" className="text-xl sm:text-2xl font-black font-display text-white">
              Campus Fest Zones &amp; Hall Guide
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close campus map"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive SVG Campus Block Schematic */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-3 rounded-2xl bg-[#040308] border border-white/10">
              <svg
                viewBox="0 0 600 355"
                className="w-full h-auto select-none"
                role="img"
                aria-label="Interactive GEC Sheikhpura campus schematic map"
              >
                <defs>
                  <pattern id="campus-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="600" height="355" rx="14" fill="url(#campus-grid)" />

                {/* Central connecting campus walkway */}
                <path
                  d="M 290 25 L 290 330 M 30 175 L 570 175"
                  stroke="rgba(217,70,239,0.22)"
                  strokeWidth="8"
                  strokeDasharray="6 6"
                />

                {/* Main Entry Gate indicator */}
                <rect x="215" y="6" width="150" height="24" rx="8" fill="#1e1b2e" stroke="#d946ef" strokeWidth="1.2" />
                <text x="290" y="22" textAnchor="middle" fill="#f0abfc" fontSize="10" fontWeight="bold" fontFamily="monospace">
                  NH-333A MAIN ENTRY GATE
                </text>

                {CAMPUS_ZONES.map((zone) => {
                  const isActive = zone.id === activeZone.id;
                  return (
                    <g
                      key={zone.id}
                      className="cursor-pointer transition-opacity"
                      onClick={() => setSelectedZoneId(zone.id)}
                    >
                      <rect
                        x={zone.x}
                        y={zone.y}
                        width={zone.w}
                        height={zone.h}
                        rx="16"
                        fill={isActive ? 'rgba(217,70,239,0.16)' : 'rgba(255,255,255,0.04)'}
                        stroke={isActive ? zone.accent : 'rgba(255,255,255,0.15)'}
                        strokeWidth={isActive ? 2.5 : 1.2}
                      />
                      <text
                        x={zone.x + 14}
                        y={zone.y + 28}
                        fill={zone.accent}
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {zone.badge.toUpperCase()}
                      </text>
                      <text
                        x={zone.x + 14}
                        y={zone.y + 52}
                        fill="#ffffff"
                        fontSize="13.5"
                        fontWeight="bold"
                        fontFamily="sans-serif"
                      >
                        {zone.shortLabel}
                      </text>
                      <text
                        x={zone.x + 14}
                        y={zone.y + 78}
                        fill="#94a3b8"
                        fontSize="10"
                        fontFamily="monospace"
                      >
                        {events.filter((e) => matchZoneByVenue(e.venue) === zone.id).length} Active Events
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/10 text-xs font-mono">
              <div className="flex items-start gap-2 text-slate-300">
                <MapPin className="w-4 h-4 text-fuchsia-400 shrink-0 mt-0.5" />
                <span>{FEST_INFO.venue}</span>
              </div>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Selected Zone Directory */}
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {CAMPUS_ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedZoneId(z.id)}
                  className={`px-3 py-2 rounded-xl text-left text-[11px] font-mono border transition-all ${
                    z.id === activeZone.id
                      ? 'bg-fuchsia-500/15 border-fuchsia-400/60 text-white font-bold'
                      : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {z.shortLabel}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-fuchsia-300 font-bold">
                  {activeZone.badge}
                </span>
                <h4 className="text-base font-black font-display text-white mt-0.5">
                  {activeZone.name}
                </h4>
                <p className="text-xs text-slate-400 mt-1">{activeZone.walkHint}</p>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-mono uppercase text-slate-400 block">
                  Halls &amp; Checkpoints Here:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeZone.venues.map((v) => (
                    <span
                      key={v}
                      className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-[11px] font-mono text-slate-200"
                    >
                      {v}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                <span className="text-[10px] font-mono uppercase text-emerald-300 font-bold flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>Scheduled Events in this Zone ({zoneEvents.length})</span>
                </span>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {(zoneEvents.length > 0 ? zoneEvents : FEST_EVENTS.slice(0, 3)).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        onSelectEvent?.(ev);
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl bg-black/45 hover:bg-fuchsia-500/15 border border-white/10 hover:border-fuchsia-400/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-mono">
                        <strong className="text-white truncate">{ev.title}</strong>
                        <span className="text-[10px] text-fuchsia-300 shrink-0">{ev.date}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 block truncate">
                        {ev.time} • {ev.venue}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
