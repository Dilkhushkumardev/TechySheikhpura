import React, { useMemo, useState } from 'react';
import { Crosshair, Flame, Medal, Trophy } from 'lucide-react';
import type { LeaderboardEntryRecord } from '../../services/api';

interface FestScoreboardSectionProps {
  entries: LeaderboardEntryRecord[];
}

export const FestScoreboardSection: React.FC<FestScoreboardSectionProps> = ({ entries }) => {
  const tracks = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of entries) {
      if (!map.has(entry.eventId)) {
        map.set(entry.eventId, entry.eventTitle);
      }
    }
    return Array.from(map.entries()).map(([eventId, eventTitle]) => ({ eventId, eventTitle }));
  }, [entries]);

  const [selectedEventId, setSelectedEventId] = useState<string>('all');

  if (entries.length === 0) return null;

  const filtered =
    selectedEventId === 'all'
      ? entries
      : entries.filter((e) => e.eventId === selectedEventId);

  const isHackathon = selectedEventId === 'hackarena';

  return (
    <section id="scoreboard" className="scroll-mt-28 py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-xs font-mono font-bold uppercase tracking-wider">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Live Points Table &amp; Jury Leaderboard</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black font-display text-white">
            Esports &amp; Hackathon <span className="text-gradient-techverse">Scoreboard</span>
          </h2>
          <p className="text-sm text-slate-400 max-w-2xl">
            Real-time Kill + Placement standings for BGMI &amp; Free Fire qualifiers and live Hackathon jury rankings updated from the organizer desk.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedEventId('all')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-mono font-bold border transition-all ${
              selectedEventId === 'all'
                ? 'bg-fuchsia-500/20 border-fuchsia-400/60 text-white shadow-sm'
                : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            All Brackets ({entries.length})
          </button>
          {tracks.map((track) => (
            <button
              key={track.eventId}
              type="button"
              onClick={() => setSelectedEventId(track.eventId)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-mono font-bold border transition-all ${
                selectedEventId === track.eventId
                  ? 'bg-fuchsia-500/20 border-fuchsia-400/60 text-white shadow-sm'
                  : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {track.eventTitle.replace(/^Esports Arena:\s*/i, '')}
            </button>
          ))}
        </div>
      </div>

      <div className="holo-card glass-card overflow-x-auto rounded-3xl bg-gradient-to-b from-[#11081c]/90 via-[#090611]/95 to-[#05030a]/95 border border-fuchsia-500/30 shadow-2xl">
        <div className="h-[1.5px] bg-gradient-to-r from-transparent via-fuchsia-400/75 to-transparent pointer-events-none" />
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-slate-400 bg-white/[0.02]">
              <th className="py-3.5 px-4">Rank</th>
              <th className="py-3.5 px-4">Squad / Team</th>
              <th className="py-3.5 px-4">Event</th>
              <th className="py-3.5 px-4 text-right">{isHackathon ? 'Innovation' : 'Placement Pts'}</th>
              <th className="py-3.5 px-4 text-right">{isHackathon ? 'Execution' : 'Kill Pts'}</th>
              <th className="py-3.5 px-4 text-right">Total Score</th>
              <th className="py-3.5 px-4">Standing</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-xs font-mono">
            {filtered.map((entry, idx) => {
              const rank = idx + 1;
              const isTop = rank === 1;
              return (
                <tr
                  key={entry.id}
                  className={`transition-colors hover:bg-white/[0.03] ${isTop ? 'bg-amber-500/[0.04]' : ''}`}
                >
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-black text-xs ${
                        rank === 1
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50'
                          : rank === 2
                            ? 'bg-slate-300/15 text-slate-200 border border-slate-300/40'
                            : rank === 3
                              ? 'bg-orange-500/15 text-orange-300 border border-orange-400/40'
                              : 'bg-white/5 text-slate-400 border border-white/10'
                      }`}
                    >
                      #{rank}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      {isTop ? (
                        <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : rank <= 3 ? (
                        <Medal className="w-4 h-4 text-fuchsia-400 shrink-0" />
                      ) : null}
                      <div>
                        <strong className="text-white text-sm font-display block">{entry.teamOrPlayer}</strong>
                        {entry.squadMembers && (
                          <span className="text-[11px] text-slate-400 block">{entry.squadMembers}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">{entry.eventTitle}</td>
                  <td className="py-3.5 px-4 text-right text-slate-200 tabular-nums">{entry.placementPoints}</td>
                  <td className="py-3.5 px-4 text-right text-rose-300 tabular-nums">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <Crosshair className="w-3 h-3 text-rose-400" />
                      {entry.killPoints}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-black">
                      {entry.scorePoints}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-full bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-200 text-[10px] font-bold uppercase whitespace-nowrap">
                      {entry.statusBadge}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
