<p align="center">
  <a href="#-quick-start">
    <img alt="Modular Homelab Dashboard: a clock, a greeting and live tiles for CPU, memory, disk and network" src="docs/screenshots/hero.png" width="100%">
  </a>
</p>

<p align="center">
  <b>One page for everything running in your homelab, configured in a single YAML file.</b><br>
  Live tiles · charts and heatmaps · 12 integrations · secrets stay on the server
</p>

<p align="center">
  <a href="#-quick-start"><b>Quick start</b></a> ·
  <a href="#-features"><b>Features</b></a> ·
  <a href="#-integrations"><b>Integrations</b></a> ·
  <a href="#-configuration"><b>Configuration</b></a> ·
  <a href="https://kellojo.github.io/Modular-Homelab-Dashboard/"><b>Docs</b></a> ·
  <a href="https://github.com/Kellojo/Modular-Homelab-Dashboard/issues/new"><b>Report a bug</b></a>
</p>

<p align="center">
  <a href="https://github.com/Kellojo/Modular-Homelab-Dashboard/actions/workflows/docker-image.yml"><img alt="Build" src="https://img.shields.io/github/actions/workflow/status/Kellojo/Modular-Homelab-Dashboard/docker-image.yml?style=flat-square&label=build"></a>
  <a href="https://github.com/Kellojo/Modular-Homelab-Dashboard/releases"><img alt="Release" src="https://img.shields.io/github/v/release/Kellojo/Modular-Homelab-Dashboard?style=flat-square&label=release&color=16a34a"></a>
  <a href="https://github.com/Kellojo/Modular-Homelab-Dashboard/pkgs/container/modular-homelab-dashboard"><img alt="Docker image" src="https://img.shields.io/badge/ghcr.io-kellojo%2Fmodular--homelab--dashboard-2496ED?style=flat-square&logo=docker&logoColor=white"></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/Kellojo/Modular-Homelab-Dashboard?style=flat-square&color=44403c"></a>
</p>

<br>

## 👋 What is it?

Modular Homelab Dashboard is a start page for your homelab. It shows how your server is doing
(CPU, memory, disk, network, containers) next to the services you run on it (Pi-hole, Gitea,
Home Assistant, Statty and more), plus links to all your apps.

Everything lives in one `dashboard.yaml`: which tiles to show, how big they are, and where
their data comes from. The server fetches the data from your services and only hands the
browser the numbers, so **API keys and tokens never reach the page**.

<table>
  <tr>
    <td align="center" width="25%"><h3>⚡</h3><b>Live</b><br><sub>Tiles refresh on their own and pause while the tab is hidden.</sub></td>
    <td align="center" width="25%"><h3>📄</h3><b>One YAML file</b><br><sub>Edit it and reload. No database of widgets to click together.</sub></td>
    <td align="center" width="25%"><h3>🔒</h3><b>Secrets stay server-side</b><br><sub>Tokens come from the environment or the settings page, never the browser.</sub></td>
    <td align="center" width="25%"><h3>🧩</h3><b>Modular</b><br><sub>Each integration is a small client plus one endpoint per data point.</sub></td>
  </tr>
</table>

## 🚀 Quick start

Write a `dashboard.yaml` (start from the [example in this repo](dashboard.yaml)), then run the
prebuilt image:

```sh
docker run -d --name homelab-dashboard -p 3000:3000 \
  -v ./dashboard.yaml:/app/dashboard.yaml:ro \
  -v dashboard-data:/app/data \
  ghcr.io/kellojo/modular-homelab-dashboard:latest
```

Open **http://localhost:3000**. Change `dashboard.yaml` and reload the page to see your edits.

<details>
<summary><b>Docker Compose</b></summary>

<br>

```yaml
services:
  dashboard:
    image: ghcr.io/kellojo/modular-homelab-dashboard:latest
    ports:
      - '3000:3000'
    # Reading docker.sock needs root; the image runs as "node" otherwise.
    user: root
    # Report the host's processes and CPU instead of the container's.
    pid: host
    volumes:
      - ./dashboard.yaml:/app/dashboard.yaml:ro
      - ./background.jpg:/app/build/client/background.jpg:ro # optional
      - dashboard-data:/app/data
      # Only needed for the Docker integration.
      - /var/run/docker.sock:/var/run/docker.sock
    environment:
      PIHOLE_PASSWORD: ${PIHOLE_PASSWORD}
      GITEA_TOKEN: ${GITEA_TOKEN}
    restart: unless-stopped

volumes:
  dashboard-data:
```

</details>

<details>
<summary><b>From source</b></summary>

<br>

Needs Node 24 or newer.

```sh
npm install
npm run dev              # development server with hot reload
# or
npm run build && node build
```

</details>

> [!TIP]
> Not using the Docker integration? Leave out the socket and `user: root`. The image then runs
> as the unprivileged `node` user.

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🖥️ Your server at a glance</h3>
      CPU load, speed and temperature, memory, disks and network traffic, with line charts,
      bars and progress tiles that keep a short history on the server.
      <br><br>
      <img alt="The System section with CPU, RAM, disk and network tiles" src="docs/screenshots/system.png">
    </td>
    <td width="50%" valign="top">
      <h3>📈 Your services, live</h3>
      Uptime, response times, daily heatmaps and lists, straight from the tools you already
      run. Every tile links to the service behind it.
      <br><br>
      <img alt="The Statty section with status, uptime, a daily uptime heatmap and a list of monitors" src="docs/screenshots/statty.png">
    </td>
  </tr>
</table>

**And more:**

- 🧱 **Eight tile types.** Text, line chart, bar chart, status history, progress bar, fill
  level, heatmap and list, in sizes from 1×1 up.
- 🔗 **App launcher.** Link tiles with icons from any URL or the 200,000+ icons on
  [Iconify](https://icon-sets.iconify.design/), grouped into titled sections.
- ⚙️ **Settings page.** Save tokens at `/settings` instead of in environment variables. They're
  stored in a local SQLite file and a saved value wins. `DISABLE_SETTINGS=true` makes the page
  read-only.
- 🎨 **Make it yours.** A custom background with blur and brightness, an optional clock and
  greeting, and a little snow in December and January.
- 🚦 **Clear states.** Every tile shows whether it's loading, healthy, warning, failing or
  empty, and why.
- 🔐 **Plays well with auth proxies.** When the session behind Authelia, Pocket ID and the like
  expires, the page reloads so you can sign in again instead of showing stale data.

## 🧠 How it works

```mermaid
flowchart LR
    Y["dashboard.yaml"] --> P
    subgraph Dashboard["Dashboard (one Node process)"]
        direction TB
        P["Page"]
        E["Plugin endpoints<br/><sub>/api/plugins/&lt;plugin&gt;/&lt;datapoint&gt;</sub>"]
        C["Refresh job<br/><sub>refreshCron</sub>"]
        H[("History<br/><sub>in memory</sub>")]
        S[("Settings<br/><sub>SQLite</sub>")]
        C --> E --> H
        S --> E
    end
    E -- "API calls with your tokens" --> X["Pi-hole · Gitea · Statty · …"]
    E -- "systeminformation" --> O["Host"]
    B["Browser"] -- "polls each tile" --> E
    P --> B
```

- **Every tile is a data point.** A tile with `datasource: pihole` and `datapoint: blocked`
  fetches `/api/plugins/pihole/blocked`. That endpoint calls Pi-hole with your password and
  returns the value, how to display it, and whether it's healthy.
- **History is kept on the server.** A refresh job runs on `refreshCron` (every 5 minutes by
  default) and stores the last `historyLength` values per data point, so charts have data as
  soon as the page opens.
- **Secrets are resolved on the server only.** An integration reads its token from the settings
  page first, then from the environment. Neither is ever sent to the browser.

## 🔌 Integrations

Set each integration's address under `plugins` in `dashboard.yaml`, and its secret (if any) as
an environment variable or on the settings page.

| Integration                                            | Data points                                                                                                                    | Secret                      |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
| **System**                                             | `cpu.load`, `cpu.currentSpeed`, `cpu.temperature`, `memory`, `disk`, `network.traffic`, `network.totalUp`, `network.totalDown` | –                           |
| **Docker**                                             | `containers`, `containers.count`, `images`, `images.count`, `images.size`                                                      | – (needs `docker.sock`)     |
| [Statty](https://github.com/Kellojo/statty)            | `status`, `uptime`, `uptime.daily`, `monitors`, `latency`                                                                      | `STATTY_API_KEY` (optional) |
| [Uptime Kuma](https://github.com/louislam/uptime-kuma) | `uptime`                                                                                                                       | –                           |
| [Pi-hole](https://pi-hole.net)                         | `totalQueries`, `blocked`, `blocked.percentage`, `cached`, `forwarded`, `clients.active`, `sessions.count`                     | `PIHOLE_PASSWORD`           |
| [Gitea](https://gitea.com)                             | `users.heatmap`, `repos.count`, `version`, `admin.runners.busy`                                                                | `GITEA_TOKEN`               |
| [Home Assistant](https://www.home-assistant.io)        | `state`, `summary`                                                                                                             | `HOME_ASSISTANT_TOKEN`      |
| [n8n](https://n8n.io)                                  | `executions`                                                                                                                   | `N8N_API_KEY`               |
| [Gotify](https://gotify.net)                           | `messages.count`, `messages.new`, `applications.count`, `clients.count`                                                        | `GOTIFY_CLIENT_TOKEN`       |
| [Karakeep](https://karakeep.app)                       | `bookmarks.count`, `lists.count`, `tags.count`, `summary`                                                                      | `KARAKEEP_API_KEY`          |
| [AirTrail](https://github.com/johanohly/AirTrail)      | `flights.count`, `distance`, `duration`, `summary`                                                                             | `AIRTRAIL_TOKEN`            |
| SiteWatcher                                            | `uptime`, `monitors`                                                                                                           | – (public status page)      |
| Chatty                                                 | `conversations`, `conversations.daily`, `models`, `providers`, `custom-mappings`, `proxy-requests`                             | –                           |

Some data points take `datafilters`, for example `volume` for `disk` (`/,/mnt/data`),
`username` for Gitea's heatmap, `entity_id` for Home Assistant's `state`, and `monitor`,
`window` (`day`, `week`, `month`) or `days` for Statty.

> [!NOTE]
> Statty without an API key sees the monitors on your public status page. Give it a key with
> the `status:read` scope to include private ones.

### SiteWatcher

Set `plugins.sitewatcher.url` to a public status-page URL, including its page path.
No API key or owner token is needed. The server reads `<page>/data?days=1` with the
shared 10-second request timeout; redirects are not followed.

```yaml
plugins:
  sitewatcher:
    url: https://monitoring.kurkov.dev/demo

widgets:
  - type: datawidget
    subtype: fill
    title: Successful HTTP samples (last day)
    datasource: sitewatcher
    datapoint: uptime
  - type: datawidget
    subtype: list
    title: Current site states
    datasource: sitewatcher
    datapoint: monitors
```

`uptime` is the percentage of saved successful HTTP samples out of successful plus
failed samples in the last day, not a wall-time SLA. Unknown samples are excluded;
without successful or failed samples it shows `N/A`, even if unknown samples exist.
`monitors` uses each site's `current_state`, not historical `latest_availability`:
available and unavailable are green and red; paused, no recent data and unfamiliar
states remain unknown. Both widgets link to the public page. A failed or malformed
response produces a widget error rather than a healthy fallback.

## 🔧 Configuration

### `dashboard.yaml`

```yaml
config:
  refreshCron: '*/5 * * * *' # how often the server refreshes every data point
  historyLength: 120 # values kept per data point for charts
  showClock: true
  background:
    url: ./background.jpg
    blur: 0.5rem
    brightness: 0.25

plugins:
  pihole:
    url: https://pihole.example.com
  statty:
    url: https://status.example.com

widgets:
  - type: title
    title: Network

  - type: datawidget
    subtype: line
    title: Blocked
    iconify: lucide:shield
    datasource: pihole
    datapoint: blocked.percentage
    width: 2

  - type: link
    title: Jellyfin
    subtitle: Media Server
    url: https://jellyfin.example.com
    icon: https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/jellyfin.png
```

| Setting                         | Default       | Notes                                                         |
| ------------------------------- | ------------- | ------------------------------------------------------------- |
| `refreshCron`                   | `*/5 * * * *` | Cron expression for the server-side refresh                   |
| `historyLength`                 | `120`         | Values kept per data point                                    |
| `showClock`                     | `true`        | The clock and greeting at the top                             |
| `background`                    | –             | `url`, `blur` and `brightness` of the page background         |
| `disableSeasonalEvents`         | `false`       | Turns off the winter snow                                     |
| `disableSessionExpirationCheck` | `false`       | Stops reloading the page when an auth proxy's session expires |

### Widgets

| Field                     | Applies to           | Notes                                                                            |
| ------------------------- | -------------------- | -------------------------------------------------------------------------------- |
| `type`                    | all                  | `title`, `link`, `text` or `datawidget`                                          |
| `subtype`                 | `datawidget`         | `text`, `line`, `bar`, `statushistory`, `progressbar`, `fill`, `heatmap`, `list` |
| `title`, `subtitle`       | all                  | A data widget's `subtitle` replaces its value text                               |
| `datasource`, `datapoint` | `datawidget`         | Which [integration](#-integrations) and data point to show                       |
| `datafilters`             | `datawidget`         | Passed to the data point as query parameters                                     |
| `width`, `height`         | all but `title`      | Size in grid cells, default 1×1                                                  |
| `url`                     | `link`               | Where the tile leads                                                             |
| `icon`, `iconify`         | `link`, `datawidget` | An image URL, or an Iconify name such as `lucide:cpu`                            |
| `iconRounded`             | `link`, `datawidget` | Round the icon's corners, default `true`                                         |
| `refreshInterval`         | `datawidget`         | Milliseconds between refreshes in the browser, default 10000                     |
| `minValue`, `maxValue`    | `datawidget`         | Fixed range for charts and progress bars                                         |

### Environment variables

| Variable           | Default                          | Notes                                                               |
| ------------------ | -------------------------------- | ------------------------------------------------------------------- |
| Integration tokens | –                                | See [Integrations](#-integrations). A value saved in settings wins. |
| `DATA_DIR`         | `./data` (`/app/data` in Docker) | Where the SQLite file with saved settings lives                     |
| `DISABLE_SETTINGS` | `false`                          | Makes the settings page read-only, e.g. on a shared dashboard       |
| `PORT`             | `3000`                           |                                                                     |

The full docs, including every integration's options, are at
**[kellojo.github.io/Modular-Homelab-Dashboard](https://kellojo.github.io/Modular-Homelab-Dashboard/)**.

## 📦 Releases

| Tag                  | Published when                                                       |
| -------------------- | -------------------------------------------------------------------- |
| `:latest`, `:v2.0.1` | a version tag is pushed (`git tag v2.0.1 && git push origin v2.0.1`) |
| `:main`              | every push to `main`                                                 |

The workflow is `.github/workflows/docker-image.yml`. On a tag it also sets `package.json`'s
version, so the version in the page footer matches the image.

## 💻 Development

<p>
  <img alt="SvelteKit" src="https://img.shields.io/badge/SvelteKit-FF3E00?style=flat-square&logo=svelte&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white">
  <img alt="Iconify" src="https://img.shields.io/badge/Iconify-1769AA?style=flat-square&logo=iconify&logoColor=white">
</p>

```sh
npm run dev     # dev server
npm run check   # typecheck
npm run lint    # Prettier and ESLint
npm test        # unit tests
```

- **Adding an integration** takes a client and one endpoint per data point:

  ```
  src/routes/api/plugins/<plugin>/
  ├── <Plugin>Client.ts          # extends PluginClient
  └── <datapoint>/+server.ts     # dots in a data point are directory levels
  ```

  Declare its secret in `src/env.ts` and add an example to `dashboard.yaml`. The full walkthrough
  is in [`.opencode/skills/dashboard-integration/SKILL.md`](.opencode/skills/dashboard-integration/SKILL.md).

- Shared server code lives in `src/lib/server/`: `plugin-client.ts` (HTTP clients and auth),
  `endpoints.ts` (widget and history endpoints), `refresh.ts` (the refresh job), `secrets.ts`
  and `db.ts` (the settings page's storage).
- Tiles and charts are in `src/lib/components/`.
- Screenshots in `docs/screenshots/` come from a local instance with demo data.

## 🤝 Contributing

Bug reports, ideas and pull requests are welcome.
[Open an issue](https://github.com/Kellojo/Modular-Homelab-Dashboard/issues/new) to report a bug
or suggest an integration, and run `npm run check`, `npm run lint` and `npm test` before sending
a PR.

<p align="center">
  <sub>If the dashboard brightens up your homelab, consider giving it a ⭐</sub>
</p>
