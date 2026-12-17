import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSearchableNavIndex,
  computeGroupBadgeSum,
  formatHourShort,
  formatPoints,
  formatTaka,
  getInitials,
  resolveWinningNavHref,
} from './formatters';
import type { NavSection } from '../types/dashboard';

test('formatTaka uses ৳ with rounded en-US grouping and clean negative sign', () => {
  assert.equal(formatTaka(128450), '৳128,450');
  assert.equal(formatTaka(128450.6), '৳128,451');
  assert.equal(formatTaka(0), '৳0');
  assert.equal(formatTaka(-350), '-৳350');
  assert.equal(formatTaka(-12450.4), '-৳12,450');
});

test('formatPoints uses en-IN grouping', () => {
  assert.equal(formatPoints(1250), '1,250');
  assert.equal(formatPoints(125000), '1,25,000');
  assert.equal(formatPoints(0), '0');
});

test('getInitials extracts up to 2 uppercase initials', () => {
  assert.equal(getInitials('Sample Owner'), 'SO');
  assert.equal(getInitials('Rahim'), 'RA');
  assert.equal(getInitials(''), 'U');
});

test('resolveWinningNavHref enforces global longest-match active arbitration', () => {
  const sections: NavSection[] = [
    {
      sec: null,
      items: [{ label: 'Dashboard', icon: 'grid', href: '/dashboard' }],
    },
    {
      sec: 'Operations',
      items: [
        {
          label: 'Orders',
          icon: 'box',
          href: '/orders',
          children: [
            { label: 'New Order', href: '/orders/create' },
            { label: 'Order List', href: '/orders', badgeKey: 'orders_list' },
          ],
        },
        {
          label: 'Locked Item',
          icon: 'store',
          href: '/orders/create',
          locked: true,
        },
      ],
    },
  ];

  assert.equal(resolveWinningNavHref(sections, '/orders/create'), '/orders/create');
  assert.equal(resolveWinningNavHref(sections, '/orders'), '/orders');
  assert.equal(resolveWinningNavHref(sections, '/dashboard?from=2026-12-17'), '/dashboard');
});

test('computeGroupBadgeSum sums parent and child badge keys', () => {
  const sum = computeGroupBadgeSum(
    {
      label: 'Orders',
      icon: 'box',
      href: '/orders',
      badgeKey: 'own_key',
      children: [
        { label: 'Order List', href: '/orders', badgeKey: 'orders_list' },
        { label: 'Missed', href: '/missed', badgeKey: 'callcenter_missed' },
      ],
    },
    { own_key: 1, orders_list: 4, callcenter_missed: 2 },
  );
  assert.equal(sum, 7);
});

test('buildSearchableNavIndex excludes locked items and note children', () => {
  const sections: NavSection[] = [
    {
      sec: null,
      items: [
        { label: 'Dashboard', icon: 'grid', href: '/dashboard' },
        { label: 'Locked Orders', icon: 'box', href: '/orders', locked: true },
        {
          label: 'Call Center',
          icon: 'phone',
          href: '/call-center',
          children: [
            { note: 'Menu opens after the owner finishes setup' },
            { label: 'Call Setup', href: '/call-center/setup' },
          ],
        },
      ],
    },
  ];

  const entries = buildSearchableNavIndex(sections);
  assert.equal(entries.length, 2);
  assert.deepEqual(
    entries.map((e) => e.label),
    ['Dashboard', 'Call Setup'],
  );
});

test('formatHourShort formats 0..23 into 12a..11p', () => {
  assert.equal(formatHourShort(0), '12a');
  assert.equal(formatHourShort(11), '11a');
  assert.equal(formatHourShort(12), '12p');
  assert.equal(formatHourShort(23), '11p');
});
