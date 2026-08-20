import { useState } from 'react';
import { FileUp, Link2, Upload, AlertCircle } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Modal, Button, Textarea, Input } from './ui/primitives';
import { useI18n } from '@/i18n';

export function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const importWorkflow = useStore((s) => s.importWorkflow);
  const provider = useStore((s) => s.workflow.provider);
  const { t } = useI18n();
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const doImport = (src: string) => {
    if (!src.trim()) {
      setError(t('imp.errorEmpty'));
      return;
    }
    const res = importWorkflow(src);
    if (res.ok) {
      setText('');
      onClose();
    } else {
      setError(res.error === 'no-parser' ? t('imp.errorNoParser', { provider }) : t('imp.errorParseFailed'));
    }
  };

  const onFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setText(String(reader.result));
      setError(null);
    };
    reader.readAsText(file);
  };

  const fromUrl = async () => {
    if (!url.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url);
      const txt = await res.text();
      setText(txt);
    } catch {
      setError(t('imp.errorFetch'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('imp.title')}
      width="max-w-2xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" onClick={() => doImport(text)}>{t('imp.importConvert')}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
            <Upload size={13} /> {t('imp.pasteCode')}
          </div>
          <Textarea
            value={text}
            onChange={(e) => { setText(e.target.value); setError(null); }}
            className="h-48 font-mono text-[12px]"
            placeholder={t('imp.pastePlaceholder')}
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Link2 size={13} /> {t('imp.fromUrl')}
            </div>
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/.github/workflows/ci.yml" />
          </div>
          <Button variant="outline" onClick={fromUrl} disabled={busy}>{busy ? t('imp.fetching') : t('imp.fetch')}</Button>
        </div>

        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
            <FileUp size={13} /> {t('imp.uploadFile')}
          </div>
          <label className="flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-border py-4 text-[13px] text-muted-foreground hover:border-primary/50 hover:text-foreground">
            <input type="file" accept=".yml,.yaml,.groovy,.json" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
            {t('imp.chooseFile')}
          </label>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-[12px] text-warning">
            <AlertCircle size={14} className="mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">{t('imp.hint')}</p>
      </div>
    </Modal>
  );
}
