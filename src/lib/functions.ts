import type { ReusableFunction } from '@/types';
import { newId } from './id';

// Built-in reusable functions available in the Function Library. Users can add their own.
export const builtinFunctions: ReusableFunction[] = [
  {
    id: 'fn-setup-node',
    name: 'setupNode',
    description: 'Checkout and set up a Node.js environment, then install dependencies.',
    language: 'shell',
    params: [
      { name: 'NODE_VERSION', default: '20', description: 'Node.js version' },
      { name: 'REGISTRY', default: '', description: 'Optional npm registry' },
    ],
    env: {},
    secrets: [],
    returns: 'Configured Node.js toolchain',
    tags: ['node', 'setup'],
    builtin: true,
    body: `node --version
npm --version
npm ci --registry {{REGISTRY}}`,
  },
  {
    id: 'fn-install-deps',
    name: 'installDependencies',
    description: 'Install project dependencies using the detected package manager.',
    language: 'shell',
    params: [{ name: 'CACHE', default: 'true', description: 'Use dependency cache' }],
    env: {},
    secrets: [],
    tags: ['deps'],
    builtin: true,
    body: `if [ -f "pnpm-lock.yaml" ]; then pnpm install --frozen-lockfile
elif [ -f "yarn.lock" ]; then yarn install --frozen-lockfile
else npm ci; fi`,
  },
  {
    id: 'fn-run-tests',
    name: 'runTests',
    description: 'Run the unit test suite with coverage.',
    language: 'shell',
    params: [{ name: 'COMMAND', default: 'npm test', description: 'Test command' }],
    env: {},
    secrets: [],
    returns: 'Test report',
    tags: ['test'],
    builtin: true,
    body: `{{COMMAND}} -- --coverage`,
  },
  {
    id: 'fn-build-docker',
    name: 'buildDocker',
    description: 'Build and tag a Docker image.',
    language: 'shell',
    params: [
      { name: 'IMAGE_NAME', default: 'app', description: 'Image name' },
      { name: 'IMAGE_TAG', default: 'latest', description: 'Image tag' },
    ],
    env: {},
    secrets: [],
    tags: ['docker'],
    builtin: true,
    body: `docker build -t {{IMAGE_NAME}}:{{IMAGE_TAG}} .`,
  },
  {
    id: 'fn-push-docker',
    name: 'pushDocker',
    description: 'Push a Docker image to the registry.',
    language: 'shell',
    params: [
      { name: 'IMAGE_NAME', default: 'app', description: 'Image name' },
      { name: 'IMAGE_TAG', default: 'latest', description: 'Image tag' },
    ],
    env: {},
    secrets: ['DOCKER_USERNAME', 'DOCKER_PASSWORD'],
    tags: ['docker'],
    builtin: true,
    body: `echo "$DOCKER_PASSWORD" | docker login -u "$DOCKER_USERNAME" --password-stdin
docker push {{IMAGE_NAME}}:{{IMAGE_TAG}}`,
  },
  {
    id: 'fn-build-project',
    name: 'buildProject',
    description: 'Build the project for production.',
    language: 'shell',
    params: [{ name: 'SCRIPT', default: 'npm run build', description: 'Build command' }],
    env: {},
    secrets: [],
    returns: 'Build output in ./dist',
    tags: ['build'],
    builtin: true,
    body: `{{SCRIPT}}`,
  },
  {
    id: 'fn-deploy-k8s',
    name: 'deployK8s',
    description: 'Apply Kubernetes manifests and roll out.',
    language: 'shell',
    params: [
      { name: 'NAMESPACE', default: 'default', description: 'Kubernetes namespace' },
      { name: 'MANIFEST', default: 'k8s/', description: 'Manifest path' },
    ],
    env: {},
    secrets: ['KUBE_CONFIG'],
    tags: ['deploy', 'k8s'],
    builtin: true,
    body: `echo "$KUBE_CONFIG" > kubeconfig.yaml
export KUBECONFIG=kubeconfig.yaml
kubectl apply -f {{MANIFEST}} -n {{NAMESPACE}}
kubectl rollout status deployment -n {{NAMESPACE}}`,
  },
  {
    id: 'fn-send-slack',
    name: 'sendSlack',
    description: 'Send a Slack notification via Incoming Webhook.',
    language: 'shell',
    params: [{ name: 'MESSAGE', default: 'Deployment finished', description: 'Message text' }],
    env: {},
    secrets: ['SLACK_WEBHOOK'],
    tags: ['notify'],
    builtin: true,
    body: `curl -X POST -H 'Content-type: application/json' \\
  --data "{\\"text\\":\\"{{MESSAGE}}\\"}" "$SLACK_WEBHOOK"`,
  },
];

export function defaultFunctions(): ReusableFunction[] {
  return builtinFunctions.map((f) => ({ ...f, id: f.id.startsWith('fn-') ? f.id : newId('fn') }));
}
