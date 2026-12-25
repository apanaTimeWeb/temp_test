import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SearchableCombobox } from './SearchableCombobox';

describe('SearchableCombobox primitive', () => {
  const sampleOptions = [
    { value: '1', label: 'Option One', subLabel: 'Desc 1' },
    { value: '2', label: 'Option Two', subLabel: 'Desc 2' },
    { value: '3', label: 'Third Choice', subLabel: 'Desc 3' },
  ];

  it('renders with placeholder when no value is selected', () => {
    render(
      <SearchableCombobox
        options={sampleOptions}
        value=""
        onChange={vi.fn()}
        placeholder="Choose something..."
      />
    );
    expect(screen.getByText('Choose something...')).toBeInTheDocument();
  });

  it('opens popover and allows searching options', () => {
    const handleChange = vi.fn();
    render(
      <SearchableCombobox
        options={sampleOptions}
        value=""
        onChange={handleChange}
      />
    );

    const trigger = screen.getByRole('button');
    fireEvent.click(trigger);

    expect(screen.getByPlaceholderText('Type to search...')).toBeInTheDocument();
    expect(screen.getByText('Option One')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText('Type to search...');
    fireEvent.change(searchInput, { target: { value: 'Third' } });

    expect(screen.queryByText('Option One')).not.toBeInTheDocument();
    expect(screen.getByText('Third Choice')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Third Choice'));
    expect(handleChange).toHaveBeenCalledWith('3');
  });

  it('portals popover into document.body so parent stacking contexts do not clip it', () => {
    const { container } = render(
      <div data-testid="card-wrapper">
        <SearchableCombobox options={sampleOptions} value="" onChange={vi.fn()} />
      </div>
    );

    fireEvent.click(screen.getByRole('button'));
    const listbox = screen.getByRole('listbox');
    expect(container.contains(listbox)).toBe(false);
    expect(document.body.contains(listbox)).toBe(true);

    // Clicking inside the portaled search input keeps the listbox open
    fireEvent.mouseDown(screen.getByPlaceholderText('Type to search...'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    // Clicking outside both trigger and portal closes the listbox
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('exposes id, aria-invalid, and invalid border styling on the focusable trigger button', () => {
    render(
      <SearchableCombobox
        id="test-combobox"
        options={sampleOptions}
        value=""
        onChange={vi.fn()}
        aria-invalid={true}
        aria-describedby="test-combobox-error"
      />
    );

    const trigger = screen.getByRole('button');
    expect(trigger).toHaveAttribute('id', 'test-combobox');
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(trigger).toHaveAttribute('aria-describedby', 'test-combobox-error');
    expect(trigger.className).toContain('border-danger');
  });

  it.each(['admin-theme', 'superadmin-theme', 'mgr-theme'])(
    'auto-inherits %s wrapper class inside the document.body portal when portalClassName is omitted',
    (themeClass) => {
      const { container } = render(
        <div className={themeClass}>
          <SearchableCombobox options={sampleOptions} value="" onChange={vi.fn()} />
        </div>
      );

      fireEvent.click(screen.getByRole('button'));
      const listbox = screen.getByRole('listbox');
      const portalThemeWrapper = listbox.closest(`.${themeClass}`);
      expect(container.contains(listbox)).toBe(false);
      expect(portalThemeWrapper).not.toBeNull();
      expect(portalThemeWrapper).not.toBe(container.firstElementChild);
      expect(portalThemeWrapper?.className).toContain('contents');
    }
  );

  it('uses explicit portalClassName instead of auto-inheriting ancestor theme class', () => {
    render(
      <div className="admin-theme">
        <SearchableCombobox
          options={sampleOptions}
          value=""
          onChange={vi.fn()}
          portalClassName="custom-portal-theme"
        />
      </div>
    );

    fireEvent.click(screen.getByRole('button'));
    const listbox = screen.getByRole('listbox');
    expect(listbox.closest('.custom-portal-theme')).not.toBeNull();
    expect(listbox.closest('.admin-theme')).toBeNull();
  });

  it('does not add a portal wrapper when portalClassName is empty or no theme ancestor exists', () => {
    const { unmount } = render(
      <div className="admin-theme">
        <SearchableCombobox
          options={sampleOptions}
          value=""
          onChange={vi.fn()}
          portalClassName=""
        />
      </div>
    );

    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('listbox').closest('.admin-theme')).toBeNull();
    unmount();

    render(<SearchableCombobox options={sampleOptions} value="" onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button'));
    const listbox = screen.getByRole('listbox');
    expect(listbox.parentElement?.parentElement).toBe(document.body);
  });

  it('uses z-40 semantic layer and defined semantic focus/hover/disabled tokens', () => {
    const { rerender } = render(
      <SearchableCombobox options={sampleOptions} value="" onChange={vi.fn()} />
    );

    const trigger = screen.getByRole('button');
    expect(trigger.className).toContain('hover:border-border-input');
    expect(trigger.className).toContain('focus-visible:ring-focus-ring');
    expect(trigger.className).not.toContain('hover:border-border-strong');

    fireEvent.click(trigger);
    const popover = screen.getByRole('presentation');
    expect(popover.className).toContain('z-40');
    expect(popover.className).not.toContain('z-[120]');

    rerender(<SearchableCombobox options={sampleOptions} value="" onChange={vi.fn()} disabled />);
    const disabledTrigger = screen.getByRole('button');
    expect(disabledTrigger.className).toContain('bg-surface-zebra');
    expect(disabledTrigger.className).not.toContain('bg-muted');
  });

  it('supports singularCountLabel and i18n label props without hardcoded noun rules', () => {
    render(
      <SearchableCombobox
        options={[{ value: '1', label: 'Alpha' }]}
        value="1"
        onChange={vi.fn()}
        countLabel="items"
        singularCountLabel="item"
        clearSelectionLabel="Clear pick"
        clearSearchLabel="Reset filter"
        emptyMessage="Nothing matched"
      />
    );

    expect(screen.getByRole('button', { name: 'Clear pick' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Select option...' }));
    expect(screen.getByText('1 item')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText('Type to search...');
    fireEvent.change(searchInput, { target: { value: 'zzz' } });
    expect(screen.getByRole('button', { name: 'Reset filter' })).toBeInTheDocument();
    expect(screen.getByText('Nothing matched')).toBeInTheDocument();
  });

  it('falls back to countLabel when singularCountLabel is omitted', () => {
    render(
      <SearchableCombobox
        options={[{ value: '1', label: 'Single' }]}
        value=""
        onChange={vi.fn()}
        countLabel="students"
      />
    );

    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('1 students')).toBeInTheDocument();
  });
});

