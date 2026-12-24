import { FEST_INFO } from '../data/techySheikhpuraData';
import type { RegistrationRecord, TeamRegistrationRecord } from '../services/api';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PrintAttendanceSheetInput {
  eventTitle: string;
  teams: TeamRegistrationRecord[];
  registrations: RegistrationRecord[];
}

/**
 * Opens a clean A4-formatted printable desk attendance register in a new window/tab
 * for coordinators & gate volunteers to mark physical attendance at event venues.
 */
export function openPrintableAttendanceSheet(input: PrintAttendanceSheetInput): boolean {
  const win = window.open('', '_blank', 'width=960,height=780');
  if (!win) {
    return false;
  }

  const teamRows = input.teams
    .map((team, idx) => {
      const roster = [
        `${team.leaderName} (${team.leaderRoll}) [Leader]`,
        ...team.members.map((m) => `${m.name} (${m.rollNo})`),
      ].join(', ');
      return `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${escapeHtml(team.teamName)}</strong><br><small>${escapeHtml(team.teamId)}</small></td>
          <td>${escapeHtml(team.eventTitle)}</td>
          <td>${escapeHtml(roster)}</td>
          <td>${escapeHtml(team.branch)}</td>
          <td>${team.checkedIn ? 'Checked In ✓' : 'Pending'}</td>
          <td class="sig-cell"></td>
        </tr>
      `;
    })
    .join('');

  const passRows = input.registrations
    .map((reg, idx) => {
      return `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${escapeHtml(reg.fullName)}</strong><br><small>${escapeHtml(reg.regId)}</small></td>
          <td>${escapeHtml(reg.eventTitle || reg.passName)}</td>
          <td>Roll: ${escapeHtml(reg.rollNo)}${reg.teamName ? ` • Squad: ${escapeHtml(reg.teamName)}` : ''}</td>
          <td>${escapeHtml(reg.branch)} (${escapeHtml(reg.year)})</td>
          <td>${reg.checkedIn ? 'Checked In ✓' : 'Pending'}</td>
          <td class="sig-cell"></td>
        </tr>
      `;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Attendance Sheet — ${escapeHtml(input.eventTitle)} | ${escapeHtml(FEST_INFO.shortName)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    body { font-family: Arial, sans-serif; color: #111827; margin: 0; padding: 16px; }
    .header { border-bottom: 2px solid #111827; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; }
    .header h1 { margin: 0; font-size: 18px; }
    .header p { margin: 3px 0 0; font-size: 11px; color: #374151; }
    .meta { text-align: right; font-size: 11px; color: #374151; }
    h2 { font-size: 13px; margin: 16px 0 6px; text-transform: uppercase; letter-spacing: 0.04em; color: #111827; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px; }
    th, td { border: 1px solid #9ca3af; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f3f4f6; font-weight: bold; }
    .sig-cell { width: 110px; height: 26px; }
    .footer-sign { margin-top: 28px; display: flex; justify-content: space-between; font-size: 11px; }
    .sign-line { border-top: 1px solid #111827; padding-top: 4px; width: 200px; text-align: center; }
    @media print { .no-print { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(FEST_INFO.name)} — Official Event Attendance Register</h1>
      <p>${escapeHtml(FEST_INFO.collegeName)} • Track: <strong>${escapeHtml(input.eventTitle)}</strong></p>
    </div>
    <div class="meta">
      <div>Dates: ${escapeHtml(FEST_INFO.dates)}</div>
      <div>Printed: ${escapeHtml(new Date().toLocaleString('en-IN'))}</div>
      <div>Squads: ${input.teams.length} | Solo Passes: ${input.registrations.length}</div>
    </div>
  </div>
  <button class="no-print" onclick="window.print()" style="margin-bottom:12px;padding:7px 14px;font-weight:bold;cursor:pointer;">Print A4 Attendance Sheet</button>
  ${
    input.teams.length > 0
      ? `<h2>Registered Squads &amp; Teams (${input.teams.length})</h2>
         <table>
           <thead>
             <tr>
               <th>#</th>
               <th>Squad Name &amp; ID</th>
               <th>Event</th>
               <th>Roster Members &amp; Rolls</th>
               <th>Branch</th>
               <th>Portal Status</th>
               <th>Coordinator Sign</th>
             </tr>
           </thead>
           <tbody>${teamRows}</tbody>
         </table>`
      : ''
  }
  ${
    input.registrations.length > 0
      ? `<h2>Individual Pass Holders (${input.registrations.length})</h2>
         <table>
           <thead>
             <tr>
               <th>#</th>
               <th>Participant &amp; Reg ID</th>
               <th>Pass / Track</th>
               <th>Roll No</th>
               <th>Branch / Year</th>
               <th>Portal Status</th>
               <th>Gate Sign</th>
             </tr>
           </thead>
           <tbody>${passRows}</tbody>
         </table>`
      : ''
  }
  ${
    input.teams.length === 0 && input.registrations.length === 0
      ? '<p style="font-size:12px;color:#4b5563;">No participants matched the current event filter.</p>'
      : ''
  }
  <div class="footer-sign">
    <div class="sign-line">Event Faculty Coordinator</div>
    <div class="sign-line">Student Event Coordinator</div>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
