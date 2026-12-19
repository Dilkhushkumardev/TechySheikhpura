import React, { useMemo } from 'react';
import QRCode from 'qrcode';
import { buildPassVerifyUrl } from '../../utils/qrVerifyUrl';

interface DelegateQrSvgProps {
  seedText: string;
  verifyId?: string;
  verifySig?: string;
  label: string;
  className?: string;
}

interface QrPathResult {
  viewBoxSize: number;
  pathData: string;
}

function buildQrSvgPath(content: string): QrPathResult {
  const margin = 2;
  const qr = QRCode.create(content || 'TECHYSHEIKHPURA-26', {
    errorCorrectionLevel: 'M',
  });
  const moduleCount = qr.modules.size;
  const totalSize = moduleCount + margin * 2;
  const commands: string[] = [];

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.modules.get(row, col)) {
        commands.push(`M${col + margin},${row + margin}h1v1h-1z`);
      }
    }
  }

  return {
    viewBoxSize: totalSize,
    pathData: commands.join(''),
  };
}

export const DelegateQrSvg: React.FC<DelegateQrSvgProps> = ({
  seedText,
  verifyId,
  verifySig,
  label,
  className = 'w-16 h-16',
}) => {
  const payload = useMemo(() => {
    if (verifyId?.trim()) {
      return buildPassVerifyUrl(verifyId, verifySig);
    }
    return seedText;
  }, [seedText, verifyId, verifySig]);

  const { viewBoxSize, pathData } = useMemo(() => buildQrSvgPath(payload), [payload]);

  return (
    <svg
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      className={className}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill="#ffffff" />
      <path d={pathData} fill="#020003" />
    </svg>
  );
};
