/** Decorative flowing gold ribbons for the hero background (uses the current accent colour). */
export default function HeroRibbons() {
  const stop = (offset, opacity) => <stop offset={offset} style={{ stopColor: 'var(--accent)', stopOpacity: opacity }} />;
  return (
    <svg className="hero-ribbons" viewBox="0 0 1200 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="rb1" x1="0" y1="0" x2="1" y2="0">{stop(0, 0)}{stop(0.35, 0.55)}{stop(0.7, 0.9)}{stop(1, 0.1)}</linearGradient>
        <linearGradient id="rb2" x1="1" y1="0" x2="0" y2="0">{stop(0, 0)}{stop(0.4, 0.4)}{stop(0.8, 0.7)}{stop(1, 0)}</linearGradient>
        <linearGradient id="rb3" x1="0" y1="0" x2="1" y2="1">{stop(0, 0.0)}{stop(0.5, 0.35)}{stop(1, 0)}</linearGradient>
      </defs>
      <g className="rib rib-a">
        <path fill="url(#rb1)" d="M-120 400 C 120 300, 330 470, 600 340 S 980 90, 1320 190 L1320 250 C 1000 150, 800 400, 590 400 S 150 350, -120 470 Z" />
        <path fill="none" stroke="url(#rb1)" strokeWidth="1.5" d="M-120 440 C 140 330, 340 500, 610 370 S 990 125, 1320 225" />
      </g>
      <g className="rib rib-b">
        <path fill="url(#rb2)" d="M1320 360 C 1060 410, 880 250, 640 330 S 260 480, -120 300 L-120 335 C 240 520, 420 380, 650 365 S 1040 450, 1320 400 Z" />
        <path fill="none" stroke="url(#rb2)" strokeWidth="1.2" d="M1320 390 C 1070 440, 890 285, 650 360 S 270 515, -120 330" />
      </g>
      <g className="rib rib-c">
        <path fill="url(#rb3)" d="M300 -20 C 420 120, 560 40, 760 150 S 1000 300, 1240 260 L1240 285 C 1000 330, 760 190, 750 190 S 420 160, 280 -20 Z" />
        <path fill="none" stroke="url(#rb3)" strokeWidth="1" d="M330 -20 C 450 130, 590 55, 780 165 S 1010 320, 1240 290" />
      </g>
    </svg>
  );
}
