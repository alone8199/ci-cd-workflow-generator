import { nanoid } from 'nanoid';

export const newId = (prefix = ''): string => (prefix ? `${prefix}_${nanoid(8)}` : nanoid(10));

export const slug = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'workflow';
