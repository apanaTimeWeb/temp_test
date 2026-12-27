'use client';

import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface LockerAssignableStudent {
  uuid?: string;
  name: string;
  smartId: string;
  exam: string;
  plan: string;
}

interface ManagerLockersManagementStudentDropdownProps {
  selectedStudent: LockerAssignableStudent | null;
  onSelectStudent: (student: LockerAssignableStudent | null) => void;
  students?: LockerAssignableStudent[];
}

export function ManagerLockersManagementStudentDropdown({
  selectedStudent,
  onSelectStudent,
  students = [],
}: ManagerLockersManagementStudentDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.smartId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.exam.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelect = (student: LockerAssignableStudent) => {
    onSelectStudent(student);
    setSearchTerm('');
    setIsOpen(false);
  };

  const handleClear = () => {
    onSelectStudent(null);
    setSearchTerm('');
    setIsOpen(true);
  };

  return (
    <div className="space-y-2" ref={dropdownRef}>
      <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
        Select Student <span className="text-danger">*</span>
      </label>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
        <input
          id="locker-student-search"
          name="studentSearch"
          maxLength={100}
          type="text"
          value={selectedStudent ? selectedStudent.name : searchTerm}
          onChange={(e) => {
            if (selectedStudent) onSelectStudent(null);
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search student by name, Smart ID, or exam..."
          className="mgr-input !pl-10 !pr-10 text-xs w-full min-h-11 rounded-xl border border-border bg-surface text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
        />

        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {selectedStudent || searchTerm ? (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 text-text-secondary hover:text-text-primary rounded-md cursor-pointer motion-safe:transition-colors"
              title="Clear selection"
            >
              <X size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="p-1 text-text-secondary hover:text-text-primary rounded-md cursor-pointer motion-safe:transition-colors"
            >
              <ChevronDown size={14} className={`motion-safe:transition-transform motion-safe:duration-base ${isOpen ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>

        {isOpen && (
          <div className="absolute z-40 left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-xl border border-border bg-card shadow-2xl p-1.5 space-y-1 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95">
            <div className="px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center justify-between border-b border-border pb-1 mb-1">
              <span>Student Directory</span>
              <span>{filteredStudents.length} Students</span>
            </div>

            {filteredStudents.length === 0 ? (
              <div className="py-4 text-center text-xs text-text-secondary">No matching student found.</div>
            ) : (
              filteredStudents.map((student) => {
                const isSelected = selectedStudent?.smartId === student.smartId;
                return (
                  <div
                    key={student.smartId}
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={0}
                    onClick={() => handleSelect(student)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelect(student);
                      }
                    }}
                    className={`flex items-center justify-between p-2.5 rounded-lg border motion-safe:transition-all cursor-pointer text-left ${
                      isSelected
                        ? 'border-primary bg-primary-subtle ring-1 ring-primary'
                        : 'border-transparent hover:bg-surface-hover hover:border-border'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-primary-subtle text-text-primary flex items-center justify-center font-bold text-xs shrink-0">
                        {student.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-text-primary truncate">{student.name}</p>
                        <p className="text-xs text-text-secondary font-mono truncate">
                          {student.smartId} · {student.exam}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-surface text-text-secondary border border-border">
                        {student.plan}
                      </span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center">
                          <Check size={12} />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {selectedStudent && (
        <div className="p-3 rounded-xl bg-surface border border-primary flex items-center justify-between text-xs motion-safe:animate-in motion-safe:fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-primary-subtle text-text-primary flex items-center justify-center font-bold text-xs">
              {selectedStudent.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-text-primary">{selectedStudent.name}</span>
                <span className="text-xs font-mono font-semibold px-1.5 py-0.5 rounded bg-primary-subtle text-text-primary">
                  {selectedStudent.smartId}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                Target Exam: {selectedStudent.exam} · Plan: {selectedStudent.plan}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="text-xs text-text-secondary hover:text-text-primary underline cursor-pointer"
          >
            Change
          </button>
        </div>
      )}
    </div>
  );
}
