import type { ProviderId } from '@/types';
import type { ProviderAdapter } from './types';
import { githubProvider } from './github';
import { gitlabProvider } from './gitlab';
import { jenkinsProvider } from './jenkins';
import { circleciProvider } from './circleci';
import { bitbucketProvider } from './bitbucket';
import { azureProvider } from './azure';
import { customProvider } from './custom';

export const providers: Record<ProviderId, ProviderAdapter> = {
  github: githubProvider,
  gitlab: gitlabProvider,
  jenkins: jenkinsProvider,
  circleci: circleciProvider,
  bitbucket: bitbucketProvider,
  azure: azureProvider,
  custom: customProvider,
};

export const providerList = Object.values(providers);

export function getProvider(id: ProviderId): ProviderAdapter {
  return providers[id] ?? githubProvider;
}

export type { ProviderAdapter, ProviderMeta, ProviderSchema } from './types';
export type { GenerateContext, ActionDef } from './shared';
