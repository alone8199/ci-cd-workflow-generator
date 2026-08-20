import { useRef, useState, type MutableRefObject } from 'react';
import {
  GitBranch,
  Box,
  Play,
  Package,
  Container,
  FunctionSquare,
  ChevronDown,
  ChevronRight,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  GripVertical,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import { IconButton, Switch } from './ui/primitives';
import { useI18n } from '@/i18n';
import type { Job, Step, Trigger, Workflow } from '@/types';

type DragPayload = { kind: 'job'; id: string } | { kind: 'step'; jobId: string; id: string } | null;

function StepIcon({ step }: { step: Step }) {
  if (step.type === 'uses' || step.type === 'action') return <Package size={14} className="text-sky-500" />;
  if (step.type === 'function') return <FunctionSquare size={14} className="text-violet-500" />;
  if (step.type === 'docker') return <Container size={14} className="text-indigo-500" />;
  return <Play size={14} className="text-emerald-500" />;
}

export function WorkflowTree() {
  const workflow = useStore((s) => s.workflow);
  const selection = useStore((s) => s.selection);
  const select = useStore((s) => s.select);
  const dragRef = useRef<DragPayload>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const { t } = useI18n();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <div className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{t('tree.structure')}</div>
        <div className="text-[11px] text-muted-foreground">{t('tree.count', { jobs: workflow.jobs.length, steps: countSteps(workflow) })}</div>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <WorkflowNode
          workflow={workflow}
          selection={selection}
          select={select}
          dragRef={dragRef}
          dragOver={dragOver}
          setDragOver={setDragOver}
        />
      </div>
    </div>
  );
}

function countSteps(wf: Workflow): number {
  return wf.jobs.reduce((n, j) => n + j.steps.length, 0);
}

function WorkflowNode({
  workflow,
  selection,
  select,
  dragRef,
  dragOver,
  setDragOver,
}: {
  workflow: Workflow;
  selection: { kind: string; id: string };
  select: (k: any, id: string) => void;
  dragRef: MutableRefObject<DragPayload>;
  dragOver: string | null;
  setDragOver: (v: string | null) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      <TriggerGroup workflow={workflow} selection={selection} select={select} />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (dragRef.current?.kind === 'job') setDragOver('jobs-end');
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (dragRef.current?.kind === 'job' && workflow.jobs.length) {
            const last = workflow.jobs[workflow.jobs.length - 1];
            useStore.getState().reorderJobs(dragRef.current.id, last.id);
          }
          setDragOver(null);
          dragRef.current = null;
        }}
      >
        {workflow.jobs.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            workflow={workflow}
            selection={selection}
            select={select}
            dragRef={dragRef}
            dragOver={dragOver}
            setDragOver={setDragOver}
          />
        ))}
        {workflow.jobs.length === 0 && (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            {t('tree.noJobs')}
          </div>
        )}
      </div>
    </div>
  );
}

function TriggerGroup({
  workflow,
  selection,
  select,
}: {
  workflow: Workflow;
  selection: { kind: string; id: string };
  select: (k: any, id: string) => void;
}) {
  const addTrigger = useStore((s) => s.addTrigger);
  const { t } = useI18n();
  return (
    <div className="rounded-lg border border-border">
      <div className="flex items-center gap-2 border-b border-border px-2.5 py-1.5">
        <GitBranch size={14} className="text-amber-500" />
        <span className="text-[12px] font-semibold">{t('tree.triggers')}</span>
        <span className="text-[11px] text-muted-foreground">{workflow.triggers.length}</span>
        <IconButton className="ml-auto h-6 w-6" onClick={() => addTrigger()} aria-label={t('sidebar.addTrigger')}>
          <Plus size={13} />
        </IconButton>
      </div>
      <div className="divide-y divide-border/60">
        {workflow.triggers.map((tr) => (
          <TriggerRow key={tr.id} trigger={tr} selected={selection.id === tr.id} onSelect={() => select('trigger', tr.id)} />
        ))}
      </div>
    </div>
  );
}

function TriggerRow({ trigger, selected, onSelect }: { trigger: Trigger; selected: boolean; onSelect: () => void }) {
  const updateTrigger = useStore((s) => s.updateTrigger);
  const deleteTrigger = useStore((s) => s.deleteTrigger);
  const duplicateTrigger = useStore((s) => s.duplicateTrigger);
  const { t } = useI18n();
  return (
    <div
      onClick={onSelect}
      className={cn(
        'group flex items-center gap-2 px-2.5 py-1.5 text-[13px] transition-colors',
        selected ? 'bg-accent' : 'hover:bg-secondary/60',
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', trigger.enabled ? 'bg-success' : 'bg-muted-foreground/40')} />
      <span className="capitalize">{t(`trigger.${trigger.type}` as any)}</span>
      {trigger.branches?.length ? (
        <span className="truncate text-[11px] text-muted-foreground">→ {trigger.branches.join(', ')}</span>
      ) : null}
      <div className="ml-auto flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
        <IconButton className="h-6 w-6" onClick={(e) => { e.stopPropagation(); duplicateTrigger(trigger.id); }} aria-label={t('common.duplicate')}>
          <Copy size={12} />
        </IconButton>
        <IconButton className="h-6 w-6" onClick={(e) => { e.stopPropagation(); deleteTrigger(trigger.id); }} aria-label={t('common.delete')}>
          <Trash2 size={12} />
        </IconButton>
      </div>
      <Switch checked={trigger.enabled} onChange={(v) => updateTrigger(trigger.id, { enabled: v })} />
    </div>
  );
}

function JobCard({
  job,
  workflow,
  selection,
  select,
  dragRef,
  dragOver,
  setDragOver,
}: {
  job: Job;
  workflow: Workflow;
  selection: { kind: string; id: string };
  select: (k: any, id: string) => void;
  dragRef: MutableRefObject<DragPayload>;
  dragOver: string | null;
  setDragOver: (v: string | null) => void;
}) {
  const [open, setOpen] = useState(true);
  const addStep = useStore((s) => s.addStep);
  const updateJob = useStore((s) => s.updateJob);
  const deleteJob = useStore((s) => s.deleteJob);
  const duplicateJob = useStore((s) => s.duplicateJob);
  const moveJob = useStore((s) => s.moveJob);
  const reorderJobs = useStore((s) => s.reorderJobs);
  const { t } = useI18n();

  const selected = selection.id === job.id;

  return (
    <div
      className={cn(
        'mb-2 rounded-lg border transition-colors',
        selected ? 'border-primary/60 bg-accent/40' : 'border-border',
        dragOver === job.id && dragRef.current?.kind === 'job' && 'ring-2 ring-primary/40',
      )}
      onDragOver={(e) => {
        e.preventDefault();
        if (dragRef.current?.kind === 'job') setDragOver(job.id);
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (dragRef.current?.kind === 'job') reorderJobs(dragRef.current.id, job.id);
        setDragOver(null);
        dragRef.current = null;
      }}
    >
      <div
        draggable
        onDragStart={() => (dragRef.current = { kind: 'job', id: job.id })}
        onDragEnd={() => { dragRef.current = null; setDragOver(null); }}
        onClick={() => select('job', job.id)}
        className="group flex cursor-pointer items-center gap-2 px-2.5 py-2"
      >
        <GripVertical size={14} className="text-muted-foreground/40 cursor-grab" />
        <button onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }} className="text-muted-foreground">
          {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>
        <Box size={15} className="text-primary" />
        <span className={cn('text-[13px] font-medium', !job.enabled && 'line-through opacity-50')}>{job.name}</span>
        {job.needs?.length ? <span className="text-[10px] text-muted-foreground">{t('tree.needs', { n: job.needs.length })}</span> : null}
        <span className="chip bg-secondary text-secondary-foreground">{job.runsOn || t('tree.noRunner')}</span>
        <span className="chip bg-secondary text-secondary-foreground">{t('tree.stepsCount', { n: job.steps.length })}</span>
        <div className="ml-auto flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
          <IconButton className="h-6 w-6" onClick={(e) => { e.stopPropagation(); moveJob(job.id, -1); }} aria-label="Up"><ArrowUp size={12} /></IconButton>
          <IconButton className="h-6 w-6" onClick={(e) => { e.stopPropagation(); moveJob(job.id, 1); }} aria-label="Down"><ArrowDown size={12} /></IconButton>
          <IconButton className="h-6 w-6" onClick={(e) => { e.stopPropagation(); duplicateJob(job.id); }} aria-label={t('common.duplicate')}><Copy size={12} /></IconButton>
          <IconButton className="h-6 w-6" onClick={(e) => { e.stopPropagation(); deleteJob(job.id); }} aria-label={t('common.delete')}><Trash2 size={12} /></IconButton>
        </div>
        <Switch checked={job.enabled} onChange={(v) => updateJob(job.id, { enabled: v })} />
      </div>

      {open && (
        <div className="border-t border-border bg-background/40 px-2 pb-2 pt-1">
          {job.steps.map((step) => (
            <StepRow
              key={step.id}
              step={step}
              jobId={job.id}
              selected={selection.id === step.id}
              onSelect={() => select('step', step.id)}
              dragRef={dragRef}
              dragOver={dragOver}
              setDragOver={setDragOver}
            />
          ))}
          <button
            onClick={() => addStep(job.id, 'run')}
            className="mt-1 flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <Plus size={13} /> {t('tree.addStep')}
          </button>
        </div>
      )}
    </div>
  );
}

function StepRow({
  step,
  jobId,
  selected,
  onSelect,
  dragRef,
  dragOver,
  setDragOver,
}: {
  step: Step;
  jobId: string;
  selected: boolean;
  onSelect: () => void;
  dragRef: MutableRefObject<DragPayload>;
  dragOver: string | null;
  setDragOver: (v: string | null) => void;
}) {
  const updateStep = useStore((s) => s.updateStep);
  const deleteStep = useStore((s) => s.deleteStep);
  const duplicateStep = useStore((s) => s.duplicateStep);
  const moveStep = useStore((s) => s.moveStep);
  const reorderSteps = useStore((s) => s.reorderSteps);
  const moveStepToJob = useStore((s) => s.moveStepToJob);
  const { t } = useI18n();

  const title =
    step.type === 'uses' || step.type === 'action'
      ? step.uses || 'Action'
      : step.type === 'function'
        ? step.name || 'Function'
        : step.type === 'docker'
          ? step.name || 'Docker'
          : step.name || 'Run script';

  return (
    <div
      draggable
      onDragStart={() => (dragRef.current = { kind: 'step', jobId, id: step.id })}
      onDragEnd={() => { dragRef.current = null; setDragOver(null); }}
      onDragOver={(e) => { e.preventDefault(); if (dragRef.current?.kind === 'step') setDragOver(step.id); }}
      onDrop={(e) => {
        e.preventDefault();
        const d = dragRef.current;
        if (d?.kind === 'step') {
          if (d.jobId === jobId) reorderSteps(jobId, d.id, step.id);
          else moveStepToJob(d.id, d.jobId, jobId, jobIndex(jobId, step.id, useStore.getState().workflow));
        }
        setDragOver(null);
        dragRef.current = null;
      }}
      onClick={onSelect}
      className={cn(
        'group ml-4 flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors',
        selected ? 'bg-accent' : 'hover:bg-secondary/60',
        dragOver === step.id && dragRef.current?.kind === 'step' && 'ring-2 ring-primary/40',
        !step.enabled && 'opacity-50',
      )}
    >
      <GripVertical size={13} className="text-muted-foreground/40 cursor-grab" />
      <StepIcon step={step} />
      <span className="flex-1 truncate">{title}</span>
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
        <IconButton className="h-6 w-6" onClick={(e) => { e.stopPropagation(); moveStep(jobId, step.id, -1); }} aria-label="Up"><ArrowUp size={12} /></IconButton>
        <IconButton className="h-6 w-6" onClick={(e) => { e.stopPropagation(); moveStep(jobId, step.id, 1); }} aria-label="Down"><ArrowDown size={12} /></IconButton>
        <IconButton className="h-6 w-6" onClick={(e) => { e.stopPropagation(); duplicateStep(jobId, step.id); }} aria-label={t('common.duplicate')}><Copy size={12} /></IconButton>
        <IconButton className="h-6 w-6" onClick={(e) => { e.stopPropagation(); deleteStep(jobId, step.id); }} aria-label={t('common.delete')}><Trash2 size={12} /></IconButton>
      </div>
      <Switch checked={step.enabled} onChange={(v) => updateStep(jobId, step.id, { enabled: v })} />
    </div>
  );
}

function jobIndex(jobId: string, stepId: string, wf: Workflow): number {
  const job = wf.jobs.find((j) => j.id === jobId);
  return job ? job.steps.findIndex((s) => s.id === stepId) : 0;
}
