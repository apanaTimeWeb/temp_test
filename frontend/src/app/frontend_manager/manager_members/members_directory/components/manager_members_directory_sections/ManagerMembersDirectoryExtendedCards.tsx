'use client';

import { MANAGER_MEMBERS_DIRECTORY_ROUTES } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';
import { Armchair,CalendarCheck,Clock,ExternalLink,GraduationCap,Layers,Lock,Pencil,User } from 'lucide-react';
import Link from 'next/link';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';

interface ManagerMembersDirectoryExtendedCardsProps {
  member: ManagerMembersDirectoryRecord;
  onEdit: () => void;
}

export function ManagerMembersDirectoryExtendedCards({
  member,
  onEdit,
}: ManagerMembersDirectoryExtendedCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 min-w-0 w-full max-w-full">
      {/* Seat & Shift Details */}
      <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3 min-w-0 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between border-b border-border pb-2 gap-2 mb-3">
            <h4 className="font-bold text-primary-text flex items-center gap-2 text-sm truncate">
              <Armchair size={16} className="text-primary-text shrink-0" />
              <span className="truncate">Seat & Shift Allotment</span>
            </h4>
            <button
              type="button"
              onClick={onEdit}
              className="text-xs text-primary-text hover:opacity-80 font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              title="Change Seat, Shift, or Locker"
            >
              <Pencil size={11} />
              <span>Edit</span>
            </button>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center gap-2 min-w-0">
              <span className="text-text-secondary flex items-center gap-1.5 shrink-0"><Armchair size={14} className="text-primary-text" /> Assigned Seat:</span>
              <span className="font-bold text-primary-text bg-primary-subtle border border-primary px-2 py-0.5 rounded text-right truncate">{member.seat || 'Unassigned'}</span>
            </div>
            <div className="flex justify-between items-center gap-2 min-w-0">
              <span className="text-text-secondary flex items-center gap-1.5 shrink-0"><Clock size={14} className="text-warning" /> Shift Timing:</span>
              <span className="font-semibold text-primary-text text-right truncate">{member.shift || 'Not Selected'}</span>
            </div>
            <div className="flex justify-between items-center gap-2 min-w-0">
              <span className="text-text-secondary flex items-center gap-1.5 shrink-0"><Layers size={14} className="text-info" /> Floor:</span>
              <span className="font-medium text-primary-text text-right truncate">{member.floor || 'Unallocated'}</span>
            </div>
            <div className="flex justify-between items-center gap-2 min-w-0">
              <span className="text-text-secondary flex items-center gap-1.5 shrink-0"><Lock size={14} className="text-primary-text" aria-hidden="true" /> Locker:</span>
              <span className="font-medium text-primary-text text-right truncate">{member.locker || 'None'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Attendance & Consistency Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3 min-w-0 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between border-b border-border pb-2 gap-2 mb-3">
            <h4 className="font-bold text-text-primary flex items-center gap-2 text-sm truncate">
              <CalendarCheck size={16} className="text-success-text shrink-0" aria-hidden="true" />
              <span className="truncate">Attendance Register</span>
            </h4>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            Daily attendance logs, monthly summaries, and streaks are tracked in the Attendance module.
          </p>
        </div>
        <div className="pt-2 border-t border-border">
          <Link
            href={MANAGER_MEMBERS_DIRECTORY_ROUTES.attendanceDaily}
            className="min-h-11 text-xs text-primary-text hover:opacity-80 font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:underline"
            title="Open Full Attendance Roll Register"
          >
            <span>Open Attendance Register</span>
            <ExternalLink size={12} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Parent & Guardian Information */}
      <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3 min-w-0 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between border-b border-border pb-2 gap-2 mb-3">
            <h4 className="font-bold text-primary-text flex items-center gap-2 text-sm truncate">
              <User size={16} className="text-info shrink-0" />
              <span className="truncate">Guardian & Family Info</span>
            </h4>
            <button
              type="button"
              onClick={onEdit}
              className="text-xs text-primary-text hover:opacity-80 font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              title="Edit Guardian Details"
            >
              <Pencil size={11} />
              <span>Edit</span>
            </button>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center gap-2 min-w-0">
              <span className="text-text-secondary shrink-0">Parent / Guardian:</span>
              <span className="font-bold text-primary-text text-right truncate" title={member.guardian}>{member.guardian || 'Not Provided'}</span>
            </div>
            <div className="flex justify-between items-center gap-2 min-w-0">
              <span className="text-text-secondary shrink-0">Guardian Contact:</span>
              <span className="font-mono text-primary-text text-right truncate">{member.emergencyContact || 'Not Provided'}</span>
            </div>
            <div className="flex justify-between items-center gap-2 min-w-0">
              <span className="text-text-secondary shrink-0">Gender:</span>
              <span className="font-medium text-primary-text text-right truncate">{member.gender || 'Not Specified'}</span>
            </div>
            <div className="flex justify-between items-center gap-2 min-w-0">
              <span className="text-text-secondary shrink-0">Date of Birth:</span>
              <span className="font-medium text-primary-text text-right truncate">{member.dob || 'Not Provided'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Academic & Goal Preparation */}
      <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3 min-w-0 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between border-b border-border pb-2 gap-2 mb-3">
            <h4 className="font-bold text-primary-text flex items-center gap-2 text-sm truncate">
              <GraduationCap size={16} className="text-success shrink-0" />
              <span className="truncate">Academic & Target Goal</span>
            </h4>
            <button
              type="button"
              onClick={onEdit}
              className="text-xs text-primary-text hover:opacity-80 font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              title="Edit Academic Goal"
            >
              <Pencil size={11} />
              <span>Edit</span>
            </button>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center gap-2 min-w-0">
              <span className="text-text-secondary shrink-0">Target Preparation:</span>
              <span className="font-bold text-success bg-success-bg border border-success px-2 py-0.5 rounded text-right truncate" title={member.preparationFor}>{member.preparationFor || 'General Study'}</span>
            </div>
            <div className="flex justify-between items-center gap-2 min-w-0">
              <span className="text-text-secondary shrink-0">Course / Stream:</span>
              <span className="font-medium text-primary-text text-right truncate" title={member.department}>{member.department || 'General Studies & Research'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

