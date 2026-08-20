// Core domain types for the CI/CD Workflow Generator.
// These are provider-agnostic; each provider adapter interprets them.

export type ProviderId =
  | 'github'
  | 'gitlab'
  | 'jenkins'
  | 'circleci'
  | 'bitbucket'
  | 'azure'
  | 'custom';

export type StepType = 'run' | 'uses' | 'function' | 'docker' | 'action';

export type TriggerType =
  | 'push'
  | 'pull_request'
  | 'pull_request_target'
  | 'tag'
  | 'schedule'
  | 'workflow_dispatch'
  | 'release'
  | 'manual'
  | 'merge'
  | 'deployment';

export interface Variable {
  id: string;
  name: string;
  value: string;
  /** Mark as secret so it is rendered as ${{ secrets.X }} and hidden in UI */
  isSecret?: boolean;
  description?: string;
}

export interface Secret {
  id: string;
  name: string;
  value: string;
  description?: string;
}

export interface StepEnvVar {
  key: string;
  value: string;
}

export interface Step {
  id: string;
  name: string;
  type: StepType;
  enabled: boolean;
  /** Action reference, e.g. actions/checkout@v4 */
  uses?: string;
  /** Inline action version when using the action library */
  version?: string;
  /** Action inputs */
  with?: Record<string, string>;
  /** Raw shell script for `run` steps */
  run?: string;
  /** Reference to a reusable function in the Function Library */
  functionId?: string;
  /** Arguments passed to the reusable function */
  functionArgs?: Record<string, string>;
  shell?: string;
  workingDirectory?: string;
  env?: Record<string, string>;
  condition?: string;
  continueOnError?: boolean;
}

export interface MatrixStrategy {
  /** axis name -> values */
  values: Record<string, string[]>;
  failFast?: boolean;
  maxParallel?: number;
  /** allow manual matrix exclusions */
  exclude?: Array<Record<string, string>>;
}

export interface ContainerConfig {
  image: string;
  credentials?: { username: string; password: string };
  env?: Record<string, string>;
  ports?: string[];
}

export interface ServiceConfig extends ContainerConfig {
  name: string;
}

export interface Job {
  id: string;
  name: string;
  enabled: boolean;
  runsOn?: string;
  container?: ContainerConfig;
  services?: ServiceConfig[];
  /** ids/names of jobs this job depends on */
  needs?: string[];
  steps: Step[];
  env?: Record<string, string>;
  strategy?: MatrixStrategy;
  condition?: string;
  timeout?: number;
  concurrency?: string;
  permissions?: Record<string, string>;
  outputs?: Record<string, string>;
  /** used by the Deployment grouping */
  deploy?: {
    environment: string;
    url?: string;
    strategy?: 'direct' | 'rolling' | 'blue-green';
  };
}

export interface Trigger {
  id: string;
  type: TriggerType;
  enabled: boolean;
  branches?: string[];
  branchesIgnore?: string[];
  paths?: string[];
  pathsIgnore?: string[];
  tags?: string[];
  tagsIgnore?: string[];
  cron?: string;
  /** inputs for workflow_dispatch / manual */
  inputs?: Array<{ name: string; description?: string; default?: string; required?: boolean }>;
  /** condition expression */
  condition?: string;
}

export interface Artifact {
  id: string;
  name: string;
  path: string;
  retentionDays?: number;
  ifNoFilesFound?: 'warn' | 'error' | 'ignore';
}

export interface CacheConfig {
  id: string;
  name: string;
  key: string;
  paths: string[];
}

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  provider: ProviderId;
  triggers: Trigger[];
  jobs: Job[];
  variables: Variable[];
  secrets: Secret[];
  artifacts: Artifact[];
  caches: CacheConfig[];
  concurrency?: string;
  permissions?: Record<string, string>;
  defaultBranch?: string;
}

// ---- Reusable Function System ----

export type FunctionLanguage =
  | 'shell'
  | 'yaml'
  | 'json'
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'docker'
  | 'custom';

export interface ReusableFunction {
  id: string;
  name: string;
  description?: string;
  language: FunctionLanguage;
  /** parameter definitions */
  params: Array<{ name: string; default?: string; description?: string; required?: boolean }>;
  /** environment variables used inside the function */
  env?: Record<string, string>;
  /** secrets referenced by the function */
  secrets?: string[];
  /** return value description */
  returns?: string;
  /** actual implementation body (language-specific) */
  body: string;
  /** tags / category */
  tags?: string[];
  builtin?: boolean;
}

// ---- Action Library ----

export interface ActionDef {
  id: string;
  ref: string;
  version: string;
  description?: string;
  provider: ProviderId | 'common';
  category?: string;
  inputs?: Array<{ name: string; description?: string; default?: string }>;
}

// ---- Templates ----

export interface Template {
  id: string;
  name: string;
  description?: string;
  provider: ProviderId;
  category: string;
  tags?: string[];
  /** factory that builds a Workflow */
  build: () => Workflow;
  builtin?: boolean;
}

// ---- Validation ----

export type ValidationSeverity = 'error' | 'warning' | 'success';

export interface ValidationIssue {
  id: string;
  severity: ValidationSeverity;
  /** i18n message key (rendered via t()); falls back to `message` */
  key?: string;
  /** interpolation params for the translated message */
  params?: Record<string, string | number>;
  /** plain-English fallback */
  message: string;
  /** node id to focus when clicked */
  targetId?: string;
}

// Generic node reference used by the graph + tree
export type NodeKind = 'workflow' | 'trigger' | 'job' | 'step' | 'deployment';
