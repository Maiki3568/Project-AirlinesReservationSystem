import React, { useMemo, useState } from 'react';

interface FAQDetail {
  label: string;
  value: string;
}

interface FAQItem {
  id: number;
  question: string;
  answer: string;
  details?: FAQDetail[];
  keywords: string;
}

interface TipItem {
  title: string;
  description: string;
}

const FAQ_ITEMS: FAQItem[] = [
  {
    id: 1,
    question: 'Are flights suitable for children and infants?',
    answer:
      'Yes, families are welcome on all our partner airlines. Infants under 2 years old can travel on an adult lap at a reduced fare, while children aged 2 to 11 receive dedicated seats and priority family boarding on most flights. Please check airline-specific bassinet availability in advance.',
    keywords: 'children kids infant baby family seat lap stroller boarding',
  },
  {
    id: 2,
    question: 'What is the ticket cancellation and refund policy?',
    answer:
      'Refund eligibility depends on your fare class and how far in advance you cancel. Below is our standard refund schedule for flexible tickets:',
    details: [
      { label: '7+ days before departure:', value: '100% refund (minus airline service fee)' },
      { label: '3–6 days before departure:', value: '70% refund' },
      { label: '24–71 hours before departure:', value: '30% refund' },
      { label: 'Less than 24 hours / No-show:', value: 'Non-refundable' },
    ],
    keywords: 'cancel cancellation refund policy money back ticket fee change',
  },
  {
    id: 3,
    question: 'What happens if my flight is delayed or canceled due to bad weather?',
    answer:
      'Passenger safety always comes first. If severe weather disrupts your flight, we will notify you immediately and assist with free rebooking onto the next available flight or a full refund according to the airline’s disruption policy.',
    keywords: 'weather delay delayed canceled storm reschedule refund disruption',
  },
  {
    id: 4,
    question: 'What documents and essentials should I bring to the airport?',
    answer:
      'Please carry a valid government-issued ID or passport (with at least 6 months of validity for international travel), your e-ticket booking confirmation, and any required destination visas. Keep medications, chargers, and valuables in your carry-on bag.',
    keywords: 'documents passport id visa carry-on baggage luggage bring airport',
  },
  {
    id: 5,
    question: 'Can I travel with a pet on my flight?',
    answer:
      'Many partner airlines accept small cats and dogs in the cabin or as checked baggage, provided they have updated vaccination certificates and an approved travel carrier. Because pet slots per flight are limited, please contact our support team at least 48 hours before departure.',
    keywords: 'pet dog cat animal cabin carrier vaccination travel',
  },
  {
    id: 6,
    question: 'When can I check in online and choose my seat?',
    answer:
      'Online check-in typically opens 24 to 48 hours before scheduled departure depending on the airline. During check-in, you can select your preferred window or aisle seat, confirm baggage allowance, and download your mobile boarding pass to skip counter queues.',
    keywords: 'check-in online boarding pass seat window aisle mobile',
  },
];

const TRAVEL_TIPS: TipItem[] = [
  {
    title: 'Travel Documents',
    description: 'Ensure your passport has at least 6 months validity before international departures.',
  },
  {
    title: 'Arrive Early',
    description: 'Reach the airport 2 hours before domestic flights and 3 hours before international ones.',
  },
  {
    title: 'Pack Smart',
    description: 'Keep chargers, medications, and important documents in your carry-on baggage.',
  },
  {
    title: 'Online Check-In',
    description: 'Check in 24–48 hours early to save time at the counter and reserve preferred seats.',
  },
];

export const FAQs: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openId, setOpenId] = useState<number | null>(1);
  const [avatarError, setAvatarError] = useState<boolean>(false);

  // Filter FAQ items by question, answer, details, or keywords
  const filteredFaqs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return FAQ_ITEMS;

    return FAQ_ITEMS.filter((item) => {
      const detailsText = item.details
        ? item.details.map((d) => `${d.label} ${d.value}`).join(' ')
        : '';
      const searchable = `${item.question} ${item.answer} ${detailsText} ${item.keywords}`.toLowerCase();
      return searchable.includes(query);
    });
  }, [searchQuery]);

  const handleToggle = (id: number) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="w-full">
      {/* FAQ Banner */}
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
            Help Center
          </p>
          <h1
            id="banner-title"
            className="text-4xl font-bold tracking-wide text-white md:text-5xl"
          >
            Frequently Asked Questions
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
              <span>FAQs</span>
            </nav>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* Left Section - Search & FAQ Accordion */}
          <div className="lg:col-span-7">
            <div className="mb-6">
              <div className="mb-3 flex items-center">
                <div className="mr-3 h-[2px] w-[60px] bg-accent" />
                <p className="text-sm font-bold tracking-wider text-accent">
                  COMMON QUESTIONS
                </p>
              </div>
              <h2 className="text-3xl font-bold leading-tight text-gray-900">
                FIND ANSWERS QUICKLY
              </h2>
            </div>

            {/* Search Box */}
            <div className="relative mb-6 flex items-center">
              <svg
                className="pointer-events-none absolute left-4 h-5 w-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search flight questions (e.g., refund, baggage, pets)..."
                aria-label="Search frequently asked questions"
                className="w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-12 pr-10 text-sm text-gray-900 shadow-sm outline-none transition focus:border-[#C4A46B] focus:ring-2 focus:ring-[#C4A46B]/25"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 flex h-7 w-7 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* FAQ Accordion List */}
            {filteredFaqs.length > 0 ? (
              <div className="space-y-3">
                {filteredFaqs.map((item) => {
                  const isOpen = openId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`overflow-hidden rounded-xl border bg-white shadow-sm transition ${
                        isOpen ? 'border-[#C4A46B]/60 shadow-md' : 'border-gray-200/80'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggle(item.id)}
                        aria-expanded={isOpen}
                        aria-controls={`faq-answer-${item.id}`}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#FAF6EE]/60"
                      >
                        <span className="text-sm font-semibold text-gray-900 md:text-base">
                          {item.question}
                        </span>
                        <svg
                          className={`h-5 w-5 shrink-0 text-accent transition-transform duration-300 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </button>

                      {/* Collapsible Answer */}
                      <div
                        id={`faq-answer-${item.id}`}
                        className={`grid transition-all duration-300 ease-in-out ${
                          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="border-t border-gray-100 px-5 py-4 text-sm leading-relaxed text-gray-600">
                            <p>{item.answer}</p>
                            {item.details && (
                              <ul className="mt-3 space-y-1.5 rounded-lg bg-[#FAF6EE] p-4">
                                {item.details.map((detail) => (
                                  <li key={detail.label} className="flex flex-wrap gap-1.5">
                                    <strong className="text-primary">{detail.label}</strong>
                                    <span>{detail.value}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* No Results Message */
              <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center shadow-sm">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FAF6EE] text-accent">
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    viewBox="0 0 24 24"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="M21 21l-4.35-4.35" />
                  </svg>
                </div>
                <h3 className="mb-1 text-lg font-bold text-gray-900">No results found</h3>
                <p className="mb-5 text-sm text-gray-500">
                  Try another keyword or reach out to our flight support team directly.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="rounded-md border border-primary px-5 py-2 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white"
                  >
                    Clear Search
                  </button>
                  <a
                    href="/contact"
                    className="rounded-md bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-foreground"
                  >
                    Contact Us
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Right Section - Support Card */}
          <aside className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-8 text-center shadow-md">
              {/* Support Avatar with Fallback Initials */}
              <div className="mx-auto mb-4 flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-[#FAF6EE] bg-[var(--primary)] shadow-md">
                {!avatarError ? (
                  <img
                    src="/assets/img1/img_author.jpg"
                    alt="Customer Support Specialist"
                    onError={() => setAvatarError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-bold tracking-wider text-[#C4A46B]">
                    MH
                  </span>
                )}
              </div>

              <h3 className="text-xl font-bold text-gray-900">Minh Hieu</h3>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.15em] text-accent">
                Customer Support Specialist
              </p>

              <p className="mt-4 text-sm italic leading-relaxed text-gray-500">
                &ldquo;I&apos;m always ready to help! Send your flight booking questions anytime,
                and our team will respond within 24 hours.&rdquo;
              </p>

              {/* Contact Info */}
              <div className="my-6 space-y-2.5 border-y border-gray-100 py-5 text-sm text-gray-600">
                <p>
                  <strong className="text-primary">Hotline:</strong> +84 24 1234 5678
                </p>
                <p>
                  <strong className="text-primary">Email:</strong> concierge@jetly.com
                </p>
                <p>
                  <strong className="text-primary">Hours:</strong> Mon – Fri, 9:00 AM – 6:00 PM
                </p>
              </div>

              <a
                href="/contact"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-foreground"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                </svg>
                Ask a Question
              </a>
            </div>
          </aside>
        </div>
      </main>

      {/* Quick Travel Tips Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-[var(--primary)] p-8 text-white shadow-lg md:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#C4A46B]/15 blur-3xl" />

          <div className="relative z-10 mb-8 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#C4A46B]/15 text-[#C4A46B] ring-1 ring-[#C4A46B]/30">
              <svg
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
              >
                <path d="M9 18h6M10 22h4M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0018 8 6 6 0 006 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 018.91 14" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#C4A46B]">
                Before You Fly
              </p>
              <h2 className="text-2xl font-bold md:text-3xl">Helpful Travel Tips</h2>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TRAVEL_TIPS.map((tip) => (
              <div
                key={tip.title}
                className="rounded-xl border border-white/10 bg-white/5 p-5 transition hover:border-[#C4A46B]/40 hover:bg-white/10"
              >
                <h3 className="mb-2 text-sm font-bold text-[#C4A46B]">{tip.title}</h3>
                <p className="text-sm leading-relaxed text-white/85">{tip.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};