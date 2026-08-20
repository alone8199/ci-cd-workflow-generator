import type { Job, Step, Trigger, Workflow, Template } from '@/types';
import { newId } from './id';

function s(partial: Partial<Step> & { name: string }): Step {
  return { id: newId('step'), enabled: true, type: 'run', run: '', ...partial };
}

function j(partial: Partial<Job> & { name: string; steps: Step[] }): Job {
  return { id: newId('job'), enabled: true, ...partial };
}

function t(partial: Partial<Trigger> & { type: Trigger['type'] }): Trigger {
  return { id: newId('trg'), enabled: true, ...partial };
}

// ---------- The default demo workflow (requirement #24) ----------
export function buildDemoWorkflow(): Workflow {
  const install = j({
    name: 'install',
    runsOn: 'ubuntu-latest',
    steps: [
      s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
      s({ name: 'Set up Node.js', type: 'uses', uses: 'actions/setup-node', version: 'v4', with: { 'node-version': '20', cache: 'npm' } }),
      s({ name: 'Install dependencies', run: 'npm ci' }),
    ],
  });
  const lint = j({
    name: 'lint',
    runsOn: 'ubuntu-latest',
    needs: [install.id],
    steps: [s({ name: 'Lint', run: 'npm run lint' })],
  });
  const test = j({
    name: 'test',
    runsOn: 'ubuntu-latest',
    needs: [lint.id],
    steps: [s({ name: 'Unit tests', run: 'npm test' })],
  });
  const build = j({
    name: 'build',
    runsOn: 'ubuntu-latest',
    needs: [test.id],
    steps: [s({ name: 'Build', run: 'npm run build' })],
  });
  const dockerBuild = j({
    name: 'docker-build',
    runsOn: 'ubuntu-latest',
    needs: [build.id],
    steps: [
      s({ name: 'Set up Docker', type: 'uses', uses: 'docker/setup-buildx-action', version: 'v3' }),
      s({ name: 'Build image', run: 'docker build -t myapp:latest .' }),
    ],
  });
  const dockerPush = j({
    name: 'docker-push',
    runsOn: 'ubuntu-latest',
    needs: [dockerBuild.id],
    steps: [
      s({ name: 'Login', type: 'uses', uses: 'docker/login-action', version: 'v3', with: { username: '${{ github.actor }}', password: '${{ secrets.GITHUB_TOKEN }}' } }),
      s({ name: 'Push image', run: 'docker push myapp:latest' }),
    ],
  });
  const deploy = j({
    name: 'deploy',
    runsOn: 'ubuntu-latest',
    needs: [dockerPush.id],
    deploy: { environment: 'production', url: 'https://myapp.example.com' },
    steps: [s({ name: 'Deploy', run: 'echo "Deploying to production..."' })],
  });

  return {
    id: newId('wf'),
    name: 'Node.js Production CI/CD',
    description: 'Push → Install → Lint → Test → Build → Docker Build → Docker Push → Deploy',
    provider: 'github',
    triggers: [t({ type: 'push', branches: ['main'] })],
    jobs: [install, lint, test, build, dockerBuild, dockerPush, deploy],
    variables: [
      { id: newId('var'), name: 'NODE_ENV', value: 'production' },
      { id: newId('var'), name: 'IMAGE_NAME', value: 'myapp' },
    ],
    secrets: [{ id: newId('sec'), name: 'DOCKER_PASSWORD', value: '', description: 'Registry password' }],
    artifacts: [],
    caches: [],
    defaultBranch: 'main',
  };
}

// ---------- Template catalog ----------
export const templates: Template[] = [
  {
    id: 'tpl-node',
    name: 'Node.js CI',
    description: 'Install, lint, test and build a Node.js app.',
    provider: 'github',
    category: 'Language',
    tags: ['node', 'ci'],
    builtin: true,
    build: () => {
      const install = j({
        name: 'build',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Setup Node', type: 'uses', uses: 'actions/setup-node', version: 'v4', with: { 'node-version': '20', cache: 'npm' } }),
          s({ name: 'Install', run: 'npm ci' }),
          s({ name: 'Lint', run: 'npm run lint' }),
          s({ name: 'Test', run: 'npm test' }),
          s({ name: 'Build', run: 'npm run build' }),
        ],
      });
      return wf('Node.js CI', 'github', [install], [t({ type: 'push', branches: ['main'] })]);;
    },
  },
  {
    id: 'tpl-python',
    name: 'Python CI',
    description: 'Set up Python, install dependencies, run tests.',
    provider: 'github',
    category: 'Language',
    tags: ['python', 'ci'],
    builtin: true,
    build: () => {
      const job = j({
        name: 'test',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Setup Python', type: 'uses', uses: 'actions/setup-python', version: 'v5', with: { 'python-version': '3.12' } }),
          s({ name: 'Install', run: 'pip install -r requirements.txt\npytest' }),
        ],
      });
      return wf('Python CI', 'github', [job], [t({ type: 'push', branches: ['main'] })]);
    },
  },
  {
    id: 'tpl-react',
    name: 'React CI',
    description: 'Lint, test and build a React app with Vite.',
    provider: 'github',
    category: 'Framework',
    tags: ['react', 'frontend'],
    builtin: true,
    build: () => {
      const job = j({
        name: 'ci',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Setup Node', type: 'uses', uses: 'actions/setup-node', version: 'v4', with: { 'node-version': '20', cache: 'npm' } }),
          s({ name: 'Install', run: 'npm ci' }),
          s({ name: 'Test', run: 'npm test' }),
          s({ name: 'Build', run: 'npm run build' }),
        ],
      });
      return wf('React CI', 'github', [job], [t({ type: 'push', branches: ['main'] })]);
    },
  },
  {
    id: 'tpl-vue',
    name: 'Vue CI',
    description: 'Lint, test and build a Vue app.',
    provider: 'github',
    category: 'Framework',
    tags: ['vue', 'frontend'],
    builtin: true,
    build: () => {
      const job = j({
        name: 'ci',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Setup Node', type: 'uses', uses: 'actions/setup-node', version: 'v4', with: { 'node-version': '20', cache: 'npm' } }),
          s({ name: 'Install', run: 'npm ci' }),
          s({ name: 'Build', run: 'npm run build' }),
        ],
      });
      return wf('Vue CI', 'github', [job], [t({ type: 'push', branches: ['main'] })]);
    },
  },
  {
    id: 'tpl-docker-build',
    name: 'Docker Build',
    description: 'Build and push a Docker image on push.',
    provider: 'github',
    category: 'Docker',
    tags: ['docker'],
    builtin: true,
    build: () => {
      const job = j({
        name: 'docker',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Set up Buildx', type: 'uses', uses: 'docker/setup-buildx-action', version: 'v3' }),
          s({ name: 'Login', type: 'uses', uses: 'docker/login-action', version: 'v3', with: { username: '${{ github.actor }}', password: '${{ secrets.GITHUB_TOKEN }}' } }),
          s({ name: 'Build & push', type: 'uses', uses: 'docker/build-push-action', version: 'v6', with: { push: 'true', tags: 'myapp:latest' } }),
        ],
      });
      return wf('Docker Build', 'github', [job], [t({ type: 'push', branches: ['main'] })]);
    },
  },
  {
    id: 'tpl-docker-deploy',
    name: 'Docker Deploy',
    description: 'Build, push and deploy a Docker image over SSH.',
    provider: 'github',
    category: 'Docker',
    tags: ['docker', 'deploy'],
    builtin: true,
    build: () => {
      const buildJob = j({
        name: 'build',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Build', run: 'docker build -t myapp:latest .' }),
        ],
      });
      const deployJob = j({
        name: 'deploy',
        runsOn: 'ubuntu-latest',
        needs: [buildJob.id],
        steps: [s({ name: 'Deploy over SSH', run: 'ssh user@server "docker pull myapp:latest && docker up -d"' })],
      });
      return wf('Docker Deploy', 'github', [buildJob, deployJob], [t({ type: 'push', branches: ['main'] })]);
    },
  },
  {
    id: 'tpl-k8s',
    name: 'Kubernetes Deploy',
    description: 'Build image and roll out to a Kubernetes cluster.',
    provider: 'github',
    category: 'Deploy',
    tags: ['k8s', 'deploy'],
    builtin: true,
    build: () => {
      const job = j({
        name: 'deploy',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Configure kubectl', run: 'echo "$KUBE_CONFIG" > kubeconfig.yaml\nexport KUBECONFIG=kubeconfig.yaml' }),
          s({ name: 'Apply', run: 'kubectl apply -f k8s/\nkubectl rollout status deployment' }),
        ],
      });
      return wf('Kubernetes Deploy', 'github', [job], [t({ type: 'push', branches: ['main'] })]);
    },
  },
  {
    id: 'tpl-npm-publish',
    name: 'NPM Publish',
    description: 'Test then publish a package to npm.',
    provider: 'github',
    category: 'Publish',
    tags: ['npm', 'publish'],
    builtin: true,
    build: () => {
      const job = j({
        name: 'publish',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Setup Node', type: 'uses', uses: 'actions/setup-node', version: 'v4', with: { 'node-version': '20', 'registry-url': 'https://registry.npmjs.org' } }),
          s({ name: 'Install', run: 'npm ci' }),
          s({ name: 'Test', run: 'npm test' }),
          s({ name: 'Publish', run: 'npm publish --access public', env: { NODE_AUTH_TOKEN: '${{ secrets.NPM_TOKEN }}' } }),
        ],
      });
      return wf('NPM Publish', 'github', [job], [t({ type: 'workflow_dispatch' }), t({ type: 'release' })]);
    },
  },
  {
    id: 'tpl-release',
    name: 'Release Workflow',
    description: 'Build and create a GitHub release on tag push.',
    provider: 'github',
    category: 'Publish',
    tags: ['release'],
    builtin: true,
    build: () => {
      const job = j({
        name: 'release',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Build', run: 'npm run build' }),
          s({ name: 'Create release', type: 'uses', uses: 'actions/github-script', version: 'v7', with: { script: 'github.rest.repos.createRelease(...)' } }),
        ],
      });
      return wf('Release Workflow', 'github', [job], [t({ type: 'tag', tags: ['v*'] }), t({ type: 'release' })]);
    },
  },
  {
    id: 'tpl-monorepo',
    name: 'Monorepo CI',
    description: 'Matrix build across multiple packages.',
    provider: 'github',
    category: 'Advanced',
    tags: ['monorepo', 'matrix'],
    builtin: true,
    build: () => {
      const job = j({
        name: 'build',
        runsOn: 'ubuntu-latest',
        strategy: { values: { package: ['web', 'api', 'docs'] } },
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Setup Node', type: 'uses', uses: 'actions/setup-node', version: 'v4', with: { 'node-version': '20' } }),
          s({ name: 'Build package', run: 'npm run build --workspace=${{ matrix.package }}' }),
        ],
      });
      return wf('Monorepo CI', 'github', [job], [t({ type: 'push', branches: ['main'] })]);
    },
  },
  {
    id: 'tpl-fullstack',
    name: 'Full Stack CI/CD',
    description: 'Frontend + backend + deploy in one pipeline.',
    provider: 'github',
    category: 'Advanced',
    tags: ['fullstack', 'cicd'],
    builtin: true,
    build: () => {
      const frontend = j({
        name: 'frontend',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Build', run: 'cd web && npm ci && npm run build' }),
        ],
      });
      const backend = j({
        name: 'backend',
        runsOn: 'ubuntu-latest',
        steps: [
          s({ name: 'Checkout', type: 'uses', uses: 'actions/checkout', version: 'v4' }),
          s({ name: 'Test', run: 'cd api && npm ci && npm test' }),
        ],
      });
      const deploy = j({
        name: 'deploy',
        runsOn: 'ubuntu-latest',
        needs: [frontend.id, backend.id],
        deploy: { environment: 'production' },
        steps: [s({ name: 'Deploy', run: 'echo deploying' })],
      });
      return wf('Full Stack CI/CD', 'github', [frontend, backend, deploy], [t({ type: 'push', branches: ['main'] })]);
    },
  },
];

function wf(
  name: string,
  provider: Workflow['provider'],
  jobs: Job[],
  triggers: Trigger[],
): Workflow {
  return {
    id: newId('wf'),
    name,
    provider,
    triggers,
    jobs,
    variables: [],
    secrets: [],
    artifacts: [],
    caches: [],
    defaultBranch: 'main',
  };
}

export function getTemplate(id: string): Template | undefined {
  return templates.find((t) => t.id === id);
}
