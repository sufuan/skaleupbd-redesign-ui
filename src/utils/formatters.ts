import type { NavChild, NavItem, NavSection } from '../types/dashboard';

/**
 * Formats Taka amounts using the exact contract:
 * ৳ + rounded integer with en-US thousands separators.
 * Negative profit renders cleanly as -৳350.
 */
export function formatTaka(value: number | string | null | undefined): string {
  const num = Math.round(Number(value) || 0);
  if (num < 0) {
    return `-৳${Math.abs(num).toLocaleString('en-US')}`;
  }
  return `৳${num.toLocaleString('en-US')}`;
}

/**
 * Formats points using en-IN grouping (CHECKLIST §C).
 */
export function formatPoints(value: number | null | undefined): string {
  return Math.round(Number(value) || 0).toLocaleString('en-IN');
}

export function formatCount(value: number | null | undefined): string {
  return Math.round(Number(value) || 0).toLocaleString('en-US');
}

export function getInitials(name: string | null | undefined): string {
  const clean = (name || 'U').trim();
  if (!clean) return 'U';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function resolveChildHref(parent: NavItem, child: NavChild): string {
  if (typeof child === 'string') return parent.href;
  if (child.href) return child.href;
  if (child.g) return `${parent.href}?group=${child.g}`;
  return parent.href;
}

export function computeGroupBadgeSum(
  item: NavItem,
  counts: Record<string, number>,
): number {
  const own = item.badgeKey ? Number(counts[item.badgeKey] || 0) : 0;
  const childrenSum = (item.children || []).reduce((acc, child) => {
    if (typeof child === 'object' && child.badgeKey) {
      return acc + Number(counts[child.badgeKey] || 0);
    }
    return acc;
  }, 0);
  return own + childrenSum;
}

/**
 * Global longest-match active href arbitration (CHECKLIST §A1):
 * Ensures exactly ONE href in the whole sidebar is active.
 */
export function resolveWinningNavHref(
  sections: NavSection[],
  currentUrl: string,
): string | null {
  const currentPath = currentUrl.split('?')[0];
  const allHrefs: string[] = [];

  for (const section of sections) {
    for (const item of section.items) {
      if (item.locked) continue;
      if (item.href) allHrefs.push(item.href);
      for (const child of item.children || []) {
        if (typeof child === 'object' && child.href) {
          allHrefs.push(child.href);
        }
      }
    }
  }

  let winner: string | null = null;
  for (const href of allHrefs) {
    const cleanHref = href.split('?')[0];
    const matches =
      currentPath === cleanHref ||
      (cleanHref !== '/' && currentPath.startsWith(`${cleanHref}/`));
    if (matches && (!winner || cleanHref.length > winner.length)) {
      winner = cleanHref;
    }
  }
  return winner;
}

export interface SearchableNavEntry {
  label: string;
  group: string;
  href: string;
}

/**
 * Quick Search index from user's own visible menu only (CHECKLIST §A6).
 * Excludes locked items and note children.
 */
export function buildSearchableNavIndex(sections: NavSection[]): SearchableNavEntry[] {
  const entries: SearchableNavEntry[] = [];
  const seen = new Set<string>();

  const pushUnique = (entry: SearchableNavEntry) => {
    const key = `${entry.label}::${entry.href}`;
    if (seen.has(key)) return;
    seen.add(key);
    entries.push(entry);
  };

  for (const section of sections) {
    for (const item of section.items) {
      if (item.locked) continue;
      const children = item.children || [];
      if (children.length === 0) {
        pushUnique({
          label: item.label,
          group: section.sec || 'General',
          href: item.href,
        });
      } else {
        for (const child of children) {
          if (typeof child === 'object' && child.note) continue;
          const label = typeof child === 'string' ? child : child.label || item.label;
          pushUnique({
            label,
            group: item.label,
            href: resolveChildHref(item, child),
          });
        }
      }
    }
  }

  return entries;
}

export function formatHourShort(h: number): string {
  return `${((h + 11) % 12) + 1}${h < 12 ? 'a' : 'p'}`;
}
