import { useState, type ReactNode } from 'react';
import {
  Settings2,
  Plus,
  Trash2,
  ChevronDown,
  Globe,
  Box,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { getProvider } from '@/providers';
import { cn } from '@/lib/utils';
import { Badge, Field, IconButton, Input, Select, Switch, Textarea } from './ui/primitives';
import { useI18n } from '@/i18n';
import type { Job, Secret, Step, Trigger, Variable } from '@/types';

function Section({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-4 py-2.5 text-left">
        <span className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</span>
        <ChevronDown size={14} className={cn('ml-auto text-muted-foreground transition-transform', !open && '-rotate-90')} />
      </button>
      {open && <div className="space-y-3 px-4 pb-4">{children}</div>}
    </div>
  );
}

function KeyValueEditor({
  values,
  onChange,
  keyPlaceholder = 'KEY',
  valuePlaceholder = 'value',
}: {
  values: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}) {
  const { t } = useI18n();
  const entries = Object.entries(values);
  const setK = (i: number, k: string) => {
    const next = [...entries];
    next[i] = [k, next[i][1]];
    onChange(Object.fromEntries(next));
  };
  const setV = (i: number, v: string) => {
    const next = [...entries];
    next[i] = [next[i][0], v];
    onChange(Object.fromEntries(next));
  };
  return (
    <div className="space-y-1.5">
      {entries.map(([k, v], i) => (
        <div key={i} className="flex items-center gap-1.5">
          <Input value={k} placeholder={keyPlaceholder} onChange={(e) => setK(i, e.target.value)} className="font-mono text-[12px]" />
          <Input value={v} placeholder={valuePlaceholder} onChange={(e) => setV(i, e.target.value)} className="font-mono text-[12px]" />
          <IconButton className="h-8 w-8 shrink-0" onClick={() => onChange(Object.fromEntries(entries.filter((_, j) => j !== i)))} aria-label={t('common.remove')}>
            <Trash2 size={13} />
          </IconButton>
        </div>
      ))}
      <button onClick={() => onChange({ ...values, '': '' })} className="flex items-center gap-1 text-[12px] text-primary hover:underline">
        <Plus size={13} /> {t('props.add')}
      </button>
    </div>
  );
}

function Empty() {
  const { t } = useI18n();
  return (
    <div className="flex h-full items-center justify-center p-8 text-center text-[13px] text-muted-foreground">
      {t('props.selectNode')}
    </div>
  );
}

export function PropertiesPanel() {
  const selection = useStore((s) => s.selection);
  const workflow = useStore((s) => s.workflow);

  if (selection.kind === 'workflow') return <WorkflowProps />;
  if (selection.kind === 'trigger') {
    const trg = workflow.triggers.find((x) => x.id === selection.id);
    return trg ? <TriggerProps trigger={trg} /> : <Empty />;
  }
  if (selection.kind === 'job') {
    const job = workflow.jobs.find((j) => j.id === selection.id);
    return job ? <JobProps job={job} /> : <Empty />;
  }
  if (selection.kind === 'step') {
    for (const job of workflow.jobs) {
      const step = job.steps.find((x) => x.id === selection.id);
      if (step) return <StepProps job={job} step={step} />;
    }
    return <Empty />;
  }
  return <Empty />;
}

// ---------------- Workflow ----------------
function WorkflowProps() {
  const workflow = useStore((s) => s.workflow);
  const updateWorkflow = useStore((s) => s.updateWorkflow);
  const addVariable = useStore((s) => s.addVariable);
  const updateVariable = useStore((s) => s.updateVariable);
  const deleteVariable = useStore((s) => s.deleteVariable);
  const addSecret = useStore((s) => s.addSecret);
  const updateSecret = useStore((s) => s.updateSecret);
  const deleteSecret = useStore((s) => s.deleteSecret);
  const { t } = useI18n();
  const variables = workflow.variables;
  const secrets = workflow.secrets;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Settings2 size={15} className="text-primary" />
        <span className="text-sm font-semibold">{t('props.workflowSettings')}</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        <Section title={t('props.general')}>
          <Field label={t('props.name')}>
            <Input value={workflow.name} onChange={(e) => updateWorkflow({ name: e.target.value })} />
          </Field>
          <Field label={t('props.description')}>
            <Textarea value={workflow.description ?? ''} onChange={(e) => updateWorkflow({ description: e.target.value })} />
          </Field>
          <Field label={t('props.concurrency')}>
            <Input value={workflow.concurrency ?? ''} placeholder="group-name" onChange={(e) => updateWorkflow({ concurrency: e.target.value })} />
          </Field>
        </Section>

        <Section title={t('props.variables')}>
          {variables.map((v) => (
            <VarRow key={v.id} v={v} onUpdate={(p) => updateVariable(v.id, p)} onDelete={() => deleteVariable(v.id)} />
          ))}
          <button onClick={addVariable} className="flex items-center gap-1 text-[12px] text-primary hover:underline">
            <Plus size={13} /> {t('props.addVariable')}
          </button>
        </Section>

        <Section title={t('props.secrets')} defaultOpen={false}>
          <p className="text-[11px] text-muted-foreground">{t('props.secretHint')}</p>
          {secrets.map((s) => (
            <SecretRow key={s.id} s={s} onUpdate={(p) => updateSecret(s.id, p)} onDelete={() => deleteSecret(s.id)} />
          ))}
          <button onClick={addSecret} className="flex items-center gap-1 text-[12px] text-primary hover:underline">
            <KeyRound size={13} /> {t('props.addSecret')}
          </button>
        </Section>
      </div>
    </div>
  );
}

function VarRow({ v, onUpdate, onDelete }: { v: Variable; onUpdate: (p: Partial<Variable>) => void; onDelete: () => void }) {
  const { t } = useI18n();
  return (
    <div className="rounded-md border border-border p-2">
      <div className="flex items-center gap-1.5">
        <Input value={v.name} placeholder={t('props.varName')} onChange={(e) => onUpdate({ name: e.target.value })} className="font-mono text-[12px]" />
        <Input value={v.value} placeholder={t('props.varValue')} onChange={(e) => onUpdate({ value: e.target.value })} className="font-mono text-[12px]" />
        <IconButton className="h-8 w-8 shrink-0" onClick={onDelete} aria-label={t('common.delete')}><Trash2 size={13} /></IconButton>
      </div>
    </div>
  );
}

function SecretRow({ s, onUpdate, onDelete }: { s: Secret; onUpdate: (p: Partial<Secret>) => void; onDelete: () => void }) {
  const [reveal, setReveal] = useState(false);
  const { t } = useI18n();
  return (
    <div className="rounded-md border border-border p-2">
      <div className="flex items-center gap-1.5">
        <Input value={s.name} placeholder={t('props.secName')} onChange={(e) => onUpdate({ name: e.target.value })} className="font-mono text-[12px]" />
        <div className="relative flex-1">
          <input
            type={reveal ? 'text' : 'password'}
            value={s.value}
            placeholder="••••••••"
            onChange={(e) => onUpdate({ value: e.target.value })}
            className="input font-mono text-[12px] pr-8"
          />
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label={t('props.reveal')}
          >
            {reveal ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>
        <IconButton className="h-8 w-8 shrink-0" onClick={onDelete} aria-label={t('common.delete')}><Trash2 size={13} /></IconButton>
      </div>
      {s.description && <p className="mt-1 text-[11px] text-muted-foreground">{s.description}</p>}
    </div>
  );
}

// ---------------- Trigger ----------------
function TriggerProps({ trigger }: { trigger: Trigger }) {
  const updateTrigger = useStore((s) => s.updateTrigger);
  const provider = getProvider(useStore.getState().workflow.provider);
  const { t } = useI18n();
  const schema = provider.schema.triggers.find((x) => x.type === trigger.type);
  const supports = schema?.supports ?? [];
  const listField = (label: string, key: 'branches' | 'branchesIgnore' | 'paths' | 'pathsIgnore' | 'tags' | 'tagsIgnore') => (
    <Field label={label}>
      <Textarea
        value={(trigger[key] ?? []).join('\n')}
        onChange={(e) => updateTrigger(trigger.id, { [key]: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean) })}
        placeholder={'main\nfeature/*'}
      />
    </Field>
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Globe size={15} className="text-amber-500" />
        <span className="text-sm font-semibold">{t(`trigger.${trigger.type}` as any)}</span>
        <Switch checked={trigger.enabled} onChange={(v) => updateTrigger(trigger.id, { enabled: v })} />
      </div>
      <div className="flex-1 overflow-y-auto">
        <Section title={t('props.configuration')}>
          {supports.includes('branches') && listField(t('props.branches'), 'branches')}
          {supports.includes('branchesIgnore') && listField(t('props.branchesIgnore'), 'branchesIgnore')}
          {supports.includes('paths') && listField(t('props.paths'), 'paths')}
          {supports.includes('pathsIgnore') && listField(t('props.pathsIgnore'), 'pathsIgnore')}
          {supports.includes('tags') && listField(t('props.tags'), 'tags')}
          {supports.includes('tagsIgnore') && listField(t('props.tagsIgnore'), 'tagsIgnore')}
          {supports.includes('cron') && (
            <Field label={t('props.cron')} hint={t('props.cronHint')}>
              <Input value={trigger.cron ?? ''} placeholder="0 0 * * *" onChange={(e) => updateTrigger(trigger.id, { cron: e.target.value })} className="font-mono" />
            </Field>
          )}
          {supports.includes('inputs') && <ManualInputs trigger={trigger} />}
        </Section>
        <Section title={t('props.advanced')} defaultOpen={false}>
          <Field label={t('props.condition')}>
            <Input value={trigger.condition ?? ''} placeholder="github.event_name == 'push'" onChange={(e) => updateTrigger(trigger.id, { condition: e.target.value })} className="font-mono text-[12px]" />
          </Field>
        </Section>
      </div>
    </div>
  );
}

function ManualInputs({ trigger }: { trigger: Trigger }) {
  const updateTrigger = useStore((s) => s.updateTrigger);
  const { t } = useI18n();
  const inputs = trigger.inputs ?? [];
  return (
    <Field label={t('props.inputs')}>
      {inputs.map((inp, i) => (
        <div key={i} className="mb-1.5 flex items-center gap-1.5">
          <Input value={inp.name} placeholder="name" onChange={(e) => { const n = [...inputs]; n[i] = { ...n[i], name: e.target.value }; updateTrigger(trigger.id, { inputs: n }); }} className="font-mono text-[12px]" />
          <Input value={inp.default ?? ''} placeholder="default" onChange={(e) => { const n = [...inputs]; n[i] = { ...n[i], default: e.target.value }; updateTrigger(trigger.id, { inputs: n }); }} className="font-mono text-[12px]" />
          <IconButton className="h-8 w-8 shrink-0" onClick={() => updateTrigger(trigger.id, { inputs: inputs.filter((_, j) => j !== i) })} aria-label={t('common.delete')}><Trash2 size={13} /></IconButton>
        </div>
      ))}
      <button onClick={() => updateTrigger(trigger.id, { inputs: [...inputs, { name: '', default: '' }] })} className="flex items-center gap-1 text-[12px] text-primary hover:underline">
        <Plus size={13} /> {t('props.addInput')}
      </button>
    </Field>
  );
}

// ---------------- Job ----------------
function JobProps({ job }: { job: Job }) {
  const workflow = useStore((s) => s.workflow);
  const updateJob = useStore((s) => s.updateJob);
  const provider = getProvider(workflow.provider);
  const { t } = useI18n();
  const runners = provider.schema.runnerOptions;
  const others = workflow.jobs.filter((j) => j.id !== job.id);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Box size={15} className="text-primary" />
        <span className="text-sm font-semibold">{t('props.jobSettings')}</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        <Section title={t('props.general')}>
          <Field label={t('props.name')}>
            <Input value={job.name} onChange={(e) => updateJob(job.id, { name: e.target.value })} />
          </Field>
          <Field label={t('props.runner')}>
            <Select value={job.runsOn ?? ''} onChange={(e) => updateJob(job.id, { runsOn: e.target.value })}>
              <option value="">— select —</option>
              {runners.map((r) => <option key={r} value={r}>{r}</option>)}
            </Select>
          </Field>
        </Section>

        <Section title={t('props.dependencies')}>
          {others.length === 0 ? (
            <p className="text-[12px] text-muted-foreground">{t('props.noOtherJobs')}</p>
          ) : (
            <div className="space-y-1">
              {others.map((o) => (
                <label key={o.id} className="flex items-center gap-2 rounded-md px-1 py-1 text-[13px] hover:bg-secondary">
                  <input
                    type="checkbox"
                    checked={(job.needs ?? []).includes(o.id)}
                    onChange={(e) => {
                      const cur = job.needs ?? [];
                      updateJob(job.id, { needs: e.target.checked ? [...cur, o.id] : cur.filter((n) => n !== o.id) });
                    }}
                    className="accent-primary"
                  />
                  {o.name}
                </label>
              ))}
            </div>
          )}
        </Section>

        <Section title={t('props.container')} defaultOpen={false}>
          <Field label={t('props.image')}>
            <Input value={job.container?.image ?? ''} placeholder="node:20" onChange={(e) => updateJob(job.id, { container: { ...job.container, image: e.target.value } })} className="font-mono text-[12px]" />
          </Field>
        </Section>

        <Section title={t('props.envVars')} defaultOpen={false}>
          <KeyValueEditor values={job.env ?? {}} onChange={(v) => updateJob(job.id, { env: v })} />
        </Section>

        <Section title={t('props.strategyMatrix')} defaultOpen={false}>
          <MatrixEditor job={job} />
        </Section>

        <Section title={t('props.advanced')} defaultOpen={false}>
          <Field label={t('props.conditionExpr')}>
            <Input value={job.condition ?? ''} placeholder="needs: build" onChange={(e) => updateJob(job.id, { condition: e.target.value })} className="font-mono text-[12px]" />
          </Field>
          <Field label={t('props.timeout')}>
            <Input type="number" value={job.timeout ?? ''} onChange={(e) => updateJob(job.id, { timeout: e.target.value ? Number(e.target.value) : undefined })} />
          </Field>
          <Field label={t('props.concurrency')}>
            <Input value={job.concurrency ?? ''} onChange={(e) => updateJob(job.id, { concurrency: e.target.value })} />
          </Field>
          <Field label={t('props.deploymentEnv')}>
            <Input value={job.deploy?.environment ?? ''} placeholder="production" onChange={(e) => updateJob(job.id, { deploy: { ...job.deploy, environment: e.target.value } })} />
          </Field>
          {job.deploy?.environment && (
            <Field label={t('props.deploymentUrl')}>
              <Input value={job.deploy?.url ?? ''} onChange={(e) => updateJob(job.id, { deploy: { ...job.deploy!, url: e.target.value } })} className="font-mono text-[12px]" />
            </Field>
          )}
        </Section>
      </div>
    </div>
  );
}

function MatrixEditor({ job }: { job: Job }) {
  const updateJob = useStore((s) => s.updateJob);
  const { t } = useI18n();
  const values = job.strategy?.values ?? {};
  const keys = Object.keys(values);
  const setAxis = (k: string, v: string) => {
    const arr = v.split(',').map((x) => x.trim()).filter(Boolean);
    updateJob(job.id, { strategy: { ...job.strategy, values: { ...values, [k]: arr } } });
  };
  return (
    <div className="space-y-2">
      {keys.map((k) => (
        <div key={k} className="flex items-center gap-1.5">
          <span className="w-24 truncate font-mono text-[12px]">{k}</span>
          <Input value={values[k].join(', ')} onChange={(e) => setAxis(k, e.target.value)} className="font-mono text-[12px]" />
          <IconButton className="h-8 w-8 shrink-0" onClick={() => { const nv = { ...values }; delete nv[k]; updateJob(job.id, { strategy: { ...job.strategy, values: nv } }); }} aria-label={t('common.delete')}><Trash2 size={13} /></IconButton>
        </div>
      ))}
      <AxisAdder
        onAdd={(k, v) => updateJob(job.id, { strategy: { ...job.strategy, values: { ...values, [k]: v.split(',').map((x) => x.trim()).filter(Boolean) } } })}
      />
    </div>
  );
}

function AxisAdder({ onAdd }: { onAdd: (k: string, v: string) => void }) {
  const [k, setK] = useState('');
  const [v, setV] = useState('');
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-1.5">
      <Input value={k} placeholder={t('props.axisPlaceholder')} onChange={(e) => setK(e.target.value)} className="font-mono text-[12px]" />
      <Input value={v} placeholder={t('props.axisValues')} onChange={(e) => setV(e.target.value)} className="font-mono text-[12px]" />
      <IconButton className="h-8 w-8 shrink-0" onClick={() => { if (k && v) { onAdd(k, v); setK(''); setV(''); } }} aria-label={t('props.addAxis')}><Plus size={13} /></IconButton>
    </div>
  );
}

// ---------------- Step ----------------
function StepProps({ job, step }: { job: Job; step: Step }) {
  const updateStep = useStore((s) => s.updateStep);
  const functions = useStore((s) => s.functions);
  const { t } = useI18n();
  const fn = step.functionId ? functions.find((f) => f.id === step.functionId) : undefined;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Settings2 size={15} className="text-emerald-500" />
        <span className="text-sm font-semibold">{t('props.stepSettings')}</span>
        <Badge tone="info" className="capitalize">{step.type}</Badge>
      </div>
      <div className="flex-1 overflow-y-auto">
        <Section title={t('props.general')}>
          <Field label={t('props.name')}>
            <Input value={step.name} onChange={(e) => updateStep(job.id, step.id, { name: e.target.value })} />
          </Field>
          <Field label={t('props.type')}>
            <Select value={step.type} onChange={(e) => updateStep(job.id, step.id, { type: e.target.value as Step['type'] })}>
              <option value="run">{t('props.runScript')}</option>
              <option value="uses">{t('props.useAction')}</option>
              <option value="function">{t('props.reusableFn')}</option>
              <option value="docker">{t('props.dockerCmd')}</option>
            </Select>
          </Field>
        </Section>

        {(step.type === 'uses' || step.type === 'action') && (
          <Section title={t('props.actionRef')}>
            <Field label={t('props.actionRef')}>
              <Input value={step.uses ?? ''} placeholder="actions/checkout" onChange={(e) => updateStep(job.id, step.id, { uses: e.target.value })} className="font-mono text-[12px]" />
            </Field>
            <Field label={t('props.version')}>
              <Input value={step.version ?? ''} placeholder="v4" onChange={(e) => updateStep(job.id, step.id, { version: e.target.value })} className="font-mono text-[12px]" />
            </Field>
            <Field label={t('props.withInputs')}>
              <KeyValueEditor values={step.with ?? {}} onChange={(v) => updateStep(job.id, step.id, { with: v })} />
            </Field>
          </Section>
        )}

        {step.type === 'function' && (
          <Section title={t('props.function')}>
            <Field label={t('props.function')}>
              <Select value={step.functionId ?? ''} onChange={(e) => updateStep(job.id, step.id, { functionId: e.target.value || undefined })}>
                <option value="">{t('props.selectFn')}</option>
                {functions.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
            </Field>
            {fn && (
              <div className="space-y-2 rounded-md border border-border p-2">
                <p className="text-[11px] text-muted-foreground">{fn.description}</p>
                {fn.params.map((p) => (
                  <Field key={p.name} label={p.name}>
                    <Input
                      value={step.functionArgs?.[p.name] ?? p.default ?? ''}
                      placeholder={p.default}
                      onChange={(e) => updateStep(job.id, step.id, { functionArgs: { ...step.functionArgs, [p.name]: e.target.value } })}
                      className="font-mono text-[12px]"
                    />
                  </Field>
                ))}
              </div>
            )}
          </Section>
        )}

        {(step.type === 'run' || step.type === 'docker' || (step.type === 'function' && !fn)) && (
          <Section title={t('props.script')}>
            <Field label={t('props.run')}>
              <Textarea value={step.run ?? ''} onChange={(e) => updateStep(job.id, step.id, { run: e.target.value })} placeholder={'npm ci\nnpm test'} />
            </Field>
            <Field label={t('props.shell')}>
              <Select value={step.shell ?? ''} onChange={(e) => updateStep(job.id, step.id, { shell: e.target.value || undefined })}>
                <option value="">default</option>
                <option value="bash">bash</option>
                <option value="sh">sh</option>
                <option value="pwsh">pwsh</option>
                <option value="python">python</option>
              </Select>
            </Field>
            <Field label={t('props.workdir')}>
              <Input value={step.workingDirectory ?? ''} placeholder="./app" onChange={(e) => updateStep(job.id, step.id, { workingDirectory: e.target.value })} className="font-mono text-[12px]" />
            </Field>
          </Section>
        )}

        <Section title={t('props.env')} defaultOpen={false}>
          <KeyValueEditor values={step.env ?? {}} onChange={(v) => updateStep(job.id, step.id, { env: v })} />
        </Section>

        <Section title={t('props.advanced')} defaultOpen={false}>
          <div className="flex items-center justify-between">
            <span className="text-[13px]">{t('props.continueOnError')}</span>
            <Switch checked={!!step.continueOnError} onChange={(v) => updateStep(job.id, step.id, { continueOnError: v })} />
          </div>
          <Field label={t('props.conditionExpr')}>
            <Input value={step.condition ?? ''} placeholder="always() || failure()" onChange={(e) => updateStep(job.id, step.id, { condition: e.target.value })} className="font-mono text-[12px]" />
          </Field>
        </Section>
      </div>
    </div>
  );
}
