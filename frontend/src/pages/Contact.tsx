import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  title: string;
  message: string;
}

export const Contact: React.FC = () => {
  const { user } = useAuth();
  const isAuthenticated = Boolean(user);

  const [formData, setFormData] = useState<ContactFormData>({
    name: '',
    email: '',
    phone: '',
    title: '',
    message: '',
  });

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Auto-fill form when user is logged in
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: user.name || prev.name,
        email: user.email || prev.email,
      }));
    }
  }, [user]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors([]);
    setSuccessMessage(null);
    setIsSubmitting(true);

    // Giả lập chờ phản hồi 0.6s cho giống thật
    await new Promise((resolve) => setTimeout(resolve, 600));

    setSuccessMessage(
      'Message sent successfully! We will get back to you shortly.'
    );
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      phone: '',
      title: '',
      message: '',
    });
    setIsSubmitting(false);
  };

  return (
    <div className="w-full">
      {/* Contact Banner */}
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
            24/7 Support
          </p>
          <h1
            id="banner-title"
            className="text-4xl font-bold tracking-wide text-white md:text-5xl"
          >
            Contact Us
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
              <span>Contact Us</span>
            </nav>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto mb-12 max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          {/* Left Section - Contact Form */}
          <div>
            <div className="mb-3 flex items-center">
              <div className="mr-3 h-[2px] w-[60px] bg-accent" />
              <p className="text-sm font-bold tracking-wider text-accent">
                CONTACT
              </p>
            </div>

            <h2 className="mb-4 text-3xl font-bold leading-tight text-gray-900 md:text-4xl">
              CONNECT WITH US
              <br />
              FOR MORE INFORMATION
            </h2>

            <p className="mb-6 text-sm leading-relaxed text-gray-500">
            We are always ready to assist you in finding the best flights and planning your perfect journey. Contact us for personalized advice on flight bookings, ticket prices, and our travel services.
            </p>

            {/* Success Message */}
            {successMessage && (
              <div className="mb-4 rounded-md border border-green-300 bg-green-50 p-4 text-sm text-green-800">
                {successMessage}
              </div>
            )}

            {/* Error Messages */}
            {errors.length > 0 && (
              <div className="mb-4 rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-800">
                <ul className="list-disc space-y-1 pl-5">
                  {errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <input
                  type="text"
                  name="name"
                  placeholder="Name..."
                  value={formData.name}
                  onChange={handleChange}
                  readOnly={isAuthenticated}
                  className={`w-full rounded-md border border-gray-300 px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary ${
                    isAuthenticated ? 'cursor-not-allowed bg-gray-100 text-gray-500' : 'bg-white'
                  }`}
                />
              </div>

              <div>
                <input
                  type="email"
                  name="email"
                  placeholder="Email..."
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary"
                />
              </div>

              <div>
                <input
                  type="text"
                  name="phone"
                  placeholder="Phone number..."
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary"
                />
              </div>

              <div>
                <input
                  type="text"
                  name="title"
                  placeholder="Subject"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary"
                />
              </div>

              <div>
                <textarea
                  name="message"
                  rows={5}
                  placeholder="Message..."
                  value={formData.message}
                  onChange={handleChange}
                  required
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-foreground disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>

          {/* Right Section - Contact Info */}
          <div className="flex flex-col justify-start p-2 md:p-8">
            <h3 className="mb-3 text-xl font-bold text-gray-900">
              Need help? Contact us now!
            </h3>
            <p className="mb-3 text-sm leading-relaxed text-gray-500">
            Our support team is available 24/7 to help you book flights and enjoy a smooth, hassle-free journey            </p>
            <p className="mb-6 text-sm leading-relaxed text-gray-500">
            We are committed to offering you the best flight deals, affordable ticket prices, and convenient travel experiences to destinations around the world.            </p>

            {/* Contact Details */}
            <div className="space-y-5">
              {/* Address */}
              <div className="flex items-start gap-4">
                <div className="mt-0.5 text-accent">
                  <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Address</h4>
                  <p className="text-sm text-gray-500">175 Chua Boc, Dong Da, Hanoi</p>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-start gap-4">
                <div className="mt-0.5 text-accent">
                  <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Email</h4>
                  <p className="text-sm text-gray-500">concierge@jetly.com</p>
                </div>
              </div>

              {/* Phone */}
              <div className="flex items-start gap-4">
                <div className="mt-0.5 text-accent">
                  <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Phone</h4>
                  <p className="text-sm text-gray-500">
                    Landline: (028) 1234 5678 / Mobile: +84 24 1234 5678
                  </p>
                </div>
              </div>
            </div>

            {/* Social Media */}
            <h4 className="mt-8 mb-3 font-bold text-gray-900">
              Follow us on social media
            </h4>
            <div className="flex items-center gap-4">
              <a
                href="#"
                aria-label="Facebook"
                className="text-primary transition hover:text-foreground"
              >
                <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.13 8.44 9.88v-6.99H7.9v-2.89h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.89h-2.34v6.99C18.34 21.13 22 16.99 22 12z" />
                </svg>
              </a>
              <a
                href="#"
                aria-label="Twitter"
                className="text-primary transition hover:text-foreground"
              >
                <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M22.46 6c-.77.35-1.6.58-2.46.69a4.3 4.3 0 001.88-2.38 8.59 8.59 0 01-2.72 1.04 4.28 4.28 0 00-7.29 3.9A12.14 12.14 0 013.15 4.9a4.28 4.28 0 001.32 5.71 4.24 4.24 0 01-1.94-.54v.05a4.28 4.28 0 003.43 4.2 4.3 4.3 0 01-1.93.07 4.28 4.28 0 004 2.97A8.58 8.58 0 012 19.54a12.1 12.1 0 006.56 1.92c7.88 0 12.2-6.53 12.2-12.2 0-.19 0-.37-.01-.56A8.72 8.72 0 0022.46 6z" />
                </svg>
              </a>
              <a
                href="#"
                aria-label="Instagram"
                className="text-primary transition hover:text-foreground"
              >
                <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 01-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 017.8 2zm-.2 2A3.6 3.6 0 004 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 003.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5zM12 7a5 5 0 110 10 5 5 0 010-10zm0 2a3 3 0 100 6 3 3 0 000-6z" />
                </svg>
              </a>
              <a
                href="#"
                aria-label="LinkedIn"
                className="text-primary transition hover:text-foreground"
              >
                <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 3a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14m-.5 15.5v-5.3a3.26 3.26 0 00-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 011.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 001.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 00-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Map Section */}
      <section id="contact" className="w-full px-4 pb-12 sm:px-6 lg:px-8">
        <div className="mx-auto h-[400px] w-full overflow-hidden rounded-lg shadow-md">
          <iframe
            title="Google Map Location"
            src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d1862.3265387915885!2d105.82588489668649!3d21.006539231820625!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1svi!2s!4v1751523636712!5m2!1svi!2s"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </div>
  );
};