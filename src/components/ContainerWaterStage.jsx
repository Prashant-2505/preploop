/**
 * Clean SVG Vertical Bar + Shaded Water Container Visualizer
 * for "Container With Most Water" (LeetCode 11).
 * Works BOTH as a static problem illustration in Section 1 and as a
 * live step-by-step animated visualizer inside DsaDryRunAnimator.
 */

export function ContainerWaterStage({ waterState, compact = false }) {
  if (!waterState || !Array.isArray(waterState.heights) || waterState.heights.length === 0) {
    return null;
  }

  const {
    heights,
    left,
    right,
    width,
    minH,
    area,
    maxWater,
    formulaText,
    decision,
    improved = false,
  } = waterState;

  const maxH = Math.max(...heights, 1);
  const svgW = 560;
  const svgH = compact ? 205 : 225;
  const padL = 34;
  const padR = 20;
  const padT = 28;
  const padB = 46;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const n = heights.length;
  const stepX = n > 1 ? plotW / (n - 1) : plotW;
  const xAt = (i) => padL + (n > 1 ? i * stepX : plotW / 2);
  const yAt = (h) => padT + plotH - (h / maxH) * plotH;

  const hasPair = typeof left === 'number' && typeof right === 'number' && right > left;
  const lx = hasPair ? xAt(left) : 0;
  const rx = hasPair ? xAt(right) : 0;
  const waterTopY = hasPair ? yAt(minH) : padT + plotH;
  const baseY = padT + plotH;

  return (
    <div id={compact ? 'container-water-figure' : 'container-water-stage'} className="cws-wrap">
      <div className="cws-svg-box">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="cws-svg"
          role="img"
          aria-label={`Container With Most Water bar chart showing heights ${heights.join(', ')}`}
        >
          {/* Baseline X-axis */}
          <line x1={padL - 12} y1={baseY} x2={svgW - padR + 10} y2={baseY} stroke="#94a3b8" strokeWidth="1.5" />

          {/* Translucent water fill between L and R */}
          {hasPair && (
            <>
              <rect
                x={lx}
                y={waterTopY}
                width={Math.max(0, rx - lx)}
                height={Math.max(0, baseY - waterTopY)}
                fill={improved ? 'rgba(15, 118, 110, 0.24)' : 'rgba(14, 165, 233, 0.18)'}
                rx="2"
              />
              {/* Water surface dashed line */}
              <line
                x1={lx}
                y1={waterTopY}
                x2={rx}
                y2={waterTopY}
                stroke={improved ? '#0f766e' : '#0284c7'}
                strokeWidth="2"
                strokeDasharray="5 4"
              />
              {/* Width bracket below indices */}
              <line x1={lx} y1={baseY + 34} x2={rx} y2={baseY + 34} stroke="#475569" strokeWidth="1.2" />
              <line x1={lx} y1={baseY + 30} x2={lx} y2={baseY + 38} stroke="#475569" strokeWidth="1.2" />
              <line x1={rx} y1={baseY + 30} x2={rx} y2={baseY + 38} stroke="#475569" strokeWidth="1.2" />
              <text x={(lx + rx) / 2} y={baseY + 45} textAnchor="middle" className="cws-width-text">
                width = {right} − {left} = {width}
              </text>
            </>
          )}

          {/* Vertical bars */}
          {heights.map((h, i) => {
            const x = xAt(i);
            const yTop = yAt(h);
            const isL = i === left;
            const isR = i === right;
            const barColor = isL ? '#15803d' : isR ? '#1d4ed8' : '#cbd5e1';
            const barW = isL || isR ? 8 : 5;
            return (
              <g key={i}>
                <line
                  x1={x}
                  y1={baseY}
                  x2={x}
                  y2={yTop}
                  stroke={barColor}
                  strokeWidth={barW}
                  strokeLinecap="round"
                />
                {/* Height label on top */}
                <text
                  x={x}
                  y={yTop - 7}
                  textAnchor="middle"
                  className="cws-h-label"
                  fill={isL ? '#15803d' : isR ? '#1d4ed8' : '#64748b'}
                  fontWeight={isL || isR ? '700' : '500'}
                >
                  {h}
                </text>
                {/* Index below axis */}
                <text
                  x={x}
                  y={baseY + 14}
                  textAnchor="middle"
                  className="cws-idx-label"
                  fill={isL || isR ? '#161614' : '#94a3b8'}
                  fontWeight={isL || isR ? '700' : '400'}
                >
                  {i}
                </text>
                {/* Pointer pill text L / R */}
                {(isL || isR) && (
                  <text
                    x={x}
                    y={baseY + 26}
                    textAnchor="middle"
                    className="cws-ptr-label"
                    fill={isL ? '#15803d' : '#1d4ed8'}
                  >
                    {isL ? 'L' : 'R'}
                  </text>
                )}
              </g>
            );
          })}

          {/* Crisp Area pill drawn ON TOP of bars so no line crosses the digits */}
          {hasPair && baseY - waterTopY > 24 && rx - lx > 64 && (
            <g>
              <rect
                x={(lx + rx) / 2 - 42}
                y={(waterTopY + baseY) / 2 - 11}
                width={84}
                height={22}
                rx={11}
                fill="rgba(255,255,255,0.92)"
                stroke={improved ? '#0f766e' : '#0284c7'}
                strokeWidth="1.2"
              />
              <text
                x={(lx + rx) / 2}
                y={(waterTopY + baseY) / 2 + 4.5}
                textAnchor="middle"
                className="cws-water-label"
                fill={improved ? '#0f766e' : '#0369a1'}
              >
                Area = {area}
              </text>
            </g>
          )}
        </svg>
      </div>

      {!compact && (
        <>
          <div className="cws-legend">
            <span><i className="cws-dot left" /> Left pointer (L)</span>
            <span><i className="cws-dot right" /> Right pointer (R)</span>
            <span><i className="cws-dot other" /> Other lines</span>
          </div>

          <div className="cws-calc-strip">
            <div className="cws-calc-box">
              <span className="spec-label" style={{ margin: 0 }}>Left</span>
              <strong>idx {left} · h = {heights[left]}</strong>
            </div>
            <div className="cws-calc-box">
              <span className="spec-label" style={{ margin: 0 }}>Right</span>
              <strong>idx {right} · h = {heights[right]}</strong>
            </div>
            <div className="cws-calc-box">
              <span className="spec-label" style={{ margin: 0 }}>Width</span>
              <strong>{width}</strong>
            </div>
            <div className="cws-calc-box is-area">
              <span className="spec-label" style={{ margin: 0 }}>Area</span>
              <strong>{area}</strong>
            </div>
            <div className="cws-calc-box is-max">
              <span className="spec-label" style={{ margin: 0 }}>Max So Far</span>
              <strong>{maxWater}</strong>
            </div>
          </div>

          {formulaText && (
            <div className="cws-formula-box">
              <span className="spec-label" style={{ margin: 0 }}>Formula</span>
              <code>{formulaText}</code>
            </div>
          )}

          {decision && <div className="cws-decision-box">{decision}</div>}
        </>
      )}
    </div>
  );
}
