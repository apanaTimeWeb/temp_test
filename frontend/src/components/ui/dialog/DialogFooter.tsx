import type { ReactNode } from 'react';
import type { DialogFooterProps } from '@/components/ui/dialog/Dialog.types';
  export function DialogFooter({children,className=''}:DialogFooterProps){return <div className={`mt-5 flex justify-end gap-2 ${className}`}>{children}</div>;} export default DialogFooter;


export type { DialogFooterProps };
