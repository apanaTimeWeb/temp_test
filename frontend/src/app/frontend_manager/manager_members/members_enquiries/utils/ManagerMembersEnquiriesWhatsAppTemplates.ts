export interface ManagerEnquiriesWhatsAppBranchMeta {
  branchId?: string | null;
  branchName?: string | null;
  address?: string | null;
  phone?: string | null;
  workingHours?: string | null;
}

export function getManagerEnquiriesDemoPassMessage(
  enquiry: { name: string; shift?: string; id?: string },
  branch?: ManagerEnquiriesWhatsAppBranchMeta | null,
): string {
  const passId = enquiry.id ? `DEMO-${enquiry.id.slice(-4).toUpperCase()}` : `DEMO-${Date.now().toString().slice(-4)}`;
  const shiftText = enquiry.shift && enquiry.shift !== 'Not specified' ? enquiry.shift : 'Flexible Shift';
  const libName = branch?.branchName?.trim() || 'Our Library';
  const lines = [
    `🎟️ *${libName.toUpperCase()} — 1-DAY FREE TRIAL DEMO PASS*`,
    '',
    `Hello *${enquiry.name}*,`,
    `Thank you for reaching out to ${libName}! We are pleased to offer you a complimentary *1-Day Free Study Pass*.`,
    '',
    `📋 *Pass ID:* ${passId}`,
    `⏰ *Preferred Shift:* ${shiftText}`,
  ];
  const addr = branch?.address?.trim();
  if (addr) lines.push(`🏢 *Address:* ${addr}`);
  const mapsLine = buildMapsLine(branch);
  if (mapsLine) lines.push(mapsLine);
  const timings = branch?.workingHours?.trim();
  if (timings) lines.push(`⏰ *Timings:* ${timings}`);
  const contact = branch?.phone?.trim();
  if (contact) lines.push(`📞 *Desk Contact:* ${contact}`);
  lines.push('', '👉 Simply show this message at our front desk upon arrival to claim your trial desk!');
  return lines.join('\n');
}

export function getManagerEnquiriesLocationMessage(
  enquiry: { name: string },
  branch?: ManagerEnquiriesWhatsAppBranchMeta | null,
): string {
  const libName = branch?.branchName?.trim() || 'Our Library';
  const lines = [
    `📍 *${libName.toUpperCase()} — LOCATION & DIRECTIONS*`,
    '',
    `Hello *${enquiry.name}*,`,
    `Here are the location and contact details for ${libName}:`,
    '',
  ];
  const mapsLine = buildMapsLine(branch);
  if (mapsLine) lines.push(mapsLine);
  const addr = branch?.address?.trim();
  if (addr) lines.push(`🏢 *Address:* ${addr}`);
  const timings = branch?.workingHours?.trim();
  if (timings) lines.push(`⏰ *Timings:* ${timings}`);
  const contact = branch?.phone?.trim();
  if (contact) lines.push(`📞 *Desk Contact:* ${contact}`);
  lines.push('', 'Looking forward to welcoming you! Feel free to visit anytime for a walk-through.');
  return lines.join('\n');
}

export function cleanManagerEnquiriesWhatsAppPhone(phone: string, defaultCountryCode?: string): string {
  let digits = (phone || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length < 7 || digits.length > 15) return '';
  const cc = (defaultCountryCode ?? '').replace(/\D/g, '');
  return digits.length === 10 && cc ? `${cc}${digits}` : digits;
}

function buildMapsLine(branch?: ManagerEnquiriesWhatsAppBranchMeta | null): string | null {
  const addr = branch?.address?.trim();
  if (!addr) return null;
  return `🗺️ *Google Maps:* https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`;
}

/** 1-Click WhatsApp 1-Day Free Trial Demo Pass template using live branch metadata (zero fake defaults). */
export function getManagerEnquiriesDemoPassWhatsAppUrl(
  enquiry: { name: string; phone: string; shift?: string; id?: string },
  branch?: ManagerEnquiriesWhatsAppBranchMeta | null,
): string {
  const phone = cleanManagerEnquiriesWhatsAppPhone(enquiry.phone);
  if (!phone) return '';
  return `https://wa.me/${phone}?text=${encodeURIComponent(getManagerEnquiriesDemoPassMessage(enquiry, branch))}`;
}

/** 1-Click WhatsApp Location & Timings template using live branch metadata (zero fake defaults). */
export function getManagerEnquiriesLocationWhatsAppUrl(
  enquiry: { name: string; phone: string },
  branch?: ManagerEnquiriesWhatsAppBranchMeta | null,
): string {
  const phone = cleanManagerEnquiriesWhatsAppPhone(enquiry.phone);
  if (!phone) return '';
  return `https://wa.me/${phone}?text=${encodeURIComponent(getManagerEnquiriesLocationMessage(enquiry, branch))}`;
}

/** Standard quick inquiry follow-up template. */
export function getManagerEnquiriesGeneralWhatsAppUrl(
  enquiry: { name: string; phone: string },
  branch?: ManagerEnquiriesWhatsAppBranchMeta | null,
): string {
  const phone = cleanManagerEnquiriesWhatsAppPhone(enquiry.phone);
  if (!phone) return '';
  const libName = branch?.branchName?.trim() || 'our library';
  const message = `Hello ${enquiry.name}, thank you for inquiring at ${libName}! How can we assist you with seat booking today?`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
