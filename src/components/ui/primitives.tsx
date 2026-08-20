import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

// ---------- Button ----------
type ButtonVariant = 'primary' | 'ghost' | 'outline' | 'danger';
type ButtonSize = 'sm' | 'md';

export function Button({
  variant = 'outline',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  const v =
    variant === 'primary'
      ? 'btn-primary'
      : variant === 'ghost'
        ? 'btn-ghost'
        : variant === 'danger'
          ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
          : 'btn-outline';
  const sz = size === 'sm' ? 'btn-sm' : 'btn-md';
  return <button className={cn('btn', sz, v, className)} {...props} />;
}

export function IconButton({
  className,
  active,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40 disabled:pointer-events-none',
        active && 'bg-secondary text-foreground',
        className,
      )}
      {...props}
    />
  );
}

// ---------- Inputs ----------
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn('input', className)} {...props} />,
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn('input min-h-[80px] py-2 font-mono text-[13px] leading-relaxed', className)} {...props} />
  ),
);
Textarea.displayName = 'Textarea';

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn('input cursor-pointer appearance-none bg-no-repeat pr-8', className)} style={{
      backgroundImage:
        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")",
      backgroundPosition: 'right 8px center',
    }} {...props}>
      {children}
    </select>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Badge({
  children,
  className,
  tone = 'default',
}: {
  children: React.ReactNode;
  className?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}) {
  const tones: Record<string, string> = {
    default: 'bg-secondary text-secondary-foreground',
    success: 'bg-success/15 text-success',
    warning: 'bg-warning/15 text-warning',
    danger: 'bg-destructive/15 text-destructive',
    info: 'bg-primary/15 text-primary',
  };
  return <span className={cn('chip', tones[tone], className)}>{children}</span>;
}

// ---------- Switch ----------
export function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 items-center rounded-full transition-colors',
        checked ? 'bg-primary' : 'bg-input',
      )}
    >
      <span
        className={cn(
          'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-4' : 'translate-x-0.5',
        )}
      />
    </button>
  );
}

// ---------- Tabs ----------
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { id: T; label: React.ReactNode }[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-1 border-b border-border', className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            'relative px-3 py-2 text-[13px] font-medium transition-colors',
            value === t.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {t.label}
          {value === t.id && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />}
        </button>
      ))}
    </div>
  );
}

// ---------- Kbd ----------
export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-[20px] items-center justify-center rounded border border-border bg-secondary px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
      {children}
    </kbd>
  );
}

// ---------- Tooltip ----------
export function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState<'top' | 'bottom' | 'top-right' | 'bottom-right'>('top');
  const wrapRef = useRef<HTMLSpanElement>(null);
  const onEnter = () => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const vw = window.innerWidth || 1200;
    // flip below when the anchor sits near the top edge (tooltip would clip above viewport)
    const nearTop = rect.top < 56;
    // right-align when the anchor sits near the right edge (centered tooltip would clip right)
    const nearRight = rect.right > vw - 90;
    setPos(nearRight ? (nearTop ? 'bottom-right' : 'top-right') : nearTop ? 'bottom' : 'top');
    setShow(true);
  };
  return (
    <span ref={wrapRef} className="relative inline-flex" onMouseEnter={onEnter} onMouseLeave={() => setShow(false)}>
      {children}
      {show && (
        <span
          className={cn(
            'pointer-events-none absolute z-50 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] font-medium text-background shadow-lg animate-fade-in',
            pos.includes('right') ? 'right-0' : 'left-1/2 -translate-x-1/2',
            pos.startsWith('bottom') ? 'top-full mt-1.5' : 'bottom-full mb-1.5',
          )}
        >
          {label}
        </span>
      )}
    </span>
  );
}

// ---------- Modal ----------
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  width = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-[8vh] animate-fade-in" onMouseDown={onClose}>
      <div
        className={cn('panel w-full shadow-2xl animate-scale-in', width)}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          <IconButton onClick={onClose} aria-label="Close">
            <X />
          </IconButton>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-border px-4 py-3">{footer}</div>}
      </div>
    </div>
  );
}

import { X } from 'lucide-react';

// ---------- Popover ----------
export function Popover({ open, onClose, children, anchor, align = 'start' }: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  anchor: React.RefObject<HTMLElement>;
  align?: 'start' | 'end';
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && anchor.current && !anchor.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open, onClose, anchor]);
  if (!open) return null;
  const rect = anchor.current?.getBoundingClientRect();
  return (
    <div
      ref={ref}
      style={{ position: 'fixed', top: (rect?.bottom ?? 0) + 6, left: align === 'end' ? undefined : rect?.left, right: align === 'end' ? window.innerWidth - (rect?.right ?? 0) : undefined, zIndex: 90 }}
      className="panel max-h-[60vh] w-72 overflow-y-auto p-1 shadow-2xl animate-scale-in"
    >
      {children}
    </div>
  );
}
