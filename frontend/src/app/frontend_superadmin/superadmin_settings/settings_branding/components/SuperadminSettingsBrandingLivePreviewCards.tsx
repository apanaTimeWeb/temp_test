'use client';
/**
 * Responsibility: Render responsive, realistic multi-surface mockups for settings branding preview.
 * Data-Flow: Parent form state -> SuperadminSettingsBrandingLivePreviewCards -> dynamic CSS variable consumption.
 */
import type { FC } from 'react';
import { CreditCard, ShieldCheck, Lock, CheckCircle2 } from 'lucide-react';

interface SuperadminSettingsBrandingLivePreviewCardsProps {
  libraryName: string;
  tagline?: string;
  logoUrl?: string | null;
  activeTab: 'all' | 'sidebar' | 'login' | 'idcard';
  tCopy: (key: string) => string;
}

export const SuperadminSettingsBrandingLivePreviewCards: FC<SuperadminSettingsBrandingLivePreviewCardsProps> = ({
  libraryName,
  tagline,
  logoUrl,
  activeTab,
  tCopy,
}) => {
  const displayTitle = libraryName.trim() || tCopy('COPY.BRANDING_DEFAULT_LIBRARY');
  const displayTagline = tagline?.trim() || tCopy('COPY.YOUR_TAGLINE_HERE');

  const showSidebar = activeTab === 'all' || activeTab === 'sidebar';
  const showLogin = activeTab === 'all' || activeTab === 'login';
  const showIdCard = activeTab === 'all' || activeTab === 'idcard';

  return (
    <div className="w-full space-y-6">
      {/* Mini Sidebar Preview */}
      {showSidebar && (
        <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-card motion-safe:transition-all hover:border-border-focus">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" />
              {tCopy('COPY.SIDEBAR')} Preview
            </span>
            <span className="text-xs font-medium text-text-secondary">Navigation Shell</span>
          </div>
          <div className="w-full max-w-sm rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="p-3.5 flex items-center gap-3 border-b border-border">
              <div className="h-10 w-10 rounded-xl flex items-center justify-center text-xl font-bold sys-preview-icon shrink-0 shadow-card overflow-hidden">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt={displayTitle} className="h-full w-full object-contain p-1" />
                ) : (
                  '📚'
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-text-primary leading-tight truncate">{displayTitle}</p>
                {tagline && <p className="text-xs text-text-secondary leading-tight truncate mt-0.5">{tagline}</p>}
              </div>
            </div>
            <div className="p-2 space-y-1">
              {['Dashboard', 'Students', 'Finance', 'Reports'].map((item, i) => (
                <div
                  key={item}
                  className={`px-3 py-2 rounded-lg text-xs flex items-center justify-between motion-safe:transition-colors ${
                    i === 0
                      ? 'sys-preview-nav-active font-bold shadow-xs'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`h-2 w-2 rounded-full ${i === 0 ? 'sys-preview-dot-active' : 'sys-preview-dot-inactive'}`} />
                    <span>{item}</span>
                  </div>
                  {i === 0 && <span className="text-xs px-1.5 py-0.5 rounded bg-surface text-text-primary font-mono">Live</span>}
                </div>
              ))}
            </div>
            <div className="p-3 bg-surface border-t border-border flex items-center justify-between text-xs text-text-secondary">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                Online
              </span>
              <span className="font-mono text-text-secondary">v2.4 Enterprise</span>
            </div>
          </div>
        </div>
      )}

      {/* Mini Login Preview */}
      {showLogin && (
        <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-card motion-safe:transition-all hover:border-border-focus">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
              <Lock size={13} className="text-purple-text" />
              {tCopy('COPY.LOGIN_PAGE')} Mockup
            </span>
            <span className="text-xs font-medium text-text-secondary">Public Portal</span>
          </div>
          <div className="w-full max-w-sm rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="px-3 py-2 bg-surface border-b border-border flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-danger" />
                <div className="h-2.5 w-2.5 rounded-full bg-warning" />
                <div className="h-2.5 w-2.5 rounded-full bg-success" />
              </div>
              <div className="flex-1 text-center min-w-0">
                <span className="inline-block max-w-full truncate text-xs text-primary-text font-mono bg-card px-3 py-0.5 rounded-full border border-border">
                  https://app.libraryos.com/login
                </span>
              </div>
            </div>

            <div className="p-5 flex flex-col items-center bg-card">
              <div className="h-12 w-12 rounded-2xl flex items-center justify-center text-2xl font-bold sys-preview-icon mb-3 shadow-md overflow-hidden">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt={displayTitle} className="h-full w-full object-contain p-1" />
                ) : (
                  '📚'
                )}
              </div>
              <h4 className="text-sm font-extrabold text-text-primary text-center">{displayTitle}</h4>
              <p className="text-xs text-text-secondary text-center mt-0.5 mb-4 line-clamp-1">{displayTagline}</p>

              <div className="w-full space-y-2.5 mb-4">
                <div className="h-9 rounded-xl bg-input border border-border px-3 flex items-center text-xs text-text-secondary">
                  admin@library.org
                </div>
                <div className="h-9 rounded-xl bg-input border border-border px-3 flex items-center justify-between text-xs text-text-secondary">
                  <span>••••••••••••</span>
                  <Lock size={12} className="text-primary-text" />
                </div>
              </div>

              <div
                className="sys-preview-login-btn w-full py-2.5 rounded-xl font-bold text-xs shadow-md motion-safe:transition-all cursor-pointer text-center"
                role="button"
                tabIndex={0}
              >
                {tCopy('COPY.LOGIN')}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mini ID Card Preview */}
      {showIdCard && (
        <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-card motion-safe:transition-all hover:border-border-focus">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
              <CreditCard size={13} className="text-purple-text" />
              {tCopy('COPY.STUDENT_ID_CARD')} Pass
            </span>
            <span className="text-xs font-medium text-text-secondary">NFC / Barcode PVC</span>
          </div>

          <div className="w-full max-w-sm rounded-2xl border border-border bg-card shadow-card overflow-hidden relative">
            <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-8 h-1.5 rounded-full bg-surface border border-border z-10" />

            <div className="sys-preview-id-header pt-4 pb-3 px-4 flex items-center justify-between relative shadow-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-lg bg-overlay-backdrop flex items-center justify-center text-base shrink-0 shadow-xs overflow-hidden">
                  {logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logoUrl} alt={displayTitle} className="h-full w-full object-contain p-0.5" />
                  ) : (
                    '📚'
                  )}
                </div>
                <div className="min-w-0">
                  <p className="sys-preview-id-title font-black tracking-tight truncate">{displayTitle}</p>
                  <p className="sys-preview-id-subtitle tracking-wider uppercase font-semibold truncate">{tCopy('COPY.STUDENT_IDENTITY_CARD')}</p>
                </div>
              </div>
              <ShieldCheck size={18} className="text-text-primary shrink-0" />
            </div>

            <div className="p-4 flex items-center gap-3.5 bg-card">
              <div className="relative shrink-0">
                <div className="h-16 w-16 rounded-xl bg-surface border-2 border-border flex items-center justify-center text-2xl shadow-inner">
                  👤
                </div>
                <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-success border-2 border-card flex items-center justify-center text-xs text-on-primary font-bold">
                  ✓
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm font-extrabold text-text-primary leading-tight truncate">{tCopy('COPY.SAMPLE_STUDENT')}</p>
                <p className="text-xs font-semibold text-text-secondary">{tCopy('COPY.SAMPLE_ID_SAMPLE_0042_SAMPLE_SHIFT')}</p>
                <div className="inline-flex items-center gap-1.5 mt-1 px-2 py-0.5 rounded-md bg-surface border border-border">
                  <span className="text-xs text-text-secondary">{tCopy('COPY.SAMPLE_VALIDITY_DATE_JUNE_2026')}</span>
                </div>
              </div>
            </div>

            <div className="px-4 py-2.5 bg-surface border-t border-border flex items-center justify-between">
              <div className="flex items-center gap-1 font-mono text-xs text-text-secondary tracking-widest">
                |||||| | |||| || |||||
              </div>
              <span className="text-xs font-bold text-primary-text uppercase tracking-widest flex items-center gap-1">
                <CheckCircle2 size={11} className="text-warning-text" />
                VERIFIED PASS
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
