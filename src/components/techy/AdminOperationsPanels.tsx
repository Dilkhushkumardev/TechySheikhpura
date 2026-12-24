import React, { useState } from 'react';
import { Camera, Flame, KeyRound, Plus, Star, Trash2, Trophy } from 'lucide-react';
import type { FestEvent } from '../../data/techySheikhpuraData';
import {
  createAdminCoordinator,
  createAdminGalleryPhoto,
  deleteAdminCoordinator,
  deleteAdminFeedback,
  deleteAdminGalleryPhoto,
  deleteAdminLeaderboard,
  upsertAdminLeaderboard,
  type CoordinatorKeyRecord,
  type EventFeedbackRecord,
  type FeedbackSummaryRecord,
  type GalleryPhotoRecord,
  type LeaderboardEntryRecord,
} from '../../services/api';
import {
  createOfflineGalleryPhoto,
  deleteOfflineFeedback,
  deleteOfflineGalleryPhoto,
  deleteOfflineLeaderboardEntry,
  upsertOfflineLeaderboardEntry,
} from '../../services/offlineStorage';

interface LiveOpsManagerPanelProps {
  events: FestEvent[];
  leaderboard: LeaderboardEntryRecord[];
  gallery: GalleryPhotoRecord[];
  feedback: EventFeedbackRecord[];
  feedbackSummary: FeedbackSummaryRecord[];
  token: string;
  isOfflineMode: boolean;
  isCoordinator: boolean;
  eventScope?: string;
  onSaved: () => Promise<void>;
  onError: (msg: string) => void;
}

export const LiveOpsManagerPanel: React.FC<LiveOpsManagerPanelProps> = ({
  events,
  leaderboard,
  gallery,
  feedback,
  feedbackSummary,
  token,
  isOfflineMode,
  isCoordinator,
  eventScope,
  onSaved,
  onError,
}) => {
  const scopedEvents = eventScope ? events.filter((e) => e.id === eventScope) : events;
  const defaultEventId = scopedEvents[0]?.id ?? events[0]?.id ?? 'esports-bgmi';

  // Leaderboard quick form state
  const [lbEventId, setLbEventId] = useState(defaultEventId);
  const [lbTeam, setLbTeam] = useState('');
  const [lbMembers, setLbMembers] = useState('');
  const [lbPlacement, setLbPlacement] = useState('25');
  const [lbKills, setLbKills] = useState('18');
  const [lbBadge, setLbBadge] = useState('Top Finalist');

  // Gallery quick form state
  const [galTitle, setGalTitle] = useState('');
  const [galCategory, setGalCategory] = useState('Campus Ceremony');
  const [galCaption, setGalCaption] = useState('');
  const [galUrl, setGalUrl] = useState('./gecs-campus.jpg');
  const [galEventId, setGalEventId] = useState('');

  const handleSaveLeaderboard = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEventId = eventScope || lbEventId;
    const placementPoints = Number(lbPlacement) || 0;
    const killPoints = Number(lbKills) || 0;
    const payload = {
      eventId: targetEventId,
      teamOrPlayer: lbTeam.trim(),
      squadMembers: lbMembers.trim() || undefined,
      placementPoints,
      killPoints,
      scorePoints: placementPoints + killPoints,
      statusBadge: lbBadge.trim() || 'Finalist',
    };

    try {
      if (isOfflineMode) {
        upsertOfflineLeaderboardEntry(payload);
      } else {
        await upsertAdminLeaderboard(token, payload);
      }
      setLbTeam('');
      setLbMembers('');
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save leaderboard score');
    }
  };

  const handleDeleteLeaderboard = async (id: number) => {
    try {
      if (isOfflineMode) {
        deleteOfflineLeaderboardEntry(id);
      } else {
        await deleteAdminLeaderboard(token, id);
      }
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete leaderboard entry');
    }
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: galTitle.trim(),
      category: galCategory,
      caption: galCaption.trim(),
      imageUrl: galUrl.trim(),
      eventId: galEventId || undefined,
    };
    try {
      if (isOfflineMode) {
        createOfflineGalleryPhoto(payload);
      } else {
        await createAdminGalleryPhoto(token, payload);
      }
      setGalTitle('');
      setGalCaption('');
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to add photo');
    }
  };

  const handleDeletePhoto = async (id: number) => {
    try {
      if (isOfflineMode) {
        deleteOfflineGalleryPhoto(id);
      } else {
        await deleteAdminGalleryPhoto(token, id);
      }
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete photo');
    }
  };

  const handleDeleteReview = async (id: number) => {
    try {
      if (isOfflineMode) {
        deleteOfflineFeedback(id);
      } else {
        await deleteAdminFeedback(token, id);
      }
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete student feedback');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Live Leaderboard Editor */}
        <div className="p-5 rounded-2xl bg-gradient-to-b from-[#0e071c] via-[#080512] to-[#05030b] border border-amber-500/35 space-y-4 text-xs">
          <div className="flex items-center justify-between gap-2 text-amber-300 font-mono font-bold uppercase tracking-wider">
            <span className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>Live Points &amp; Scoreboard Editor</span>
            </span>
            <span className="text-[11px] text-slate-400">{leaderboard.length} rows</span>
          </div>

          <form onSubmit={handleSaveLeaderboard} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={eventScope || lbEventId}
                onChange={(e) => setLbEventId(e.target.value)}
                disabled={Boolean(eventScope)}
                className="px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white font-mono focus:border-amber-400 focus:outline-none disabled:opacity-70"
              >
                {scopedEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={lbTeam}
                onChange={(e) => setLbTeam(e.target.value)}
                placeholder="Squad / Team Name"
                className="px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <input
              type="text"
              value={lbMembers}
              onChange={(e) => setLbMembers(e.target.value)}
              placeholder="Player Names / Branches (optional)"
              className="w-full px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white focus:border-amber-400 focus:outline-none"
            />

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-mono text-slate-400 block mb-1">
                  Placement / Jury Pt
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={lbPlacement}
                  onChange={(e) => setLbPlacement(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white font-mono focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono text-slate-400 block mb-1">
                  Kills / Exec Pt
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={lbKills}
                  onChange={(e) => setLbKills(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white font-mono focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono text-slate-400 block mb-1">
                  Status Badge
                </label>
                <input
                  type="text"
                  value={lbBadge}
                  onChange={(e) => setLbBadge(e.target.value)}
                  placeholder="WWCD / Winner"
                  className="w-full px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white font-mono focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-black font-mono font-bold uppercase tracking-wider hover:opacity-95"
            >
              Add / Broadcast Score ({(Number(lbPlacement) || 0) + (Number(lbKills) || 0)} pts)
            </button>
          </form>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {leaderboard.map((entry) => (
              <div
                key={entry.id}
                className="p-2.5 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <strong className="text-white block truncate">
                    <Trophy className="w-3.5 h-3.5 text-amber-400 inline mr-1.5" />
                    {entry.teamOrPlayer} — {entry.scorePoints} pts
                  </strong>
                  <span className="text-[11px] font-mono text-slate-400 block truncate">
                    {entry.eventTitle} • P:{entry.placementPoints} + K:{entry.killPoints} • {entry.statusBadge}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteLeaderboard(entry.id)}
                  aria-label={`Delete leaderboard score ${entry.teamOrPlayer}`}
                  className="p-1.5 text-slate-400 hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Photo Gallery Manager (Organizer Only) */}
        <div className="p-5 rounded-2xl bg-gradient-to-b from-[#0e071c] via-[#080512] to-[#05030b] border border-fuchsia-500/35 space-y-4 text-xs">
          <div className="flex items-center justify-between gap-2 text-fuchsia-300 font-mono font-bold uppercase tracking-wider">
            <span className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-fuchsia-400" />
              <span>Fest Photo Gallery</span>
            </span>
            <span className="text-[11px] text-slate-400">{gallery.length} photos</span>
          </div>

          {isCoordinator ? (
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-slate-400 font-mono">
              Photo Gallery management is restricted to Lead Organizers.
            </div>
          ) : (
            <form onSubmit={handleAddPhoto} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  placeholder="Photo Title"
                  className="px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white focus:border-fuchsia-400 focus:outline-none"
                />
                <select
                  value={galCategory}
                  onChange={(e) => setGalCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white font-mono focus:border-fuchsia-400 focus:outline-none"
                >
                  <option value="Campus Ceremony">Campus Ceremony</option>
                  <option value="Coding & Hackathons">Coding &amp; Hackathons</option>
                  <option value="Robotics & Drones">Robotics &amp; Drones</option>
                  <option value="Esports">Esports</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={galUrl}
                onChange={(e) => setGalUrl(e.target.value)}
                placeholder="Image URL (https://... or ./gecs-campus.jpg)"
                className="w-full px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white font-mono focus:border-fuchsia-400 focus:outline-none"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={galCaption}
                  onChange={(e) => setGalCaption(e.target.value)}
                  placeholder="Short caption"
                  className="px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white focus:border-fuchsia-400 focus:outline-none"
                />
                <select
                  value={galEventId}
                  onChange={(e) => setGalEventId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white font-mono focus:border-fuchsia-400 focus:outline-none"
                >
                  <option value="">General Campus Photo</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white font-mono font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Photo to Gallery</span>
              </button>
            </form>
          )}

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {gallery.map((photo) => (
              <div
                key={photo.id}
                className="p-2.5 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <strong className="text-white block truncate">{photo.title}</strong>
                  <span className="text-[11px] font-mono text-fuchsia-300 block truncate">
                    {photo.category} — {photo.caption}
                  </span>
                </div>
                {!isCoordinator && (
                  <button
                    type="button"
                    onClick={() => void handleDeletePhoto(photo.id)}
                    aria-label={`Delete photo ${photo.title}`}
                    className="p-1.5 text-slate-400 hover:text-rose-400 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Student 5-Star Feedback Moderation */}
      <div className="p-5 rounded-2xl bg-gradient-to-b from-[#0e071c] via-[#080512] to-[#05030b] border border-emerald-500/30 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-emerald-300 font-mono font-bold uppercase tracking-wider">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span>Student Event Feedback &amp; Ratings ({feedback.length} Reviews)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {feedbackSummary
              .filter((s) => s.totalReviews > 0)
              .slice(0, 5)
              .map((s) => (
                <span
                  key={s.eventId}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-400/30 text-[11px] font-mono text-amber-200"
                >
                  {s.eventTitle}: <strong>{s.avgRating}★</strong> ({s.totalReviews})
                </span>
              ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {feedback.map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-black/45 border border-white/10 space-y-1.5 flex flex-col justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-300 font-mono font-bold">{'★'.repeat(item.rating)} ({item.rating}/5)</span>
                  {!isCoordinator && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteReview(item.id)}
                      aria-label={`Delete feedback ${item.id}`}
                      className="p-1 text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <strong className="text-white block">{item.eventTitle}</strong>
                <p className="text-slate-300 leading-relaxed">{item.reviewText}</p>
              </div>
              <span className="text-[11px] font-mono text-slate-400 pt-1">
                By {item.studentName} {item.rollNo ? `(${item.rollNo})` : ''}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const CoordinatorPinsPanel: React.FC<{
  coordinatorKeys: CoordinatorKeyRecord[];
  events: FestEvent[];
  token: string;
  onSaved: () => Promise<void>;
  onError: (msg: string) => void;
}> = ({ coordinatorKeys, events, token, onSaved, onError }) => {
  const [label, setLabel] = useState('');
  const [eventId, setEventId] = useState(events[0]?.id ?? 'hackarena');
  const [pin, setPin] = useState('');
  const isOffline = token.startsWith('offline-');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOffline) {
      onError('Scoped Coordinator PINs require live SQLite backend mode.');
      return;
    }
    try {
      await createAdminCoordinator(token, {
        label: label.trim(),
        eventId,
        pin: pin.trim(),
      });
      setLabel('');
      setPin('');
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to issue coordinator PIN');
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-gradient-to-b from-[#0e071c] via-[#080512] to-[#05030b] border border-fuchsia-500/35 space-y-4 text-xs">
      <div className="flex items-center justify-between gap-2 text-fuchsia-300 font-mono font-bold uppercase tracking-wider">
        <span className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-fuchsia-400" />
          <span>Event Coordinator Role PINs (Scoped Desk Access)</span>
        </span>
        <span className="text-[11px] text-slate-400">{coordinatorKeys.length} active</span>
      </div>

      <p className="text-slate-400 font-mono text-[11px]">
        Create event-specific coordinator PINs so a volunteer can only manage squad check-ins, scoreboard points, and winners for their assigned event.
      </p>

      <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          type="text"
          required
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Coordinator Label (e.g. BGMI Desk)"
          className="px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white focus:border-fuchsia-400 focus:outline-none"
        />
        <select
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white font-mono focus:border-fuchsia-400 focus:outline-none"
        >
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>
        <input
          type="text"
          required
          minLength={4}
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="Access PIN (min 4 chars)"
          className="px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-white font-mono focus:border-fuchsia-400 focus:outline-none"
        />
        <button
          type="submit"
          className="py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white font-mono font-bold uppercase"
        >
          Issue Scoped PIN
        </button>
      </form>

      {coordinatorKeys.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {coordinatorKeys.map((k) => (
            <div
              key={k.id}
              className="p-3 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <strong className="text-white block truncate">{k.label}</strong>
                <span className="text-[11px] font-mono text-fuchsia-300 block truncate">
                  Scope: {k.eventTitle}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  void deleteAdminCoordinator(token, k.id)
                    .then(() => onSaved())
                    .catch((err) => onError(err instanceof Error ? err.message : 'Failed to revoke PIN'))
                }
                aria-label={`Revoke coordinator PIN ${k.label}`}
                className="p-1.5 text-slate-400 hover:text-rose-400 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
