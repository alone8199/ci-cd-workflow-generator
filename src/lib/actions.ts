import type { ActionDef } from '@/types';

// Curated, real action references grouped by provider. New platforms can add their
// own catalog here without touching the UI.
export const actionLibrary: ActionDef[] = [
  // GitHub Actions
  {
    id: 'gh-checkout',
    ref: 'actions/checkout',
    version: 'v4',
    provider: 'github',
    category: 'Source',
    description: 'Check out the repository into the workspace.',
    inputs: [{ name: 'fetch-depth', description: 'Number of commits to fetch (0 = full history)', default: '1' }],
  },
  {
    id: 'gh-setup-node',
    ref: 'actions/setup-node',
    version: 'v4',
    provider: 'github',
    category: 'Runtime',
    description: 'Set up a Node.js environment.',
    inputs: [
      { name: 'node-version', description: 'Node.js version', default: '20' },
      { name: 'cache', description: 'Package manager cache', default: 'npm' },
    ],
  },
  {
    id: 'gh-setup-python',
    ref: 'actions/setup-python',
    version: 'v5',
    provider: 'github',
    category: 'Runtime',
    description: 'Set up a Python environment.',
    inputs: [{ name: 'python-version', description: 'Python version', default: '3.12' }],
  },
  {
    id: 'gh-setup-go',
    ref: 'actions/setup-go',
    version: 'v5',
    provider: 'github',
    category: 'Runtime',
    description: 'Set up a Go environment.',
    inputs: [{ name: 'go-version', description: 'Go version', default: '1.22' }],
  },
  {
    id: 'gh-setup-java',
    ref: 'actions/setup-java',
    version: 'v4',
    provider: 'github',
    category: 'Runtime',
    description: 'Set up a Java/JDK environment.',
    inputs: [
      { name: 'distribution', description: 'JDK distribution', default: 'temurin' },
      { name: 'java-version', description: 'Java version', default: '17' },
    ],
  },
  {
    id: 'gh-upload-artifact',
    ref: 'actions/upload-artifact',
    version: 'v4',
    provider: 'github',
    category: 'Artifacts',
    description: 'Upload build artifacts.',
    inputs: [
      { name: 'name', description: 'Artifact name' },
      { name: 'path', description: 'Files or paths to upload' },
    ],
  },
  {
    id: 'gh-download-artifact',
    ref: 'actions/download-artifact',
    version: 'v4',
    provider: 'github',
    category: 'Artifacts',
    description: 'Download build artifacts.',
    inputs: [{ name: 'name', description: 'Artifact name' }],
  },
  {
    id: 'gh-cache',
    ref: 'actions/cache',
    version: 'v4',
    provider: 'github',
    category: 'Cache',
    description: 'Cache dependencies and build outputs.',
    inputs: [
      { name: 'path', description: 'Paths to cache' },
      { name: 'key', description: 'Cache key' },
    ],
  },
  {
    id: 'gh-docker-login',
    ref: 'docker/login-action',
    version: 'v3',
    provider: 'github',
    category: 'Docker',
    description: 'Log in to a container registry.',
    inputs: [
      { name: 'registry', description: 'Registry URL' },
      { name: 'username', description: 'Username', default: '${{ github.actor }}' },
      { name: 'password', description: 'Password / token', default: '${{ secrets.GITHUB_TOKEN }}' },
    ],
  },
  {
    id: 'gh-docker-build-push',
    ref: 'docker/build-push-action',
    version: 'v6',
    provider: 'github',
    category: 'Docker',
    description: 'Build and push a Docker image.',
    inputs: [
      { name: 'push', description: 'Push the image', default: 'true' },
      { name: 'tags', description: 'Image tags' },
      { name: 'platforms', description: 'Target platforms', default: 'linux/amd64' },
    ],
  },
  {
    id: 'gh-docker-setup-buildx',
    ref: 'docker/setup-buildx-action',
    version: 'v3',
    provider: 'github',
    category: 'Docker',
    description: 'Set up Docker Buildx.',
  },
  {
    id: 'gh-github-script',
    ref: 'actions/github-script',
    version: 'v7',
    provider: 'github',
    category: 'Utility',
    description: 'Run a script using the GitHub API.',
    inputs: [{ name: 'script', description: 'JavaScript to run' }],
  },
  {
    id: 'gh-gh-pages',
    ref: 'peaceiris/actions-gh-pages',
    version: 'v4',
    provider: 'github',
    category: 'Deploy',
    description: 'Publish to GitHub Pages.',
    inputs: [
      { name: 'github_token', description: 'Token', default: '${{ secrets.GITHUB_TOKEN }}' },
      { name: 'publish_dir', description: 'Directory to publish' },
    ],
  },
  // Common / cross-platform pseudo-actions (rendered as comments or scripts)
  {
    id: 'cm-setup-node',
    ref: 'setup-node',
    version: '20',
    provider: 'common',
    category: 'Runtime',
    description: 'Install Node.js (rendered as a script step on non-GitHub platforms).',
    inputs: [{ name: 'version', description: 'Node version', default: '20' }],
  },
  {
    id: 'cm-docker-build',
    ref: 'docker/build',
    version: '',
    provider: 'common',
    category: 'Docker',
    description: 'Build a Docker image (rendered as `docker build`).',
    inputs: [
      { name: 'image', description: 'Image name' },
      { name: 'dockerfile', description: 'Dockerfile path', default: './Dockerfile' },
    ],
  },
];

export function actionsForProvider(provider: string): ActionDef[] {
  return actionLibrary.filter((a) => a.provider === provider || a.provider === 'common');
}
