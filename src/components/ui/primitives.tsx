import React, { useState } from 'react';
import { X } from 'lucide-react';
import { cn, statusColorClass } from '@/utils/format';
import { BRAND } from '@/config/brand';

/* Official Logo — never distort, recolor, or crop */
export function LeoLogo({ size = 36, className }: { size?: number; className?: string }) {
  const [src, setSrc] = useState<string>(BRAND.logoLocal);
  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg bg-white/95 p-1 shadow-sm',
        className
      )}
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt="Legendary One Logo"
        className="h-full w-full object-contain"
        onError={() => {
          if (src !== BRAND.logoRemote) setSrc(BRAND.logoRemote);
        }}
      />
    </div>
  );
}

/* Attribution footer */
export function LegendaryAttribution({ className }: { className?: string }) {
  return (
    <p className={cn('text-xs text-muted-foreground', className)}>
      Powered by{' '}
      <a
        href={BRAND.website}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold underline decoration-current/40 underline-offset-2 hover:text-primary"
      >
        {BRAND.developer}
      </a>
    </p>
  );
}

/* Button */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<string, string> = {
      primary:
        'bg-primary text-primary-foreground hover:bg-primary-hover font-semibold shadow-sm',
      secondary:
        'bg-secondary text-foreground hover:bg-secondary/80 border border-border',
      outline:
        'bg-transparent text-foreground border border-border hover:bg-secondary',
      ghost: 'bg-transparent text-foreground hover:bg-secondary',
      danger:
        'bg-rose-600 text-white hover:bg-rose-700 font-semibold',
    };
    const sizes: Record<string, string> = {
      sm: 'h-8 px-3 text-xs rounded-btn',
      md: 'h-9 px-4 text-sm rounded-btn',
      lg: 'h-11 px-5 text-sm rounded-btn',
      icon: 'h-9 w-9 rounded-btn p-0',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

/* Card */
export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-card border border-border bg-card text-foreground shadow-sm',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* Input */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-input border border-border bg-background px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

/* Select (native accessible styled) */
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-input border border-border bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

/* Textarea */
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[76px] w-full rounded-input border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

/* Label */
export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  );
}

/* Status Badge */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        statusColorClass(status),
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

/* KPI Card */
export function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'default',
  onClick,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ComponentType<{ className?: string }>;
  accent?: 'default' | 'lime' | 'teal' | 'amber' | 'rose' | 'cyan';
  onClick?: () => void;
}) {
  const accentMap: Record<string, string> = {
    default: 'text-foreground',
    lime: 'text-emerald-700 dark:text-[#C5F563]',
    teal: 'text-teal-700 dark:text-[#38BDA7]',
    amber: 'text-amber-700 dark:text-[#F6BD60]',
    rose: 'text-rose-700 dark:text-[#F87171]',
    cyan: 'text-sky-700 dark:text-[#71C9F4]',
  };
  const iconBgMap: Record<string, string> = {
    default: 'bg-secondary text-foreground',
    lime: 'bg-[#EFF8DA] text-[#315F26] dark:bg-[#C5F563]/15 dark:text-[#C5F563]',
    teal: 'bg-teal-500/10 text-teal-700 dark:text-[#38BDA7]',
    amber: 'bg-amber-500/10 text-amber-700 dark:text-[#F6BD60]',
    rose: 'bg-rose-500/10 text-rose-700 dark:text-[#F87171]',
    cyan: 'bg-sky-500/10 text-sky-700 dark:text-[#71C9F4]',
  };
  return (
    <Card
      className={cn(
        'p-4 transition-colors',
        onClick && 'cursor-pointer hover:border-primary/60'
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground truncate">{label}</p>
          <p className={cn('mt-1.5 text-2xl sm:text-[28px] font-bold tracking-tight tabular-nums leading-none', accentMap[accent])}>
            {value}
          </p>
          {subtext && <p className="mt-1.5 text-[11px] text-muted-foreground truncate">{subtext}</p>}
        </div>
        {Icon && (
          <div className={cn('shrink-0 rounded-lg p-2', iconBgMap[accent])}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
    </Card>
  );
}

/* Page Header */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-foreground leading-tight">
          {title}
        </h1>
        {description && (
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* Empty State */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-border bg-card/50 px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 rounded-full bg-secondary p-3 text-muted-foreground">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description && <p className="mt-1 max-w-md text-xs text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* Accessible Modal */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-card border border-border bg-card shadow-2xl',
          maxWidth
        )}
      >
        <div className="flex items-start justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-foreground">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
