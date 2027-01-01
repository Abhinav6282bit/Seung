import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, MapPin, Phone, Mail, LogIn, Home, Award, CalendarClock, UserCircle } from 'lucide-react';
import { AcademyLogo } from '../components/common/Logo';
import { InstallPWAButton, NetworkBanner } from '../components/common/CommonUI';
import { ThemeToggle } from '../context/ThemeContext';
import { useAcademy } from '../context/AcademyContext';
import { useAuth } from '../context/AuthContext';
import { roleDashboardPath } from '../utils/formatters';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/programs', label: 'Programs' },
  { to: '/instructors', label: 'Instructors' },
  { to: '/timetable', label: 'Timetable' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { academy } = useAcademy();
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <NetworkBanner />
      <header className="pt-safe sticky top-0 z-40 border-b border-neutral-800 bg-brand-black/95 backdrop-blur-md select-none">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3.5 lg:px-8">
          <Link to="/" onClick={() => setMenuOpen(false)}><AcademyLogo dark size="sm" /></Link>
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === '/'} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'text-brand-gold' : 'text-neutral-300 hover:text-white'}`}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2.5 lg:flex">
            <ThemeToggle compact />
            <InstallPWAButton compact />
            <Link to={user ? roleDashboardPath(user.role) : '/login'} className="btn-primary py-2 text-sm">
              <LogIn className="h-4 w-4" />{user ? 'Portal' : 'Login'}
            </Link>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle compact />
            <button onClick={() => setMenuOpen((o) => !o)} className="rounded-xl p-2 text-white active:scale-95 hover:bg-neutral-800" aria-label="Toggle menu">
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="border-t border-neutral-800 bg-brand-black px-4 pb-5 pt-3 lg:hidden">
            <nav className="grid grid-cols-2 gap-1.5">
              {NAV_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.to === '/'} onClick={() => setMenuOpen(false)} className={({ isActive }) => `rounded-xl px-3 py-2.5 text-center text-sm font-medium ${isActive ? 'bg-brand-red text-white' : 'bg-white/5 text-neutral-200 hover:bg-neutral-800'}`}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2">
              <InstallPWAButton />
              <Link to={user ? roleDashboardPath(user.role) : '/login'} onClick={() => setMenuOpen(false)} className="btn-primary w-full">
                <LogIn className="h-4 w-4" />{user ? 'Go to Portal' : 'Member Login'}
              </Link>
            </div>
          </div>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-brand-gold/30 bg-brand-black pb-20 text-neutral-300 lg:pb-0">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <AcademyLogo dark />
            <p className="mt-4 text-sm leading-relaxed text-neutral-400">
              Discipline. Strength. Respect. Confidence. Excellence. Structured Taekwondo training for the community of Chullimanoor and Nedumangad.
            </p>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-widest text-brand-gold">Quick Links</h4>
            <ul className="mt-3 space-y-2 text-sm">
              {NAV_LINKS.slice(1).map((l) => (<li key={l.to}><Link to={l.to} className="hover:text-white">{l.label}</Link></li>))}
            </ul>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-widest text-brand-gold">Location</h4>
            <div className="mt-3 space-y-2 text-sm text-neutral-400">
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" /><span>{academy.contactDetails?.addressLine || academy.location}</span></p>
              {academy.contactDetails?.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-brand-red" /><span>{academy.contactDetails.phone}</span></p>}
              {academy.contactDetails?.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0 text-brand-red" /><span>{academy.contactDetails.email}</span></p>}
            </div>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-widest text-brand-gold">Member Portal</h4>
            <p className="mt-3 text-sm text-neutral-400">Authorized administrators, instructors, students, and parents can sign in to access the academy management system.</p>
            <Link to="/login" className="btn-primary mt-4 w-full sm:w-auto">Sign In</Link>
          </div>
        </div>
        <div className="border-t border-neutral-800 px-4 py-4 text-center text-xs text-neutral-500">© {new Date().getFullYear()} {academy.academyName}. All rights reserved.</div>
      </footer>
      {/* Native Mobile Bottom Navigation Bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-neutral-800 bg-[#12161D]/95 backdrop-blur-md select-none lg:hidden">
        <div className="grid grid-cols-5 px-1 py-1.5">
          {[
            { to: '/', label: 'Home', icon: Home, end: true },
            { to: '/programs', label: 'Programs', icon: Award },
            { to: '/timetable', label: 'Schedule', icon: CalendarClock },
            { to: '/contact', label: 'Contact', icon: Phone },
            { to: user ? roleDashboardPath(user.role) : '/login', label: user ? 'Portal' : 'Login', icon: UserCircle },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition active:scale-95 ${
                    isActive ? 'text-brand-gold' : 'text-neutral-400 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`flex h-7 w-11 items-center justify-center rounded-full transition ${isActive ? 'bg-brand-red/20 text-brand-red' : ''}`}>
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="leading-none">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
