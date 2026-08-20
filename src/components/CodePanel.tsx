import React, { useMemo } from 'react';
import Editor from '@monaco-editor/react';
import { Copy, Download, FileCode2, Wand2, RotateCcw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { generateCode } from '@/lib/generate';
import { getProvider } from '@/providers';
import { Button, IconButton, Badge, Tabs, Tooltip } from './ui/primitives';
import { downloadFile, copyToClipboard } from '@/lib/utils';
import { useI18n } from '@/i18n';

export function CodePanel() {
  const workflow = useStore((s) => s.workflow);
  const functions = useStore((s) => s.functions);
  const codeMode = useStore((s) => s.codeMode);
  const setCodeMode = useStore((s) => s.setCodeMode);
  const manual = useStore((s) => s.manual);
  const manualCode = useStore((s) => s.manualCode);
  const setManualCode = useStore((s) => s.setManualCode);
  const clearManual = useStore((s) => s.clearManual);
  const syncFromCode = useStore((s) => s.syncFromCode);
  const pushToast = useStore((s) => s.pushToast);
  const theme = useStore((s) => s.theme);
  const { t } = useI18n();

  const provider = getProvider(workflow.provider);
  const generated = useMemo(() => generateCode(workflow, functions, codeMode), [workflow, functions, codeMode]);

  const code = manual ? manualCode : generated.code;
  const lang = generated.language;
  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const canParse = !!provider.parse && codeMode === 'native';

  const doCopy = async () => {
    await copyToClipboard(code);
    pushToast({ title: t('code.copied'), variant: 'success' });
  };
  const doDownload = () => {
    const mime = lang === 'json' ? 'application/json' : lang === 'groovy' ? 'text/x-groovy' : 'text/yaml';
    downloadFile(generated.fileName, code, mime);
    pushToast({ title: t('code.downloaded'), description: generated.fileName, variant: 'success' });
  };
  const doFormat = () => {
    if (codeMode === 'json') {
      try {
        const pretty = JSON.stringify(JSON.parse(code), null, 2);
        setManualCode(pretty);
      } catch {
        pushToast({ title: t('code.invalidJson'), variant: 'error' });
      }
    } else {
      clearManual();
      pushToast({ title: t('code.regenerated'), variant: 'info' });
    }
  };
  const doValidate = () => {
    const ev = new CustomEvent('cicd:validate');
    window.dispatchEvent(ev);
    pushToast({ title: t('code.validationRan'), variant: 'info' });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <FileCode2 size={15} className="text-primary" />
        <Tabs
          tabs={[
            { id: 'native', label: <span className="capitalize">{lang === 'groovy' ? 'Jenkinsfile' : `${provider.meta.name} (${lang})`}</span> },
            { id: 'json', label: <span>{t('code.jsonModel')}</span> },
          ]}
          value={codeMode}
          onChange={(m) => setCodeMode(m as typeof codeMode)}
        />
        <div className="ml-auto flex items-center gap-1">
          {manual && (
            <Badge tone="warning">
              <AlertTriangle size={11} /> {t('code.customCode')}
            </Badge>
          )}
          {!manual && (
            <Badge tone="success">
              <CheckCircle2 size={11} /> {t('code.live')}
            </Badge>
          )}
          <Tooltip label={t('code.validate')}>
            <IconButton onClick={doValidate} aria-label={t('code.validate')}><Wand2 size={15} /></IconButton>
          </Tooltip>
          <Tooltip label={t('code.format')}>
            <IconButton onClick={doFormat} aria-label={t('code.format')}><RotateCcw size={15} /></IconButton>
          </Tooltip>
          <Tooltip label={t('code.copy')}>
            <IconButton onClick={doCopy} aria-label={t('code.copy')}><Copy size={15} /></IconButton>
          </Tooltip>
          <Button size="sm" variant="primary" onClick={doDownload}><Download size={14} /> {t('code.download')}</Button>
        </div>
      </div>

      {manual && (
        <div className="flex items-center gap-2 border-b border-border bg-warning/10 px-3 py-1.5 text-[12px] text-warning">
          <AlertTriangle size={13} />
          <span className="flex-1">
            {t('code.editingDirect')} {canParse ? t('code.syncHint') : t('code.noParserHint')}
          </span>
          {canParse && (
            <button onClick={syncFromCode} className="rounded bg-warning/20 px-2 py-0.5 font-medium hover:bg-warning/30">
              {t('code.syncToBuilder')}
            </button>
          )}
          <button onClick={clearManual} className="rounded px-2 py-0.5 font-medium hover:bg-warning/20">
            {t('code.revert')}
          </button>
        </div>
      )}

      <div className="relative flex-1">
        <Editor
          height="100%"
          language={lang}
          theme={isDark ? 'vs-dark' : 'light'}
          value={code}
          onChange={(v) => v !== undefined && setManualCode(v)}
          options={{
            fontSize: 13,
            fontFamily: 'JetBrains Mono, monospace',
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            lineNumbers: 'on',
            folding: true,
            renderLineHighlight: 'line',
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'off',
            padding: { top: 10 },
          }}
          loading={<div className="p-4 text-[13px] text-muted-foreground">{t('code.loadingEditor')}</div>}
        />
      </div>
    </div>
  );
}
