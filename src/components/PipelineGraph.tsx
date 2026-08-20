import { useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  type Edge,
  type Node,
  type NodeProps,
  type Connection,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Box, GitBranch, Play, Package, FunctionSquare, Container } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import type { Job, Step, Workflow } from '@/types';

interface NodeData extends Record<string, unknown> {
  label: string;
  kind: 'trigger' | 'job';
  sub?: string;
  runner?: string;
  steps?: number;
  deps?: number;
  enabled?: boolean;
  triggerType?: string;
}

function depthOf(jobId: string, jobs: Job[], cache = new Set<string>()): number {
  if (cache.has(jobId)) return 0;
  cache.add(jobId);
  const job = jobs.find((j) => j.id === jobId);
  if (!job || !job.needs?.length) return 0;
  return 1 + Math.max(...job.needs.map((n) => depthOf(n, jobs, cache)));
}

function PipelineNode({ data }: NodeProps<Node<NodeData>>) {
  const { t } = useI18n();
  const d = data;
  const Icon = d.kind === 'trigger' ? GitBranch : Box;
  const label = d.kind === 'trigger' && d.triggerType ? t(`trigger.${d.triggerType}` as any) : d.label;
  return (
    <div
      className={cn(
        'w-[180px] rounded-lg border bg-card px-3 py-2 shadow-sm transition-colors',
        d.kind === 'trigger' ? 'border-amber-500/40' : 'border-border',
        !d.enabled && 'opacity-50',
      )}
    >
      {d.kind === 'job' && <Handle type="target" position={Position.Top} className="!bg-primary" />}
      <div className="flex items-center gap-2">
        <Icon size={14} className={d.kind === 'trigger' ? 'text-amber-500' : 'text-primary'} />
        <span className="truncate text-[13px] font-semibold">{label}</span>
      </div>
      {d.sub && <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{d.sub}</div>}
      <div className="mt-1.5 flex items-center gap-2 text-[10px] text-muted-foreground">
        {d.runner && <span className="chip bg-secondary">{d.runner}</span>}
        {d.steps !== undefined && <span>{t('graph.steps', { n: d.steps })}</span>}
        {d.deps ? <span>{t('graph.deps', { n: d.deps })}</span> : null}
      </div>
      {d.kind === 'job' && <Handle type="source" position={Position.Bottom} className="!bg-primary" />}
    </div>
  );
}

function stepGlyph(step: Step) {
  if (step.type === 'uses' || step.type === 'action') return <Package size={11} className="text-sky-500" />;
  if (step.type === 'function') return <FunctionSquare size={11} className="text-violet-500" />;
  if (step.type === 'docker') return <Container size={11} className="text-indigo-500" />;
  return <Play size={11} className="text-emerald-500" />;
}

export function PipelineGraph() {
  const workflow = useStore((s) => s.workflow);
  const select = useStore((s) => s.select);
  const updateJob = useStore((s) => s.updateJob);

  const { nodes, edges } = useMemo(() => buildGraph(workflow), [workflow]);

  const onConnect = (c: Connection) => {
    if (!c.source || !c.target) return;
    const target = workflow.jobs.find((j) => j.id === c.target);
    if (!target) return;
    const needs = target.needs ?? [];
    if (!needs.includes(c.source)) updateJob(c.target, { needs: [...needs, c.source] });
  };

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={{ pipeline: PipelineNode }}
        onConnect={onConnect}
        onNodeClick={(_, n) => {
          const d = n.data as NodeData;
          select(d.kind, n.id);
        }}
        fitView
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{ animated: true, style: { stroke: 'hsl(var(--primary))' } }}
      >
        <Background color="hsl(var(--border))" gap={18} />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable nodeColor={() => 'hsl(var(--primary))'} className="!bg-card" />
      </ReactFlow>
    </div>
  );
}

function buildGraph(wf: Workflow): { nodes: Node<NodeData>[]; edges: Edge[] } {
  const nodes: Node<NodeData>[] = [];
  const edges: Edge[] = [];

  // triggers row (top, no handles)
  wf.triggers.filter((t) => t.enabled).forEach((t, i) => {
    nodes.push({
      id: t.id,
      type: 'pipeline',
      position: { x: i * 200, y: 0 },
      data: { label: t.type.replace(/_/g, ' '), kind: 'trigger', sub: 'trigger', enabled: t.enabled, triggerType: t.type },
      draggable: false,
    });
  });

  // layered job layout
  const layers: Record<number, Job[]> = {};
  for (const job of wf.jobs) {
    const d = depthOf(job.id, wf.jobs);
    (layers[d] ??= []).push(job);
  }
  const layerKeys = Object.keys(layers).map(Number).sort((a, b) => a - b);
  layerKeys.forEach((depth) => {
    layers[depth].forEach((job, i) => {
      nodes.push({
        id: job.id,
        type: 'pipeline',
        position: { x: i * 220, y: (depth + 1) * 150 },
        data: {
          label: job.name,
          kind: 'job',
          runner: job.runsOn,
          steps: job.steps.length,
          deps: job.needs?.length ?? 0,
          enabled: job.enabled,
        },
      });
    });
  });

  // need edges
  for (const job of wf.jobs) {
    for (const need of job.needs ?? []) {
      edges.push({
        id: `e-${need}-${job.id}`,
        source: need,
        target: job.id,
        style: { stroke: 'hsl(var(--primary))' },
      });
    }
  }
  // trigger -> depth-0 jobs
  const triggerIds = wf.triggers.filter((t) => t.enabled).map((t) => t.id);
  for (const job of wf.jobs) {
    if (!job.needs?.length) {
      triggerIds.forEach((tid) =>
        edges.push({ id: `e-${tid}-${job.id}`, source: tid, target: job.id, style: { stroke: 'hsl(var(--muted-foreground))', strokeDasharray: '4 4' } }),
      );
    }
  }

  return { nodes, edges };
}
