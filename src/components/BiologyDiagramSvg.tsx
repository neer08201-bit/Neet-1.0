import React, { useRef, useState } from 'react';
import { Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { BiologyDiagramItem } from '../data/biologyDiagrams';
import { useBackDismiss } from '../hooks/useBackDismiss';

interface BiologyDiagramSvgProps {
  diagram: BiologyDiagramItem;
  activeCalloutId: number | null;
  onSelectCallout: (id: number) => void;
}

function DiagramArtwork({ diagramId }: { diagramId: string }) {
  switch (diagramId) {
    case 'bio_mitochondria':
      return (
        <g>
          {/* Outer Membrane */}
          <rect
            x="45"
            y="45"
            width="310"
            height="170"
            rx="82"
            fill="#EEF4FA"
            stroke="#23395B"
            strokeWidth="4"
          />
          {/* Inner Membrane & Cristae folds */}
          <path
            d="M 65 130
               C 65 72, 102 65, 130 65
               L 130 112 C 130 120, 146 120, 146 112 L 146 65
               L 196 65 L 196 118 C 196 126, 212 126, 212 118 L 212 65
               L 264 65 L 264 110 C 264 118, 280 118, 280 110 L 280 65
               C 312 65, 335 80, 335 130
               C 335 180, 312 195, 280 195
               L 280 150 C 280 142, 264 142, 264 150 L 264 195
               L 212 195 L 212 146 C 212 138, 196 138, 196 146 L 196 195
               L 146 195 L 146 150 C 146 142, 130 142, 130 150 L 130 195
               C 102 195, 65 188, 65 130 Z"
            fill="#E7F3EC"
            stroke="#548B70"
            strokeWidth="3.2"
          />
          {/* Circular DNA */}
          <circle cx="170" cy="134" r="14" fill="none" stroke="#C4823B" strokeWidth="2.5" strokeDasharray="4 2" />
          {/* Ribosomes (70S) */}
          <circle cx="235" cy="130" r="3.5" fill="#23395B" />
          <circle cx="246" cy="145" r="3.5" fill="#23395B" />
          <circle cx="110" cy="142" r="3.5" fill="#23395B" />
          <circle cx="295" cy="136" r="3.5" fill="#23395B" />
          <text x="153" y="160" fontSize="10" fill="#5276A7" fontWeight="600">
            mtDNA &amp; 70S Ribosomes
          </text>
        </g>
      );

    case 'bio_nephron':
      return (
        <g>
          {/* Bowman's capsule (C-cup) */}
          <path
            d="M 102 52 C 52 44, 44 108, 102 102"
            fill="#EEF4FA"
            stroke="#23395B"
            strokeWidth="4"
          />
          {/* Glomerulus capillary tuft */}
          <circle cx="80" cy="76" r="16" fill="#FCE7E7" stroke="#C04A4A" strokeWidth="2.5" />
          <path d="M 35 66 L 68 72 M 35 88 L 68 82" stroke="#C04A4A" strokeWidth="2.5" />
          {/* PCT */}
          <path
            d="M 102 74 Q 130 55, 148 76 T 174 88 L 164 195"
            fill="none"
            stroke="#548B70"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Loop of Henle U-turn */}
          <path
            d="M 164 195 C 164 228, 224 228, 224 195 L 224 95"
            fill="none"
            stroke="#5276A7"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* DCT to Collecting Duct */}
          <path
            d="M 224 95 Q 252 66, 282 88 T 326 88"
            fill="none"
            stroke="#C4823B"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Collecting Duct */}
          <path d="M 332 45 L 332 225" stroke="#23395B" strokeWidth="11" strokeLinecap="round" />
          <path d="M 304 140 L 330 140 M 304 185 L 330 185" stroke="#23395B" strokeWidth="4" />
          <text x="164" y="242" fontSize="10" fill="#5276A7" fontWeight="600" textAnchor="middle">
            Medullary Loop of Henle
          </text>
        </g>
      );

    case 'bio_heart':
      return (
        <g>
          {/* Outer myocardial silhouette */}
          <path
            d="M 198 58 C 145 48, 92 78, 96 134 C 98 184, 150 226, 204 234 C 262 224, 304 182, 304 132 C 306 76, 252 48, 198 58 Z"
            fill="#F9ECEC"
            stroke="#9B3B45"
            strokeWidth="3.5"
          />
          {/* Atria & Ventricles Chambers */}
          <rect x="108" y="68" width="84" height="54" rx="14" fill="#E3EDF7" stroke="#23395B" strokeWidth="2.5" />
          <rect x="208" y="68" width="84" height="54" rx="14" fill="#FDE8E8" stroke="#9B3B45" strokeWidth="2.5" />
          <path
            d="M 110 130 L 192 130 L 192 214 C 146 205, 114 176, 110 130 Z"
            fill="#D4E4F4"
            stroke="#23395B"
            strokeWidth="2.5"
          />
          <path
            d="M 208 130 L 290 130 C 286 178, 254 206, 208 214 Z"
            fill="#FAD4D4"
            stroke="#9B3B45"
            strokeWidth="3.5"
          />
          {/* Septum */}
          <line x1="200" y1="68" x2="200" y2="218" stroke="#7A2E37" strokeWidth="6" />
          {/* Great Vessels hints */}
          <path d="M 140 68 L 140 32 M 248 68 L 248 28" stroke="#23395B" strokeWidth="8" strokeLinecap="round" />
          <text x="150" y="102" fontSize="10" fill="#23395B" fontWeight="700" textAnchor="middle">RA</text>
          <text x="250" y="102" fontSize="10" fill="#9B3B45" fontWeight="700" textAnchor="middle">LA</text>
          <text x="150" y="164" fontSize="10" fill="#23395B" fontWeight="700" textAnchor="middle">RV</text>
          <text x="250" y="164" fontSize="10" fill="#9B3B45" fontWeight="700" textAnchor="middle">LV</text>
        </g>
      );

    case 'bio_stomata':
      return (
        <g>
          {/* Epidermal background cells */}
          <rect x="42" y="38" width="316" height="184" rx="22" fill="#E7F3EC" stroke="#548B70" strokeWidth="3" />
          {/* Subsidiary cells */}
          <ellipse cx="115" cy="130" rx="46" ry="70" fill="#F6F8FB" stroke="#5276A7" strokeWidth="2.2" />
          <ellipse cx="285" cy="130" rx="46" ry="70" fill="#F6F8FB" stroke="#5276A7" strokeWidth="2.2" />
          {/* Left & Right Bean-shaped Guard Cells */}
          <path
            d="M 192 66 C 145 72, 138 188, 192 194 C 176 165, 176 95, 192 66 Z"
            fill="#BCE0CB"
            stroke="#2E5C47"
            strokeWidth="3.5"
          />
          <path
            d="M 208 66 C 255 72, 262 188, 208 194 C 224 165, 224 95, 208 66 Z"
            fill="#BCE0CB"
            stroke="#2E5C47"
            strokeWidth="3.5"
          />
          {/* Stomatal Pore */}
          <ellipse cx="200" cy="130" rx="11" ry="44" fill="#FFFFFF" stroke="#23395B" strokeWidth="2.5" />
          {/* Chloroplasts inside guard cells */}
          <circle cx="164" cy="100" r="5" fill="#2E5C47" />
          <circle cx="160" cy="154" r="5" fill="#2E5C47" />
          <circle cx="236" cy="100" r="5" fill="#2E5C47" />
          <circle cx="240" cy="154" r="5" fill="#2E5C47" />
        </g>
      );

    case 'bio_embryo_sac':
      return (
        <g>
          {/* Embryo sac wall */}
          <ellipse cx="200" cy="130" rx="92" ry="104" fill="#FAF7F0" stroke="#C4823B" strokeWidth="3.5" />
          {/* 3 Antipodals at Chalazal end */}
          <circle cx="168" cy="54" r="14" fill="#EEF4FA" stroke="#23395B" strokeWidth="2" />
          <circle cx="200" cy="48" r="14" fill="#EEF4FA" stroke="#23395B" strokeWidth="2" />
          <circle cx="232" cy="54" r="14" fill="#EEF4FA" stroke="#23395B" strokeWidth="2" />
          {/* 2 Polar Nuclei in Central Cell */}
          <circle cx="188" cy="128" r="11" fill="#E7F3EC" stroke="#548B70" strokeWidth="2.2" />
          <circle cx="212" cy="128" r="11" fill="#E7F3EC" stroke="#548B70" strokeWidth="2.2" />
          {/* Egg Cell + 2 Synergids at Micropylar end */}
          <circle cx="200" cy="182" r="16" fill="#FCE7E7" stroke="#9B3B45" strokeWidth="2.2" />
          <ellipse cx="165" cy="204" rx="18" ry="14" fill="#E7F3EC" stroke="#548B70" strokeWidth="2" />
          <ellipse cx="235" cy="204" rx="18" ry="14" fill="#E7F3EC" stroke="#548B70" strokeWidth="2" />
          {/* Filiform apparatus ticks */}
          <path d="M 158 214 L 166 206 L 174 214 M 226 214 L 234 206 L 242 214" stroke="#2E5C47" strokeWidth="2" fill="none" />
          <text x="310" y="54" fontSize="10" fill="#788397">Chalazal end</text>
          <text x="310" y="212" fontSize="10" fill="#788397">Micropylar end</text>
        </g>
      );

    case 'bio_dna_fork':
    default:
      return (
        <g>
          {/* Unwound parental duplex on left */}
          <path d="M 32 118 L 120 118" stroke="#23395B" strokeWidth="4" />
          <path d="M 32 142 L 120 142" stroke="#23395B" strokeWidth="4" />
          {/* Fork arms */}
          <path d="M 120 118 L 352 60" stroke="#23395B" strokeWidth="4" />
          <path d="M 120 142 L 352 200" stroke="#23395B" strokeWidth="4" />
          {/* Helicase wedge */}
          <polygon points="108,130 132,114 132,146" fill="#C4823B" />
          {/* Leading strand (continuous 5'->3') */}
          <path d="M 340 80 L 146 126" stroke="#548B70" strokeWidth="3.5" />
          <polygon points="146,126 155,120 156,130" fill="#548B70" />
          {/* Lagging strand Okazaki fragments */}
          <path d="M 155 144 L 208 156" stroke="#5276A7" strokeWidth="3.5" />
          <path d="M 222 160 L 278 173" stroke="#5276A7" strokeWidth="3.5" />
          <path d="M 294 177 L 344 189" stroke="#5276A7" strokeWidth="3.5" />
          {/* Base pair rungs */}
          {[48, 66, 84, 102].map((bx) => (
            <line key={bx} x1={bx} y1="120" x2={bx} y2="140" stroke="#788397" strokeWidth="2" />
          ))}
          <text x="38" y="106" fontSize="10" fill="#23395B" fontWeight="600">3′ — 5′ Duplex</text>
          <text x="235" y="54" fontSize="10" fill="#548B70" fontWeight="600">5′ → 3′ Leading</text>
          <text x="220" y="218" fontSize="10" fill="#5276A7" fontWeight="600">Okazaki Fragments</text>
        </g>
      );
  }
}

export function BiologyDiagramSvg({
  diagram,
  activeCalloutId,
  onSelectCallout,
}: BiologyDiagramSvgProps) {
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const pinchStartRef = useRef<{ distance: number; zoom: number } | null>(null);
  useBackDismiss(fullscreen, () => setFullscreen(false));

  const getTouchDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const renderSvgCanvas = (maxHeightCls: string) => (
    <div className="space-y-3">
      {/* Zoom Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out diagram"
            className="p-2 rounded-lg border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-[#253247] dark:text-slate-200 hover:bg-[#EEF4FA] dark:hover:bg-[#1B2C44]"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono tabular-nums px-2 text-[#253247] dark:text-slate-200">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in diagram"
            className="p-2 rounded-lg border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-[#253247] dark:text-slate-200 hover:bg-[#EEF4FA] dark:hover:bg-[#1B2C44]"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Reset zoom"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-medium text-[#788397] dark:text-slate-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFullscreen((f) => !f)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-medium text-[#23395B] dark:text-[#7CC09D]"
        >
          {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          {fullscreen ? 'Exit View' : 'Expand View'}
        </button>
      </div>

      {/* Scrollable/Zoomable Viewport */}
      <div
        className={`w-full overflow-auto rounded-xl border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#F8FAFC] p-2 ${maxHeightCls}`}
        style={{ touchAction: 'pan-x pan-y' }}
        onTouchStart={(event) => {
          if (event.touches.length >= 2) {
            pinchStartRef.current = { distance: getTouchDistance(event.touches), zoom };
          }
        }}
        onTouchMove={(event) => {
          const start = pinchStartRef.current;
          const distance = getTouchDistance(event.touches);
          if (!start || distance <= 0 || start.distance <= 0) return;
          const nextZoom = Math.max(0.75, Math.min(2.25, start.zoom * (distance / start.distance)));
          setZoom(Number(nextZoom.toFixed(2)));
        }}
        onTouchEnd={() => {
          pinchStartRef.current = null;
        }}
        onTouchCancel={() => {
          pinchStartRef.current = null;
        }}
      >
        <div
          style={{
            width: `${Math.round(zoom * 100)}%`,
            minWidth: '100%',
            transition: 'width 150ms ease-out',
          }}
        >
          <svg
            viewBox="0 0 400 260"
            className="w-full h-auto select-none"
            role="img"
            aria-label={diagram.title}
          >
            <DiagramArtwork diagramId={diagram.id} />

            {/* Interactive Numbered Callout Pins */}
            {diagram.callouts.map((c) => {
              const active = activeCalloutId === c.id;
              return (
                <g
                  key={c.id}
                  onClick={() => onSelectCallout(c.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={active ? 13 : 11}
                    fill={active ? '#548B70' : '#23395B'}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <text
                    x={c.x}
                    y={c.y + 3.8}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#FFFFFF"
                  >
                    {c.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {renderSvgCanvas('max-h-[380px]')}

      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${diagram.title} enlarged view`}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
        >
          <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#243752] rounded-2xl max-w-4xl w-full p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-display text-base font-bold text-[#23395B] dark:text-white">
                  {diagram.title}
                </h4>
                <p className="text-xs text-[#788397] dark:text-slate-400">
                  {diagram.category} · {diagram.chapterName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="px-3 py-1.5 rounded-lg bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>

            {renderSvgCanvas('max-h-[62vh]')}
          </div>
        </div>
      )}
    </>
  );
}
