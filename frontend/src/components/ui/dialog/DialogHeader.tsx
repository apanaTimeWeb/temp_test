import type { ReactNode } from 'react';
import type { DialogHeaderProps } from '@/components/ui/dialog/Dialog.types';
  export function DialogHeader({children,className=''}:DialogHeaderProps){return <div className={`space-y-1 ${className}`}>{children}</div>;} export default DialogHeader;


export type { DialogHeaderProps };
