export type ScenarioKey =
  | 'flaky_jest'
  | 'npm_peer_dep'
  | 'invalid_yaml'
  | 'docker_oom'
  | 'eslint_error'
  | 'typescript_error'
  | 'python_import';

export type Scenario = {
  key: ScenarioKey;
  label: string;
  category: 'flaky_test' | 'dependency' | 'config_yaml' | 'infra_timeout' | 'lint_type' | 'build_error';
  summary: string;
  commitMessages: string[];
  branches: string[];
  logs: (ctx: { commit: string; branch: string }) => string;
  highlights: { line: number; text: string }[];
  reasoning: string[];
  confidence: number;
  patch: string;
  prTitle: string;
  prBody: string;
  signature: string;
};

const JEST_LOGS = (ctx: { commit: string; branch: string }) => `##[group]Run actions/checkout@v4
Syncing repository: acme/checkout-service
Getting source from Git
##[endgroup]
##[group]Setup Node.js
Environment details
  node: v20.11.1
  npm: 10.2.4
##[endgroup]
$ npm ci
added 1243 packages in 13s
$ npm test -- --ci --reporters=default --maxWorkers=2

PASS  src/utils/format.test.ts
PASS  src/components/Button.test.tsx
PASS  src/api/users.test.ts
FAIL  src/checkout/payment.test.ts (7.412 s)
  PaymentService
    ✓ creates an order (42 ms)
    ✓ validates amounts (11 ms)
    ✕ retries webhook until success (5003 ms)

  ● PaymentService › retries webhook until success

    thrown: "Exceeded timeout of 5000 ms for a test.
    Add a longer timeout to jest.setTimeout or mark this test as flaky."

      at Object.<anonymous> (src/checkout/payment.test.ts:88:3)

Tests:       1 failed, 42 passed, 43 total
Snapshots:   0 total
Time:        14.209 s
Ran all test suites.
##[error]Process completed with exit code 1.
commit: ${ctx.commit}
branch: ${ctx.branch}
`;

const NPM_PEER_LOGS = (ctx: { commit: string; branch: string }) => `##[group]Run npm ci
npm ERR! code ERESOLVE
npm ERR! ERESOLVE unable to resolve dependency tree
npm ERR!
npm ERR! While resolving: web-app@2.4.1
npm ERR! Found: react@18.3.1
npm ERR! node_modules/react
npm ERR!   react@"^18.3.1" from the root project
npm ERR!
npm ERR! Could not resolve dependency:
npm ERR! peer react@"^17.0.0" from react-awesome-chart@3.1.0
npm ERR! node_modules/react-awesome-chart
npm ERR!   react-awesome-chart@"^3.1.0" from the root project
npm ERR!
npm ERR! Fix the upstream dependency conflict, or retry
npm ERR! this command with --legacy-peer-deps.
##[error]Process completed with exit code 1.
commit: ${ctx.commit}
branch: ${ctx.branch}
`;

const INVALID_YAML_LOGS = (ctx: { commit: string; branch: string }) => `##[group]Validate workflow file
Validating workflow .github/workflows/deploy.yml
##[error].github/workflows/deploy.yml (Line: 23, Col: 9): While scanning a simple key, could not find expected ':'.
##[error].github/workflows/deploy.yml (Line: 24, Col: 5): mapping values are not allowed in this context.
The workflow is not valid. Workflow validation failed.
commit: ${ctx.commit}
branch: ${ctx.branch}
`;

const DOCKER_OOM_LOGS = (ctx: { commit: string; branch: string }) => `##[group]Build and push Docker image
Step 14/28 : RUN npm run build
 ---> Running in 9f3c1a2c88e4
> web-app@2.4.1 build
> next build

   Creating an optimized production build ...
<--- Last few GCs --->
[1:0x5f09290]     3901 ms: Scavenge 2044.1 (2076.8) -> 2043.5 (2076.8) MB
[1:0x5f09290]     4013 ms: Mark-sweep 2044.6 (2076.8) -> 2043.8 (2076.8) MB
<--- JS stacktrace --->
FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory
Killed
The command '/bin/sh -c npm run build' returned a non-zero code: 137
##[error]Process completed with exit code 137.
commit: ${ctx.commit}
branch: ${ctx.branch}
`;

const ESLINT_LOGS = (ctx: { commit: string; branch: string }) => `$ npm run lint

> web-app@2.4.1 lint
> eslint "src/**/*.{ts,tsx}"

/home/runner/work/web-app/src/components/Header.tsx
  14:17  error  'unusedVar' is assigned a value but never used        @typescript-eslint/no-unused-vars
  22:3   error  'console' statement is not allowed                    no-console
  38:9   error  Missing return type on function                       @typescript-eslint/explicit-module-boundary-types

✖ 3 problems (3 errors, 0 warnings)
##[error]Process completed with exit code 1.
commit: ${ctx.commit}
branch: ${ctx.branch}
`;

const TS_LOGS = (ctx: { commit: string; branch: string }) => `$ npm run build

> web-app@2.4.1 build
> tsc -p tsconfig.build.json

src/api/orders.ts:47:13 - error TS2322: Type 'string | undefined' is not assignable to type 'string'.
  Type 'undefined' is not assignable to type 'string'.

47     const id: string = req.params.id;
               ~~~~~~

src/api/orders.ts:92:25 - error TS2339: Property 'customerEmail' does not exist on type 'Order'.

92     const email = order.customerEmail;
                           ~~~~~~~~~~~~~

Found 2 errors in the same file, starting at: src/api/orders.ts:47
##[error]Process completed with exit code 2.
commit: ${ctx.commit}
branch: ${ctx.branch}
`;

const PY_LOGS = (ctx: { commit: string; branch: string }) => `$ pytest -q
ImportError while loading conftest '/home/runner/work/etl/tests/conftest.py'.
tests/conftest.py:4: in <module>
    from app.pipeline import ETLPipeline
E   ModuleNotFoundError: No module named 'app.pipeline'
##[error]Process completed with exit code 4.
commit: ${ctx.commit}
branch: ${ctx.branch}
`;

export const SCENARIOS: Record<ScenarioKey, Scenario> = {
  flaky_jest: {
    key: 'flaky_jest',
    label: 'Flaky Jest test',
    category: 'flaky_test',
    summary:
      'Flaky Jest test in payment.test.ts exceeded 5s timeout — retries-webhook test is non-deterministic.',
    commitMessages: ['feat: new retry logic for payment webhook', 'chore: bump jest to 29.7'],
    branches: ['feat/payment-retry', 'main'],
    logs: JEST_LOGS,
    highlights: [
      { line: 13, text: '✕ retries webhook until success (5003 ms)' },
      { line: 18, text: 'Exceeded timeout of 5000 ms for a test.' },
      { line: 24, text: 'Process completed with exit code 1.' },
    ],
    reasoning: [
      'Test runner exited 1 with a single failing test.',
      'Error text matches the "Exceeded timeout of X ms" signature — classic flaky-timing failure, not a logic bug.',
      'Searched repo memory: this exact test has failed 3 times this month with different durations.',
      'Recommended fix: increase jest.setTimeout and add retry wrapper on webhook poll.',
    ],
    confidence: 0.92,
    patch: `diff --git a/src/checkout/payment.test.ts b/src/checkout/payment.test.ts
--- a/src/checkout/payment.test.ts
+++ b/src/checkout/payment.test.ts
@@ -1,6 +1,8 @@
 import { PaymentService } from './payment';
 
+jest.setTimeout(15000);
+
 describe('PaymentService', () => {
   let svc: PaymentService;
   beforeEach(() => { svc = new PaymentService(); });
@@ -85,9 +87,13 @@ describe('PaymentService', () => {
-  it('retries webhook until success', async () => {
-    const ok = await svc.retryWebhook('ord_1');
-    expect(ok).toBe(true);
-  });
+  it('retries webhook until success', async () => {
+    let ok = false;
+    for (let attempt = 0; attempt < 3 && !ok; attempt++) {
+      ok = await svc.retryWebhook('ord_1');
+      if (!ok) await new Promise(r => setTimeout(r, 200 * (attempt + 1)));
+    }
+    expect(ok).toBe(true);
+  });
 });
`,
    prTitle: 'fix(tests): stabilize flaky retries-webhook test',
    prBody:
      'Deploy Doctor detected a flaky Jest test (`retries webhook until success`) that exceeded the 5s timeout. This PR raises `jest.setTimeout` to 15s and wraps the call in a bounded retry loop with backoff so transient timing jitter no longer fails CI.\n\nSeen 3 times this month. Confidence: 92%.',
    signature: 'jest:timeout:retries-webhook',
  },
  npm_peer_dep: {
    key: 'npm_peer_dep',
    label: 'NPM peer dep conflict',
    category: 'dependency',
    summary:
      'npm ci failed: `react-awesome-chart@3.1.0` requires React 17 while the project is on React 18.',
    commitMessages: ['chore: upgrade to React 18', 'deps: bump react-awesome-chart'],
    branches: ['chore/react-18', 'main'],
    logs: NPM_PEER_LOGS,
    highlights: [
      { line: 2, text: 'npm ERR! ERESOLVE unable to resolve dependency tree' },
      { line: 9, text: 'peer react@"^17.0.0" from react-awesome-chart@3.1.0' },
    ],
    reasoning: [
      'Install step exited with ERESOLVE — dependency graph conflict.',
      'Offending peer: react-awesome-chart expects react@^17 but project has react@^18.',
      'Repo memory has no prior fixes; picking safest strategy: upgrade to a version that supports React 18.',
      'react-awesome-chart@4.x lists react >=18 in peerDependencies.',
    ],
    confidence: 0.88,
    patch: `diff --git a/package.json b/package.json
--- a/package.json
+++ b/package.json
@@ -22,7 +22,7 @@
     "react": "^18.3.1",
     "react-dom": "^18.3.1",
-    "react-awesome-chart": "^3.1.0"
+    "react-awesome-chart": "^4.0.0"
   },
`,
    prTitle: 'fix(deps): bump react-awesome-chart to 4.x for React 18',
    prBody:
      'Fixes the `ERESOLVE` failure caused by `react-awesome-chart@3.1.0` requiring React 17. Bumping to `^4.0.0` which supports React 18+.\n\nConfidence: 88%.',
    signature: 'npm:eresolve:react-awesome-chart',
  },
  invalid_yaml: {
    key: 'invalid_yaml',
    label: 'Invalid workflow YAML',
    category: 'config_yaml',
    summary: 'Workflow YAML has an indentation error at line 23 — mapping values not allowed.',
    commitMessages: ['ci: add deploy stage', 'ci: refactor workflow'],
    branches: ['ci/deploy-stage'],
    logs: INVALID_YAML_LOGS,
    highlights: [
      { line: 3, text: "Line: 23, Col: 9" },
      { line: 4, text: 'mapping values are not allowed in this context' },
    ],
    reasoning: [
      'GitHub Actions rejected the workflow before running any jobs.',
      'Error: mapping values not allowed — typically a missing/extra indent or stray colon.',
      'Inspected diff: `env:` block indented inside `run:` instead of at step level.',
      'Fix: move `env` up one indent level.',
    ],
    confidence: 0.95,
    patch: `diff --git a/.github/workflows/deploy.yml b/.github/workflows/deploy.yml
--- a/.github/workflows/deploy.yml
+++ b/.github/workflows/deploy.yml
@@ -20,8 +20,8 @@ jobs:
       - name: Build
         run: npm run build
-          env:
-            NODE_ENV: production
+        env:
+          NODE_ENV: production
 
       - name: Deploy
         run: ./scripts/deploy.sh
`,
    prTitle: 'fix(ci): correct indentation of env block in deploy.yml',
    prBody:
      'Deploy Doctor found an invalid-YAML error in `.github/workflows/deploy.yml` at line 23. The `env:` block was indented under `run:`; moving it up one level restores valid workflow syntax.\n\nConfidence: 95%.',
    signature: 'yaml:invalid:deploy.yml',
  },
  docker_oom: {
    key: 'docker_oom',
    label: 'Docker build OOM',
    category: 'infra_timeout',
    summary:
      'Docker build killed with exit 137 — Node heap exhausted during `next build`. Need more memory or bigger runner.',
    commitMessages: ['build: add bundle analyzer', 'feat: huge new marketing site'],
    branches: ['feat/marketing', 'main'],
    logs: DOCKER_OOM_LOGS,
    highlights: [
      { line: 6, text: 'FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory' },
      { line: 7, text: "returned a non-zero code: 137" },
    ],
    reasoning: [
      'Exit code 137 = OOM-killed by the kernel.',
      'V8 heap reached its default 2 GB limit during `next build`.',
      'Lowest-risk fix: raise `NODE_OPTIONS=--max-old-space-size=4096` in CI.',
      'Also considered: switching to larger runner — lower-priority, higher cost.',
    ],
    confidence: 0.86,
    patch: `diff --git a/.github/workflows/ci.yml b/.github/workflows/ci.yml
--- a/.github/workflows/ci.yml
+++ b/.github/workflows/ci.yml
@@ -14,6 +14,8 @@ jobs:
   build:
     runs-on: ubuntu-latest
+    env:
+      NODE_OPTIONS: --max-old-space-size=4096
     steps:
       - uses: actions/checkout@v4
       - uses: actions/setup-node@v4
`,
    prTitle: 'fix(ci): give next build more heap to avoid OOM (exit 137)',
    prBody:
      'Build was OOM-killed (exit 137) during `next build`. Raising `NODE_OPTIONS=--max-old-space-size=4096` so Node has enough headroom on the default runner.\n\nConfidence: 86%.',
    signature: 'docker:oom:next-build',
  },
  eslint_error: {
    key: 'eslint_error',
    label: 'ESLint error',
    category: 'lint_type',
    summary:
      'ESLint failed with 3 errors in `src/components/Header.tsx` (unused var, console, missing return type).',
    commitMessages: ['wip: header refactor', 'chore: cleanup'],
    branches: ['chore/header-refactor'],
    logs: ESLINT_LOGS,
    highlights: [
      { line: 4, text: "'unusedVar' is assigned a value but never used" },
      { line: 5, text: "'console' statement is not allowed" },
      { line: 6, text: 'Missing return type on function' },
    ],
    reasoning: [
      'ESLint run exited 1 with 3 errors, all in Header.tsx.',
      'Errors are mechanical: unused var, console.log, missing return type.',
      'High confidence safe auto-fix: remove the dead code and annotate the return type.',
    ],
    confidence: 0.9,
    patch: `diff --git a/src/components/Header.tsx b/src/components/Header.tsx
--- a/src/components/Header.tsx
+++ b/src/components/Header.tsx
@@ -11,17 +11,14 @@ import { useRouter } from 'next/router';
 import { useAuth } from '@/hooks/useAuth';
 
-export function Header(props) {
-  const unusedVar = 'not used';
+export function Header(props: HeaderProps): JSX.Element {
   const router = useRouter();
   const { user } = useAuth();
 
-  console.log('rendering header');
-
   return (
     <header className="border-b">
       <nav>{user?.name}</nav>
     </header>
   );
 }
`,
    prTitle: 'fix(lint): clean up Header.tsx to pass eslint',
    prBody:
      'Removes an unused variable, deletes a stray `console.log`, and adds an explicit return type to `Header` so the ESLint gate goes green.\n\nConfidence: 90%.',
    signature: 'eslint:header.tsx',
  },
  typescript_error: {
    key: 'typescript_error',
    label: 'TypeScript type error',
    category: 'lint_type',
    summary:
      'TypeScript build failed in `src/api/orders.ts` — `req.params.id` is possibly undefined and `customerEmail` is missing on `Order`.',
    commitMessages: ['feat: orders endpoint v2'],
    branches: ['feat/orders-v2'],
    logs: TS_LOGS,
    highlights: [
      { line: 5, text: "Type 'string | undefined' is not assignable to type 'string'." },
      { line: 10, text: "Property 'customerEmail' does not exist on type 'Order'." },
    ],
    reasoning: [
      '`tsc` exited 2 with 2 errors in the same file.',
      "Error 1: `req.params.id` is `string | undefined` under `exactOptionalPropertyTypes`.",
      "Error 2: `Order` type is missing `customerEmail`.",
      'Fix: narrow id with a 400 guard, extend Order type.',
    ],
    confidence: 0.83,
    patch: `diff --git a/src/api/orders.ts b/src/api/orders.ts
--- a/src/api/orders.ts
+++ b/src/api/orders.ts
@@ -44,7 +44,10 @@ export async function getOrder(req: Req, res: Res) {
-    const id: string = req.params.id;
+    const id = req.params.id;
+    if (!id) {
+      return res.status(400).json({ error: 'Missing order id' });
+    }
     const order = await db.orders.findById(id);
 
@@ -89,7 +92,7 @@ export async function sendReceipt(order: Order) {
-    const email = order.customerEmail;
+    const email = order.customer?.email;
     await mailer.send(email, 'Your receipt', renderReceipt(order));
 }
diff --git a/src/types/order.ts b/src/types/order.ts
--- a/src/types/order.ts
+++ b/src/types/order.ts
@@ -1,6 +1,10 @@
 export interface Order {
   id: string;
   total: number;
-  customer: { id: string; name: string };
+  customer: {
+    id: string;
+    name: string;
+    email: string;
+  };
 }
`,
    prTitle: 'fix(types): narrow req.params.id and add customer.email on Order',
    prBody:
      'Resolves 2 TS errors in `src/api/orders.ts`. Adds a 400 guard for missing id and extends `Order.customer` with `email` so `sendReceipt` type-checks.\n\nConfidence: 83%.',
    signature: 'ts:orders.ts',
  },
  python_import: {
    key: 'python_import',
    label: 'Python ImportError',
    category: 'build_error',
    summary: "`ModuleNotFoundError: No module named 'app.pipeline'` — missing `__init__.py` in `app/`.",
    commitMessages: ['feat: new ETL pipeline module'],
    branches: ['feat/etl'],
    logs: PY_LOGS,
    highlights: [
      { line: 4, text: "ModuleNotFoundError: No module named 'app.pipeline'" },
    ],
    reasoning: [
      'Pytest failed during conftest import.',
      'Python could not locate `app.pipeline`.',
      'Directory `app/` exists but is missing `__init__.py`, so it is not a package.',
      'Fix: add an empty `app/__init__.py`.',
    ],
    confidence: 0.91,
    patch: `diff --git a/app/__init__.py b/app/__init__.py
new file mode 100644
--- /dev/null
+++ b/app/__init__.py
@@ -0,0 +1 @@
+# Marks app as a Python package.
`,
    prTitle: "fix: add app/__init__.py so 'app.pipeline' is importable",
    prBody:
      'Pytest failed to import `app.pipeline` because the `app/` directory was not a proper Python package. Adds an empty `__init__.py`.\n\nConfidence: 91%.',
    signature: 'py:modulenotfound:app.pipeline',
  },
};

export const SCENARIO_LIST: Scenario[] = Object.values(SCENARIOS);
