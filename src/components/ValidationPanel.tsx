import { useMemo } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { validateWorkflow } from '@/lib/validation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n';
import type { ValidationIssue, ValidationSeverity } from '@/types';

const ICON: Record<ValidationSeverity, React.ReactNode> = {
  success: <CheckCircle2 size={15} className="text-success" />,
  warning: <AlertTriangle size={15} className="text-warning" />,
  error: <XCircle size={15} className="text-destructive" />,
};

export function ValidationPanel() {
  const workflow = useStore((s) => s.workflow);
  const select = useStore((s) => s.select);
  const { t } = useI18n();
  const issues = useMemo(() => validateWorkflow(workflow), [workflow]);

  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.filter((i) => i.severity === 'warning').length;

  const locate = (issue: ValidationIssue) => {
    if (!issue.targetId) return;
    const id = issue.targetId;
    if (workflow.triggers.some((tr) => tr.id === id)) select('trigger', id);
    else if (workflow.jobs.some((j) => j.id === id)) select('job', id);
    else {
      for (const job of workflow.jobs) {
        if (job.steps.some((st) => st.id === id)) {
          select('step', id);
          break;
        }
      }
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <ShieldCheck size={15} className="text-primary" />
        <span className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{t('valid.validation')}</span>
        <div className="ml-auto flex items-center gap-2 text-[11px]">
          {errors > 0 && <span className="chip bg-destructive/15 text-destructive">{t('valid.errors', { n: errors })}</span>}
          {warnings > 0 && <span className="chip bg-warning/15 text-warning">{t('valid.warnings', { n: warnings })}</span>}
          {errors === 0 && warnings === 0 && <span className="chip bg-success/15 text-success">{t('valid.allGood')}</span>}
        </div>
      </div>
      <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
        {issues.map((issue) => (
          <button
            key={issue.id}
            onClick={() => locate(issue)}
            className={cn(
              'flex w-full items-start gap-2.5 rounded-md border border-border px-3 py-2 text-left text-[13px] transition-colors hover:bg-secondary',
              issue.targetId && 'cursor-pointer',
            )}
          >
            <span className="mt-0.5">{ICON[issue.severity]}</span>
            <span className="flex-1">{issue.key ? t(issue.key as any, issue.params) : issue.message}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
