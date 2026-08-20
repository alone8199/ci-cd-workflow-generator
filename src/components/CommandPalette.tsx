import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Boxes,
  Plus,
  LayoutTemplate,
  FileUp,
  FunctionSquare,
  Sparkles,
  Download,
  Undo2,
  Redo2,
  Save,
  Sun,
  Zap,
  GitBranch,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { providerList } from '@/providers';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n';

interface Cmd {
  id: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  run: () => void;
  group: string;
}

export function CommandPalette({
  open,
  onClose,
  hooks,
}: {
  open: boolean;
  onClose: () => void;
  hooks: { onTemplates: () => void; onImport: () => void; onFunctions: () => void; onAI: () => void };
}) {
  const s = useStore();
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const cmds: Cmd[] = useMemo(() => {
    const list: Cmd[] = [
      { id: 'new', label: t('cmd.newWorkflow'), group: t('cmd.groupWorkflow'), icon: <Plus size={15} />, run: () => s.newWorkflow(s.workflow.provider) },
      { id: 'demo', label: t('cmd.loadDemo'), group: t('cmd.groupWorkflow'), icon: <Boxes size={15} />, run: () => s.loadDemo() },
      { id: 'templates', label: t('cmd.openTemplates'), group: t('cmd.groupWorkflow'), icon: <LayoutTemplate size={15} />, run: () => hooks.onTemplates() },
      { id: 'import', label: t('cmd.importWorkflow'), group: t('cmd.groupWorkflow'), icon: <FileUp size={15} />, run: () => hooks.onImport() },
      { id: 'functions', label: t('cmd.openFunctions'), group: t('cmd.groupWorkflow'), icon: <FunctionSquare size={15} />, run: () => hooks.onFunctions() },
      { id: 'ai', label: t('cmd.openAI'), group: t('cmd.groupWorkflow'), icon: <Sparkles size={15} />, run: () => hooks.onAI() },
      { id: 'export', label: t('cmd.exportWorkflow'), group: t('cmd.groupActions'), icon: <Download size={15} />, run: () => { const code = s.exportText(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' })); a.download = getProviderFile(s.workflow.provider); a.click(); } },
      { id: 'save', label: t('cmd.saveTemplate'), group: t('cmd.groupActions'), icon: <Save size={15} />, run: () => { s.saveAsTemplate(s.workflow.name, s.workflow.description ?? '', t('tpl.myTemplates')); } },
      { id: 'undo', label: t('cmd.undo'), hint: 'Ctrl+Z', group: t('cmd.groupActions'), icon: <Undo2 size={15} />, run: () => s.undo() },
      { id: 'redo', label: t('cmd.redo'), hint: 'Ctrl+Shift+Z', group: t('cmd.groupActions'), icon: <Redo2 size={15} />, run: () => s.redo() },
      { id: 'theme', label: t('cmd.toggleTheme'), group: t('cmd.groupActions'), icon: <Sun size={15} />, run: () => s.setTheme(s.theme === 'dark' ? 'light' : 'dark') },
      ...providerList.map((p) => ({
        id: `prov-${p.meta.id}`,
        label: t('cmd.switchTo', { name: p.meta.name }),
        group: t('cmd.groupPlatform'),
        icon: <GitBranch size={15} />,
        run: () => s.setProvider(p.meta.id),
      })),
    ];
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, hooks, t]);

  const filtered = cmds.filter((c) => !q || c.label.toLowerCase().includes(q.toLowerCase()) || c.group.toLowerCase().includes(q.toLowerCase()));

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => setActive(0), [q]);

  if (!open) return null;

  const exec = (c?: Cmd) => {
    if (!c) return;
    c.run();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-start justify-center bg-black/40 p-4 pt-[12vh] animate-fade-in" onMouseDown={onClose}>
      <div className="panel w-full max-w-lg overflow-hidden shadow-2xl animate-scale-in" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Zap size={15} className="text-primary" />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('cmd.placeholder')} className="h-11 flex-1 bg-transparent text-sm outline-none" onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === 'Enter') exec(filtered[active]);
            if (e.key === 'Escape') onClose();
          }} />
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-1.5">
          {filtered.map((c, i) => (
            <button key={c.id} onMouseEnter={() => setActive(i)} onClick={() => exec(c)} className={cn('flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-[13px]', i === active ? 'bg-accent text-accent-foreground' : 'hover:bg-secondary')}>
              <span className="text-muted-foreground">{c.icon}</span>
              <span className="flex-1">{c.label}</span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">{c.group}</span>
              {c.hint && <span className="text-[10px] text-muted-foreground">{c.hint}</span>}
            </button>
          ))}
          {filtered.length === 0 && <div className="px-3 py-6 text-center text-[13px] text-muted-foreground">{t('cmd.noCommands')}</div>}
        </div>
      </div>
    </div>
  );
}

function getProviderFile(id: string): string {
  return providerList.find((p) => p.meta.id === id)?.meta.fileName.split('/').pop() ?? 'workflow.yml';
}
