import type { ProviderId, TriggerType, Workflow } from '@/types';
import type { GenerateContext } from './shared';

export interface ProviderMeta {
  id: ProviderId;
  name: string;
  tagline: string;
  language: 'yaml' | 'groovy' | 'json';
  fileExtension: string;
  fileName: string;
  /** tailwind classes for the brand chip */
  badge: string;
  /** single-char / short glyph used in compact spots */
  glyph: string;
}

export interface ProviderSchema {
  triggers: Array<{ type: TriggerType; label: string; supports: Array<string> }>;
  runnerOptions: string[];
  supports: {
    matrix: boolean;
    concurrency: boolean;
    cache: boolean;
    artifacts: boolean;
    services: boolean;
    permissions: boolean;
    manualTrigger: boolean;
    container: boolean;
    deployment: boolean;
  };
}

export interface ProviderAdapter {
  meta: ProviderMeta;
  schema: ProviderSchema;
  generate(wf: Workflow, ctx: GenerateContext): string;
  parse?(text: string, ctx: GenerateContext): Workflow | null;
}

export const PROVIDER_LANGUAGE: Record<ProviderId, string> = {
  github: 'yaml',
  gitlab: 'yaml',
  jenkins: 'groovy',
  circleci: 'yaml',
  bitbucket: 'yaml',
  azure: 'yaml',
  custom: 'yaml',
};
