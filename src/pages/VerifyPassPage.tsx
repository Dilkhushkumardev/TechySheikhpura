import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquarePlus,
  Printer,
  Search,
  ShieldCheck,
  ShieldX,
  Star,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import { FEST_EVENTS, FEST_INFO, FEST_RESULTS, type FestEvent } from '../data/techySheikhpuraData';
import {
  ApiError,
  fetchFestBundle,
  submitEventFeedback,
  verifyRegistrations,
  verifyTeamRegistrations,
  type EventResultRecord,
  type FeedbackSummaryRecord,
  type RegistrationRecord,
  type TeamRegistrationRecord,
  type VerifySignatureStatus,
} from '../services/api';
import { DelegateQrSvg } from '../components/techy/DelegateQrSvg';
import type { BookedPassData } from '../components/techy/PassBookingModal';
import {
  getOfflineFeedbackSummary,
  getOfflineRegistrations,
  getOfflineTeams,
  submitOfflineFeedback,
} from '../services/offlineStorage';
import { downloadDigitalCertificate } from '../utils/certificateGenerator';

function loadRecentLocalIds(): string[] {
  const ids: string[] = [];
  try {
    const rawPasses = localStorage.getItem('techy_sheikhpura_passes');
    if (rawPasses) {
      const parsed: unknown = JSON.parse(rawPasses);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof (item as BookedPassData).regId === 'string') {
            ids.push((item as BookedPassData).regId);
          }
        }
      }
    }
    const rawTeams = localStorage.getItem('techy_sheikhpura_teams');
    if (rawTeams) {
      const parsedTeams: unknown = JSON.parse(rawTeams);
      if (Array.isArray(parsedTeams)) {
        for (const t of parsedTeams) {
          if (t && typeof (t as TeamRegistrationRecord).teamId === 'string') {
            ids.push((t as TeamRegistrationRecord).teamId);
          }
        }
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return Array.from(new Set(ids)).slice(0, 5);
}

function searchOfflineAll(clean: string): {
  passes: RegistrationRecord[];
  teams: TeamRegistrationRecord[];
} {
  const q = clean.toLowerCase();
  const offlinePasses = getOfflineRegistrations().filter(
    (p) =>
      p.regId.toLowerCase() === q ||
      p.rollNo.toLowerCase() === q ||
      p.email.toLowerCase() === q ||
      p.fullName.toLowerCase().includes(q)
  );
  const offlineTeams = getOfflineTeams().filter(
    (t) =>
      t.teamId.toLowerCase() === q ||
      t.leaderRoll.toLowerCase() === q ||
      t.leaderEmail.toLowerCase() === q ||
      t.teamName.toLowerCase().includes(q) ||
      t.members.some((m) => m.rollNo.toLowerCase() === q)
  );
  return { passes: offlinePasses, teams: offlineTeams };
}

export const VerifyPassPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialSig = searchParams.get('sig') || '';

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(() => initialQuery.trim().length >= 2);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<RegistrationRecord[] | null>(null);
  const [teamResults, setTeamResults] = useState<TeamRegistrationRecord[] | null>(null);
  const [signatureStatus, setSignatureStatus] = useState<VerifySignatureStatus | null>(null);
  const [downloadingCertId, setDownloadingCertId] = useState<string | null>(null);
  const [recentIds] = useState<string[]>(() => loadRecentLocalIds());

  // Published winner results + event catalog for Gold certificate auto-upgrade & feedback form
  const [publishedResults, setPublishedResults] = useState<EventResultRecord[]>(() =>
    FEST_RESULTS.map((r) => ({
      ...r,
      branch: 'CSE',
      rollNo: null,
      prize: 'Official Winner',
      announcedAt: '',
    }))
  );
  const [eventsCatalog, setEventsCatalog] = useState<FestEvent[]>(FEST_EVENTS);
  const [ratingSummary, setRatingSummary] = useState<FeedbackSummaryRecord[]>(() =>
    getOfflineFeedbackSummary()
  );

  // Student 5-star feedback form state (tracks user edits separately from auto-prefill)
  const [fbEventOverride, setFbEventOverride] = useState<string | null>(null);
  const [fbNameOverride, setFbNameOverride] = useState<string | null>(null);
  const [fbRollOverride, setFbRollOverride] = useState<string | null>(null);
  const [fbRating, setFbRating] = useState<number>(5);
  const [fbReview, setFbReview] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbMessage, setFbMessage] = useState<string | null>(null);
  const [fbError, setFbError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchFestBundle()
      .then((bundle) => {
        if (!active) return;
        if (bundle.results?.length) setPublishedResults(bundle.results);
        if (bundle.events?.length) setEventsCatalog(bundle.events);
        if (bundle.feedbackSummary?.length) setRatingSummary(bundle.feedbackSummary);
      })
      .catch(() => {
        // Offline / static demo mode already uses fallback state
      });
    return () => {
      active = false;
    };
  }, []);

  const runSearch = useCallback(async (term: string, sig?: string) => {
    const clean = term.trim();
    if (clean.length < 2) {
      setError('Enter a Pass ID (TS26-GECS-...), Team ID (TS26-TEAM-...), Roll No, or Email.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const [passOutcome, teamOutcome] = await Promise.allSettled([
        verifyRegistrations(clean, sig),
        verifyTeamRegistrations(clean),
      ]);

      const passOk = passOutcome.status === 'fulfilled';
      const teamOk = teamOutcome.status === 'fulfilled';

      if (passOk || teamOk) {
        const fetchedPasses = passOk ? passOutcome.value.registrations : [];
        const fetchedTeams = teamOk ? teamOutcome.value.teams : [];
        setResults(fetchedPasses);
        setTeamResults(fetchedTeams);
        setSignatureStatus(passOk ? (passOutcome.value.signatureStatus ?? null) : null);
      } else {
        const offline = searchOfflineAll(clean);
        if (offline.passes.length > 0 || offline.teams.length > 0) {
          setResults(offline.passes);
          setTeamResults(offline.teams);
          setSignatureStatus(offline.passes.length > 0 ? 'unchecked' : null);
        } else {
          const reason = passOutcome.reason;
          setError(
            reason instanceof ApiError
              ? reason.message
              : 'No pass or team found matching query. Verify your ID or roll number.'
          );
          setResults(null);
          setTeamResults(null);
          setSignatureStatus(null);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const clean = initialQuery.trim();
    if (clean.length < 2) return;
    let cancelled = false;

    Promise.allSettled([
      verifyRegistrations(clean, initialSig || undefined),
      verifyTeamRegistrations(clean),
    ])
      .then(([passOutcome, teamOutcome]) => {
        if (cancelled) return;
        const passOk = passOutcome.status === 'fulfilled';
        const teamOk = teamOutcome.status === 'fulfilled';

        if (passOk || teamOk) {
          setError(null);
          setResults(passOk ? passOutcome.value.registrations : []);
          setTeamResults(teamOk ? teamOutcome.value.teams : []);
          setSignatureStatus(passOk ? (passOutcome.value.signatureStatus ?? null) : null);
        } else {
          const offline = searchOfflineAll(clean);
          if (offline.passes.length > 0 || offline.teams.length > 0) {
            setError(null);
            setResults(offline.passes);
            setTeamResults(offline.teams);
            setSignatureStatus(offline.passes.length > 0 ? 'unchecked' : null);
          } else {
            const reason = passOutcome.reason;
            setError(
              reason instanceof ApiError
                ? reason.message
                : 'No pass or team found matching query. Verify your ID or roll number.'
            );
            setResults(null);
            setTeamResults(null);
            setSignatureStatus(null);
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialQuery, initialSig]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    setSearchParams(clean ? { q: clean } : {});
    void runSearch(clean);
  };

  const handleDownloadCertificate = async (payload: Parameters<typeof downloadDigitalCertificate>[0]) => {
    setDownloadingCertId(payload.id);
    try {
      await downloadDigitalCertificate(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate certificate image.');
    } finally {
      setDownloadingCertId(null);
    }
  };

  const hasAnyMatches = (results && results.length > 0) || (teamResults && teamResults.length > 0);
  const searchedAndEmpty = results !== null && teamResults !== null && results.length === 0 && teamResults.length === 0;

  const findWinnerForRegistration = (reg: RegistrationRecord): EventResultRecord | undefined => {
    const roll = reg.rollNo.trim().toUpperCase();
    const name = reg.fullName.trim().toLowerCase();
    const team = reg.teamName?.trim().toLowerCase();
    return publishedResults.find((res) => {
      if (reg.eventId && res.eventId !== reg.eventId) return false;
      const rollMatch = Boolean(res.rollNo && res.rollNo.trim().toUpperCase() === roll);
      const nameMatch = res.winnerName.trim().toLowerCase() === name;
      const teamMatch = Boolean(team && res.teamName && res.teamName.trim().toLowerCase() === team);
      return rollMatch || nameMatch || teamMatch;
    });
  };

  const findWinnerForTeam = (team: TeamRegistrationRecord): EventResultRecord | undefined => {
    const tName = team.teamName.trim().toLowerCase();
    const leaderRoll = team.leaderRoll.trim().toUpperCase();
    const memberRolls = new Set([leaderRoll, ...team.members.map((m) => m.rollNo.trim().toUpperCase())]);
    return publishedResults.find((res) => {
      if (res.eventId !== team.eventId) return false;
      const teamMatch = Boolean(res.teamName && res.teamName.trim().toLowerCase() === tName);
      const rollMatch = Boolean(res.rollNo && memberRolls.has(res.rollNo.trim().toUpperCase()));
      return teamMatch || rollMatch;
    });
  };

  const fbEventId =
    fbEventOverride ??
    results?.[0]?.eventId ??
    teamResults?.[0]?.eventId ??
    eventsCatalog[0]?.id ??
    'hackarena';
  const fbName = fbNameOverride ?? results?.[0]?.fullName ?? teamResults?.[0]?.leaderName ?? '';
  const fbRollNo = fbRollOverride ?? results?.[0]?.rollNo ?? teamResults?.[0]?.leaderRoll ?? '';

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFbError(null);
    setFbMessage(null);
    if (fbName.trim().length < 2) {
      setFbError('Enter your name (at least 2 characters).');
      return;
    }
    if (fbReview.trim().length < 5) {
      setFbError('Please write a short review (at least 5 characters).');
      return;
    }
    setFbSubmitting(true);
    try {
      const payload = {
        eventId: fbEventId,
        studentName: fbName.trim(),
        rollNo: fbRollNo.trim() || undefined,
        rating: fbRating,
        reviewText: fbReview.trim(),
      };
      try {
        const res = await submitEventFeedback(payload);
        setRatingSummary(res.summary);
      } catch (err) {
        if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
          throw err;
        }
        const off = submitOfflineFeedback(payload);
        setRatingSummary(off.summary);
      }
      setFbMessage(`Thanks ${fbName.trim()}! Your ${fbRating}-star review was recorded.`);
      setFbReview('');
    } catch (err) {
      setFbError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setFbSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020003] text-slate-100 px-4 sm:px-6 lg:px-8 py-10 relative overflow-hidden">
      <div className="fixed inset-0 cyber-grid-bg opacity-65 pointer-events-none print:hidden" />
      <div className="fixed inset-0 pointer-events-none print:hidden">
        <div className="absolute top-0 left-1/4 w-[420px] h-[420px] rounded-full bg-fuchsia-600/10 blur-[140px]" />
        <div className="absolute bottom-0 right-1/4 w-[360px] h-[360px] rounded-full bg-purple-600/10 blur-[140px]" />
      </div>

      <div className="max-w-4xl mx-auto relative z-10 space-y-8">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5 print:hidden">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-slate-300 hover:text-white px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-fuchsia-400" />
            <span>Back to {FEST_INFO.shortName}</span>
          </Link>

          <Link
            to="/admin"
            className="inline-flex items-center gap-2 text-xs font-mono font-bold text-fuchsia-300 hover:text-white px-3.5 py-2 rounded-xl bg-fuchsia-500/10 border border-fuchsia-400/30 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Organizer Desk Console</span>
          </Link>
        </div>

        {/* Title & Lookup Form */}
        <div className="space-y-4 text-center print:hidden">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] font-bold uppercase tracking-wider">
            <Ticket className="w-3.5 h-3.5" />
            <span>Delegate Pass, Squad &amp; E-Certificate Verification</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black font-display text-white">
            Verify Pass &amp; <span className="text-gradient-techverse">Certificate</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Verify your free QR delegate pass, squad registration, gate check-in status, and download your official digital E-Certificate.
          </p>

          <form onSubmit={handleSubmit} className="max-w-2xl mx-auto pt-2 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. TS26-GECS-..., TS26-TEAM-..., Roll No, or Team Name"
                aria-label="Enter Pass ID, Team ID, Roll Number, or Name"
                className="w-full min-h-[48px] pl-11 pr-4 py-3.5 rounded-2xl bg-[#0b0b11] border border-white/15 text-sm text-white font-mono placeholder:text-slate-400 focus:border-fuchsia-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[48px] px-6 py-3.5 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-purple-600 text-white font-bold text-xs font-mono uppercase tracking-wider hover:opacity-95 disabled:opacity-60 shadow-glow-fuchsia flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>Verify Now</span>
            </button>
          </form>

          {recentIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-mono">
              <span className="text-slate-400">Saved on this device:</span>
              {recentIds.map((itemId) => (
                <button
                  key={itemId}
                  type="button"
                  onClick={() => {
                    setQuery(itemId);
                    setSearchParams({ q: itemId });
                  }}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-white/5 hover:bg-fuchsia-500/20 border border-white/10 text-fuchsia-300 transition-colors"
                >
                  {itemId}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-mono text-center"
          >
            {error}
          </div>
        )}

        {/* Empty Result */}
        {searchedAndEmpty && (
          <div className="p-8 rounded-3xl bg-[#0b0b11]/85 border border-white/10 text-center space-y-2">
            <ShieldX className="w-10 h-10 text-rose-400 mx-auto" />
            <h2 className="text-lg font-bold font-heading text-white">No Matching Pass or Squad Found</h2>
            <p className="text-xs text-slate-400 font-mono">
              Double-check your Pass ID (`TS26-GECS-...`), Team ID (`TS26-TEAM-...`), Roll Number, or Email address.
            </p>
          </div>
        )}

        {/* Verified Cards */}
        {hasAnyMatches && (
          <div className="space-y-6">
            {signatureStatus === 'valid' && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-mono flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Cryptographic HMAC-SHA256 Pass Seal Verified Authentically</span>
              </div>
            )}
            {signatureStatus === 'invalid' && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-mono flex items-center justify-center gap-2"
              >
                <ShieldX className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Invalid QR signature parameter (?sig=): seal does not match backend HMAC record</span>
              </div>
            )}

            {/* Individual Delegate Passes */}
            {results && results.map((reg) => {
              const winnerMatch = findWinnerForRegistration(reg);
              return (
              <div
                key={reg.regId}
                className={`p-6 sm:p-8 rounded-3xl shadow-2xl space-y-5 border-2 ${
                  winnerMatch
                    ? 'bg-gradient-to-br from-[#1b1203] via-[#120902] to-[#020003] border-amber-400/60'
                    : 'bg-gradient-to-br from-[#0b0b11] via-[#1a0b24] to-[#020003] border-fuchsia-500/45'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-300 text-[10px] font-mono font-bold uppercase tracking-wider">
                        {reg.regId}
                      </span>
                      {reg.verifyCode && (
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-400/35 text-purple-200 text-[10px] font-mono font-bold uppercase">
                          Seal: {reg.verifyCode}
                        </span>
                      )}
                      {reg.checkedIn ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold uppercase">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Checked In At Gate</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-mono font-bold uppercase">
                          <Clock className="w-3 h-3" />
                          <span>Active Free Pass • Pending Gate Check-In</span>
                        </span>
                      )}
                    </div>
                    <h2 className="text-2xl font-black font-display text-white">{reg.passName}</h2>
                    <p className="text-xs font-mono text-emerald-400 font-bold">
                      {reg.price === 0 ? '100% Free Entry (₹0)' : `₹${reg.price}`} • Booked {reg.bookedAt}
                    </p>
                  </div>

                  <div className="p-2 rounded-2xl bg-white shadow-xl">
                    <DelegateQrSvg
                      seedText={reg.regId}
                      verifyId={reg.regId}
                      verifySig={reg.verifyCode}
                      label={`QR Badge for ${reg.regId}`}
                      className="w-20 h-20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Participant Name</span>
                    <strong className="text-white text-sm">{reg.fullName}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Roll Number</span>
                    <strong className="text-fuchsia-300 text-sm">{reg.rollNo}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Branch &amp; Year</span>
                    <span className="text-slate-200">{reg.branch} ({reg.year})</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Email</span>
                    <span className="text-slate-200 break-all">{reg.email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Phone</span>
                    <span className="text-slate-200">{reg.phone}</span>
                  </div>
                  {(reg.eventTitle || reg.teamName) && (
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase block">Track / Team</span>
                      <span className="text-fuchsia-200">
                        {[reg.eventTitle, reg.teamName ? `Team: ${reg.teamName}` : null]
                          .filter(Boolean)
                          .join(' • ')}
                      </span>
                    </div>
                  )}
                </div>

                {winnerMatch && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs font-mono text-amber-200">
                      <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                      <div>
                        <strong className="text-amber-300 block uppercase tracking-wide">
                          Gold Winner Edition Unlocked • {winnerMatch.position}
                        </strong>
                        <span className="text-[11px] text-amber-100/80">
                          {winnerMatch.eventTitle} — Award: {winnerMatch.prize}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-mono text-slate-400">
                    Valid Dates: {FEST_INFO.dates} • {FEST_INFO.shortCollegeName}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <button
                      type="button"
                      disabled={downloadingCertId === reg.regId}
                      onClick={() =>
                        void handleDownloadCertificate({
                          id: reg.regId,
                          recipientName: reg.fullName,
                          rollNo: reg.rollNo,
                          branch: reg.branch,
                          eventOrPassTitle: winnerMatch
                            ? winnerMatch.eventTitle
                            : reg.eventTitle
                              ? `${reg.eventTitle} (${reg.passName})`
                              : reg.passName,
                          subtitle: reg.teamName ? `Squad: ${reg.teamName}` : undefined,
                          verifySig: reg.verifyCode,
                          isTeam: false,
                          winnerPosition: winnerMatch?.position,
                          winnerPrize: winnerMatch?.prize,
                        })
                      }
                      className={`px-4 py-2 rounded-xl hover:opacity-95 text-xs font-mono font-bold text-white inline-flex items-center gap-1.5 shadow-sm transition-all ${
                        winnerMatch
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-black'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-600'
                      }`}
                    >
                      {downloadingCertId === reg.regId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : winnerMatch ? (
                        <Trophy className="w-3.5 h-3.5" />
                      ) : (
                        <Award className="w-3.5 h-3.5" />
                      )}
                      <span>{winnerMatch ? 'Download Gold Winner Certificate' : 'Download E-Certificate'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-mono font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Pass</span>
                    </button>
                  </div>
                </div>
              </div>
              );
            })}

            {/* Verified Squad / Team Registrations */}
            {teamResults && teamResults.map((team) => {
              const teamWinner = findWinnerForTeam(team);
              return (
              <div
                key={team.teamId}
                className={`p-6 sm:p-8 rounded-3xl shadow-2xl space-y-5 border-2 ${
                  teamWinner
                    ? 'bg-gradient-to-br from-[#1b1203] via-[#120902] to-[#020003] border-amber-400/60'
                    : 'bg-gradient-to-br from-[#061411] via-[#0d0718] to-[#020003] border-emerald-500/45'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold uppercase tracking-wider inline-flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        <span>{team.teamId}</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-200 text-[10px] font-mono font-bold uppercase">
                        100% Free Squad Pass
                      </span>
                      {team.checkedIn ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold uppercase">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Squad Checked In</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-mono font-bold uppercase">
                          <Clock className="w-3 h-3" />
                          <span>Confirmed • Pending Gate Check-In</span>
                        </span>
                      )}
                    </div>
                    <h2 className="text-2xl font-black font-display text-white">{team.teamName}</h2>
                    <p className="text-xs font-mono text-fuchsia-300 font-bold">
                      Event: {team.eventTitle} • {team.members.length + 1} Members
                    </p>
                  </div>

                  <div className="p-2 rounded-2xl bg-white shadow-xl">
                    <DelegateQrSvg
                      seedText={team.teamId}
                      verifyId={team.teamId}
                      label={`Squad QR Badge for ${team.teamId}`}
                      className="w-20 h-20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Squad Leader</span>
                    <strong className="text-white text-sm">{team.leaderName}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Leader Roll No</span>
                    <strong className="text-emerald-300 text-sm">{team.leaderRoll}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Branch &amp; Year</span>
                    <span className="text-slate-200">{team.branch} ({team.year})</span>
                  </div>
                  {team.projectTitle && (
                    <div className="sm:col-span-2 lg:col-span-3">
                      <span className="text-[10px] text-slate-400 uppercase block">Project / Squad Brief</span>
                      <span className="text-fuchsia-200">{team.projectTitle}</span>
                    </div>
                  )}
                </div>

                {team.members.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                      Squad Roster ({team.members.length + 1} Verified Students):
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                      {team.members.map((m, idx) => (
                        <div
                          key={`${m.rollNo}-${idx}`}
                          className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between"
                        >
                          <div>
                            <strong className="text-white block">{m.name}</strong>
                            <span className="text-[10px] text-slate-400">
                              {m.rollNo} • {m.branch || team.branch}
                            </span>
                          </div>
                          <span className="text-[10px] text-emerald-300 font-bold">Member #{idx + 2}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {teamWinner && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex flex-wrap items-center gap-2.5 text-xs font-mono text-amber-200">
                    <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <strong className="text-amber-300 block uppercase tracking-wide">
                        Squad Gold Winner Edition • {teamWinner.position}
                      </strong>
                      <span className="text-[11px] text-amber-100/80">
                        {teamWinner.eventTitle} — Award: {teamWinner.prize}
                      </span>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-mono text-slate-400">
                    Valid Dates: {FEST_INFO.dates} • {FEST_INFO.shortCollegeName}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <button
                      type="button"
                      disabled={downloadingCertId === team.teamId}
                      onClick={() =>
                        void handleDownloadCertificate({
                          id: team.teamId,
                          recipientName: `${team.leaderName} (${team.teamName})`,
                          rollNo: team.leaderRoll,
                          branch: team.branch,
                          eventOrPassTitle: team.eventTitle,
                          subtitle: team.projectTitle || `Verified Squad (${team.members.length + 1} Members)`,
                          isTeam: true,
                          winnerPosition: teamWinner?.position,
                          winnerPrize: teamWinner?.prize,
                        })
                      }
                      className={`px-4 py-2 rounded-xl hover:opacity-95 text-xs font-mono font-bold inline-flex items-center gap-1.5 shadow-sm transition-all ${
                        teamWinner
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-black'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white'
                      }`}
                    >
                      {downloadingCertId === team.teamId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : teamWinner ? (
                        <Trophy className="w-3.5 h-3.5" />
                      ) : (
                        <Award className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {teamWinner ? 'Download Squad Gold Winner Certificate' : 'Download Squad Certificate'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-mono font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Squad Pass</span>
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}

        {/* 5-Star Event Feedback & Review Form */}
        <section className="glass-card p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-[#11081c]/92 via-[#090611]/95 to-[#05030a]/95 border border-fuchsia-500/35 shadow-2xl space-y-5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-fuchsia-300 font-bold mb-1">
                <MessageSquarePlus className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>Student Event Feedback &amp; Ratings</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black font-display text-white">
                Rate Your <span className="text-gradient-techverse">TechySheikhpura</span> Experience
              </h2>
            </div>
            {(() => {
              const currentSummary = ratingSummary.find((s) => s.eventId === fbEventId);
              if (!currentSummary || currentSummary.totalReviews === 0) return null;
              return (
                <div className="px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs font-mono text-amber-200 flex items-center gap-2">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>
                    <strong className="text-white">{currentSummary.avgRating}/5</strong> avg ({currentSummary.totalReviews} reviews)
                  </span>
                </div>
              );
            })()}
          </div>

          <form onSubmit={handleFeedbackSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-[11px] font-mono uppercase text-slate-400 block mb-1.5">
                  Select Event
                </label>
                <select
                  value={fbEventId}
                  onChange={(e) => setFbEventOverride(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#080512] border border-white/15 text-xs font-mono text-white focus:border-fuchsia-400 focus:ring-1 focus:ring-fuchsia-400/30 outline-none"
                >
                  {eventsCatalog.map((ev) => (
                    <option key={ev.id} value={ev.id} className="bg-[#0b0b11]">
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-slate-400 block mb-1.5">
                  Student Name *
                </label>
                <input
                  type="text"
                  required
                  value={fbName}
                  onChange={(e) => setFbNameOverride(e.target.value)}
                  placeholder="Your full name"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#080512] border border-white/15 text-xs font-mono text-white placeholder:text-slate-400 focus:border-fuchsia-400 focus:ring-1 focus:ring-fuchsia-400/30 outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-slate-400 block mb-1.5">
                  Roll No (Optional)
                </label>
                <input
                  type="text"
                  value={fbRollNo}
                  onChange={(e) => setFbRollOverride(e.target.value)}
                  placeholder="e.g. 230101"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#080512] border border-white/15 text-xs font-mono text-white placeholder:text-slate-400 focus:border-fuchsia-400 focus:ring-1 focus:ring-fuchsia-400/30 outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-mono uppercase text-slate-400 block">
                Your 5-Star Rating
              </span>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setFbRating(star)}
                    className={`min-h-[44px] min-w-[44px] flex items-center justify-center p-2.5 rounded-xl border transition-all ${
                      star <= fbRating
                        ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                        : 'bg-white/5 border-white/15 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Star className={`w-5 h-5 ${star <= fbRating ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </button>
                ))}
                <span className="ml-2 text-xs font-mono text-amber-300 font-bold">
                  {fbRating} / 5 Stars
                </span>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-mono uppercase text-slate-400 block mb-1.5">
                Event Feedback / Highlights *
              </label>
              <textarea
                required
                rows={3}
                value={fbReview}
                onChange={(e) => setFbReview(e.target.value)}
                placeholder="How was the event coordination, lab/ground venue, judging, and pass verification?"
                className="w-full px-4 py-3 rounded-xl bg-[#080512] border border-white/15 text-xs font-mono text-white placeholder:text-slate-400 focus:border-fuchsia-400 focus:ring-1 focus:ring-fuchsia-400/30 outline-none resize-none"
              />
            </div>

            {fbError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-mono text-rose-200">
                {fbError}
              </div>
            )}
            {fbMessage && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-mono text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{fbMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={fbSubmitting}
              className="min-h-[44px] px-6 py-3 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-purple-600 hover:opacity-95 text-xs font-mono font-bold text-white uppercase tracking-wider inline-flex items-center gap-2 shadow-glow-fuchsia transition-all disabled:opacity-60"
            >
              {fbSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4 fill-amber-300 text-amber-300" />}
              <span>Submit 5-Star Feedback</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};

export default VerifyPassPage;
