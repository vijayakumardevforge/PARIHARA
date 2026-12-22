import React, { useId } from 'react';

const TONE_MAP = {
  sage: {
    iconBg: '#dce5d5',
    iconColor: '#12382d',
    iconFill: 'rgba(18, 56, 45, 0.14)',
    stroke: '#1b513f',
    pillBg: '#e8f1e6',
    pillColor: '#174b37',
  },
  green: {
    iconBg: '#d8e7db',
    iconColor: '#1c6d41',
    iconFill: 'rgba(37, 134, 83, 0.16)',
    stroke: '#258653',
    pillBg: '#e3f2e8',
    pillColor: '#1b6940',
  },
  orange: {
    iconBg: '#fbe0c1',
    iconColor: '#e88727',
    iconFill: '#e88727',
    stroke: '#e88727',
    pillBg: '#fdf0df',
    pillColor: '#b96411',
  },
  sand: {
    iconBg: '#efe4cf',
    innerCircle: '#12382d',
    iconColor: '#ffffff',
    iconFill: 'none',
    stroke: '#12382d',
    pillBg: '#f1eadc',
    pillColor: '#4c4b44',
  },
};

function buildSparkPaths(values, width = 84, height = 32) {
  const pts = Array.isArray(values) && values.length >= 2 ? values : [0, 0];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min;
  const allZero = max <= 0;
  const padX = 3;
  const padTop = 5;
  const padBot = 4;
  const usableH = height - padTop - padBot;
  const stepX = (width - padX * 2) / (pts.length - 1);

  const coords = pts.map((v, i) => {
    const x = padX + i * stepX;
    const norm = allZero ? 0.12 : span === 0 ? 0.62 : (v - min) / span;
    const y = padTop + usableH * (1 - norm);
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });

  let line = `M${coords[0][0]} ${coords[0][1]}`;
  for (let i = 1; i < coords.length - 1; i++) {
    const midX = Number(((coords[i][0] + coords[i + 1][0]) / 2).toFixed(1));
    const midY = Number(((coords[i][1] + coords[i + 1][1]) / 2).toFixed(1));
    line += ` Q${coords[i][0]} ${coords[i][1]} ${midX} ${midY}`;
  }
  const last = coords[coords.length - 1];
  line += ` T${last[0]} ${last[1]}`;

  const area = `${line} L${last[0]} ${height} L${coords[0][0]} ${height} Z`;
  return { line, area, last, allZero };
}

export function KpiStatCard({
  icon: Icon,
  value,
  label,
  tone = 'sage',
  series = null,
  badge = null,
  fillIcon = false,
}) {
  const gradId = useId().replace(/:/g, '');
  const theme = TONE_MAP[tone] || TONE_MAP.sage;
  const spark = series ? buildSparkPaths(series) : null;

  return (
    <div className="kpi-stat-card">
      <div className="kpi-stat-left">
        <div className="kpi-circle-icon" style={{ background: theme.iconBg }}>
          {theme.innerCircle ? (
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: theme.innerCircle,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: theme.iconColor,
              }}
            >
              <Icon size={16} strokeWidth={2.2} />
            </span>
          ) : (
            <Icon
              size={22}
              strokeWidth={2}
              color={theme.iconColor}
              fill={fillIcon ? theme.iconFill : 'none'}
            />
          )}
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="kpi-value">{value}</div>
          <div className="kpi-label" title={label}>{label}</div>
        </div>
      </div>

      {(badge || spark) && (
        <div className="kpi-stat-right">
          {badge && (
            <span
              className="kpi-trend-pill"
              style={{ background: theme.pillBg, color: theme.pillColor }}
            >
              {badge}
            </span>
          )}
          {spark && (
            <svg
              width="84"
              height="32"
              viewBox="0 0 84 32"
              fill="none"
              aria-hidden="true"
              style={{ display: 'block' }}
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={theme.stroke} stopOpacity="0.25" />
                  <stop offset="100%" stopColor={theme.stroke} stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {spark.allZero ? (
                <line
                  x1="4"
                  y1="24"
                  x2="80"
                  y2="24"
                  stroke="#d5ccb8"
                  strokeWidth="1.6"
                  strokeDasharray="3 3"
                  strokeLinecap="round"
                />
              ) : (
                <>
                  <path d={spark.area} fill={`url(#${gradId})`} />
                  <path
                    d={spark.line}
                    stroke={theme.stroke}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={spark.last[0]}
                    cy={spark.last[1]}
                    r="2.6"
                    fill={theme.stroke}
                    stroke="#ffffff"
                    strokeWidth="1"
                  />
                </>
              )}
            </svg>
          )}
        </div>
      )}
    </div>
  );
}
