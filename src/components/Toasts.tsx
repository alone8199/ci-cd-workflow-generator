import { CheckCircle2, XCircle, Info, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';

export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[200] flex w-80 flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-border bg-card p-3 shadow-lg animate-slide-in">
          <span className="mt-0.5">
            {t.variant === 'success' ? <CheckCircle2 size={16} className="text-success" /> : t.variant === 'error' ? <XCircle size={16} className="text-destructive" /> : <Info size={16} className="text-primary" />}
          </span>
          <div className="flex-1">
            <div className={cn('text-[13px] font-medium', t.variant === 'error' && 'text-destructive')}>{t.title}</div>
            {t.description && <div className="text-[12px] text-muted-foreground">{t.description}</div>}
          </div>
          <button onClick={() => dismiss(t.id)} className="text-muted-foreground hover:text-foreground"><X size={14} /></button>
        </div>
      ))}
    </div>
  );
}
