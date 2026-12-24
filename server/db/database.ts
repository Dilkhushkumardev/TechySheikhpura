import { randomInt } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { getServerConfig } from '../config/env.ts';
import { computePassVerifyCode, hashCoordinatorPin } from '../middleware/auth.ts';
import {
  FEST_CLUBS,
  FEST_EVENTS,
  FEST_FAQS,
  FEST_INFO,
  FEST_ORGANIZERS,
  FEST_PASSES,
  FEST_SCHEDULE,
  type CampusClub,
  type FestEvent,
  type FestPass,
  type OrganizerMember,
  type ScheduleItem,
} from '../../src/data/techySheikhpuraData.ts';

export type { CampusClub, OrganizerMember };

type SqlRow = Record<string, SQLOutputValue>;

export interface FestStat {
  label: string;
  value: string;
}

export interface FestInfoPayload {
  name: string;
  shortName: string;
  tagline: string;
  subtitle: string;
  collegeName: string;
  shortCollegeName: string;
  dates: string;
  venue: string;
  stats: FestStat[];
  contacts: {
    email: string;
    phone: string;
    studentConvenor: string;
    telegram: string;
    linkedin: string;
  };
}

export interface ActivityItem {
  id: number;
  name: string;
  branch: string;
  action: string;
  time: string;
  createdAt: string;
}

export interface FaqItem {
  id: number;
  q: string;
  a: string;
}

export interface RegistrationRecord {
  regId: string;
  passId: string;
  passName: string;
  price: number;
  eventId: string | null;
  eventTitle: string | null;
  fullName: string;
  rollNo: string;
  branch: string;
  year: string;
  phone: string;
  email: string;
  teamName: string | null;
  verifyCode: string;
  checkedIn: boolean;
  checkedInAt: string | null;
  bookedAt: string;
  createdAt: string;
}

export interface TeamMember {
  name: string;
  rollNo: string;
  branch?: string;
  phone?: string;
}

export interface TeamRegistrationRecord {
  teamId: string;
  teamName: string;
  eventId: string;
  eventTitle: string;
  leaderName: string;
  leaderRoll: string;
  leaderEmail: string;
  leaderPhone: string;
  branch: string;
  year: string;
  members: TeamMember[];
  projectTitle: string | null;
  notes: string | null;
  status: 'confirmed' | 'verified' | 'cancelled';
  checkedIn: boolean;
  checkedInAt: string | null;
  createdAt: string;
}

export interface CreateTeamRegistrationInput {
  teamName: string;
  eventId: string;
  leaderName: string;
  leaderRoll: string;
  leaderEmail: string;
  leaderPhone: string;
  branch: string;
  year: string;
  members: TeamMember[];
  projectTitle?: string;
  notes?: string;
}

export class DuplicateTeamRegistrationError extends Error {
  readonly existingTeamId: string;
  constructor(existingTeamId: string, message: string) {
    super(message);
    this.existingTeamId = existingTeamId;
  }
}

export interface AuditLogRecord {
  id: number;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface UpdatePassInput {
  name?: string;
  tagline?: string;
  price?: number;
  originalPrice?: number;
  isPopular?: boolean;
  accessScope?: string;
  features?: string[];
}

export interface InquiryRecord {
  id: number;
  name: string;
  email: string;
  rollNo: string | null;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  adminNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface AnnouncementRecord {
  id: number;
  title: string;
  message: string;
  priority: 'info' | 'important' | 'urgent';
  isActive: boolean;
  createdAt: string;
}

export interface EventResultRecord {
  id: number;
  eventId: string;
  eventTitle: string;
  position: string;
  winnerName: string;
  teamName: string | null;
  branch: string;
  rollNo: string | null;
  prize: string;
  announcedAt: string;
}

export interface LeaderboardEntryRecord {
  id: number;
  eventId: string;
  eventTitle: string;
  teamOrPlayer: string;
  squadMembers: string | null;
  placementPoints: number;
  killPoints: number;
  scorePoints: number;
  statusBadge: string;
  updatedAt: string;
}

export interface GalleryPhotoRecord {
  id: number;
  title: string;
  category: string;
  caption: string;
  imageUrl: string;
  eventId: string | null;
  createdAt: string;
}

export interface EventFeedbackRecord {
  id: number;
  eventId: string;
  eventTitle: string;
  studentName: string;
  rollNo: string | null;
  rating: number;
  reviewText: string;
  createdAt: string;
}

export interface FeedbackSummaryRecord {
  eventId: string;
  eventTitle: string;
  totalReviews: number;
  avgRating: number;
}

export interface CoordinatorKeyRecord {
  id: number;
  label: string;
  eventId: string;
  eventTitle: string;
  isActive: boolean;
  createdAt: string;
}

export interface DatabaseDiagnostics {
  dbPath: string;
  sqliteVersion: string;
  journalMode: string;
  foreignKeys: boolean;
  integrityCheck: string;
  foreignKeyViolations: number;
  schemaVersion: number;
  pageSize: number;
  pageCount: number;
  estimatedBytes: number;
  walSizeBytes: number;
  indexCount: number;
  viewCount: number;
  triggerCount: number;
  tableCounts: Record<string, number>;
}

export interface CreateRegistrationInput {
  passId: string;
  eventId?: string;
  fullName: string;
  rollNo: string;
  branch: string;
  year: string;
  phone: string;
  email: string;
  teamName?: string;
}

export interface CreateEventInput {
  id: string;
  title: string;
  tagline: string;
  category: FestEvent['category'];
  date: string;
  time: string;
  venue: string;
  image: string;
  description: string;
  teamSize: string;
  entryFee: string;
  prizes: string;
  rules: string[];
  coordinators: { name: string; contact: string }[];
  featured?: boolean;
}

export interface ScheduleItemRecord extends ScheduleItem {
  id: string;
}

export interface CreateScheduleInput {
  id?: string;
  day: 'Day 1' | 'Day 2';
  time: string;
  title: string;
  category: string;
  venue: string;
  description: string;
}

export interface UpdateFestInfoInput {
  tagline?: string;
  dates?: string;
  venue?: string;
  email?: string;
  phone?: string;
  studentConvenor?: string;
  telegram?: string;
  linkedin?: string;
}

export interface CreateInquiryInput {
  name: string;
  email: string;
  rollNo?: string;
  subject: string;
  message: string;
}

const DB_MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));

let dbInstance: DatabaseSync | null = null;
let activeDbPath = ':memory:';

function asString(value: SQLOutputValue | undefined, fallback = ''): string {
  return typeof value === 'string' ? value : value == null ? fallback : String(value);
}

function asNullableString(value: SQLOutputValue | undefined): string | null {
  return typeof value === 'string' ? value : null;
}

function asNumber(value: SQLOutputValue | undefined, fallback = 0): number {
  return typeof value === 'number' ? value : typeof value === 'bigint' ? Number(value) : fallback;
}

function withTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function seedFestData(db: DatabaseSync): void {
  withTransaction(db, () => {
    // Sync fest_info from FEST_INFO baseline on first run
    const festCount = asNumber((db.prepare('SELECT COUNT(*) AS count FROM fest_info').get() as SqlRow | undefined)?.count);
    if (festCount === 0) {
      db.prepare(`
        INSERT INTO fest_info (
          id, name, tagline, college_name, short_college, dates, venue,
          email, phone, student_convenor, telegram, linkedin, stats_json
        ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        FEST_INFO.name,
        FEST_INFO.tagline,
        FEST_INFO.collegeName,
        FEST_INFO.shortCollegeName,
        FEST_INFO.dates,
        FEST_INFO.venue,
        FEST_INFO.contacts.email,
        FEST_INFO.contacts.phone,
        FEST_INFO.contacts.studentConvenor,
        FEST_INFO.contacts.telegram,
        FEST_INFO.contacts.linkedin,
        JSON.stringify(FEST_INFO.stats)
      );
    }

    const eventsCount = asNumber((db.prepare('SELECT COUNT(*) AS count FROM events').get() as SqlRow | undefined)?.count);
    if (eventsCount === 0) {
      const insertEvent = db.prepare(`
        INSERT INTO events (
          id, title, tagline, category, date, time, venue, image,
          description, team_size, entry_fee, prizes, featured, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertRule = db.prepare(
        'INSERT INTO event_rules (event_id, rule_text, sort_order) VALUES (?, ?, ?)'
      );
      const insertCoordinator = db.prepare(
        'INSERT INTO event_coordinators (event_id, name, contact, sort_order) VALUES (?, ?, ?, ?)'
      );

      FEST_EVENTS.forEach((ev, index) => {
        insertEvent.run(
          ev.id,
          ev.title,
          ev.tagline,
          ev.category,
          ev.date,
          ev.time,
          ev.venue,
          ev.image,
          ev.description,
          ev.teamSize,
          ev.entryFee,
          ev.prizes,
          ev.featured ? 1 : 0,
          index
        );
        ev.rules.forEach((rule, rIdx) => {
          insertRule.run(ev.id, rule, rIdx);
        });
        ev.coordinators.forEach((coord, cIdx) => {
          insertCoordinator.run(ev.id, coord.name, coord.contact, cIdx);
        });
      });
    }

    const passesCount = asNumber((db.prepare('SELECT COUNT(*) AS count FROM passes').get() as SqlRow | undefined)?.count);
    if (passesCount === 0) {
      const insertPass = db.prepare(`
        INSERT INTO passes (
          id, name, tagline, price, original_price, badge, is_popular, access_scope, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertFeature = db.prepare(
        'INSERT INTO pass_features (pass_id, feature_text, sort_order) VALUES (?, ?, ?)'
      );

      FEST_PASSES.forEach((pass, index) => {
        insertPass.run(
          pass.id,
          pass.name,
          pass.tagline,
          pass.price,
          pass.originalPrice,
          pass.isPopular ? 'Most Popular' : null,
          pass.isPopular ? 1 : 0,
          pass.accessScope,
          index
        );
        pass.features.forEach((feat, fIdx) => {
          insertFeature.run(pass.id, feat, fIdx);
        });
      });
    }

    const scheduleCount = asNumber((db.prepare('SELECT COUNT(*) AS count FROM schedule_items').get() as SqlRow | undefined)?.count);
    if (scheduleCount === 0) {
      const insertSchedule = db.prepare(`
        INSERT INTO schedule_items (id, day, time, title, category, venue, description, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      FEST_SCHEDULE.forEach((item, index) => {
        insertSchedule.run(
          `${item.day === 'Day 2' ? 'day2' : 'day1'}-${index + 1}`,
          item.day,
          item.time,
          item.title,
          item.category,
          item.venue,
          item.description,
          index
        );
      });
    }

    const faqsCount = asNumber((db.prepare('SELECT COUNT(*) AS count FROM faqs').get() as SqlRow | undefined)?.count);
    if (faqsCount === 0) {
      const insertFaq = db.prepare(
        'INSERT INTO faqs (question, answer, sort_order) VALUES (?, ?, ?)'
      );
      FEST_FAQS.forEach((faq, index) => {
        insertFaq.run(faq.q, faq.a, index);
      });
    }

    const activityCount = asNumber((db.prepare('SELECT COUNT(*) AS count FROM activity_feed').get() as SqlRow | undefined)?.count);
    if (activityCount === 0) {
      const initialFeed = [
        { name: 'Team CyberKnights', branch: 'CSE 3rd Yr', action: 'claimed All-Events Student Pass (Free)', time: '2m ago' },
        { name: 'Team CyberKnights', branch: 'CSE 2nd Yr', action: 'registered for HackArena (24H)', time: '4m ago' },
        { name: 'Rohan Patel', branch: 'Mechanical', action: 'registered for AeroStrike Drone Derby', time: '7m ago' },
        { name: 'Priya Sharma', branch: 'EE 3rd Yr', action: 'registered for Track-O-Bot', time: '11m ago' },
        { name: 'Squad AlphaX', branch: 'Civil & CSE', action: 'claimed E-Sports Squad Pass (BGMI Free)', time: '15m ago' },
        { name: 'Vikash Gupta', branch: 'ECE 4th Yr', action: 'claimed Squad Leader & Innovator Pass (Free)', time: '18m ago' },
      ];
      const insertActivity = db.prepare(
        'INSERT INTO activity_feed (actor_name, branch, action_text, time_label) VALUES (?, ?, ?, ?)'
      );
      for (const item of initialFeed) {
        insertActivity.run(item.name, item.branch, item.action, item.time);
      }
    }

    const clubsCount = asNumber((db.prepare('SELECT COUNT(*) AS count FROM campus_clubs').get() as SqlRow | undefined)?.count);
    if (clubsCount === 0) {
      const insertClub = db.prepare(`
        INSERT INTO campus_clubs (id, name, role, icon, color_class, lead_name, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      FEST_CLUBS.forEach((club, index) => {
        insertClub.run(club.id, club.name, club.role, club.icon, club.colorClass, club.leadName, index);
      });
    }

    const organizersCount = asNumber((db.prepare('SELECT COUNT(*) AS count FROM organizers').get() as SqlRow | undefined)?.count);
    if (organizersCount === 0) {
      const insertOrg = db.prepare(`
        INSERT INTO organizers (id, name, role, department, phone, category, featured_footer, sort_order, linkedin)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      FEST_ORGANIZERS.forEach((member, index) => {
        insertOrg.run(
          member.id,
          member.name,
          member.role,
          member.department,
          member.phone,
          member.category,
          member.featuredFooter ? 1 : 0,
          index,
          member.linkedin || null
        );
      });
    }

    const announcementsCount = asNumber((db.prepare('SELECT COUNT(*) AS count FROM announcements').get() as SqlRow | undefined)?.count);
    if (announcementsCount === 0) {
      const insertNotice = db.prepare(`
        INSERT INTO announcements (title, message, priority, is_active)
        VALUES (?, ?, ?, 1)
      `);
      insertNotice.run(
        'Delegate Pass Window Live',
        'All-Events Tech Passes and Esports Squad Slots are 100% Free (₹0) with instant HMAC-sealed QR verification.',
        'important'
      );
      insertNotice.run(
        'HackArena 24H Problem Statement Briefing',
        'Opening track release begins Day 1 at 10:30 AM sharp in the Central Computing Center, Admin Block.',
        'info'
      );
      insertNotice.run(
        'Carry College ID Card at Entry Gate',
        'Keep both your GEC Sheikhpura Student ID and digital QR Delegate Pass ready for rapid gate check-in.',
        'info'
      );
    }

    const teamRegCount = asNumber(
      (db.prepare('SELECT COUNT(*) AS count FROM team_registrations').get() as SqlRow | undefined)?.count
    );
    if (teamRegCount === 0) {
      const insertTeam = db.prepare(`
        INSERT INTO team_registrations (
          team_id, team_name, event_id, event_title, leader_name, leader_roll, leader_email, leader_phone,
          branch, year, members_json, project_title, notes, status, checked_in
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)
      `);
      insertTeam.run(
        'TS26-TEAM-101',
        'Team CyberKnights',
        'hackarena',
        'HackArena',
        'Aman Verma',
        '23105147012',
        'aman.verma@gecsheikhpura.ac.in',
        '9876543210',
        'Computer Science & Engineering (CSE)',
        '3rd Year (2024-28)',
        JSON.stringify([
          { name: 'Rohan Gupta', rollNo: '23105147018', branch: 'CSE' },
          { name: 'Priya Kumari', rollNo: '23105147025', branch: 'CSE' },
          { name: 'Vikash Kumar', rollNo: '23105147031', branch: 'ECE' },
        ]),
        'Campus Flow: Smart IoT Energy Management',
        'Need 2 power extension sockets at bench',
        0
      );
      insertTeam.run(
        'TS26-TEAM-102',
        'Squad AlphaX',
        'esports-bgmi',
        'Esports Arena: BGMI Battle Royale',
        'Sameer Khan',
        '23105147045',
        'sameer.k@gecsheikhpura.ac.in',
        '9876543211',
        'Civil Engineering (CE)',
        '2nd Year (2025-29)',
        JSON.stringify([
          { name: 'Rahul Roy', rollNo: '23105147048', branch: 'CE' },
          { name: 'Deepak Jha', rollNo: '23105147052', branch: 'CSE' },
          { name: 'Ankit Singh', rollNo: '23105147055', branch: 'EE' },
        ]),
        'Esports Squad AlphaX',
        '4-man squad ready for Erangel Qualifier',
        1
      );
      syncTeamMembersRows(db, 'TS26-TEAM-101');
      syncTeamMembersRows(db, 'TS26-TEAM-102');
    }

    seedCommunityEnhancements(db);
  });
}

function seedCommunityEnhancements(db: DatabaseSync): void {
  const hasEvents = asNumber(
    (db.prepare('SELECT COUNT(*) AS count FROM events').get() as SqlRow | undefined)?.count
  );
  if (hasEvents === 0) return;

  const lbCount = asNumber(
    (db.prepare('SELECT COUNT(*) AS count FROM leaderboard_entries').get() as SqlRow | undefined)?.count
  );
  if (lbCount === 0) {
    const insertLb = db.prepare(`
      INSERT INTO leaderboard_entries (
        event_id, team_or_player, squad_members, placement_points, kill_points, score_points, status_badge, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const initialLb: [string, string, string, number, number, number, string, number][] = [
      ['esports-bgmi', 'AlphaX Esports', 'Vikash, Sameer, Rahul, Ankit', 30, 26, 56, 'WWCD Champion', 1],
      ['esports-bgmi', 'Team Vikrant OP', 'Ritik, Suraj, Manish, Adarsh', 22, 21, 43, '2nd Runner-Up', 2],
      ['esports-bgmi', 'GECS Dominators', 'Aman, Kunal, Deepak, Rohit', 18, 17, 35, '3rd Place', 3],
      ['esports-bgmi', 'Sheikhpura Rushers', 'Ravi, Abhishek, Sonu, Vicky', 14, 15, 29, 'Top 4 Finalist', 4],
      ['esports-freefire', 'StormBreakers FF', 'Deepak, Sahil, Nitish, Vivek', 28, 24, 52, 'Booyah King', 1],
      ['esports-freefire', 'Bengal Tigers GECS', 'Harsh, Raj, Rohan, Sagar', 20, 18, 38, 'Runner-Up', 2],
      ['esports-freefire', 'Phoenix Squad', 'Aryan, Shivam, Vivek, Gaurav', 16, 14, 30, '3rd Place', 3],
      ['hackarena', 'CyberKnights', 'Aman Kumar, Rohan, Priya, Vikash', 48, 46, 94, '1st Jury Score / 100', 1],
      ['hackarena', 'BiharStack Builders', 'Sneha, Kavita, Manish', 45, 42, 87, '2nd Jury Score / 100', 2],
      ['hackarena', 'AgriPulse AI', 'Surya, Kajal, Ankit', 41, 40, 81, '3rd Jury Score / 100', 3],
    ];
    for (const row of initialLb) {
      insertLb.run(...row);
    }
  }

  const galleryCount = asNumber(
    (db.prepare('SELECT COUNT(*) AS count FROM gallery_photos').get() as SqlRow | undefined)?.count
  );
  if (galleryCount === 0) {
    const insertGallery = db.prepare(`
      INSERT INTO gallery_photos (title, category, caption, image_url, event_id, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const photos: [string, string, string, string, string | null, number][] = [
      [
        'GEC Sheikhpura Admin Block Illumination',
        'Campus Ceremony',
        'Grand inauguration & main fest venue at Administrative Block, NH-333A, Mehus.',
        './gecs-campus.jpg',
        null,
        1,
      ],
      [
        '24H HackArena Midnight Code Sprint',
        'Coding & Hackathons',
        'Engineering squads shipping real-time civic and agri-tech software overnight.',
        'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80',
        'hackarena',
        2,
      ],
      [
        'Track-O-Bot Line Follower Trials',
        'Robotics & Drones',
        'PID-tuned autonomous rovers clearing sharp 90-degree arena intersections.',
        'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=900&q=80',
        'track-o-bot',
        3,
      ],
      [
        'AeroStrike Quadcopter Derby',
        'Robotics & Drones',
        'Precision FPV & LoS flights weaving through neon ground slaloms.',
        'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&w=900&q=80',
        'aerostrike',
        4,
      ],
      [
        'BGMI & Free Fire Amphitheater Showdown',
        'Esports',
        'Full crowd cheering Erangel & Bermuda clutch finishes live on the big screen.',
        'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=80',
        'esports-bgmi',
        5,
      ],
      [
        'TechySheikhpura Twilight Celebration',
        'Campus Ceremony',
        'Students collaborating around the tech orb during closing felicitation night.',
        './footer-bg.jpg',
        null,
        6,
      ],
    ];
    for (const p of photos) {
      insertGallery.run(...p);
    }
  }

  const fbCount = asNumber(
    (db.prepare('SELECT COUNT(*) AS count FROM event_feedback').get() as SqlRow | undefined)?.count
  );
  if (fbCount === 0) {
    const insertFb = db.prepare(`
      INSERT INTO event_feedback (event_id, student_name, roll_no, rating, review_text)
      VALUES (?, ?, ?, ?, ?)
    `);
    insertFb.run(
      'hackarena',
      'Aman Kumar',
      '230101',
      5,
      'Super smooth organization, fast Wi-Fi in computing center and instant QR gate verification!'
    );
    insertFb.run(
      'track-o-bot',
      'Priya Ranjan',
      '230223',
      5,
      'Track calibration and bench testing setup was well-planned by RoboGEC team.'
    );
    insertFb.run(
      'esports-bgmi',
      'Vikash Gupta',
      '230288',
      5,
      'Free entry with big-screen shoutcasting made the Erangel finals unforgettable!'
    );
  }
}

function syncTeamMembersRows(db: DatabaseSync, teamId: string): void {
  const row = db
    .prepare('SELECT team_id, leader_name, leader_roll, leader_phone, branch, members_json FROM team_registrations WHERE team_id = ?')
    .get(teamId) as SqlRow | undefined;
  if (!row) return;

  db.prepare('DELETE FROM team_members WHERE team_id = ?').run(teamId);
  const insertMember = db.prepare(`
    INSERT OR IGNORE INTO team_members (team_id, member_name, roll_no, branch, phone, is_leader, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const leaderBranch = asString(row.branch);
  insertMember.run(
    teamId,
    asString(row.leader_name),
    asString(row.leader_roll).trim().toUpperCase(),
    leaderBranch,
    asNullableString(row.leader_phone),
    1,
    0
  );

  try {
    const parsed: unknown = JSON.parse(asString(row.members_json, '[]'));
    if (Array.isArray(parsed)) {
      parsed.forEach((raw, idx) => {
        if (!raw || typeof raw !== 'object') return;
        const m = raw as Record<string, unknown>;
        const name = typeof m.name === 'string' ? m.name.trim() : '';
        const rollNo = typeof m.rollNo === 'string' ? m.rollNo.trim().toUpperCase() : '';
        if (!name || !rollNo) return;
        const branch = typeof m.branch === 'string' && m.branch.trim() ? m.branch.trim() : leaderBranch;
        const phone = typeof m.phone === 'string' && m.phone.trim() ? m.phone.trim() : null;
        insertMember.run(teamId, name, rollNo, branch, phone, 0, idx + 1);
      });
    }
  } catch {
    // Keep leader row even if legacy JSON is malformed
  }
}

function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as SqlRow[];
  if (!cols.some((c) => asString(c.name) === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

function runMigrations(db: DatabaseSync): void {
  const inquiryColumns = db.prepare('PRAGMA table_info(inquiries)').all() as SqlRow[];
  const existingCols = new Set(inquiryColumns.map((col) => asString(col.name)));
  if (!existingCols.has('admin_note')) {
    db.exec('ALTER TABLE inquiries ADD COLUMN admin_note TEXT;');
  }
  if (!existingCols.has('resolved_at')) {
    db.exec('ALTER TABLE inquiries ADD COLUMN resolved_at TEXT;');
  }

  db.exec(`
    CREATE TRIGGER IF NOT EXISTS trg_inquiries_resolved_at
    AFTER UPDATE OF status ON inquiries
    FOR EACH ROW
    WHEN NEW.status != OLD.status
    BEGIN
      UPDATE inquiries
      SET resolved_at = CASE WHEN NEW.status = 'resolved' THEN datetime('now') ELSE NULL END
      WHERE id = NEW.id;
    END;
  `);

  db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
    1,
    'Core fest schema, registrations, inquiries, activity feed, audit logs'
  );
  db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
    2,
    'Added campus_clubs, organizers, announcements, event_results, analytics views, and inquiry resolution triggers'
  );

  const hasV3 = asNumber(
    (db.prepare('SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 3').get() as SqlRow | undefined)?.c
  );
  if (hasV3 === 0) {
    db.prepare(`
      UPDATE organizers
      SET id = 'org-dilkhush', name = 'Dilkhush'
      WHERE id = 'org-aryan'
    `).run();
    db.prepare(`
      UPDATE organizers
      SET id = 'org-amrita', name = 'Amrita'
      WHERE id = 'org-aditya'
    `).run();
    db.prepare(`
      UPDATE organizers
      SET id = 'org-ashish', name = 'Ashish'
      WHERE id = 'org-vikash'
    `).run();
    db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
      3,
      'Updated footer organizer contacts to Dilkhush, Amrita, and Ashish'
    );
  }

  const hasV4 = asNumber(
    (db.prepare('SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 4').get() as SqlRow | undefined)?.c
  );
  if (hasV4 === 0) {
    db.prepare(`
      UPDATE organizers
      SET name = 'Dr. Anil Singh Yadav'
      WHERE id = 'org-principal'
    `).run();
    db.prepare(`
      UPDATE schedule_items
      SET description = REPLACE(description, 'Dr. Alok Kumar Singh', 'Dr. Anil Singh Yadav')
      WHERE description LIKE '%Dr. Alok Kumar Singh%'
    `).run();
    db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
      4,
      'Updated Chief Patron & Principal name to Dr. Anil Singh Yadav'
    );
  }

  const hasV5 = asNumber(
    (db.prepare('SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 5').get() as SqlRow | undefined)?.c
  );
  if (hasV5 === 0) {
    db.prepare(`
      UPDATE fest_info
      SET dates = 'September 28 - 29, 2026',
          updated_at = datetime('now')
      WHERE id = 1
    `).run();

    const eventsCount = asNumber(
      (db.prepare('SELECT COUNT(*) AS count FROM events').get() as SqlRow | undefined)?.count
    );
    if (eventsCount > 0) {
      db.prepare(`
        UPDATE events
        SET date = REPLACE(REPLACE(date, 'Nov 28', 'Sep 28'), 'Nov 29', 'Sep 29')
      `).run();
    }

    db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
      5,
      'Updated fest dates to September 28-29, 2026'
    );
  }

  const hasV6 = asNumber(
    (db.prepare('SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 6').get() as SqlRow | undefined)?.c
  );
  if (hasV6 === 0) {
    db.prepare(`
      UPDATE fest_info
      SET stats_json = ?,
          updated_at = datetime('now')
      WHERE id = 1
    `).run(JSON.stringify(FEST_INFO.stats));

    db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
      6,
      'Updated stats to 100+ Innovators and ₹10,000+ Prize Pool'
    );
  }

  const hasV7 = asNumber(
    (db.prepare('SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 7').get() as SqlRow | undefined)?.c
  );
  if (hasV7 === 0) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS team_registrations (
        team_id TEXT PRIMARY KEY,
        team_name TEXT NOT NULL,
        event_id TEXT NOT NULL,
        event_title TEXT NOT NULL,
        leader_name TEXT NOT NULL,
        leader_roll TEXT NOT NULL,
        leader_email TEXT NOT NULL,
        leader_phone TEXT NOT NULL,
        branch TEXT NOT NULL,
        year TEXT NOT NULL,
        members_json TEXT NOT NULL DEFAULT '[]',
        project_title TEXT,
        notes TEXT,
        status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'verified', 'cancelled')),
        checked_in INTEGER NOT NULL DEFAULT 0 CHECK (checked_in IN (0, 1)),
        checked_in_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE RESTRICT
      );
      CREATE INDEX IF NOT EXISTS idx_team_reg_event ON team_registrations(event_id);
      CREATE INDEX IF NOT EXISTS idx_team_reg_leader_roll ON team_registrations(leader_roll);
      CREATE INDEX IF NOT EXISTS idx_team_reg_created ON team_registrations(created_at DESC);
    `);

    db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
      7,
      'Added team_registrations table and indexes for fest team registrations'
    );
  }

  const hasV8 = asNumber(
    (db.prepare('SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 8').get() as SqlRow | undefined)?.c
  );
  if (hasV8 === 0) {
    const orgCount = asNumber((db.prepare('SELECT COUNT(*) AS count FROM organizers').get() as SqlRow | undefined)?.count);
    if (orgCount > 0) {
      db.prepare(`
        UPDATE organizers
        SET featured_footer = 0
      `).run();
      db.prepare(`
        DELETE FROM organizers
        WHERE id IN ('org-dilkhush', 'org-amrita', 'org-ashish', 'org-aryan', 'org-aditya', 'org-vikash', 'org-team-hunter')
      `).run();
      db.prepare(`
        INSERT OR REPLACE INTO organizers (id, name, role, department, phone, category, featured_footer, sort_order)
        VALUES ('org-supriya', 'Supriya Singh', 'Student Convenor & Lead Organizer', 'GEC Sheikhpura', '+91 98765 43210', 'student', 1, 1)
      `).run();
    }
    db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
      8,
      'Updated footer organizer contacts to Supriya Singh exclusively'
    );
  }

  const hasV9 = asNumber(
    (db.prepare('SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 9').get() as SqlRow | undefined)?.c
  );
  if (hasV9 === 0) {
    const festInfoCols = db.prepare('PRAGMA table_info(fest_info)').all() as SqlRow[];
    if (!festInfoCols.some((col) => asString(col.name) === 'linkedin')) {
      db.exec('ALTER TABLE fest_info ADD COLUMN linkedin TEXT;');
    }

    const orgCols = db.prepare('PRAGMA table_info(organizers)').all() as SqlRow[];
    if (!orgCols.some((col) => asString(col.name) === 'linkedin')) {
      db.exec('ALTER TABLE organizers ADD COLUMN linkedin TEXT;');
    }

    db.prepare(`
      UPDATE fest_info
      SET linkedin = ?
      WHERE id = 1
    `).run('https://www.linkedin.com/in/supriya-singh-6ba07a370/');

    db.prepare(`
      UPDATE organizers
      SET linkedin = ?
      WHERE id = 'org-supriya'
    `).run('https://www.linkedin.com/in/supriya-singh-6ba07a370/');

    db.prepare(`
      UPDATE passes
      SET price = 0, original_price = 0, is_popular = 1
    `).run();

    db.prepare(`
      UPDATE events
      SET entry_fee = 'FREE (100% Free Entry)'
      WHERE entry_fee LIKE '%Pass%' OR entry_fee LIKE '%₹%'
    `).run();

    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_team_reg_event_status ON team_registrations(event_id, status);
      CREATE INDEX IF NOT EXISTS idx_team_reg_checked_in ON team_registrations(checked_in);
      CREATE INDEX IF NOT EXISTS idx_registrations_checked_in ON registrations(checked_in);
      CREATE INDEX IF NOT EXISTS idx_inquiries_email ON inquiries(email);
    `);

    db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
      9,
      'Added linkedin columns, optimized WAL pragmas, updated free pass tiers, and added team composite indexes'
    );
  }

  const hasV10 = asNumber(
    (db.prepare('SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 10').get() as SqlRow | undefined)?.c
  );
  if (hasV10 === 0) {
    withTransaction(db, () => {
      // 1. Add updated_at audit columns to mutable tables
      for (const table of ['events', 'passes', 'registrations', 'team_registrations', 'inquiries'] as const) {
        ensureColumn(db, table, 'updated_at', 'TEXT');
        db.exec(`UPDATE ${table} SET updated_at = datetime('now') WHERE updated_at IS NULL;`);
      }

      // 2. Auto-touch triggers for updated_at
      for (const [table, pk] of [
        ['events', 'id'],
        ['passes', 'id'],
        ['registrations', 'reg_id'],
        ['team_registrations', 'team_id'],
        ['inquiries', 'id'],
      ] as const) {
        db.exec(`
          CREATE TRIGGER IF NOT EXISTS trg_${table}_touch
          AFTER UPDATE ON ${table}
          FOR EACH ROW
          WHEN NEW.updated_at IS OLD.updated_at OR NEW.updated_at IS NULL
          BEGIN
            UPDATE ${table} SET updated_at = datetime('now') WHERE ${pk} = NEW.${pk};
          END;
        `);
      }

      // 3. Backfill normalized team_members table from team_registrations
      const teams = db.prepare('SELECT team_id FROM team_registrations').all() as SqlRow[];
      for (const t of teams) {
        syncTeamMembersRows(db, asString(t.team_id));
      }

      // 4. Rebuild FTS5 search index for existing events
      db.exec('DELETE FROM events_fts;');
      db.exec(`
        INSERT INTO events_fts (event_id, title, tagline, category, description, venue)
        SELECT id, title, tagline, category, description, venue FROM events;
      `);

      // 5. Upgrade views to include exact participant counts & daily trend analytics
      db.exec(`
        DROP VIEW IF EXISTS v_event_overview;
        DROP VIEW IF EXISTS v_team_roster_summary;
        DROP VIEW IF EXISTS v_daily_registration_trend;

        CREATE VIEW v_team_roster_summary AS
        SELECT
          e.id AS event_id,
          e.title AS event_title,
          COUNT(DISTINCT CASE WHEN t.status != 'cancelled' THEN t.team_id END) AS total_squads,
          COALESCE(COUNT(DISTINCT CASE WHEN t.status = 'confirmed' THEN t.team_id END), 0) AS confirmed_squads,
          COALESCE(COUNT(DISTINCT CASE WHEN t.checked_in = 1 AND t.status != 'cancelled' THEN t.team_id END), 0) AS checked_in_squads,
          COALESCE(COUNT(CASE WHEN t.status != 'cancelled' THEN tm.id END), 0) AS total_participants
        FROM events e
        LEFT JOIN team_registrations t ON t.event_id = e.id
        LEFT JOIN team_members tm ON tm.team_id = t.team_id
        GROUP BY e.id, e.title, e.sort_order
        ORDER BY e.sort_order ASC;

        CREATE VIEW v_event_overview AS
        SELECT
          e.id AS event_id,
          e.title AS event_title,
          e.category AS category,
          e.featured AS featured,
          COALESCE(er.total_registrations, 0) AS solo_bookings,
          COALESCE(tr.total_squads, 0) AS active_squads,
          COALESCE(tr.total_participants, 0) AS squad_participants,
          COALESCE(tr.checked_in_squads, 0) AS checked_in_squads,
          (SELECT COUNT(*) FROM event_results res WHERE res.event_id = e.id) AS results_count
        FROM events e
        LEFT JOIN v_event_registration_summary er ON er.event_id = e.id
        LEFT JOIN v_team_roster_summary tr ON tr.event_id = e.id
        ORDER BY e.sort_order ASC;

        CREATE VIEW v_daily_registration_trend AS
        SELECT
          day,
          SUM(pass_count) AS pass_bookings,
          SUM(team_count) AS team_signups
        FROM (
          SELECT date(created_at) AS day, COUNT(*) AS pass_count, 0 AS team_count
          FROM registrations
          GROUP BY date(created_at)
          UNION ALL
          SELECT date(created_at) AS day, 0 AS pass_count, COUNT(*) AS team_count
          FROM team_registrations
          WHERE status != 'cancelled'
          GROUP BY date(created_at)
        )
        GROUP BY day
        ORDER BY day DESC;
      `);

      // 6. Clean up legacy paid-pass wording in existing seed records
      db.prepare(`
        UPDATE announcements
        SET message = 'All-Events Tech Passes and Esports Squad Slots are 100% Free (₹0) with instant HMAC-sealed QR verification.'
        WHERE message LIKE '%₹149%' OR message LIKE '%₹29%'
      `).run();

      db.prepare(`
        UPDATE faqs
        SET answer = 'All passes and team registrations are 100% FREE (₹0). Register through Team Register or Fest Passes on this portal to get your instant digital QR pass.'
        WHERE answer LIKE '%purchase%' AND (answer LIKE '%₹149%' OR answer LIKE '%₹29%')
      `).run();

      db.prepare(`
        UPDATE activity_feed
        SET action_text = REPLACE(REPLACE(REPLACE(action_text, 'booked All-Events Pass (₹149)', 'claimed All-Events Student Pass (Free)'), 'booked BGMI Esports Battle (₹29)', 'claimed E-Sports Squad Pass (BGMI Free)'), 'booked VIP All-Access Pass (₹199)', 'claimed Squad Leader & Innovator Pass (Free)')
        WHERE action_text LIKE '%₹149%' OR action_text LIKE '%₹29%' OR action_text LIKE '%₹199%'
      `).run();

      db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
        10,
        'Added normalized team_members table, FTS5 events search, unique expression indexes, updated_at triggers, analytics views, and free-pass seed sync'
      );
    });
  }

  const hasV11 = asNumber(
    (db.prepare('SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 11').get() as SqlRow | undefined)?.c
  );
  if (hasV11 === 0) {
    withTransaction(db, () => {
      // Remove legacy dummy phone placeholders from fest_info, organizers, and coordinators
      db.prepare(`
        UPDATE fest_info
        SET phone = '',
            student_convenor = 'Supriya Singh (Student Convenor)',
            updated_at = datetime('now')
        WHERE id = 1 AND (phone = '+91 6341 223010' OR student_convenor = '+91 98765 43210')
      `).run();

      db.prepare(`
        UPDATE organizers
        SET phone = ''
        WHERE phone IN ('+91 6341 223010', '+91 98765 43210')
      `).run();

      // Sync updated coordinator desk locations onto existing events
      const coordInsert = db.prepare(
        'INSERT INTO event_coordinators (event_id, name, contact, sort_order) VALUES (?, ?, ?, ?)'
      );
      for (const ev of FEST_EVENTS) {
        const hasDummyPhone = asNumber(
          (db.prepare("SELECT COUNT(*) AS c FROM event_coordinators WHERE event_id = ? AND contact LIKE '+91 98765%'").get(ev.id) as SqlRow | undefined)?.c
        );
        if (hasDummyPhone > 0) {
          db.prepare('DELETE FROM event_coordinators WHERE event_id = ?').run(ev.id);
          ev.coordinators.forEach((coord, idx) => coordInsert.run(ev.id, coord.name, coord.contact, idx));
        }
      }

      // Sync free pass catalog metadata and features if DB has pre-free passes
      const passRowsExist = asNumber((db.prepare('SELECT COUNT(*) AS c FROM passes').get() as SqlRow | undefined)?.c);
      if (passRowsExist > 0) {
        const upsertPass = db.prepare(`
          UPDATE passes
          SET name = ?, tagline = ?, price = ?, original_price = ?, is_popular = ?, access_scope = ?
          WHERE id = ?
        `);
        const delPassFeat = db.prepare('DELETE FROM pass_features WHERE pass_id = ?');
        const insPassFeat = db.prepare('INSERT INTO pass_features (pass_id, feature_text, sort_order) VALUES (?, ?, ?)');
        for (const pass of FEST_PASSES) {
          upsertPass.run(
            pass.name,
            pass.tagline,
            pass.price,
            pass.originalPrice,
            pass.isPopular ? 1 : 0,
            pass.accessScope,
            pass.id
          );
          delPassFeat.run(pass.id);
          pass.features.forEach((f, idx) => insPassFeat.run(pass.id, f, idx));
        }
      }

      // Ensure all 16 official schedule slots exist without overwriting custom admin items
      const schedCount = asNumber((db.prepare('SELECT COUNT(*) AS c FROM schedule_items').get() as SqlRow | undefined)?.c);
      if (schedCount > 0) {
        const insertSched = db.prepare(`
          INSERT OR IGNORE INTO schedule_items (id, day, time, title, category, venue, description, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);
        FEST_SCHEDULE.forEach((item, index) => {
          const existsTitle = db.prepare('SELECT 1 FROM schedule_items WHERE title = ? LIMIT 1').get(item.title);
          if (!existsTitle) {
            insertSched.run(
              `${item.day === 'Day 2' ? 'day2' : 'day1'}-sync-${index + 1}`,
              item.day,
              item.time,
              item.title,
              item.category,
              item.venue,
              item.description,
              index
            );
          }
        });
        // Update Valedictory prize wording if still old
        db.prepare(`
          UPDATE schedule_items
          SET description = REPLACE(description, '₹10,000 cash prizes', '₹10,000+ cash rewards pool')
          WHERE title LIKE 'Grand Valedictory%'
        `).run();
      }

      db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
        11,
        'Synced 100% free pass catalog, removed dummy phone placeholders, and added missing schedule tracks'
      );
    });
  }

  const hasV12 = asNumber(
    (db.prepare('SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 12').get() as SqlRow | undefined)?.c
  );
  if (hasV12 === 0) {
    withTransaction(db, () => {
      db.exec(`
        DROP VIEW IF EXISTS v_event_rating_summary;
        CREATE VIEW v_event_rating_summary AS
        SELECT
          e.id AS event_id,
          e.title AS event_title,
          COUNT(f.id) AS total_reviews,
          ROUND(COALESCE(AVG(f.rating), 0), 2) AS avg_rating
        FROM events e
        LEFT JOIN event_feedback f ON f.event_id = e.id
        GROUP BY e.id, e.title, e.sort_order
        ORDER BY e.sort_order ASC;

        CREATE TRIGGER IF NOT EXISTS trg_leaderboard_touch
        AFTER UPDATE ON leaderboard_entries
        FOR EACH ROW
        WHEN NEW.updated_at = OLD.updated_at
        BEGIN
          UPDATE leaderboard_entries SET updated_at = datetime('now') WHERE id = NEW.id;
        END;
      `);

      seedCommunityEnhancements(db);

      db.prepare('INSERT OR IGNORE INTO schema_migrations (version, description) VALUES (?, ?)').run(
        12,
        'Added leaderboard_entries, gallery_photos, event_feedback, coordinator_keys, and rating summary view'
      );
    });
  }
}

export function initDatabase(customPath?: string): DatabaseSync {
  if (dbInstance && !customPath) {
    return dbInstance;
  }

  if (dbInstance && customPath) {
    closeDatabase();
  }

  const targetPath = customPath ?? getServerConfig().dbPath;
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA trusted_schema = OFF;');
  db.exec('PRAGMA wal_autocheckpoint = 1000;');
  db.exec('PRAGMA temp_store = MEMORY;');
  db.exec('PRAGMA cache_size = -64000;');
  db.exec('PRAGMA mmap_size = 268435456;');

  const schemaSql = fs.readFileSync(path.join(DB_MODULE_DIR, 'schema.sql'), 'utf8');
  db.exec(schemaSql);
  runMigrations(db);
  seedFestData(db);

  dbInstance = db;
  activeDbPath = targetPath;
  return db;
}

export function closeDatabase(): void {
  if (dbInstance) {
    try {
      dbInstance.exec('PRAGMA optimize;');
    } catch {
      // Ignore optimize errors during shutdown
    }
    try {
      dbInstance.close();
    } catch {
      // Ignore already closed instance
    }
    dbInstance = null;
    activeDbPath = ':memory:';
  }
}

export function getDb(): DatabaseSync {
  return dbInstance ?? initDatabase();
}

export function getFestInfo(): FestInfoPayload {
  const db = getDb();
  const row = db.prepare('SELECT * FROM fest_info WHERE id = 1').get() as SqlRow | undefined;
  if (!row) {
    return FEST_INFO;
  }
  let parsedStats: FestStat[] = FEST_INFO.stats;
  try {
    const candidate: unknown = JSON.parse(asString(row.stats_json, '[]'));
    if (Array.isArray(candidate)) {
      parsedStats = candidate as FestStat[];
    }
  } catch {
    parsedStats = FEST_INFO.stats;
  }

  return {
    name: asString(row.name, FEST_INFO.name),
    shortName: FEST_INFO.shortName,
    tagline: asString(row.tagline, FEST_INFO.tagline),
    subtitle: FEST_INFO.subtitle,
    collegeName: asString(row.college_name, FEST_INFO.collegeName),
    shortCollegeName: asString(row.short_college, FEST_INFO.shortCollegeName),
    dates: asString(row.dates, FEST_INFO.dates),
    venue: asString(row.venue, FEST_INFO.venue),
    stats: parsedStats,
    contacts: {
      email: asString(row.email, FEST_INFO.contacts.email),
      phone: asString(row.phone, FEST_INFO.contacts.phone),
      studentConvenor: asString(row.student_convenor, FEST_INFO.contacts.studentConvenor),
      telegram: asString(row.telegram, FEST_INFO.contacts.telegram),
      linkedin: asString(row.linkedin, FEST_INFO.contacts.linkedin),
    },
  };
}

export function updateFestInfo(input: UpdateFestInfoInput): FestInfoPayload {
  const db = getDb();
  const current = getFestInfo();
  db.prepare(`
    UPDATE fest_info
    SET tagline = ?, dates = ?, venue = ?, email = ?, phone = ?,
        student_convenor = ?, telegram = ?, linkedin = ?, updated_at = datetime('now')
    WHERE id = 1
  `).run(
    input.tagline?.trim() || current.tagline,
    input.dates?.trim() || current.dates,
    input.venue?.trim() || current.venue,
    input.email?.trim() || current.contacts.email,
    input.phone?.trim() || current.contacts.phone,
    input.studentConvenor?.trim() || current.contacts.studentConvenor,
    input.telegram?.trim() || current.contacts.telegram,
    input.linkedin?.trim() || current.contacts.linkedin
  );
  return getFestInfo();
}

function hydrateEventRows(db: DatabaseSync, eventRows: SqlRow[]): FestEvent[] {
  const rulesRows = db.prepare('SELECT event_id, rule_text FROM event_rules ORDER BY sort_order ASC, id ASC').all() as SqlRow[];
  const coordRows = db.prepare('SELECT event_id, name, contact FROM event_coordinators ORDER BY sort_order ASC, id ASC').all() as SqlRow[];

  const rulesMap = new Map<string, string[]>();
  for (const r of rulesRows) {
    const eid = asString(r.event_id);
    const list = rulesMap.get(eid) ?? [];
    list.push(asString(r.rule_text));
    rulesMap.set(eid, list);
  }

  const coordMap = new Map<string, { name: string; contact: string }[]>();
  for (const c of coordRows) {
    const eid = asString(c.event_id);
    const list = coordMap.get(eid) ?? [];
    list.push({ name: asString(c.name), contact: asString(c.contact) });
    coordMap.set(eid, list);
  }

  return eventRows.map((row) => {
    const id = asString(row.id);
    return {
      id,
      title: asString(row.title),
      tagline: asString(row.tagline),
      category: asString(row.category) as FestEvent['category'],
      date: asString(row.date),
      time: asString(row.time),
      venue: asString(row.venue),
      image: asString(row.image),
      description: asString(row.description),
      teamSize: asString(row.team_size),
      entryFee: asString(row.entry_fee),
      prizes: asString(row.prizes),
      rules: rulesMap.get(id) ?? [],
      coordinators: coordMap.get(id) ?? [],
      featured: asNumber(row.featured) === 1,
    };
  });
}

export function listEvents(filters?: { category?: string; q?: string }): FestEvent[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: string[] = [];

  if (filters?.category && filters.category !== 'All') {
    clauses.push('e.category = ?');
    params.push(filters.category);
  }

  let joinFts = false;
  if (filters?.q && filters.q.trim() !== '') {
    const rawQuery = filters.q.trim();
    const tokens = rawQuery
      .split(/\s+/)
      .map((t) => t.replace(/[^a-zA-Z0-9]/g, ''))
      .filter((t) => t.length >= 2);

    if (tokens.length > 0 && tokens.join('').length === rawQuery.replace(/[\s-]/g, '').length) {
      // Use FTS5 prefix search for word/alphanumeric queries
      joinFts = true;
      const ftsMatch = tokens.map((t) => `"${t}"*`).join(' AND ');
      clauses.push('events_fts MATCH ?');
      params.push(ftsMatch);
    } else {
      const pattern = `%${rawQuery.toLowerCase()}%`;
      clauses.push('(LOWER(e.title) LIKE ? OR LOWER(e.tagline) LIKE ? OR LOWER(e.description) LIKE ? OR LOWER(e.venue) LIKE ?)');
      params.push(pattern, pattern, pattern, pattern);
    }
  }

  const fromSql = joinFts
    ? 'FROM events e JOIN events_fts ON events_fts.event_id = e.id'
    : 'FROM events e';
  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const orderSql = joinFts
    ? 'ORDER BY bm25(events_fts), e.sort_order ASC'
    : 'ORDER BY e.sort_order ASC, e.created_at ASC';

  let rows: SqlRow[];
  try {
    rows = db.prepare(`SELECT e.* ${fromSql} ${whereSql} ${orderSql}`).all(...params) as SqlRow[];
  } catch {
    // Graceful LIKE fallback if FTS query syntax is rejected
    const fallbackPattern = `%${(filters?.q ?? '').trim().toLowerCase()}%`;
    const fbClauses: string[] = [];
    const fbParams: string[] = [];
    if (filters?.category && filters.category !== 'All') {
      fbClauses.push('category = ?');
      fbParams.push(filters.category);
    }
    if (fallbackPattern !== '%%') {
      fbClauses.push('(LOWER(title) LIKE ? OR LOWER(tagline) LIKE ? OR LOWER(description) LIKE ? OR LOWER(venue) LIKE ?)');
      fbParams.push(fallbackPattern, fallbackPattern, fallbackPattern, fallbackPattern);
    }
    const fbWhere = fbClauses.length > 0 ? `WHERE ${fbClauses.join(' AND ')}` : '';
    rows = db.prepare(`SELECT * FROM events ${fbWhere} ORDER BY sort_order ASC, created_at ASC`).all(...fbParams) as SqlRow[];
  }

  return hydrateEventRows(db, rows);
}

export function getEventById(id: string): FestEvent | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as SqlRow | undefined;
  if (!row) return null;
  return hydrateEventRows(db, [row])[0] ?? null;
}

export function createEvent(input: CreateEventInput): FestEvent {
  const db = getDb();
  withTransaction(db, () => {
    const maxSort = asNumber((db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM events').get() as SqlRow | undefined)?.m);
    db.prepare(`
      INSERT INTO events (
        id, title, tagline, category, date, time, venue, image,
        description, team_size, entry_fee, prizes, featured, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.id,
      input.title,
      input.tagline,
      input.category,
      input.date,
      input.time,
      input.venue,
      input.image,
      input.description,
      input.teamSize,
      input.entryFee,
      input.prizes,
      input.featured ? 1 : 0,
      maxSort + 1
    );

    const insertRule = db.prepare('INSERT INTO event_rules (event_id, rule_text, sort_order) VALUES (?, ?, ?)');
    input.rules.forEach((rule, idx) => insertRule.run(input.id, rule, idx));

    const insertCoord = db.prepare('INSERT INTO event_coordinators (event_id, name, contact, sort_order) VALUES (?, ?, ?, ?)');
    input.coordinators.forEach((c, idx) => insertCoord.run(input.id, c.name, c.contact, idx));
  });

  const created = getEventById(input.id);
  if (!created) {
    throw new Error('Failed to load newly created event');
  }
  return created;
}

export function deleteEvent(id: string): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM events WHERE id = ?').run(id);
  return info.changes > 0;
}

export function updateEvent(
  id: string,
  input: Partial<Omit<CreateEventInput, 'id'>>
): FestEvent | null {
  const existing = getEventById(id);
  if (!existing) return null;

  const db = getDb();
  withTransaction(db, () => {
    db.prepare(`
      UPDATE events
      SET title = ?, tagline = ?, category = ?, date = ?, time = ?, venue = ?,
          image = ?, description = ?, team_size = ?, entry_fee = ?, prizes = ?, featured = ?
      WHERE id = ?
    `).run(
      input.title?.trim() ?? existing.title,
      input.tagline?.trim() ?? existing.tagline,
      input.category ?? existing.category,
      input.date?.trim() ?? existing.date,
      input.time?.trim() ?? existing.time,
      input.venue?.trim() ?? existing.venue,
      input.image?.trim() ?? existing.image,
      input.description?.trim() ?? existing.description,
      input.teamSize?.trim() ?? existing.teamSize,
      input.entryFee?.trim() ?? existing.entryFee,
      input.prizes?.trim() ?? existing.prizes,
      input.featured !== undefined ? (input.featured ? 1 : 0) : existing.featured ? 1 : 0,
      id
    );

    if (input.rules) {
      db.prepare('DELETE FROM event_rules WHERE event_id = ?').run(id);
      const insertRule = db.prepare('INSERT INTO event_rules (event_id, rule_text, sort_order) VALUES (?, ?, ?)');
      input.rules.forEach((rule, idx) => insertRule.run(id, rule, idx));
    }

    if (input.coordinators) {
      db.prepare('DELETE FROM event_coordinators WHERE event_id = ?').run(id);
      const insertCoord = db.prepare('INSERT INTO event_coordinators (event_id, name, contact, sort_order) VALUES (?, ?, ?, ?)');
      input.coordinators.forEach((c, idx) => insertCoord.run(id, c.name, c.contact, idx));
    }
  });

  return getEventById(id);
}

export function getEventStats(eventId: string): {
  eventId: string;
  eventTitle: string;
  totalRegistrations: number;
  checkedInCount: number;
} | null {
  const db = getDb();
  const row = db
    .prepare(
      'SELECT event_id, event_title, total_registrations, checked_in_count FROM v_event_registration_summary WHERE event_id = ?'
    )
    .get(eventId) as SqlRow | undefined;

  if (!row) return null;

  return {
    eventId: asString(row.event_id),
    eventTitle: asString(row.event_title),
    totalRegistrations: asNumber(row.total_registrations),
    checkedInCount: asNumber(row.checked_in_count),
  };
}

export function listPasses(): FestPass[] {
  const db = getDb();
  const passRows = db.prepare('SELECT * FROM passes ORDER BY sort_order ASC').all() as SqlRow[];
  const featRows = db.prepare('SELECT pass_id, feature_text FROM pass_features ORDER BY sort_order ASC, id ASC').all() as SqlRow[];

  const featMap = new Map<string, string[]>();
  for (const row of featRows) {
    const pid = asString(row.pass_id);
    const list = featMap.get(pid) ?? [];
    list.push(asString(row.feature_text));
    featMap.set(pid, list);
  }

  return passRows.map((row) => {
    const id = asString(row.id);
    return {
      id,
      name: asString(row.name),
      tagline: asString(row.tagline),
      price: asNumber(row.price),
      originalPrice: asNumber(row.original_price),
      isPopular: asNumber(row.is_popular) === 1,
      accessScope: asString(row.access_scope),
      features: featMap.get(id) ?? [],
    };
  });
}

export function updatePass(id: string, patch: UpdatePassInput): FestPass | null {
  const existing = listPasses().find((p) => p.id === id);
  if (!existing) return null;

  const db = getDb();
  withTransaction(db, () => {
    const nextPopular = patch.isPopular !== undefined ? patch.isPopular : Boolean(existing.isPopular);
    db.prepare(`
      UPDATE passes
      SET name = ?, tagline = ?, price = ?, original_price = ?, is_popular = ?, access_scope = ?
      WHERE id = ?
    `).run(
      patch.name?.trim() ?? existing.name,
      patch.tagline?.trim() ?? existing.tagline,
      patch.price ?? existing.price,
      patch.originalPrice ?? existing.originalPrice,
      nextPopular ? 1 : 0,
      patch.accessScope?.trim() ?? existing.accessScope,
      id
    );

    if (patch.features && patch.features.length > 0) {
      db.prepare('DELETE FROM pass_features WHERE pass_id = ?').run(id);
      const insertFeat = db.prepare('INSERT INTO pass_features (pass_id, feature_text, sort_order) VALUES (?, ?, ?)');
      patch.features.forEach((feat, idx) => insertFeat.run(id, feat.trim(), idx));
    }
  });

  return listPasses().find((p) => p.id === id) ?? null;
}

export function listSchedule(day?: 'Day 1' | 'Day 2'): ScheduleItemRecord[] {
  const db = getDb();
  const rows = day
    ? (db.prepare('SELECT * FROM schedule_items WHERE day = ? ORDER BY sort_order ASC').all(day) as SqlRow[])
    : (db.prepare('SELECT * FROM schedule_items ORDER BY sort_order ASC').all() as SqlRow[]);

  return rows.map((row) => ({
    id: asString(row.id),
    day: asString(row.day) as 'Day 1' | 'Day 2',
    time: asString(row.time),
    title: asString(row.title),
    category: asString(row.category),
    venue: asString(row.venue),
    description: asString(row.description),
  }));
}

export function createScheduleItem(input: CreateScheduleInput): ScheduleItemRecord {
  const db = getDb();
  const maxSort = asNumber((db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM schedule_items').get() as SqlRow | undefined)?.m);
  const id = input.id?.trim() || `${input.day === 'Day 2' ? 'day2' : 'day1'}-${Date.now()}`;
  db.prepare(`
    INSERT INTO schedule_items (id, day, time, title, category, venue, description, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.day,
    input.time.trim(),
    input.title.trim(),
    input.category.trim(),
    input.venue.trim(),
    input.description.trim(),
    maxSort + 1
  );
  return {
    id,
    day: input.day,
    time: input.time.trim(),
    title: input.title.trim(),
    category: input.category.trim(),
    venue: input.venue.trim(),
    description: input.description.trim(),
  };
}

export function deleteScheduleItem(id: string): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM schedule_items WHERE id = ?').run(id);
  return info.changes > 0;
}

export function updateScheduleItem(
  id: string,
  patch: Partial<Omit<CreateScheduleInput, 'id'>>
): ScheduleItemRecord | null {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM schedule_items WHERE id = ?').get(id) as SqlRow | undefined;
  if (!existing) return null;

  const day = patch.day ?? (asString(existing.day) as 'Day 1' | 'Day 2');
  const time = patch.time?.trim() ?? asString(existing.time);
  const title = patch.title?.trim() ?? asString(existing.title);
  const category = patch.category?.trim() ?? asString(existing.category);
  const venue = patch.venue?.trim() ?? asString(existing.venue);
  const description = patch.description?.trim() ?? asString(existing.description);

  db.prepare(`
    UPDATE schedule_items
    SET day = ?, time = ?, title = ?, category = ?, venue = ?, description = ?
    WHERE id = ?
  `).run(day, time, title, category, venue, description, id);

  return { id, day, time, title, category, venue, description };
}

export function listFaqs(): FaqItem[] {
  const db = getDb();
  const rows = db.prepare('SELECT id, question, answer FROM faqs ORDER BY sort_order ASC, id ASC').all() as SqlRow[];
  return rows.map((row) => ({
    id: asNumber(row.id),
    q: asString(row.question),
    a: asString(row.answer),
  }));
}

export function createFaq(input: { q: string; a: string }): FaqItem {
  const db = getDb();
  const maxSort = asNumber((db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM faqs').get() as SqlRow | undefined)?.m);
  const info = db
    .prepare('INSERT INTO faqs (question, answer, sort_order) VALUES (?, ?, ?)')
    .run(input.q.trim(), input.a.trim(), maxSort + 1);
  return {
    id: Number(info.lastInsertRowid),
    q: input.q.trim(),
    a: input.a.trim(),
  };
}

export function updateFaq(id: number, patch: { q?: string; a?: string }): FaqItem | null {
  const db = getDb();
  const existing = db.prepare('SELECT id, question, answer FROM faqs WHERE id = ?').get(id) as SqlRow | undefined;
  if (!existing) return null;
  const q = patch.q?.trim() ?? asString(existing.question);
  const a = patch.a?.trim() ?? asString(existing.answer);
  db.prepare('UPDATE faqs SET question = ?, answer = ? WHERE id = ?').run(q, a, id);
  return { id, q, a };
}

export function deleteFaq(id: number): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listActivity(limit = 10): ActivityItem[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT id, actor_name, branch, action_text, time_label, created_at FROM activity_feed ORDER BY id DESC LIMIT ?')
    .all(limit) as SqlRow[];
  return rows.map((row) => ({
    id: asNumber(row.id),
    name: asString(row.actor_name),
    branch: asString(row.branch),
    action: asString(row.action_text),
    time: asString(row.time_label),
    createdAt: asString(row.created_at),
  }));
}

function mapRegistrationRow(row: SqlRow): RegistrationRecord {
  const regId = asString(row.reg_id);
  const passId = asString(row.pass_id);
  const rollNo = asString(row.roll_no);
  const email = asString(row.email);

  return {
    regId,
    passId,
    passName: asString(row.pass_name),
    price: asNumber(row.price),
    eventId: asNullableString(row.event_id),
    eventTitle: asNullableString(row.event_title),
    fullName: asString(row.full_name),
    rollNo,
    branch: asString(row.branch),
    year: asString(row.year),
    phone: asString(row.phone),
    email,
    teamName: asNullableString(row.team_name),
    verifyCode: computePassVerifyCode(regId, passId, rollNo, email),
    checkedIn: asNumber(row.checked_in) === 1,
    checkedInAt: asNullableString(row.checked_in_at),
    bookedAt: asString(row.booked_at),
    createdAt: asString(row.created_at),
  };
}

export class DuplicateRegistrationError extends Error {
  readonly existingRegId: string;
  constructor(existingRegId: string, message: string) {
    super(message);
    this.existingRegId = existingRegId;
  }
}

export function createRegistration(input: CreateRegistrationInput): RegistrationRecord {
  const db = getDb();
  const passRow = db.prepare('SELECT id, name, price FROM passes WHERE id = ?').get(input.passId) as SqlRow | undefined;
  if (!passRow) {
    throw new Error(`Unknown pass tier: ${input.passId}`);
  }

  let eventTitle: string | null = null;
  let resolvedEventId: string | null = null;
  if (input.eventId) {
    const evRow = db.prepare('SELECT id, title FROM events WHERE id = ?').get(input.eventId) as SqlRow | undefined;
    if (!evRow) {
      throw new Error(`Unknown event id: ${input.eventId}`);
    }
    resolvedEventId = asString(evRow.id);
    eventTitle = asString(evRow.title);
  }

  const normalizedRoll = input.rollNo.trim().toUpperCase();
  const normalizedEmail = input.email.trim().toLowerCase();

  return withTransaction(db, () => {
    const duplicate = db
      .prepare('SELECT reg_id FROM registrations WHERE pass_id = ? AND (UPPER(roll_no) = ? OR LOWER(email) = ?) LIMIT 1')
      .get(input.passId, normalizedRoll, normalizedEmail) as SqlRow | undefined;

    if (duplicate) {
      const existingId = asString(duplicate.reg_id);
      throw new DuplicateRegistrationError(
        existingId,
        `A ${asString(passRow.name)} pass is already registered under Roll No or Email (${existingId}). Use Verify Pass to view it.`
      );
    }

    let regId = '';
    const checkExists = db.prepare('SELECT 1 FROM registrations WHERE reg_id = ?');
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = `TS26-GECS-${randomInt(10000, 100000)}`;
      if (!checkExists.get(candidate)) {
        regId = candidate;
        break;
      }
    }
    if (!regId) {
      throw new Error('Could not allocate unique registration ID');
    }

    const passName = asString(passRow.name);
    const price = asNumber(passRow.price);
    const bookedAt = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    db.prepare(`
      INSERT INTO registrations (
        reg_id, pass_id, pass_name, price, event_id, event_title,
        full_name, roll_no, branch, year, phone, email, team_name, booked_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      regId,
      input.passId,
      passName,
      price,
      resolvedEventId,
      eventTitle,
      input.fullName.trim(),
      normalizedRoll,
      input.branch.trim(),
      input.year.trim(),
      input.phone.trim(),
      normalizedEmail,
      input.teamName?.trim() || null,
      bookedAt
    );

    const shortBranch = input.branch.includes('(')
      ? input.branch.slice(input.branch.indexOf('(') + 1, input.branch.indexOf(')'))
      : input.branch;
    const actionText = eventTitle
      ? `registered for ${eventTitle} (${passName})`
      : price > 0
        ? `booked ${passName} (₹${price})`
        : `claimed free ${passName}`;

    db.prepare(
      'INSERT INTO activity_feed (actor_name, branch, action_text, time_label) VALUES (?, ?, ?, ?)'
    ).run(input.fullName.trim(), shortBranch, actionText, 'Just now');

    const created = db.prepare('SELECT * FROM registrations WHERE reg_id = ?').get(regId) as SqlRow | undefined;
    if (!created) {
      throw new Error('Failed to retrieve saved registration');
    }
    return mapRegistrationRow(created);
  });
}

export function verifyRegistrations(query: string): RegistrationRecord[] {
  const db = getDb();
  const clean = query.trim();
  if (!clean) return [];
  const rows = db
    .prepare(
      `SELECT * FROM registrations
       WHERE UPPER(reg_id) = UPPER(?) OR UPPER(roll_no) = UPPER(?) OR LOWER(email) = LOWER(?)
       ORDER BY created_at DESC`
    )
    .all(clean, clean, clean) as SqlRow[];
  return rows.map(mapRegistrationRow);
}

export function getRegistrationById(regId: string): RegistrationRecord | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM registrations WHERE UPPER(reg_id) = UPPER(?)')
    .get(regId.trim()) as SqlRow | undefined;
  return row ? mapRegistrationRow(row) : null;
}

export function updateRegistration(
  regId: string,
  patch: { teamName?: string | null; phone?: string; branch?: string; year?: string }
): RegistrationRecord | null {
  const existing = getRegistrationById(regId);
  if (!existing) return null;
  const db = getDb();
  db.prepare(`
    UPDATE registrations
    SET team_name = ?, phone = ?, branch = ?, year = ?
    WHERE reg_id = ?
  `).run(
    patch.teamName !== undefined ? (patch.teamName?.trim() || null) : existing.teamName,
    patch.phone?.trim() || existing.phone,
    patch.branch?.trim() || existing.branch,
    patch.year?.trim() || existing.year,
    existing.regId
  );
  return getRegistrationById(existing.regId);
}

export function queryRegistrations(options?: {
  q?: string;
  passId?: string;
  checkedIn?: boolean;
  page?: number;
  limit?: number;
}): {
  items: RegistrationRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const db = getDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (options?.passId) {
    clauses.push('pass_id = ?');
    params.push(options.passId);
  }
  if (typeof options?.checkedIn === 'boolean') {
    clauses.push('checked_in = ?');
    params.push(options.checkedIn ? 1 : 0);
  }
  const cleanQ = options?.q?.trim().toLowerCase();
  if (cleanQ) {
    clauses.push(
      '(LOWER(reg_id) LIKE ? OR LOWER(full_name) LIKE ? OR LOWER(roll_no) LIKE ? OR LOWER(email) LIKE ? OR LOWER(branch) LIKE ?)'
    );
    const pattern = `%${cleanQ}%`;
    params.push(pattern, pattern, pattern, pattern, pattern);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const total = asNumber(
    (db.prepare(`SELECT COUNT(*) AS c FROM registrations ${whereSql}`).get(...params) as SqlRow | undefined)?.c
  );
  const limit = Math.min(Math.max(options?.limit ?? 25, 1), 100);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(Math.max(options?.page ?? 1, 1), totalPages);
  const offset = (page - 1) * limit;

  const rows = db
    .prepare(`SELECT * FROM registrations ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as SqlRow[];

  return {
    items: rows.map(mapRegistrationRow),
    total,
    page,
    limit,
    totalPages,
  };
}

function sanitizeCsvField(value: string | number | boolean | null): string {
  const raw = String(value ?? '');
  const isSafeSignedNumber = /^[+-]?\d[\d\s()-]*$/.test(raw);
  const guarded =
    !isSafeSignedNumber && /^[=@\t\r+-]/.test(raw) ? `'${raw}` : raw;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function exportRegistrationsCsv(): string {
  const db = getDb();
  const rows = (db.prepare('SELECT * FROM registrations ORDER BY created_at DESC').all() as SqlRow[]).map(mapRegistrationRow);
  const headers = [
    'RegID',
    'FullName',
    'RollNo',
    'Branch',
    'Year',
    'PassID',
    'PassName',
    'Price',
    'Event',
    'Team',
    'Phone',
    'Email',
    'VerifyCode',
    'CheckedIn',
    'CheckedInAt',
    'BookedAt',
    'CreatedAt',
  ];

  const lines = rows.map((r) =>
    [
      r.regId,
      r.fullName,
      r.rollNo,
      r.branch,
      r.year,
      r.passId,
      r.passName,
      r.price,
      r.eventTitle,
      r.teamName,
      r.phone,
      r.email,
      r.verifyCode,
      r.checkedIn,
      r.checkedInAt,
      r.bookedAt,
      r.createdAt,
    ]
      .map(sanitizeCsvField)
      .join(',')
  );

  return [headers.join(','), ...lines].join('\r\n');
}

export function setRegistrationCheckIn(regId: string, checkedIn: boolean): RegistrationRecord | null {
  const db = getDb();
  const timestamp = checkedIn ? new Date().toISOString() : null;
  const info = db
    .prepare('UPDATE registrations SET checked_in = ?, checked_in_at = ? WHERE reg_id = ?')
    .run(checkedIn ? 1 : 0, timestamp, regId);
  if (info.changes === 0) return null;
  const updated = db.prepare('SELECT * FROM registrations WHERE reg_id = ?').get(regId) as SqlRow | undefined;
  return updated ? mapRegistrationRow(updated) : null;
}

export function deleteRegistration(regId: string): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM registrations WHERE reg_id = ?').run(regId);
  return info.changes > 0;
}

function mapTeamRegistrationRow(row: SqlRow): TeamRegistrationRecord {
  let members: TeamMember[] = [];
  try {
    const rawMembers: unknown = JSON.parse(asString(row.members_json, '[]'));
    if (Array.isArray(rawMembers)) {
      members = (rawMembers as Record<string, unknown>[]).map((m) => ({
        name: typeof m.name === 'string' ? m.name : String(m.name ?? ''),
        rollNo: typeof m.rollNo === 'string' ? m.rollNo : String(m.rollNo ?? ''),
        branch: typeof m.branch === 'string' ? m.branch : undefined,
        phone: typeof m.phone === 'string' ? m.phone : undefined,
      }));
    }
  } catch {
    members = [];
  }

  return {
    teamId: asString(row.team_id),
    teamName: asString(row.team_name),
    eventId: asString(row.event_id),
    eventTitle: asString(row.event_title),
    leaderName: asString(row.leader_name),
    leaderRoll: asString(row.leader_roll),
    leaderEmail: asString(row.leader_email),
    leaderPhone: asString(row.leader_phone),
    branch: asString(row.branch),
    year: asString(row.year),
    members,
    projectTitle: asNullableString(row.project_title),
    notes: asNullableString(row.notes),
    status: (asString(row.status, 'confirmed') as 'confirmed' | 'verified' | 'cancelled'),
    checkedIn: asNumber(row.checked_in) === 1,
    checkedInAt: asNullableString(row.checked_in_at),
    createdAt: asString(row.created_at),
  };
}

export function createTeamRegistration(input: CreateTeamRegistrationInput): TeamRegistrationRecord {
  const db = getDb();
  const evRow = db.prepare('SELECT id, title FROM events WHERE id = ?').get(input.eventId) as SqlRow | undefined;
  if (!evRow) {
    throw new Error(`Unknown event: ${input.eventId}`);
  }
  const eventTitle = asString(evRow.title);

  const cleanTeamName = input.teamName.trim();
  const cleanRoll = input.leaderRoll.trim().toUpperCase();
  const cleanEmail = input.leaderEmail.trim().toLowerCase();

  // Deduplicate members within the same squad (and never duplicate the leader)
  const seenRolls = new Set<string>([cleanRoll]);
  const sanitizedMembers: TeamMember[] = [];
  for (const m of input.members) {
    const mName = m.name.trim();
    const mRoll = m.rollNo.trim().toUpperCase();
    if (!mName || !mRoll) continue;
    if (seenRolls.has(mRoll)) {
      throw new Error(`Duplicate roll number '${mRoll}' within the same team roster.`);
    }
    seenRolls.add(mRoll);
    sanitizedMembers.push({
      name: mName,
      rollNo: mRoll,
      branch: (m.branch || input.branch).trim(),
      phone: m.phone ? m.phone.trim() : undefined,
    });
  }

  return withTransaction(db, () => {
    const existing = db.prepare(`
      SELECT team_id, team_name, leader_roll
      FROM team_registrations
      WHERE event_id = ?
        AND status != 'cancelled'
        AND (UPPER(leader_roll) = ? OR LOWER(team_name) = ?)
      LIMIT 1
    `).get(input.eventId, cleanRoll, cleanTeamName.toLowerCase()) as SqlRow | undefined;

    if (existing) {
      const existingId = asString(existing.team_id);
      throw new DuplicateTeamRegistrationError(
        existingId,
        `Team '${cleanTeamName}' or Leader Roll '${cleanRoll}' is already registered for ${eventTitle} (Team ID: ${existingId}).`
      );
    }

    // Check normalized team_members table so no student joins two active squads in the same event
    const checkMemberConflict = db.prepare(`
      SELECT tm.team_id, tm.roll_no, tr.team_name
      FROM team_members tm
      JOIN team_registrations tr ON tr.team_id = tm.team_id
      WHERE tr.event_id = ?
        AND tr.status != 'cancelled'
        AND UPPER(tm.roll_no) = ?
      LIMIT 1
    `);
    for (const roll of seenRolls) {
      const conflict = checkMemberConflict.get(input.eventId, roll) as SqlRow | undefined;
      if (conflict) {
        const conflictId = asString(conflict.team_id);
        const conflictTeam = asString(conflict.team_name);
        throw new DuplicateTeamRegistrationError(
          conflictId,
          `Student roll '${roll}' is already registered in squad '${conflictTeam}' for ${eventTitle} (Team ID: ${conflictId}).`
        );
      }
    }

    let teamId = '';
    const checkId = db.prepare('SELECT 1 FROM team_registrations WHERE team_id = ?');
    for (let attempt = 0; attempt < 15; attempt++) {
      const candidate = `TS26-TEAM-${randomInt(10000, 99999)}`;
      if (!checkId.get(candidate)) {
        teamId = candidate;
        break;
      }
    }
    if (!teamId) {
      throw new Error('Could not allocate unique team registration ID');
    }

    db.prepare(`
      INSERT INTO team_registrations (
        team_id, team_name, event_id, event_title, leader_name, leader_roll, leader_email, leader_phone,
        branch, year, members_json, project_title, notes, status, checked_in
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', 0)
    `).run(
      teamId,
      cleanTeamName,
      input.eventId,
      eventTitle,
      input.leaderName.trim(),
      cleanRoll,
      cleanEmail,
      input.leaderPhone.trim(),
      input.branch.trim(),
      input.year.trim(),
      JSON.stringify(sanitizedMembers),
      input.projectTitle?.trim() || null,
      input.notes?.trim() || null
    );

    syncTeamMembersRows(db, teamId);

    const shortBranch = input.branch.includes('(') ? input.branch.replace(/.*?\((.*?)\).*/, '$1') : input.branch;
    db.prepare(`
      INSERT INTO activity_feed (actor_name, branch, action_text, time_label)
      VALUES (?, ?, ?, 'Just now')
    `).run(cleanTeamName, `${shortBranch} ${input.year.split(' ')[0]}`, `registered team for ${eventTitle}`);

    db.prepare(
      'INSERT INTO audit_logs (action, target_type, target_id, details) VALUES (?, ?, ?, ?)'
    ).run(
      'CREATE_TEAM_REGISTRATION',
      'team_registration',
      teamId,
      `Team '${cleanTeamName}' (${sanitizedMembers.length + 1} members) registered for ${eventTitle} by ${cleanRoll}`
    );

    const createdRow = db.prepare('SELECT * FROM team_registrations WHERE team_id = ?').get(teamId) as SqlRow | undefined;
    if (!createdRow) {
      throw new Error('Failed to retrieve newly created team registration');
    }
    return mapTeamRegistrationRow(createdRow);
  });
}

export function listTeamRegistrations(options: { eventId?: string; q?: string } = {}): TeamRegistrationRecord[] {
  const db = getDb();
  let sql = 'SELECT * FROM team_registrations WHERE 1=1';
  const params: SQLOutputValue[] = [];

  if (options.eventId) {
    sql += ' AND event_id = ?';
    params.push(options.eventId);
  }
  if (options.q && options.q.trim().length > 0) {
    const cleanQ = options.q.trim();
    const term = `%${cleanQ}%`;
    sql +=
      ' AND (team_name LIKE ? OR leader_name LIKE ? OR leader_roll LIKE ? OR leader_email LIKE ? OR team_id LIKE ? OR project_title LIKE ? OR EXISTS (SELECT 1 FROM team_members tm WHERE tm.team_id = team_registrations.team_id AND UPPER(tm.roll_no) = UPPER(?)))';
    params.push(term, term, term, term, term, term, cleanQ);
  }

  sql += ' ORDER BY created_at DESC';
  const rows = db.prepare(sql).all(...params) as SqlRow[];
  return rows.map(mapTeamRegistrationRow);
}

export function getTeamRegistrationById(teamId: string): TeamRegistrationRecord | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM team_registrations WHERE team_id = ?').get(teamId) as SqlRow | undefined;
  return row ? mapTeamRegistrationRow(row) : null;
}

export function setTeamRegistrationCheckIn(teamId: string, checkedIn: boolean): TeamRegistrationRecord | null {
  const db = getDb();
  const existing = getTeamRegistrationById(teamId);
  if (!existing) return null;

  const timestamp = checkedIn ? new Date().toISOString() : null;
  db.prepare(`
    UPDATE team_registrations
    SET checked_in = ?, checked_in_at = ?
    WHERE team_id = ?
  `).run(checkedIn ? 1 : 0, timestamp, teamId);

  recordAuditLog(
    checkedIn ? 'CHECKIN_TEAM' : 'UNCHECKIN_TEAM',
    'team_registration',
    teamId,
    `Team '${existing.teamName}' check-in changed to ${checkedIn}`
  );

  return getTeamRegistrationById(teamId);
}

export function setTeamRegistrationStatus(
  teamId: string,
  status: 'confirmed' | 'verified' | 'cancelled'
): TeamRegistrationRecord | null {
  const db = getDb();
  const existing = getTeamRegistrationById(teamId);
  if (!existing) return null;

  db.prepare(`
    UPDATE team_registrations
    SET status = ?
    WHERE team_id = ?
  `).run(status, teamId);

  recordAuditLog(
    'TEAM_STATUS_UPDATED',
    'team_registration',
    teamId,
    `Team '${existing.teamName}' status changed from '${existing.status}' to '${status}'`
  );

  return getTeamRegistrationById(teamId);
}

export function deleteTeamRegistration(teamId: string): boolean {
  const db = getDb();
  const existing = getTeamRegistrationById(teamId);
  if (!existing) return false;

  const info = db.prepare('DELETE FROM team_registrations WHERE team_id = ?').run(teamId);
  if (info.changes > 0) {
    recordAuditLog(
      'DELETE_TEAM_REGISTRATION',
      'team_registration',
      teamId,
      `Deleted team registration '${existing.teamName}' (${existing.eventTitle})`
    );
    return true;
  }
  return false;
}

export function exportTeamRegistrationsCsv(): string {
  const teams = listTeamRegistrations();
  const headers = [
    'Team ID',
    'Team Name',
    'Event',
    'Leader Name',
    'Leader Roll',
    'Leader Email',
    'Leader Phone',
    'Branch',
    'Year',
    'Total Members',
    'Member Details',
    'Project Title',
    'Notes',
    'Checked In',
    'Checked In At',
    'Registered At',
  ];

  const lines = teams.map((t) =>
    [
      t.teamId,
      t.teamName,
      t.eventTitle,
      t.leaderName,
      t.leaderRoll,
      t.leaderEmail,
      t.leaderPhone,
      t.branch,
      t.year,
      t.members.length + 1,
      t.members.map((m) => `${m.name} (${m.rollNo}, ${m.branch || t.branch})`).join('; '),
      t.projectTitle ?? '',
      t.notes ?? '',
      t.checkedIn ? 'YES' : 'NO',
      t.checkedInAt ?? '',
      t.createdAt,
    ]
      .map(sanitizeCsvField)
      .join(',')
  );

  return [headers.join(','), ...lines].join('\r\n');
}

function mapInquiryRow(row: SqlRow): InquiryRecord {
  return {
    id: asNumber(row.id),
    name: asString(row.name),
    email: asString(row.email),
    rollNo: asNullableString(row.roll_no),
    subject: asString(row.subject),
    message: asString(row.message),
    status: asString(row.status) as 'open' | 'resolved',
    adminNote: asNullableString(row.admin_note),
    resolvedAt: asNullableString(row.resolved_at),
    createdAt: asString(row.created_at),
  };
}

export function createInquiry(input: CreateInquiryInput): InquiryRecord {
  const db = getDb();
  const info = db
    .prepare('INSERT INTO inquiries (name, email, roll_no, subject, message) VALUES (?, ?, ?, ?, ?)')
    .run(
      input.name.trim(),
      input.email.trim().toLowerCase(),
      input.rollNo?.trim().toUpperCase() || null,
      input.subject.trim(),
      input.message.trim()
    );
  const row = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(Number(info.lastInsertRowid)) as SqlRow | undefined;
  if (!row) {
    throw new Error('Failed to create inquiry');
  }
  return mapInquiryRow(row);
}

export function updateInquiryStatus(
  id: number,
  status: 'open' | 'resolved',
  adminNote?: string
): InquiryRecord | null {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id) as SqlRow | undefined;
  if (!existing) return null;
  const resolvedAt = status === 'resolved' ? new Date().toISOString() : null;
  const nextNote = adminNote !== undefined ? (adminNote.trim() || null) : asNullableString(existing.admin_note);
  db.prepare('UPDATE inquiries SET status = ?, admin_note = ?, resolved_at = ? WHERE id = ?').run(
    status,
    nextNote,
    resolvedAt,
    id
  );
  const row = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id) as SqlRow | undefined;
  return row ? mapInquiryRow(row) : null;
}

export function deleteInquiry(id: number): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM inquiries WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listClubs(): CampusClub[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM campus_clubs ORDER BY sort_order ASC, name ASC').all() as SqlRow[];
  return rows.map((row) => ({
    id: asString(row.id),
    name: asString(row.name),
    role: asString(row.role),
    icon: asString(row.icon) as CampusClub['icon'],
    colorClass: asString(row.color_class),
    leadName: asString(row.lead_name),
  }));
}

export function createClub(input: CampusClub): CampusClub {
  const db = getDb();
  const maxSort = asNumber((db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM campus_clubs').get() as SqlRow | undefined)?.m);
  db.prepare(`
    INSERT INTO campus_clubs (id, name, role, icon, color_class, lead_name, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    input.id.trim(),
    input.name.trim(),
    input.role.trim(),
    input.icon,
    input.colorClass.trim(),
    input.leadName.trim(),
    maxSort + 1
  );
  return { ...input };
}

export function deleteClub(id: string): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM campus_clubs WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listOrganizers(category?: OrganizerMember['category']): OrganizerMember[] {
  const db = getDb();
  const rows = category
    ? (db.prepare('SELECT * FROM organizers WHERE category = ? ORDER BY sort_order ASC, name ASC').all(category) as SqlRow[])
    : (db.prepare('SELECT * FROM organizers ORDER BY sort_order ASC, name ASC').all() as SqlRow[]);
  return rows.map((row) => ({
    id: asString(row.id),
    name: asString(row.name),
    role: asString(row.role),
    department: asString(row.department),
    phone: asString(row.phone),
    category: asString(row.category) as OrganizerMember['category'],
    featuredFooter: asNumber(row.featured_footer) === 1,
    linkedin: asNullableString(row.linkedin) ?? undefined,
  }));
}

export function createOrganizer(input: OrganizerMember): OrganizerMember {
  const db = getDb();
  const maxSort = asNumber((db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM organizers').get() as SqlRow | undefined)?.m);
  db.prepare(`
    INSERT INTO organizers (id, name, role, department, phone, category, featured_footer, sort_order, linkedin)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    input.id.trim(),
    input.name.trim(),
    input.role.trim(),
    input.department.trim(),
    input.phone.trim(),
    input.category,
    input.featuredFooter ? 1 : 0,
    maxSort + 1,
    input.linkedin?.trim() || null
  );
  return { ...input };
}

export function optimizeDatabase(): { changes: number; message: string; walCheckpointed?: number } {
  const db = getDb();
  db.exec('ANALYZE;');
  db.exec('PRAGMA optimize;');
  let walCheckpointed = 0;
  try {
    const walRow = db.prepare('PRAGMA wal_checkpoint(PASSIVE);').get() as SqlRow | undefined;
    walCheckpointed = asNumber(walRow?.checkpointed);
  } catch {
    // In-memory databases do not maintain a WAL file
  }
  return {
    changes: 1,
    walCheckpointed,
    message: 'SQLite statistics analyzed, index trees optimized, and WAL checkpoint executed successfully',
  };
}

export function deleteOrganizer(id: string): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM organizers WHERE id = ?').run(id);
  return info.changes > 0;
}

function mapAnnouncementRow(row: SqlRow): AnnouncementRecord {
  return {
    id: asNumber(row.id),
    title: asString(row.title),
    message: asString(row.message),
    priority: asString(row.priority) as AnnouncementRecord['priority'],
    isActive: asNumber(row.is_active) === 1,
    createdAt: asString(row.created_at),
  };
}

export function listAnnouncements(activeOnly = false): AnnouncementRecord[] {
  const db = getDb();
  const rows = activeOnly
    ? (db.prepare('SELECT * FROM announcements WHERE is_active = 1 ORDER BY id DESC').all() as SqlRow[])
    : (db.prepare('SELECT * FROM announcements ORDER BY id DESC').all() as SqlRow[]);
  return rows.map(mapAnnouncementRow);
}

export function createAnnouncement(input: {
  title: string;
  message: string;
  priority: AnnouncementRecord['priority'];
}): AnnouncementRecord {
  const db = getDb();
  const info = db
    .prepare('INSERT INTO announcements (title, message, priority, is_active) VALUES (?, ?, ?, 1)')
    .run(input.title.trim(), input.message.trim(), input.priority);
  const row = db
    .prepare('SELECT * FROM announcements WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as SqlRow | undefined;
  if (!row) {
    throw new Error('Failed to create announcement');
  }
  return mapAnnouncementRow(row);
}

export function toggleAnnouncementActive(id: number, isActive: boolean): AnnouncementRecord | null {
  const db = getDb();
  const info = db
    .prepare('UPDATE announcements SET is_active = ? WHERE id = ?')
    .run(isActive ? 1 : 0, id);
  if (info.changes === 0) return null;
  const row = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id) as SqlRow | undefined;
  return row ? mapAnnouncementRow(row) : null;
}

export function deleteAnnouncement(id: number): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listEventResults(eventId?: string): EventResultRecord[] {
  const db = getDb();
  const baseQuery = `
    SELECT r.*, e.title AS event_title
    FROM event_results r
    JOIN events e ON e.id = r.event_id
  `;
  const rows = eventId
    ? (db.prepare(`${baseQuery} WHERE r.event_id = ? ORDER BY r.id ASC`).all(eventId) as SqlRow[])
    : (db.prepare(`${baseQuery} ORDER BY r.id DESC`).all() as SqlRow[]);
  return rows.map((row) => ({
    id: asNumber(row.id),
    eventId: asString(row.event_id),
    eventTitle: asString(row.event_title),
    position: asString(row.position),
    winnerName: asString(row.winner_name),
    teamName: asNullableString(row.team_name),
    branch: asString(row.branch),
    rollNo: asNullableString(row.roll_no),
    prize: asString(row.prize),
    announcedAt: asString(row.announced_at),
  }));
}

export function createEventResult(input: {
  eventId: string;
  position: string;
  winnerName: string;
  teamName?: string;
  branch: string;
  rollNo?: string;
  prize: string;
}): EventResultRecord {
  const event = getEventById(input.eventId);
  if (!event) {
    throw new Error(`Event '${input.eventId}' does not exist`);
  }
  const db = getDb();
  const info = db
    .prepare(`
      INSERT INTO event_results (event_id, position, winner_name, team_name, branch, roll_no, prize)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      input.eventId,
      input.position.trim(),
      input.winnerName.trim(),
      input.teamName?.trim() || null,
      input.branch.trim(),
      input.rollNo?.trim().toUpperCase() || null,
      input.prize.trim()
    );
  const created = listEventResults(input.eventId).find((item) => item.id === Number(info.lastInsertRowid));
  if (!created) {
    throw new Error('Failed to create event result');
  }
  return created;
}

export function deleteEventResult(id: number): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM event_results WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listLeaderboard(eventId?: string): LeaderboardEntryRecord[] {
  const db = getDb();
  const baseQuery = `
    SELECT l.*, e.title AS event_title
    FROM leaderboard_entries l
    JOIN events e ON e.id = l.event_id
  `;
  const rows = eventId
    ? (db.prepare(`${baseQuery} WHERE l.event_id = ? ORDER BY l.score_points DESC, l.sort_order ASC, l.id ASC`).all(eventId) as SqlRow[])
    : (db.prepare(`${baseQuery} ORDER BY e.sort_order ASC, l.score_points DESC, l.sort_order ASC`).all() as SqlRow[]);
  return rows.map((row) => ({
    id: asNumber(row.id),
    eventId: asString(row.event_id),
    eventTitle: asString(row.event_title),
    teamOrPlayer: asString(row.team_or_player),
    squadMembers: asNullableString(row.squad_members),
    placementPoints: asNumber(row.placement_points),
    killPoints: asNumber(row.kill_points),
    scorePoints: asNumber(row.score_points),
    statusBadge: asString(row.status_badge, 'Finalist'),
    updatedAt: asString(row.updated_at),
  }));
}

export function upsertLeaderboardEntry(input: {
  id?: number;
  eventId: string;
  teamOrPlayer: string;
  squadMembers?: string;
  placementPoints: number;
  killPoints: number;
  scorePoints?: number;
  statusBadge?: string;
}): LeaderboardEntryRecord {
  const event = getEventById(input.eventId);
  if (!event) {
    throw new Error(`Event '${input.eventId}' does not exist`);
  }
  const db = getDb();
  const placement = Math.max(0, Math.round(input.placementPoints));
  const kills = Math.max(0, Math.round(input.killPoints));
  const total =
    input.scorePoints !== undefined
      ? Math.max(0, Math.round(input.scorePoints))
      : placement + kills;
  const badge = input.statusBadge?.trim() || 'Finalist';

  let entryId = input.id;
  if (entryId) {
    db.prepare(`
      UPDATE leaderboard_entries
      SET event_id = ?, team_or_player = ?, squad_members = ?,
          placement_points = ?, kill_points = ?, score_points = ?, status_badge = ?
      WHERE id = ?
    `).run(
      input.eventId,
      input.teamOrPlayer.trim(),
      input.squadMembers?.trim() || null,
      placement,
      kills,
      total,
      badge,
      entryId
    );
  } else {
    const info = db.prepare(`
      INSERT INTO leaderboard_entries (
        event_id, team_or_player, squad_members, placement_points, kill_points, score_points, status_badge
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.eventId,
      input.teamOrPlayer.trim(),
      input.squadMembers?.trim() || null,
      placement,
      kills,
      total,
      badge
    );
    entryId = Number(info.lastInsertRowid);
  }

  const saved = listLeaderboard(input.eventId).find((item) => item.id === entryId);
  if (!saved) {
    throw new Error('Failed to save leaderboard entry');
  }
  return saved;
}

export function deleteLeaderboardEntry(id: number): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM leaderboard_entries WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listGalleryPhotos(category?: string): GalleryPhotoRecord[] {
  const db = getDb();
  const rows =
    category && category !== 'All'
      ? (db.prepare('SELECT * FROM gallery_photos WHERE category = ? ORDER BY sort_order ASC, id DESC').all(category) as SqlRow[])
      : (db.prepare('SELECT * FROM gallery_photos ORDER BY sort_order ASC, id DESC').all() as SqlRow[]);
  return rows.map((row) => ({
    id: asNumber(row.id),
    title: asString(row.title),
    category: asString(row.category),
    caption: asString(row.caption),
    imageUrl: asString(row.image_url),
    eventId: asNullableString(row.event_id),
    createdAt: asString(row.created_at),
  }));
}

export function createGalleryPhoto(input: {
  title: string;
  category: string;
  caption: string;
  imageUrl: string;
  eventId?: string;
}): GalleryPhotoRecord {
  const db = getDb();
  let resolvedEventId: string | null = null;
  if (input.eventId) {
    const ev = getEventById(input.eventId);
    if (!ev) throw new Error(`Event '${input.eventId}' does not exist`);
    resolvedEventId = ev.id;
  }
  const maxSort = asNumber(
    (db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM gallery_photos').get() as SqlRow | undefined)?.m
  );
  const info = db.prepare(`
    INSERT INTO gallery_photos (title, category, caption, image_url, event_id, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    input.title.trim(),
    input.category.trim(),
    input.caption.trim(),
    input.imageUrl.trim(),
    resolvedEventId,
    maxSort + 1
  );
  const row = db.prepare('SELECT * FROM gallery_photos WHERE id = ?').get(Number(info.lastInsertRowid)) as SqlRow | undefined;
  if (!row) throw new Error('Failed to save gallery photo');
  return {
    id: asNumber(row.id),
    title: asString(row.title),
    category: asString(row.category),
    caption: asString(row.caption),
    imageUrl: asString(row.image_url),
    eventId: asNullableString(row.event_id),
    createdAt: asString(row.created_at),
  };
}

export function deleteGalleryPhoto(id: number): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM gallery_photos WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listFeedback(eventId?: string): EventFeedbackRecord[] {
  const db = getDb();
  const baseQuery = `
    SELECT f.*, e.title AS event_title
    FROM event_feedback f
    JOIN events e ON e.id = f.event_id
  `;
  const rows = eventId
    ? (db.prepare(`${baseQuery} WHERE f.event_id = ? ORDER BY f.id DESC`).all(eventId) as SqlRow[])
    : (db.prepare(`${baseQuery} ORDER BY f.id DESC`).all() as SqlRow[]);
  return rows.map((row) => ({
    id: asNumber(row.id),
    eventId: asString(row.event_id),
    eventTitle: asString(row.event_title),
    studentName: asString(row.student_name),
    rollNo: asNullableString(row.roll_no),
    rating: asNumber(row.rating),
    reviewText: asString(row.review_text),
    createdAt: asString(row.created_at),
  }));
}

export function getFeedbackSummary(): FeedbackSummaryRecord[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM v_event_rating_summary').all() as SqlRow[];
  return rows.map((row) => ({
    eventId: asString(row.event_id),
    eventTitle: asString(row.event_title),
    totalReviews: asNumber(row.total_reviews),
    avgRating: asNumber(row.avg_rating),
  }));
}

export function createFeedback(input: {
  eventId: string;
  studentName: string;
  rollNo?: string;
  rating: number;
  reviewText: string;
}): EventFeedbackRecord {
  const event = getEventById(input.eventId);
  if (!event) {
    throw new Error(`Event '${input.eventId}' does not exist`);
  }
  const db = getDb();
  const rating = Math.min(Math.max(Math.round(input.rating), 1), 5);
  const info = db.prepare(`
    INSERT INTO event_feedback (event_id, student_name, roll_no, rating, review_text)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    input.eventId,
    input.studentName.trim(),
    input.rollNo?.trim().toUpperCase() || null,
    rating,
    input.reviewText.trim()
  );
  const created = listFeedback(input.eventId).find((f) => f.id === Number(info.lastInsertRowid));
  if (!created) throw new Error('Failed to create feedback');
  return created;
}

export function deleteFeedback(id: number): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM event_feedback WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listCoordinatorKeys(): CoordinatorKeyRecord[] {
  const db = getDb();
  const rows = db.prepare(`
    SELECT c.id, c.label, c.event_id, e.title AS event_title, c.is_active, c.created_at
    FROM coordinator_keys c
    JOIN events e ON e.id = c.event_id
    ORDER BY c.id DESC
  `).all() as SqlRow[];
  return rows.map((row) => ({
    id: asNumber(row.id),
    label: asString(row.label),
    eventId: asString(row.event_id),
    eventTitle: asString(row.event_title),
    isActive: asNumber(row.is_active) === 1,
    createdAt: asString(row.created_at),
  }));
}

export function createCoordinatorKey(input: {
  label: string;
  eventId: string;
  pin: string;
}): CoordinatorKeyRecord {
  const event = getEventById(input.eventId);
  if (!event) {
    throw new Error(`Event '${input.eventId}' does not exist`);
  }
  const db = getDb();
  const pinHash = hashCoordinatorPin(input.pin);
  const info = db.prepare(`
    INSERT INTO coordinator_keys (label, event_id, pin_hash, is_active)
    VALUES (?, ?, ?, 1)
  `).run(input.label.trim(), input.eventId, pinHash);

  const created = listCoordinatorKeys().find((k) => k.id === Number(info.lastInsertRowid));
  if (!created) throw new Error('Failed to create coordinator key');
  return created;
}

export function findCoordinatorByPin(pin: string): CoordinatorKeyRecord | null {
  const db = getDb();
  const pinHash = hashCoordinatorPin(pin);
  const row = db.prepare(`
    SELECT c.id, c.label, c.event_id, e.title AS event_title, c.is_active, c.created_at
    FROM coordinator_keys c
    JOIN events e ON e.id = c.event_id
    WHERE c.pin_hash = ? AND c.is_active = 1
    LIMIT 1
  `).get(pinHash) as SqlRow | undefined;
  if (!row) return null;
  return {
    id: asNumber(row.id),
    label: asString(row.label),
    eventId: asString(row.event_id),
    eventTitle: asString(row.event_title),
    isActive: asNumber(row.is_active) === 1,
    createdAt: asString(row.created_at),
  };
}

export function deleteCoordinatorKey(id: number): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM coordinator_keys WHERE id = ?').run(id);
  return info.changes > 0;
}

export function bulkSetRegistrationsCheckIn(regIds: string[], checkedIn: boolean): number {
  const db = getDb();
  if (regIds.length === 0) return 0;
  const timestamp = checkedIn ? new Date().toISOString() : null;
  return withTransaction(db, () => {
    const stmt = db.prepare('UPDATE registrations SET checked_in = ?, checked_in_at = ? WHERE reg_id = ?');
    let updated = 0;
    for (const id of regIds) {
      const info = stmt.run(checkedIn ? 1 : 0, timestamp, id.trim());
      updated += Number(info.changes);
    }
    return updated;
  });
}

export function bulkSetTeamsCheckIn(teamIds: string[], checkedIn: boolean, eventScope?: string): number {
  const db = getDb();
  if (teamIds.length === 0) return 0;
  const timestamp = checkedIn ? new Date().toISOString() : null;
  return withTransaction(db, () => {
    const stmt = eventScope
      ? db.prepare('UPDATE team_registrations SET checked_in = ?, checked_in_at = ? WHERE team_id = ? AND event_id = ?')
      : db.prepare('UPDATE team_registrations SET checked_in = ?, checked_in_at = ? WHERE team_id = ?');
    let updated = 0;
    for (const id of teamIds) {
      const info = eventScope
        ? stmt.run(checkedIn ? 1 : 0, timestamp, id.trim(), eventScope)
        : stmt.run(checkedIn ? 1 : 0, timestamp, id.trim());
      updated += Number(info.changes);
    }
    return updated;
  });
}

export function exportDatabaseSnapshotJson(): Record<string, unknown> {
  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: getDatabaseDiagnostics().schemaVersion,
    festInfo: getFestInfo(),
    registrations: queryRegistrations({ page: 1, limit: 5000 }).items,
    teams: listTeamRegistrations(),
    inquiries: getDb().prepare('SELECT * FROM inquiries ORDER BY id ASC').all(),
    announcements: listAnnouncements(false),
    results: listEventResults(),
    leaderboard: listLeaderboard(),
    gallery: listGalleryPhotos(),
    feedback: listFeedback(),
  };
}

export function restoreDatabaseSnapshotJson(snapshot: Record<string, unknown>): {
  restoredTeams: number;
  restoredRegistrations: number;
  restoredResults: number;
} {
  const db = getDb();
  let restoredTeams = 0;
  let restoredRegistrations = 0;
  let restoredResults = 0;

  withTransaction(db, () => {
    const teamsRaw = Array.isArray(snapshot.teams) ? snapshot.teams : [];
    const insertTeam = db.prepare(`
      INSERT OR IGNORE INTO team_registrations (
        team_id, team_name, event_id, event_title, leader_name, leader_roll,
        leader_email, leader_phone, branch, year, members_json, project_title,
        notes, status, checked_in, checked_in_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of teamsRaw) {
      if (!item || typeof item !== 'object') continue;
      const t = item as Record<string, unknown>;
      const teamId = typeof t.teamId === 'string' ? t.teamId.trim() : '';
      const eventId = typeof t.eventId === 'string' ? t.eventId.trim() : '';
      if (!teamId || !eventId || !getEventById(eventId)) continue;
      const info = insertTeam.run(
        teamId,
        asString(t.teamName as SQLOutputValue, 'Squad'),
        eventId,
        asString(t.eventTitle as SQLOutputValue, eventId),
        asString(t.leaderName as SQLOutputValue, 'Leader'),
        asString(t.leaderRoll as SQLOutputValue, '').toUpperCase(),
        asString(t.leaderEmail as SQLOutputValue, '').toLowerCase(),
        asString(t.leaderPhone as SQLOutputValue, '9900000000'),
        asString(t.branch as SQLOutputValue, 'CSE'),
        asString(t.year as SQLOutputValue, '3rd Year'),
        JSON.stringify(Array.isArray(t.members) ? t.members : []),
        typeof t.projectTitle === 'string' ? t.projectTitle : null,
        typeof t.notes === 'string' ? t.notes : null,
        t.status === 'verified' || t.status === 'cancelled' ? t.status : 'confirmed',
        t.checkedIn ? 1 : 0,
        typeof t.checkedInAt === 'string' ? t.checkedInAt : null
      );
      if (info.changes > 0) {
        syncTeamMembersRows(db, teamId);
        restoredTeams++;
      }
    }

    const regsRaw = Array.isArray(snapshot.registrations) ? snapshot.registrations : [];
    const insertReg = db.prepare(`
      INSERT OR IGNORE INTO registrations (
        reg_id, pass_id, pass_name, price, event_id, event_title,
        full_name, roll_no, branch, year, phone, email, team_name,
        checked_in, checked_in_at, booked_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of regsRaw) {
      if (!item || typeof item !== 'object') continue;
      const r = item as Record<string, unknown>;
      const regId = typeof r.regId === 'string' ? r.regId.trim() : '';
      const passId = typeof r.passId === 'string' ? r.passId.trim() : 'all-events-pass';
      if (!regId) continue;
      const passRow = db.prepare('SELECT 1 FROM passes WHERE id = ?').get(passId);
      if (!passRow) continue;
      const eventId = typeof r.eventId === 'string' && getEventById(r.eventId) ? r.eventId : null;
      try {
        const info = insertReg.run(
          regId,
          passId,
          asString(r.passName as SQLOutputValue, 'All-Events Student Pass'),
          typeof r.price === 'number' && r.price >= 0 ? r.price : 0,
          eventId,
          typeof r.eventTitle === 'string' ? r.eventTitle : null,
          asString(r.fullName as SQLOutputValue, 'Student'),
          asString(r.rollNo as SQLOutputValue, '').toUpperCase(),
          asString(r.branch as SQLOutputValue, 'CSE'),
          asString(r.year as SQLOutputValue, '3rd Year'),
          asString(r.phone as SQLOutputValue, '9900000000'),
          asString(r.email as SQLOutputValue, '').toLowerCase(),
          typeof r.teamName === 'string' ? r.teamName : null,
          r.checkedIn ? 1 : 0,
          typeof r.checkedInAt === 'string' ? r.checkedInAt : null,
          asString(r.bookedAt as SQLOutputValue, new Date().toLocaleDateString('en-IN'))
        );
        if (info.changes > 0) restoredRegistrations++;
      } catch {
        // Skip conflicting unique roll/email records cleanly
      }
    }

    const resRaw = Array.isArray(snapshot.results) ? snapshot.results : [];
    const insertRes = db.prepare(`
      INSERT INTO event_results (event_id, position, winner_name, team_name, branch, roll_no, prize)
      SELECT ?, ?, ?, ?, ?, ?, ?
      WHERE NOT EXISTS (
        SELECT 1 FROM event_results WHERE event_id = ? AND position = ? AND winner_name = ?
      )
    `);
    for (const item of resRaw) {
      if (!item || typeof item !== 'object') continue;
      const rs = item as Record<string, unknown>;
      const evId = typeof rs.eventId === 'string' ? rs.eventId.trim() : '';
      const pos = typeof rs.position === 'string' ? rs.position.trim() : '';
      const wName = typeof rs.winnerName === 'string' ? rs.winnerName.trim() : '';
      if (!evId || !pos || !wName || !getEventById(evId)) continue;
      const info = insertRes.run(
        evId,
        pos,
        wName,
        typeof rs.teamName === 'string' ? rs.teamName : null,
        asString(rs.branch as SQLOutputValue, 'CSE'),
        typeof rs.rollNo === 'string' ? rs.rollNo.toUpperCase() : null,
        asString(rs.prize as SQLOutputValue, 'Certificate & Trophy'),
        evId,
        pos,
        wName
      );
      if (info.changes > 0) restoredResults++;
    }
  });

  return { restoredTeams, restoredRegistrations, restoredResults };
}

const ALL_TABLES = [
  'schema_migrations',
  'fest_info',
  'events',
  'event_rules',
  'event_coordinators',
  'passes',
  'pass_features',
  'schedule_items',
  'faqs',
  'registrations',
  'inquiries',
  'activity_feed',
  'audit_logs',
  'campus_clubs',
  'organizers',
  'announcements',
  'event_results',
  'team_registrations',
  'team_members',
  'leaderboard_entries',
  'gallery_photos',
  'event_feedback',
  'coordinator_keys',
] as const;

export function getDatabaseDiagnostics(): DatabaseDiagnostics {
  const db = getDb();
  const versionStrRow = db.prepare('SELECT sqlite_version() AS v').get() as SqlRow | undefined;
  const integrityRow = db.prepare('PRAGMA integrity_check').get() as SqlRow | undefined;
  const fkViolations = db.prepare('PRAGMA foreign_key_check').all() as SqlRow[];
  const journalRow = db.prepare('PRAGMA journal_mode').get() as SqlRow | undefined;
  const fkRow = db.prepare('PRAGMA foreign_keys').get() as SqlRow | undefined;
  const pageSizeRow = db.prepare('PRAGMA page_size').get() as SqlRow | undefined;
  const pageCountRow = db.prepare('PRAGMA page_count').get() as SqlRow | undefined;
  const versionRow = db
    .prepare('SELECT COALESCE(MAX(version), 0) AS v FROM schema_migrations')
    .get() as SqlRow | undefined;
  const schemaCounts = db.prepare(`
    SELECT
      SUM(CASE WHEN type = 'index' THEN 1 ELSE 0 END) AS index_count,
      SUM(CASE WHEN type = 'view' THEN 1 ELSE 0 END) AS view_count,
      SUM(CASE WHEN type = 'trigger' THEN 1 ELSE 0 END) AS trigger_count
    FROM sqlite_master
  `).get() as SqlRow | undefined;

  const tableCounts: Record<string, number> = {};
  for (const table of ALL_TABLES) {
    const countRow = db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as SqlRow | undefined;
    tableCounts[table] = asNumber(countRow?.c);
  }

  let walSizeBytes = 0;
  if (activeDbPath !== ':memory:') {
    const walFile = `${activeDbPath}-wal`;
    if (fs.existsSync(walFile)) {
      walSizeBytes = fs.statSync(walFile).size;
    }
  }

  const pageSize = asNumber(pageSizeRow?.page_size, 4096);
  const pageCount = asNumber(pageCountRow?.page_count, 0);

  return {
    dbPath: activeDbPath,
    sqliteVersion: asString(versionStrRow?.v, 'unknown'),
    journalMode: asString(journalRow?.journal_mode, 'wal'),
    foreignKeys: asNumber(fkRow?.foreign_keys) === 1,
    integrityCheck: asString(integrityRow?.integrity_check, 'ok'),
    foreignKeyViolations: fkViolations.length,
    schemaVersion: asNumber(versionRow?.v),
    pageSize,
    pageCount,
    estimatedBytes: pageSize * pageCount,
    walSizeBytes,
    indexCount: asNumber(schemaCounts?.index_count),
    viewCount: asNumber(schemaCounts?.view_count),
    triggerCount: asNumber(schemaCounts?.trigger_count),
    tableCounts,
  };
}

export function createDatabaseBackupBuffer(): Buffer {
  const db = getDb();
  const tmpFile = path.join(os.tmpdir(), `techysheikhpura-backup-${Date.now()}-${randomInt(1000, 9999)}.db`);
  try {
    db.prepare('VACUUM INTO ?').run(tmpFile);
    return fs.readFileSync(tmpFile);
  } finally {
    if (fs.existsSync(tmpFile)) {
      fs.rmSync(tmpFile, { force: true });
    }
  }
}

export function recordAuditLog(
  action: string,
  targetType: string,
  targetId: string,
  details: string
): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO audit_logs (action, target_type, target_id, details) VALUES (?, ?, ?, ?)'
  ).run(action, targetType, targetId, details);
}

export function listAuditLogs(limit = 50): AuditLogRecord[] {
  const db = getDb();
  const safeLimit = Math.min(Math.max(limit, 1), 200);
  const rows = db
    .prepare('SELECT id, action, target_type, target_id, details, created_at FROM audit_logs ORDER BY id DESC LIMIT ?')
    .all(safeLimit) as SqlRow[];
  return rows.map((row) => ({
    id: asNumber(row.id),
    action: asString(row.action),
    targetType: asString(row.target_type),
    targetId: asString(row.target_id),
    details: asString(row.details),
    createdAt: asString(row.created_at),
  }));
}

export function getHealthStats() {
  const db = getDb();
  return {
    events: asNumber((db.prepare('SELECT COUNT(*) AS c FROM events').get() as SqlRow | undefined)?.c),
    passes: asNumber((db.prepare('SELECT COUNT(*) AS c FROM passes').get() as SqlRow | undefined)?.c),
    schedule: asNumber((db.prepare('SELECT COUNT(*) AS c FROM schedule_items').get() as SqlRow | undefined)?.c),
    faqs: asNumber((db.prepare('SELECT COUNT(*) AS c FROM faqs').get() as SqlRow | undefined)?.c),
    registrations: asNumber((db.prepare('SELECT COUNT(*) AS c FROM registrations').get() as SqlRow | undefined)?.c),
    checkedIn: asNumber((db.prepare('SELECT COUNT(*) AS c FROM registrations WHERE checked_in = 1').get() as SqlRow | undefined)?.c),
    inquiries: asNumber((db.prepare('SELECT COUNT(*) AS c FROM inquiries').get() as SqlRow | undefined)?.c),
    clubs: asNumber((db.prepare('SELECT COUNT(*) AS c FROM campus_clubs').get() as SqlRow | undefined)?.c),
    organizers: asNumber((db.prepare('SELECT COUNT(*) AS c FROM organizers').get() as SqlRow | undefined)?.c),
    announcements: asNumber((db.prepare('SELECT COUNT(*) AS c FROM announcements WHERE is_active = 1').get() as SqlRow | undefined)?.c),
    results: asNumber((db.prepare('SELECT COUNT(*) AS c FROM event_results').get() as SqlRow | undefined)?.c),
    teams: asNumber((db.prepare('SELECT COUNT(*) AS c FROM team_registrations').get() as SqlRow | undefined)?.c),
  };
}

export function getFestBundle() {
  return {
    festInfo: getFestInfo(),
    events: listEvents(),
    passes: listPasses(),
    schedule: listSchedule(),
    faqs: listFaqs(),
    clubs: listClubs(),
    organizers: listOrganizers(),
    announcements: listAnnouncements(true),
    results: listEventResults(),
    leaderboard: listLeaderboard(),
    gallery: listGalleryPhotos(),
    feedbackSummary: getFeedbackSummary(),
    activityStream: listActivity(12),
    stats: getHealthStats(),
  };
}

export function getAdminDashboard(eventScope?: string) {
  const db = getDb();
  const regRows = (
    eventScope
      ? db.prepare('SELECT * FROM registrations WHERE event_id = ? ORDER BY created_at DESC').all(eventScope)
      : db.prepare('SELECT * FROM registrations ORDER BY created_at DESC').all()
  ) as SqlRow[];
  const inqRows = db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC').all() as SqlRow[];
  const passBreakdownRows = db.prepare('SELECT * FROM v_pass_tier_summary').all() as SqlRow[];
  const branchRows = db.prepare('SELECT * FROM v_branch_distribution').all() as SqlRow[];
  const eventOverviewRows = (
    eventScope
      ? db.prepare('SELECT * FROM v_event_overview WHERE event_id = ?').all(eventScope)
      : db.prepare('SELECT * FROM v_event_overview').all()
  ) as SqlRow[];
  const dailyTrendRows = db.prepare('SELECT * FROM v_daily_registration_trend LIMIT 14').all() as SqlRow[];

  const totalRevenueRow = db
    .prepare('SELECT COALESCE(SUM(price), 0) AS totalRevenue FROM registrations')
    .get() as SqlRow | undefined;

  const registrations = regRows.map(mapRegistrationRow);
  const inquiries: InquiryRecord[] = inqRows.map(mapInquiryRow);
  const teams = listTeamRegistrations(eventScope ? { eventId: eventScope } : {});

  return {
    summary: {
      totalRegistrations: registrations.length,
      checkedInCount: registrations.filter((r) => r.checkedIn).length,
      totalRevenue: asNumber(totalRevenueRow?.totalRevenue),
      openInquiries: inquiries.filter((i) => i.status === 'open').length,
      totalTeams: teams.length,
      checkedInTeams: teams.filter((t) => t.checkedIn).length,
      totalEvents: getHealthStats().events,
    },
    passBreakdown: passBreakdownRows.map((r) => ({
      passId: asString(r.pass_id),
      passName: asString(r.pass_name),
      price: asNumber(r.price),
      bookings: asNumber(r.bookings),
      revenue: asNumber(r.revenue),
    })),
    branchBreakdown: branchRows.map((r) => ({
      branch: asString(r.branch),
      count: asNumber(r.bookings),
    })),
    eventOverview: eventOverviewRows.map((r) => ({
      eventId: asString(r.event_id),
      eventTitle: asString(r.event_title),
      category: asString(r.category),
      featured: asNumber(r.featured) === 1,
      soloBookings: asNumber(r.solo_bookings),
      activeSquads: asNumber(r.active_squads),
      squadParticipants: asNumber(r.squad_participants),
      checkedInSquads: asNumber(r.checked_in_squads),
      resultsCount: asNumber(r.results_count),
    })),
    dailyTrend: dailyTrendRows.map((r) => ({
      day: asString(r.day),
      passBookings: asNumber(r.pass_bookings),
      teamSignups: asNumber(r.team_signups),
    })),
    registrations,
    inquiries,
    teams,
    events: listEvents(),
    passes: listPasses(),
    schedule: listSchedule(),
    faqs: listFaqs(),
    clubs: listClubs(),
    organizers: listOrganizers(),
    announcements: listAnnouncements(false),
    results: listEventResults(eventScope),
    leaderboard: listLeaderboard(eventScope),
    gallery: listGalleryPhotos(),
    feedback: listFeedback(eventScope),
    feedbackSummary: getFeedbackSummary(),
    coordinatorKeys: eventScope ? [] : listCoordinatorKeys(),
    festInfo: getFestInfo(),
    auditLogs: listAuditLogs(30),
    dbStats: getDatabaseDiagnostics(),
  };
}
