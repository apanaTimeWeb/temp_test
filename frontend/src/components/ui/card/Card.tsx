import type { HTMLAttributes, ReactNode } from 'react';
import type { CardProps } from '@/components/ui/card/Card.types';


export function Card({ className = '', children, ...props }: CardProps) { return <div className={`rounded-lg border border-border bg-card shadow-card ${className}`} {...props}>{children}</div>; }
export default Card;


export type { CardProps };
