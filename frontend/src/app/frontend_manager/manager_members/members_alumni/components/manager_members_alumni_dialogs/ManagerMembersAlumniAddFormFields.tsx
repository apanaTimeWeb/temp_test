'use client';

import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import { Award, Briefcase, Calendar, Clock, GraduationCap, Phone, Quote, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

interface AddFormFieldsProps {
  name: string; setName: (v: string) => void;
  phone: string; setPhone: (v: string) => void;
  exam: string; setExam: (v: string) => void;
  designation: string; setDesignation: (v: string) => void;
  currentStatus: MembersAlumniRow['currentStatus']; setCurrentStatus: (v: MembersAlumniRow['currentStatus']) => void;
  duration: string; setDuration: (v: string) => void;
  leftDate: string; setLeftDate: (v: string) => void;
  maxLeftDate?: string;
  testimonial: string; setTestimonial: (v: string) => void;
  validationError?: { field: 'student' | 'name' | 'phone' | 'exam'; message: string } | null;
  onClearValidationError?: (field: 'name' | 'phone' | 'exam') => void;
}

export function ManagerMembersAlumniAddFormFields({
  name, setName, phone, setPhone, exam, setExam, designation, setDesignation,
  currentStatus, setCurrentStatus, duration, setDuration, leftDate, setLeftDate, maxLeftDate, testimonial, setTestimonial,
  validationError, onClearValidationError,
}: AddFormFieldsProps) {
  const tManagerUi = useTranslations('manager.manager_alumni.ui');
  const nameId = useId();
  const nameErrId = useId();
  const phoneId = useId();
  const phoneErrId = useId();
  const examId = useId();
  const examErrId = useId();
  const designationId = useId();
  const statusId = useId();
  const durationId = useId();
  const leftDateId = useId();
  const testimonialId = useId();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
      <div>
        <label htmlFor={nameId} className="font-semibold text-text-primary block mb-1">{tManagerUi('field_full_name_label')}</label>
        <div className="mgr-input-icon-wrap relative">
          <User size={16} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
          <input
            id={nameId}
            name="name"
            type="text"
            required
            maxLength={120}
            aria-invalid={validationError?.field === 'name'}
            aria-describedby={validationError?.field === 'name' ? nameErrId : undefined}
            className={`mgr-input mgr-input-with-icon !pl-10 text-xs w-full min-h-11${validationError?.field === 'name' ? ' mgr-input-error' : ''}`}
            placeholder={tManagerUi('field_full_name_placeholder')}
            value={name}
            onChange={(e) => { setName(e.target.value.slice(0, 120)); onClearValidationError?.('name'); }}
          />
        </div>
        {validationError?.field === 'name' && <p id={nameErrId} role="alert" className="text-danger-text text-xs mt-1">{validationError.message}</p>}
      </div>

      <div>
        <label htmlFor={phoneId} className="font-semibold text-text-primary block mb-1">{tManagerUi('field_phone_label')}</label>
        <div className="mgr-input-icon-wrap relative">
          <Phone size={16} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" aria-hidden="true" />
          <input
            id={phoneId}
            name="phone"
            type="tel"
            inputMode="tel"
            required
            maxLength={16}
            aria-invalid={validationError?.field === 'phone'}
            aria-describedby={validationError?.field === 'phone' ? phoneErrId : undefined}
            className={`mgr-input mgr-input-with-icon !pl-10 text-xs font-mono w-full min-h-11${validationError?.field === 'phone' ? ' mgr-input-error' : ''}`}
            placeholder={tManagerUi('field_phone_placeholder')}
            value={phone}
            onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 15)); onClearValidationError?.('phone'); }}
          />
        </div>
        {validationError?.field === 'phone' && <p id={phoneErrId} role="alert" className="text-danger-text text-xs mt-1">{validationError.message}</p>}
      </div>

      <div className="sm:col-span-2">
        <label htmlFor={examId} className="font-semibold text-text-primary block mb-1">{tManagerUi('field_exam_label')}</label>
        <div className="mgr-input-icon-wrap relative">
          <Award size={16} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-success-text pointer-events-none" aria-hidden="true" />
          <input
            id={examId}
            name="exam"
            type="text"
            required
            maxLength={120}
            aria-invalid={validationError?.field === 'exam'}
            aria-describedby={validationError?.field === 'exam' ? examErrId : undefined}
            className={`mgr-input mgr-input-with-icon !pl-10 text-xs w-full min-h-11${validationError?.field === 'exam' ? ' mgr-input-error' : ''}`}
            placeholder={tManagerUi('field_exam_placeholder')}
            value={exam}
            onChange={(e) => { setExam(e.target.value.slice(0, 120)); onClearValidationError?.('exam'); }}
          />
        </div>
        {validationError?.field === 'exam' && <p id={examErrId} role="alert" className="text-danger-text text-xs mt-1">{validationError.message}</p>}
      </div>

      <div>
        <label htmlFor={designationId} className="font-semibold text-text-primary block mb-1">{tManagerUi('field_designation_label')}</label>
        <div className="mgr-input-icon-wrap relative">
          <Briefcase size={16} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" aria-hidden="true" />
          <input id={designationId} name="designation" type="text" maxLength={160} className="mgr-input mgr-input-with-icon !pl-10 text-xs w-full min-h-11" placeholder={tManagerUi('field_designation_placeholder')} value={designation} onChange={(e) => setDesignation(e.target.value.slice(0, 160))} />
        </div>
      </div>

      <div>
        <label htmlFor={statusId} className="font-semibold text-text-primary block mb-1">{tManagerUi('field_status_label')}</label>
        <div className="mgr-input-icon-wrap relative">
          <GraduationCap size={16} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-warning-text pointer-events-none" aria-hidden="true" />
          <select id={statusId} name="currentStatus" className="mgr-select !pl-10 text-xs w-full min-h-11" value={currentStatus} onChange={(e) => setCurrentStatus(e.target.value as MembersAlumniRow['currentStatus'])}>
            <option value="Cleared Exam">{tManagerUi('status_cleared_exam_option')}</option>
            <option value="Employed">{tManagerUi('status_employed_option')}</option>
            <option value="Higher Studies">{tManagerUi('status_higher_studies_option')}</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor={durationId} className="font-semibold text-text-primary block mb-1">{tManagerUi('field_duration_label')}</label>
        <div className="mgr-input-icon-wrap relative">
          <Clock size={16} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-warning-text pointer-events-none" aria-hidden="true" />
          <input id={durationId} name="duration" type="text" maxLength={64} className="mgr-input mgr-input-with-icon !pl-10 text-xs w-full min-h-11" placeholder={tManagerUi('field_duration_placeholder')} value={duration} onChange={(e) => setDuration(e.target.value.slice(0, 64))} />
        </div>
      </div>

      <div>
        <label htmlFor={leftDateId} className="font-semibold text-text-primary block mb-1">{tManagerUi('field_exit_date_label')}</label>
        <div className="mgr-input-icon-wrap relative">
          <Calendar size={16} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
          <input id={leftDateId} name="leftDate" type="date" max={maxLeftDate} className="mgr-input mgr-input-with-icon !pl-10 text-xs w-full min-h-11" value={leftDate} onChange={(e) => setLeftDate(e.target.value)} />
        </div>
      </div>

      <div className="sm:col-span-2">
        <label htmlFor={testimonialId} className="font-semibold text-text-primary flex items-center gap-1.5 mb-1">
          <Quote size={13} className="text-primary-text shrink-0" aria-hidden="true" />
          <span>{tManagerUi('field_testimonial_label')}</span>
        </label>
        <textarea id={testimonialId} name="testimonial" rows={2} maxLength={1000} className="mgr-input text-xs resize-none w-full p-2.5" placeholder={tManagerUi('field_testimonial_placeholder')} value={testimonial} onChange={(e) => setTestimonial(e.target.value.slice(0, 1000))} />
      </div>
    </div>
  );
}
