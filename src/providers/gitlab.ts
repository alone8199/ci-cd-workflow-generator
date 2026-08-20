import type { Job, Step, Trigger, Workflow } from '@/types';
import { toYaml } from '@/lib/yaml';
import { newId, slug } from '@/lib/id';
import type { ProviderAdapter, ProviderMeta, ProviderSchema } from './types';
import {
  branchFilter,
  expandFunction,
  findFunction,
  GenerateContext,
  renderContainer,
  renderEnv,
  renderServices,
  slugifyName,
} from './shared';

const meta: ProviderMeta = {
  id: 'gitlab',
  name: 'GitLab CI/CD',
  tagline: 'YAML pipeline for GitLab CI',
  language: 'yaml',
  fileExtension: 'yml',
  fileName: '.gitlab-ci.yml',
  badge: 'bg-orange-500 text-white',
  glyph: 'GL',
};

const schema: ProviderSchema = {
  triggers: [
    { type: 'push', label: 'Push', supports: ['branches', 'paths'] },
    { type: 'pull_request', label: 'Merge Request', supports: ['branches', 'paths'] },
    { type: 'tag', label: 'Tag', supports: ['tags'] },
    { type: 'schedule', label: 'Schedule', supports: ['cron'] },
    { type: 'workflow_dispatch', label: 'Manual', supports: ['manual'] },
    { type: 'release', label: 'Release', supports: [] },
  ],
  runnerOptions: ['linux', 'windows', 'macos', 'docker', 'saas-linux-small-amd64'],
  supports: {
    matrix: true,
    concurrency: true,
    cache: true,
    artifacts: true,
    services: true,
    permissions: false,
    manualTrigger: true,
    container: true,
    deployment: true,
  },
};

function stageFor(name: string, idx: number): string {
  const n = name.toLowerCase();
  if (n.includes('build') || n.includes('compile')) return 'build';
  if (n.includes('test') || n.includes('lint') || n.includes('check')) return 'test';
  if (n.includes('deploy') || n.includes('release') || n.includes('publish') || n.includes('push')) return 'deploy';
  return `stage-${idx + 1}`;
}

function gitlabStepScript(step: Step, wf: Workflow, ctx: GenerateContext): string[] {
  if (!step.enabled) return [];
  if (step.type === 'uses' || step.type === 'action') {
    return [`# uses: ${step.uses}${step.version ? '@' + step.version : ''} (GitLab has no marketplace actions)`];
  }
  if (step.type === 'function' && step.functionId) {
    const fn = findFunction(ctx, step.functionId);
    return expandFunction(fn, step.functionArgs).split('\n').filter(Boolean);
  }
  return (step.run || '').split('\n').filter((l) => l.trim().length > 0);
}

function gitlabJob(job: Job, wf: Workflow, ctx: GenerateContext, idx: number): [string, Record<string, unknown>] {
  const name = slugifyName(job.name);
  const j: Record<string, unknown> = {};
  j.stage = stageFor(job.name, idx);
  const script = job.steps.flatMap((s) => gitlabStepScript(s, wf, ctx));
  j.script = script.length ? script : ['echo "no steps"'];
  if (job.container) j.image = job.container.image;
  const services = renderServices(job.services, wf, 'gitlab');
  if (services) j.services = services;
  const env = renderEnv(wf, job.env, 'gitlab');
  if (env) j.variables = env;
  if (job.needs?.length) j.needs = job.needs.map((id) => slugifyName(wf.jobs.find((x) => x.id === id)?.name || id));
  if (job.runsOn) j.tags = [job.runsOn];
  if (job.timeout) j.timeout = `${job.timeout} minutes`;
  if (job.strategy?.values) {
    const matrix: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(job.strategy.values)) matrix[k] = v;
    j.parallel = { matrix: [matrix] };
  }
  if (job.condition) j.rules = [{ if: job.condition }];
  if (job.deploy) j.environment = job.deploy.environment;
  return [name, j];
}

function gitlabWorkflow(triggers: Trigger[]): Record<string, unknown> | undefined {
  const rules: Record<string, string>[] = [];
  const seen = new Set<string>();
  for (const t of triggers.filter((t) => t.enabled)) {
    let src = '';
    if (t.type === 'push' || t.type === 'tag') src = 'push';
    else if (t.type === 'pull_request') src = 'merge_request_event';
    else if (t.type === 'schedule') src = 'schedule';
    else if (t.type === 'workflow_dispatch' || t.type === 'manual') src = 'web';
    else if (t.type === 'release') src = 'pipeline';
    if (src && !seen.has(src)) {
      seen.add(src);
      rules.push({ if: `$CI_PIPELINE_SOURCE == "${src}"` });
    }
  }
  return rules.length ? { workflow: { rules } } : undefined;
}

function generate(wf: Workflow, ctx: GenerateContext): string {
  const root: Record<string, unknown> = {};
  const wfRules = gitlabWorkflow(wf.triggers);
  if (wfRules) Object.assign(root, wfRules);

  const stages: string[] = [];
  wf.jobs.forEach((job, i) => {
    if (!job.enabled) return;
    const st = stageFor(job.name, i);
    if (!stages.includes(st)) stages.push(st);
  });
  if (stages.length) root.stages = stages;

  const variables = renderEnv(wf, Object.fromEntries(wf.variables.map((v) => [v.name, v.value])), 'gitlab');
  if (variables) root.variables = variables;

  const jobs: Record<string, unknown> = {};
  wf.jobs.forEach((job, i) => {
    if (!job.enabled) return;
    const [k, v] = gitlabJob(job, wf, ctx, i);
    jobs[k] = v;
  });
  Object.assign(root, jobs);

  return `# Generated by CI/CD Workflow Generator — GitLab CI\n${toYaml(root)}`;
}

void slug;
void branchFilter;

export const gitlabProvider: ProviderAdapter = {
  meta,
  schema,
  generate,
};

export { gitlabProvider as default };
