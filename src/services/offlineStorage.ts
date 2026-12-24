import {
  FEST_INFO,
  FEST_EVENTS,
  FEST_PASSES,
  FEST_SCHEDULE,
  FEST_FAQS,
  FEST_CLUBS,
  FEST_ORGANIZERS,
  FEST_RESULTS,
} from '../data/techySheikhpuraData';
import type {
  AdminDashboardData,
  EventFeedbackRecord,
  FeedbackSummaryRecord,
  GalleryPhotoRecord,
  InquiryRecord,
  LeaderboardEntryRecord,
  RegistrationRecord,
  ScheduleItemRecord,
  TeamRegistrationRecord,
} from './api';

const TEAMS_STORAGE_KEY = 'techy_sheikhpura_teams';
const PASSES_STORAGE_KEY = 'techy_sheikhpura_passes';
const INQUIRIES_STORAGE_KEY = 'techy_sheikhpura_inquiries';
const LEADERBOARD_STORAGE_KEY = 'techy_sheikhpura_leaderboard';
const GALLERY_STORAGE_KEY = 'techy_sheikhpura_gallery';
const FEEDBACK_STORAGE_KEY = 'techy_sheikhpura_feedback';

const SEED_TEAMS: TeamRegistrationRecord[] = [
  {
    teamId: 'TS26-TEAM-101',
    teamName: 'Team CyberKnights',
    eventId: 'hackarena',
    eventTitle: 'HackArena',
    leaderName: 'Aman Verma',
    leaderRoll: '23105147012',
    leaderEmail: 'aman.verma@gecsheikhpura.ac.in',
    leaderPhone: '9876543210',
    branch: 'Computer Science & Engineering (CSE)',
    year: '3rd Year (2024-28)',
    members: [
      { name: 'Rohan Gupta', rollNo: '23105147018', branch: 'CSE' },
      { name: 'Priya Kumari', rollNo: '23105147025', branch: 'CSE' },
      { name: 'Vikash Kumar', rollNo: '23105147031', branch: 'ECE' },
    ],
    projectTitle: 'Campus Flow: Smart IoT Energy Management',
    notes: 'Need 2 power extension sockets at bench',
    status: 'confirmed',
    checkedIn: false,
    checkedInAt: null,
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
  {
    teamId: 'TS26-TEAM-102',
    teamName: 'Squad AlphaX',
    eventId: 'esports-bgmi',
    eventTitle: 'Esports Arena: BGMI Battle Royale',
    leaderName: 'Sameer Khan',
    leaderRoll: '23105147045',
    leaderEmail: 'sameer.k@gecsheikhpura.ac.in',
    leaderPhone: '9876543211',
    branch: 'Civil Engineering (CE)',
    year: '2nd Year (2025-29)',
    members: [
      { name: 'Rahul Roy', rollNo: '23105147048', branch: 'CE' },
      { name: 'Deepak Jha', rollNo: '23105147052', branch: 'CSE' },
      { name: 'Ankit Singh', rollNo: '23105147055', branch: 'EE' },
    ],
    projectTitle: 'Esports Squad AlphaX',
    notes: '4-man squad ready for Erangel Qualifier',
    status: 'confirmed',
    checkedIn: true,
    checkedInAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
  },
];

const SEED_PASSES: RegistrationRecord[] = [
  {
    regId: 'TS26-GECS-10021',
    passId: 'all-events-pass',
    passName: 'All-Events Student Pass',
    price: 0,
    eventId: 'hackarena',
    eventTitle: 'HackArena',
    fullName: 'Aman Verma',
    rollNo: '23105147012',
    branch: 'CSE',
    year: '3rd Year (2024-28)',
    phone: '9900000012',
    email: 'aman.verma@gecsheikhpura.ac.in',
    teamName: 'Team CyberKnights',
    checkedIn: true,
    checkedInAt: new Date(Date.now() - 3600000).toISOString(),
    bookedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
  {
    regId: 'TS26-GECS-10022',
    passId: 'esports-pass',
    passName: 'E-Sports Squad Pass',
    price: 0,
    eventId: 'esports-bgmi',
    eventTitle: 'Esports Arena: BGMI Battle Royale',
    fullName: 'Sameer Khan',
    rollNo: '23105147045',
    branch: 'CE',
    year: '2nd Year (2025-29)',
    phone: '9900000045',
    email: 'sameer.k@gecsheikhpura.ac.in',
    teamName: 'Squad AlphaX',
    checkedIn: false,
    checkedInAt: null,
    bookedAt: new Date(Date.now() - 3600000 * 18).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
  },
  {
    regId: 'TS26-GECS-10023',
    passId: 'vip-innovator-pass',
    passName: 'Squad Leader & Innovator Pass',
    price: 0,
    eventId: null,
    eventTitle: null,
    fullName: 'Supriya Singh',
    rollNo: '23105147001',
    branch: 'CSE',
    year: '4th Year (2023-27)',
    phone: '9900000001',
    email: 'supriya.singh@gecsheikhpura.ac.in',
    teamName: null,
    checkedIn: false,
    checkedInAt: null,
    bookedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
];

const SEED_INQUIRIES: InquiryRecord[] = [
  {
    id: 1,
    name: 'Vikash Kumar',
    email: 'vikash.k@gecsheikhpura.ac.in',
    rollNo: '23105147031',
    subject: 'Power sockets at HackArena',
    message: 'Can our team bring multi-plug extension boards for hardware testing?',
    status: 'resolved',
    adminNote: 'Extension sockets provided at central benches.',
    resolvedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
];

export function getOfflineTeams(): TeamRegistrationRecord[] {
  try {
    const raw = localStorage.getItem(TEAMS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(SEED_TEAMS));
      return [...SEED_TEAMS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(SEED_TEAMS));
      return [...SEED_TEAMS];
    }
    return parsed as TeamRegistrationRecord[];
  } catch {
    return [...SEED_TEAMS];
  }
}

export function saveOfflineTeam(team: TeamRegistrationRecord): TeamRegistrationRecord {
  try {
    const existing = getOfflineTeams();
    const filtered = existing.filter((t) => t.teamId !== team.teamId);
    const updated = [team, ...filtered];
    localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // LocalStorage may be blocked in strict private mode
  }
  return team;
}

export function toggleOfflineTeamCheckIn(teamId: string, checkedIn: boolean): TeamRegistrationRecord | null {
  const teams = getOfflineTeams();
  const index = teams.findIndex((t) => t.teamId === teamId);
  if (index === -1) return null;

  const target = teams[index];
  const updated: TeamRegistrationRecord = {
    ...target,
    checkedIn,
    checkedInAt: checkedIn ? new Date().toISOString() : null,
  };
  teams[index] = updated;

  try {
    localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(teams));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function setOfflineTeamStatus(
  teamId: string,
  status: 'confirmed' | 'verified' | 'cancelled'
): TeamRegistrationRecord | null {
  const teams = getOfflineTeams();
  const index = teams.findIndex((t) => t.teamId === teamId);
  if (index === -1) return null;

  const updated: TeamRegistrationRecord = {
    ...teams[index],
    status,
  };
  teams[index] = updated;

  try {
    localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(teams));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function deleteOfflineTeam(teamId: string): boolean {
  const teams = getOfflineTeams();
  const filtered = teams.filter((t) => t.teamId !== teamId);
  try {
    localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(filtered));
  } catch {
    // Ignore storage errors
  }
  return filtered.length !== teams.length;
}

export function getOfflineRegistrations(): RegistrationRecord[] {
  try {
    const raw = localStorage.getItem(PASSES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PASSES_STORAGE_KEY, JSON.stringify(SEED_PASSES));
      return [...SEED_PASSES];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(PASSES_STORAGE_KEY, JSON.stringify(SEED_PASSES));
      return [...SEED_PASSES];
    }
    return parsed.map((item: any) => ({
      regId: String(item.regId || `TS26-GECS-${Math.floor(10000 + Math.random() * 90000)}`),
      passId: String(item.passId || 'all-events-pass'),
      passName: String(item.passName || 'All-Events Student Pass'),
      price: Number(item.price ?? 0),
      eventId: item.eventId ?? null,
      eventTitle: item.eventTitle ?? null,
      fullName: String(item.fullName || 'Student Delegate'),
      rollNo: String(item.rollNo || '23105147000'),
      branch: String(item.branch || 'CSE'),
      year: String(item.year || '3rd Year'),
      phone: String(item.phone || '9900000000'),
      email: String(item.email || 'student@gecsheikhpura.ac.in'),
      teamName: item.teamName ?? null,
      checkedIn: Boolean(item.checkedIn),
      checkedInAt: item.checkedInAt ?? null,
      bookedAt: String(item.bookedAt || new Date().toISOString()),
      createdAt: String(item.createdAt || item.bookedAt || new Date().toISOString()),
      verifyCode: item.verifyCode,
    }));
  } catch {
    return [...SEED_PASSES];
  }
}

export function toggleOfflineRegistrationCheckIn(regId: string, checkedIn: boolean): RegistrationRecord | null {
  const regs = getOfflineRegistrations();
  const index = regs.findIndex((r) => r.regId === regId);
  if (index === -1) return null;

  const target = regs[index];
  const updated: RegistrationRecord = {
    ...target,
    checkedIn,
    checkedInAt: checkedIn ? new Date().toISOString() : null,
  };
  regs[index] = updated;

  try {
    localStorage.setItem(PASSES_STORAGE_KEY, JSON.stringify(regs));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function deleteOfflineRegistration(regId: string): boolean {
  const regs = getOfflineRegistrations();
  const filtered = regs.filter((r) => r.regId !== regId);
  try {
    localStorage.setItem(PASSES_STORAGE_KEY, JSON.stringify(filtered));
  } catch {
    // Ignore storage errors
  }
  return filtered.length !== regs.length;
}

export function getOfflineInquiries(): InquiryRecord[] {
  try {
    const raw = localStorage.getItem(INQUIRIES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(INQUIRIES_STORAGE_KEY, JSON.stringify(SEED_INQUIRIES));
      return [...SEED_INQUIRIES];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(INQUIRIES_STORAGE_KEY, JSON.stringify(SEED_INQUIRIES));
      return [...SEED_INQUIRIES];
    }
    return parsed as InquiryRecord[];
  } catch {
    return [...SEED_INQUIRIES];
  }
}

export function buildOfflineDashboardData(): AdminDashboardData {
  const teams = getOfflineTeams();
  const regs = getOfflineRegistrations();
  const inquiries = getOfflineInquiries();

  const totalRevenue = regs.reduce((sum, r) => sum + r.price, 0);
  const checkedInCount = regs.filter((r) => r.checkedIn).length;
  const checkedInTeams = teams.filter((t) => t.checkedIn).length;
  const openInquiries = inquiries.filter((i) => i.status === 'open').length;

  const passMap = new Map<string, { count: number; revenue: number; name: string; price: number }>();
  for (const r of regs) {
    const existing = passMap.get(r.passId) ?? {
      count: 0,
      revenue: 0,
      name: r.passName,
      price: r.price,
    };
    existing.count += 1;
    existing.revenue += r.price;
    passMap.set(r.passId, existing);
  }

  const passBreakdown = Array.from(passMap.entries()).map(([passId, val]) => ({
    passId,
    passName: val.name,
    price: val.price,
    bookings: val.count,
    revenue: val.revenue,
  }));

  const branchMap = new Map<string, number>();
  for (const r of regs) {
    const b = r.branch || 'Other';
    branchMap.set(b, (branchMap.get(b) ?? 0) + 1);
  }
  const branchBreakdown = Array.from(branchMap.entries()).map(([branch, count]) => ({
    branch,
    count,
  }));

  const eventOverview = FEST_EVENTS.map((ev) => {
    const activeTeams = teams.filter((t) => t.eventId === ev.id && t.status !== 'cancelled');
    return {
      eventId: ev.id,
      eventTitle: ev.title,
      category: ev.category,
      featured: Boolean(ev.featured),
      soloBookings: regs.filter((r) => r.eventId === ev.id).length,
      activeSquads: activeTeams.length,
      squadParticipants: activeTeams.reduce((sum, t) => sum + t.members.length + 1, 0),
      checkedInSquads: activeTeams.filter((t) => t.checkedIn).length,
      resultsCount: FEST_RESULTS.filter((res) => res.eventId === ev.id).length,
    };
  });

  const scheduleRecords: ScheduleItemRecord[] = FEST_SCHEDULE.map((item, idx) => ({
    ...item,
    id: `sched-offline-${idx + 1}`,
  }));

  const faqRecords = FEST_FAQS.map((faq, idx) => ({
    id: idx + 1,
    q: faq.q,
    a: faq.a,
  }));

  const resultRecords = FEST_RESULTS.map((res) => ({
    id: res.id,
    eventId: res.eventId,
    eventTitle: res.eventTitle,
    position: res.position,
    winnerName: res.winnerName,
    teamName: res.teamName,
    branch: 'CSE',
    rollNo: '23105147000',
    prize: 'Certificate & Trophy',
    announcedAt: new Date().toISOString(),
  }));

  const leaderboard = getOfflineLeaderboard();
  const gallery = getOfflineGallery();
  const feedback = getOfflineFeedback();
  const feedbackSummary = getOfflineFeedbackSummary();

  return {
    summary: {
      totalRegistrations: regs.length,
      checkedInCount,
      totalRevenue,
      openInquiries,
      totalTeams: teams.length,
      checkedInTeams,
      totalEvents: FEST_EVENTS.length,
    },
    passBreakdown,
    branchBreakdown,
    eventOverview,
    registrations: regs,
    inquiries,
    teams,
    events: FEST_EVENTS,
    schedule: scheduleRecords,
    faqs: faqRecords,
    clubs: FEST_CLUBS,
    organizers: FEST_ORGANIZERS,
    announcements: [
      {
        id: 1,
        title: 'Offline / GitHub Pages Demo Mode Active',
        message: 'Client-side storage enabled. All registrations, passes, and check-ins are saved in your browser.',
        priority: 'info',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    ],
    results: resultRecords,
    leaderboard,
    gallery,
    feedback,
    feedbackSummary,
    coordinatorKeys: [],
    session: { role: 'organizer', label: 'Offline Organizer Mode' },
    festInfo: {
      ...FEST_INFO,
      shortCollegeName: FEST_INFO.shortCollegeName,
    },
    passes: FEST_PASSES,
    auditLogs: [
      {
        id: 1,
        action: 'STORAGE_INIT',
        targetType: 'system',
        targetId: 'offline',
        details: 'Loaded GitHub Pages client-side storage dataset',
        createdAt: new Date().toISOString(),
      },
    ],
    dbStats: {
      dbPath: 'browser:localStorage (GitHub Pages Mode)',
      journalMode: 'memory',
      foreignKeys: true,
      integrityCheck: 'ok',
      foreignKeyViolations: 0,
      schemaVersion: 12,
      pageSize: 4096,
      pageCount: 1,
      estimatedBytes: 16384,
      tableCounts: {
        registrations: regs.length,
        team_registrations: teams.length,
        inquiries: inquiries.length,
        events: FEST_EVENTS.length,
        passes: FEST_PASSES.length,
        schedule: scheduleRecords.length,
        leaderboard_entries: leaderboard.length,
        gallery_photos: gallery.length,
        event_feedback: feedback.length,
      },
    },
  };
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadOfflineTeamsCsv(teamsInput?: TeamRegistrationRecord[]): void {
  const teams = teamsInput ?? getOfflineTeams();
  const headers = [
    'Team ID',
    'Team Name',
    'Event ID',
    'Event Title',
    'Leader Name',
    'Leader Roll',
    'Leader Email',
    'Leader Phone',
    'Branch',
    'Year',
    'Members Count',
    'Members JSON',
    'Project Title',
    'Notes',
    'Status',
    'Checked In',
    'Created At',
  ];

  const escapeCell = (val: unknown) => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = teams.map((t) => [
    escapeCell(t.teamId),
    escapeCell(t.teamName),
    escapeCell(t.eventId),
    escapeCell(t.eventTitle),
    escapeCell(t.leaderName),
    escapeCell(t.leaderRoll),
    escapeCell(t.leaderEmail),
    escapeCell(t.leaderPhone),
    escapeCell(t.branch),
    escapeCell(t.year),
    escapeCell(t.members.length + 1),
    escapeCell(JSON.stringify(t.members)),
    escapeCell(t.projectTitle ?? ''),
    escapeCell(t.notes ?? ''),
    escapeCell(t.status),
    escapeCell(t.checkedIn ? 'Yes' : 'No'),
    escapeCell(t.createdAt),
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  triggerCsvDownload(`techysheikhpura-teams-${new Date().toISOString().slice(0, 10)}.csv`, csv);
}

export function downloadOfflineRegistrationsCsv(regsInput?: RegistrationRecord[]): void {
  const regs = regsInput ?? getOfflineRegistrations();
  const headers = [
    'Registration ID',
    'Pass ID',
    'Pass Name',
    'Price (INR)',
    'Event ID',
    'Event Title',
    'Full Name',
    'Roll Number',
    'Branch',
    'Year',
    'Phone',
    'Email',
    'Team Name',
    'Checked In',
    'Booked At',
  ];

  const escapeCell = (val: unknown) => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = regs.map((r) => [
    escapeCell(r.regId),
    escapeCell(r.passId),
    escapeCell(r.passName),
    escapeCell(r.price),
    escapeCell(r.eventId ?? ''),
    escapeCell(r.eventTitle ?? ''),
    escapeCell(r.fullName),
    escapeCell(r.rollNo),
    escapeCell(r.branch),
    escapeCell(r.year),
    escapeCell(r.phone),
    escapeCell(r.email),
    escapeCell(r.teamName ?? ''),
    escapeCell(r.checkedIn ? 'Yes' : 'No'),
    escapeCell(r.bookedAt),
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  triggerCsvDownload(`techysheikhpura-registrations-${new Date().toISOString().slice(0, 10)}.csv`, csv);
}

const SEED_LEADERBOARD: LeaderboardEntryRecord[] = [
  {
    id: 1,
    eventId: 'esports-bgmi',
    eventTitle: 'Esports Arena: BGMI Battle Royale',
    category: 'Esports',
    teamOrPlayer: 'AlphaX Esports',
    squadMembers: 'Vikash, Sameer, Rahul, Ankit',
    placementPoints: 30,
    killPoints: 26,
    scorePoints: 56,
    statusBadge: 'WWCD Champion',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    eventId: 'esports-bgmi',
    eventTitle: 'Esports Arena: BGMI Battle Royale',
    category: 'Esports',
    teamOrPlayer: 'Team Vikrant OP',
    squadMembers: 'Ritik, Suraj, Manish, Adarsh',
    placementPoints: 22,
    killPoints: 21,
    scorePoints: 43,
    statusBadge: '2nd Runner-Up',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 3,
    eventId: 'esports-freefire',
    eventTitle: 'Esports Arena: Free Fire Clash',
    category: 'Esports',
    teamOrPlayer: 'StormBreakers FF',
    squadMembers: 'Deepak, Sahil, Nitish, Vivek',
    placementPoints: 28,
    killPoints: 24,
    scorePoints: 52,
    statusBadge: 'Booyah King',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 4,
    eventId: 'hackarena',
    eventTitle: 'HackArena',
    category: 'Coding',
    teamOrPlayer: 'CyberKnights',
    squadMembers: 'Aman Kumar, Rohan, Priya, Vikash',
    placementPoints: 48,
    killPoints: 46,
    scorePoints: 94,
    statusBadge: '1st Jury Score / 100',
    updatedAt: new Date().toISOString(),
  },
];

const SEED_GALLERY: GalleryPhotoRecord[] = [
  {
    id: 1,
    title: 'GEC Sheikhpura Admin Block Illumination',
    category: 'Campus Ceremony',
    caption: 'Grand inauguration & main fest venue at Administrative Block, NH-333A, Mehus.',
    imageUrl: './gecs-campus.jpg',
    eventId: null,
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    title: '24H HackArena Midnight Code Sprint',
    category: 'Coding & Hackathons',
    caption: 'Engineering squads shipping real-time civic and agri-tech software overnight.',
    imageUrl: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80',
    eventId: 'hackarena',
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    title: 'Track-O-Bot Line Follower Trials',
    category: 'Robotics & Drones',
    caption: 'PID-tuned autonomous rovers clearing sharp 90-degree arena intersections.',
    imageUrl: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=900&q=80',
    eventId: 'track-o-bot',
    createdAt: new Date().toISOString(),
  },
  {
    id: 4,
    title: 'AeroStrike Quadcopter Derby',
    category: 'Robotics & Drones',
    caption: 'Precision FPV & LoS flights weaving through neon ground slaloms.',
    imageUrl: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&w=900&q=80',
    eventId: 'aerostrike',
    createdAt: new Date().toISOString(),
  },
  {
    id: 5,
    title: 'BGMI & Free Fire Amphitheater Showdown',
    category: 'Esports',
    caption: 'Full crowd cheering Erangel & Bermuda clutch finishes live on the big screen.',
    imageUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=80',
    eventId: 'esports-bgmi',
    createdAt: new Date().toISOString(),
  },
  {
    id: 6,
    title: 'TechySheikhpura Twilight Celebration',
    category: 'Campus Ceremony',
    caption: 'Students collaborating around the tech orb during closing felicitation night.',
    imageUrl: './footer-bg.jpg',
    eventId: null,
    createdAt: new Date().toISOString(),
  },
];

const SEED_FEEDBACK: EventFeedbackRecord[] = [
  {
    id: 1,
    eventId: 'hackarena',
    eventTitle: 'HackArena',
    studentName: 'Aman Kumar',
    rollNo: '230101',
    rating: 5,
    reviewText: 'Super smooth organization, fast Wi-Fi in computing center and instant QR gate verification!',
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    eventId: 'track-o-bot',
    eventTitle: 'Track-O-Bot',
    studentName: 'Priya Ranjan',
    rollNo: '230223',
    rating: 5,
    reviewText: 'Track calibration and bench testing setup was well-planned by RoboGEC team.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    eventId: 'esports-bgmi',
    eventTitle: 'Esports Arena: BGMI Battle Royale',
    studentName: 'Vikash Gupta',
    rollNo: '230288',
    rating: 5,
    reviewText: 'Free entry with big-screen shoutcasting made the Erangel finals unforgettable!',
    createdAt: new Date().toISOString(),
  },
];

export function getOfflineLeaderboard(): LeaderboardEntryRecord[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(SEED_LEADERBOARD));
      return [...SEED_LEADERBOARD];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as LeaderboardEntryRecord[]) : [...SEED_LEADERBOARD];
  } catch {
    return [...SEED_LEADERBOARD];
  }
}

export function upsertOfflineLeaderboardEntry(input: {
  id?: number;
  eventId: string;
  teamOrPlayer: string;
  squadMembers?: string;
  placementPoints: number;
  killPoints: number;
  scorePoints?: number;
  statusBadge?: string;
}): LeaderboardEntryRecord {
  const entries = getOfflineLeaderboard();
  const ev = FEST_EVENTS.find((e) => e.id === input.eventId);
  const total = input.scorePoints ?? input.placementPoints + input.killPoints;
  const saved: LeaderboardEntryRecord = {
    id: input.id ?? Date.now(),
    eventId: input.eventId,
    eventTitle: ev?.title ?? input.eventId,
    category: ev?.category ?? 'Tech',
    teamOrPlayer: input.teamOrPlayer.trim(),
    squadMembers: input.squadMembers?.trim() || null,
    placementPoints: Math.max(0, Math.round(input.placementPoints)),
    killPoints: Math.max(0, Math.round(input.killPoints)),
    scorePoints: Math.max(0, Math.round(total)),
    statusBadge: input.statusBadge?.trim() || 'Finalist',
    updatedAt: new Date().toISOString(),
  };
  const next = entries.some((e) => e.id === saved.id)
    ? entries.map((e) => (e.id === saved.id ? saved : e))
    : [saved, ...entries];
  next.sort((a, b) => b.scorePoints - a.scorePoints);
  localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(next));
  return saved;
}

export function deleteOfflineLeaderboardEntry(id: number): LeaderboardEntryRecord[] {
  const next = getOfflineLeaderboard().filter((e) => e.id !== id);
  localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function getOfflineGallery(): GalleryPhotoRecord[] {
  try {
    const raw = localStorage.getItem(GALLERY_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(SEED_GALLERY));
      return [...SEED_GALLERY];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as GalleryPhotoRecord[]) : [...SEED_GALLERY];
  } catch {
    return [...SEED_GALLERY];
  }
}

export function createOfflineGalleryPhoto(input: {
  title: string;
  category: string;
  caption: string;
  imageUrl: string;
  eventId?: string;
}): GalleryPhotoRecord {
  const current = getOfflineGallery();
  const saved: GalleryPhotoRecord = {
    id: Date.now(),
    title: input.title.trim(),
    category: input.category.trim(),
    caption: input.caption.trim(),
    imageUrl: input.imageUrl.trim(),
    eventId: input.eventId || null,
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify([saved, ...current]));
  return saved;
}

export function deleteOfflineGalleryPhoto(id: number): GalleryPhotoRecord[] {
  const next = getOfflineGallery().filter((g) => g.id !== id);
  localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function getOfflineFeedback(): EventFeedbackRecord[] {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(SEED_FEEDBACK));
      return [...SEED_FEEDBACK];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as EventFeedbackRecord[]) : [...SEED_FEEDBACK];
  } catch {
    return [...SEED_FEEDBACK];
  }
}

export function getOfflineFeedbackSummary(): FeedbackSummaryRecord[] {
  const reviews = getOfflineFeedback();
  return FEST_EVENTS.map((ev) => {
    const matching = reviews.filter((r) => r.eventId === ev.id);
    const avg = matching.length
      ? Math.round((matching.reduce((s, r) => s + r.rating, 0) / matching.length) * 100) / 100
      : 0;
    return {
      eventId: ev.id,
      eventTitle: ev.title,
      totalReviews: matching.length,
      avgRating: avg,
    };
  });
}

export function submitOfflineFeedback(input: {
  eventId: string;
  studentName: string;
  rollNo?: string;
  rating: number;
  reviewText: string;
}): { feedback: EventFeedbackRecord; summary: FeedbackSummaryRecord[] } {
  const current = getOfflineFeedback();
  const ev = FEST_EVENTS.find((e) => e.id === input.eventId);
  const saved: EventFeedbackRecord = {
    id: Date.now(),
    eventId: input.eventId,
    eventTitle: ev?.title ?? input.eventId,
    studentName: input.studentName.trim(),
    rollNo: input.rollNo?.trim().toUpperCase() || null,
    rating: Math.min(Math.max(Math.round(input.rating), 1), 5),
    reviewText: input.reviewText.trim(),
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify([saved, ...current]));
  return { feedback: saved, summary: getOfflineFeedbackSummary() };
}

export function deleteOfflineFeedback(id: number): EventFeedbackRecord[] {
  const next = getOfflineFeedback().filter((f) => f.id !== id);
  localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function bulkOfflineRegistrationCheckIn(regIds: string[], checkedIn: boolean): number {
  const idSet = new Set(regIds);
  let count = 0;
  const now = checkedIn ? new Date().toISOString() : null;
  const next = getOfflineRegistrations().map((r) => {
    if (!idSet.has(r.regId)) return r;
    count++;
    return { ...r, checkedIn, checkedInAt: now };
  });
  localStorage.setItem(PASSES_STORAGE_KEY, JSON.stringify(next));
  return count;
}

export function bulkOfflineTeamCheckIn(teamIds: string[], checkedIn: boolean): number {
  const idSet = new Set(teamIds);
  let count = 0;
  const now = checkedIn ? new Date().toISOString() : null;
  const next = getOfflineTeams().map((t) => {
    if (!idSet.has(t.teamId)) return t;
    count++;
    return { ...t, checkedIn, checkedInAt: now };
  });
  localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(next));
  return count;
}

export function downloadOfflineSnapshotJson(): void {
  const snapshot = {
    exportedAt: new Date().toISOString(),
    schemaVersion: 12,
    registrations: getOfflineRegistrations(),
    teams: getOfflineTeams(),
    inquiries: getOfflineInquiries(),
    leaderboard: getOfflineLeaderboard(),
    gallery: getOfflineGallery(),
    feedback: getOfflineFeedback(),
  };
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `techysheikhpura-offline-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export function restoreOfflineSnapshotJson(snapshot: Record<string, unknown>): {
  restoredTeams: number;
  restoredRegistrations: number;
  restoredResults: number;
} {
  let restoredTeams = 0;
  let restoredRegistrations = 0;

  if (Array.isArray(snapshot.teams)) {
    const existing = getOfflineTeams();
    const seen = new Set(existing.map((t) => t.teamId));
    const additions = (snapshot.teams as TeamRegistrationRecord[]).filter(
      (t) => t && typeof t.teamId === 'string' && !seen.has(t.teamId)
    );
    restoredTeams = additions.length;
    if (additions.length > 0) {
      localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify([...additions, ...existing]));
    }
  }

  if (Array.isArray(snapshot.registrations)) {
    const existing = getOfflineRegistrations();
    const seen = new Set(existing.map((r) => r.regId));
    const additions = (snapshot.registrations as RegistrationRecord[]).filter(
      (r) => r && typeof r.regId === 'string' && !seen.has(r.regId)
    );
    restoredRegistrations = additions.length;
    if (additions.length > 0) {
      localStorage.setItem(PASSES_STORAGE_KEY, JSON.stringify([...additions, ...existing]));
    }
  }

  return { restoredTeams, restoredRegistrations, restoredResults: 0 };
}
