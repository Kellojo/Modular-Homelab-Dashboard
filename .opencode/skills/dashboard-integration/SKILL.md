---
name: Dashboard Integration
description: Add a new integration to the homelab dashboard. Use when adding API integrations, widgets, or data sources to the modular homelab dashboard.
---

# Adding a New Integration to the Homelab Dashboard

An integration (plugin) is a client for the upstream service plus one SvelteKit endpoint per
data point. No frontend changes are needed unless you add a new widget subtype.

## Anatomy

```
src/routes/api/plugins/<plugin>/
├── <Plugin>Client.ts          # extends PluginClient, exports a singleton
└── <datapoint>/+server.ts     # one per data point; dots in a datapoint are directory levels
```

A widget with `datasource: example` and `datapoint: foo.bar` fetches
`GET /api/plugins/example/foo/bar` (`src/routes/api/plugins/example/foo/bar/+server.ts`).
`datafilters` arrive as query parameters.

Registrations:

| Location         | What to change                                                        |
| ---------------- | --------------------------------------------------------------------- |
| `src/env.ts`     | Declare the plugin's secret(s), if any (optional, with a description) |
| `dashboard.yaml` | Add `plugins.<name>.url` + example widgets                            |

The `plugins` section is free-form (`Record<string, PluginConfig>`), so no config code changes
are needed. Read extra plugin options with `getPluginConfig<MyConfig>('example')`.

## Imports (SvelteKit 3)

- Shared code uses subpath imports: `#lib/...` (not `$lib`).
- Secrets: `$app/env/private` (declared in `src/env.ts`), never `process.env`.

| Module                      | Provides                                                                      |
| --------------------------- | ----------------------------------------------------------------------------- |
| `#lib/server/plugin-client` | `PluginClient`, `bearerAuth`, `requireEnv`, `fetchAllPages`, `HttpError`      |
| `#lib/server/endpoints`     | `createWidgetEndpoint`, `createHistoryEndpoint`                               |
| `#lib/server/config`        | `getConfig`, `getPluginConfig`                                                |
| `#lib/server/logger`        | `logger.info(scope, message)` etc., `errorMessage(e)`                         |
| `#lib/server/dates`         | `daysAgo`, `sinceFromUrl`, `groupByDay`                                       |
| `#lib/format`               | `formatInteger`, `pluralize`, `formatFileSize`, `formatTimeAgo`, `formatDate` |
| `#lib/types`                | `ValueState`, `getValueStateLIB/HIB`, `FillDataWidgetValue`, ...              |

## 1. Declare secrets (if any)

```ts
// src/env.ts, inside defineEnvVars({...})
EXAMPLE_TOKEN: { ...optional, description: 'Example API token.' },
```

## 2. Client

```ts
// src/routes/api/plugins/example/ExampleClient.ts
import { bearerAuth, PluginClient } from '#lib/server/plugin-client';

class ExampleClient extends PluginClient {
	constructor() {
		// key under `plugins` in dashboard.yaml, display name for errors, auth headers
		super('example', 'Example', bearerAuth('EXAMPLE_TOKEN'));
	}

	async getCount(): Promise<number> {
		const data = await this.json<{ total: number }>('/api/items', { params: { limit: 1 } });
		return data.total;
	}
}

export const example = new ExampleClient();
```

`PluginClient` resolves paths against the configured URL, adds the headers, times out after
10s and throws a readable `HttpError` on non-2xx responses (401/403 mention credentials).

Auth patterns: `bearerAuth('X_TOKEN')` (Bearer), `bearerAuth('GITEA_TOKEN', 'token')` (custom
scheme), `() => ({ 'X-N8N-API-KEY': requireEnv('N8N_API_KEY') })` (header), no third argument
for public APIs (Chatty, Uptime Kuma). Pi-hole shows session-based auth.

Paginated APIs:

```ts
return fetchAllPages(async (cursor) => {
	const page = await this.json<Page>('/api/items', { params: { cursor: cursor ?? undefined } });
	return { cursor: page.nextCursor, results: page.items };
});
```

## 3. Endpoints

**Current value** — the server records a history point on every scheduled refresh:

```ts
// src/routes/api/plugins/example/count/+server.ts
import { pluralize } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { example } from '../ExampleClient';

export const GET = createWidgetEndpoint(async (url): Promise<FillDataWidgetValue> => {
	const [count, baseUrl] = await Promise.all([example.getCount(), example.getBaseUrl()]);
	return {
		value: count,
		classification: count > 0 ? ValueState.Success : ValueState.Unknown,
		unit: 'items',
		displayValue: pluralize(count, 'item'),
		url: baseUrl ?? undefined,
		tooltip: `Total items: ${count}`
	};
});
```

**Upstream already has a history** (daily counts, heatmaps) — return `current` and `history`:

```ts
export const GET = createHistoryEndpoint(async (url) => ({
	current: { ...value(total), url: baseUrl ?? undefined },
	history: days.map((d) => ({ timestamp: new Date(d.date), value: value(d.count) }))
}));
```

Both factories log errors and answer `500 { error }`, which the widget shows as "Unavailable".
History is kept per endpoint path + filters, capped at `config.historyLength`.

## Widget values

| Field            | Type               | Description                                          |
| ---------------- | ------------------ | ---------------------------------------------------- |
| `displayValue`   | `string`           | The text shown on the tile ("847 conversations")     |
| `value`          | `number \| string` | Numeric value for fills, bars and lines              |
| `classification` | `ValueState`       | `success`, `warning`, `error`, `info`, `unknown`     |
| `tooltip`        | `string`           | Hover text                                           |
| `url`            | `string?`          | Click-through link                                   |
| `unit`           | `string`           | Unit label                                           |
| `min` / `max`    | `number?`          | Scale for fill, progressbar and line (default 0-100) |
| `gradient`       | `Gradient?`        | Colour scale for line charts                         |

`list` widgets return `{ displayValue, items: FillDataWidgetValue[] }`; `text` widgets only
need `displayValue` and `classification`.

## Widget subtypes

`text`, `fill`, `progressbar`, `line`, `bar`, `statushistory`, `heatmap` (one point per day),
`list`. Components live in `src/lib/components/DataWidget.svelte` and `components/charts/`.

## Verify

`npm run check && npm run lint && npm test`, then hit the endpoint on the dev server.

## Documentation (docs branch)

Every integration needs `docs/Available Plugins/<PluginName>.md` on the `docs` branch: banner,
description, config (`plugins.<name>.url`), environment variables (skip if no auth), data
points, example configuration. `metadata.yaml` controls ordering. Chatty is a minimal no-auth
example of both code and docs.
