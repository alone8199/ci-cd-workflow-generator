import type { ValidationIssue, Workflow } from '@/types';
import { newId } from './id';

// Real-time validation of the workflow model. Issues carry an i18n `key` + `params`
// (rendered through the UI) plus a plain-English fallback message, and a targetId
// so the UI can focus the relevant node when clicked.
export function validateWorkflow(wf: Workflow): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (wf.triggers.length === 0) {
    issues.push({
      id: newId(),
      severity: 'warning',
      key: 'valid.noTrigger',
      message: 'No trigger configured — the workflow will never run.',
    });
  } else {
    const enabled = wf.triggers.filter((t) => t.enabled);
    if (enabled.length === 0) {
      issues.push({ id: newId(), severity: 'warning', key: 'valid.triggersDisabled', message: 'All triggers are disabled.' });
    } else {
      issues.push({
        id: newId(),
        severity: 'success',
        key: 'valid.triggerValid',
        params: { n: enabled.length },
        message: `Trigger configuration valid (${enabled.length} active)`,
      });
    }
    for (const trg of wf.triggers) {
      if ((trg.type === 'push' || trg.type === 'pull_request') && !trg.branches?.length && !trg.paths?.length) {
        issues.push({
          id: newId(),
          severity: 'warning',
          key: 'valid.noBranchFilter',
          params: { type: trg.type },
          message: `Trigger "${trg.type}" has no branch or path filter — it will run on every push.`,
          targetId: trg.id,
        });
      }
      if (trg.type === 'schedule' && !trg.cron) {
        issues.push({
          id: newId(),
          severity: 'error',
          key: 'valid.missingCron',
          message: 'Schedule trigger is missing a cron expression.',
          targetId: trg.id,
        });
      }
    }
  }

  if (wf.jobs.length === 0) {
    issues.push({ id: newId(), severity: 'error', key: 'valid.noJobs', message: 'Workflow has no jobs.' });
  }

  const jobIds = new Set(wf.jobs.map((j) => j.id));
  for (const job of wf.jobs) {
    if (job.steps.filter((s) => s.enabled).length === 0) {
      issues.push({
        id: newId(),
        severity: 'warning',
        key: 'valid.noSteps',
        params: { name: job.name },
        message: `Job "${job.name}" has no active steps.`,
        targetId: job.id,
      });
    }
    for (const dep of job.needs ?? []) {
      if (!jobIds.has(dep)) {
        issues.push({
          id: newId(),
          severity: 'error',
          key: 'valid.unknownDependency',
          params: { name: job.name },
          message: `Job "${job.name}" references unknown dependency.`,
          targetId: job.id,
        });
      }
    }
    if (hasCycle(wf, job.id, new Set())) {
      issues.push({
        id: newId(),
        severity: 'error',
        key: 'valid.cycle',
        params: { name: job.name },
        message: `Job "${job.name}" is part of a dependency cycle.`,
        targetId: job.id,
      });
    }
  }

  const secretNames = new Set(wf.secrets.map((s) => s.name));
  if (wf.secrets.length > 0) {
    issues.push({
      id: newId(),
      severity: 'success',
      key: 'valid.secretsOk',
      params: { n: wf.secrets.length },
      message: `Secrets configured (${wf.secrets.length})`,
    });
  }
  const referenced = collectSecretRefs(wf);
  for (const ref of referenced) {
    if (!secretNames.has(ref)) {
      issues.push({
        id: newId(),
        severity: 'warning',
        key: 'valid.secretRefMissing',
        params: { ref },
        message: `Secret reference "${ref}" is not defined in the Secrets panel.`,
      });
    }
  }

  const enabledJobs = wf.jobs.filter((j) => j.enabled);
  if (enabledJobs.length > 0) {
    issues.push({
      id: newId(),
      severity: 'success',
      key: 'valid.jobsOk',
      params: { n: enabledJobs.length },
      message: `Job configuration valid (${enabledJobs.length} jobs)`,
    });
  }

  return issues;
}

function hasCycle(wf: Workflow, jobId: string, visiting: Set<string>): boolean {
  if (visiting.has(jobId)) return true;
  visiting.add(jobId);
  const job = wf.jobs.find((j) => j.id === jobId);
  for (const dep of job?.needs ?? []) {
    if (hasCycle(wf, dep, new Set(visiting))) return true;
  }
  return false;
}

// Detect ${{ secrets.X }} style references anywhere in the model.
function collectSecretRefs(wf: Workflow): string[] {
  const refs = new Set<string>();
  const scan = (val: unknown) => {
    if (typeof val === 'string') {
      const m = val.match(/\$\{\{\s*secrets\.([\w-]+)\s*\}\}/g);
      if (m) m.forEach((x) => refs.add(x.replace(/\$\{\{\s*secrets\./, '').replace(/\s*\}\}/, '')));
    } else if (Array.isArray(val)) val.forEach(scan);
    else if (val && typeof val === 'object') Object.values(val).forEach(scan);
  };
  scan(wf);
  return [...refs];
}
