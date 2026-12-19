/**
 * Fixed full-viewport animated aviation backdrop shared across all routes with reduced-motion support.
 */
import React from 'react';

export const GlobalAirplaneBackground: React.FC = () => {
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-[#EDE4CE] via-[#F4EFE3] to-[#F7F4EC]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(116,88,21,0.07),transparent_58%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(14,45,31,0.05),transparent_55%)]" />

      <div className="absolute top-[8%] left-[-12%] w-[420px] h-[140px] rounded-full bg-white/55 blur-2xl animate-jetly-cloud" />
      <div className="absolute top-[25%] right-[-10%] w-[520px] h-[155px] rounded-full bg-white/45 blur-3xl animate-jetly-cloud" />
      <div className="absolute bottom-[14%] left-[18%] w-[460px] h-[140px] rounded-full bg-white/40 blur-2xl animate-jetly-cloud" />

      <div className="hidden lg:block absolute top-[22%] right-[5%] w-[360px] h-[360px] rounded-full border border-[#745815]/10" />
      <div className="hidden lg:block absolute top-[20%] right-[3.5%] w-[410px] h-[410px] rounded-full border border-dashed border-[#0E2D1F]/8" />

      <div className="hidden sm:block absolute top-[34%] left-0 opacity-[0.07] border-t border-dashed border-[#0E2D1F]/30 w-full" />

      <div className="absolute top-[26%] sm:top-[16%] left-0 animate-jetly-plane opacity-[0.075] sm:opacity-[0.095]">
        <div className="animate-jetly-jelly">
          <svg
            viewBox="0 0 640 220"
            className="w-[440px] sm:w-[660px] md:w-[820px] h-auto"
            fill="none"
          >
            <path
              d="M40 128 C110 112, 230 98, 410 92 C495 89, 575 96, 616 112 C578 126, 495 135, 390 138 C240 142, 115 140, 40 128 Z"
              fill="#0E2D1F"
            />
            <path d="M180 105 L95 28 L145 28 L255 100 Z" fill="#16422E" />
            <path d="M235 134 L155 198 L205 198 L315 136 Z" fill="#745815" />
            <path d="M72 120 L25 78 L58 78 L112 118 Z" fill="#745815" />
            <rect x="330" y="106" width="16" height="8" rx="4" fill="#F7F4EC" />
            <rect x="358" y="105" width="16" height="8" rx="4" fill="#F7F4EC" />
            <rect x="386" y="104" width="16" height="8" rx="4" fill="#F7F4EC" />
            <rect x="414" y="104" width="16" height="8" rx="4" fill="#F7F4EC" />
            <rect x="442" y="104" width="16" height="8" rx="4" fill="#F7F4EC" />
            <path d="M542 103 L580 107 L572 117 L540 115 Z" fill="#D9BA63" />
          </svg>
        </div>
      </div>

      <div className="absolute top-[78%] left-0 animate-jetly-plane-secondary opacity-[0.06] sm:opacity-[0.08]">
        <div className="animate-jetly-jelly">
          <svg viewBox="0 0 640 220" className="w-[300px] sm:w-[460px] h-auto" fill="none">
            <path
              d="M40 128 C110 112, 230 98, 410 92 C495 89, 575 96, 616 112 C578 126, 495 135, 390 138 C240 142, 115 140, 40 128 Z"
              fill="#745815"
            />
            <path d="M180 105 L95 28 L145 28 L255 100 Z" fill="#0E2D1F" />
          </svg>
        </div>
      </div>

      <div className="absolute inset-0 bg-[#F7F4EC]/55" />
    </div>
  );
};
