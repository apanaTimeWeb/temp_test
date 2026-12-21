'use client';
// RESPONSIBILITY: Render honest camera/QR decoder unavailability panel until an approved decoder contract is wired.

import { CameraOff, QrCode } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function ManagerAttendanceQrCameraPanel() {
  const tManagerUi = useTranslations('manager.manager_qr_scanner.ui');

  return (
    <section className="bg-card border border-border rounded-2xl p-6 shadow-card" aria-labelledby="manager-engagement-qr-unavailable-title">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-bold text-text-primary" id="manager-engagement-qr-unavailable-title">
            {tManagerUi('camera_and_qr_decoding_unavailable')}
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            {tManagerUi('connect_an_approved_camera_qr_decoder_and_verify_the_dec_1aa5be')}
          </p>
        </div>
        <CameraOff size={22} className="text-text-secondary shrink-0" aria-hidden="true" />
      </div>

      <div
        className="relative w-full max-w-sm aspect-square mx-auto mt-4 rounded-2xl overflow-hidden bg-surface border-2 border-border"
        aria-disabled="true"
        data-testid="manager-engagement-qr-camera-unavailable"
      >
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4 text-center">
          <div className="text-text-secondary">
            <QrCode size={40} aria-hidden="true" />
          </div>
          <p className="text-sm text-text-primary font-bold">{tManagerUi('live_scanning_not_connected')}</p>
          <p className="text-xs text-text-secondary">
            {tManagerUi('no_scan_will_be_reported_until_real_decoding_is_availabl_7ccc37')}
          </p>
        </div>
        <div className="absolute top-3.5 left-3.5 w-6 h-6 border-primary border-t-[3px] border-l-[3px] rounded-tl" aria-hidden="true" />
        <div className="absolute top-3.5 right-3.5 w-6 h-6 border-primary border-t-[3px] border-r-[3px] rounded-tr" aria-hidden="true" />
        <div className="absolute bottom-3.5 left-3.5 w-6 h-6 border-primary border-b-[3px] border-l-[3px] rounded-bl" aria-hidden="true" />
        <div className="absolute bottom-3.5 right-3.5 w-6 h-6 border-primary border-b-[3px] border-r-[3px] rounded-br" aria-hidden="true" />
      </div>

      <button
        type="button"
        disabled
        title={tManagerUi('camera_qr_decoding_integration_and_authoritative_student_20eab2')}
        className="w-full mt-4 inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-xl text-xs font-semibold bg-primary text-on-primary cursor-not-allowed opacity-60"
        data-testid="manager-engagement-qr-start-disabled"
      >
        {tManagerUi('start_scanning_unavailable')}
      </button>
    </section>
  );
}
