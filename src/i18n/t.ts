// UI strings live in sv.json (hard rule 6). Placeholders look like {name}.
import sv from './sv.json';

export type StringKey = keyof typeof sv;

export function t(key: StringKey, vars: Record<string, string | number> = {}): string {
  return sv[key].replace(/\{(\w+)\}/g, (match, name: string) => String(vars[name] ?? match));
}

// "1 person" or "3 personer": `one` when the count is 1, otherwise `many` with {count}.
export function tCount(many: StringKey, one: StringKey, count: number): string {
  return count === 1 ? t(one) : t(many, { count });
}

// Keys built from ids (modes and branches) may be missing; fall back to the id itself.
export function tOr(key: string, fallback: string): string {
  return key in sv ? sv[key as StringKey] : fallback;
}
