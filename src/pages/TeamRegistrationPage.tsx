import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Users,
  UserPlus,
  Trash2,
  CheckCircle,
  Check,
  Copy,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Printer,
  Share2,
  Sparkles,
  Ticket,
  Award,
} from 'lucide-react';
import { FEST_EVENTS, FEST_INFO, type FestEvent } from '../data/techySheikhpuraData';
import {
  ApiError,
  createTeamRegistration,
  type TeamMember,
  type TeamRegistrationRecord,
} from '../services/api';
import { saveOfflineTeam } from '../services/offlineStorage';
import { DelegateQrSvg } from '../components/techy/DelegateQrSvg';
import { TechyLogo } from '../components/techy/TechyLogo';
import { downloadDigitalCertificate } from '../utils/certificateGenerator';
import {
  buildTeamWhatsAppShareUrl,
  FEST_BRANCH_OPTIONS,
  FEST_YEAR_OPTIONS,
  findDuplicateRosterRoll,
  getEventMaxRosterSize,
} from '../utils/teamHelpers';

export const TeamRegistrationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const paramEvent = searchParams.get('event');
  const validParamEvent = paramEvent && FEST_EVENTS.some((e) => e.id === paramEvent) ? paramEvent : null;
  const [userSelectedEventId, setUserSelectedEventId] = useState<string | null>(null);
  const selectedEventId = userSelectedEventId ?? (validParamEvent || 'hackarena');

  const [teamName, setTeamName] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [notes, setNotes] = useState('');

  // Leader State
  const [leaderName, setLeaderName] = useState('');
  const [leaderRoll, setLeaderRoll] = useState('');
  const [leaderEmail, setLeaderEmail] = useState('');
  const [leaderPhone, setLeaderPhone] = useState('');
  const [branch, setBranch] = useState<string>(FEST_BRANCH_OPTIONS[0]);
  const [year, setYear] = useState<string>(FEST_YEAR_OPTIONS[2]);

  // Dynamic Members State (starts with 1 member row for team events)
  const [members, setMembers] = useState<TeamMember[]>([
    { name: '', rollNo: '', branch: FEST_BRANCH_OPTIONS[0] },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateId, setDuplicateId] = useState<string | null>(null);
  const [confirmedTeam, setConfirmedTeam] = useState<TeamRegistrationRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadingCert, setDownloadingCert] = useState(false);

  const currentEvent: FestEvent =
    FEST_EVENTS.find((e) => e.id === selectedEventId) || FEST_EVENTS[0];
  const maxTotalRoster = getEventMaxRosterSize(currentEvent.teamSize);
  const maxAdditionalMembers = Math.max(0, maxTotalRoster - 1);
  const activeMembers = maxAdditionalMembers === 0 ? [] : members.slice(0, maxAdditionalMembers);

  const handleAddMember = () => {
    if (maxAdditionalMembers === 0) {
      setError(`${currentEvent.title} is a Solo (1-member) event.`);
      return;
    }
    if (activeMembers.length >= maxAdditionalMembers) {
      setError(
        `${currentEvent.title} allows a maximum roster of ${maxTotalRoster} students (1 leader + ${maxAdditionalMembers} teammates).`
      );
      return;
    }
    setError(null);
    setMembers([
      ...activeMembers,
      { name: '', rollNo: '', branch: branch || FEST_BRANCH_OPTIONS[0] },
    ]);
  };

  const handleRemoveMember = (index: number) => {
    setMembers(members.filter((_, idx) => idx !== index));
  };

  const handleMemberChange = (
    index: number,
    field: keyof TeamMember,
    value: string
  ) => {
    const updated = [...members];
    updated[index] = { ...updated[index], [field]: value };
    setMembers(updated);
  };

  const triggerCelebration = () => {
    try {
      confetti({
        particleCount: 120,
        spread: 90,
        origin: { y: 0.6 },
        colors: ['#a855f7', '#ec4899', '#10b981', '#38bdf8', '#ffffff'],
      });
    } catch {
      // Ignore if canvas unavailable
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDuplicateId(null);

    // Validate Leader
    if (
      !teamName.trim() ||
      !leaderName.trim() ||
      !leaderRoll.trim() ||
      !leaderEmail.trim() ||
      !leaderPhone.trim()
    ) {
      setError('Please provide team name and all required leader details.');
      return;
    }

    const cleanPhoneDigits = leaderPhone.replace(/\D/g, '');
    if (cleanPhoneDigits.length < 10) {
      setError('Leader WhatsApp/Phone must contain at least 10 digits.');
      return;
    }

    // Filter valid members up to the selected event's roster cap
    const validMembers: TeamMember[] = activeMembers
      .map((m) => ({
        name: m.name.trim(),
        rollNo: m.rollNo.trim().toUpperCase(),
        branch: m.branch?.trim() || branch,
        phone: m.phone?.trim() || undefined,
      }))
      .filter((m) => m.name.length > 0 && m.rollNo.length > 0);

    const dupRoll = findDuplicateRosterRoll(leaderRoll, validMembers);
    if (dupRoll) {
      setError(`Duplicate roll number '${dupRoll}' found in roster. Each student must have a unique roll number.`);
      return;
    }

    setSubmitting(true);

    try {
      const response = await createTeamRegistration({
        teamName: teamName.trim(),
        eventId: selectedEventId,
        leaderName: leaderName.trim(),
        leaderRoll: leaderRoll.trim().toUpperCase(),
        leaderEmail: leaderEmail.trim().toLowerCase(),
        leaderPhone: leaderPhone.trim(),
        branch,
        year,
        members: validMembers,
        projectTitle: projectTitle.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      setConfirmedTeam(response.teamRegistration);
      saveOfflineTeam(response.teamRegistration);
      triggerCelebration();
    } catch (err) {
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        setError(err.message);
        if (err.existingRegId) {
          setDuplicateId(err.existingRegId);
        }
        return;
      }

      // Offline fallback only when backend server is unreachable
      const offlineTeamId = `TS26-TEAM-${Math.floor(10000 + Math.random() * 90000)}`;
      const offlineTeam: TeamRegistrationRecord = {
        teamId: offlineTeamId,
        teamName: teamName.trim(),
        eventId: selectedEventId,
        eventTitle: FEST_EVENTS.find((e) => e.id === selectedEventId)?.title ?? selectedEventId,
        leaderName: leaderName.trim(),
        leaderRoll: leaderRoll.trim().toUpperCase(),
        leaderEmail: leaderEmail.trim().toLowerCase(),
        leaderPhone: leaderPhone.trim(),
        branch,
        year,
        members: validMembers,
        projectTitle: projectTitle.trim() || null,
        notes: notes.trim() || null,
        status: 'confirmed',
        checkedIn: false,
        checkedInAt: null,
        createdAt: new Date().toISOString(),
      };
      saveOfflineTeam(offlineTeam);
      setConfirmedTeam(offlineTeam);
      triggerCelebration();
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setConfirmedTeam(null);
    setTeamName('');
    setProjectTitle('');
    setNotes('');
    setLeaderName('');
    setLeaderRoll('');
    setLeaderEmail('');
    setLeaderPhone('');
    setMembers([{ name: '', rollNo: '', branch: FEST_BRANCH_OPTIONS[0] }]);
    setError(null);
    setDuplicateId(null);
  };

  return (
    <div className="min-h-screen bg-[#020003] text-white py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="fixed inset-0 cyber-grid-bg opacity-55 pointer-events-none z-0 print:hidden" />
      {/* Background Glow Orbs */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-fuchsia-600/10 blur-[150px] rounded-full pointer-events-none"></div>
      <div className="absolute top-1/3 left-10 w-80 h-80 bg-purple-600/10 blur-[130px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-emerald-600/10 blur-[150px] rounded-full pointer-events-none"></div>

      <div className="max-w-4xl mx-auto relative z-10 space-y-8">
        {/* Navigation Bar Header */}
        <div className="flex items-center justify-between">
          <Link
            to="/#events"
            className="inline-flex items-center gap-2 text-xs font-mono text-slate-300 hover:text-white px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-fuchsia-400" />
            <span>Back to Fest Home</span>
          </Link>

          <Link
            to="/admin"
            className="text-xs font-mono text-slate-400 hover:text-fuchsia-300 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 transition-colors"
          >
            Organizer Desk Console →
          </Link>
        </div>

        {/* Page Banner Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/35 text-emerald-300 font-mono text-xs font-bold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Desk Open • Official Team Registration</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black font-display text-white tracking-tight">
            Register Your <span className="text-gradient-techverse">Squad &amp; Team</span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto font-sans leading-relaxed">
            Register your team for HackArena 24H, Track-O-Bot, AeroStrike Drone Derby, BGMI Esports, or any intra-college flagship event. Your squad details are instantly recorded in the SQLite Desk database.
          </p>
        </div>

        {confirmedTeam ? (
          /* Confirmation Pass Card */
          <div className="p-6 sm:p-10 rounded-3xl bg-[#0b0b11] border border-emerald-500/40 shadow-2xl space-y-6">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                <CheckCircle className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-bold font-display text-white">
                Team Registration Confirmed!
              </h2>
              <p className="text-xs font-mono text-emerald-300">
                Team ID: <strong className="text-white text-sm">{confirmedTeam.teamId}</strong> • Stored in Live SQLite Desk
              </p>
            </div>

            {/* 100% Free Pass Granted Highlight Card */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-[#061510] to-emerald-500/10 border-2 border-emerald-400/40 shadow-[0_0_30px_rgba(16,185,129,0.15)] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300 shrink-0 shadow-lg">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="space-y-0.5 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono font-black uppercase tracking-wider">
                      ₹0 NO PAYMENT REQUIRED
                    </span>
                    <span className="text-xs font-mono text-emerald-400 font-bold">ALL-ACCESS PASS: ACTIVE ✓</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold font-display text-white">
                    Official Squad Pass Included (Bilkul Free)
                  </h3>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    Aapke sabhi <strong>{confirmedTeam.members.length + 1} squad members</strong> ke liye fest access <strong>100% FREE</strong> hai. Kisi bhi member ko alag se pass lene ya payment karne ki bilkul zaroorat nahi hai. Gate par bas ye QR code aur college ID dikhayein!
                  </p>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(confirmedTeam.teamId);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-mono text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-sm active:scale-95"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-300" />}
                  <span>{copied ? 'Copied ID!' : 'Copy Team ID'}</span>
                </button>
              </div>
            </div>

            {/* Official Holographic Team Pass Card */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-[#050308] via-[#0d0714] to-[#050308] border border-fuchsia-500/35 space-y-5 shadow-inner">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <TechyLogo size={42} glow={true} />
                  <div>
                    <span className="text-[10px] font-mono uppercase text-emerald-400 tracking-wider block font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {FEST_INFO.name} Free Delegate Squad Pass
                    </span>
                    <strong className="text-lg font-bold font-display text-white">
                      {confirmedTeam.teamName}
                    </strong>
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-white border border-white/20">
                  <DelegateQrSvg
                    seedText={confirmedTeam.teamId}
                    verifyId={confirmedTeam.teamId}
                    label={`Team Pass QR: ${confirmedTeam.teamId}`}
                    className="w-16 h-16"
                  />
                </div>
              </div>

              {/* Event & Logistics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                <div className="p-3 rounded-xl bg-[#020003]/80 border border-white/10">
                  <span className="text-[10px] text-slate-400 uppercase block">Event Track</span>
                  <strong className="text-fuchsia-300 font-bold block">{confirmedTeam.eventTitle}</strong>
                </div>

                <div className="p-3 rounded-xl bg-[#020003]/80 border border-white/10">
                  <span className="text-[10px] text-slate-400 uppercase block">Team Leader</span>
                  <strong className="text-white font-bold block">{confirmedTeam.leaderName}</strong>
                  <span className="text-[11px] text-slate-400">{confirmedTeam.leaderRoll}</span>
                </div>

                <div className="p-3 rounded-xl bg-[#020003]/80 border border-white/10">
                  <span className="text-[10px] text-slate-400 uppercase block">Total Roster</span>
                  <strong className="text-emerald-400 font-bold block">
                    {confirmedTeam.members.length + 1} Squad Members
                  </strong>
                  <span className="text-[11px] text-emerald-300 font-bold">100% Free Pass Granted</span>
                </div>
              </div>

              {/* Members Roster */}
              <div className="space-y-2">
                <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block">
                  Registered Squad Members (Free Passes Active):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-lg bg-fuchsia-500/10 border border-fuchsia-500/30 flex items-center justify-between">
                    <div>
                      <strong className="text-white block">{confirmedTeam.leaderName} (Leader)</strong>
                      <span className="text-[10px] text-slate-400">{confirmedTeam.leaderRoll} • {confirmedTeam.branch}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-fuchsia-500/20 text-fuchsia-300 font-bold">
                      Leader Pass ✓
                    </span>
                  </div>

                  {confirmedTeam.members.map((m, idx) => (
                    <div
                      key={`${m.rollNo}-${idx}`}
                      className="p-2.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between"
                    >
                      <div>
                        <strong className="text-white block">{m.name}</strong>
                        <span className="text-[10px] text-slate-400">
                          {m.rollNo} • {m.branch || confirmedTeam.branch}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                        Member #{idx + 2} ✓
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {confirmedTeam.projectTitle && (
                <div className="p-3 rounded-xl bg-black/60 border border-white/10 text-xs font-mono">
                  <span className="text-[10px] text-slate-400 uppercase block">Project / Submission Title</span>
                  <span className="text-white font-semibold">{confirmedTeam.projectTitle}</span>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-xs print:hidden">
              <a
                href={buildTeamWhatsAppShareUrl(confirmedTeam)}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-emerald-200 font-bold inline-flex items-center gap-2 transition-colors"
              >
                <Share2 className="w-4 h-4 text-emerald-400" />
                <span>Share on WhatsApp</span>
              </a>

              <button
                type="button"
                disabled={downloadingCert}
                onClick={async () => {
                  setDownloadingCert(true);
                  try {
                    await downloadDigitalCertificate({
                      id: confirmedTeam.teamId,
                      recipientName: `${confirmedTeam.leaderName} (${confirmedTeam.teamName})`,
                      rollNo: confirmedTeam.leaderRoll,
                      branch: confirmedTeam.branch,
                      eventOrPassTitle: confirmedTeam.eventTitle,
                      subtitle: confirmedTeam.projectTitle || `Verified Squad (${confirmedTeam.members.length + 1} Members)`,
                      isTeam: true,
                    });
                  } finally {
                    setDownloadingCert(false);
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-400/45 text-fuchsia-200 font-bold inline-flex items-center gap-2 transition-colors"
              >
                {downloadingCert ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4 text-fuchsia-400" />}
                <span>Squad E-Certificate</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold inline-flex items-center gap-2 transition-colors shadow-sm"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save Pass</span>
              </button>

              <Link
                to={`/verify?q=${encodeURIComponent(confirmedTeam.teamId)}`}
                className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-bold inline-flex items-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Verify Squad Online</span>
              </Link>

              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-purple-600 text-white font-bold inline-flex items-center gap-2 transition-transform hover:scale-105 shadow-glow-fuchsia"
              >
                <Sparkles className="w-4 h-4" />
                <span>Register Another Team</span>
              </button>

              <Link
                to="/"
                className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white font-bold inline-flex items-center gap-2 transition-colors"
              >
                <ArrowLeft className="w-4 h-4 text-fuchsia-400" />
                <span>Fest Home</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Team Registration Form */
          <div className="space-y-6">
            {/* Free Squad Registration Notice Banner */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-[#070512] to-fuchsia-950/30 border border-emerald-500/35 shadow-[0_0_25px_rgba(16,185,129,0.1)] flex items-start gap-3.5">
              <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 shrink-0 mt-0.5">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-white text-xs font-mono uppercase tracking-wider">
                    100% Free Squad Registration • Zero Pass Payment Needed
                  </strong>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35">
                    ₹0 FREE ACCESS
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-sans leading-relaxed">
                  Team register karne ke baad kisi bhi squad member ko alag se pass lene ya payment karne ki bilkul zaroorat nahi hai. Sabhi 14+ events, tech labs, aur arenas me entry <strong>100% FREE</strong> hai. Registration confirm hote hi sabhi members ka <strong>Official Digital Pass &amp; Gate QR</strong> generate ho jayega.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="hud-corners rounded-3xl bg-[#07060e]/95 border border-fuchsia-500/35 hover:border-fuchsia-400/50 p-6 sm:p-10 shadow-[0_0_50px_rgba(217,70,239,0.12)] space-y-8 backdrop-blur-2xl transition-all"
            >
              {error && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 font-mono text-xs flex items-start gap-3"
                >
                  <ShieldAlert className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
                  <div className="space-y-1">
                    <strong className="block font-bold">Registration Alert</strong>
                    <p>{error}</p>
                    {duplicateId && (
                      <span className="block text-[11px] text-amber-300">
                        Existing Registration ID: <strong>{duplicateId}</strong>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Section 1: Event Selection & Team Identity */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                  <Ticket className="w-4 h-4 text-fuchsia-400" />
                  <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-fuchsia-300">
                    Step 1: Event &amp; Team Details
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                  <div>
                    <label htmlFor="team-event" className="block text-slate-300 mb-1.5 font-medium">
                      Choose Fest Event <span className="text-rose-400">*</span>
                    </label>
                    <select
                      id="team-event"
                      value={selectedEventId}
                      onChange={(e) => setUserSelectedEventId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-white focus:border-fuchsia-400 focus:outline-none font-mono"
                    >
                      {FEST_EVENTS.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title} ({ev.category}) — {ev.teamSize}
                        </option>
                      ))}
                    </select>
                    <div className="mt-1.5 flex items-center gap-3 text-[11px] font-mono text-slate-400">
                      <span>Team: <strong className="text-fuchsia-300">{currentEvent.teamSize}</strong></span>
                      <span>Entry Fee: <strong className="text-emerald-300 font-bold bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/35">100% FREE (₹0)</strong></span>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="team-name" className="block text-slate-300 mb-1.5 font-medium">
                      Team / Squad Name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="team-name"
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="e.g. CyberKnights, Squad Alpha, RoboRiders"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-white focus:border-fuchsia-400 focus:outline-none font-mono"
                  />
                  <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                    Give your team a unique name for scoreboards and desk logs.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                <div>
                  <label htmlFor="project-title" className="block text-slate-300 mb-1.5 font-medium">
                    Project / Problem Idea (Optional)
                  </label>
                  <input
                    id="project-title"
                    type="text"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    placeholder="e.g. Smart IoT Grid, Autonomous Obstacle Rover"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-white focus:border-fuchsia-400 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="team-notes" className="block text-slate-300 mb-1.5 font-medium">
                    Special Equipment / Desk Notes (Optional)
                  </label>
                  <input
                    id="team-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. 2 power extension sockets required, BGMI In-Game IDs"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-white focus:border-fuchsia-400 focus:outline-none font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Team Leader Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-emerald-300">
                  Step 2: Team Leader Information
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                <div>
                  <label htmlFor="leader-name" className="block text-slate-300 mb-1.5 font-medium">
                    Leader Full Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="leader-name"
                    type="text"
                    required
                    value={leaderName}
                    onChange={(e) => setLeaderName(e.target.value)}
                    placeholder="e.g. Aryan Raj"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-white focus:border-emerald-400 focus:outline-none font-sans"
                  />
                </div>

                <div>
                  <label htmlFor="leader-roll" className="block text-slate-300 mb-1.5 font-medium">
                    Leader College Roll No. <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="leader-roll"
                    type="text"
                    required
                    value={leaderRoll}
                    onChange={(e) => setLeaderRoll(e.target.value)}
                    placeholder="e.g. 23105147012"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-white focus:border-emerald-400 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                <div>
                  <label htmlFor="leader-email" className="block text-slate-300 mb-1.5 font-medium">
                    Leader Email Address <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="leader-email"
                    type="email"
                    required
                    value={leaderEmail}
                    onChange={(e) => setLeaderEmail(e.target.value)}
                    placeholder="student@gecsheikhpura.ac.in"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-white focus:border-emerald-400 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="leader-phone" className="block text-slate-300 mb-1.5 font-medium">
                    WhatsApp / Mobile Number <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="leader-phone"
                    type="tel"
                    required
                    value={leaderPhone}
                    onChange={(e) => setLeaderPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-white focus:border-emerald-400 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                <div>
                  <label htmlFor="leader-branch" className="block text-slate-300 mb-1.5 font-medium">
                    Department / Branch <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="leader-branch"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-white focus:border-emerald-400 focus:outline-none font-mono"
                  >
                    {FEST_BRANCH_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="leader-year" className="block text-slate-300 mb-1.5 font-medium">
                    Current Academic Year <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="leader-year"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-white focus:border-emerald-400 focus:outline-none font-mono"
                  >
                    {FEST_YEAR_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 3: Additional Team Members */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-sky-400" />
                  <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-sky-300">
                    Step 3: Team Members Roster ({activeMembers.length}/{maxAdditionalMembers} added)
                  </h2>
                </div>

                {maxAdditionalMembers > 0 && (
                  <button
                    type="button"
                    onClick={handleAddMember}
                    disabled={activeMembers.length >= maxAdditionalMembers}
                    className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-50 border border-sky-400/35 text-sky-300 font-mono text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Member</span>
                  </button>
                )}
              </div>

              <p className="text-[11px] text-slate-400 font-mono">
                {maxAdditionalMembers === 0
                  ? `${currentEvent.title} is an individual (Solo) event — no extra teammates required.`
                  : `Add up to ${maxAdditionalMembers} additional teammates for ${currentEvent.title} (${currentEvent.teamSize}).`}
              </p>

              {activeMembers.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#050308] border border-white/10 text-center font-mono text-xs text-slate-400">
                  {maxAdditionalMembers === 0
                    ? 'Individual participation: Only Team Leader details are needed.'
                    : 'No additional members added yet. Click "Add Member" above to include your teammates.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {activeMembers.map((member, index) => (
                    <div
                      key={`member-row-${index}`}
                      className="p-4 rounded-2xl bg-[#050308] border border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] text-slate-300 mb-1 font-medium font-sans">
                          Member #{index + 2} Full Name
                        </label>
                        <input
                          type="text"
                          value={member.name}
                          onChange={(e) => handleMemberChange(index, 'name', e.target.value)}
                          placeholder="e.g. Rohan Gupta"
                          className="w-full px-3 py-2 rounded-xl bg-[#020003] border border-white/15 text-white text-xs focus:border-sky-400 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-slate-300 mb-1 font-medium font-sans">
                          Roll No.
                        </label>
                        <input
                          type="text"
                          value={member.rollNo}
                          onChange={(e) => handleMemberChange(index, 'rollNo', e.target.value)}
                          placeholder="e.g. 23105147018"
                          className="w-full px-3 py-2 rounded-xl bg-[#020003] border border-white/15 text-white text-xs font-mono focus:border-sky-400 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block text-[11px] text-slate-300 mb-1 font-medium font-sans">
                          Branch
                        </label>
                        <select
                          value={member.branch || branch}
                          onChange={(e) => handleMemberChange(index, 'branch', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#020003] border border-white/15 text-white text-xs font-mono focus:border-sky-400 focus:outline-none"
                        >
                          {FEST_BRANCH_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(index)}
                          aria-label={`Remove member ${index + 2}`}
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit Action Button */}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-xs font-mono text-slate-400">
                Squad size: <strong className="text-white">{activeMembers.filter((m) => m.name.trim() && m.rollNo.trim()).length + 1} students</strong> recorded under{' '}
                <strong className="text-fuchsia-300">{currentEvent.title}</strong>
              </span>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-purple-600 text-white font-bold font-mono text-xs uppercase tracking-wider hover:opacity-95 disabled:opacity-60 shadow-glow-fuchsia inline-flex items-center justify-center gap-2 transition-all hover:scale-105"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving to SQLite Desk...</span>
                  </>
                ) : (
                  <>
                    <Users className="w-4 h-4" />
                    <span>Confirm &amp; Register Squad</span>
                  </>
                )}
              </button>
            </div>
          </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeamRegistrationPage;
