import React from 'react';

// 8-Bit Pixel Radar Chart (4 axes: 含AI量, 防内耗力, 手搓执念, 冲浪默契)
export function PixelRadar({ stats, accent = '#00f5d4' }) {
  const clamp = (v) => Math.max(12, Math.min(100, v));
  const vals = [
    clamp(stats.ai),
    clamp(stats.chill),
    clamp(stats.craft),
    clamp(stats.meme),
  ];
  const labels = [
    { name: '含AI量', val: vals[0], x: 110, y: 16, color: '#ff2a6d' },
    { name: '防内耗力', val: vals[1], x: 204, y: 112, color: '#00f5d4' },
    { name: '手搓执念', val: vals[2], x: 110, y: 212, color: '#fee440' },
    { name: '冲浪默契', val: vals[3], x: 16, y: 112, color: '#ff00e5' },
  ];

  const cx = 110;
  const cy = 110;
  const maxR = 68;
  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

  const pt = (r, idx) => {
    const a = angles[idx];
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };

  const polyPoints = vals
    .map((v, i) => pt((v / 100) * maxR, i).join(','))
    .join(' ');

  return (
    <svg viewBox="0 0 220 225" className="pixel-radar-svg">
      {[0.33, 0.66, 1].map((scale, idx) => {
        const ring = angles.map((_, i) => pt(maxR * scale, i).join(',')).join(' ');
        return (
          <polygon
            key={idx}
            points={ring}
            fill="none"
            stroke="#334155"
            strokeWidth="2"
            strokeDasharray={idx < 2 ? '4 4' : 'none'}
          />
        );
      })}
      {angles.map((_, i) => {
        const [x2, y2] = pt(maxR, i);
        return <line key={i} x1={cx} y1={cy} x2={x2} y2={y2} stroke="#475569" strokeWidth="2" />;
      })}
      <polygon
        points={polyPoints}
        fill={`${accent}44`}
        stroke={accent}
        strokeWidth="3"
      />
      {vals.map((v, i) => {
        const [px, py] = pt((v / 100) * maxR, i);
        return (
          <rect
            key={i}
            x={px - 4}
            y={py - 4}
            width={8}
            height={8}
            fill={labels[i].color}
            stroke="#090b1a"
            strokeWidth="2"
          />
        );
      })}
      {labels.map((lb, i) => (
        <g key={i}>
          <text
            x={lb.x}
            y={lb.y}
            textAnchor="middle"
            fill={lb.color}
            fontSize="12.5"
            fontWeight="900"
            fontFamily="'PingFang SC', 'Microsoft YaHei', sans-serif"
          >
            {lb.name} {lb.val}
          </text>
        </g>
      ))}
    </svg>
  );
}

// High-Resolution 1080x1920 8-Bit Identity Card PNG Exporter
export function exportIdentityPoster({ ending, stats, serialNo }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');

  // 1. Deep arcade background + pixel grid
  ctx.fillStyle = '#070918';
  ctx.fillRect(0, 0, 1080, 1920);

  ctx.strokeStyle = 'rgba(0, 245, 212, 0.08)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 1080; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1920);
    ctx.stroke();
  }
  for (let y = 0; y < 1920; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1080, y);
    ctx.stroke();
  }

  // 2. Outer chunky 8-bit frame
  ctx.strokeStyle = ending.rankColor;
  ctx.lineWidth = 12;
  ctx.strokeRect(48, 48, 984, 1824);
  ctx.strokeStyle = '#fee440';
  ctx.lineWidth = 4;
  ctx.strokeRect(68, 68, 944, 1784);

  // 3. Header
  ctx.fillStyle = '#00f5d4';
  ctx.font = 'bold 34px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('2026 CARBON-BASED LIFEFORM VERIFICATION', 540, 145);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 62px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('《2026 碳基生物通关认证》', 540, 230);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 28px "Courier New", monospace';
  ctx.fillText(`CERT NO. #2026-${serialNo}  //  HUMAN AUDIT PASSED`, 540, 285);

  // 4. Rank stamp box
  ctx.fillStyle = '#111633';
  ctx.fillRect(110, 330, 860, 250);
  ctx.strokeStyle = ending.rankColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(110, 330, 860, 250);

  ctx.fillStyle = ending.rankColor;
  ctx.font = 'bold 84px "Courier New", monospace';
  ctx.fillText(`RANK: ${ending.rank}`, 540, 435);

  ctx.fillStyle = '#fee440';
  ctx.font = 'bold 48px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(ending.title, 540, 515);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 28px "PingFang SC", sans-serif';
  ctx.fillText(ending.subtitle, 540, 560);

  // 5. Purity Bar
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`含人量纯度：${ending.purityDisplay}%`, 110, 650);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(110, 675, 860, 44);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(110, 675, 860, 44);

  const fillW = Math.min(100, ending.purityDisplay) * 8.48;
  ctx.fillStyle = ending.rankColor;
  ctx.fillRect(116, 681, fillW, 32);

  // 6. 4-Axis Radar Chart on Canvas
  const cx = 540;
  const cy = 990;
  const maxR = 195;
  const clamp = (v) => Math.max(12, Math.min(100, v));
  const vals = [clamp(stats.ai), clamp(stats.chill), clamp(stats.craft), clamp(stats.meme)];
  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

  [0.33, 0.66, 1].forEach((sc) => {
    ctx.beginPath();
    angles.forEach((a, i) => {
      const x = cx + Math.cos(a) * maxR * sc;
      const y = cy + Math.sin(a) * maxR * sc;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.stroke();
  });

  ctx.beginPath();
  vals.forEach((v, i) => {
    const a = angles[i];
    const x = cx + Math.cos(a) * (v / 100) * maxR;
    const y = cy + Math.sin(a) * (v / 100) * maxR;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = `${ending.rankColor}55`;
  ctx.fill();
  ctx.strokeStyle = ending.rankColor;
  ctx.lineWidth = 8;
  ctx.stroke();

  const axisLabels = [
    { t: `含AI量 ${vals[0]}`, x: 540, y: 765, c: '#ff2a6d' },
    { t: `防内耗力 ${vals[1]}`, x: 840, y: 1000, c: '#00f5d4' },
    { t: `手搓执念 ${vals[2]}`, x: 540, y: 1235, c: '#fee440' },
    { t: `冲浪默契 ${vals[3]}`, x: 240, y: 1000, c: '#ff00e5' },
  ];
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px "PingFang SC", sans-serif';
  axisLabels.forEach((lb) => {
    ctx.fillStyle = lb.c;
    ctx.fillText(lb.t, lb.x, lb.y);
  });

  // 7. Verdict & Prescription Box
  ctx.fillStyle = '#111633';
  ctx.fillRect(110, 1290, 860, 320);
  ctx.strokeStyle = '#fee440';
  ctx.lineWidth = 6;
  ctx.strokeRect(110, 1290, 860, 320);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#00f5d4';
  ctx.font = 'bold 34px "PingFang SC", sans-serif';
  ctx.fillText('【系统终审评语】', 148, 1350);

  const wrapText = (text, x, y, maxW, lineH, color, font) => {
    ctx.fillStyle = color;
    ctx.font = font;
    let line = '';
    let curY = y;
    for (let i = 0; i < text.length; i++) {
      const test = line + text[i];
      if (ctx.measureText(test).width > maxW && i > 0) {
        ctx.fillText(line, x, curY);
        line = text[i];
        curY += lineH;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, x, curY);
    return curY + lineH;
  };

  wrapText(ending.verdict, 148, 1410, 780, 48, '#f8fafc', '32px "PingFang SC", sans-serif');
  wrapText(ending.prescription, 148, 1545, 780, 44, '#fee440', 'bold 30px "PingFang SC", sans-serif');

  // 8. Tags & Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff00e5';
  ctx.font = 'bold 34px "PingFang SC", sans-serif';
  ctx.fillText(ending.tags.join('   '), 540, 1690);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 28px "PingFang SC", sans-serif';
  ctx.fillText('2026 辛苦了 · 爱你老己 · 懂你意思', 540, 1770);

  ctx.fillStyle = '#00f5d4';
  ctx.font = 'bold 24px "Courier New", monospace';
  ctx.fillText('PLAY NOW: 2026 CARBON-BASED ARCADE TEST', 540, 1825);

  const link = document.createElement('a');
  link.download = `2026碳基生物认证_${ending.rank}_${ending.title}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
