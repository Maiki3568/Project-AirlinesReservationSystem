import React, { useEffect, useState } from 'react';

const YOUTUBE_VIDEO_ID = 'nEzFNNrPB4g';
const YOUTUBE_EMBED_URL = `https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&rel=0`;
const YOUTUBE_THUMBNAIL_URL = `https://img.youtube.com/vi/${YOUTUBE_VIDEO_ID}/maxresdefault.jpg`;
const YOUTUBE_THUMBNAIL_FALLBACK = `https://img.youtube.com/vi/${YOUTUBE_VIDEO_ID}/hqdefault.jpg`;

interface CardItem {
  title: string;
  description: string;
  icon: React.ReactNode;
}

interface PartnerItem {
  name: string;
  tagline: string;
}

interface StatItem {
  value: string;
  label: string;
  icon: React.ReactNode;
}

const HIGHLIGHTS: CardItem[] = [
  {
    title: 'Competitive Airfares',
    description: 'Access transparent fares and exclusive deals across domestic and international routes.',
    icon: (
      <svg className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" />
        <circle cx="7" cy="7" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    title: 'Global Flight Network',
    description: 'Connect effortlessly to major international hubs and regional airports worldwide.',
    icon: (
      <svg className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
      </svg>
    ),
  },
  {
    title: 'Dedicated Flight Support',
    description: 'Our aviation specialists assist you from ticket booking through smooth boarding.',
    icon: (
      <svg className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
  },
];

const CORE_VALUES: CardItem[] = [
  {
    title: 'Passenger-First Service',
    description:
      'Every itinerary matters. We streamline search, seat selection, and check-in details to deliver a smooth, stress-free journey.',
    icon: (
      <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    ),
  },
  {
    title: 'Safety & Reliability',
    description:
      'Your security and peace of mind come first. We partner exclusively with certified airlines and protect every transaction.',
    icon: (
      <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1.06 13.54L7.4 12l1.41-1.41 2.12 2.12 4.24-4.24 1.41 1.41-5.64 5.66z" />
      </svg>
    ),
  },
  {
    title: 'Sustainable Aviation',
    description:
      'We encourage smarter flight routing and partner with carriers investing in fuel-efficient fleets and carbon-offset programs.',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
      </svg>
    ),
  },
  {
    title: 'Global Connectivity',
    description:
      'Bridging cities, cultures, and businesses by linking travelers with reliable airlines across domestic and international corridors.',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
  },
  {
    title: 'Booking Innovation',
    description:
      'We continually refine our reservation engine with instant e-ticketing, live fare alerts, and effortless itinerary management.',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <path d="M9 18h6M10 22h4M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0018 8 6 6 0 006 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 018.91 14" />
      </svg>
    ),
  },
  {
    title: 'Tailored Travel Options',
    description:
      'From Economy Saver to Business Class, customize baggage allowances, seats, and meals to match your exact trip.',
    icon: (
      <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
      </svg>
    ),
  },
];

const WHY_CHOOSE_US: CardItem[] = [
  {
    title: '24/7 Flight Support',
    description:
      'Round-the-clock assistance for rebooking, cancellations, and urgent itinerary updates wherever you fly.',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),
  },
  {
    title: 'Flexible Payments',
    description:
      'Pay securely with major cards, digital wallets, or multi-currency checkout, backed by clear refund policies.',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
      </svg>
    ),
  },
  {
    title: 'Best Fare Guarantee',
    description:
      'Compare fares upfront with zero hidden booking fees. Enjoy member-only discounts on round-trip flights.',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    ),
  },
  {
    title: 'Real-Time Flight Alerts',
    description:
      'Stay ahead of your schedule with instant notifications for gate changes, delays, and online check-in windows.',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <rect x="6" y="2" width="12" height="20" rx="2" />
        <path d="M12 18h.01" />
      </svg>
    ),
  },
  {
    title: 'Smart Route Matching',
    description:
      'Find the fastest direct flights or most cost-effective layovers tailored to your departure time and budget.',
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
      </svg>
    ),
  },
  {
    title: 'Lower-Emission Choices',
    description:
      'Spot lower-carbon flight options at checkout to make more mindful choices on every business or leisure trip.',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <path d="M11 20A7 7 0 019.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10zM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </svg>
    ),
  },
];

// Replace with real airline partner logos when available
const PARTNERS: PartnerItem[] = [
  { name: 'SkyLink Airways', tagline: 'Asia-Pacific Hub' },
  { name: 'AeroGlobal', tagline: 'International Alliance' },
  { name: 'Pacific Jet', tagline: 'Regional Express' },
  { name: 'CloudWing Air', tagline: 'Premium Carrier' },
];

const STATS: StatItem[] = [
  {
    value: '500K+',
    label: 'Tickets Issued',
    icon: (
      <svg className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
  },
  {
    value: '250+',
    label: 'Flight Routes',
    icon: (
      <svg className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
      </svg>
    ),
  },
  {
    value: '30+',
    label: 'Partner Airlines',
    icon: (
      <svg className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
      </svg>
    ),
  },
  {
    value: '99%',
    label: 'Customer Satisfaction',
    icon: (
      <svg className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
    ),
  },
];

export const About: React.FC = () => {
  const [isVideoOpen, setIsVideoOpen] = useState<boolean>(false);
  const [showAdBanner, setShowAdBanner] = useState<boolean>(true);

  // Close video popup on Escape key
  useEffect(() => {
    if (!isVideoOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsVideoOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVideoOpen]);

  return (
    <div className="w-full">
      {/* About Banner */}
      <section className="relative mb-12 flex h-[280px] w-full items-center justify-center overflow-hidden bg-[var(--primary)] md:h-[340px]">
        {/* Background Glow */}
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[600px] -translate-x-1/2 rounded-full bg-[#1E563D]/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-60 w-60 rounded-full bg-[#C4A46B]/10 blur-3xl" />

        {/* Concentric Circle Pattern */}
        <div className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full border border-white/[0.06]" />
        <div className="pointer-events-none absolute -left-16 top-1/2 h-56 w-56 -translate-y-1/2 rounded-full border border-white/[0.05]" />
        <div className="pointer-events-none absolute -right-20 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full border border-[#C4A46B]/10" />

        {/* Flight Path SVG */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]"
          viewBox="0 0 1440 340"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <path
            d="M-40 270 C 260 60, 560 280, 920 110 C 1140 10, 1320 90, 1500 50"
            stroke="#C4A46B"
            strokeWidth="1.5"
            strokeDasharray="6 8"
            strokeLinecap="round"
          />
          <circle cx="920" cy="110" r="4" fill="#C4A46B" />
          <circle cx="920" cy="110" r="10" stroke="#C4A46B" strokeWidth="1" opacity="0.5" />
        </svg>

        {/* Banner Title */}
        <div className="relative z-10 px-4 text-center">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.25em] text-[#C4A46B]">
            Fly With Confidence
          </p>
          <h1
            id="banner-title"
            className="text-4xl font-bold tracking-wide text-white md:text-5xl"
          >
            About Us
          </h1>
        </div>

        {/* Breadcrumb */}
        <div className="absolute bottom-0 left-1/2 z-20 -translate-x-1/2">
          <div className="relative flex items-center justify-center rounded-t-[36px] bg-[#F7F4EC] px-10 pb-3 pt-4 md:px-14">
            <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C4A46B]" />
            <nav className="flex items-center gap-2 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.15em] text-[#0E2D1F]">
              <a href="/" className="transition hover:text-[#C4A46B]">
                JETLY
              </a>
              <span className="text-gray-400">/</span>
              <span>About</span>
            </nav>
          </div>
        </div>
      </section>

      {/* Journey Overview & Video Section */}
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-12 grid grid-cols-1 items-center gap-8 md:grid-cols-2">
          <div>
            <div className="mb-4 flex items-center">
              <div className="mr-3 h-[2px] w-[60px] bg-accent" />
              <p className="text-sm font-bold tracking-wider text-accent">
                ABOUT OUR PLATFORM
              </p>
            </div>
            <h2 className="text-3xl font-bold leading-tight text-gray-900 md:text-4xl">
              MAKING EVERY FLIGHT EFFORTLESS &amp; RELIABLE
            </h2>
          </div>

          <p className="text-sm leading-relaxed text-gray-500 md:text-base">
            With years of experience in airline reservation and travel technology, we specialize in
            connecting passengers with fast, transparent, and affordable flights. Whether you are
            flying for business or a weekend getaway, our platform simplifies every step from fare
            comparison to instant e-ticket confirmation—backed by dedicated support whenever your
            plans change.
          </p>
        </div>

        {/* Highlights */}
        <div className="mb-14 grid grid-cols-1 gap-8 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => (
            <div key={item.title} className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-primary text-[#C4A46B] shadow-sm">
                {item.icon}
              </div>
              <div>
                <h3 className="mb-1 text-lg font-bold text-gray-900">{item.title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Video Thumbnail */}
        <button
          type="button"
          onClick={() => setIsVideoOpen(true)}
          aria-label="Play introduction video"
          className="group relative flex h-[280px] w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-black shadow-lg sm:h-[380px] md:h-[440px]"
        >
          {/* YouTube Video Thumbnail */}
          <img
            src={YOUTUBE_THUMBNAIL_URL}
            alt="Video preview"
            onError={(e) => {
              if (e.currentTarget.src !== YOUTUBE_THUMBNAIL_FALLBACK) {
                e.currentTarget.src = YOUTUBE_THUMBNAIL_FALLBACK;
              }
            }}
            onLoad={(e) => {
              // Fallback if YouTube returns its 120px placeholder image
              if (
                e.currentTarget.naturalWidth === 120 &&
                e.currentTarget.src !== YOUTUBE_THUMBNAIL_FALLBACK
              ) {
                e.currentTarget.src = YOUTUBE_THUMBNAIL_FALLBACK;
              }
            }}
            className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black/25 transition group-hover:bg-black/15" />

          {/* Play Button */}
          <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-[#C4A46B] text-[#0E2D1F] shadow-xl transition duration-300 group-hover:scale-110">
            <svg className="ml-1 h-8 w-8" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <p className="relative z-10 mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-white drop-shadow">
            Watch Our Aviation Story
          </p>
        </button>

        {/* Video Popup Modal */}
        {isVideoOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={() => setIsVideoOpen(false)}
          >
            <div
              className="relative w-full max-w-4xl overflow-hidden rounded-xl bg-black shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsVideoOpen(false)}
                aria-label="Close video"
                className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <div className="aspect-video w-full">
                <iframe
                  title="Introduction Video"
                  src={YOUTUBE_EMBED_URL}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Our Story Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="mb-4 flex items-center">
              <div className="mr-3 h-[2px] w-[60px] bg-accent" />
              <p className="text-sm font-bold tracking-wider text-accent">
                OUR STORY
              </p>
            </div>
            <h2 className="mb-5 text-3xl font-bold leading-tight text-gray-900 md:text-4xl">
              FROM ONE IDEA TO GLOBAL SKIES
            </h2>
            <p className="mb-4 text-sm leading-relaxed text-gray-500 md:text-base">
              Founded in 2015 by a team of aviation enthusiasts and engineers, our platform started
              with a simple goal: making flight booking faster, clearer, and more reliable for
              every traveler. From a small ticketing desk, we have grown into a trusted reservation
              network.
            </p>
            <p className="mb-8 text-sm leading-relaxed text-gray-500 md:text-base">
              We believe booking a flight should be as effortless as enjoying the journey ahead.
              Transparent fares, instant confirmation, and responsive human support guide every
              feature we build.
            </p>
            <div className="grid grid-cols-2 gap-6 border-t border-gray-200 pt-6">
              <div>
                <h3 className="text-3xl font-bold text-accent">2015</h3>
                <p className="mt-1 text-sm text-gray-500">Year Founded</p>
              </div>
              <div>
                <h3 className="text-3xl font-bold text-accent">30+</h3>
                <p className="mt-1 text-sm text-gray-500">Partner Airlines</p>
              </div>
            </div>
          </div>

          {/* Flight Summary Card */}
          <div className="relative overflow-hidden rounded-2xl bg-[var(--primary)] p-8 text-white shadow-xl md:p-10">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#C4A46B]/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-[#1E563D]/60 blur-2xl" />

            <div className="relative z-10">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#C4A46B]">
                Sample Route Network
              </p>
              <div className="mt-6 flex items-center justify-between border-b border-dashed border-white/20 pb-6">
                <div>
                  <p className="text-3xl font-bold tracking-wider">HAN</p>
                  <p className="mt-1 text-xs text-white/70">Hanoi</p>
                </div>
                <div className="flex flex-1 items-center px-4">
                  <div className="h-[1px] flex-1 border-t border-dashed border-[#C4A46B]/60" />
                  <svg className="mx-3 h-6 w-6 text-[#C4A46B]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
                  </svg>
                  <div className="h-[1px] flex-1 border-t border-dashed border-[#C4A46B]/60" />
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold tracking-wider">HCM</p>
                  <p className="mt-1 text-xs text-white/70">HoChiMinh</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
                <div>
                  <p className="text-xs uppercase tracking-wider text-white/60">Ticket Delivery</p>
                  <p className="mt-1 font-semibold text-white">Instant E-Ticket</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-white/60">Cabin Classes</p>
                  <p className="mt-1 font-semibold text-white">Economy to Business</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-white/60">Fare Transparency</p>
                  <p className="mt-1 font-semibold text-white">Taxes Included</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-white/60">Support Desk</p>
                  <p className="mt-1 font-semibold text-[#C4A46B]">Available 24/7</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values Section */}
      <section className="bg-white/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <div className="mb-4 flex items-center justify-center">
              <div className="mr-3 h-[2px] w-[60px] bg-accent" />
              <p className="text-sm font-bold tracking-wider text-accent">
                CORE VALUES
              </p>
            </div>
            <h2 className="mb-3 text-3xl font-bold text-gray-900 md:text-4xl">
              WHAT DRIVES US FORWARD
            </h2>
            <p className="text-sm text-gray-500 md:text-base">
              The principles behind every ticket issued and every journey we support.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {CORE_VALUES.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-gray-200/80 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-[#FAF6EE] text-accent">
                  {item.icon}
                </div>
                <h3 className="mb-3 text-lg font-bold text-gray-900">{item.title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Promo Banner */}
      {showAdBanner && (
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <div className="relative flex flex-col items-center gap-6 overflow-hidden rounded-xl bg-[var(--primary)] p-6 text-white shadow-lg md:flex-row md:p-8">
            <button
              type="button"
              onClick={() => setShowAdBanner(false)}
              aria-label="Close promotion banner"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#C4A46B]/15 text-[#C4A46B] ring-1 ring-[#C4A46B]/30">
              <svg className="h-10 w-10" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
              </svg>
            </div>

            <div className="flex-1 text-center md:text-left">
              <p className="text-lg font-bold text-[#C4A46B]">
                Up to 20% Off Round-Trip Flights!
              </p>
              <p className="mt-1 text-sm text-white/85">
                Book your domestic or international ticket today and enjoy exclusive online fares.
              </p>
            </div>

            <a
              href="/flight-details"
              className="shrink-0 rounded-md bg-[#C4A46B] px-6 py-2.5 text-sm font-semibold text-[#0E2D1F] transition hover:bg-white"
            >
              Book Flight
            </a>
          </div>
        </section>
      )}

      {/* Airline Partners Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <div className="mb-4 flex items-center justify-center">
            <div className="mr-3 h-[2px] w-[60px] bg-accent" />
            <p className="text-sm font-bold tracking-wider text-accent">
              OUR PARTNERS
            </p>
          </div>
          <h2 className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl">
            AIRLINE &amp; TRAVEL PARTNERS
          </h2>
          <p className="text-sm leading-relaxed text-gray-500 md:text-base">
            We collaborate with a trusted network of domestic and international carriers to give
            you wider route coverage, reliable schedules, and competitive seat inventory.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {PARTNERS.map((partner) => (
            <div
              key={partner.name}
              className="flex h-32 flex-col items-center justify-center rounded-xl border border-gray-200/80 bg-white px-4 text-center shadow-sm transition hover:border-[#C4A46B]/60 hover:shadow-md"
            >
              <svg className="mb-2 h-6 w-6 text-accent" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
              </svg>
              <p className="text-sm font-bold tracking-wide text-primary">{partner.name}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-wider text-gray-400">
                {partner.tagline}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Why Choose Us Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <div className="mb-4 flex items-center justify-center">
            <div className="mr-3 h-[2px] w-[60px] bg-accent" />
            <p className="text-sm font-bold tracking-wider text-accent">
              WHY CHOOSE US
            </p>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">
            THE DIFFERENCE WE BRING
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
          {WHY_CHOOSE_US.map((item) => (
            <div key={item.title} className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                {item.icon}
              </div>
              <div>
                <h3 className="mb-1 text-lg font-bold text-gray-900">{item.title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="bg-white/60 py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl">
            Ready to Book Your Next Flight?
          </h2>
          <p className="mb-8 text-base leading-relaxed text-gray-500">
            Join thousands of travelers who rely on us for smooth, transparent air travel. Your
            next destination is just one click away.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="/flight-details"
              className="inline-flex items-center gap-2 rounded-md bg-primary px-7 py-3 text-sm font-semibold text-white transition hover:bg-foreground"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
              </svg>
              Search Flights
            </a>
            <a
              href="tel:+842412345678"
              className="inline-flex items-center gap-2 rounded-md border border-primary px-7 py-3 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z" />
              </svg>
              Call Us Now
            </a>
          </div>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-gray-500">
            <svg className="h-4 w-4 text-accent" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1.06 13.54L7.4 12l1.41-1.41 2.12 2.12 4.24-4.24 1.41 1.41-5.64 5.66z" />
            </svg>
            Free support &bull; Transparent fares &bull; Instant e-ticket
          </p>
        </div>
      </section>

      {/* Stats Banner */}
      <section className="relative overflow-hidden bg-[var(--primary)] py-16 text-white">
        <div className="pointer-events-none absolute -top-20 left-1/2 h-72 w-[600px] -translate-x-1/2 rounded-full bg-[#1E563D]/40 blur-3xl" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="mb-3 text-3xl font-bold md:text-4xl">Thank You for Flying With Us!</h2>
            <p className="text-sm text-white/80 md:text-base">
              Explore global destinations with fast booking and dependable service on every route.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col items-center rounded-xl border border-white/10 bg-white/5 p-6 text-center"
              >
                <div className="text-[#C4A46B]">{stat.icon}</div>
                <h3 className="mt-3 text-3xl font-bold">{stat.value}</h3>
                <p className="mt-1 text-sm text-white/80">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};