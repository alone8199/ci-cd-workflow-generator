import { useRef, useState } from 'react';
import {
  Boxes,
  FileDown,
  FileUp,
  LayoutTemplate,
  Redo2,
  Undo2,
  Sun,
  Moon,
  Command,
  Sparkles,
  Check,
  Plus,
  Globe,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { providerList } from '@/providers';
import { cn, downloadFile } from '@/lib/utils';
import { Button, IconButton, Input, Popover, Tooltip, Kbd } from './ui/primitives';
import { useI18n, languages, type LangCode } from '@/i18n';
import type { Theme } from '@/store/useStore';

export function Header({
  onOpenTemplates,
  onOpenImport,
  onOpenAI,
  onOpenCommand,
}: {
  onOpenTemplates: () => void;
  onOpenImport: () => void;
  onOpenAI: () => void;
  onOpenCommand: () => void;
}) {
  const workflow = useStore((s) => s.workflow);
  const setProvider = useStore((s) => s.setProvider);
  const renameWorkflow = useStore((s) => s.renameWorkflow);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const canUndo = useStore((s) => s.past.length > 0);
  const canRedo = useStore((s) => s.future.length > 0);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const exportText = useStore((s) => s.exportText);
  const pushToast = useStore((s) => s.pushToast);
  const newWorkflow = useStore((s) => s.newWorkflow);

  const { t, lang, setLang } = useI18n();

  const [platOpen, setPlatOpen] = useState(false);
  const platRef = useRef<HTMLButtonElement>(null);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLButtonElement>(null);
  const [editingName, setEditingName] = useState(false);

  const cycleTheme = () => {
    const order: Record<Theme, Theme> = { light: 'dark', dark: 'system', system: 'light' };
    setTheme(order[theme]);
  };

  const provider = providerList.find((p) => p.meta.id === workflow.provider)!;

  const doExport = () => {
    const code = exportText();
    const name = provider.meta.fileName.split('/').pop() || 'workflow.yml';
    downloadFile(name, code, provider.meta.language === 'groovy' ? 'text/x-groovy' : 'text/yaml');
    pushToast({ title: t('toast.exported'), description: name, variant: 'success' });
  };

  return (
    <header className="glass sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-border px-3">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow">
          <Boxes size={18} />
        </div>
        <div className="hidden sm:block">
          <div className="text-[13px] font-semibold leading-none">CI/CD Workflow Generator</div>
          <div className="text-[10px] text-muted-foreground">{t('header.tagline')}</div>
        </div>
      </div>

      <div className="mx-1 hidden h-6 w-px bg-border sm:block" />

      {/* Project name */}
      {editingName ? (
        <Input
          autoFocus
          defaultValue={workflow.name}
          className="h-8 w-40 sm:w-52"
          onBlur={(e) => {
            renameWorkflow(e.target.value || 'Untitled Workflow');
            setEditingName(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            if (e.key === 'Escape') setEditingName(false);
          }}
        />
      ) : (
        <button
          onClick={() => setEditingName(true)}
          className="group flex items-center gap-1.5 rounded-md px-1.5 py-1.5 text-sm font-medium hover:bg-secondary"
        >
          <span className="max-w-[140px] truncate sm:max-w-none">{workflow.name}</span>
          <span className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">✎</span>
        </button>
      )}

      {/* Platform switcher */}
      <div className="relative">
        <button
          ref={platRef}
          onClick={() => setPlatOpen((o) => !o)}
          className="flex items-center gap-2 rounded-md border border-border px-2 py-1.5 text-[13px] font-medium hover:bg-secondary"
        >
          <span className={cn('flex h-5 items-center rounded px-1.5 text-[10px] font-bold text-white', provider.meta.badge)}>
            {provider.meta.glyph}
          </span>
          <span className="hidden lg:inline">{provider.meta.name}</span>
        </button>
        <Popover open={platOpen} onClose={() => setPlatOpen(false)} anchor={platRef}>
          <div className="p-1">
            <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t('header.platform')}
            </div>
            {providerList.map((p) => (
              <button
                key={p.meta.id}
                onClick={() => {
                  setProvider(p.meta.id);
                  setPlatOpen(false);
                  pushToast({ title: t('header.switchedTo', { name: p.meta.name }), variant: 'info' });
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-[13px] hover:bg-secondary"
              >
                <span className={cn('flex h-6 w-9 items-center justify-center rounded text-[10px] font-bold text-white', p.meta.badge)}>
                  {p.meta.glyph}
                </span>
                <span className="flex-1">
                  <span className="block font-medium">{p.meta.name}</span>
                  <span className="block text-[11px] text-muted-foreground">{p.meta.tagline}</span>
                </span>
                {p.meta.id === workflow.provider && <Check size={15} className="text-primary" />}
              </button>
            ))}
          </div>
        </Popover>
      </div>

      <div className="ml-auto flex items-center gap-1">
        <Tooltip label={t('header.new')}>
          <IconButton onClick={() => newWorkflow(workflow.provider)} aria-label={t('header.new')}>
            <Plus size={16} />
          </IconButton>
        </Tooltip>
        <Tooltip label={t('header.undo')}>
          <IconButton onClick={undo} disabled={!canUndo} aria-label={t('header.undo')}>
            <Undo2 size={16} />
          </IconButton>
        </Tooltip>
        <Tooltip label={t('header.redo')}>
          <IconButton onClick={redo} disabled={!canRedo} aria-label={t('header.redo')}>
            <Redo2 size={16} />
          </IconButton>
        </Tooltip>

        <div className="mx-1 hidden h-6 w-px bg-border sm:block" />

        <Button size="sm" variant="ghost" onClick={onOpenTemplates} className="hidden sm:inline-flex">
          <LayoutTemplate size={15} /> <span className="hidden md:inline">{t('header.templates')}</span>
        </Button>
        <Button size="sm" variant="ghost" onClick={onOpenImport} className="hidden sm:inline-flex">
          <FileUp size={15} /> <span className="hidden md:inline">{t('header.import')}</span>
        </Button>
        <Button size="sm" variant="ghost" onClick={onOpenAI} className="hidden sm:inline-flex">
          <Sparkles size={15} /> <span className="hidden md:inline">{t('header.ai')}</span>
        </Button>
        <Button size="sm" variant="primary" onClick={doExport} className="hidden sm:inline-flex">
          <FileDown size={15} /> <span className="hidden md:inline">{t('header.export')}</span>
        </Button>

        <div className="mx-1 hidden h-6 w-px bg-border sm:block" />

        {/* Language switcher */}
        <div className="relative">
          <button ref={langRef} onClick={() => setLangOpen((o) => !o)} className="flex h-8 items-center gap-1 rounded-md px-1.5 text-[12px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label={t('header.language')}>
            <Globe size={16} />
            <span className="hidden md:inline">{lang === 'zh-CN' ? '中文' : 'EN'}</span>
          </button>
          <Popover open={langOpen} onClose={() => setLangOpen(false)} anchor={langRef}>
            <div className="p-1">
              <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t('header.language')}</div>
              {languages.map((l) => (
                <button
                  key={l.code}
                  onClick={() => {
                    setLang(l.code as LangCode);
                    setLangOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-[13px] hover:bg-secondary"
                >
                  <span>{l.native}</span>
                  {lang === l.code && <Check size={15} className="text-primary" />}
                </button>
              ))}
            </div>
          </Popover>
        </div>

        <Tooltip label={t('header.commandPalette')}>
          <IconButton onClick={onOpenCommand} aria-label={t('header.commandPalette')}>
            <Command size={16} />
          </IconButton>
        </Tooltip>
        <Tooltip label={theme === 'dark' ? t('header.lightMode') : t('header.darkMode')}>
          <IconButton onClick={cycleTheme} aria-label="Theme">
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </IconButton>
        </Tooltip>
      </div>

      <div className="hidden xl:flex">
        <button
          onClick={onOpenCommand}
          className="ml-1 flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground hover:bg-secondary"
        >
          <Command size={12} /> <Kbd>K</Kbd>
        </button>
      </div>
    </header>
  );
}
