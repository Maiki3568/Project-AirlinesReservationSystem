import React, { useEffect, useMemo, useState } from 'react';

type GalleryCategory = 'all' | 'sky' | 'cabins' | 'aircraft' | 'destinations';
type ItemSpan = 'normal' | 'medium' | 'large';

interface FilterTab {
  key: GalleryCategory;
  label: string;
}

interface GalleryItem {
  id: number;
  src: string;
  alt: string;
  title: string;
  category: Exclude<GalleryCategory, 'all'>;
  categoryLabel: string;
  span: ItemSpan;
}

interface StatItem {
  value: string;
  label: string;
}

const FILTER_TABS: FilterTab[] = [
  { key: 'all', label: 'All' },
  { key: 'sky', label: 'Sky Views' },
  { key: 'cabins', label: 'Cabins' },
  { key: 'aircraft', label: 'Aircraft' },
  { key: 'destinations', label: 'Destinations' },
];

const GALLERY_STATS: StatItem[] = [
  { value: '500+', label: 'High-Resolution Photos' },
  { value: '50+', label: 'Featured Routes' },
  { value: '20+', label: 'Global Hubs' },
];

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 1,
    src: '/assets/ảnh1.jpg',
    alt: 'Aircraft soaring above sunset clouds',
    title: 'Golden Hour Above the Clouds',
    category: 'sky',
    categoryLabel: 'Sky Views',
    span: 'large',
  },
  {
    id: 2,
    src: '/assets/ảnh2.jpg',
    alt: 'Modern aircraft cabin interior',
    title: 'Comfort in Every Seat',
    category: 'cabins',
    categoryLabel: 'Cabins',
    span: 'normal',
  },
  {
    id: 3,
    src: '/assets/ảnh3.jpg',
    alt: 'Commercial jet parked at the terminal',
    title: 'Ready for Departure',
    category: 'aircraft',
    categoryLabel: 'Aircraft',
    span: 'normal',
  },
  {
    id: 4,
    src: '/assets/ảnh4.jpg',
    alt: 'Aerial view of a coastal destination',
    title: 'Scenic Coastal Approach',
    category: 'destinations',
    categoryLabel: 'Destinations',
    span: 'medium',
  },
  {
    id: 5,
    src: '/assets/ảnh5.jpg',
    alt: 'Wing view at high altitude during sunrise',
    title: 'Morning Horizon',
    category: 'sky',
    categoryLabel: 'Sky Views',
    span: 'normal',
  },
  {
    id: 6,
    src: '/assets/ảnh6.jpg',
    alt: 'Business class lounge and seating',
    title: 'Signature Cabin Experience',
    category: 'cabins',
    categoryLabel: 'Cabins',
    span: 'normal',
  },
  {
    id: 7,
    src: '/assets/ảnh7.jpg',
    alt: 'Wide-body aircraft taking off',
    title: 'Built for Long-Haul Journeys',
    category: 'aircraft',
    categoryLabel: 'Aircraft',
    span: 'medium',
  },
  {
    id: 8,
    src: '/assets/ảnh8.jpg',
    alt: 'City skyline viewed from an airplane window',
    title: 'Global City Connections',
    category: 'destinations',
    categoryLabel: 'Destinations',
    span: 'normal',
  },
  {
    id: 9,
    src: '/assets/ảnh9.jpg',
    alt: 'Twilight clouds outside the cabin window',
    title: 'Above the Evening Sky',
    category: 'sky',
    categoryLabel: 'Sky Views',
    span: 'medium',
  },
  {
    id: 10,
    src: '/assets/ảnh10.jpg',
    alt: 'Aircraft soaring above sunset clouds',
    title: 'Above the Evening Sky',
    category: 'cabins',
    categoryLabel: 'Cabins',
    span: 'normal',
  },
 
  {
    id: 11,
    src: '/assets/ảnh11.jpg',
    alt: 'Aerial view of a coastal destination',
    title: 'Morning Horizon',
    category: 'aircraft',
    categoryLabel: 'Aircraft',
    span: 'normal',
  },
  {
    id: 12,
    src: '/assets/ảnh12.jpg',
    alt: 'Business class lounge and seating',
    title: 'Signature Cabin Experience',
    category: 'destinations',
    categoryLabel: 'Destinations',
    span: 'normal',
  },
];

const getSpanClass = (span: ItemSpan): string => {
  if (span === 'large') return 'lg:col-span-2 lg:row-span-2';
  if (span === 'medium') return 'lg:col-span-2';
  return '';
};

export const Gallery: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<GalleryCategory>('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [failedIds, setFailedIds] = useState<Record<number, boolean>>({});

  // Filter gallery items by active category
  const filteredItems = useMemo(() => {
    if (activeFilter === 'all') return GALLERY_ITEMS;
    return GALLERY_ITEMS.filter((item) => item.category === activeFilter);
  }, [activeFilter]);

  const selectedIndex =
    selectedId === null ? -1 : filteredItems.findIndex((item) => item.id === selectedId);
  const selectedItem = selectedIndex >= 0 ? filteredItems[selectedIndex] : null;

  // Handle keyboard navigation and lock scroll while modal is open
  useEffect(() => {
    if (selectedId === null || filteredItems.length === 0) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null);
      } else if (e.key === 'ArrowRight') {
        const nextIndex = (selectedIndex + 1) % filteredItems.length;
        setSelectedId(filteredItems[nextIndex].id);
      } else if (e.key === 'ArrowLeft') {
        const prevIndex = (selectedIndex - 1 + filteredItems.length) % filteredItems.length;
        setSelectedId(filteredItems[prevIndex].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedId, selectedIndex, filteredItems]);

  const handleFilterChange = (category: GalleryCategory) => {
    setActiveFilter(category);
    setSelectedId(null);
  };

  const handleImageError = (id: number) => {
    setFailedIds((prev) => ({ ...prev, [id]: true }));
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (filteredItems.length === 0 || selectedIndex < 0) return;
    const prevIndex = (selectedIndex - 1 + filteredItems.length) % filteredItems.length;
    setSelectedId(filteredItems[prevIndex].id);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (filteredItems.length === 0 || selectedIndex < 0) return;
    const nextIndex = (selectedIndex + 1) % filteredItems.length;
    setSelectedId(filteredItems[nextIndex].id);
  };

  return (
    <div className="w-full">
      {/* Gallery Banner */}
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
            Aviation Moments
          </p>
          <h1
            id="banner-title"
            className="text-4xl font-bold tracking-wide text-white md:text-5xl"
          >
            Gallery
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
              <span>Gallery</span>
            </nav>
          </div>
        </div>
      </section>

      {/* Main Gallery Section */}
      <main className="mx-auto max-w-7xl px-4 py-8 pb-20 sm:px-6 lg:px-8">
        {/* Intro Header */}
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <div className="mb-3 flex items-center justify-center">
            <div className="mr-3 h-[2px] w-[60px] bg-accent" />
            <p className="text-sm font-bold uppercase tracking-wider text-accent">
              Skies &amp; Journeys
            </p>
          </div>
          <h2 className="mb-3 text-3xl font-bold text-gray-900 md:text-4xl">
            EXPLORE THE BEAUTY OF FLIGHT
          </h2>
          <p className="mb-5 text-sm leading-relaxed text-gray-500 md:text-base">
            Step inside our aviation gallery—from glowing horizons above the clouds and modern
            cabin interiors to iconic aircraft connecting major cities across the globe.
          </p>
          <blockquote className="mb-5 border-l-2 border-[#C4A46B] pl-4 text-left text-sm italic text-primary sm:border-l-0 sm:pl-0 sm:text-center md:text-base">
            &ldquo;The sky is not the limit—it is where every unforgettable journey begins.&rdquo;
          </blockquote>
          <p className="text-sm leading-relaxed text-gray-500">
            Curated across 20 international destinations to inspire your next departure.
          </p>
        </div>

        {/* Gallery Stats */}
        <div className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {GALLERY_STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-gray-200/80 bg-white px-6 py-5 text-center shadow-sm"
            >
              <p className="text-3xl font-bold text-primary">{stat.value}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.15em] text-accent">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        {/* Category Filter Tabs */}
        <div
          className="mb-10 flex flex-wrap items-center justify-center gap-3"
          role="tablist"
          aria-label="Gallery categories"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleFilterChange(tab.key)}
                className={`rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition ${
                  isActive
                    ? 'bg-primary text-[#C4A46B] shadow-md'
                    : 'border border-gray-200 bg-white text-gray-700 hover:border-[#C4A46B] hover:text-primary'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Gallery Grid */}
        <div
          id="gallery"
          className="grid auto-rows-[240px] grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-flow-dense lg:grid-cols-3"
        >
          {filteredItems.map((item) => {
            const isFailed = Boolean(failedIds[item.id]);
            const spanClass = activeFilter === 'all' ? getSpanClass(item.span) : '';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                aria-label={`View image: ${item.title}`}
                className={`group relative overflow-hidden rounded-xl bg-[var(--primary)] text-left shadow-sm transition hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#C4A46B] ${spanClass}`}
              >
                {!isFailed ? (
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    onError={() => handleImageError(item.id)}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-white/75">
                    <svg
                      className="mb-2 h-8 w-8 text-[#C4A46B]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <circle cx="8.5" cy="10" r="1.5" />
                      <path d="M21 15l-5-5L5 19" />
                    </svg>
                    <p className="text-xs font-medium">{item.src}</p>
                  </div>
                )}

                {/* Hover Overlay Caption */}
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#0E2D1F]/85 via-[#0E2D1F]/20 to-transparent p-5 opacity-0 transition duration-300 group-hover:opacity-100">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A46B]">
                    {item.categoryLabel}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-white">{item.title}</h3>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Lightbox Modal */}
      {selectedItem && (
        <div
          id="imageModal"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
          onClick={() => setSelectedId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            aria-label="Close image modal"
            className="absolute right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Previous Button */}
          {filteredItems.length > 1 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25 md:left-6"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {/* Next Button */}
          {filteredItems.length > 1 && (
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-4 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25 md:right-6"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {/* Modal Image Content */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] max-w-5xl flex-col items-center"
          >
            {!failedIds[selectedItem.id] ? (
              <img
                src={selectedItem.src}
                alt={selectedItem.alt}
                className="max-h-[80vh] max-w-full rounded-lg object-contain shadow-2xl"
              />
            ) : (
              <div className="flex h-64 w-80 flex-col items-center justify-center rounded-lg bg-[var(--primary)] p-6 text-center text-white">
                <p className="text-sm font-medium">Image not found</p>
                <p className="mt-1 text-xs text-white/70">{selectedItem.src}</p>
              </div>
            )}
            <div className="mt-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C4A46B]">
                {selectedItem.categoryLabel} &bull; {selectedIndex + 1} / {filteredItems.length}
              </p>
              <h3 className="mt-1 text-base font-semibold text-white">{selectedItem.title}</h3>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};