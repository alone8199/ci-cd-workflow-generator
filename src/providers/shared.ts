import type {
  ActionDef,
  ContainerConfig,
  ProviderId,
  ReusableFunction,
  ServiceConfig,
  Workflow,
} from '@/types';

export type { ActionDef };

export interface GenerateContext {
  functions: ReusableFunction[];
  actions: ActionDef[];
}

export function getSecretNames(wf: Workflow): Set<string> {
  return new Set(wf.secrets.map((s) => s.name));
}

/** Render a secret reference using the platform-specific syntax. */
export function wrapSecretValue(provider: ProviderId, name: string): string {
  switch (provider) {
    case 'github':
      return `\${{ secrets.${name} }}`;
    case 'gitlab':
    case 'circleci':
    case 'bitbucket':
      return `\${${name}}`;
    case 'azure':
      return `$(${name})`;
    case 'jenkins':
      return `\${env.${name}}`;
    case 'custom':
      return `\${{ ${name} }}`;
  }
}

/** Convert an env record into one with platform-correct secret references. */
export function renderEnv(
  wf: Workflow,
  env: Record<string, string> | undefined,
  provider: ProviderId,
): Record<string, string> | undefined {
  if (!env || Object.keys(env).length === 0) return undefined;
  const secrets = getSecretNames(wf);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(env)) {
    const trimmed = v.trim();
    out[k] = secrets.has(trimmed) ? wrapSecretValue(provider, trimmed) : v;
  }
  return out;
}

/** Expand a reusable function body, substituting parameters from args. */
export function expandFunction(
  fn: ReusableFunction | undefined,
  args: Record<string, string> | undefined,
): string {
  if (!fn) return '';
  let body = fn.body;
  for (const p of fn.params) {
    const val = args?.[p.name] ?? p.default ?? '';
    body = body
      .split(`{{${p.name}}}`)
      .join(val)
      .split(`\${{ inputs.${p.name} }}`)
      .join(val);
  }
  return body;
}

export function findFunction(ctx: GenerateContext, id: string): ReusableFunction | undefined {
  return ctx.functions.find((f) => f.id === id);
}

export function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'job'
  );
}

/** Generate a stable, unique job key from its display name. */
export function jobKey(wf: Workflow, jobId: string): string {
  const job = wf.jobs.find((j) => j.id === jobId);
  if (!job) return jobId;
  const base = slugifyName(job.name);
  let key = base;
  let i = 2;
  const used = new Set(
    wf.jobs.filter((j) => j.id !== jobId).map((j) => slugifyName(j.name)),
  );
  while (used.has(key)) {
    key = `${base}-${i++}`;
  }
  return key;
}

export function renderContainer(
  c: ContainerConfig,
  wf: Workflow,
  provider: ProviderId,
): Record<string, unknown> {
  const out: Record<string, unknown> = { image: c.image };
  if (c.credentials) {
    out.credentials = {
      username: wrapSecretValue(provider, c.credentials.username) ?? c.credentials.username,
      password: wrapSecretValue(provider, c.credentials.password) ?? c.credentials.password,
    };
  }
  const env = renderEnv(wf, c.env, provider);
  if (env) out.env = env;
  if (c.ports?.length) out.ports = c.ports;
  return out;
}

export function renderServices(
  services: ServiceConfig[] | undefined,
  wf: Workflow,
  provider: ProviderId,
): Record<string, unknown> | undefined {
  if (!services || services.length === 0) return undefined;
  const out: Record<string, unknown> = {};
  for (const s of services) {
    const { name, ...rest } = s;
    out[name] = renderContainer(rest, wf, provider);
  }
  return out;
}

export function branchFilter(t: {
  branches?: string[];
  branchesIgnore?: string[];
  paths?: string[];
  pathsIgnore?: string[];
  tags?: string[];
  tagsIgnore?: string[];
}): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  if (t.branches?.length) o.branches = t.branches;
  if (t.branchesIgnore?.length) o['branches-ignore'] = t.branchesIgnore;
  if (t.paths?.length) o.paths = t.paths;
  if (t.pathsIgnore?.length) o['paths-ignore'] = t.pathsIgnore;
  if (t.tags?.length) o.tags = t.tags;
  if (t.tagsIgnore?.length) o['tags-ignore'] = t.tagsIgnore;
  return o;
}
