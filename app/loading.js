// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // 3D GRAFFITI LOADING COMPONENT                   ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { Rubik_Spray_Paint, Permanent_Marker } from 'next/font/google';

const spray = Rubik_Spray_Paint({ weight: '400', subsets: ['latin'] });
const marker = Permanent_Marker({ weight: '400', subsets: ['latin'] });

const LAYERS = 16; // depth of the 3D extrusion
const DRIPS = [
  { left: '8%', h: 46, d: 0 },
  { left: '21%', h: 70, d: 0.6 },
  { left: '37%', h: 34, d: 1.1 },
  { left: '52%', h: 62, d: 0.3 },
  { left: '66%', h: 40, d: 0.9 },
  { left: '81%', h: 76, d: 0.15 },
  { left: '92%', h: 30, d: 1.3 },
];

export default function Loading() {
  return (
    <div className="wall" role="status" aria-live="polite">
      <div className="stage">
        <div className={`logo ${spray.className}`} aria-label="DEMON AI">
          {Array.from({ length: LAYERS }).map((_, i) => {
            const depth = LAYERS - i; // 16 = deepest, 1 = just behind the face
            return (
              <span
                key={i}
                aria-hidden="true"
                className="layer"
                style={{
                  transform: `translateZ(${-depth * 3}px)`,
                  color: `hsl(${268 - depth * 2} 80% ${14 + (LAYERS - depth) * 1.6}%)`,
                }}
              >
                DEMON AI
              </span>
            );
          })}
          <span className="face">DEMON AI</span>
          {DRIPS.map((d, i) => (
            <i
              key={i}
              className="drip"
              style={{ left: d.left, height: d.h, animationDelay: `${d.d}s` }}
            />
          ))}
        </div>
      </div>

      <div className="bar">
        <div className="fill" />
      </div>
      <p className={`tag ${marker.className}`}>
        waking the machine<span className="dots" />
      </p>

      <style>{`
        .wall {
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 28px;
          padding: 24px;
          overflow: hidden;
          background:
            radial-gradient(ellipse at 50% 40%, rgba(255,46,99,.22), transparent 60%),
            repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 2px, transparent 2px 46px),
            repeating-linear-gradient(90deg, rgba(255,255,255,.025) 0 2px, transparent 2px 92px),
            #070707;
          color: #f3ece0;
        }
        .stage { perspective: 900px; }
        .logo {
          position: relative;
          transform-style: preserve-3d;
          font-size: clamp(44px, 15vw, 128px);
          line-height: 1;
          letter-spacing: .02em;
          white-space: nowrap;
          animation: swing 4.5s ease-in-out infinite;
        }
        .layer {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }
        .face {
          position: relative;
          display: block;
          background: linear-gradient(180deg, #ffd23f 0%, #ff4d1a 48%, #ff2e63 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          -webkit-text-stroke: 2px #f3ece0;
          filter: drop-shadow(0 0 18px rgba(255,46,99,.55));
          animation: flicker 3s steps(1) infinite;
        }
        .drip {
          position: absolute;
          top: 86%;
          width: 7px;
          border-radius: 0 0 8px 8px;
          background: linear-gradient(180deg, #ff4d1a, #ff2e63);
          transform-origin: top;
          animation: drip 2.4s ease-in infinite;
        }
        .drip::after {
          content: '';
          position: absolute;
          bottom: -4px;
          left: -2px;
          width: 11px;
          height: 11px;
          border-radius: 50%;
          background: #ff2e63;
        }
        .bar {
          width: min(78vw, 460px);
          height: 14px;
          border: 3px solid #f3ece0;
          border-radius: 4px 12px 6px 10px;
          transform: rotate(-1.2deg);
          overflow: hidden;
          background: rgba(0,0,0,.4);
        }
        .fill {
          height: 100%;
          background: repeating-linear-gradient(115deg, #ff2e63 0 14px, #ff4d1a 14px 28px);
          animation: load 2.2s cubic-bezier(.6,0,.3,1) infinite;
        }
        .tag { font-size: 22px; letter-spacing: .04em; color: #ffd23f; transform: rotate(-1deg); }
        .dots::after { content: ''; animation: dots 1.4s steps(1) infinite; }

        @keyframes swing {
          0%, 100% { transform: rotateX(10deg) rotateY(-24deg); }
          50% { transform: rotateX(4deg) rotateY(24deg); }
        }
        @keyframes drip {
          0% { transform: scaleY(0); opacity: 1; }
          55% { transform: scaleY(1); opacity: 1; }
          100% { transform: scaleY(1.15); opacity: 0; }
        }
        @keyframes load {
          0% { width: 0; margin-left: 0; }
          70% { width: 100%; margin-left: 0; }
          100% { width: 0; margin-left: 100%; }
        }
        @keyframes flicker {
          0%, 92%, 100% { opacity: 1; }
          94% { opacity: .55; }
          96% { opacity: 1; }
          97% { opacity: .7; }
        }
        @keyframes dots {
          0% { content: ''; }
          25% { content: '.'; }
          50% { content: '..'; }
          75% { content: '...'; }
        }
        @media (prefers-reduced-motion: reduce) {
          .logo { animation: none; transform: rotateX(8deg) rotateY(-14deg); }
          .face, .drip, .fill, .dots::after { animation: none; }
          .fill { width: 60%; }
          .drip { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
}
