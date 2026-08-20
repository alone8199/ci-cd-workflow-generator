import { useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ChevronDown,
  Zap,
  Box,
  Play,
  Package,
  Container,
  Variable,
  KeyRound,
  Archive,
  Database,
  Plus,
  Search,
  Layers,
  Cog,
  FunctionSquare,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { actionsForProvider } from '@/lib/actions';
import { cn } from '@/lib/utils';
import { IconButton } from './ui/primitives';
import { useI18n } from '@/i18n';
import type { TriggerType } from '@/types';

const TRIGGER_TYPES: TriggerType[] = ['push', 'pull_request', 'tag', 'schedule', 'workflow_dispatch', 'release'];

function Section({
  icon: Icon,
  title,
  count,
  defaultOpen = true,
  onAdd,
  addLabel,
  children,
}: {
  icon: LucideIcon;
  title: string;
  count?: number;
  defaultOpen?: boolean;
  onAdd?: () => void;
  addLabel?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border">
      <div className="flex items-center gap-2 px-3 py-2">
        <button onClick={() => setOpen((o) => !o)} className="flex flex-1 items-center gap-2 text-left">
          <Icon size={15} className="text-muted-foreground" />
          <span className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</span>
          {count !== undefined && <span className="text-[11px] text-muted-foreground/70">{count}</span>}
          <ChevronDown size={14} className={cn('ml-auto text-muted-foreground transition-transform', !open && '-rotate-90')} />
        </button>
        {onAdd && (
          <IconButton onClick={onAdd} aria-label={addLabel} className="h-6 w-6">
            <Plus size={13} />
          </IconButton>
        )}
      </div>
      {open && <div className="space-y-1 px-2 pb-2">{children}</div>}
    </div>
  );
}

function PaletteItem({ children, onClick, hint }: { children: ReactNode; onClick: () => void; hint?: string }) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-2 rounded-md border border-transparent px-2 py-1.5 text-left text-[13px] transition-colors hover:border-border hover:bg-secondary"
    >
      <span className="flex-1 truncate">{children}</span>
      {hint && <span className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100">{hint}</span>}
    </button>
  );
}

export function Sidebar({ onManageFunctions }: { onManageFunctions: () => void }) {
  const workflow = useStore((s) => s.workflow);
  const functions = useStore((s) => s.functions);
  const selection = useStore((s) => s.selection);
  const addTrigger = useStore((s) => s.addTrigger);
  const addJob = useStore((s) => s.addJob);
  const addStep = useStore((s) => s.addStep);
  const addVariable = useStore((s) => s.addVariable);
  const addSecret = useStore((s) => s.addSecret);
  const addArtifact = useStore((s) => s.addArtifact);
  const addCache = useStore((s) => s.addCache);
  const updateStep = useStore((s) => s.updateStep);
  const select = useStore((s) => s.select);
  const pushToast = useStore((s) => s.pushToast);
  const { t } = useI18n();

  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();

  const activeJobId =
    (selection.kind === 'job' && workflow.jobs.some((j) => j.id === selection.id) ? selection.id : undefined) ??
    workflow.jobs[0]?.id;

  const addStepToActive = (type: 'run' | 'uses' | 'function' | 'docker') => {
    if (!activeJobId) {
      addJob();
      pushToast({ title: t('sidebar.createdJobFirst'), variant: 'info' });
      return;
    }
    addStep(activeJobId, type);
    const jobName = workflow.jobs.find((j) => j.id === activeJobId)?.name;
    if (jobName) pushToast({ title: t('sidebar.addToJob', { name: jobName }), variant: 'info' });
  };

  const actions = actionsForProvider(workflow.provider).filter(
    (a) => !query || a.ref.toLowerCase().includes(query) || a.description?.toLowerCase().includes(query),
  );

  const fnList = functions.filter((f) => !query || f.name.toLowerCase().includes(query) || f.description?.toLowerCase().includes(query));

  const providerActions = actionsForProvider(workflow.provider);

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-border bg-card/40">
      <div className="p-2">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('sidebar.searchPlaceholder')} className="input h-8 pl-7 text-[13px]" />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <Section icon={Zap} title={t('sidebar.triggers')} count={workflow.triggers.length} onAdd={() => addTrigger()} addLabel={t('sidebar.addTrigger')}>
          {TRIGGER_TYPES.map((type) => (
            <PaletteItem key={type} onClick={() => addTrigger(type)} hint="+">
              {t(`trigger.${type}` as any)}
            </PaletteItem>
          ))}
        </Section>

        <Section icon={Layers} title={t('sidebar.jobs')} count={workflow.jobs.length} onAdd={() => addJob()} addLabel={t('sidebar.addJob')}>
          <PaletteItem onClick={() => addJob()} hint="+">
            <span className="flex items-center gap-2">
              <Box size={14} className="text-primary" /> {t('sidebar.newJob')}
            </span>
          </PaletteItem>
          {workflow.jobs.map((j) => (
            <PaletteItem key={j.id} onClick={() => select('job', j.id)} hint={t('common.edit')}>
              {j.name}
            </PaletteItem>
          ))}
        </Section>

        <Section icon={Play} title={t('sidebar.steps')} defaultOpen={false}>
          <PaletteItem onClick={() => addStepToActive('run')} hint="+">
            <span className="flex items-center gap-2"><Play size={14} className="text-emerald-500" /> {t('sidebar.runScript')}</span>
          </PaletteItem>
          <PaletteItem onClick={() => addStepToActive('uses')} hint="+">
            <span className="flex items-center gap-2"><Package size={14} className="text-sky-500" /> {t('sidebar.useAction')}</span>
          </PaletteItem>
          <PaletteItem onClick={() => addStepToActive('docker')} hint="+">
            <span className="flex items-center gap-2"><Container size={14} className="text-indigo-500" /> {t('sidebar.dockerCommand')}</span>
          </PaletteItem>
          <PaletteItem onClick={() => addStepToActive('function')} hint="+">
            <span className="flex items-center gap-2"><FunctionSquare size={14} className="text-violet-500" /> {t('sidebar.reusableFunction')}</span>
          </PaletteItem>
        </Section>

        <Section icon={Package} title={t('sidebar.actions')} count={providerActions.length} defaultOpen={false}>
          {actions.length === 0 && <div className="px-2 py-1 text-[12px] text-muted-foreground">{t('sidebar.noActions')}</div>}
          {actions.map((a) => (
            <PaletteItem
              key={a.id}
              onClick={() => {
                if (!activeJobId) {
                  addJob();
                  pushToast({ title: t('sidebar.createdJobFirst'), variant: 'info' });
                  return;
                }
                addStep(activeJobId, 'uses');
                const job = useStore.getState().workflow.jobs.find((jj) => jj.id === activeJobId);
                const step = job?.steps[job.steps.length - 1];
                if (step) updateStep(activeJobId, step.id, { uses: a.ref, version: a.version, name: a.ref.split('/').pop() });
              }}
              hint="+"
            >
              <span className="font-mono text-[12px]">{a.ref}</span>
              {a.version && <span className="text-muted-foreground">@{a.version}</span>}
            </PaletteItem>
          ))}
        </Section>

        <Section icon={FunctionSquare} title={t('sidebar.functions')} count={functions.length} onAdd={onManageFunctions} addLabel={t('sidebar.manageFunctions')} defaultOpen={false}>
          {fnList.map((f) => (
            <PaletteItem
              key={f.id}
              onClick={() => {
                if (!activeJobId) {
                  addJob();
                  pushToast({ title: t('sidebar.createdJobFirst'), variant: 'info' });
                  return;
                }
                addStep(activeJobId, 'function');
                const job = useStore.getState().workflow.jobs.find((jj) => jj.id === activeJobId);
                const step = job?.steps[job.steps.length - 1];
                if (step) updateStep(activeJobId, step.id, { functionId: f.id, name: f.name });
              }}
              hint="+"
            >
              <span className="font-mono text-[12px] text-violet-500">{f.name}()</span>
            </PaletteItem>
          ))}
          <button onClick={onManageFunctions} className="flex w-full items-center gap-1.5 px-2 py-1 text-[12px] text-primary hover:underline">
            <Cog size={13} /> {t('sidebar.manageFunctions')}
          </button>
        </Section>

        <Section icon={Variable} title={t('sidebar.variables')} count={workflow.variables.length} onAdd={addVariable} addLabel={t('sidebar.addVariable')} defaultOpen={false}>
          {workflow.variables.map((v) => (
            <PaletteItem key={v.id} onClick={() => select('workflow', workflow.id)}>
              <span className="font-mono text-[12px]">{v.name}</span>
            </PaletteItem>
          ))}
        </Section>

        <Section icon={KeyRound} title={t('sidebar.secrets')} count={workflow.secrets.length} onAdd={addSecret} addLabel={t('sidebar.addSecret')} defaultOpen={false}>
          {workflow.secrets.map((sec) => (
            <PaletteItem key={sec.id} onClick={() => select('workflow', workflow.id)}>
              <span className="font-mono text-[12px]">••• {sec.name}</span>
            </PaletteItem>
          ))}
        </Section>

        <Section icon={Archive} title={t('sidebar.artifacts')} count={workflow.artifacts.length} onAdd={addArtifact} addLabel={t('sidebar.addArtifact')} defaultOpen={false}>
          {workflow.artifacts.map((a) => (
            <PaletteItem key={a.id} onClick={() => select('workflow', workflow.id)}>
              <span className="font-mono text-[12px]">{a.name}</span>
            </PaletteItem>
          ))}
        </Section>

        <Section icon={Database} title={t('sidebar.caches')} count={workflow.caches.length} onAdd={addCache} addLabel={t('sidebar.addCache')} defaultOpen={false}>
          {workflow.caches.map((c) => (
            <PaletteItem key={c.id} onClick={() => select('workflow', workflow.id)}>
              <span className="font-mono text-[12px]">{c.name}</span>
            </PaletteItem>
          ))}
        </Section>
      </div>
    </aside>
  );
}
