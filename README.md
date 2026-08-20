# CI/CD Workflow Generator

A professional visual IDE for designing, configuring, validating and exporting CI/CD pipelines. Build production-ready workflows for **GitHub Actions**, **GitLab CI/CD**, **Jenkins Pipeline**, **CircleCI**, **Bitbucket Pipelines**, **Azure DevOps** and a generic **Custom YAML** provider — all from a single, live model.

> "Build pipelines visually. Export production-ready workflows."

## Features

- **Visual builder** — Drag, nest, reorder, enable/disable, duplicate, collapse and rename triggers, jobs, steps and reusable functions.
- **Multi-platform adapter** — A clean `Provider` interface; switching the platform regenerates the code instantly. Adding a new platform only requires dropping in a new adapter.
- **Real-time code generation** — The code panel mirrors the builder on every change. Native language for every platform (YAML, Groovy / Jenkinsfile) plus a JSON view of the model.
- **Live editor** — Monaco editor with syntax highlighting, line numbers, folding, search, copy and download. The editor is fully bidirectional: when the platform supports a parser (GitHub Actions) edits sync back into the builder; for other platforms your code is preserved as a *Custom Code* section.
- **Function / Reusable Component system** — Define your own shell, Python, JavaScript, TypeScript, YAML, JSON, Docker, or custom functions with parameters, defaults, secrets, env and tags. A built-in Function Library ships with `setupNode`, `buildDocker`, `pushDocker`, `deployK8s`, `sendSlack` and more.
- **Action library** — A curated catalog of common actions (`actions/checkout@v4`, `actions/setup-node@v4`, `docker/build-push-action@v6`, …) searchable in the sidebar. Click to add to the active job.
- **Templates** — 12 built-in templates (Node.js CI, Python CI, React CI, Vue CI, Docker Build, Docker Deploy, Kubernetes Deploy, NPM Publish, Release Workflow, Monorepo CI, Full Stack CI/CD, …). Save your own as user templates.
- **Import / Export** — Paste, upload, or fetch from URL. GitHub Actions YAML is parsed back into the builder. Other platforms load the code as custom code that you can still edit and export.
- **Validation** — Real-time checks for triggers, jobs, dependencies, secret references, and cycles. Click an issue to focus the offending node.
- **Pipeline graph** — Interactive node graph (React Flow) with layered DAG layout, drag-to-connect for adding job dependencies, minimap and controls.
- **Environment / Secrets** — Dedicated editor with masked values. Generated code uses the right platform-specific reference syntax (`${{ secrets.X }}`, `${X}`, `$(X)`, etc.).
- **Undo / Redo** — Full history with `Ctrl+Z` / `Ctrl+Shift+Z`.
- **Command palette** — `Ctrl/Cmd + K` to jump between every action.
- **Light / Dark / System themes** — Crisp typography, tasteful animations, and a layout inspired by Vercel / Linear / GitHub.
- **Landing page** — Recent workflows, platform overview, feature highlights and a Home button to return to it.
- **AI assistant** — Generate, Explain, Optimize, Convert. The generator uses a heuristic compiler to turn a natural-language description into a real, editable workflow.
- **Responsive** — Adapts to desktop, laptop, tablet and mobile.
- **Persistence** — Workflows, functions, user templates, recent items and theme are auto-saved to `localStorage`.

## Quick start

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build to dist/
npm run preview  # preview the production build
```

The first time you open the app it loads a complete demo workflow — **Node.js Production CI/CD** — with a `push` trigger, seven chained jobs (install, lint, test, build, docker-build, docker-push, deploy) and live code generation in the bottom panel.

## Architecture

```
src/
├── components/           UI components (Builder, Graph, Code Panel, Properties, Dialogs)
├── providers/            Provider adapters (github, gitlab, jenkins, circleci, bitbucket, azure, custom)
│                         Each adapter implements { meta, schema, generate, parse? }
├── lib/                  Pure logic — yaml, validation, actions, functions, templates
├── store/                Zustand store with undo/redo and persistence
├── types/                Domain model
└── App.tsx               Layout, keyboard shortcuts, theme, dialog orchestration
```

### Adding a new CI/CD platform

1. Create `src/providers/<your-provider>.ts`.
2. Export a `ProviderAdapter` implementing `meta`, `schema`, `generate(wf, ctx)` and (optionally) `parse(text, ctx)`.
3. Register it in `src/providers/index.ts`.

The UI picks up the new platform automatically — it appears in the header platform switcher, the landing page cards and the template picker.

## License

MIT
