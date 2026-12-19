import React from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Mail, MapPin, Menu, Plane, Shield, User as UserIcon, X } from 'lucide-react';


export const Footer: React.FC = () => {
  return (
    <footer className="relative overflow-hidden bg-[#103A25] text-white border-t-2 border-[#A99B45]">

    {/* Decorative background */}
    <div className="absolute inset-0 pointer-events-none opacity-[0.08]">
    <div className="absolute bottom-0 left-1/3
  w-[35vw] aspect-[2/1]
  rounded-full bg-[#B6A34B]
  blur-[8vw]"
/>    </div>

    <div className="relative max-w-6xl mx-auto px-6 pt-20 pb-8">

      {/* Main Footer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">

        {/* Brand */}
        <div className="lg:col-span-5">
          <Link to="/" className="flex items-center gap-3 group shrink-0 gap-3 mb-6">
            <div className="w-13 h-13 rounded-full bg-[#0E2D1F] flex items-center justify-center text-[#E5C97B] shadow-sm">
                        <Plane className="w-5 h-5 -rotate-12 group-hover:rotate-0 transition-transform duration-200" />
                      </div>

            <div>
              <span className="text-3xl font-bold tracking-tight">
                Jetly
              </span>
              <p className="text-[10px] tracking-[3px] text-[#B6A34B]">
              Airlines Reservation
              </p>
            </div>
          </Link>

          <p className="max-w-sm text-base font-semibold leading-7 text-gray-200">
            Your journey begins with us. Fly smarter,
            travel farther and discover the world with Jetly.
          </p>
        </div>

        {/* Explore */}
        <div className="lg:col-span-2">
          <h3 className="text-base font-bold text-white mb-5">
            Explore
          </h3>

          <ul className="space-y-3 text-sm text-gray-400">
            <li>
              <Link to="/" className="hover:text-[#B6A34B] transition-colors">
                Home
              </Link>
            </li>

            <li>
              <Link to="/gallery" className="hover:text-[#B6A34B] transition-colors">
                Gallery
              </Link>
            </li>

            <li>
              <Link to="/flight-details" className="hover:text-[#B6A34B] transition-colors">
                Flight Detail
              </Link>
            </li>

            <li>
              <Link to="/bookings" className="hover:text-[#B6A34B] transition-colors">
                Booking
              </Link>
            </li>
          </ul>
        </div>

        {/* Links */}
        <div className="lg:col-span-2">
          <h3 className="text-base font-bold text-white mb-5">
            Links
          </h3>

          <ul className="space-y-3 text-sm text-gray-400">
            <li>
              <Link to="/about" className="hover:text-[#B6A34B] transition-colors">
                About
              </Link>
            </li>

            <li>
              <Link to="/contact" className="hover:text-[#B6A34B] transition-colors">
                Contact Us
              </Link>
            </li>

            

            <li>
              <Link to="/faqs" className="hover:text-[#B6A34B] transition-colors">
                FAQs
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact */}
        <div className="lg:col-span-3">
          <h3 className="text-base font-bold text-white mb-5">
            Contact
          </h3>

          <ul className="space-y-4 text-sm text-gray-400">
            <li className="flex items-start gap-3">
              <span className="text-[#B6A34B]">☎</span>
              <span>+84 24 1234 5678</span>
            </li>

            <li className="flex items-start gap-3">
              <span className="text-[#B6A34B]">✉</span>
              <span>concierge@jetly.com</span>
            </li>

            <li className="flex items-start gap-3">
              <span className="text-[#B6A34B]">⌖</span>
              <span>Hanoi, Vietnam</span>
            </li>
          </ul>
        </div>

      </div>

      {/* Bottom Footer */}
      <div className="border-t border-white/10 mt-20 pt-7">

        <div className="flex flex-col md:flex-row items-center justify-between gap-6">

          <p className="text-sm text-gray-400 text-center">
            © 2026 Copyright by Jetly.com. All rights reserved.
          </p>

          {/* Social Media */}
          <div className="flex items-center gap-3">

            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className="w-10 h-10 rounded-full bg-white/5 hover:bg-[#B6A34B] flex items-center justify-center transition-colors"
            >
              f
            </a>

            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="X"
              className="w-10 h-10 rounded-full bg-white/5 hover:bg-[#B6A34B] flex items-center justify-center transition-colors"
            >
              𝕏
            </a>

            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="w-10 h-10 rounded-full bg-white/5 hover:bg-[#B6A34B] flex items-center justify-center transition-colors"
            >
              ◎
            </a>

            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              className="w-10 h-10 rounded-full bg-white/5 hover:bg-[#B6A34B] flex items-center justify-center transition-colors"
            >
              in
            </a>

          </div>

        </div>
      </div>

    </div>
  </footer>
  );
};
