import type { TeamMember, TeamRegistrationRecord } from '../services/api';
import { buildPassVerifyUrl } from './qrVerifyUrl';

export const FEST_BRANCH_OPTIONS = [
  'Computer Science & Engineering (CSE)',
  'Civil Engineering (CE)',
  'Electrical Engineering (EE)',
  'Electronics & Communication (ECE)',
  'Mechanical Engineering (ME)',
  'Mechatronics Engineering (MCT)',
] as const;

export const FEST_YEAR_OPTIONS = [
  '1st Year (2026-30)',
  '2nd Year (2025-29)',
  '3rd Year (2024-28)',
  '4th Year (2023-27)',
] as const;

/**
 * Parses an event's human-readable teamSize descriptor (e.g. "Solo (Individual)",
 * "1 - 3 Members", "2 - 4 Members", "4 Players Squad") into a maximum roster count.
 */
export function getEventMaxRosterSize(teamSize: string): number {
  const normalized = teamSize.toLowerCase();
  if (normalized.includes('solo') && !normalized.includes('pair') && !normalized.includes('2')) {
    return 1;
  }
  if (normalized.includes('pair')) {
    return 2;
  }
  const numbers = Array.from(normalized.matchAll(/\d+/g)).map((m) => Number.parseInt(m[0], 10));
  if (numbers.length > 0) {
    return Math.min(Math.max(...numbers), 6);
  }
  return 6;
}

/**
 * Checks whether a leader + member roster contains duplicate student roll numbers.
 */
export function findDuplicateRosterRoll(
  leaderRoll: string,
  members: TeamMember[]
): string | null {
  const seen = new Set<string>([leaderRoll.trim().toUpperCase()]);
  for (const m of members) {
    const clean = m.rollNo.trim().toUpperCase();
    if (!clean) continue;
    if (seen.has(clean)) {
      return clean;
    }
    seen.add(clean);
  }
  return null;
}

/**
 * Builds a pre-filled WhatsApp message link for sharing confirmed squad pass details.
 */
export function buildTeamWhatsAppShareUrl(team: TeamRegistrationRecord): string {
  const verifyLink = buildPassVerifyUrl(team.teamId);
  const message = [
    `*TechySheikhpura '26 — Squad Confirmed!*`,
    `Team: *${team.teamName}* (${team.teamId})`,
    `Event: *${team.eventTitle}*`,
    `Leader: ${team.leaderName} (${team.leaderRoll})`,
    `Roster: ${team.members.length + 1} Members (100% Free Entry)`,
    `Verify Pass & Download Certificate: ${verifyLink}`,
  ].join('\n');
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
