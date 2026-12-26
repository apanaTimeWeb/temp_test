'use client';
// RESPONSIBILITY: Render the manager sidebar search input and collapsed search trigger.

import { Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef } from 'react';

interface ManagerNavigationSidebarSearchProps {
  collapsed: boolean;
  mobileOpen: boolean;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  onToggle: () => void;
}

export function ManagerNavigationSidebarSearch({
  collapsed,
  mobileOpen,
  searchQuery,
  setSearchQuery,
  searchInputRef,
  onToggle,
}: ManagerNavigationSidebarSearchProps) {
  const tManagerUi = useTranslations('manager.manager_navigation.ui');
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Dependency rationale: clear pending sidebar search focus timer on unmount to prevent state/focus leaks.
  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  if (!collapsed || mobileOpen) {
    return (
      <div className="mgr-sidebar-search">
        <div className="mgr-sidebar-search-wrap">
          <Search size={14} className="mgr-sidebar-search-icon" aria-hidden="true" />
          <input
            id="manager-sidebar-search-input"
            name="sidebarSearch"
            maxLength={100}
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setSearchQuery('');
              }
            }}
            placeholder={tManagerUi('search_navigation')}
            aria-label={tManagerUi('search_navigation')}
            data-testid="manager-sidebar-search-input"
            className="mgr-sidebar-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                searchInputRef.current?.focus();
              }}
              className="mgr-sidebar-search-clear focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="manager-sidebar-search-clear"
              aria-label={tManagerUi('clear_search')}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mgr-sidebar-search-collapsed">
      <button
        type="button"
        onClick={() => {
          onToggle();
          if (focusTimerRef.current !== null) {
            clearTimeout(focusTimerRef.current);
          }
          focusTimerRef.current = setTimeout(() => {
            focusTimerRef.current = null;
            searchInputRef.current?.focus();
          }, 150);
        }}
        className="mgr-sidebar-search-collapsed-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        title={tManagerUi('search_navigation')}
        aria-label={tManagerUi('search_navigation')}
        data-testid="manager-sidebar-search-collapsed-toggle"
      >
        <Search size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}

