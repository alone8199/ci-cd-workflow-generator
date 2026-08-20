import YAML from 'yaml';
import type { Job, Step, Trigger, Workflow } from '@/types';
import { toYaml } from '@/lib/yaml';
import { newId, slug } from '@/lib/id';
import type { ProviderAdapter, ProviderMeta, ProviderSchema } from './types';
import {
  branchFilter,
  expandFunction,
  findFunction,
  GenerateContext,
  jobKey,
  renderContainer,
  renderEnv,
  renderServices,
} from './shared';

const meta: ProviderMeta = {
  id: 'github',
  name: 'GitHub Actions',
  tagline: 'YAML workflow for GitHub Actions',
  language: 'yaml',
  fileExtension: 'yml',
  fileName: '.github/workflows/workflow.yml',
  badge: 'bg-[#1f2328] text-white border border-border',
  glyph: 'GH',
};

const schema: ProviderSchema = {
  triggers: [
    { type: 'push', label: 'Push', supports: ['branches', 'branchesIgnore', 'paths', 'pathsIgnore', 'tags'] },
    { type: 'pull_request', label: 'Pull Request', supports: ['branches', 'branchesIgnore', 'paths'] },
    { type: 'tag', label: 'Tag', supports: ['tags', 'tagsIgnore'] },
    { type: 'schedule', label: 'Schedule', supports: ['cron'] },
    { type: 'workflow_dispatch', label: 'Manual', supports: ['inputs', 'cron'] },
    { type: 'release', label: 'Release', supports: ['branches'] },
  ],
  runnerOptions: [
    'ubuntu-latest',
    'ubuntu-22.04',
    'ubuntu-20.04',
    'windows-latest',
    'windows-2022',
    'macos-latest',
    'macos-14',
    'macos-13',
  ],
  supports: {
    matrix: true,
    concurrency: true,
    cache: true,
    artifacts: true,
    services: true,
    permissions: true,
    manualTrigger: true,
    container: true,
    deployment: true,
  },
};

function githubStep(step: Step, wf: Workflow, ctx: GenerateContext): Record<string, unknown> | null {
  if (!step.enabled) return null;
  const base: Record<string, unknown> = {};
  if (step.type === 'uses' || step.type === 'action') {
    if (!step.uses) return null;
    base.uses = step.version ? `${step.uses}@${step.version}` : step.uses;
    if (step.name) base.name = step.name;
    if (step.with && Object.keys(step.with).length) base.with = step.with;
    if (step.condition) base.if = step.condition;
    if (step.continueOnError) base['continue-on-error'] = true;
    const env = renderEnv(wf, step.env, 'github');
    if (env) base.env = env;
    return base;
  }
  if (step.type === 'function' && step.functionId) {
    const fn = findFunction(ctx, step.functionId);
    base.name = step.name || fn?.name || 'Function';
    base.run = expandFunction(fn, step.functionArgs);
    if (fn?.language === 'python') base.shell = 'python';
    else if (step.shell) base.shell = step.shell;
  } else {
    base.name = step.name || 'Run';
    base.run = step.run || '';
    if (step.shell) base.shell = step.shell;
  }
  if (step.workingDirectory) base['working-directory'] = step.workingDirectory;
  if (step.condition) base.if = step.condition;
  if (step.continueOnError) base['continue-on-error'] = true;
  const env = renderEnv(wf, step.env, 'github');
  if (env) base.env = env;
  return base;
}

function githubTrigger(t: Trigger): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  switch (t.type) {
    case 'push':
      return { push: branchFilter(t) };
    case 'pull_request':
      return { pull_request: branchFilter(t) };
    case 'pull_request_target':
      return { pull_request_target: branchFilter(t) };
    case 'tag':
      return { push: { ...branchFilter({ ...t, branches: undefined }), tags: t.tags } };
    case 'schedule':
      return { schedule: [{ cron: t.cron || '0 0 * * *' }] };
    case 'workflow_dispatch': {
      const disp: Record<string, unknown> = {};
      if (t.inputs?.length) {
        disp.inputs = Object.fromEntries(
          t.inputs.map((i) => [
            i.name,
            {
              description: i.description || '',
              ...(i.required ? { required: true } : {}),
              ...(i.default ? { default: i.default } : {}),
            },
          ]),
        );
      }
      return { workflow_dispatch: disp };
    }
    case 'release':
      return { release: { types: ['published'] } };
    case 'deployment':
      return { deployment: {} };
    default:
      return o;
  }
}

function githubJob(job: Job, wf: Workflow, ctx: GenerateContext): [string, Record<string, unknown>] {
  const key = jobKey(wf, job.id);
  const j: Record<string, unknown> = {};
  if (job.runsOn) j['runs-on'] = job.runsOn;
  if (job.needs?.length) {
    j.needs = job.needs.filter((id) => wf.jobs.some((jj) => jj.id === id)).map((id) => jobKey(wf, id));
  }
  if (job.condition) j.if = job.condition;
  if (job.container) j.container = renderContainer(job.container, wf, 'github');
  const services = renderServices(job.services, wf, 'github');
  if (services) j.services = services;
  const env = renderEnv(wf, job.env, 'github');
  if (env) j.env = env;
  if (job.strategy?.values && Object.keys(job.strategy.values).length) {
    const m: Record<string, unknown> = { matrix: job.strategy.values };
    if (job.strategy.failFast === false) m['fail-fast'] = false;
    if (job.strategy.maxParallel) m['max-parallel'] = job.strategy.maxParallel;
    if (job.strategy.exclude?.length) m.exclude = job.strategy.exclude;
    j.strategy = m;
  }
  if (job.timeout) j['timeout-minutes'] = job.timeout;
  if (job.concurrency) j.concurrency = job.concurrency;
  if (job.permissions && Object.keys(job.permissions).length) j.permissions = job.permissions;
  if (job.outputs && Object.keys(job.outputs).length) j.outputs = job.outputs;
  if (job.deploy) {
    j.environment = job.deploy.url
      ? { name: job.deploy.environment, url: job.deploy.url }
      : job.deploy.environment;
  }
  j.steps = job.steps
    .map((s) => githubStep(s, wf, ctx))
    .filter((s): s is Record<string, unknown> => s !== null);
  return [key, j];
}

function generate(wf: Workflow, ctx: GenerateContext): string {
  const root: Record<string, unknown> = { name: wf.name };
  if (wf.description) root.description = wf.description;

  const on: Record<string, unknown> = {};
  for (const t of wf.triggers.filter((t) => t.enabled)) {
    const part = githubTrigger(t);
    Object.assign(on, part);
  }
  root.on = Object.keys(on).length ? on : [];

  const jobs: Record<string, unknown> = {};
  for (const job of wf.jobs.filter((j) => j.enabled)) {
    const [k, v] = githubJob(job, wf, ctx);
    jobs[k] = v;
  }
  root.jobs = jobs;

  if (wf.concurrency) root.concurrency = wf.concurrency;
  if (wf.permissions && Object.keys(wf.permissions).length) root.permissions = wf.permissions;

  return `# Generated by CI/CD Workflow Generator — GitHub Actions\n${toYaml(root)}`;
}

// --- Reverse parser for import (best-effort, GitHub Actions YAML) ---
function cleanTrigger(t: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(t)) {
    if (v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0)) out[k] = v;
  }
  return out;
}

function parse(text: string): Workflow | null {
  try {
    const doc = YAML.parse(text);
    if (!doc || typeof doc !== 'object') return null;

    const name = typeof doc.name === 'string' ? doc.name : 'Imported Workflow';
    const jobsObj = doc.jobs ?? {};
    const jobs: Job[] = Object.entries(jobsObj).map(([key, j]: [string, any]) => {
      const job: Job = {
        id: newId('job'),
        name: j.name || key,
        enabled: true,
        runsOn: j['runs-on'],
        needs: Array.isArray(j.needs) ? j.needs : j.needs ? [j.needs] : undefined,
        steps: [],
      };
      if (j.env) job.env = j.env;
      if (j.strategy?.matrix) {
        job.strategy = { values: j.strategy.matrix };
        if (j['max-parallel']) job.strategy.maxParallel = j['max-parallel'];
      }
      if (j['timeout-minutes']) job.timeout = j['timeout-minutes'];
      if (j.container)
        job.container = { image: typeof j.container === 'string' ? j.container : j.container.image };
      if (j.steps) {
        job.steps = j.steps.map((s: any): Step => {
          const step: Step = {
            id: newId('step'),
            name: s.name || '',
            enabled: true,
            type: 'run',
            run: '',
          };
          if (s.uses) {
            step.type = 'uses';
            const [ref, ver] = String(s.uses).split('@');
            step.uses = ref;
            step.version = ver;
            if (s.with) step.with = s.with;
          }
          if (s.run) {
            step.run = s.run;
            if (s.shell) step.shell = s.shell;
          }
          if (s.if) step.condition = s.if;
          if (s.env) step.env = s.env;
          if (s['continue-on-error']) step.continueOnError = true;
          return step;
        });
      }
      return job;
    });

    if (jobs.length === 0) return null;

    const on = doc.on ?? doc['on'];
    const triggers: Trigger[] = [];
    const add = (type: Trigger['type'], extra: Record<string, unknown> = {}) =>
      triggers.push({ id: newId('trg'), type, enabled: true, ...extra });
    if (on) {
      if (typeof on === 'string') add(on as Trigger['type']);
      else if (Array.isArray(on)) on.forEach((t: string) => add(t as Trigger['type']));
      else {
        for (const [k, v] of Object.entries(on)) {
          if (k === 'push')
            add('push', cleanTrigger({ branches: (v as any)?.branches, paths: (v as any)?.paths, tags: (v as any)?.tags }));
          else if (k === 'pull_request')
            add('pull_request', cleanTrigger({ branches: (v as any)?.branches, paths: (v as any)?.paths }));
          else if (k === 'pull_request_target')
            add('pull_request_target', cleanTrigger({ branches: (v as any)?.branches }));
          else if (k === 'schedule')
            add('schedule', { cron: Array.isArray(v) ? (v[0] as any)?.cron : (v as any)?.cron });
          else if (k === 'workflow_dispatch') add('workflow_dispatch');
          else if (k === 'release') add('release');
          else if (k === 'deployment') add('deployment');
        }
      }
    }
    if (triggers.length === 0)
      triggers.push({ id: newId('trg'), type: 'push', enabled: true, branches: ['main'] });

    return {
      id: newId('wf'),
      name,
      provider: 'github',
      triggers,
      jobs,
      variables: [],
      secrets: [],
      artifacts: [],
      caches: [],
      defaultBranch: 'main',
    };
  } catch {
    return null;
  }
}

export const githubProvider: ProviderAdapter = {
  meta,
  schema,
  generate,
  parse,
};

export { githubProvider as default };
