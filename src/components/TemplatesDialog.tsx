import { useMemo, useState } from 'react';
import { LayoutTemplate, Search, Trash2, Star } from 'lucide-react';
import { useStore, builtinTemplates } from '@/store/useStore';
import { Modal, Input, Button, IconButton } from './ui/primitives';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n';
import type { Template } from '@/types';

export function TemplatesDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const userTemplates = useStore((s) => s.userTemplates);
  const useTemplate = useStore((s) => s.useTemplate);
  const deleteUserTemplate = useStore((s) => s.deleteUserTemplate);
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string>('all');

  const all: Template[] = useMemo(() => [...builtinTemplates, ...userTemplates], [userTemplates]);
  const categories = useMemo(
    () => ['all', ...Array.from(new Set(all.map((x) => x.category)))],
    [all],
  );
  const filtered = all.filter(
    (x) =>
      (cat === 'all' || x.category === cat) &&
      (!q || x.name.toLowerCase().includes(q.toLowerCase()) || x.description?.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('tpl.title')}
      width="max-w-3xl"
      footer={<Button variant="ghost" onClick={onClose}>{t('common.close')}</Button>}
    >
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('tpl.searchPlaceholder')} className="pl-8" />
        </div>
        <div className="flex flex-wrap gap-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                'rounded-full px-2.5 py-1 text-[12px]',
                cat === c ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-secondary/70',
              )}
            >
              {c === 'all' ? t('tpl.all') : c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {filtered.map((x) => (
          <div key={x.id} className="group rounded-lg border border-border p-3 transition-colors hover:border-primary/50">
            <div className="flex items-start gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                {x.builtin ? <Star size={15} /> : <LayoutTemplate size={15} />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-semibold">{x.name}</span>
                  <span className="chip bg-secondary text-secondary-foreground">{x.provider}</span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[12px] text-muted-foreground">{x.description}</p>
                <span className="mt-1 inline-block text-[10px] uppercase tracking-wide text-muted-foreground/70">{x.category}</span>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <Button size="sm" variant="primary" className="flex-1" onClick={() => { useTemplate(x); onClose(); }}>
                {t('tpl.useTemplate')}
              </Button>
              {!x.builtin && (
                <IconButton className="h-7 w-7" onClick={() => deleteUserTemplate(x.id)} aria-label={t('tpl.deleteTemplate')}>
                  <Trash2 size={13} />
                </IconButton>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full py-8 text-center text-[13px] text-muted-foreground">{t('tpl.noTemplates')}</div>
        )}
      </div>
    </Modal>
  );
}
