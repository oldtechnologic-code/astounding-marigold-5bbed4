import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Logo hero fourni par la marque.
 *
 * Le viewBox est volontairement recadré autour de l'illustration (et non
 * autour de la toile carrée d'origine) : le SVG reste le même, mais sa zone
 * utile peut prendre toute la largeur disponible sur un téléphone sans
 * laisser plusieurs centaines de pixels de vide autour du logo.
 */
export function HeroBrandLogo({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="820"
      height="340"
      viewBox="90 320 820 340"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-labelledby="hero-brand-logo-title hero-brand-logo-description"
      className={cn("block h-auto w-full", className)}
      style={style}
    >
      <title id="hero-brand-logo-title">Ahmed Red Cars</title>
      <desc id="hero-brand-logo-description">
        Logo Ahmed Red Cars avec une voiture rouge, la signature métallique et
        la devise Premium Automotive Experience.
      </desc>

      <defs>
        <pattern
          id="hero-carbon-pattern"
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <rect width="16" height="16" fill="#0a0a0c" />
          <path d="M0 0h8v8H0zM8 8h8v8H8z" fill="#15161a" />
          <path d="M0 8h8v8H0zM8 0h8v8H8z" fill="#101114" />
          <path
            d="M0 0l8 8M8 0l8 8M0 8l8 8"
            stroke="#22242a"
            strokeWidth="0.75"
            opacity="0.5"
          />
        </pattern>

        <radialGradient id="hero-bg-glow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#4a0810" stopOpacity="0.55" />
          <stop offset="40%" stopColor="#1c0306" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#040405" stopOpacity="0.98" />
        </radialGradient>

        <linearGradient id="hero-car-paint" x1="0%" y1="0%" x2="100%" y2="80%">
          <stop offset="0%" stopColor="#52050e" />
          <stop offset="20%" stopColor="#8a0c1b" />
          <stop offset="45%" stopColor="#bd1428" />
          <stop offset="70%" stopColor="#6e0813" />
          <stop offset="100%" stopColor="#300207" />
        </linearGradient>

        <linearGradient
          id="hero-body-highlight"
          x1="30%"
          y1="0%"
          x2="70%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#ff4d63" stopOpacity="0.6" />
          <stop offset="30%" stopColor="#a81124" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.8" />
        </linearGradient>

        <linearGradient id="hero-glass-tint" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1f242d" stopOpacity="0.9" />
          <stop offset="60%" stopColor="#0d0e12" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#050507" stopOpacity="0.98" />
        </linearGradient>

        <linearGradient
          id="hero-chrome-grad"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="25%" stopColor="#d0d4dc" />
          <stop offset="50%" stopColor="#686d76" />
          <stop offset="75%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#4a4e57" />
        </linearGradient>

        <linearGradient id="hero-red-text" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8a1220" />
          <stop offset="50%" stopColor="#5e0a14" />
          <stop offset="100%" stopColor="#3d040b" />
        </linearGradient>

        <filter
          id="hero-logo-shadow"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feDropShadow
            dx="0"
            dy="8"
            stdDeviation="10"
            floodColor="#000"
            floodOpacity="0.9"
          />
        </filter>
        <filter id="hero-logo-blur-3" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <filter id="hero-logo-blur-4" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" />
        </filter>

        <g id="hero-wheel">
          <circle cx="0" cy="0" r="62" fill="#121315" stroke="#08080a" strokeWidth="3" />
          <circle cx="0" cy="0" r="53" fill="#1a1c20" stroke="#2a2d34" strokeWidth="1.5" />
          <circle
            cx="0"
            cy="0"
            r="50"
            fill="none"
            stroke="url(#hero-chrome-grad)"
            strokeWidth="2.5"
          />
          <circle cx="0" cy="0" r="41" fill="#26282e" stroke="#151619" strokeWidth="1" />
          <path
            d="M -22,-22 A 32 32 0 0 1 18,-26 L 12,-16 A 20 20 0 0 0 -16,-13 Z"
            fill="#b80f24"
          />
          <g stroke="url(#hero-chrome-grad)" strokeLinecap="round">
            <line x1="0" y1="0" x2="0" y2="-48" strokeWidth="3.5" />
            <line x1="0" y1="0" x2="-8" y2="-47" strokeWidth="2.5" />
            <line x1="0" y1="0" x2="8" y2="-47" strokeWidth="2.5" />
            <line x1="0" y1="0" x2="45" y2="-15" strokeWidth="2.5" />
            <line x1="0" y1="0" x2="42" y2="-23" strokeWidth="2.5" />
            <line x1="0" y1="0" x2="28" y2="39" strokeWidth="2.5" />
            <line x1="0" y1="0" x2="35" y2="32" strokeWidth="2.5" />
            <line x1="0" y1="0" x2="-28" y2="39" strokeWidth="2.5" />
            <line x1="0" y1="0" x2="-35" y2="32" strokeWidth="2.5" />
            <line x1="0" y1="0" x2="-45" y2="-15" strokeWidth="2.5" />
            <line x1="0" y1="0" x2="-42" y2="-23" strokeWidth="2.5" />
          </g>
          <circle cx="0" cy="0" r="12" fill="url(#hero-chrome-grad)" />
          <circle cx="0" cy="0" r="8" fill="#0f1012" />
          <circle cx="-4" cy="-4" r="1.5" fill="#fff" opacity="0.8" />
          <circle cx="4" cy="-4" r="1.5" fill="#fff" opacity="0.8" />
          <circle cx="5" cy="3" r="1.5" fill="#fff" opacity="0.8" />
          <circle cx="-5" cy="3" r="1.5" fill="#fff" opacity="0.8" />
        </g>
      </defs>

      <rect width="1000" height="1000" fill="url(#hero-carbon-pattern)" />
      <rect width="1000" height="1000" fill="url(#hero-bg-glow)" />

      <g id="hero-car-group" filter="url(#hero-logo-shadow)">
        <path
          d="M 125,510
             C 130,490 155,470 190,455
             C 230,438 310,418 365,390
             C 415,365 465,342 560,340
             C 650,338 725,360 790,385
             C 835,400 870,415 885,432
             C 892,442 888,470 872,508
             C 855,515 845,515 838,515
             A 64 64 0 0 0 710,515
             L 348,515
             A 64 64 0 0 0 220,515
             Z"
          fill="url(#hero-car-paint)"
        />
        <path
          d="M 125,510
             C 130,490 155,470 190,455
             C 230,438 310,418 365,390
             C 415,365 465,342 560,340
             C 650,338 725,360 790,385
             C 835,400 870,415 885,432
             C 870,445 800,450 710,452
             C 580,455 420,460 300,475
             C 210,486 150,502 125,510 Z"
          fill="url(#hero-body-highlight)"
        />
        <path
          d="M 372,388
             C 425,362 475,346 555,345
             C 630,344 695,362 748,382
             C 700,392 610,398 520,398
             C 450,398 398,394 372,388 Z"
          fill="url(#hero-glass-tint)"
          stroke="#40060d"
          strokeWidth="2"
        />
        <path
          d="M 368,390 C 425,360 475,344 558,343 C 635,342 702,362 755,384"
          fill="none"
          stroke="url(#hero-chrome-grad)"
          strokeWidth="2"
          opacity="0.8"
        />

        <path
          d="M 135,492 C 150,475 175,462 195,455"
          fill="none"
          stroke="#ff4d63"
          strokeWidth="7"
          filter="url(#hero-logo-blur-3)"
          opacity="0.8"
        />
        <path
          d="M 135,492 C 150,475 175,462 195,455"
          fill="none"
          stroke="#fff"
          strokeWidth="3"
          opacity="0.9"
        />
        <path
          d="M 878,438 C 885,450 880,468 872,482"
          fill="none"
          stroke="#ff1a35"
          strokeWidth="8"
          filter="url(#hero-logo-blur-4)"
          opacity="0.7"
        />
        <path
          d="M 878,438 C 885,450 880,468 872,482"
          fill="none"
          stroke="#ff1a35"
          strokeWidth="4"
        />

        <path
          d="M 190,455 C 280,440 420,442 530,448 C 650,455 770,430 860,428"
          fill="none"
          stroke="#220205"
          strokeWidth="2.5"
          opacity="0.7"
        />
        <path d="M 220,510 L 348,510 M 710,510 L 838,510" stroke="#110103" strokeWidth="4" />

        <g transform="translate(500, 428) scale(1.15)">
          <path
            d="M -90,-42
               C -40,-75 30,-75 80,-42
               C 100,-25 105,5 85,30
               C 65,55 30,75 -10,80
               C -50,85 -85,60 -95,25
               C -102,-5 -95,-28 -90,-42 Z"
            fill="#0d0e12"
            stroke="url(#hero-chrome-grad)"
            strokeWidth="3.5"
            opacity="0.95"
          />
          <path
            d="M -70,-28
               C -35,-52 25,-52 62,-28
               C 78,-15 80,8 65,26
               C 50,44 20,58 -10,62
               C -38,65 -65,48 -72,22
               C -76,-2 -72,-18 -70,-28 Z"
            fill="url(#hero-carbon-pattern)"
            stroke="#1a1c22"
            strokeWidth="2"
          />
          <path
            d="M -55,-15 C -20,-38 20,-38 48,-15 C 60,0 55,20 35,32 C 15,44 -15,42 -35,30"
            fill="none"
            stroke="url(#hero-chrome-grad)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M -40,10 C -20,-10 10,-10 30,5 C 40,15 30,30 10,35 C -10,38 -30,28 -38,15"
            fill="none"
            stroke="url(#hero-chrome-grad)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        <use href="#hero-wheel" x="284" y="475" />
        <use href="#hero-wheel" x="774" y="475" />
      </g>

      <g textAnchor="middle" filter="url(#hero-logo-shadow)">
        <text
          x="500"
          y="590"
          fontFamily="'Montserrat', 'Arial Black', sans-serif"
          fontWeight="900"
          fontSize="54"
          letterSpacing="2"
        >
          <tspan fill="#FFFFFF">AHMED </tspan>
          <tspan fill="url(#hero-red-text)" stroke="#2b0307" strokeWidth="1.5">
            RED
          </tspan>
          <tspan fill="#FFFFFF">CARS</tspan>
        </text>
        <text
          x="500"
          y="632"
          fontFamily="'Montserrat', 'Helvetica Neue', Arial, sans-serif"
          fontWeight="600"
          fontSize="20.5"
          fill="#FFFFFF"
          letterSpacing="9.5"
          opacity="0.95"
        >
          PREMIUM AUTOMOTIVE EXPERIENCE
        </text>
      </g>
    </svg>
  );
}
