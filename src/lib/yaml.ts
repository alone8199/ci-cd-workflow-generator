// A small, dependency-free YAML serializer that produces clean, GitHub-Actions-style
// output. It supports nested maps, sequences, scalars, and multi-line block scalars.

function isEmpty(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  if (typeof v === 'string') return v.length === 0;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object') return Object.keys(v).length === 0;
  return false;
}

function needsQuote(s: string): boolean {
  if (s === '') return true;
  if (s.trim() !== s) return true;
  if (/^[yYnNtTfF~]/.test(s) && (s === 'yes' || s === 'no' || s === 'true' || s === 'false' || s === 'null' || s === 'Yes' || s === 'No'))
    return true;
  if (/^[\d.]/.test(s) && !isNaN(Number(s))) return true;
  if (/[:#{}\[\],&*?|<>=!%@`"'\\]/.test(s)) return true;
  return false;
}

function scalar(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return String(v);
  const s = String(v);
  if (needsQuote(s)) return JSON.stringify(s);
  return s;
}

export function toYaml(root: unknown): string {
  const lines: string[] = [];

  function emitKeyValue(key: string, value: unknown, indent: number, prefix: string) {
    const pad = '  '.repeat(indent);
    if (typeof value === 'string' && value.includes('\n')) {
      lines.push(`${pad}${prefix}${key}: |`);

      const childPad = '  '.repeat(indent + 1);
      for (const raw of value.split('\n')) {
        lines.push(raw.length ? childPad + raw : childPad);
      }
      return;
    }
    if (value !== null && typeof value === 'object') {
      if (Array.isArray(value) && value.length === 0) {
        lines.push(`${pad}${prefix}${key}: []`);
        return;
      }
      if (!Array.isArray(value) && Object.keys(value as object).length === 0) {
        lines.push(`${pad}${prefix}${key}: {}`);
        return;
      }
      lines.push(`${pad}${prefix}${key}:`);
      walk(value, indent + 1, pad === '' ? '' : pad);
      return;
    }
    lines.push(`${pad}${prefix}${key}: ${scalar(value)}`);
  }

  function walk(node: unknown, indent: number, _parentPad: string) {
    const pad = '  '.repeat(indent);
    if (Array.isArray(node)) {
      for (const item of node) {
        if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
          const entries = Object.entries(item).filter(([, v]) => !isEmpty(v));
          if (entries.length === 0) {
            lines.push(`${pad}- {}`);
            continue;
          }
          entries.forEach(([k, v], idx) => {
            emitKeyValue(k, v, indent, idx === 0 ? '- ' : '');
          });
        } else {
          lines.push(`${pad}- ${scalar(item)}`);
        }
      }
      return;
    }
    if (node !== null && typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (isEmpty(v)) continue;
        emitKeyValue(k, v, indent, '');
      }
      return;
    }
    lines.push(`${pad}${scalar(node)}`);
  }

  if (root !== null && typeof root === 'object' && !Array.isArray(root)) {
    walk(root, 0, '');
  } else {
    walk(root, 0, '');
  }

  return lines.join('\n') + '\n';
}
