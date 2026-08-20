import type { ReusableFunction, Workflow } from '@/types';
import { getProvider } from '@/providers';
import { actionLibrary } from './actions';
import type { CodeMode } from '@/store/useStore';

export interface GeneratedCode {
  code: string;
  language: string;
  fileName: string;
}

export function generateCode(
  wf: Workflow,
  functions: ReusableFunction[],
  mode: CodeMode,
): GeneratedCode {
  const provider = getProvider(wf.provider);
  const ctx = { functions, actions: actionLibrary };
  if (mode === 'json') {
    return {
      code: JSON.stringify(wf, null, 2),
      language: 'json',
      fileName: `${provider.meta.fileName.replace(/\.\w+$/, '')}.json`,
    };
  }
  return {
    code: provider.generate(wf, ctx),
    language: provider.meta.language,
    fileName: provider.meta.fileName,
  };
}
