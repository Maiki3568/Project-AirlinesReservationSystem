import React from 'react';

export const GlobalAirplaneBackground: React.FC = () => {
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-[#ECE2CA] via-[#F4EEE0] to-[#F8F5EE]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(154,123,44,0.08),transparent_58%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(16,50,34,0.05),transparent_55%)]" />

      <div className="absolute top-[7%] left-[-12%] w-[420px] h-[140px] rounded-full bg-white/60 blur-2xl animate-jetly-cloud" />
      <div className="absolute top-[22%] right-[-10%] w-[520px] h-[155px] rounded-full bg-white/50 blur-3xl animate-jetly-cloud" />
      <div className="absolute bottom-[14%] left-[18%] w-[460px] h-[140px] rounded-full bg-white/45 blur-2xl animate-jetly-cloud" />

      <div className="hidden lg:block absolute top-[22%] right-[5%] w-[360px] h-[360px] rounded-full border border-[#9A7B2C]/12" />
      <div className="hidden lg:block absolute top-[20%] right-[3.5%] w-[410px] h-[410px] rounded-full border border-dashed border-[#103222]/8" />

      <div className="absolute top-[9%] left-0 animate-jetly-plane opacity-[0.13]">
        <div className="animate-jetly-jelly">
          <svg
            viewBox="0 0 640 220"
            className="w-[480px] sm:w-[680px] md:w-[860px] h-auto drop-shadow-xl"
            fill="none"
          >
            <path
              d="M40 128 C110 112, 230 98, 410 92 C495 89, 575 96, 616 112 C578 126, 495 135, 390 138 C240 142, 115 140, 40 128 Z"
              fill="#103222"
            />
            <path d="M180 105 L95 28 L145 28 L255 100 Z" fill="#184730" />
            <path d="M235 134 L155 198 L205 198 L315 136 Z" fill="#9A7B2C" />
            <path d="M72 120 L25 78 L58 78 L112 118 Z" fill="#9A7B2C" />
            <rect x="330" y="106" width="16" height="8" rx="4" fill="#F8F5EE" />
            <rect x="358" y="105" width="16" height="8" rx="4" fill="#F8F5EE" />
            <rect x="386" y="104" width="16" height="8" rx="4" fill="#F8F5EE" />
            <rect x="414" y="104" width="16" height="8" rx="4" fill="#F8F5EE" />
            <rect x="442" y="104" width="16" height="8" rx="4" fill="#F8F5EE" />
            <path d="M542 103 L580 107 L572 117 L540 115 Z" fill="#C6A44C" />
          </svg>
        </div>
      </div>

      <div className="absolute top-[76%] left-0 animate-jetly-plane-secondary opacity-[0.10]">
        <div className="animate-jetly-jelly">
          <svg viewBox="0 0 640 220" className="w-[340px] sm:w-[480px] h-auto" fill="none">
            <path
              d="M40 128 C110 112, 230 98, 410 92 C495 89, 575 96, 616 112 C578 126, 495 135, 390 138 C240 142, 115 140, 40 128 Z"
              fill="#9A7B2C"
            />
            <path d="M180 105 L95 28 L145 28 L255 100 Z" fill="#103222" />
          </svg>
        </div>
      </div>

      <div className="absolute inset-0 bg-[#F8F5EE]/50" />
    </div>
  );
};
