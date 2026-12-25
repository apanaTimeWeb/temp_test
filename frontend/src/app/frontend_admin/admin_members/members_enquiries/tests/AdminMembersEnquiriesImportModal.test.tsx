import AdminMembersEnquiriesImportModal from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesImportModal';
import { AdminMembersEnquiriesImportPreview } from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesImportPreview';
import { fireEvent, render, screen } from '@testing-library/react';
import { toast } from '@/lib/toast';
import { describe, expect, it, vi } from 'vitest';

describe('Import Leads Modal (Enquiries CRM)', () => {
  it('renders modal when open and offers lead template download', () => {
    const onClose = vi.fn();
    const onImport = vi.fn();

    render(
      <AdminMembersEnquiriesImportModal
        isOpen={true}
        onClose={onClose}
        onImport={onImport}
        defaultBranch="Westside Branch"
      />,
    );

    expect(screen.getByText('Import Leads & Enquiries (CSV)')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download Leads CSV Template/i })).toBeTruthy();
    expect(screen.getByText(/Click or drag & drop Leads CSV file here/i)).toBeTruthy();

    fireEvent.click(screen.getByTitle('Close modal'));
    expect(onClose).toHaveBeenCalled();
  });

  it('rejects 0-byte and dangerous double-extension CSV uploads', () => {
    const errorSpy = vi.spyOn(toast, 'error').mockImplementation(() => '');
    const { container } = render(
      <AdminMembersEnquiriesImportModal isOpen={true} onClose={vi.fn()} onImport={vi.fn()} />,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    const emptyFile = new File([], 'empty.csv', { type: 'text/csv' });
    fireEvent.change(input, { target: { files: [emptyFile] } });
    expect(errorSpy).toHaveBeenCalledWith('Selected CSV file is empty (0 bytes).', { id: 'admin-enquiries-import-empty' });

    const phpDoubleExt = new File(['name,phone\nA,9876543210'], 'leads.php.csv', { type: 'text/csv' });
    fireEvent.change(input, { target: { files: [phpDoubleExt] } });
    expect(errorSpy).toHaveBeenCalledWith('Please upload a safe .csv or .txt file.', { id: 'admin-enquiries-import-bad-type' });

    const svgDoubleExt = new File(['name,phone\nA,9876543210'], 'leads.svg.csv', { type: 'text/csv' });
    fireEvent.change(input, { target: { files: [svgDoubleExt] } });
    expect(errorSpy).toHaveBeenCalledTimes(3);
    errorSpy.mockRestore();
  });

  it('caps preview table rendering at 50 rows and displays truncation notice', () => {
    const rows = Array.from({ length: 65 }, (_, i) => ({
      name: `Lead ${i + 1}`,
      phone: `98765432${String(i).padStart(2, '0')}`,
      source: 'Walk-in',
      shift: 'Morning',
      preferredBranch: 'Main',
      notes: '',
      isValid: true,
    }));

    const { container } = render(
      <AdminMembersEnquiriesImportPreview
        fileName="bulk.csv"
        parsedRows={rows}
        validCount={65}
        invalidCount={0}
        onReset={vi.fn()}
      />,
    );

    expect(container.querySelectorAll('tbody tr')).toHaveLength(50);
    expect(screen.getByRole('status').textContent).toContain('Showing first 50 of 65 rows');
  });
});
