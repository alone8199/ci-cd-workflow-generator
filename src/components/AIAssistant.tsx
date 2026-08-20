import { useState } from 'react';
import { Sparkles, Send, Wand2, BookOpen, Zap, Wrench, ArrowLeftRight } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { getProvider, providerList } from '@/providers';
import { Modal, Button, Input, Textarea, Select } from './ui/primitives';
import { newId } from '@/lib/id';
import { useI18n } from '@/i18n';
import type { Job, ProviderId, Step, Trigger, Workflow } from '@/types';

const EXAMPLES = [
  'Node.js project: on push run lint and tests, build a Docker image, then deploy to production.',
  'Python app: install dependencies, run pytest, build and push a Docker image.',
  'React app: lint, test, build, then deploy to Kubernetes.',
  'Go service: test then build a Docker image and publish to a registry.',
];

type Mode = 'generate' | 'explain' | 'optimize' | 'convert';

export function AIAssistant({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('generate');
  const [prompt, setPrompt] = useState('');
  const [output, setOutput] = useState('');
  const loadWorkflow = useStore((s) => s.loadWorkflow);
  const workflow = useStore((s) => s.workflow);
  const setProvider = useStore((s) => s.setProvider);
  const pushToast = useStore((s) => s.pushToast);
  const { t } = useI18n();

  const generate = () => {
    const wf = buildFromPrompt(prompt);
    loadWorkflow(wf);
    setOutput(t('ai.generatedLine', { name: wf.name, jobs: wf.jobs.length, steps: wf.jobs.reduce((n, j) => n + j.steps.length, 0) }));
    pushToast({ title: t('ai.generated'), variant: 'success' });
  };

  const explain = () => {
    setOutput(explainWorkflow(workflow, t));
  };

  const optimize = () => {
    setOutput(optimizeWorkflow(workflow, t));
  };

  return (
    <Modal open={open} onClose={onClose} title={t('ai.title')} width="max-w-2xl">
      <div className="mb-3 flex gap-1 border-b border-border">
        {([
          { id: 'generate', label: t('ai.generate'), icon: Wand2 },
          { id: 'explain', label: t('ai.explain'), icon: BookOpen },
          { id: 'optimize', label: t('ai.optimize'), icon: Zap },
          { id: 'convert', label: t('ai.convert'), icon: ArrowLeftRight },
        ] as const).map((m) => (
          <button key={m.id} onClick={() => setMode(m.id)} className={`flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium ${mode === m.id ? 'border-b-2 border-primary text-foreground' : 'text-muted-foreground'}`}>
            <m.icon size={13} /> {m.label}
          </button>
        ))}
      </div>

      {mode === 'generate' && (
        <div className="space-y-3">
          <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} className="h-28" placeholder={t('ai.promptPlaceholder')} />
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLES.map((ex) => (
              <button key={ex} onClick={() => setPrompt(ex)} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground hover:bg-secondary">
                {ex.length > 48 ? ex.slice(0, 46) + '…' : ex}
              </button>
            ))}
          </div>
          <Button variant="primary" onClick={generate} disabled={!prompt.trim()}><Send size={14} /> {t('ai.generateBtn')}</Button>
        </div>
      )}

      {mode === 'explain' && (
        <div className="space-y-3">
          <p className="text-[13px] text-muted-foreground">{t('ai.explainHint')}</p>
          <Button variant="outline" onClick={explain}>{t('ai.explainBtn')}</Button>
        </div>
      )}

      {mode === 'optimize' && (
        <div className="space-y-3">
          <p className="text-[13px] text-muted-foreground">{t('ai.optimizeHint')}</p>
          <Button variant="outline" onClick={optimize}>{t('ai.optimizeBtn')}</Button>
        </div>
      )}

      {mode === 'convert' && (
        <div className="space-y-3">
          <p className="text-[13px] text-muted-foreground">{t('ai.convertHint')}</p>
          <div className="flex items-center gap-2">
            <span className="text-[13px]">{getProvider(workflow.provider).meta.name}</span>
            <ArrowLeftRight size={14} className="text-muted-foreground" />
            <Select value={workflow.provider} onChange={(e) => setProvider(e.target.value as ProviderId)} className="flex-1">
              {providerList.map((p) => <option key={p.meta.id} value={p.meta.id}>{p.meta.name}</option>)}
            </Select>
          </div>
          <Button variant="primary" onClick={() => pushToast({ title: t('ai.converted', { name: getProvider(workflow.provider).meta.name }), variant: 'success' })}>{t('ai.convert')}</Button>
        </div>
      )}

      {output && (
        <div className="mt-3 rounded-lg border border-border bg-secondary/40 p-3">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <Sparkles size={12} /> {t('ai.result')}
          </div>
          <pre className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed">{output}</pre>
        </div>
      )}
    </Modal>
  );
}

// ---------- prompt → workflow ----------
function step(p: Partial<Step> & { name: string }): Step {
  return { id: newId('step'), enabled: true, type: 'run', run: '', ...p };
}
function job(name: string, steps: Step[], extra: Partial<Job> = {}): Job {
  return { id: newId('job'), name, enabled: true, runsOn: 'ubuntu-latest', steps, ...extra };
}

function buildFromPrompt(prompt: string): Workflow {
  const p = prompt.toLowerCase();
  const pm = /pnpm/.test(p) ? 'pnpm' : /yarn/.test(p) ? 'yarn' : 'npm';
  const install = pm === 'npm' ? 'npm ci' : `${pm} install --frozen-lockfile`;
  const lang = /python|pytest|pip/.test(p) ? 'python' : /go|golang/.test(p) ? 'go' : /java|maven/.test(p) ? 'java' : 'node';
  const provider: ProviderId = /gitlab/.test(p) ? 'gitlab' : /jenkins/.test(p) ? 'jenkins' : /circleci/.test(p) ? 'circleci' : 'github';
  const wantLint = /lint/.test(p);
  const wantTest = /test/.test(p);
  const wantDocker = /docker/.test(p);
  const wantDeploy = /deploy|kubernetes|k8s|production|server/.test(p);
  const deployK8s = /kubernetes|k8s/.test(p);

  const steps: Step[] = [];
  if (provider === 'github') steps.push(step({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }));
  if (lang === 'node') steps.push(step({ name: 'Setup Node', type: 'uses', uses: 'actions/setup-node', version: 'v4', with: { 'node-version': '20', cache: 'npm' } }));
  if (lang === 'python') steps.push(step({ name: 'Setup Python', type: 'uses', uses: 'actions/setup-python', version: 'v5', with: { 'python-version': '3.12' } }));
  steps.push(step({ name: 'Install', run: lang === 'python' ? 'pip install -r requirements.txt' : install }));
  if (wantLint) steps.push(step({ name: 'Lint', run: lang === 'node' ? 'npm run lint' : 'echo lint' }));
  if (wantTest) steps.push(step({ name: 'Test', run: lang === 'node' ? 'npm test' : lang === 'python' ? 'pytest' : 'go test ./...' }));
  steps.push(step({ name: 'Build', run: lang === 'node' ? 'npm run build' : lang === 'python' ? 'echo build' : 'go build ./...' }));

  const jobs: Job[] = [];
  let prev: Job | null = null;

  const buildJob = job('build', steps);
  jobs.push(buildJob);
  prev = buildJob;

  if (wantDocker) {
    const dSteps: Step[] = [step({ name: 'Build image', run: 'docker build -t app:latest .' })];
    if (wantDeploy || /push/.test(p)) dSteps.push(step({ name: 'Push image', run: 'docker push app:latest' }));
    const dj = job('docker', dSteps, { needs: [buildJob.id] });
    jobs.push(dj);
    prev = dj;
  }
  if (wantDeploy) {
    const depSteps = deployK8s
      ? [step({ name: 'Deploy to K8s', run: 'kubectl apply -f k8s/ && kubectl rollout status deployment' })]
      : [step({ name: 'Deploy', run: 'echo "Deploying to production…"' })];
    const dep = job('deploy', depSteps, { needs: prev ? [prev.id] : [buildJob.id], deploy: { environment: 'production' } });
    jobs.push(dep);
  }

  const triggers: Trigger[] = [{ id: newId('trg'), type: 'push', enabled: true, branches: ['main'] }];

  return {
    id: newId('wf'),
    name: deriveName(prompt, lang, wantDocker, wantDeploy),
    description: prompt.slice(0, 140),
    provider,
    triggers,
    jobs,
    variables: [],
    secrets: wantDocker ? [{ id: newId('sec'), name: 'DOCKER_PASSWORD', value: '', description: 'Registry password' }] : [],
    artifacts: [],
    caches: [],
    defaultBranch: 'main',
  };
}

function deriveName(p: string, lang: string, docker: boolean, deploy: boolean): string {
  const base = lang === 'python' ? 'Python' : lang === 'go' ? 'Go' : lang === 'java' ? 'Java' : 'Node.js';
  if (docker && deploy) return `${base} CI/CD`;
  if (docker) return `${base} Docker`;
  if (deploy) return `${base} Deploy`;
  return `${base} CI`;
}

function explainWorkflow(wf: Workflow, t: (k: string, p?: Record<string, string | number>) => string): string {
  const lines = [t('ai.explainIntro', { name: wf.name, provider: getProvider(wf.provider).meta.name })];
  lines.push(t('ai.explainTriggers', { list: wf.triggers.map((x) => x.type).join(', ') || t('ai.explainNone') }));
  wf.jobs.forEach((j) => {
    const needs = j.needs?.length
      ? t('ai.explainNeeds', { list: j.needs.map((n) => wf.jobs.find((x) => x.id === n)?.name).join(', ') })
      : '';
    lines.push(`• ${j.name}${needs}`);
    j.steps.forEach((s) => lines.push(`    - ${s.name || s.uses || s.type}`));
  });
  if (wf.secrets.length) lines.push(t('ai.explainSecrets', { list: wf.secrets.map((s) => s.name).join(', ') }));
  return lines.join('\n');
}

function optimizeWorkflow(wf: Workflow, t: (k: string, p?: Record<string, string | number>) => string): string {
  const tips: string[] = [];
  if (!wf.caches.length && wf.provider === 'github') tips.push(t('ai.optCache'));
  if (wf.jobs.some((j) => j.steps.length > 4 && !j.strategy?.values)) tips.push(t('ai.optSplit'));
  if (wf.jobs.length > 2 && !wf.jobs.some((j) => j.needs?.length)) tips.push(t('ai.optNeeds'));
  if (wf.triggers.some((tr) => tr.type === 'push' && !tr.branches?.length)) tips.push(t('ai.optBranch'));
  if (wf.secrets.some((s) => !s.value)) tips.push(t('ai.optSecrets'));
  if (!tips.length) tips.push(t('ai.optOk'));
  return tips.join('\n');
}
