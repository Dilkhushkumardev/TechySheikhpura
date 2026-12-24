import QRCode from 'qrcode';
import { FEST_INFO } from '../data/techySheikhpuraData';
import { buildPassVerifyUrl } from './qrVerifyUrl';

export interface CertificateRenderInput {
  id: string;
  recipientName: string;
  rollNo: string;
  branch: string;
  eventOrPassTitle: string;
  subtitle?: string;
  verifySig?: string;
  isTeam?: boolean;
  winnerPosition?: string;
  winnerPrize?: string;
}

/**
 * Generates and downloads an official high-resolution (1600x1120) TechySheikhpura '26
 * Digital E-Certificate PNG (auto-upgraded to Gold Winner Edition when winnerPosition is set).
 */
export async function downloadDigitalCertificate(input: CertificateRenderInput): Promise<void> {
  const width = 1600;
  const height = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available');
  }

  const isGold = Boolean(input.winnerPosition?.trim());

  // Deep cyber void or Gold Royale background with radial highlights
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (isGold) {
    bg.addColorStop(0, '#140c02');
    bg.addColorStop(0.5, '#070400');
    bg.addColorStop(1, '#1b1103');
  } else {
    bg.addColorStop(0, '#090212');
    bg.addColorStop(0.5, '#040108');
    bg.addColorStop(1, '#110420');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, height * 0.38, 40, width / 2, height * 0.38, 620);
  glow.addColorStop(0, isGold ? 'rgba(251, 191, 36, 0.24)' : 'rgba(217, 70, 239, 0.16)');
  glow.addColorStop(1, 'rgba(2, 0, 3, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer & inner metallic gradient borders
  const borderGrad = ctx.createLinearGradient(0, 0, width, height);
  if (isGold) {
    borderGrad.addColorStop(0, '#fde047');
    borderGrad.addColorStop(0.5, '#f59e0b');
    borderGrad.addColorStop(1, '#fef08a');
  } else {
    borderGrad.addColorStop(0, '#d946ef');
    borderGrad.addColorStop(0.5, '#34d399');
    borderGrad.addColorStop(1, '#a855f7');
  }
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = isGold ? 8 : 6;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  ctx.strokeStyle = isGold ? 'rgba(251, 191, 36, 0.32)' : 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  // Header Institution & Fest Branding
  ctx.textAlign = 'center';
  ctx.fillStyle = isGold ? '#fcd34d' : '#34d399';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(FEST_INFO.collegeName.toUpperCase(), width / 2, 130);

  ctx.fillStyle = isGold ? '#fffbeb' : '#ffffff';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText("TECHY SHEIKHPURA '26", width / 2, 200);

  ctx.fillStyle = isGold ? '#fbbf24' : '#e879f9';
  ctx.font = 'bold 22px monospace';
  const badgeHeading = isGold
    ? input.isTeam
      ? 'GOLD WINNER CERTIFICATE OF EXCELLENCE • SQUAD CHAMPION'
      : 'GOLD WINNER CERTIFICATE OF EXCELLENCE • LAUREATE'
    : input.isTeam
      ? 'OFFICIAL DIGITAL SQUAD CERTIFICATE'
      : 'OFFICIAL DIGITAL DELEGATE CERTIFICATE';
  ctx.fillText(badgeHeading, width / 2, 250);

  // Divider rule
  ctx.strokeStyle = isGold ? 'rgba(251, 191, 36, 0.5)' : 'rgba(217, 70, 239, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(420, 285);
  ctx.lineTo(1180, 285);
  ctx.stroke();

  // Body Text
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '26px sans-serif';
  ctx.fillText(
    isGold
      ? 'This Gold Distinction honors and certifies that'
      : 'This digital credential proudly certifies that',
    width / 2,
    365
  );

  ctx.fillStyle = isGold ? '#fef3c7' : '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(input.recipientName, width / 2, 460);

  ctx.fillStyle = isGold ? '#fcd34d' : '#f0abfc';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`ROLL / REG NO: ${input.rollNo}   •   ${input.branch}`, width / 2, 520);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '26px sans-serif';
  ctx.fillText(
    isGold
      ? `secured ${input.winnerPosition} position & excellence honours in`
      : input.isTeam
        ? 'officially registered and participated with their squad under'
        : 'officially registered and participated in',
    width / 2,
    595
  );

  ctx.fillStyle = isGold ? '#fde047' : '#6ee7b7';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(input.eventOrPassTitle, width / 2, 660);

  const subLine = isGold
    ? [input.winnerPrize ? `Award: ${input.winnerPrize}` : null, input.subtitle].filter(Boolean).join(' • ')
    : input.subtitle;
  if (subLine) {
    ctx.fillStyle = isGold ? '#f59e0b' : '#94a3b8';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(subLine, width / 2, 706);
  }

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '22px sans-serif';
  ctx.fillText(
    `Held at Government Engineering College, Sheikhpura • ${FEST_INFO.dates}`,
    width / 2,
    765
  );

  // Signatures (Left & Center)
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(130, 955);
  ctx.lineTo(470, 955);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Dr. Anil Singh Yadav', 130, 992);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px monospace';
  ctx.fillText('Chief Patron & Principal', 130, 1022);

  ctx.beginPath();
  ctx.moveTo(570, 955);
  ctx.lineTo(910, 955);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Supriya Singh', 570, 992);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px monospace';
  ctx.fillText('Student Convenor & Lead Organizer', 570, 1022);

  // Verification metadata & scannable QR on bottom right
  const verifyUrl = buildPassVerifyUrl(input.id, input.verifySig);
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, verifyUrl, {
    width: 170,
    margin: 2,
    color: { dark: '#020003', light: '#ffffff' },
  });

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(1285, 845, 190, 190);
  ctx.drawImage(qrCanvas, 1295, 855, 170, 170);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#f0abfc';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`CERT ID: ${input.id}`, 1255, 920);
  if (input.verifySig) {
    ctx.fillStyle = '#34d399';
    ctx.font = '16px monospace';
    ctx.fillText(`HMAC SEAL: ${input.verifySig}`, 1255, 952);
  }
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px monospace';
  ctx.fillText('Scan QR to verify online', 1255, 985);

  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = isGold
    ? `TechySheikhpura26-GoldWinner-${input.id}.png`
    : `TechySheikhpura26-Certificate-${input.id}.png`;
  link.click();
}
