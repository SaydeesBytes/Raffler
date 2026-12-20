import { useState } from 'react';
import { ArrowLeft, ArrowRight, BarChart3, Layers, Palette, Users } from 'lucide-react';
import { RafflerWordmark } from './BrandMark';

interface SignInScreenProps {
  onSignIn: () => Promise<void>;
  onOpenSandbox: () => void;
  onBackToWorkspace?: () => void;
  authError?: string | null;
}

const DIAL_TICKS = Array.from({ length: 48 }, (_, i) => i * 7.5);

export function SignInScreen({
  onSignIn,
  onOpenSandbox,
  onBackToWorkspace,
  authError,
}: SignInScreenProps) {
  const [signingIn, setSigningIn] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#ECECE7] text-[#121619] px-4 sm:px-6 lg:px-10 py-6 lg:py-8 flex flex-col">
      {/* Framed architectural sheet (handhold / Senses / Clarity synthesis) */}
      <div className="flex-1 w-full max-w-[1260px] mx-auto editorial-frame overflow-hidden flex flex-col">
        {/* Clean 3-zone Top Bar inside the frame */}
        <header className="h-[68px] px-6 lg:px-10 border-b border-[#ECEDE9] flex items-center justify-between gap-8 shrink-0 bg-white">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center rounded-full focus:outline-none hover:opacity-75 transition-opacity cursor-pointer"
            aria-label="Raffler home"
          >
            <RafflerWordmark />
          </button>
          <nav className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[#5A636A]">
            <a
              href="#templates"
              className="hover:text-[#121619] transition-colors whitespace-nowrap shrink-0"
            >
              Draw Templates
            </a>
            <a
              href="#channels"
              className="hover:text-[#121619] transition-colors whitespace-nowrap shrink-0"
            >
              Dual Channels
            </a>
            <a
              href="#insights"
              className="hover:text-[#121619] transition-colors whitespace-nowrap shrink-0"
            >
              Audience Insights
            </a>
          </nav>
          <div className="flex items-center gap-2.5 shrink-0">
            {onBackToWorkspace && (
              <button
                type="button"
                onClick={onBackToWorkspace}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#121619] bg-[#F2F3F0] hover:bg-[#E7E9E4] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="px-4.5 py-2 text-[13px] font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              {signingIn ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
        </header>

        {/* Primary Fluted Periwinkle Hero with Radial Dial Ring Motif */}
        <section className="relative overflow-hidden fluted-periwinkle px-7 sm:px-10 lg:px-14 pt-16 pb-16 lg:pt-24 lg:pb-20 min-h-[470px] flex items-end">
          {/* Concentric tick-marked radial dial ring on right (Senses motif) */}
          <svg
            viewBox="0 0 560 560"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute -right-28 -bottom-36 w-[500px] h-[500px] lg:w-[600px] lg:h-[600px]"
          >
            <circle
              cx="280"
              cy="280"
              r="248"
              stroke="#FFFFFF"
              strokeOpacity="0.65"
              strokeWidth="44"
            />
            <circle
              cx="280"
              cy="280"
              r="186"
              fill="#C7D2EC"
              fillOpacity="0.5"
              stroke="#FFFFFF"
              strokeOpacity="0.72"
              strokeWidth="1.5"
            />
            <circle
              cx="280"
              cy="280"
              r="122"
              fill="#DAE1F2"
              fillOpacity="0.38"
              stroke="#FFFFFF"
              strokeOpacity="0.5"
              strokeWidth="1"
            />
            {DIAL_TICKS.map((deg) => (
              <line
                key={deg}
                x1="280"
                y1="44"
                x2="280"
                y2="68"
                stroke="#FFFFFF"
                strokeOpacity="0.75"
                strokeWidth="1.75"
                strokeLinecap="round"
                transform={`rotate(${deg} 280 280)`}
              />
            ))}
          </svg>

          {/* Left-anchored editorial headline and pill CTAs */}
          <div className="relative z-10 max-w-2xl">
            <h1 className="font-display font-medium text-[36px] sm:text-[46px] lg:text-[54px] leading-[1.06] tracking-[-0.03em] text-[#121619] mb-5">
              Turn Social Engagement Into Audience{' '}
              <span className="font-editorial italic font-normal text-[1.1em] tracking-[-0.015em]">
                Intelligence
              </span>{' '}
              and{' '}
              <span className="font-editorial italic font-normal text-[1.1em] tracking-[-0.015em]">
                Clarity
              </span>
            </h1>
            <p className="text-[15.5px] sm:text-[16.5px] text-[#2A343D] leading-relaxed max-w-xl mb-8">
              All in one studio to run brand gifting/prize draws/product drops and seeding
              campaigns on social media platforms. Pick winners with brand adapted spin wheels,
              ballot box draws or foil scratch cards and export post ready videos in 30 seconds
              alongside ad-ready audience cohorts.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="inline-flex items-center gap-2 px-6 py-3 text-[13.5px] font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] transition-colors cursor-pointer disabled:opacity-60 shadow-[0_6px_20px_rgba(18,22,25,0.14)]"
              >
                {signingIn ? 'Opening Google Sign-In...' : 'Open workspace'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenSandbox}
                className="inline-flex items-center gap-2 px-5.5 py-3 text-[13.5px] font-medium text-[#121619] bg-white/90 hover:bg-white border border-[#CFD6E4] rounded-full transition-colors cursor-pointer"
              >
                <BarChart3 className="w-4 h-4 text-[#1E4652]" />
                Explore sample analytics
              </button>
            </div>
            <p className="text-xs text-[#424E59] mt-4">
              Preview sample entries across 3 workflows · Or sign in for live Firestore sync
            </p>

            {authError && (
              <p className="mt-4 text-sm text-red-900 bg-white/95 border border-red-200 rounded-2xl px-4 py-2.5 max-w-md">
                {authError}
              </p>
            )}
          </div>
        </section>

        {/* Translucent Sky-Blue & Warm-Sand Wave Ribbon Band (handhold / asklepios motif) */}
        <div className="relative bg-white overflow-hidden pt-10 pb-2 border-b border-[#ECEDE9]">
          <svg
            viewBox="0 0 1440 160"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="w-full h-[96px] sm:h-[124px] block"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="ribbonWarmBlue" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#F0DEC0" stopOpacity="0.88" />
                <stop offset="28%" stopColor="#F7ECD6" stopOpacity="0.62" />
                <stop offset="50%" stopColor="#75A9EC" stopOpacity="0.68" />
                <stop offset="68%" stopColor="#A9CCF5" stopOpacity="0.65" />
                <stop offset="86%" stopColor="#F3E2C4" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#E6F0FC" stopOpacity="0.72" />
              </linearGradient>
              <linearGradient id="ribbonGlassBlue" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#94BEF0" stopOpacity="0.34" />
                <stop offset="44%" stopColor="#DCE8F8" stopOpacity="0.58" />
                <stop offset="66%" stopColor="#4F8FE6" stopOpacity="0.54" />
                <stop offset="100%" stopColor="#F4E4C8" stopOpacity="0.56" />
              </linearGradient>
            </defs>
            <path
              d="M0 94 C 190 40, 320 152, 520 88 C 710 26, 860 18, 1030 92 C 1180 156, 1310 56, 1440 82 L 1440 124 C 1300 94, 1170 164, 1010 118 C 845 72, 710 66, 515 118 C 325 168, 175 74, 0 118 Z"
              fill="url(#ribbonWarmBlue)"
            />
            <path
              d="M0 112 C 180 150, 340 52, 545 96 C 745 140, 910 38, 1100 84 C 1250 120, 1360 72, 1440 94 L 1440 116 C 1345 104, 1235 148, 1085 110 C 900 66, 745 156, 535 116 C 340 78, 185 158, 0 132 Z"
              fill="url(#ribbonGlassBlue)"
            />
          </svg>
        </div>

        {/* Clean 4-Column Capability Strip */}
        <section
          id="templates"
          className="bg-white px-7 sm:px-10 lg:px-14 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10"
        >
          <div id="channels">
            <Layers className="w-4.5 h-4.5 text-[#1E4652] mb-3.5" />
            <h2 className="font-display font-semibold text-[15px] text-[#121619] mb-1.5">
              Three Draw Templates
            </h2>
            <p className="text-[13.5px] text-[#5A636A] leading-relaxed">
              Spin wheel, animated hand pulling from a ballot box, or interactive metallic scratch
              cards.
            </p>
          </div>
          <div>
            <Palette className="w-4.5 h-4.5 text-[#1E4652] mb-3.5" />
            <h2 className="font-display font-semibold text-[15px] text-[#121619] mb-1.5">
              Brand-Adapted Videos
            </h2>
            <p className="text-[13.5px] text-[#5A636A] leading-relaxed">
              Save reusable brand kits with custom typography and export 16:9, 1:1, or 9:16 60fps
              clips.
            </p>
          </div>
          <div>
            <Users className="w-4.5 h-4.5 text-[#1E4652] mb-3.5" />
            <h2 className="font-display font-semibold text-[15px] text-[#121619] mb-1.5">
              Social &amp; Web Workflows
            </h2>
            <p className="text-[13.5px] text-[#5A636A] leading-relaxed">
              Run giveaways, creator/UGC scouting, zero-party surveys, and lead waitlists in one
              place.
            </p>
          </div>
          <div id="insights">
            <BarChart3 className="w-4.5 h-4.5 text-[#1E4652] mb-3.5" />
            <h2 className="font-display font-semibold text-[15px] text-[#121619] mb-1.5">
              Audience Intelligence
            </h2>
            <p className="text-[13.5px] text-[#5A636A] leading-relaxed">
              Measure velocity, demographics, motivations, sentiment, and export ad-ready cohorts.
            </p>
          </div>
        </section>

        {/* Quiet Footer */}
        <footer className="px-7 sm:px-10 lg:px-14 py-5 border-t border-[#ECEDE9] bg-[#FAFAF8] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6A737A]">
          <span>Raffler Studio — Automated Giveaway &amp; Audience Operations</span>
          <span>Google Auth · Private PII Isolation</span>
        </footer>
      </div>
    </div>
  );
}
