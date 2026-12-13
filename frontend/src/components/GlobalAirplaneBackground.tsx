import React from 'react';

export const GlobalAirplaneBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(circle at 18% 18%, rgba(255,255,255,0.95) 0%, transparent 48%), radial-gradient(circle at 82% 14%, rgba(246,238,217,0.9) 0%, transparent 45%), linear-gradient(180deg, #f0eadc 0%, #faf8f3 52%, #f4efe3 100%)',
      }}
    >
      <div className="absolute -top-12 left-[6%] w-[44vw] max-w-[620px] h-56 rounded-full bg-white/70 blur-3xl animate-jetly-cloud" />
      <div
        className="absolute top-[28%] right-[4%] w-[40vw] max-w-[560px] h-64 rounded-full bg-[#efe6cf]/65 blur-3xl animate-jetly-cloud"
        style={{ animationDelay: '-9s' }}
      />
      <div
        className="absolute bottom-[8%] left-[22%] w-[48vw] max-w-[680px] h-56 rounded-full bg-white/65 blur-3xl animate-jetly-cloud"
        style={{ animationDelay: '-15s' }}
      />

      <div className="absolute top-[16%] left-0 animate-jetly-plane opacity-20">
        <div className="animate-jetly-jelly">
          <svg width="260" height="96" viewBox="0 0 260 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 62 C55 60, 120 56, 178 48" stroke="#c7aa57" strokeWidth="2" strokeDasharray="6 6" opacity="0.7" />
            <path
              d="M68 48 L195 36 C214 34, 232 39, 240 46 C230 53, 212 56, 194 56 L72 56 L50 74 L38 74 L52 54 L36 52 L24 62 L15 62 L24 46 L16 32 L25 32 L38 42 L68 48 Z"
              fill="#123524"
            />
            <path d="M108 44 L146 14 L162 14 L138 44 Z" fill="#a98b39" />
            <path d="M114 55 L152 84 L166 84 L142 54 Z" fill="#194731" />
            <circle cx="196" cy="45" r="2.2" fill="#faf8f3" />
            <circle cx="185" cy="46" r="2.2" fill="#faf8f3" />
            <circle cx="174" cy="47" r="2.2" fill="#faf8f3" />
            <circle cx="163" cy="48" r="2.2" fill="#faf8f3" />
          </svg>
        </div>
      </div>

      <div className="absolute top-[60%] left-0 animate-jetly-plane-secondary opacity-15">
        <div className="animate-jetly-jelly">
          <svg width="180" height="72" viewBox="0 0 260 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M68 48 L195 36 C214 34, 232 39, 240 46 C230 53, 212 56, 194 56 L72 56 L50 74 L38 74 L52 54 L36 52 L24 62 L15 62 L24 46 L16 32 L25 32 L38 42 L68 48 Z"
              fill="#9c7e32"
            />
            <path d="M108 44 L146 14 L162 14 L138 44 Z" fill="#123524" />
          </svg>
        </div>
      </div>

      <div className="absolute inset-0 bg-[#faf8f3]/45" />
    </div>
  );
};
