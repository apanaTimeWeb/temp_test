'use client';
import type { ReactNode } from 'react';
import { useDialog } from '@/components/ui/dialog/Dialog';
import type { DialogTitleProps } from '@/components/ui/dialog/Dialog.types';


export function DialogTitle({ children, className = '' }: DialogTitleProps) {
  const { titleId } = useDialog();
  return <h2 id={titleId} className={`text-section-title font-semibold text-text-primary ${className}`}>{children}</h2>;
}
export default DialogTitle;


export type { DialogTitleProps };
