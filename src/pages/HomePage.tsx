import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Share2,
  GraduationCap,
  Check,
  Globe,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AuthModal } from '../components/AuthModal';
import { StatusText } from '../components/StatusText';
import { REWARD_REFERENCE_TABLE, calculateRewardPoints } from '../lib/constants';
import type { LanguageCode } from '../types';

const HERO_IMG = '/src/assets/images/hero_community_connect_1797615840044.jpg';
const DONOR_IMG = '/src/assets/images/donor_sharing_visual_1797615841825.jpg';
const SEEKER_IMG = '/src/assets/images/seeker_education_visual_1797615840911.jpg';

export function HomePage() {
  const { firebaseUser, operators, appConfig } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <div>
      {/* Hero section — single dominant focal anchor with clean blue/green accents */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-blue-800 mb-4">
                <span>{t.hero.eyebrow}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <div className="inline-flex items-center gap-1 text-slate-600">
                  <Globe className="h-3.5 w-3.5 text-slate-400" />
                  {(['en', 'te', 'hi'] as LanguageCode[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLanguage(code)}
                      className={`px-1.5 py-0.5 rounded transition-colors ${
                        language === code
                          ? 'text-blue-800 font-semibold underline underline-offset-4'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {code === 'en' ? 'EN' : code === 'te' ? 'తెలుగు' : 'हिन्दी'}
                    </button>
                  ))}
                </div>
              </div>

              <h1 className="font-display text-[clamp(2rem,3.6vw,3.25rem)] font-bold leading-[1.1] tracking-tight text-slate-900">
                {t.hero.title}
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-600 max-w-xl">
                {t.hero.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {firebaseUser ? (
                  <Link
                    to="/donate"
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                  >
                    <span>{t.nav.donate}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                  >
                    <span>{t.hero.ctaPrimary}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                <a
                  href="#operator-support"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  {t.hero.ctaSecondary}
                </a>
              </div>

              <p className="mt-6 flex items-start gap-2 text-xs text-slate-500 max-w-lg leading-relaxed">
                <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{t.hero.transparencyNote}</span>
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] lg:min-h-[380px] w-full overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-blue-50 to-emerald-50">
                <img
                  src={HERO_IMG}
                  alt="Indian students and community members collaborating online with smartphones and notebooks"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width key rule strip below hero split */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-6 border-t border-slate-200 pt-8">
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-blue-800">
                {appConfig.pointsPerGb} pts
              </div>
              <div className="mt-1 text-xs text-slate-600">Earned per verified 1 GB transferred</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-emerald-700">
                {appConfig.minRedemptionPoints} pts
              </div>
              <div className="mt-1 text-xs text-slate-600">Minimum personal recharge threshold</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                Dual
              </div>
              <div className="mt-1 text-xs text-slate-600">Explicit consent required from both users</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                3
              </div>
              <div className="mt-1 text-xs text-slate-600">Languages supported (English, Telugu, Hindi)</div>
            </div>
          </div>
        </div>
      </section>

      {/* What is DataBridge + Donor / Seeker visual comparison */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            {t.howItWorks.whatTitle}
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            {t.howItWorks.whatBody}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
          <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="aspect-[4/3] w-full overflow-hidden bg-blue-50">
              <img
                src={DONOR_IMG}
                alt="Verified mobile data donor using smartphone outdoors"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center gap-2 text-blue-800">
                <Share2 className="h-5 w-5" />
                <h3 className="text-lg font-semibold">{t.howItWorks.donorPathTitle}</h3>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                {t.howItWorks.donorPathBody}
              </p>
              <div className="mt-5 pt-4 border-t border-slate-100">
                <Link
                  to="/donate"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900"
                >
                  <span>{t.nav.donate}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </article>

          <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="aspect-[4/3] w-full overflow-hidden bg-emerald-50">
              <img
                src={SEEKER_IMG}
                alt="University student attending an online class on a smartphone"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center gap-2 text-emerald-700">
                <GraduationCap className="h-5 w-5" />
                <h3 className="text-lg font-semibold">{t.howItWorks.seekerPathTitle}</h3>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                {t.howItWorks.seekerPathBody}
              </p>
              <div className="mt-5 pt-4 border-t border-slate-100">
                <Link
                  to="/request"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-900"
                >
                  <span>{t.nav.request}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 8-Step Process */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            {t.howItWorks.stepsTitle}
          </h2>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
            {t.howItWorks.steps.map((step, idx) => (
              <div key={step.title} className="border-t border-slate-200 pt-4">
                <div className="font-mono text-xs font-medium text-blue-700 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </div>
                <h3 className="mt-2 text-base font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits + Reward Formula Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              {t.howItWorks.benefitsTitle}
            </h2>
            <ul className="mt-6 space-y-3.5">
              {t.howItWorks.benefits.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                  <Check className="h-4 w-4 text-emerald-700 shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-900">{t.rewards.formulaTitle}</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {appConfig.pointsPerGb} points per verified 1 GB transferred
                </p>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-5 text-left font-medium">Verified data</th>
                    <th className="py-2.5 px-5 text-right font-medium">Points earned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {REWARD_REFERENCE_TABLE.map((row) => (
                    <tr key={row.label} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-5 font-medium text-slate-800">{row.label}</td>
                      <td className="py-2.5 px-5 text-right font-mono tabular-nums text-emerald-700 font-medium">
                        {calculateRewardPoints(row.mb, appConfig.pointsPerGb)} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Indian Operator Support Matrix */}
      <section id="operator-support" className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              {t.howItWorks.operatorTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {t.howItWorks.operatorSubtitle}
            </p>
          </div>

          <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm min-w-[640px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-5 text-left font-medium">Operator</th>
                  <th className="py-3 px-5 text-left font-medium">Transfer Status</th>
                  <th className="py-3 px-5 text-left font-medium">Integration Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {operators.map((op) => (
                  <tr key={op.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">{op.name}</td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <StatusText status={op.liveTransferSupported ? 'Supported' : op.supportLabel} />
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600 leading-relaxed">
                      {op.transferMethodNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} initialTab="register" />
    </div>
  );
}
