import { act, fireEvent, render, screen } from '@testing-library/react';
import React, { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormInvalidFocusObserver } from '@/components/FormInvalidFocusObserver';
import { focusFirstInvalidFieldInForm } from '@/lib/formValidationFocus';

describe('formValidationFocus & FormInvalidFocusObserver', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('scrolls to and focuses the first [aria-invalid="true"] control including custom combobox buttons', () => {
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    render(
      <form id="test-form">
        <div className="mgr-form-field">
          <button type="button" id="gender-trigger" role="combobox" aria-controls="gender-listbox" aria-expanded="false" aria-haspopup="listbox" aria-invalid="true">
            Select Gender...
          </button>
          <p id="gender-trigger-error" role="alert">
            Gender is required
          </p>
        </div>
        <div className="mgr-form-field">
          <input id="amount-input" aria-invalid="true" defaultValue="" />
        </div>
        <button type="submit">Submit</button>
      </form>,
    );

    const form = document.getElementById('test-form') as HTMLFormElement;
    const focused = focusFirstInvalidFieldInForm(form);
    const genderTrigger = document.getElementById('gender-trigger');

    expect(focused).toBe(genderTrigger);
    expect(document.activeElement).toBe(genderTrigger);
    expect(scrollSpy).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'center',
      inline: 'nearest',
    });
  });

  it('resolves hidden-input-backed option groups via error container and focuses first interactive option button', () => {
    Element.prototype.scrollIntoView = vi.fn();

    render(
      <form id="shift-form">
        <div className="space-y-2">
          <div className="grid">
            <button type="button" data-testid="first-shift-btn">
              Morning Shift
            </button>
            <button type="button" data-testid="second-shift-btn">
              Evening Shift
            </button>
          </div>
          <input type="hidden" name="shift" value="" />
          <p id="admission-shift-error" className="mgr-error" role="alert">
            Select at least one shift
          </p>
        </div>
        <button type="submit">Save</button>
      </form>,
    );

    const form = document.getElementById('shift-form') as HTMLFormElement;
    const focused = focusFirstInvalidFieldInForm(form);
    const firstShiftBtn = screen.getByTestId('first-shift-btn');

    expect(focused).toBe(firstShiftBtn);
    expect(document.activeElement).toBe(firstShiftBtn);
  });

  it('prefers linked aria-describedby / combobox control over sibling preset helper buttons', () => {
    Element.prototype.scrollIntoView = vi.fn();

    render(
      <form id="payment-form">
        <div className="mgr-form-field">
          <div>
            <label htmlFor="admission-amount">Amount</label>
            <button type="button" data-testid="preset-500-btn">
              500
            </button>
          </div>
          <input
            id="admission-amount"
            aria-describedby="admission-amount-error"
            defaultValue=""
          />
          <p id="admission-amount-error" className="mgr-error" role="alert">
            Amount is required
          </p>
        </div>
      </form>,
    );

    const form = document.getElementById('payment-form') as HTMLFormElement;
    const focused = focusFirstInvalidFieldInForm(form);

    expect(focused).toBe(document.getElementById('admission-amount'));
    expect(document.activeElement).toBe(document.getElementById('admission-amount'));
  });

  it('FormInvalidFocusObserver focuses topmost invalid control after async validation render on submit', () => {
    vi.useFakeTimers();
    Element.prototype.scrollIntoView = vi.fn();

    function SampleAsyncValidationForm() {
      const [hasError, setHasError] = useState(false);
      return (
        <>
          <FormInvalidFocusObserver />
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setHasError(true);
            }}
          >
            <div className="mgr-form-field">
              <button
                type="button"
                id="async-branch-combobox"
                role="combobox"
                aria-controls="async-branch-listbox"
                aria-expanded="false"
                aria-haspopup="listbox"
                aria-invalid={hasError}
              >
                Select Branch
              </button>
              {hasError && (
                <p id="async-branch-combobox-error" role="alert">
                  Branch is required
                </p>
              )}
            </div>
            <button type="submit">Create Manager</button>
          </form>
        </>
      );
    }

    render(<SampleAsyncValidationForm />);
    fireEvent.click(screen.getByRole('button', { name: 'Create Manager' }));

    act(() => {
      vi.advanceTimersByTime(60);
    });

    expect(document.activeElement).toBe(document.getElementById('async-branch-combobox'));
  });
});
