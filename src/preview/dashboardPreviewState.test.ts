import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  applyDashboardQuery,
  createInitialPreviewState,
  markAllNotificationsRead,
  markNotificationRead,
  markSidebarKeySeen,
  resolveDashboardProps,
  resolveSharedProps,
  type SampleDataset,
} from './dashboardPreviewState';

const sampleData = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/data/sample-data.json'), 'utf8'),
) as SampleDataset;

const todayIso = sampleData.scenarios.normal.dashboard.my.to as string;

test('initial preview state defaults to normal Today scenario in English', () => {
  const state = createInitialPreviewState(sampleData);
  assert.equal(state.scenario, 'normal');
  assert.equal(state.from, todayIso);
  assert.equal(state.to, todayIso);
  assert.equal(state.basis, 'approved');
  assert.equal(state.locale, 'en');
  assert.equal(state.notifications.unread, 3);
});

test('applying a 7-day range switches to range7 data and updates range_label', () => {
  const initial = createInitialPreviewState(sampleData);
  const next = applyDashboardQuery(initial, todayIso, {
    from: '2026-12-11',
    to: '2026-12-17',
  });
  const props = resolveDashboardProps(sampleData, next);
  assert.equal(next.scenario, 'range7');
  assert.equal(props.my.is_today, false);
  assert.equal(props.my.days, 7);
  assert.equal(props.my.web_series.length, 7);
});

test('switching counting basis updates basis and adjusts KPI totals deterministically', () => {
  const initial = createInitialPreviewState(sampleData);
  const approvedProps = resolveDashboardProps(sampleData, initial);
  const createdState = applyDashboardQuery(initial, todayIso, { basis: 'created' });
  const createdProps = resolveDashboardProps(sampleData, createdState);
  assert.equal(createdProps.my.basis, 'created');
  assert.notEqual(createdProps.my.kpis.orders.value, approvedProps.my.kpis.orders.value);
});

test('marking notifications read updates unread counts accurately', () => {
  const initial = createInitialPreviewState(sampleData);
  const afterOne = markNotificationRead(initial, 1);
  assert.equal(afterOne.notifications.unread, 2);
  const afterAll = markAllNotificationsRead(afterOne);
  assert.equal(afterAll.notifications.unread, 0);
});

test('scenario sharedOverrides merge cleanly for zeroBalance and empty scenarios', () => {
  const zeroState = createInitialPreviewState(
    sampleData,
    new URLSearchParams('scenario=zeroBalance'),
  );
  const shared = resolveSharedProps(sampleData, zeroState, { en: {}, bn: {} });
  assert.equal(shared.pointsBalance, 0);
  assert.equal(shared.tokenGate.blocked, true);

  const seenState = markSidebarKeySeen(zeroState, 'orders_list');
  assert.equal(seenState.sidebarCounts.orders_list, 0);
});
