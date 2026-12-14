'use client';

import { BookOpen } from 'lucide-react';

/** Displays the desktop LibraryOS multi-branch hero brand panel for Sign In. */
export default function PublicAuthSignInHero() {
  return (
    <section className="hidden lg:flex lg:w-7/12 xl:w-1/2 flex-col justify-between p-8 xl:p-12 h-full glass-left relative z-10">
      <div className="flex items-center gap-3">
        <span className="brand-logo-mark" aria-hidden="true">
          <BookOpen size={18} strokeWidth={2.2} className="text-primary-foreground drop-shadow-xs" />
        </span>
        <span className="text-xl font-extrabold tracking-tight text-primary flex items-center">
          <span>Library</span>
          <span className="text-primary font-black ml-0.5">OS</span>
        </span>
      </div>

      <div className="max-w-xl space-y-6 my-auto">
        <div className="inline-flex items-center gap-2 bg-primary-subtle border border-primary/30 text-primary text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-info motion-safe:animate-pulse" />
          Multi-Branch Study Library Management System
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-primary leading-tight">
            One Platform. Every Branch.
            <br />
            <span className="text-primary">Complete Control.</span>
          </h1>

          <p className="text-secondary text-sm xl:text-base leading-relaxed">
            Manage your entire study library operation from one centralized platform. Oversee multiple branches, manage
            student admissions and memberships, organize seats and shifts, track attendance, assign smart lockers, and
            monitor fees, finance and daily operations — all in one place.
          </p>
        </div>

        <div className="pt-1">
          <div className="inline-flex items-center gap-2.5 rounded-xl border border-primary/25 bg-primary-subtle px-4 py-2.5 text-xs font-bold text-primary shadow-sm">
            <span className="auth-hero-orb-glow flex h-2 w-2 rounded-full bg-primary" />
            <span>Designed for Modern Study Libraries &amp; Reading Rooms.</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-secondary pt-3">
        <p>&copy; {new Date().getFullYear()} LibraryOS. All rights reserved.</p>
        <span className="text-xs text-secondary">Multi-Branch Platform</span>
      </div>
    </section>
  );
}
