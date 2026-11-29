import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { QuizDiagramSpec } from '../types.ts';

interface DiagramRendererProps {
  diagram: QuizDiagramSpec;
  activePinNumber?: number | null;
  onSelectPin?: (pinNumber: number) => void;
  selectedPinLabels?: Record<string, string>;
}

const PH_COLOURS = [
  '#dc2626', '#ea580c', '#f59e0b', '#eab308', '#a3e635',
  '#4ade80', '#22c55e', '#16a34a', '#14b8a6', '#06b6d4',
  '#0284c7', '#2563eb', '#4f46e5', '#7c3aed', '#6b21a8',
];

interface PinLayout {
  pin: NonNullable<QuizDiagramSpec['pins']>[number];
  tx: number;
  ty: number;
  lx: number;
  ly: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function computePinLayouts(pins: NonNullable<QuizDiagramSpec['pins']>): PinLayout[] {
  if (pins.length === 0) return [];

  if (pins.length === 1) {
    const p = pins[0];
    const tx = clamp(p.xPercent, 4, 96);
    const ty = clamp(p.yPercent, 4, 96);
    const goRight = tx < 28 || (tx >= 50 && tx < 74);
    const goDown = ty < 26;
    const lx = clamp(goRight ? tx + 17 : tx - 17, 13, 87);
    const ly = clamp(goDown ? ty + 14 : ty - 14, 12, 88);
    return [{ pin: p, tx, ty, lx, ly }];
  }

  const layouts: PinLayout[] = pins.map((p, idx) => {
    const tx = clamp(p.xPercent, 4, 96);
    const ty = clamp(p.yPercent, 4, 96);

    let dx = tx - 50;
    let dy = ty - 50;

    if (Math.abs(dx) < 8) {
      dx = idx % 2 === 0 ? -24 : 24;
    }
    if (Math.abs(dy) < 8) {
      dy = idx % 2 === 0 ? -19 : 19;
    }

    const len = Math.hypot(dx, dy) || 1;
    const step = 17;
    let lx = tx + (dx / len) * step;
    let ly = ty + (dy / len) * step;

    if (lx < 11) lx = tx + 17;
    if (lx > 89) lx = tx - 17;
    if (ly < 11) ly = ty + 16;
    if (ly > 89) ly = ty - 16;

    return {
      pin: p,
      tx,
      ty,
      lx: clamp(lx, 12, 88),
      ly: clamp(ly, 12, 88),
    };
  });

  for (let iter = 0; iter < 14; iter++) {
    for (let i = 0; i < layouts.length; i++) {
      for (let j = i + 1; j < layouts.length; j++) {
        const a = layouts[i];
        const b = layouts[j];
        const dx = b.lx - a.lx;
        const dy = b.ly - a.ly;
        const dist = Math.hypot(dx, dy);
        const minSep = 19;
        if (dist < minSep) {
          const nx = dist > 0.1 ? dx / dist : 0;
          const ny = dist > 0.1 ? dy / dist : 1;
          const push = (minSep - dist) * 0.55;
          a.lx = clamp(a.lx - nx * push, 12, 88);
          a.ly = clamp(a.ly - ny * push, 12, 88);
          b.lx = clamp(b.lx + nx * push, 12, 88);
          b.ly = clamp(b.ly + ny * push, 12, 88);
        }
      }

      for (let j = 0; j < layouts.length; j++) {
        const a = layouts[i];
        const target = layouts[j];
        const dx = a.lx - target.tx;
        const dy = a.ly - target.ty;
        const dist = Math.hypot(dx, dy);
        const minDotDist = i === j ? 13 : 12;
        if (dist < minDotDist) {
          const nx = dist > 0.1 ? dx / dist : i % 2 === 0 ? -1 : 1;
          const ny = dist > 0.1 ? dy / dist : -1;
          const push = minDotDist - dist;
          a.lx = clamp(a.lx + nx * push, 12, 88);
          a.ly = clamp(a.ly + ny * push, 12, 88);
        }
      }
    }
  }

  return layouts;
}

export const DiagramRenderer: React.FC<DiagramRendererProps> = ({
  diagram,
  activePinNumber,
  onSelectPin,
  selectedPinLabels,
}) => {
  const [imgError, setImgError] = useState(false);

  const renderSvg = () => {
    switch (diagram.type) {
      case 'svg_chromatography':
        return (
          <svg viewBox="0 0 400 300" className="w-full h-full bg-white select-none">
            <rect x="38" y="20" width="324" height="254" rx="4" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
            {/* Solvent front */}
            <line x1="38" y1="60" x2="362" y2="60" stroke="#0284c7" strokeWidth="2" strokeDasharray="6 4" />
            <text x="352" y="50" textAnchor="end" fontSize="11" fill="#0369a1" fontWeight="600">
              Solvent front
            </text>
            {/* Pencil baseline */}
            <line x1="38" y1="246" x2="362" y2="246" stroke="#475569" strokeWidth="2" />
            <text x="352" y="264" textAnchor="end" fontSize="11" fill="#475569" fontWeight="600">
              Pencil baseline
            </text>
            {/* Lane markers */}
            {[
              { x: 100, label: 'Mixture X' },
              { x: 176, label: 'Dye A' },
              { x: 248, label: 'Dye B' },
              { x: 324, label: 'Dye C' },
            ].map((lane) => (
              <g key={lane.label}>
                <circle cx={lane.x} cy="246" r="3" fill="#475569" />
                <text x={lane.x} y="264" textAnchor="middle" fontSize="11" fill="#0f172a" fontWeight="600">
                  {lane.label}
                </text>
              </g>
            ))}
            {/* Spots */}
            <circle cx="100" cy="96" r="10" fill="#ef4444" fillOpacity="0.85" />
            <circle cx="100" cy="135" r="10" fill="#2563eb" fillOpacity="0.85" />
            <circle cx="176" cy="96" r="10" fill="#ef4444" fillOpacity="0.85" />
            <circle cx="248" cy="135" r="10" fill="#2563eb" fillOpacity="0.85" />
            <circle cx="324" cy="195" r="10" fill="#16a34a" fillOpacity="0.85" />
          </svg>
        );

      case 'svg_ph_scale':
        return (
          <svg viewBox="0 0 400 300" className="w-full h-full bg-white select-none">
            <text x="200" y="42" textAnchor="middle" fontSize="13" fill="#0f172a" fontWeight="700">
              Universal Indicator pH Scale (0 – 14)
            </text>
            <text x="88" y="96" textAnchor="middle" fontSize="11" fill="#b91c1c" fontWeight="600">
              Acidic (H⁺ ions)
            </text>
            <text x="200" y="96" textAnchor="middle" fontSize="11" fill="#15803d" fontWeight="700">
              Neutral
            </text>
            <text x="312" y="96" textAnchor="middle" fontSize="11" fill="#4338ca" fontWeight="600">
              Alkaline (OH⁻ ions)
            </text>
            {PH_COLOURS.map((color, ph) => {
              const w = 336 / 15;
              const x = 32 + ph * w;
              return (
                <g key={ph}>
                  <rect x={x} y="118" width={w - 1} height="52" rx="2" fill={color} />
                  <text x={x + w / 2} y="190" textAnchor="middle" fontSize="11" fill="#1e293b" fontWeight="600">
                    {ph}
                  </text>
                </g>
              );
            })}
            <text x="200" y="232" textAnchor="middle" fontSize="11" fill="#64748b">
              Red / Orange (Strong Acid) · Yellow (Weak Acid) · Green (Neutral) · Blue / Purple (Alkali)
            </text>
          </svg>
        );

      case 'svg_bonding': {
        const mode = String(diagram.svgData?.mode || 'atom13');
        if (mode === 'states') {
          return (
            <svg viewBox="0 0 400 300" className="w-full h-full bg-white select-none">
              {[
                { x: 24, title: 'Solid', desc: 'Regular · Vibrate' },
                { x: 146, title: 'Liquid', desc: 'Close · Slide' },
                { x: 268, title: 'Gas', desc: 'Far · Rapid' },
              ].map((box) => (
                <g key={box.title}>
                  <rect x={box.x} y="46" width="108" height="156" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
                  <text x={box.x + 54} y="226" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f172a">
                    {box.title}
                  </text>
                  <text x={box.x + 54} y="244" textAnchor="middle" fontSize="11" fill="#475569">
                    {box.desc}
                  </text>
                </g>
              ))}
              {/* Solid regular grid */}
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2].map((c) => (
                  <circle key={`s-${r}-${c}`} cx={50 + c * 28} cy={82 + r * 28} r="11" fill="#0284c7" stroke="#e0f2fe" strokeWidth="1.5" />
                )),
              )}
              {/* Liquid irregular close */}
              {[
                [172, 118], [198, 126], [224, 114],
                [168, 148], [195, 154], [222, 144],
                [176, 178], [204, 182], [230, 174],
              ].map(([cx, cy], idx) => (
                <circle key={`l-${idx}`} cx={cx} cy={cy} r="11" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.5" />
              ))}
              {/* Gas far apart with arrows */}
              {[
                [294, 78, 16, 10],
                [348, 108, -14, 12],
                [302, 166, 15, -14],
                [350, 174, -12, -16],
              ].map(([cx, cy, dx, dy], idx) => (
                <g key={`g-${idx}`}>
                  <line x1={cx} y1={cy} x2={cx + dx} y2={cy + dy} stroke="#475569" strokeWidth="2" />
                  <circle cx={cx} cy={cy} r="10" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" />
                </g>
              ))}
            </svg>
          );
        }

        if (mode === 'covalent') {
          return (
            <svg viewBox="0 0 400 300" className="w-full h-full bg-white select-none">
              <text x="200" y="28" textAnchor="middle" fontSize="12" fill="#0f172a" fontWeight="700">
                Simple Covalent Bonding (Shared Electron Pairs)
              </text>
              {/* Central atom */}
              <circle cx="200" cy="144" r="88" fill="none" stroke="#0284c7" strokeWidth="2.5" />
              <circle cx="200" cy="144" r="18" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
              <text x="200" y="148" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369a1">
                Central
              </text>
              {/* Left & Right Hydrogen shells overlapping */}
              <circle cx="96" cy="144" r="46" fill="none" stroke="#0f766e" strokeWidth="2.5" />
              <text x="72" y="148" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f766e">
                H
              </text>
              <circle cx="304" cy="144" r="46" fill="none" stroke="#0f766e" strokeWidth="2.5" />
              <text x="328" y="148" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f766e">
                H
              </text>
              {/* Shared pairs at overlap */}
              <circle cx="127" cy="134" r="4.5" fill="#0f172a" />
              <text x="127" y="160" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f766e">
                ×
              </text>
              <circle cx="273" cy="134" r="4.5" fill="#0f172a" />
              <text x="273" y="160" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f766e">
                ×
              </text>
              {/* Non-bonding outer electrons top & bottom */}
              <circle cx="192" cy="56" r="4.5" fill="#0f172a" />
              <circle cx="208" cy="56" r="4.5" fill="#0f172a" />
              <circle cx="192" cy="232" r="4.5" fill="#0f172a" />
              <circle cx="208" cy="232" r="4.5" fill="#0f172a" />
              <text x="200" y="274" textAnchor="middle" fontSize="11" fill="#64748b">
                Weak intermolecular forces act between separate molecules
              </text>
            </svg>
          );
        }

        // atom13: 2,8,3
        return (
          <svg viewBox="0 0 400 300" className="w-full h-full bg-white select-none">
            <text x="200" y="278" textAnchor="middle" fontSize="11" fill="#475569" fontWeight="600">
              Atomic Structure (Z = 13, Mass = 27 → 2, 8, 3)
            </text>
            {/* Shells */}
            <circle cx="200" cy="150" r="120" fill="none" stroke="#94a3b8" strokeWidth="2" />
            <circle cx="200" cy="150" r="84" fill="none" stroke="#64748b" strokeWidth="2" />
            <circle cx="200" cy="150" r="48" fill="none" stroke="#334155" strokeWidth="2" />
            {/* Nucleus */}
            <circle cx="200" cy="150" r="22" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2.5" />
            <text x="200" y="154" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369a1">
              13p 14n
            </text>
            {/* Shell 1 electrons (2) */}
            <circle cx="152" cy="150" r="5" fill="#0284c7" />
            <circle cx="248" cy="150" r="5" fill="#0284c7" />
            {/* Shell 2 electrons (8) */}
            {[35, 75, 115, 155, 205, 245, 295, 330].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <circle
                  key={`s2-${deg}`}
                  cx={200 + 84 * Math.cos(rad)}
                  cy={150 + 84 * Math.sin(rad)}
                  r="5"
                  fill="#0f766e"
                />
              );
            })}
            {/* Shell 3 electrons (3) */}
            {[25, 155, 270].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <circle
                  key={`s3-${deg}`}
                  cx={200 + 120 * Math.cos(rad)}
                  cy={150 + 120 * Math.sin(rad)}
                  r="5.5"
                  fill="#dc2626"
                />
              );
            })}
          </svg>
        );
      }

      case 'svg_circuit':
        return (
          <svg viewBox="0 0 400 300" className="w-full h-full bg-white select-none">
            {/* Main loop */}
            <rect x="80" y="54" width="200" height="186" fill="none" stroke="#0f172a" strokeWidth="2.5" />
            {/* Parallel voltmeter loop */}
            <polyline points="200,240 320,240 320,54 200,54" fill="none" stroke="#0f172a" strokeWidth="2" strokeDasharray="0" />
            {/* Cell at top-center (200, 54) */}
            <rect x="184" y="34" width="32" height="40" fill="#ffffff" />
            <line x1="194" y1="34" x2="194" y2="74" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="206" y1="44" x2="206" y2="64" stroke="#0f172a" strokeWidth="4.5" />
            <text x="182" y="34" fontSize="11" fontWeight="700" fill="#dc2626">+</text>
            <text x="214" y="34" fontSize="11" fontWeight="700" fill="#0f172a">−</text>

            {/* Ammeter at left (80, 150) */}
            <circle cx="80" cy="150" r="22" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
            <text x="80" y="155" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0f172a">A</text>

            {/* Fixed Resistor at bottom (200, 240) */}
            <rect x="164" y="226" width="72" height="28" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
            <text x="200" y="244" textAnchor="middle" fontSize="12" fontWeight="700" fill="#334155">R</text>

            {/* Voltmeter on parallel right branch (320, 150) */}
            <circle cx="320" cy="150" r="22" fill="#ffffff" stroke="#4f46e5" strokeWidth="2.5" />
            <text x="320" y="155" textAnchor="middle" fontSize="15" fontWeight="700" fill="#4f46e5">V</text>

            <text x="200" y="284" textAnchor="middle" fontSize="11" fill="#475569" fontWeight="600">
              V = I × R · Ammeter in series · Voltmeter in parallel
            </text>
          </svg>
        );

      case 'svg_wave': {
        const points: string[] = [];
        for (let x = 40; x <= 340; x += 4) {
          // Crest at x=100 (25%), trough at x=200 (50%), crest at x=300 (75%)
          const y = 150 - 84 * Math.cos(((x - 100) / 200) * 2 * Math.PI);
          points.push(`${x},${y.toFixed(1)}`);
        }
        return (
          <svg viewBox="0 0 400 300" className="w-full h-full bg-white select-none">
            {/* Equilibrium line */}
            <line x1="30" y1="150" x2="364" y2="150" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 4" />
            {/* Wave curve */}
            <polyline points={points.join(' ')} fill="none" stroke="#4f46e5" strokeWidth="3" />
            {/* Wavelength arrow crest-to-crest (x=100 to x=300 at y=60) */}
            <line x1="100" y1="54" x2="100" y2="68" stroke="#0f172a" strokeWidth="1.5" />
            <line x1="300" y1="54" x2="300" y2="68" stroke="#0f172a" strokeWidth="1.5" />
            <line x1="104" y1="60" x2="296" y2="60" stroke="#0f172a" strokeWidth="2" />
            <text x="200" y="48" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
              λ (Wavelength)
            </text>
            {/* Amplitude arrow at x=300 */}
            <line x1="300" y1="150" x2="300" y2="70" stroke="#059669" strokeWidth="2" strokeDasharray="3 2" />
            <text x="310" y="110" fontSize="11" fontWeight="700" fill="#059669">
              Amplitude
            </text>
            {/* Energy transfer arrow */}
            <line x1="316" y1="150" x2="370" y2="150" stroke="#dc2626" strokeWidth="2.5" />
            <polygon points="370,150 361,145 361,155" fill="#dc2626" />
            <text x="200" y="276" textAnchor="middle" fontSize="11" fill="#475569" fontWeight="600">
              Transverse Wave: Vibration ⊥ to Energy Transfer · v = f × λ
            </text>
          </svg>
        );
      }

      case 'svg_motion_graph':
        return (
          <svg viewBox="0 0 400 300" className="w-full h-full bg-white select-none">
            {/* Shaded area under curve */}
            <polygon points="52,228 144,84 272,84 344,228" fill="#e0e7ff" fillOpacity="0.65" />
            {/* Grid lines */}
            <line x1="52" y1="84" x2="352" y2="84" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="144" y1="84" x2="144" y2="228" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="272" y1="84" x2="272" y2="228" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />
            {/* Axes */}
            <line x1="52" y1="36" x2="52" y2="228" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="52" y1="228" x2="368" y2="228" stroke="#0f172a" strokeWidth="2.5" />
            {/* Speed-time line */}
            <polyline points="52,228 144,84 272,84 344,228" fill="none" stroke="#4f46e5" strokeWidth="3.5" />
            <text x="38" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a" transform="rotate(-90 38 110)">
              Speed (m/s)
            </text>
            <text x="208" y="272" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
              Time (s)
            </text>
            <text x="208" y="182" textAnchor="middle" fontSize="11" fontWeight="600" fill="#3730a3">
              Area = Distance
            </text>
          </svg>
        );

      case 'svg_nuclear':
        return (
          <svg viewBox="0 0 400 300" className="w-full h-full bg-white select-none">
            {/* Radioactive source */}
            <rect x="28" y="114" width="40" height="72" rx="6" fill="#1e293b" />
            <text x="48" y="154" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fbbf24">
              Source
            </text>
            {/* Absorber barriers */}
            <rect x="136" y="44" width="8" height="210" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
            <text x="140" y="272" textAnchor="middle" fontSize="11" fontWeight="600" fill="#92400e">
              Paper
            </text>
            <rect x="222" y="44" width="12" height="210" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
            <text x="228" y="272" textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
              Aluminium
            </text>
            <rect x="302" y="44" width="22" height="210" fill="#64748b" stroke="#1e293b" strokeWidth="1.5" />
            <text x="313" y="272" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
              Thick Lead
            </text>
            {/* Alpha beam (stops at paper) */}
            <line x1="68" y1="78" x2="136" y2="78" stroke="#dc2626" strokeWidth="4" />
            <text x="102" y="68" textAnchor="middle" fontSize="12" fontWeight="700" fill="#dc2626">
              α (Alpha)
            </text>
            {/* Beta beam (stops at aluminium) */}
            <line x1="68" y1="150" x2="222" y2="150" stroke="#0284c7" strokeWidth="3" />
            <text x="184" y="140" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0284c7">
              β (Beta)
            </text>
            {/* Gamma beam (reduced by lead) */}
            <line x1="68" y1="222" x2="366" y2="222" stroke="#7c3aed" strokeWidth="2" strokeDasharray="6 3" />
            <text x="266" y="212" textAnchor="middle" fontSize="12" fontWeight="700" fill="#7c3aed">
              γ (Gamma)
            </text>
          </svg>
        );

      case 'svg_refraction':
        return (
          <svg viewBox="0 0 400 300" className="w-full h-full bg-white select-none">
            <rect x="110" y="96" width="180" height="108" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
            <line x1="170" y1="30" x2="170" y2="270" stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 4" />
            <polyline points="90,34 170,96 226,204 306,266" fill="none" stroke="#dc2626" strokeWidth="3" />
            <text x="64" y="74" fontSize="11" fontWeight="600" fill="#334155">Air</text>
            <text x="200" y="154" fontSize="12" fontWeight="700" fill="#0369a1">Glass Block</text>
          </svg>
        );

      default:
        return null;
    }
  };

  const pinLayouts = diagram.pins ? computePinLayouts(diagram.pins) : [];

  return (
    <figure className="space-y-2">
      <div className="relative w-full aspect-[4/3] bg-slate-100 border border-slate-200 rounded-xl overflow-hidden">
        {diagram.type === 'image' && diagram.imageUrl ? (
          imgError ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500 p-6 text-center">
              <ImageOff className="w-8 h-8 text-slate-400" />
              <p className="text-xs font-medium">{diagram.caption}</p>
            </div>
          ) : (
            <img
              src={diagram.imageUrl}
              alt={diagram.caption}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          )
        ) : (
          renderSvg()
        )}

        {/* Crisp SVG Diagram Labelling Leader Lines Connecting Target Dots to Pin Badges */}
        {pinLayouts.length > 0 && (
          <svg
            viewBox="0 0 400 300"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
            aria-hidden="true"
          >
            {pinLayouts.map(({ pin, tx, ty, lx, ly }) => {
              const isActive = activePinNumber === pin.number;
              const isAssigned = Boolean(selectedPinLabels?.[String(pin.number)]);
              const strokeColor = isActive
                ? '#d97706'
                : isAssigned
                  ? '#059669'
                  : '#0f172a';
              const x1 = (tx / 100) * 400;
              const y1 = (ty / 100) * 300;
              const x2 = (lx / 100) * 400;
              const y2 = (ly / 100) * 300;
              // Gentle elbow when horizontal + vertical travel are both significant
              const midX = x1 + (x2 - x1) * 0.65;
              const points = `${x1.toFixed(1)},${y1.toFixed(1)} ${midX.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
              return (
                <g key={`line-${pin.number}`}>
                  <polyline
                    points={points}
                    fill="none"
                    stroke="rgba(255,255,255,0.92)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polyline
                    points={points}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isActive ? '2.6' : '2'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}
          </svg>
        )}

        {/* Target Point Dots + Interactive Label Pin Badges */}
        {pinLayouts.map(({ pin, tx, ty, lx, ly }) => {
          const isActive = activePinNumber === pin.number;
          const assignedText = selectedPinLabels?.[String(pin.number)];
          const isAssigned = Boolean(assignedText);

          return (
            <React.Fragment key={pin.number}>
              {/* Exact target anchor dot on the diagram structure */}
              <button
                type="button"
                onClick={() => onSelectPin?.(pin.number)}
                style={{ left: `${tx}%`, top: `${ty}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full ring-2 ring-white shadow transition-transform cursor-pointer z-20 ${
                  isActive
                    ? 'bg-amber-500 scale-125'
                    : isAssigned
                      ? 'bg-emerald-600'
                      : 'bg-slate-900'
                }`}
                title={`Target for Pin ${pin.number}`}
              />

              {/* Outer Numbered Label Tag at the end of the labelling line */}
              <button
                type="button"
                onClick={() => onSelectPin?.(pin.number)}
                style={{ left: `${lx}%`, top: `${ly}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 h-7 rounded-full text-xs font-bold font-mono flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer ${
                  assignedText ? 'px-2.5 max-w-[138px]' : isActive ? 'px-2.5' : 'w-7'
                } ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 ring-4 ring-amber-300/80 scale-105 z-30'
                    : isAssigned
                      ? 'bg-emerald-600 text-white ring-2 ring-white z-20 hover:scale-105'
                      : 'bg-slate-900 text-white ring-2 ring-white z-20 hover:scale-105'
                }`}
                title={assignedText ? `Pin ${pin.number}: ${assignedText}` : `Pin ${pin.number}`}
              >
                <span className="shrink-0">{pin.number}</span>
                {assignedText ? (
                  <span className="font-sans font-semibold text-[11px] truncate">
                    {assignedText}
                  </span>
                ) : isActive ? (
                  <span className="font-sans font-semibold text-[11px] opacity-85">
                    ____
                  </span>
                ) : null}
              </button>
            </React.Fragment>
          );
        })}
      </div>
      <figcaption className="text-xs text-slate-500 leading-snug">
        {diagram.caption}
      </figcaption>
    </figure>
  );
};
