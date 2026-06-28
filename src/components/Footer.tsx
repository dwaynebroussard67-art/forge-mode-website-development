import { Link } from 'react-router-dom';
import { Flame, Phone, Mail, MapPin, Clock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-black border-t border-yellow-900/30 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-600 to-red-900 flex items-center justify-center">
                <Flame className="w-7 h-7 text-yellow-300" />
              </div>
              <div>
                <span className="font-bebas text-3xl tracking-widest text-gold-gradient block">
                  FORGE MODE
                </span>
                <p className="text-xs text-gray-600 font-rajdhani tracking-widest -mt-1">INCORPORATED</p>
              </div>
            </div>
            <p className="font-bebas text-2xl text-red-500 tracking-widest mb-4 glow-text-gold">
              "IF THE PRICE IS RIGHT, WE'LL START TONIGHT."
            </p>
            <p className="text-gray-500 text-sm leading-relaxed">
              Tired of AI builders stealing your ideas and locking you behind paywalls?
              Forge Mode builds your website in 24 hours — exactly how you want it,
              online forever, for free.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-rajdhani font-700 text-lg tracking-widest text-yellow-400 uppercase mb-4">
              Navigation
            </h4>
            <ul className="space-y-2">
              {[
                { label: 'Home', to: '/' },
                { label: 'About Us', to: '/about' },
                { label: 'Templates', to: '/templates' },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-gray-400 hover:text-yellow-400 transition-colors font-rajdhani tracking-wide"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-rajdhani font-700 text-lg tracking-widest text-yellow-400 uppercase mb-4">
              Contact
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  href="tel:3372964793"
                  className="flex items-center gap-2 text-gray-400 hover:text-yellow-400 transition-colors font-rajdhani"
                >
                  <Phone className="w-4 h-4 text-yellow-600" />
                  (337) 296-4793
                </a>
              </li>
              <li>
                <a
                  href="mailto:forgemodeincorporated@gmail.com"
                  className="flex items-center gap-2 text-gray-400 hover:text-yellow-400 transition-colors font-rajdhani break-all"
                >
                  <Mail className="w-4 h-4 text-yellow-600" />
                  forgemodeincorporated@gmail.com
                </a>
              </li>
              <li>
                <div className="flex items-center gap-2 text-gray-400 font-rajdhani">
                  <MapPin className="w-4 h-4 text-yellow-600 flex-shrink-0" />
                  Abbeville, Louisiana
                </div>
              </li>
              <li>
                <div className="flex items-center gap-2 text-gray-400 font-rajdhani">
                  <Clock className="w-4 h-4 text-yellow-600 flex-shrink-0" />
                  Available 24/7 — Yes, even 3AM
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="forge-divider mb-6" />

        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-600 text-sm font-rajdhani tracking-wider">
            © {new Date().getFullYear()} Forge Mode Incorporated. All rights reserved.
          </p>
          <p className="text-gray-700 text-xs font-rajdhani tracking-wider">
            Built in Abbeville, Louisiana 🔥 Serving the World
          </p>
        </div>
      </div>
    </footer>
  );
}
