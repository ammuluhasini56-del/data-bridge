import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Bell,
  MessageSquare,
  Shield,
  LogOut,
  Globe,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AuthModal } from './AuthModal';
import type { LanguageCode } from '../types';

export function Layout({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile, isAdmin, unreadNotifications, signOut } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>('login');

  const isHome = location.pathname === '/';

  const primaryLinks = [
    { to: '/', label: t.nav.home },
    { to: '/donate', label: t.nav.donate },
    { to: '/request', label: t.nav.request },
    { to: '/history', label: t.nav.history },
    { to: '/rewards', label: t.nav.rewards },
  ];

  const openAuth = (tab: 'login' | 'register' = 'login') => {
    setAuthInitialTab(tab);
    setAuthModalOpen(true);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strictly 3-zone single-row top navigation bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {t.brand}
          </Link>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
            {primaryLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 py-1 ${
                    isActive
                      ? 'border-blue-700 text-blue-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-2 shrink-0">
            {firebaseUser ? (
              <Link
                to="/profile"
                className="hidden md:inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                <UserCircle2 className="h-4 w-4 shrink-0" />
                <span className="max-w-[120px] truncate">
                  {profile?.fullName?.split(' ')[0] ||
                    firebaseUser.displayName?.split(' ')[0] ||
                    t.nav.profile}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="hidden md:inline-flex items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.signIn}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
            {primaryLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              {t.nav.profile}
            </NavLink>
            <NavLink
              to="/notifications"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              {t.nav.notifications}
              {unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}
            </NavLink>
            <NavLink
              to="/feedback"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              {t.nav.feedback}
            </NavLink>
            {isAdmin && (
              <NavLink
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-emerald-50 text-emerald-800' : 'text-emerald-700 hover:bg-emerald-50'
                  }`
                }
              >
                {t.nav.admin}
              </NavLink>
            )}

            <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {(['en', 'te', 'hi'] as LanguageCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      language === code ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {code === 'en' ? 'EN' : code === 'te' ? 'తె' : 'हि'}
                  </button>
                ))}
              </div>
              {firebaseUser ? (
                <button
                  type="button"
                  onClick={() => {
                    void signOut();
                    setMobileMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 px-3 py-2"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.nav.signOut}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuth('login')}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white"
                >
                  {t.nav.signIn}
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Secondary utility toolbar inside workspace (keeps top header strictly 3-zone) */}
      {!isHome && (
        <div className="hidden md:block border-b border-slate-200 bg-slate-50">
          <div className="mx-auto flex h-11 max-w-7xl items-center justify-between px-6 lg:px-8 text-xs">
            <div className="flex items-center gap-5 text-slate-600">
              <NavLink
                to="/notifications"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 font-medium hover:text-slate-900 whitespace-nowrap ${
                    isActive ? 'text-blue-700' : ''
                  }`
                }
              >
                <Bell className="h-3.5 w-3.5" />
                <span>
                  {t.nav.notifications}
                  {unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}
                </span>
              </NavLink>
              <NavLink
                to="/feedback"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 font-medium hover:text-slate-900 whitespace-nowrap ${
                    isActive ? 'text-blue-700' : ''
                  }`
                }
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>{t.nav.feedback}</span>
              </NavLink>
              {isAdmin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 font-medium hover:text-emerald-900 whitespace-nowrap ${
                      isActive ? 'text-emerald-800' : 'text-emerald-700'
                    }`
                  }
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>{t.nav.admin}</span>
                </NavLink>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="inline-flex items-center gap-1.5 text-slate-600">
                <Globe className="h-3.5 w-3.5 text-slate-400" />
                <select
                  aria-label="Language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </div>
              {firebaseUser && (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-rose-700 whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{t.nav.signOut}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      {/* Quiet, clean footer with links, language switch, and security statement */}
      <footer className="border-t border-slate-200 bg-white mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="font-display text-lg font-bold text-blue-800">{t.brand}</div>
              <p className="mt-1 text-sm font-medium text-emerald-700">{t.tagline}</p>
              <p className="mt-3 text-xs text-slate-500 max-w-md leading-relaxed">
                {t.hero.transparencyNote}
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900 mb-3">Platform</div>
              <ul className="space-y-2 text-xs text-slate-600">
                <li><Link to="/" className="hover:text-blue-700">{t.nav.home}</Link></li>
                <li><Link to="/donate" className="hover:text-blue-700">{t.nav.donate}</Link></li>
                <li><Link to="/request" className="hover:text-blue-700">{t.nav.request}</Link></li>
                <li><Link to="/rewards" className="hover:text-blue-700">{t.nav.rewards}</Link></li>
              </ul>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900 mb-3">Account & Support</div>
              <ul className="space-y-2 text-xs text-slate-600">
                <li><Link to="/profile" className="hover:text-blue-700">{t.nav.profile}</Link></li>
                <li><Link to="/notifications" className="hover:text-blue-700">{t.nav.notifications}</Link></li>
                <li><Link to="/feedback" className="hover:text-blue-700">{t.nav.feedback}</Link></li>
                {isAdmin && (
                  <li><Link to="/admin" className="text-emerald-700 font-medium hover:text-emerald-900">{t.nav.admin}</Link></li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} DataBridge. Community data-sharing platform designed for India.</p>
            <div className="flex items-center gap-2">
              <Globe className="h-3.5 w-3.5 text-slate-400" />
              {(['en', 'te', 'hi'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`px-2 py-1 rounded text-xs transition-colors ${
                    language === code
                      ? 'bg-blue-50 text-blue-800 font-medium'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {code === 'en' ? 'English' : code === 'te' ? 'తెలుగు' : 'हिन्दी'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialTab={authInitialTab}
      />
    </div>
  );
}
