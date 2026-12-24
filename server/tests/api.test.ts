import assert from 'node:assert/strict';
import fs from 'node:fs';
import type http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createAppServer } from '../app.ts';
import { closeDatabase, initDatabase } from '../db/database.ts';
import { resetAllRateLimiters } from '../middleware/rateLimit.ts';

interface JsonResult<T = Record<string, unknown>> {
  status: number;
  headers: Headers;
  data: T;
}

describe('TechySheikhpura Backend API & SQLite Integration', () => {
  let server: http.Server;
  let baseUrl = '';
  let tempDir = '';

  async function apiJson<T = Record<string, unknown>>(
    endpoint: string,
    init?: RequestInit
  ): Promise<JsonResult<T>> {
    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
    const text = await response.text();
    const data = (text ? JSON.parse(text) : {}) as T;
    return { status: response.status, headers: response.headers, data };
  }

  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.ORGANIZER_PIN = 'TESTPIN99';
    process.env.SESSION_SECRET = 'test-signing-secret-at-least-32-chars';
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'techy-backend-test-'));
    const testDbPath = path.join(tempDir, 'fest.sqlite');

    initDatabase(testDbPath);
    server = createAppServer();
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    closeDatabase();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('seeds SQLite catalog and returns security headers on /api/health & /api/fest', async () => {
    const health = await apiJson<{
      ok: boolean;
      database: string;
      stats: { events: number; passes: number; schedule: number; faqs: number };
    }>('/api/health');

    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);
    assert.equal(health.data.database, 'sqlite');
    assert.equal(health.data.stats.events, 14);
    assert.equal(health.data.stats.passes, 3);
    assert.equal(health.data.stats.schedule, 17);
    assert.equal(health.data.stats.faqs, 5);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');
    assert.ok(health.headers.get('x-request-id'));

    const apiIndex = await apiJson<{ service: string; version: string }>('/api');
    assert.equal(apiIndex.status, 200);
    assert.match(apiIndex.data.service, /TechySheikhpura/);

    const headHealth = await fetch(`${baseUrl}/api/health`, { method: 'HEAD' });
    assert.equal(headHealth.status, 200);

    const dbHealth = await apiJson<{ ok: boolean; diagnostics: { integrityCheck: string; journalMode: string } }>(
      '/api/health/db'
    );
    assert.equal(dbHealth.status, 200);
    assert.equal(dbHealth.data.ok, true);
    assert.equal(dbHealth.data.diagnostics.integrityCheck, 'ok');
    assert.equal(dbHealth.data.diagnostics.journalMode, 'wal');

    const malformedParam = await apiJson('/api/events/%ZZ');
    assert.equal(malformedParam.status, 400);

    const filteredEvents = await apiJson<{ events: { id: string; category: string }[] }>(
      '/api/events?category=Coding'
    );
    assert.equal(filteredEvents.status, 200);
    assert.ok(filteredEvents.data.events.length >= 1);
    assert.ok(filteredEvents.data.events.every((e) => e.category === 'Coding'));
  });

  it('creates delegate pass atomically, enforces duplicate protection, and verifies pass', async () => {
    const payload = {
      passId: 'all-events-pass',
      eventId: 'hackarena',
      fullName: 'Aarav Verma',
      rollNo: '24-CSE-012',
      branch: 'Computer Science & Engineering (CSE)',
      year: '2nd Year',
      phone: '9876543210',
      email: 'aarav@gecsheikhpura.ac.in',
      teamName: 'NullPointers',
    };

    const created = await apiJson<{
      registration: { regId: string; teamName: string | null; verifyCode: string };
    }>('/api/registrations', { method: 'POST', body: JSON.stringify(payload) });
    assert.equal(created.status, 201);
    const regId = created.data.registration.regId;
    const verifyCode = created.data.registration.verifyCode;
    assert.match(regId, /^TS26-GECS-\d{5}$/);
    assert.match(verifyCode, /^[0-9A-F]{12}$/);
    assert.equal(created.data.registration.teamName, 'NullPointers');

    const duplicate = await apiJson<{ existingRegId: string }>('/api/registrations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.data.existingRegId, regId);

    const lookupValid = await apiJson<{ count: number; signatureStatus: string }>(
      `/api/registrations/verify?q=${regId}&sig=${verifyCode}`
    );
    assert.equal(lookupValid.status, 200);
    assert.equal(lookupValid.data.count, 1);
    assert.equal(lookupValid.data.signatureStatus, 'valid');

    const lookupTampered = await apiJson<{ count: number; signatureStatus: string }>(
      `/api/registrations/verify?q=${regId}&sig=DEADBEEF0000`
    );
    assert.equal(lookupTampered.status, 200);
    assert.equal(lookupTampered.data.signatureStatus, 'invalid');

    const byId = await apiJson<{ registration: { regId: string } }>(`/api/registrations/${regId}`);
    assert.equal(byId.status, 200);
    assert.equal(byId.data.registration.regId, regId);

    const stats = await apiJson<{ totalRegistrations: number }>('/api/events/hackarena/stats');
    assert.equal(stats.status, 200);
    assert.equal(stats.data.totalRegistrations, 1);
  });

  it('validates student inquiry input and stores support ticket', async () => {
    const invalid = await apiJson('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Aarav',
        email: 'not-an-email',
        subject: 'Help',
        message: 'Testing email format validation rules.',
      }),
    });
    assert.equal(invalid.status, 400);

    const created = await apiJson<{ inquiry: { id: number; status: string } }>('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Aarav Verma',
        email: 'aarav@gecsheikhpura.ac.in',
        rollNo: '24-CSE-012',
        subject: 'Power Extension Request',
        message: 'Need two additional AC sockets at desk 4 for our autonomous bot.',
      }),
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.inquiry.status, 'open');
  });

  it('issues HMAC-signed admin tokens, performs full CRUD, exports CSV, and checks rate limiting', async () => {
    resetAllRateLimiters();

    const unauth = await apiJson('/api/admin/dashboard');
    assert.equal(unauth.status, 401);

    const tampered = await apiJson('/api/admin/dashboard', {
      headers: { Authorization: 'Bearer fake.signature' },
    });
    assert.equal(tampered.status, 401);

    const badPin = await apiJson('/api/admin/auth', {
      method: 'POST',
      body: JSON.stringify({ pin: 'WRONGPIN' }),
    });
    assert.equal(badPin.status, 401);

    const auth = await apiJson<{ authenticated: boolean; token: string; expiresAt: string }>(
      '/api/admin/auth',
      { method: 'POST', body: JSON.stringify({ pin: 'TESTPIN99' }) }
    );
    assert.equal(auth.status, 200);
    assert.equal(auth.data.authenticated, true);
    assert.ok(auth.data.token.includes('.'));

    const bearerHeaders = { Authorization: `Bearer ${auth.data.token}` };

    // Fest metadata patch
    const festUpdate = await apiJson<{ festInfo: { tagline: string } }>('/api/admin/fest', {
      method: 'PATCH',
      headers: bearerHeaders,
      body: JSON.stringify({ tagline: 'Engineered In Sheikhpura' }),
    });
    assert.equal(festUpdate.status, 200);
    assert.equal(festUpdate.data.festInfo.tagline, 'Engineered In Sheikhpura');

    // Event create -> update -> delete
    const createdEvent = await apiJson<{ event: { id: string; title: string } }>('/api/admin/events', {
      method: 'POST',
      headers: bearerHeaders,
      body: JSON.stringify({
        title: 'AI Kernel Quest',
        tagline: 'Automated systems challenge',
        category: 'Coding',
        date: 'Day 2 (Sep 29)',
        time: '01:00 PM',
        venue: 'Computing Lab 2',
        description: 'Optimize algorithmic pipelines cleanly.',
      }),
    });
    assert.equal(createdEvent.status, 201);
    const evId = createdEvent.data.event.id;

    const updatedEvent = await apiJson<{ event: { venue: string } }>(`/api/admin/events/${evId}`, {
      method: 'PUT',
      headers: bearerHeaders,
      body: JSON.stringify({ venue: 'Main Innovation Hall' }),
    });
    assert.equal(updatedEvent.status, 200);
    assert.equal(updatedEvent.data.event.venue, 'Main Innovation Hall');

    const deletedEvent = await apiJson(`/api/admin/events/${evId}`, {
      method: 'DELETE',
      headers: bearerHeaders,
    });
    assert.equal(deletedEvent.status, 200);

    // Schedule CRUD
    const schedAdd = await apiJson<{ item: { id: string } }>('/api/admin/schedule', {
      method: 'POST',
      headers: bearerHeaders,
      body: JSON.stringify({
        day: 'Day 2',
        time: '04:45 PM',
        title: 'Backend Demo Showcase',
        category: 'Tech Talk',
        venue: 'Auditorium',
        description: 'Live walkthrough of campus systems.',
      }),
    });
    assert.equal(schedAdd.status, 201);
    const schedPatch = await apiJson<{ item: { venue: string } }>(
      `/api/admin/schedule/${schedAdd.data.item.id}`,
      {
        method: 'PATCH',
        headers: bearerHeaders,
        body: JSON.stringify({ venue: 'Smart Seminar Hall' }),
      }
    );
    assert.equal(schedPatch.status, 200);
    assert.equal(schedPatch.data.item.venue, 'Smart Seminar Hall');

    const schedDel = await apiJson(`/api/admin/schedule/${schedAdd.data.item.id}`, {
      method: 'DELETE',
      headers: bearerHeaders,
    });
    assert.equal(schedDel.status, 200);

    // FAQ CRUD (including PATCH)
    const faqAdd = await apiJson<{ faq: { id: number } }>('/api/admin/faqs', {
      method: 'POST',
      headers: bearerHeaders,
      body: JSON.stringify({
        q: 'Can teams include students from multiple branches?',
        a: 'Yes, cross-department teams within GEC Sheikhpura are allowed.',
      }),
    });
    assert.equal(faqAdd.status, 201);
    const faqPatch = await apiJson<{ faq: { a: string } }>(`/api/admin/faqs/${faqAdd.data.faq.id}`, {
      method: 'PATCH',
      headers: bearerHeaders,
      body: JSON.stringify({ a: 'Updated cross-department team allowance confirmed.' }),
    });
    assert.equal(faqPatch.status, 200);
    assert.match(faqPatch.data.faq.a, /Updated cross-department/);
    const faqDel = await apiJson(`/api/admin/faqs/${faqAdd.data.faq.id}`, {
      method: 'DELETE',
      headers: bearerHeaders,
    });
    assert.equal(faqDel.status, 200);

    // Community entities: Clubs, Organizers, Announcements, Event Results + Inquiry Trigger/Note
    const clubsRes = await apiJson<{ clubs: { id: string }[] }>('/api/clubs');
    assert.equal(clubsRes.status, 200);
    assert.equal(clubsRes.data.clubs.length, 5);

    const orgsRes = await apiJson<{ organizers: { category: string; name: string }[] }>(
      '/api/organizers?category=student'
    );
    assert.equal(orgsRes.status, 200);
    assert.ok(orgsRes.data.organizers.length >= 1);
    assert.equal(orgsRes.data.organizers[0]?.name, 'Supriya Singh');

    const clubCreate = await apiJson<{ club: { id: string } }>('/api/admin/clubs', {
      method: 'POST',
      headers: bearerHeaders,
      body: JSON.stringify({
        name: 'CloudNative GECS',
        role: 'Backend & DevOps Circle',
        icon: 'cpu',
        leadName: 'Dilkhush',
      }),
    });
    assert.equal(clubCreate.status, 201);
    const clubDel = await apiJson(`/api/admin/clubs/${clubCreate.data.club.id}`, {
      method: 'DELETE',
      headers: bearerHeaders,
    });
    assert.equal(clubDel.status, 200);

    const noticeAdd = await apiJson<{ announcement: { id: number; isActive: boolean } }>(
      '/api/admin/announcements',
      {
        method: 'POST',
        headers: bearerHeaders,
        body: JSON.stringify({
          title: 'Keynote Room Update',
          message: 'Shifted keynote session to Main Auditorium Hall.',
          priority: 'urgent',
        }),
      }
    );
    assert.equal(noticeAdd.status, 201);
    const noticeToggle = await apiJson<{ announcement: { isActive: boolean } }>(
      `/api/admin/announcements/${noticeAdd.data.announcement.id}`,
      {
        method: 'PATCH',
        headers: bearerHeaders,
        body: JSON.stringify({ isActive: false }),
      }
    );
    assert.equal(noticeToggle.status, 200);
    assert.equal(noticeToggle.data.announcement.isActive, false);
    const noticeDel = await apiJson(`/api/admin/announcements/${noticeAdd.data.announcement.id}`, {
      method: 'DELETE',
      headers: bearerHeaders,
    });
    assert.equal(noticeDel.status, 200);

    const resultAdd = await apiJson<{ result: { id: number; eventTitle: string } }>(
      '/api/admin/results',
      {
        method: 'POST',
        headers: bearerHeaders,
        body: JSON.stringify({
          eventId: 'hackarena',
          position: '1st Place',
          winnerName: 'Aarav Verma',
          teamName: 'NullPointers',
          branch: 'CSE',
          prize: '₹18,000',
        }),
      }
    );
    assert.equal(resultAdd.status, 201);
    const publicResults = await apiJson<{ results: { id: number }[] }>('/api/results?eventId=hackarena');
    assert.equal(publicResults.status, 200);
    assert.equal(publicResults.data.results.length, 1);
    const resultDel = await apiJson(`/api/admin/results/${resultAdd.data.result.id}`, {
      method: 'DELETE',
      headers: bearerHeaders,
    });
    assert.equal(resultDel.status, 200);

    const resolvedInq = await apiJson<{
      inquiry: { status: string; adminNote: string | null; resolvedAt: string | null };
    }>('/api/admin/inquiries/1/status', {
      method: 'PATCH',
      headers: bearerHeaders,
      body: JSON.stringify({ status: 'resolved', adminNote: 'Socket strip assigned at Desk 4' }),
    });
    assert.equal(resolvedInq.status, 200);
    assert.equal(resolvedInq.data.inquiry.status, 'resolved');
    assert.equal(resolvedInq.data.inquiry.adminNote, 'Socket strip assigned at Desk 4');
    assert.ok(resolvedInq.data.inquiry.resolvedAt);

    // SQLite Diagnostics & Online VACUUM INTO Binary Snapshot Backup
    const dbStats = await apiJson<{
      dbStats: { integrityCheck: string; schemaVersion: number; tableCounts: Record<string, number> };
    }>('/api/admin/db/stats', { headers: bearerHeaders });
    assert.equal(dbStats.status, 200);
    assert.equal(dbStats.data.dbStats.integrityCheck, 'ok');
    assert.equal(dbStats.data.dbStats.schemaVersion, 12);
    assert.equal(Object.keys(dbStats.data.dbStats.tableCounts).length, 23);

    const optimizeRes = await apiJson<{ ok: boolean }>('/api/admin/db/optimize', {
      method: 'POST',
      headers: bearerHeaders,
    });
    assert.equal(optimizeRes.status, 200);
    assert.equal(optimizeRes.data.ok, true);

    const facultyRes = await apiJson<{ organizers: { id: string; name: string }[] }>(
      '/api/organizers?category=faculty'
    );
    assert.equal(facultyRes.status, 200);
    assert.equal(facultyRes.data.organizers[0]?.name, 'Dr. Anil Singh Yadav');

    const footerContactsRes = await apiJson<{ organizers: { name: string; featuredFooter: boolean; linkedin?: string }[] }>(
      '/api/organizers?category=student'
    );
    assert.equal(footerContactsRes.status, 200);
    assert.deepEqual(
      footerContactsRes.data.organizers.filter((m) => m.featuredFooter).map((m) => m.name),
      ['Supriya Singh']
    );
    assert.equal(
      footerContactsRes.data.organizers.find((m) => m.featuredFooter)?.linkedin,
      'https://www.linkedin.com/in/supriya-singh-6ba07a370/'
    );

    const backupRes = await fetch(`${baseUrl}/api/admin/db/backup`, { headers: bearerHeaders });
    assert.equal(backupRes.status, 200);
    const backupBuf = Buffer.from(await backupRes.arrayBuffer());
    assert.ok(backupBuf.subarray(0, 15).toString('utf8').startsWith('SQLite format 3'));

    // Pass tier update
    const passUpdate = await apiJson<{ pass: { id: string; price: number } }>(
      '/api/admin/passes/vip-innovator-pass',
      {
        method: 'PATCH',
        headers: bearerHeaders,
        body: JSON.stringify({ price: 249 }),
      }
    );
    assert.equal(passUpdate.status, 200);
    assert.equal(passUpdate.data.pass.price, 249);

    // Seed formula-looking name + signed phone for CSV safety & pagination check
    const formulaReg = await apiJson('/api/registrations', {
      method: 'POST',
      body: JSON.stringify({
        passId: 'vip-innovator-pass',
        fullName: '=1+1',
        rollNo: '24-ME-099',
        branch: 'Mechanical Engineering (ME)',
        year: '2nd Year',
        phone: '+91 9876543210',
        email: 'csvguard@gecsheikhpura.ac.in',
      }),
    });
    assert.equal(formulaReg.status, 201);

    const paginated = await apiJson<{
      total: number;
      page: number;
      items: { rollNo: string }[];
    }>('/api/admin/registrations?q=csvguard&passId=vip-innovator-pass&page=1&limit=10', {
      headers: bearerHeaders,
    });
    assert.equal(paginated.status, 200);
    assert.equal(paginated.data.total, 1);
    assert.equal(paginated.data.items.length, 1);
    assert.equal(paginated.data.items[0].rollNo, '24-ME-099');

    // CSV export with formula injection hardening + phone preservation
    const csvResponse = await fetch(`${baseUrl}/api/admin/registrations/export.csv`, {
      headers: bearerHeaders,
    });
    assert.equal(csvResponse.status, 200);
    const csvBody = await csvResponse.text();
    assert.ok(csvBody.includes('RegID,FullName'));
    assert.ok(csvBody.includes('VerifyCode'));
    assert.ok(csvBody.includes('Aarav Verma'));
    assert.ok(csvBody.includes("'=1+1"));
    assert.ok(!csvBody.includes('"=1+1"'));
    assert.ok(csvBody.includes('+91 9876543210'));

    // Audit trail verification
    const audit = await apiJson<{ auditLogs: { action: string }[] }>('/api/admin/audit?limit=50', {
      headers: bearerHeaders,
    });
    assert.equal(audit.status, 200);
    const actions = new Set(audit.data.auditLogs.map((entry) => entry.action));
    assert.ok(actions.has('ADMIN_LOGIN'));
    assert.ok(actions.has('FEST_UPDATED'));
    assert.ok(actions.has('PASS_UPDATED'));
    assert.ok(actions.has('CSV_EXPORTED'));
    assert.ok(actions.has('DB_BACKUP'));
    assert.ok(actions.has('RESULT_PUBLISHED'));
    assert.ok(actions.has('ANNOUNCEMENT_CREATED'));

    // Brute force auth rate limiting returns 429 after 15 requests
    resetAllRateLimiters();
    const attempts = await Promise.all(
      Array.from({ length: 15 }, () =>
        apiJson('/api/admin/auth', {
          method: 'POST',
          body: JSON.stringify({ pin: 'BAD' }),
        })
      )
    );
    assert.ok(attempts.every((attempt) => attempt.status === 401));
    const blocked = await apiJson('/api/admin/auth', {
      method: 'POST',
      body: JSON.stringify({ pin: 'TESTPIN99' }),
    });
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.get('retry-after'));
  });

  it('handles team registration, duplicate prevention, and admin desk operations', async () => {
    // Register a new team for HackArena
    const createRes = await apiJson<{
      teamRegistration: {
        teamId: string;
        teamName: string;
        eventTitle: string;
        leaderRoll: string;
        members: { name: string; rollNo: string }[];
        checkedIn: boolean;
      };
      activityStream: { action: string }[];
    }>('/api/team-registrations', {
      method: 'POST',
      body: JSON.stringify({
        teamName: 'Binary Blitzers',
        eventId: 'hackarena',
        leaderName: 'Sneha Kumari',
        leaderRoll: '23105147088',
        leaderEmail: 'sneha.k@gecsheikhpura.ac.in',
        leaderPhone: '9876543299',
        branch: 'Computer Science & Engineering (CSE)',
        year: '3rd Year (2024-28)',
        projectTitle: 'Smart Campus Emergency Alert Hub',
        notes: 'Require 2 LAN ports or Wi-Fi hotspot',
        members: [
          { name: 'Kavita Singh', rollNo: '23105147089', branch: 'CSE' },
          { name: 'Manish Raj', rollNo: '23105147090', branch: 'ECE' },
        ],
      }),
    });

    assert.equal(createRes.status, 201);
    const team = createRes.data.teamRegistration;
    assert.ok(team.teamId.startsWith('TS26-TEAM-'));
    assert.equal(team.teamName, 'Binary Blitzers');
    assert.equal(team.eventTitle, 'HackArena');
    assert.equal(team.members.length, 2);
    assert.equal(team.checkedIn, false);

    // Duplicate check for same event & leader roll
    const duplicateRes = await apiJson<{ error: string; existingTeamId: string }>('/api/team-registrations', {
      method: 'POST',
      body: JSON.stringify({
        teamName: 'Binary Blitzers 2',
        eventId: 'hackarena',
        leaderName: 'Sneha Duplicate',
        leaderRoll: '23105147088',
        leaderEmail: 'other@gecsheikhpura.ac.in',
        leaderPhone: '9876543299',
        branch: 'CSE',
        year: '3rd Year',
        members: [],
      }),
    });
    assert.equal(duplicateRes.status, 409);
    assert.equal(duplicateRes.data.existingTeamId, team.teamId);

    // Verify / search team
    const verifyRes = await apiJson<{
      count: number;
      teams: { teamId: string; teamName: string }[];
    }>(`/api/team-registrations/verify?q=${encodeURIComponent(team.teamName)}`);
    assert.equal(verifyRes.status, 200);
    assert.ok(verifyRes.data.count >= 1);
    assert.equal(verifyRes.data.teams[0]?.teamId, team.teamId);

    // Verify by non-leader squad member roll number (via normalized team_members table)
    const memberVerifyRes = await apiJson<{
      count: number;
      teams: { teamId: string }[];
    }>('/api/team-registrations/verify?q=23105147089');
    assert.equal(memberVerifyRes.status, 200);
    assert.ok(memberVerifyRes.data.teams.some((t) => t.teamId === team.teamId));

    // Get single team
    const getRes = await apiJson<{ teamRegistration: { teamId: string } }>(
      `/api/team-registrations/${team.teamId}`
    );
    assert.equal(getRes.status, 200);
    assert.equal(getRes.data.teamRegistration.teamId, team.teamId);

    // Admin Auth
    resetAllRateLimiters();
    const authRes = await apiJson<{ token: string }>('/api/admin/auth', {
      method: 'POST',
      body: JSON.stringify({ pin: 'TESTPIN99' }),
    });
    assert.equal(authRes.status, 200);
    const token = authRes.data.token;
    const adminHeaders = { Authorization: `Bearer ${token}` };

    // Admin list teams
    const adminTeams = await apiJson<{ teams: { teamId: string }[] }>('/api/admin/teams', {
      headers: adminHeaders,
    });
    assert.equal(adminTeams.status, 200);
    assert.ok(adminTeams.data.teams.some((t) => t.teamId === team.teamId));

    // Admin check-in team
    const checkinRes = await apiJson<{ team: { teamId: string; checkedIn: boolean } }>(
      `/api/admin/teams/${team.teamId}/checkin`,
      {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ checkedIn: true }),
      }
    );
    assert.equal(checkinRes.status, 200);
    assert.equal(checkinRes.data.team.checkedIn, true);

    // Admin update squad status (confirmed -> verified -> cancelled)
    const statusRes = await apiJson<{ team: { teamId: string; status: string } }>(
      `/api/admin/teams/${team.teamId}/status`,
      {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ status: 'verified' }),
      }
    );
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.data.team.status, 'verified');

    // Admin dashboard includes eventOverview and dailyTrend analytics views
    const dashAnalytics = await apiJson<{
      eventOverview: { eventId: string; activeSquads: number }[];
      dailyTrend: { day: string }[];
    }>('/api/admin/dashboard', { headers: adminHeaders });
    assert.equal(dashAnalytics.status, 200);
    assert.ok(dashAnalytics.data.eventOverview.length === 14);
    assert.ok(Array.isArray(dashAnalytics.data.dailyTrend));

    // Admin export CSV
    const csvRes = await fetch(`${baseUrl}/api/admin/teams/export.csv`, {
      headers: adminHeaders,
    });
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('Binary Blitzers'));

    // Admin delete team
    const deleteRes = await apiJson<{ deleted: boolean; teamId: string }>(
      `/api/admin/teams/${team.teamId}`,
      {
        method: 'DELETE',
        headers: adminHeaders,
      }
    );
    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.data.deleted, true);
  });

  it('enforces Migration 10 schema upgrades, normalized team_members, FTS5 search, and diagnostics', async () => {
    resetAllRateLimiters();

    // 1. FTS5 prefix search on events
    const ftsRes = await apiJson<{ events: { id: string; title: string }[] }>('/api/events?q=hack');
    assert.equal(ftsRes.status, 200);
    assert.ok(ftsRes.data.events.some((e) => e.id === 'hackarena'));

    // 2. Duplicate roll inside the same squad -> 400
    const intraDup = await apiJson<{ error: string }>('/api/team-registrations', {
      method: 'POST',
      body: JSON.stringify({
        teamName: 'Self Dup Squad',
        eventId: 'track-o-bot',
        leaderName: 'Ravi Verma',
        leaderRoll: '24105147091',
        leaderEmail: 'ravi.dup@gecsheikhpura.ac.in',
        leaderPhone: '9876543288',
        branch: 'ECE',
        year: '2nd Year',
        members: [{ name: 'Ravi Clone', rollNo: '24105147091', branch: 'ECE' }],
      }),
    });
    assert.equal(intraDup.status, 400);
    assert.match(intraDup.data.error, /Duplicate roll number/i);

    // 3. Cross-squad duplicate member roll via normalized team_members -> 409
    const squadA = await apiJson<{ teamRegistration: { teamId: string } }>('/api/team-registrations', {
      method: 'POST',
      body: JSON.stringify({
        teamName: 'Alpha Robots',
        eventId: 'track-o-bot',
        leaderName: 'Kiran Rao',
        leaderRoll: '24105147101',
        leaderEmail: 'kiran@gecsheikhpura.ac.in',
        leaderPhone: '9876543277',
        branch: 'ECE',
        year: '2nd Year',
        members: [{ name: 'Shared Member', rollNo: '24105147102', branch: 'EE' }],
      }),
    });
    assert.equal(squadA.status, 201);

    const squadB = await apiJson<{ error: string; existingTeamId: string }>('/api/team-registrations', {
      method: 'POST',
      body: JSON.stringify({
        teamName: 'Beta Robots',
        eventId: 'track-o-bot',
        leaderName: 'Nitin Kumar',
        leaderRoll: '24105147103',
        leaderEmail: 'nitin@gecsheikhpura.ac.in',
        leaderPhone: '9876543276',
        branch: 'EE',
        year: '2nd Year',
        members: [{ name: 'Shared Member Again', rollNo: '24105147102', branch: 'EE' }],
      }),
    });
    assert.equal(squadB.status, 409);
    assert.equal(squadB.data.existingTeamId, squadA.data.teamRegistration.teamId);

    // 4. Diagnostics report v10, 0 FK violations, team_members count, indexes, views, triggers
    const dbHealth = await apiJson<{
      diagnostics: {
        schemaVersion: number;
        foreignKeyViolations: number;
        indexCount: number;
        viewCount: number;
        triggerCount: number;
        tableCounts: Record<string, number>;
      };
    }>('/api/health/db');
    assert.equal(dbHealth.status, 200);
    assert.equal(dbHealth.data.diagnostics.schemaVersion, 12);
    assert.equal(dbHealth.data.diagnostics.foreignKeyViolations, 0);
    assert.ok(dbHealth.data.diagnostics.tableCounts.team_members >= 2);
    assert.ok(dbHealth.data.diagnostics.indexCount >= 20);
    assert.ok(dbHealth.data.diagnostics.viewCount >= 7);
    assert.ok(dbHealth.data.diagnostics.triggerCount >= 8);

    // 5. Optimize endpoint runs ANALYZE + PRAGMA optimize + WAL checkpoint
    const authRes = await apiJson<{ token: string }>('/api/admin/auth', {
      method: 'POST',
      body: JSON.stringify({ pin: 'TESTPIN99' }),
    });
    assert.equal(authRes.status, 200);
    const optRes = await apiJson<{ ok: boolean; result: { message: string } }>('/api/admin/db/optimize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authRes.data.token}` },
    });
    assert.equal(optRes.status, 200);
    assert.match(optRes.data.result.message, /analyzed/i);

    // Cleanup squadA cascades to team_members automatically
    await apiJson(`/api/admin/teams/${squadA.data.teamRegistration.teamId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authRes.data.token}` },
    });
  });

  it('v12 community endpoints: leaderboard, gallery, feedback, scoped coordinator PIN, bulk check-in, JSON export/restore, and SSE stream', async () => {
    const lbPublic = await apiJson<{ leaderboard: { eventId: string; scorePoints: number }[] }>('/api/leaderboard');
    assert.equal(lbPublic.status, 200);
    assert.ok(lbPublic.data.leaderboard.length >= 5);

    const galleryPublic = await apiJson<{ gallery: { id: number; category: string }[] }>('/api/gallery');
    assert.equal(galleryPublic.status, 200);
    assert.ok(galleryPublic.data.gallery.length >= 6);

    const feedbackSubmit = await apiJson<{
      feedback: { id: number; rating: number; eventId: string };
      summary: { eventId: string; totalReviews: number; avgRating: number }[];
    }>('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({
        eventId: 'hackarena',
        studentName: 'Riya Kumari',
        rollNo: '23105147099',
        rating: 5,
        reviewText: 'Super clean registration and fast QR badge check!',
      }),
    });
    assert.equal(feedbackSubmit.status, 201);
    assert.equal(feedbackSubmit.data.feedback.rating, 5);
    assert.ok(feedbackSubmit.data.summary.some((s) => s.eventId === 'hackarena' && s.totalReviews >= 1));

    const organizerAuth = await apiJson<{ token: string; role: string }>('/api/admin/auth', {
      method: 'POST',
      body: JSON.stringify({ pin: 'TESTPIN99' }),
    });
    assert.equal(organizerAuth.status, 200);
    assert.equal(organizerAuth.data.role, 'organizer');
    const orgHeaders = { Authorization: `Bearer ${organizerAuth.data.token}` };

    // Issue scoped Coordinator PIN for esports-bgmi only
    const coordCreate = await apiJson<{ coordinatorKey: { id: number; eventId: string } }>('/api/admin/coordinators', {
      method: 'POST',
      headers: orgHeaders,
      body: JSON.stringify({ label: 'BGMI Desk Lead', eventId: 'esports-bgmi', pin: 'BGMI2026' }),
    });
    assert.equal(coordCreate.status, 201);

    const coordLogin = await apiJson<{ token: string; role: string; eventScope: string }>('/api/admin/auth', {
      method: 'POST',
      body: JSON.stringify({ pin: 'BGMI2026' }),
    });
    assert.equal(coordLogin.status, 200);
    assert.equal(coordLogin.data.role, 'coordinator');
    assert.equal(coordLogin.data.eventScope, 'esports-bgmi');
    const coordHeaders = { Authorization: `Bearer ${coordLogin.data.token}` };

    // Coordinator can post esports-bgmi leaderboard point, but gets 403 for hackarena or organizer-only audit log
    const allowedLb = await apiJson<{ entry: { id: number; scorePoints: number } }>('/api/admin/leaderboard', {
      method: 'POST',
      headers: coordHeaders,
      body: JSON.stringify({
        eventId: 'esports-bgmi',
        teamOrPlayer: 'Scoped Squad QA',
        placementPoints: 15,
        killPoints: 12,
        statusBadge: 'Verified Match',
      }),
    });
    assert.equal(allowedLb.status, 201);
    assert.equal(allowedLb.data.entry.scorePoints, 27);

    const deniedLb = await apiJson<{ error: string }>('/api/admin/leaderboard', {
      method: 'POST',
      headers: coordHeaders,
      body: JSON.stringify({
        eventId: 'hackarena',
        teamOrPlayer: 'Unauthorized Track',
        placementPoints: 10,
        killPoints: 10,
      }),
    });
    assert.equal(deniedLb.status, 403);

    const deniedAudit = await apiJson<{ error: string }>('/api/admin/audit', {
      headers: coordHeaders,
    });
    assert.equal(deniedAudit.status, 403);

    // Cleanup coordinator leaderboard entry & key via organizer
    await apiJson(`/api/admin/leaderboard/${allowedLb.data.entry.id}`, {
      method: 'DELETE',
      headers: orgHeaders,
    });
    await apiJson(`/api/admin/coordinators/${coordCreate.data.coordinatorKey.id}`, {
      method: 'DELETE',
      headers: orgHeaders,
    });

    // Bulk check-in for teams
    const bulkTeamsRes = await apiJson<{ updatedCount: number; checkedIn: boolean }>('/api/admin/teams/bulk-checkin', {
      method: 'POST',
      headers: orgHeaders,
      body: JSON.stringify({ teamIds: ['TS26-TEAM-101'], checkedIn: true }),
    });
    assert.equal(bulkTeamsRes.status, 200);
    assert.equal(bulkTeamsRes.data.updatedCount, 1);

    // JSON export + non-destructive restore
    const exportJson = await apiJson<{ schemaVersion: number; teams: unknown[]; registrations: unknown[] }>(
      '/api/admin/db/export.json',
      { headers: orgHeaders }
    );
    assert.equal(exportJson.status, 200);
    assert.equal(exportJson.data.schemaVersion, 12);

    const restoreRes = await apiJson<{ ok: boolean; restoredTeams: number }>('/api/admin/db/restore.json', {
      method: 'POST',
      headers: orgHeaders,
      body: JSON.stringify({
        teams: [
          {
            teamId: 'TS26-TEAM-RESTORE-1',
            teamName: 'Restored Pioneers',
            eventId: 'hackarena',
            eventTitle: 'HackArena',
            leaderName: 'Restored Lead',
            leaderRoll: '23105147888',
            leaderEmail: 'restored.lead@gecsheikhpura.ac.in',
            leaderPhone: '9876543999',
            branch: 'CSE',
            year: '3rd Year',
            members: [],
            status: 'confirmed',
            checkedIn: false,
          },
        ],
      }),
    });
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.data.restoredTeams, 1);

    // Clean up restored team
    await apiJson('/api/admin/teams/TS26-TEAM-RESTORE-1', {
      method: 'DELETE',
      headers: orgHeaders,
    });

    // SSE real-time stream handshake test
    const controller = new AbortController();
    const sseResp = await fetch(`${baseUrl}/api/stream`, { signal: controller.signal });
    assert.equal(sseResp.status, 200);
    assert.match(sseResp.headers.get('content-type') || '', /text\/event-stream/i);
    const reader = sseResp.body?.getReader();
    assert.ok(reader);
    const firstChunk = await reader.read();
    const decoded = new TextDecoder().decode(firstChunk.value);
    assert.match(decoded, /event:\s*connected/);
    controller.abort();
  });
});
