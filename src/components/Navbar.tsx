import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Flame, Phone } from 'lucide-react';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location]);

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'About Us', to: '/about' },
    { label: 'Templates', to: '/templates' },
  ];

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 nav-blur ${
        scrolled
          ? 'bg-black/90 border-b border-yellow-800/30 py-2'
          : 'bg-transparent py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-yellow-600 to-red-900 flex items-center justify-center pulse-gold">
                <Flame className="w-6 h-6 text-yellow-300" />
              </div>
            </div>
            <div>
              <span className="font-bebas text-2xl tracking-widest text-gold-gradient">
                FORGE MODE
              </span>
              <p className="text-xs text-gray-500 font-rajdhani tracking-widest -mt-1">INCORPORATED</p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`forge-link font-rajdhani font-600 text-lg tracking-wider transition-colors duration-200 ${
                  location.pathname === link.to
                    ? 'text-yellow-400'
                    : 'text-gray-300 hover:text-yellow-400'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3">
            <a
              href="tel:3372964793"
              className="flex items-center gap-2 text-sm font-rajdhani font-600 text-yellow-400 hover:text-yellow-300 tracking-wider transition-colors"
            >
              <Phone className="w-4 h-4" />
              (337) 296-4793
            </a>
            <Link
              to="/templates"
              className="btn-gold px-5 py-2 rounded-lg text-sm uppercase tracking-widest"
            >
              Start Your Build
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-yellow-400 p-2"
            onClick={() => setOpen(!open)}
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {open && (
          <div className="md:hidden mt-4 pb-4 border-t border-yellow-900/30 pt-4 space-y-3">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`block font-rajdhani font-600 text-xl tracking-wider py-2 ${
                  location.pathname === link.to ? 'text-yellow-400' : 'text-gray-300'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <a
              href="tel:3372964793"
              className="flex items-center gap-2 font-rajdhani font-600 text-yellow-400 text-lg tracking-wider py-2"
            >
              <Phone className="w-4 h-4" />
              (337) 296-4793
            </a>
            <Link
              to="/templates"
              className="btn-gold block text-center px-5 py-3 rounded-lg text-sm uppercase tracking-widest mt-2"
            >
              Start Your Build
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
