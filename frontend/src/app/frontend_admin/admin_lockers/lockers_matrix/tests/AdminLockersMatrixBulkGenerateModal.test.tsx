import { AdminLockersMatrixBulkGenerateModal } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixBulkGenerateModal';
import { ADMIN_LOCKERS_MATRIX_API } from '@/app/frontend_admin/admin_lockers/lockers_matrix/config/admin_lockers_matrix.url_config';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

describe('AdminLockersMatrixBulkGenerateModal', () => {
  it('validates range and submits consecutive locker batch payload to 1:1 bulk endpoint', () => {
    const onGenerate = vi.fn();
    render(
      <AdminLockersMatrixBulkGenerateModal
        isOpen={true}
        onClose={vi.fn()}
        onGenerate={onGenerate}
        branches={[{ id: 'br-1', name: 'Main Branch', code: 'MAIN' }]}
        defaultBranchId="br-1"
        existingLockerCodes={['L-02']}
      />,
    );

    expect(ADMIN_LOCKERS_MATRIX_API.BULK).toBe('/api/v1/admin/seats_shifts_lockers/lockers/bulk');
    fireEvent.change(screen.getByLabelText(/From Number/i), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText(/To Number/i), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: /Generate 4 Lockers/i }));

    expect(onGenerate).toHaveBeenCalledWith({
      branchId: 'br-1',
      prefix: 'L-',
      startNumber: 1,
      endNumber: 5,
      padWidth: 2,
    });
  });

  it('blocks inverted range where end < start', () => {
    const onGenerate = vi.fn();
    render(
      <AdminLockersMatrixBulkGenerateModal
        isOpen={true}
        onClose={vi.fn()}
        onGenerate={onGenerate}
        branches={[{ id: 'br-1', name: 'Main Branch' }]}
        defaultBranchId="br-1"
        existingLockerCodes={[]}
      />,
    );

    fireEvent.change(screen.getByLabelText(/From Number/i), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText(/To Number/i), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: /Generate 0 Lockers/i }));
    // button is disabled when count === 0; also submit directly via form to assert inline error
    fireEvent.submit(screen.getByRole('button', { name: /Generate 0 Lockers/i }).closest('form')!);

    expect(onGenerate).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toMatch(/End number must be greater/i);
  });
});
