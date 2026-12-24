'use client';

import { useState, useMemo } from 'react';
import { Zap, Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';

export default function SuperadminSecurityPasswordStrengthEvaluator() {
  const [testPassword, setTestPassword] = useState('');
  const [showTestPassword, setShowTestPassword] = useState(false);

  const strengthAnalysis = useMemo(() => {
    const hasUpper = /[A-Z]/.test(testPassword);
    const hasLower = /[a-z]/.test(testPassword);
    const hasNumber = /[0-9]/.test(testPassword);
    const hasSymbol = /[^A-Za-z0-9]/.test(testPassword);
    const isLongEnough = testPassword.length >= 14;

    let score = 0;
    if (testPassword.length >= 8) score += 20;
    if (isLongEnough) score += 25;
    if (hasUpper) score += 15;
    if (hasLower) score += 10;
    if (hasNumber) score += 15;
    if (hasSymbol) score += 15;

    let label = 'Very Weak';
    let color = 'bg-danger';
    let crackTime = '< 1 second';

    if (score >= 90) {
      label = 'Unbreakable / Military Grade';
      color = 'bg-success';
      crackTime = '12 Trillion Years';
    } else if (score >= 70) {
      label = 'Strong';
      color = 'bg-info';
      crackTime = '400,000 Years';
    } else if (score >= 45) {
      label = 'Moderate';
      color = 'bg-warning';
      crackTime = '3 Months';
    } else if (score > 20) {
      label = 'Weak';
      color = 'bg-warning';
      crackTime = '4 Hours';
    }

    return { score, label, color, crackTime, hasUpper, hasLower, hasNumber, hasSymbol, isLongEnough };
  }, [testPassword]);

  return (
    <div className="p-5 sm:p-6 border border-border bg-surface rounded-2xl shadow-sm space-y-4">
      <div className="border-b border-border pb-3">
        <h3 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
          <Zap size={18} className="text-warning-text" aria-hidden="true" />
          <span>Interactive Password Strength &amp; Entropy Simulator</span>
        </h3>
        <p className="text-xs text-text-secondary mt-0.5">
          Test candidate passwords against policy rules and brute-force cracking resistance simulations.
        </p>
      </div>

      <div className="space-y-3 pt-1">
        <div className="relative">
          <input
            id="security-password-strength-test-input"
            name="testPassword"
            maxLength={100}
            type={showTestPassword ? 'text' : 'password'}
            aria-label="Test password strength"
            value={testPassword}
            onChange={(e) => setTestPassword(e.target.value)}
            placeholder="Type a password to test policy compliance & entropy..."
            className="w-full min-h-11 pr-12 pl-4 py-2.5 text-sm rounded-xl bg-input border border-border text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            data-testid="superadmin-password-test-evaluator-input"
          />
          <button
            type="button"
            onClick={() => setShowTestPassword(!showTestPassword)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
            aria-label="Toggle password visibility"
          >
            {showTestPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
          </button>
        </div>

        {testPassword && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="text-text-secondary">Entropy Score: {strengthAnalysis.score}%</span>
              <span className="text-text-primary font-bold">{strengthAnalysis.label}</span>
              <span className="text-success-text font-mono">Crack Time: ~{strengthAnalysis.crackTime}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-card overflow-hidden">
              <div
                role="progressbar"
                aria-label="Password strength score"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.max(0, Math.min(100, Math.round(strengthAnalysis.score)))}
                style={{ width: `${Math.max(0, Math.min(100, Math.round(strengthAnalysis.score)))}%` }}
                className={`h-full motion-safe:transition-all motion-safe:duration-300 ${strengthAnalysis.color}`}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 text-xs">
              <div className={`flex items-center gap-1.5 p-2 rounded-lg border ${strengthAnalysis.isLongEnough ? 'border-success bg-success-bg text-success-text' : 'border-border bg-card text-text-secondary'}`}>
                {strengthAnalysis.isLongEnough ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                <span>14+ Chars</span>
              </div>
              <div className={`flex items-center gap-1.5 p-2 rounded-lg border ${strengthAnalysis.hasUpper ? 'border-success bg-success-bg text-success-text' : 'border-border bg-card text-text-secondary'}`}>
                {strengthAnalysis.hasUpper ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                <span>Uppercase</span>
              </div>
              <div className={`flex items-center gap-1.5 p-2 rounded-lg border ${strengthAnalysis.hasLower ? 'border-success bg-success-bg text-success-text' : 'border-border bg-card text-text-secondary'}`}>
                {strengthAnalysis.hasLower ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                <span>Lowercase</span>
              </div>
              <div className={`flex items-center gap-1.5 p-2 rounded-lg border ${strengthAnalysis.hasNumber ? 'border-success bg-success-bg text-success-text' : 'border-border bg-card text-text-secondary'}`}>
                {strengthAnalysis.hasNumber ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                <span>Numbers</span>
              </div>
              <div className={`flex items-center gap-1.5 p-2 rounded-lg border ${strengthAnalysis.hasSymbol ? 'border-success bg-success-bg text-success-text' : 'border-border bg-card text-text-secondary'}`}>
                {strengthAnalysis.hasSymbol ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                <span>Symbols</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}