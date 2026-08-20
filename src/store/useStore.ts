import { create } from 'zustand';
import { t as tt } from '@/i18n';
import type {
  Artifact,
  CacheConfig,
  Job,
  NodeKind,
  ProviderId,
  ReusableFunction,
  Secret,
  Step,
  StepType,
  Template,
  Trigger,
  TriggerType,
  Variable,
  Workflow,
} from '@/types';
import { newId, slug } from '@/lib/id';
import { buildDemoWorkflow, templates as builtinTemplates } from '@/lib/templates';
import { defaultFunctions } from '@/lib/functions';
import { getProvider } from '@/providers';
import { actionLibrary } from '@/lib/actions';

export type Selection = { kind: NodeKind; id: string };
export type Theme = 'light' | 'dark' | 'system';
export type CodeMode = 'native' | 'json';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info';
}

export interface RecentItem {
  id: string;
  name: string;
  provider: ProviderId;
  updatedAt: number;
}

interface StoreState {
  workflow: Workflow;
  past: Workflow[];
  future: Workflow[];
  functions: ReusableFunction[];
  userTemplates: Template[];
  recent: Workflow[];
  selection: Selection;
  theme: Theme;
  view: 'landing' | 'workspace';
  codeMode: CodeMode;
  manual: boolean;
  manualCode: string;
  toasts: Toast[];
  hydrated: boolean;

  // selection
  select: (kind: NodeKind, id: string) => void;

  // workflow-level
  loadDemo: () => void;
  newWorkflow: (provider?: ProviderId) => void;
  setProvider: (provider: ProviderId) => void;
  updateWorkflow: (patch: Partial<Workflow>) => void;
  renameWorkflow: (name: string) => void;

  // triggers
  addTrigger: (type?: TriggerType) => void;
  updateTrigger: (id: string, patch: Partial<Trigger>) => void;
  deleteTrigger: (id: string) => void;
  duplicateTrigger: (id: string) => void;
  toggleTrigger: (id: string) => void;

  // jobs
  addJob: (afterId?: string) => void;
  updateJob: (id: string, patch: Partial<Job>) => void;
  deleteJob: (id: string) => void;
  duplicateJob: (id: string) => void;
  toggleJob: (id: string) => void;
  moveJob: (id: string, dir: -1 | 1) => void;
  reorderJobs: (activeId: string, overId: string) => void;

  // steps
  addStep: (jobId: string, type?: StepType, afterId?: string) => void;
  updateStep: (jobId: string, stepId: string, patch: Partial<Step>) => void;
  deleteStep: (jobId: string, stepId: string) => void;
  duplicateStep: (jobId: string, stepId: string) => void;
  toggleStep: (jobId: string, stepId: string) => void;
  moveStep: (jobId: string, stepId: string, dir: -1 | 1) => void;
  reorderSteps: (jobId: string, activeId: string, overId: string) => void;
  moveStepToJob: (stepId: string, fromJobId: string, toJobId: string, index?: number) => void;

  // env / secrets / artifacts / caches
  addVariable: () => void;
  updateVariable: (id: string, patch: Partial<Variable>) => void;
  deleteVariable: (id: string) => void;
  addSecret: () => void;
  updateSecret: (id: string, patch: Partial<Secret>) => void;
  deleteSecret: (id: string) => void;
  addArtifact: () => void;
  updateArtifact: (id: string, patch: Partial<Artifact>) => void;
  deleteArtifact: (id: string) => void;
  addCache: () => void;
  updateCache: (id: string, patch: Partial<CacheConfig>) => void;
  deleteCache: (id: string) => void;

  // functions
  addFunction: (fn?: Partial<ReusableFunction>) => void;
  updateFunction: (id: string, patch: Partial<ReusableFunction>) => void;
  deleteFunction: (id: string) => void;
  duplicateFunction: (id: string) => void;

  // templates
  saveAsTemplate: (name: string, description: string, category: string) => void;
  deleteUserTemplate: (id: string) => void;
  useTemplate: (tpl: Template) => void;

  // import / export
  importWorkflow: (text: string) => { ok: boolean; error?: string };
  exportText: () => string;
  loadWorkflow: (wf: Workflow) => void;

  // code editing
  setCodeMode: (mode: CodeMode) => void;
  setManualCode: (code: string) => void;
  clearManual: () => void;
  syncFromCode: () => void;

  // history
  undo: () => void;
  redo: () => void;

  // theme + toasts
  setTheme: (t: Theme) => void;
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;

  addRecent: (wf: Workflow) => void;
  enterWorkspace: () => void;
  goHome: () => void;
}

const STORAGE_KEY = 'cicd_generator_v1';

function clone<T>(v: T): T {
  return typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v));
}

/** Build a completely blank workflow (no triggers, no jobs). */
export function buildEmptyWorkflow(provider: ProviderId = 'github', name = 'My Workflow'): Workflow {
  return {
    id: newId('wf'),
    name,
    provider,
    triggers: [],
    jobs: [],
    variables: [],
    secrets: [],
    artifacts: [],
    caches: [],
    defaultBranch: 'main',
  };
}

function loadPersisted(): Partial<StoreState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function persist(state: StoreState) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        workflow: state.workflow,
        functions: state.functions,
        userTemplates: state.userTemplates,
        recent: state.recent,
        theme: state.theme,
      }),
    );
  } catch {
    /* ignore quota */
  }
}

const persisted = typeof window !== 'undefined' ? loadPersisted() : {};

export const useStore = create<StoreState>((set, get) => {
  // commit a mutation with undo history; resets manual code editing
  const commit = (recipe: (wf: Workflow) => void) => {
    const cur = get().workflow;
    const next = clone(cur);
    recipe(next);
    set((s) => ({
      workflow: next,
      past: [...s.past, cur].slice(-60),
      future: [],
      manual: false,
      manualCode: '',
    }));
    persist(get());
  };

  const initialWF = persisted.workflow ?? buildEmptyWorkflow();

  return {
    workflow: initialWF,
    past: [],
    future: [],
    functions: persisted.functions?.length ? persisted.functions : defaultFunctions(),
    userTemplates: persisted.userTemplates ?? [],
    recent: persisted.recent ?? [],
    selection: { kind: 'workflow', id: initialWF.id },
    theme: persisted.theme ?? 'system',
    view: 'workspace',
    codeMode: 'native',
    manual: false,
    manualCode: '',
    toasts: [],
    hydrated: false,

    select: (kind, id) => set({ selection: { kind, id } }),

    loadDemo: () => {
      const wf = buildDemoWorkflow();
      set((s) => ({ workflow: wf, past: [...s.past, s.workflow].slice(-60), future: [], selection: { kind: 'workflow', id: wf.id }, manual: false, manualCode: '' }));
      get().addRecent(wf);
      persist(get());
    },

    newWorkflow: (provider = 'github') => {
      const wf = buildEmptyWorkflow(provider, 'Untitled Workflow');
      set((s) => ({ workflow: wf, past: [...s.past, s.workflow].slice(-60), future: [], selection: { kind: 'workflow', id: wf.id }, manual: false, manualCode: '' }));
      get().addRecent(wf);
      persist(get());
    },

    setProvider: (provider) =>
      commit((wf) => {
        wf.provider = provider;
      }),

    updateWorkflow: (patch) => commit((wf) => Object.assign(wf, patch)),
    renameWorkflow: (name) => commit((wf) => (wf.name = name)),

    addTrigger: (type = 'push') =>
      commit((wf) => {
        wf.triggers.push({ id: newId('trg'), type, enabled: true, branches: type === 'push' ? ['main'] : undefined });
      }),
    updateTrigger: (id, patch) =>
      commit((wf) => {
        const trg = wf.triggers.find((t) => t.id === id);
        if (trg) Object.assign(trg, patch);
      }),
    deleteTrigger: (id) =>
      commit((wf) => {
        wf.triggers = wf.triggers.filter((t) => t.id !== id);
      }),
    duplicateTrigger: (id) =>
      commit((wf) => {
        const trg = wf.triggers.find((t) => t.id === id);
        if (trg) wf.triggers.push({ ...clone(trg), id: newId('trg') });
      }),
    toggleTrigger: (id) =>
      commit((wf) => {
        const trg = wf.triggers.find((t) => t.id === id);
        if (trg) trg.enabled = !trg.enabled;
      }),

    addJob: (afterId) =>
      commit((wf) => {
        const job: Job = { id: newId('job'), name: `job-${wf.jobs.length + 1}`, enabled: true, runsOn: 'ubuntu-latest', steps: [] };
        if (afterId) {
          const idx = wf.jobs.findIndex((j) => j.id === afterId);
          wf.jobs.splice(idx + 1, 0, job);
        } else wf.jobs.push(job);
        set({ selection: { kind: 'job', id: job.id } });
      }),
    updateJob: (id, patch) =>
      commit((wf) => {
        const job = wf.jobs.find((j) => j.id === id);
        if (job) Object.assign(job, patch);
      }),
    deleteJob: (id) =>
      commit((wf) => {
        wf.jobs = wf.jobs.filter((j) => j.id !== id);
        wf.jobs.forEach((j) => (j.needs = (j.needs ?? []).filter((n) => n !== id)));
      }),
    duplicateJob: (id) =>
      commit((wf) => {
        const job = wf.jobs.find((j) => j.id === id);
        if (!job) return;
        const copy: Job = { ...clone(job), id: newId('job'), name: `${job.name}-copy`, steps: job.steps.map((s) => ({ ...clone(s), id: newId('step') })) };
        const idx = wf.jobs.findIndex((j) => j.id === id);
        wf.jobs.splice(idx + 1, 0, copy);
      }),
    toggleJob: (id) =>
      commit((wf) => {
        const job = wf.jobs.find((j) => j.id === id);
        if (job) job.enabled = !job.enabled;
      }),
    moveJob: (id, dir) =>
      commit((wf) => {
        const idx = wf.jobs.findIndex((j) => j.id === id);
        const swap = idx + dir;
        if (swap < 0 || swap >= wf.jobs.length) return;
        [wf.jobs[idx], wf.jobs[swap]] = [wf.jobs[swap], wf.jobs[idx]];
      }),
    reorderJobs: (activeId, overId) =>
      commit((wf) => {
        if (activeId === overId) return;
        const from = wf.jobs.findIndex((j) => j.id === activeId);
        const to = wf.jobs.findIndex((j) => j.id === overId);
        if (from < 0 || to < 0) return;
        const [moved] = wf.jobs.splice(from, 1);
        wf.jobs.splice(to, 0, moved);
      }),

    addStep: (jobId, type = 'run', afterId) =>
      commit((wf) => {
        const job = wf.jobs.find((j) => j.id === jobId);
        if (!job) return;
        const step: Step = {
          id: newId('step'),
          name: type === 'uses' ? 'Action' : type === 'function' ? 'Function' : 'Run',
          type,
          enabled: true,
          run: '',
        };
        if (type === 'uses') {
          step.uses = 'actions/checkout';
          step.version = 'v4';
        }
        if (afterId) {
          const idx = job.steps.findIndex((s) => s.id === afterId);
          job.steps.splice(idx + 1, 0, step);
        } else job.steps.push(step);
        set({ selection: { kind: 'step', id: step.id } });
      }),
    updateStep: (jobId, stepId, patch) =>
      commit((wf) => {
        const job = wf.jobs.find((j) => j.id === jobId);
        const step = job?.steps.find((s) => s.id === stepId);
        if (step) Object.assign(step, patch);
      }),
    deleteStep: (jobId, stepId) =>
      commit((wf) => {
        const job = wf.jobs.find((j) => j.id === jobId);
        if (job) job.steps = job.steps.filter((s) => s.id !== stepId);
      }),
    duplicateStep: (jobId, stepId) =>
      commit((wf) => {
        const job = wf.jobs.find((j) => j.id === jobId);
        const step = job?.steps.find((s) => s.id === stepId);
        if (!job || !step) return;
        const copy = { ...clone(step), id: newId('step') };
        const idx = job.steps.findIndex((s) => s.id === stepId);
        job.steps.splice(idx + 1, 0, copy);
      }),
    toggleStep: (jobId, stepId) =>
      commit((wf) => {
        const job = wf.jobs.find((j) => j.id === jobId);
        const step = job?.steps.find((s) => s.id === stepId);
        if (step) step.enabled = !step.enabled;
      }),
    moveStep: (jobId, stepId, dir) =>
      commit((wf) => {
        const job = wf.jobs.find((j) => j.id === jobId);
        if (!job) return;
        const idx = job.steps.findIndex((s) => s.id === stepId);
        const swap = idx + dir;
        if (swap < 0 || swap >= job.steps.length) return;
        [job.steps[idx], job.steps[swap]] = [job.steps[swap], job.steps[idx]];
      }),
    moveStepToJob: (stepId, fromJobId, toJobId, index) =>
      commit((wf) => {
        const from = wf.jobs.find((j) => j.id === fromJobId);
        const to = wf.jobs.find((j) => j.id === toJobId);
        if (!from || !to) return;
        const idx = from.steps.findIndex((s) => s.id === stepId);
        if (idx < 0) return;
        const [step] = from.steps.splice(idx, 1);
        const insertAt = index ?? to.steps.length;
        to.steps.splice(insertAt, 0, step);
      }),
    reorderSteps: (jobId, activeId, overId) =>
      commit((wf) => {
        if (activeId === overId) return;
        const job = wf.jobs.find((j) => j.id === jobId);
        if (!job) return;
        const from = job.steps.findIndex((s) => s.id === activeId);
        const to = job.steps.findIndex((s) => s.id === overId);
        if (from < 0 || to < 0) return;
        const [moved] = job.steps.splice(from, 1);
        job.steps.splice(to, 0, moved);
      }),

    addVariable: () =>
      commit((wf) => wf.variables.push({ id: newId('var'), name: `VAR_${wf.variables.length + 1}`, value: '' })),
    updateVariable: (id, patch) =>
      commit((wf) => {
        const v = wf.variables.find((x) => x.id === id);
        if (v) Object.assign(v, patch);
      }),
    deleteVariable: (id) => commit((wf) => (wf.variables = wf.variables.filter((v) => v.id !== id))),

    addSecret: () => commit((wf) => wf.secrets.push({ id: newId('sec'), name: `SECRET_${wf.secrets.length + 1}`, value: '' })),
    updateSecret: (id, patch) =>
      commit((wf) => {
        const s = wf.secrets.find((x) => x.id === id);
        if (s) Object.assign(s, patch);
      }),
    deleteSecret: (id) => commit((wf) => (wf.secrets = wf.secrets.filter((s) => s.id !== id))),

    addArtifact: () =>
      commit((wf) => wf.artifacts.push({ id: newId('art'), name: `artifact-${wf.artifacts.length + 1}`, path: 'dist/', retentionDays: 7 })),
    updateArtifact: (id, patch) =>
      commit((wf) => {
        const a = wf.artifacts.find((x) => x.id === id);
        if (a) Object.assign(a, patch);
      }),
    deleteArtifact: (id) => commit((wf) => (wf.artifacts = wf.artifacts.filter((a) => a.id !== id))),

    addCache: () =>
      commit((wf) => wf.caches.push({ id: newId('cch'), name: `cache-${wf.caches.length + 1}`, key: 'cache-', paths: ['node_modules'] })),
    updateCache: (id, patch) =>
      commit((wf) => {
        const c = wf.caches.find((x) => x.id === id);
        if (c) Object.assign(c, patch);
      }),
    deleteCache: (id) => commit((wf) => (wf.caches = wf.caches.filter((c) => c.id !== id))),

    addFunction: (fn) => {
      const f: ReusableFunction = {
        id: newId('fn'),
        name: fn?.name ?? 'myFunction',
        description: fn?.description ?? '',
        language: fn?.language ?? 'shell',
        params: fn?.params ?? [],
        env: fn?.env ?? {},
        secrets: fn?.secrets ?? [],
        body: fn?.body ?? '',
        tags: fn?.tags ?? [],
      };
      set((s) => ({ functions: [...s.functions, f] }));
      persist(get());
    },
    updateFunction: (id, patch) => {
      set((s) => ({ functions: s.functions.map((f) => (f.id === id ? { ...f, ...patch } : f)) }));
      persist(get());
    },
    deleteFunction: (id) => {
      set((s) => ({ functions: s.functions.filter((f) => f.id !== id) }));
      persist(get());
    },
    duplicateFunction: (id) => {
      const f = get().functions.find((x) => x.id === id);
      if (!f) return;
      const copy = { ...clone(f), id: newId('fn'), name: `${f.name}-copy`, builtin: false };
      set((s) => ({ functions: [...s.functions, copy] }));
      persist(get());
    },

    saveAsTemplate: (name, description, category) => {
      const wf = clone(get().workflow);
      const tpl: Template = {
        id: newId('tpl'),
        name,
        description,
        provider: wf.provider,
        category: category || 'My Templates',
        tags: ['custom'],
        build: () => clone(wf),
      };
      set((s) => ({ userTemplates: [tpl, ...s.userTemplates] }));
      persist(get());
      get().pushToast({ title: tt('toast.templateSaved'), variant: 'success' });
    },
    deleteUserTemplate: (id) => {
      set((s) => ({ userTemplates: s.userTemplates.filter((t) => t.id !== id) }));
      persist(get());
    },
    useTemplate: (tpl) => {
      const wf = tpl.build();
      set((s) => ({ workflow: wf, past: [...s.past, s.workflow].slice(-60), future: [], selection: { kind: 'workflow', id: wf.id }, manual: false, manualCode: '' }));
      get().addRecent(wf);
      persist(get());
      get().pushToast({ title: tt('toast.loadedTemplate', { name: tpl.name }), variant: 'success' });
    },

    importWorkflow: (text) => {
      const wf = get().workflow;
      const provider = getProvider(wf.provider);
      if (provider.parse) {
        const parsed = provider.parse(text, { functions: get().functions, actions: actionLibrary });
        if (parsed) {
          set((s) => ({ workflow: parsed, past: [...s.past, s.workflow].slice(-60), future: [], selection: { kind: 'workflow', id: parsed.id }, manual: false, manualCode: '' }));
          get().addRecent(parsed);
          persist(get());
          get().pushToast({ title: tt('toast.imported'), variant: 'success' });
          return { ok: true };
        }
        // fall back to showing as custom code
        set({ manual: true, manualCode: text });
        get().pushToast({ title: tt('toast.customCode'), variant: 'info' });
        return { ok: false, error: 'unparseable' };
      }
      set({ manual: true, manualCode: text });
      get().pushToast({ title: tt('toast.noParser'), variant: 'info' });
      return { ok: false, error: 'no-parser' };
    },
    exportText: () => {
      const wf = get().workflow;
      const provider = getProvider(wf.provider);
      return provider.generate(wf, { functions: get().functions, actions: actionLibrary });
    },
    loadWorkflow: (wf) => {
      set((s) => ({ workflow: wf, past: [...s.past, s.workflow].slice(-60), future: [], selection: { kind: 'workflow', id: wf.id }, manual: false, manualCode: '' }));
      get().addRecent(wf);
      persist(get());
    },

    setCodeMode: (mode) => set({ codeMode: mode, manual: false, manualCode: '' }),
    setManualCode: (code) => {
      set({ manual: true, manualCode: code });
      const wf = get().workflow;
      const provider = getProvider(wf.provider);
      if (provider.parse) {
        const parsed = provider.parse(code, { functions: get().functions, actions: actionLibrary });
        if (parsed) {
          set({ workflow: parsed, past: get().past, future: [] });
        }
      }
    },
    clearManual: () => set({ manual: false, manualCode: '' }),

    syncFromCode: () => {
      const { manualCode } = get();
      const wf = get().workflow;
      const provider = getProvider(wf.provider);
      if (provider.parse) {
        const parsed = provider.parse(manualCode, { functions: get().functions, actions: actionLibrary });
        if (parsed) {
          set((s) => ({ workflow: parsed, past: [...s.past, s.workflow].slice(-60), future: [], manual: false, manualCode: '' }));
          get().addRecent(parsed);
          persist(get());
          get().pushToast({ title: tt('toast.synced'), variant: 'success' });
          return;
        }
      }
      get().pushToast({ title: tt('toast.cannotParse'), variant: 'error' });
    },

    undo: () =>
      set((s) => {
        if (s.past.length === 0) return s;
        const prev = s.past[s.past.length - 1];
        return {
          workflow: prev,
          past: s.past.slice(0, -1),
          future: [s.workflow, ...s.future].slice(0, 60),
          manual: false,
          manualCode: '',
        };
      }),
    redo: () =>
      set((s) => {
        if (s.future.length === 0) return s;
        const next = s.future[0];
        return {
          workflow: next,
          future: s.future.slice(1),
          past: [...s.past, s.workflow].slice(-60),
          manual: false,
          manualCode: '',
        };
      }),

    setTheme: (theme) => {
      set({ theme });
      persist(get());
    },
    pushToast: (t) => {
      const id = newId();
      set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
      setTimeout(() => get().dismissToast(id), 3200);
    },
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

    addRecent: (wf) =>
      set((s) => {
        const rest = s.recent.filter((r) => r.id !== wf.id);
        return { recent: [clone(wf), ...rest].slice(0, 8) };
      }),
    enterWorkspace: () => set({ view: 'workspace' }),
    goHome: () => set({ view: 'landing' }),
  };
});

export { builtinTemplates, actionLibrary };
export const allTemplates = (): Template[] => [...builtinTemplates, ...useStore.getState().userTemplates];
export function slugifyName(name: string): string {
  return slug(name);
}
