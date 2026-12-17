import type { SampleDataset } from './dashboardPreviewState';

let currentDataset: SampleDataset | null = null;
let countsGetter: (() => Record<string, number>) | null = null;
let onSeenKey: ((key: string) => void) | null = null;

export function configureMockFetch(options: {
  dataset: SampleDataset;
  getCounts: () => Record<string, number>;
  markSeen: (key: string) => void;
}) {
  currentDataset = options.dataset;
  countsGetter = options.getCounts;
  onSeenKey = options.markSeen;
}

export async function previewFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const rawUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.pathname + input.search
        : input.url;

  const pathname = rawUrl.startsWith('http')
    ? new URL(rawUrl).pathname
    : rawUrl.split('?')[0];

  if (pathname === '/dashboard/earnings' && currentDataset) {
    return new Response(JSON.stringify(currentDataset.earningsEndpointSample), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (pathname === '/sidebar-counts') {
    const counts = countsGetter
      ? countsGetter()
      : currentDataset?.sidebarCountsEndpointSample ?? {};
    return new Response(JSON.stringify(counts), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (pathname === '/sidebar-counts/seen' && init?.method?.toUpperCase() === 'POST') {
    try {
      const parsed = typeof init.body === 'string' ? JSON.parse(init.body) : {};
      if (parsed?.key && onSeenKey) {
        onSeenKey(String(parsed.key));
      }
    } catch {
      // Ignore malformed body in preview mock
    }
    const counts = countsGetter
      ? countsGetter()
      : currentDataset?.sidebarCountsEndpointSample ?? {};
    return new Response(JSON.stringify(counts), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return window.fetch(input, init);
}
