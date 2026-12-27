// RESPONSIBILITY: Safe async clipboard copy and SVG download helpers for settings_branch_info.
// FLOW: BranchInfoPage / WifiModal -> copyTextSafe / downloadSvgElement -> browser APIs + honest toast feedback.

import { toast } from '@/lib/toast';

/** Writes text to clipboard with explicit availability/rejection handling (never fires fake success). */
export async function copyTextSafe(
  text: string,
  messages: {
    unavailable: string;
    failed: string;
    success: string;
    toastId: string;
  },
): Promise<boolean> {
  if (!text) return false;
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    toast.error(messages.unavailable, { id: `${messages.toastId}-error` });
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast.success(messages.success, { id: messages.toastId });
    return true;
  } catch {
    toast.error(messages.failed, { id: `${messages.toastId}-error` });
    return false;
  }
}

/** Downloads an SVG element as a standalone UTF-8 vector file. */
export function downloadSvgElement(
  svg: SVGSVGElement | null,
  filename: string,
  messages: { success: string; error: string },
): void {
  if (!svg) return;
  try {
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svg);
    if (!source.match(/^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)) {
      source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(messages.success, { id: 'wifi-qr-download-success' });
  } catch {
    toast.error(messages.error, { id: 'wifi-qr-download-error' });
  }
}
