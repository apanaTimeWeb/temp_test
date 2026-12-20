// RESPONSIBILITY: Centralized toast notification wrapper (Rule 10) isolating the sonner transport dependency.
// FLOW: Admin/shared UI hooks & components -> @/lib/toast -> sonner

import { createElement, type ComponentProps } from 'react';
import * as sonner from 'sonner';

export type ToastOptions = Parameters<typeof sonner.toast.info>[1];
export type ToasterProps = ComponentProps<typeof sonner.Toaster>;

export function Toaster(props: ToasterProps) {
  const Component = (sonner as { Toaster?: typeof sonner.Toaster }).Toaster;
  return Component ? createElement(Component, props) : null;
}

export const toast = Object.assign(
  (message: Parameters<typeof sonner.toast>[0], options?: Parameters<typeof sonner.toast>[1]) =>
    sonner.toast(message, options),
  {
    success: (message: Parameters<typeof sonner.toast.success>[0], options?: Parameters<typeof sonner.toast.success>[1]) =>
      sonner.toast.success(message, options),
    error: (message: Parameters<typeof sonner.toast.error>[0], options?: Parameters<typeof sonner.toast.error>[1]) =>
      sonner.toast.error(message, options),
    info: (message: Parameters<typeof sonner.toast.info>[0], options?: Parameters<typeof sonner.toast.info>[1]) =>
      sonner.toast.info(message, options),
    warning: (message: Parameters<typeof sonner.toast.warning>[0], options?: Parameters<typeof sonner.toast.warning>[1]) =>
      sonner.toast.warning(message, options),
    loading: (message: Parameters<typeof sonner.toast.loading>[0], options?: Parameters<typeof sonner.toast.loading>[1]) =>
      sonner.toast.loading(message, options),
    message: (message: Parameters<typeof sonner.toast.message>[0], options?: Parameters<typeof sonner.toast.message>[1]) =>
      sonner.toast.message(message, options),
    custom: (...args: Parameters<typeof sonner.toast.custom>) => sonner.toast.custom(...args),
    promise: (...args: Parameters<typeof sonner.toast.promise>) => sonner.toast.promise(...args),
    dismiss: (toastId?: string | number) => sonner.toast.dismiss(toastId),
  },
);

export function showSuccessToast(message: string, options?: ToastOptions): string | number {
  return toast.success(message, options);
}

export function showErrorToast(message: string, options?: ToastOptions): string | number {
  return toast.error(message, options);
}

export function showInfoToast(message: string, options?: ToastOptions): string | number {
  return toast.info(message, options);
}

export function showWarningToast(message: string, options?: ToastOptions): string | number {
  return toast.warning(message, options);
}
