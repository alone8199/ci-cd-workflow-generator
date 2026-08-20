import { Boxes, Plus, FileUp, LayoutTemplate, Sparkles, ArrowRight, Clock } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { providerList } from '@/providers';
import { Button } from './ui/primitives';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n';
import type { Workflow } from '@/types';

export function Landing({ onTemplates, onImport }: { onTemplates: () => void; onImport: () => void }) {
  const loadDemo = useStore((s) => s.loadDemo);
  const newWorkflow = useStore((s) => s.newWorkflow);
  const loadWorkflow = useStore((s) => s.loadWorkflow);
  const recent = useStore((s) => s.recent);
  const enterWorkspace = useStore((s) => s.enterWorkspace);
  const { t } = useI18n();

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-5xl px-5 py-10 sm:py-16">
        <div className="flex flex-col items-center text-center">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
            <Boxes size={28} />
          </div>
          <h1 className="bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
            {t('landing.title')}
          </h1>
          <p className="mt-3 max-w-xl text-[15px] text-muted-foreground">{t('landing.subtitle')}</p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            <Button variant="primary" size="md" onClick={() => { enterWorkspace(); loadDemo(); }}>
              <Sparkles size={16} /> {t('landing.create')}
            </Button>
            <Button variant="outline" size="md" onClick={() => { enterWorkspace(); newWorkflow('github'); }}>
              <Plus size={16} /> {t('landing.blank')}
            </Button>
            <Button variant="ghost" size="md" onClick={onTemplates}>
              <LayoutTemplate size={16} /> {t('landing.useTemplate')}
            </Button>
            <Button variant="ghost" size="md" onClick={onImport}>
              <FileUp size={16} /> {t('landing.import')}
            </Button>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-7">
          {providerList.map((p) => (
            <div key={p.meta.id} className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card/50 p-4 text-center">
              <span className={cn('flex h-9 w-12 items-center justify-center rounded-md text-[10px] font-bold text-white', p.meta.badge)}>{p.meta.glyph}</span>
              <span className="text-[12px] font-medium leading-tight">{p.meta.name}</span>
            </div>
          ))}
        </div>

        {recent.length > 0 ? (
          <div className="mt-12">
            <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Clock size={14} /> {t('landing.recent')}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map((r: Workflow) => {
                const p = providerList.find((x) => x.meta.id === r.provider);
                return (
                  <button key={r.id} onClick={() => { enterWorkspace(); loadWorkflow(r); }} className="group flex items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary/50">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-semibold">{r.name}</div>
                      <div className="text-[11px] text-muted-foreground">{p?.meta.name}</div>
                    </div>
                    <ArrowRight size={15} className="text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-12 text-center text-[13px] text-muted-foreground">{t('landing.noRecent')}</div>
        )}

        <div className="mt-14 grid gap-3 sm:grid-cols-3">
          {[
            { t: t('landing.f1t'), d: t('landing.f1d') },
            { t: t('landing.f2t'), d: t('landing.f2d') },
            { t: t('landing.f3t'), d: t('landing.f3d') },
          ].map((f) => (
            <div key={f.t} className="rounded-xl border border-border bg-card/50 p-4">
              <div className="text-[13px] font-semibold">{f.t}</div>
              <p className="mt-1 text-[12px] text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
