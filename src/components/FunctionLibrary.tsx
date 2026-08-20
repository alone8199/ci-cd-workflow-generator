import { useState } from 'react';
import { FunctionSquare, Plus, Trash2, Copy, Search } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Modal, Button, Input, Textarea, IconButton, Select } from './ui/primitives';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n';
import type { FunctionLanguage, ReusableFunction } from '@/types';

const LANGS: FunctionLanguage[] = ['shell', 'yaml', 'json', 'javascript', 'typescript', 'python', 'docker', 'custom'];

export function FunctionLibrary({ open, onClose }: { open: boolean; onClose: () => void }) {
  const functions = useStore((s) => s.functions);
  const updateFunction = useStore((s) => s.updateFunction);
  const deleteFunction = useStore((s) => s.deleteFunction);
  const duplicateFunction = useStore((s) => s.duplicateFunction);
  const addFunction = useStore((s) => s.addFunction);
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [selId, setSelId] = useState<string | null>(functions[0]?.id ?? null);

  const filtered = functions.filter((f) => !q || f.name.toLowerCase().includes(q.toLowerCase()) || f.description?.toLowerCase().includes(q));
  const sel = functions.find((f) => f.id === selId);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('fn.title')}
      width="max-w-4xl"
      footer={<Button variant="ghost" onClick={onClose}>{t('common.close')}</Button>}
    >
      <div className="flex h-[60vh] gap-3">
        <div className="flex w-64 shrink-0 flex-col border-r border-border pr-2">
          <div className="relative mb-2">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('fn.search')} className="pl-7 text-[12px]" />
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto">
            {filtered.map((f) => (
              <button key={f.id} onClick={() => setSelId(f.id)} className={cn('flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-secondary', selId === f.id && 'bg-accent')}>
                <FunctionSquare size={13} className="text-violet-500" />
                <span className="flex-1 truncate font-mono text-[12px]">{f.name}()</span>
                {f.builtin && <span className="chip bg-secondary text-[9px]">{t('fn.builtin')}</span>}
              </button>
            ))}
          </div>
          <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => { addFunction({ name: 'newFunction', body: 'echo "hello"' }); }}>
            <Plus size={13} /> {t('fn.newFunction')}
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {sel ? (
            <FunctionEditor key={sel.id} fn={sel} update={updateFunction} onDelete={() => { deleteFunction(sel.id); setSelId(null); }} onDuplicate={() => duplicateFunction(sel.id)} />
          ) : (
            <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground">{t('fn.selectFunction')}</div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function FunctionEditor({
  fn,
  update,
  onDelete,
  onDuplicate,
}: {
  fn: ReusableFunction;
  update: (id: string, p: Partial<ReusableFunction>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Input value={fn.name} onChange={(e) => update(fn.id, { name: e.target.value })} className="font-mono text-[13px]" />
        <Select value={fn.language} onChange={(e) => update(fn.id, { language: e.target.value as FunctionLanguage })} className="w-32">
          {LANGS.map((l) => <option key={l} value={l}>{l}</option>)}
        </Select>
        <IconButton onClick={onDuplicate} aria-label={t('common.duplicate')}><Copy size={14} /></IconButton>
        <IconButton onClick={onDelete} aria-label={t('fn.deleteFunction')}><Trash2 size={14} /></IconButton>
      </div>
      <div>
        <label className="field-label">{t('fn.description')}</label>
        <Input value={fn.description ?? ''} onChange={(e) => update(fn.id, { description: e.target.value })} />
      </div>
      <div>
        <label className="field-label">{t('fn.implementation', { lang: fn.language })}</label>
        <Textarea value={fn.body} onChange={(e) => update(fn.id, { body: e.target.value })} className="h-40 font-mono text-[12px]" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="field-label">{t('fn.parameters')}</label>
          <ParamEditor fn={fn} update={update} />
        </div>
        <div>
          <label className="field-label">{t('fn.secrets')}</label>
          <Input value={(fn.secrets ?? []).join(', ')} onChange={(e) => update(fn.id, { secrets: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} className="font-mono text-[12px]" />
          <label className="field-label mt-3">{t('fn.tags')}</label>
          <Input value={(fn.tags ?? []).join(', ')} onChange={(e) => update(fn.id, { tags: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} className="font-mono text-[12px]" />
          <label className="field-label mt-3">{t('fn.returns')}</label>
          <Input value={fn.returns ?? ''} onChange={(e) => update(fn.id, { returns: e.target.value })} />
        </div>
      </div>
    </div>
  );
}

function ParamEditor({ fn, update }: { fn: ReusableFunction; update: (id: string, p: Partial<ReusableFunction>) => void }) {
  const { t } = useI18n();
  const params = fn.params ?? [];
  return (
    <div className="space-y-1.5">
      {params.map((p, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <Input value={p.name} placeholder="NAME" onChange={(e) => { const n = [...params]; n[i] = { ...n[i], name: e.target.value }; update(fn.id, { params: n }); }} className="font-mono text-[12px]" />
          <Input value={p.default ?? ''} placeholder="default" onChange={(e) => { const n = [...params]; n[i] = { ...n[i], default: e.target.value }; update(fn.id, { params: n }); }} className="font-mono text-[12px]" />
          <IconButton className="h-8 w-8 shrink-0" onClick={() => update(fn.id, { params: params.filter((_, j) => j !== i) })} aria-label={t('common.remove')}><Trash2 size={13} /></IconButton>
        </div>
      ))}
      <button onClick={() => update(fn.id, { params: [...params, { name: '', default: '' }] })} className="flex items-center gap-1 text-[12px] text-primary hover:underline">
        <Plus size={13} /> {t('fn.addParameter')}
      </button>
    </div>
  );
}
