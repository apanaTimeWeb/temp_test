// RESPONSIBILITY: Renders a compact motion-safe button spinner during sign-in submission.
'use client';

import { Loader2 } from 'lucide-react';

/** Compact spinner displayed inside the sign-in submit button while pending. */
export default function PublicAuthSignInLoader() {
  return (
    <Loader2
      size={18}
      strokeWidth={2}
      className="shrink-0 text-on-primary motion-safe:animate-spin motion-reduce:hidden"
      aria-hidden="true"
    />
  );
}
