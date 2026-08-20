import React, { useEffect, useRef, useState } from 'react';
import { GitBranch, Network, ShieldCheck, Home } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { WorkflowTree } from './components/WorkflowTree';
import { PropertiesPanel } from './components/PropertiesPanel';
import { CodePanel } from './components/CodePanel';
import { PipelineGraph } from './components/PipelineGraph';
import { ValidationPanel } from './components/ValidationPanel';
import { TemplatesDialog } from './components/TemplatesDialog';
import { ImportDialog } from './components/ImportDialog';
import { FunctionLibrary } from './components/FunctionLibrary';
import { AIAssistant } from './components/AIAssistant';
import { CommandPalette } from './components/CommandPalette';
import { Landing } from './components/Landing';
import { Toasts } from './components/Toasts';
import { Tabs } from './components/ui/primitives';
import { useI18n } from './i18n';
import type { Theme } from './store/useStore';

function useThemeEffect(theme: Theme) {
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [theme]);
}

export default function App() {
  const view = useStore((s) => s.view);
  const goHome = useStore((s) => s.goHome);
  const theme = useStore((s) => s.theme);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const exportText = useStore((s) => s.exportText);
  const pushToast = useStore((s) => s.pushToast);
  const { t } = useI18n();

  useThemeEffect(theme);

  const [centerTab, setCenterTab] = useState<'structure' | 'graph' | 'validation'>('structure');
  const [dlg, setDlg] = useState<{ templates?: boolean; import?: boolean; functions?: boolean; ai?: boolean; cmd?: boolean }>({});
  const [codePct, setCodePct] = useState(38);
  const splitRef = useRef<HTMLDivElement>(null);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setDlg((d) => ({ ...d, cmd: !d.cmd }));
      } else if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        const code = exportText();
        const wf = useStore.getState().workflow;
        const name = getProviderFile(wf.provider);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
        a.download = name;
        a.click();
        pushToast({ title: 'Exported', description: name, variant: 'success' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, exportText, pushToast]);

  // jump to validation tab when requested from code panel
  useEffect(() => {
    const handler = () => setCenterTab('validation');
    window.addEventListener('cicd:validate', handler);
    return () => window.removeEventListener('cicd:validate', handler);
  }, []);

  // vertical resizer for the code panel
  const onResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const rect = splitRef.current!.getBoundingClientRect();
    const move = (ev: MouseEvent) => {
      const pct = ((rect.bottom - ev.clientY) / rect.height) * 100;
      setCodePct(Math.min(70, Math.max(20, pct)));
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  if (view === 'landing') {
    return (
      <>
        <Landing onTemplates={() => setDlg({ templates: true })} onImport={() => setDlg({ import: true })} />
        <Toasts />
        <TemplatesDialog open={!!dlg.templates} onClose={() => setDlg((d) => ({ ...d, templates: false }))} />
        <ImportDialog open={!!dlg.import} onClose={() => setDlg((d) => ({ ...d, import: false }))} />
      </>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <Header
        onOpenTemplates={() => setDlg((d) => ({ ...d, templates: true }))}
        onOpenImport={() => setDlg((d) => ({ ...d, import: true }))}
        onOpenAI={() => setDlg((d) => ({ ...d, ai: true }))}
        onOpenCommand={() => setDlg((d) => ({ ...d, cmd: true }))}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar onManageFunctions={() => setDlg((d) => ({ ...d, functions: true }))} />

        <div ref={splitRef} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {/* center: builder */}
            <section className="flex min-w-0 flex-1 flex-col overflow-hidden border-r border-border">
              <Tabs
                className="px-2"
                tabs={[
                  { id: 'structure', label: <span className="flex items-center gap-1.5"><GitBranch size={14} /> {t('tree.structure')}</span> },
                  { id: 'graph', label: <span className="flex items-center gap-1.5"><Network size={14} /> {t('graph.tab')}</span> },
                  { id: 'validation', label: <span className="flex items-center gap-1.5"><ShieldCheck size={14} /> {t('valid.validation')}</span> },
                ]}
                value={centerTab}
                onChange={(tab) => setCenterTab(tab as 'structure' | 'graph' | 'validation')}
              />
              <div className="min-h-0 flex-1 overflow-hidden bg-background/30">
                {centerTab === 'structure' && <WorkflowTree />}
                {centerTab === 'graph' && <PipelineGraph />}
                {centerTab === 'validation' && <ValidationPanel />}
              </div>
            </section>

            {/* right: properties */}
            <aside className="flex w-[340px] shrink-0 flex-col overflow-hidden bg-card/40">
              <PropertiesPanel />
            </aside>
          </div>

          {/* resizer */}
          <div onMouseDown={onResize} className="group flex h-1.5 cursor-row-resize items-center justify-center bg-border/60 hover:bg-primary/40">
            <div className="h-0.5 w-10 rounded-full bg-muted-foreground/40 group-hover:bg-primary" />
          </div>

          {/* code panel */}
          <div style={{ height: `${codePct}%` }} className="min-h-0 overflow-hidden">
            <CodePanel />
          </div>
        </div>
      </div>

      <Toasts />
      <TemplatesDialog open={!!dlg.templates} onClose={() => setDlg((d) => ({ ...d, templates: false }))} />
      <ImportDialog open={!!dlg.import} onClose={() => setDlg((d) => ({ ...d, import: false }))} />
      <FunctionLibrary open={!!dlg.functions} onClose={() => setDlg((d) => ({ ...d, functions: false }))} />
      <AIAssistant open={!!dlg.ai} onClose={() => setDlg((d) => ({ ...d, ai: false }))} />
      <CommandPalette
        open={!!dlg.cmd}
        onClose={() => setDlg((d) => ({ ...d, cmd: false }))}
        hooks={{
          onTemplates: () => setDlg((d) => ({ ...d, templates: true, cmd: false })),
          onImport: () => setDlg((d) => ({ ...d, import: true, cmd: false })),
          onFunctions: () => setDlg((d) => ({ ...d, functions: true, cmd: false })),
          onAI: () => setDlg((d) => ({ ...d, ai: true, cmd: false })),
        }}
      />

      <button
        onClick={goHome}
        title="Home"
        className="fixed bottom-4 left-4 z-30 flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[12px] text-muted-foreground shadow hover:text-foreground"
      >
        <Home size={14} /> {t('landing.home')}
      </button>
    </div>
  );
}

function getProviderFile(id: string): string {
  // local copy to avoid circular import cost at module top
  const map: Record<string, string> = {
    github: '.github/workflows/workflow.yml',
    gitlab: '.gitlab-ci.yml',
    jenkins: 'Jenkinsfile',
    circleci: '.circleci/config.yml',
    bitbucket: 'bitbucket-pipelines.yml',
    azure: 'azure-pipelines.yml',
    custom: 'workflow.yml',
  };
  return map[id] ?? 'workflow.yml';
}
