import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from 'react';

export type ButtonVariant = 'default' | 'outline' | 'ghost' | 'danger' | 'destructive';

export type ButtonSize = 'sm' | 'default' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  children?: ReactNode;
}

export type ButtonAsChildElementProps = {
  className?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  disabled?: boolean;
  tabIndex?: number;
  'aria-disabled'?: boolean | 'true' | 'false';
  'aria-busy'?: boolean | 'true' | 'false';
  children?: ReactNode;
  [attribute: string]: unknown;
};
