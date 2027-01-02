import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  MultiSelectDropdown,
  splitIndividualFilterTokens,
} from '@/components/ui/select/MultiSelectDropdown';

describe('splitIndividualFilterTokens', () => {
  it('splits combined shift labels into unique individual values without timings', () => {
    expect(
      splitIndividualFilterTokens([
        'Morning Shift + Noon Shift',
        'Noon Shift (10:00–14:00)',
        'Morning Shift, Evening Shift',
        null,
        undefined,
        '',
      ]),
    ).toEqual(['Morning Shift', 'Noon Shift', 'Evening Shift']);
  });
});

describe('MultiSelectDropdown', () => {
  const options = [
    { value: 'Morning Shift', label: 'Morning Shift', subLabel: '06:00–10:00' },
    { value: 'Noon Shift', label: 'Noon Shift', subLabel: '10:00–14:00' },
    { value: 'Evening Shift', label: 'Evening Shift', subLabel: '18:00–22:00' },
  ];

  it('renders placeholder when empty and toggles multiple individual selections', () => {
    const onChange = vi.fn();
    render(
      <MultiSelectDropdown
        options={options}
        values={[]}
        onChange={onChange}
        placeholder="All Shifts"
        aria-label="Filter by shift"
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Filter by shift' });
    expect(trigger).toHaveTextContent('All Shifts');
    fireEvent.click(trigger);

    const listbox = screen.getByRole('listbox', { name: 'Filter by shift' });
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
    fireEvent.click(screen.getByRole('option', { name: /Morning Shift/i }));
    expect(onChange).toHaveBeenCalledWith(['Morning Shift']);
  });

  it('shows count label when multiple options are selected and supports clearing', () => {
    const onChange = vi.fn();
    render(
      <MultiSelectDropdown
        options={options}
        values={['Morning Shift', 'Noon Shift']}
        onChange={onChange}
        placeholder="All Shifts"
        selectedCountLabel={(count) => `${count} shifts selected`}
        aria-label="Filter by shift"
      />,
    );

    expect(screen.getByRole('button', { name: 'Filter by shift' })).toHaveTextContent('2 shifts selected');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenCalledWith([]);
  });
});
