import Link from 'next/link';
import { LandingNav } from '@/components/nav';
import { MiniDemo } from '@/components/mini-demo';
import { Button } from '@/components/ui/button';
import { ArrowRight, Activity, Brain, GitPullRequest, History, BellRing, ShieldCheck, Zap, LineChart, Stethoscope, Hexagon } from 'lucide-react';

const FEATURES = [
  {
    icon: Activity,
    title: 'Live Pipeline Feed',
    desc: 'Server-Sent Events stream every run in real time so you notice red builds the moment they happen.',
    grad: 'from-emerald-500/20 to-transparent',
  },
  {
    icon: Brain,
    title: 'AI Root Cause',
    desc: 'Classifies every failure: flaky test, dependency, infra, YAML, lint/type — with a reasoning trace you can read.',
    grad: 'from-sky-500/20 to-transparent',
  },
  {
    icon: GitPullRequest,
    title: 'One-Click Fix PR',
    desc: 'Generates a unified-diff patch, opens a simulated PR, and replays the pipeline so you see it turn green.',
    grad: 'from-amber-500/20 to-transparent',
  },
  {
    icon: History,
    title: 'Repo Memory (RAG-lite)',
    desc: 'Every failure is fingerprinted. Recurring flakes get higher confidence and link to prior fixes.',
    grad: 'from-violet-500/20 to-transparent',
  },
  {
    icon: BellRing,
    title: 'Slack-style Feed',
    desc: 'Diagnoses and fix PRs show up in an in-app Slack channel — deep-linking straight to action.',
    grad: 'from-rose-500/20 to-transparent',
  },
  {
    icon: ShieldCheck,
    title: 'Confidence-Gated Auto-merge',
    desc: 'Trust low-risk categories to auto-merge above your threshold. Never block on flakes overnight.',
    grad: 'from-emerald-400/20 to-transparent',
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-40 pointer-events-none" />
      <div className="absolute inset-0 bg-radial-emerald pointer-events-none" />
      <LandingNav />

      <main className="relative">
        {/* Hero */}
        <section className="container pt-16 pb-24 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300 mb-6">
              <Hexagon className="h-3 w-3" /> Serverless + AI DevOps · hackathon build
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold tracking-tight">
              Your CI/CD has a <span className="text-gradient">doctor</span> now.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-xl">
              Deploy Doctor watches your GitHub Actions, diagnoses every red build, and ships a ready-to-merge fix PR
              in seconds — so your team stops playing detective and gets back to shipping.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/dashboard">Launch Dashboard <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/connect">Connect a Repo</Link>
              </Button>
            </div>
            <div className="mt-10 flex gap-8 text-sm text-muted-foreground">
              <div>
                <div className="text-2xl font-semibold text-foreground">4.2s</div>
                Avg fix proposed
              </div>
              <div>
                <div className="text-2xl font-semibold text-foreground">78%</div>
                Auto-resolvable
              </div>
              <div>
                <div className="text-2xl font-semibold text-foreground">0</div>
                Context switches
              </div>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            <MiniDemo />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="container py-16">
          <h2 className="text-3xl font-bold tracking-tight text-center">How it works</h2>
          <p className="text-center text-muted-foreground mt-2">From red build to merged fix in three moves.</p>
          <div className="mt-12 grid md:grid-cols-3 gap-5 relative">
            {[
              { num: '01', title: 'Detect', icon: Activity, body: 'We ingest GitHub Actions webhooks (or simulated events) the instant a run fails.' },
              { num: '02', title: 'Diagnose', icon: Brain, body: 'An AI engine correlates logs, commit diff and repo memory to classify the root cause.' },
              { num: '03', title: 'Fix', icon: GitPullRequest, body: 'A unified-diff patch is generated and opened as a PR. Simulated re-run turns the build green.' },
            ].map((s) => (
              <div key={s.num} className="relative rounded-2xl border border-border bg-card p-6 overflow-hidden">
                <div className="absolute -top-6 -right-6 h-28 w-28 rounded-full bg-emerald-500/10 blur-2xl" />
                <div className="text-xs font-mono text-emerald-400">{s.num}</div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-300">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <div className="text-xl font-semibold">{s.title}</div>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="container py-16">
          <h2 className="text-3xl font-bold tracking-tight text-center">Everything your pipeline is missing</h2>
          <p className="text-center text-muted-foreground mt-2">Six things a good deploy doctor should do.</p>
          <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <div key={f.title} className={`group relative rounded-2xl border border-border p-6 bg-gradient-to-br ${f.grad} from-transparent to-transparent bg-card overflow-hidden`}>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary">
                  <f.icon className="h-5 w-5 text-emerald-300" />
                </div>
                <div className="mt-4 text-lg font-semibold">{f.title}</div>
                <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Stats band */}
        <section className="relative py-16">
          <div className="container">
            <div className="rounded-2xl border border-border bg-card/80 p-8 text-center">
              <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4 text-sm md:text-base text-muted-foreground">
                <span><b className="text-foreground">Avg fix proposed</b> in <span className="text-emerald-400 font-semibold">4.2s</span></span>
                <span className="hidden md:inline">·</span>
                <span><span className="text-emerald-400 font-semibold">78%</span> auto-resolvable</span>
                <span className="hidden md:inline">·</span>
                <span><span className="text-emerald-400 font-semibold">0</span> context switches</span>
                <span className="hidden md:inline">·</span>
                <span><span className="text-emerald-400 font-semibold">~18m</span> saved per fix</span>
              </div>
            </div>
          </div>
        </section>

        {/* Dual CTAs */}
        <section className="container py-16 grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-transparent p-8">
            <Zap className="h-6 w-6 text-emerald-300" />
            <h3 className="mt-4 text-2xl font-bold">Try the demo in 10 seconds</h3>
            <p className="mt-2 text-muted-foreground">
              Open the dashboard, click <span className="font-mono text-foreground">Inject Failure</span> and watch
              the red-to-green loop end-to-end. No API keys. No setup.
            </p>
            <Button asChild className="mt-5">
              <Link href="/dashboard">Launch Dashboard <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
          <div className="rounded-2xl border border-border bg-card p-8">
            <LineChart className="h-6 w-6 text-emerald-300" />
            <h3 className="mt-4 text-2xl font-bold">Prove ROI to your lead</h3>
            <p className="mt-2 text-muted-foreground">
              Built-in analytics show failures by category, mean-time-to-fix before/after Deploy Doctor, and hours saved.
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link href="/analytics">See Analytics</Link>
            </Button>
          </div>
        </section>

        <footer className="border-t border-border/60 py-8">
          <div className="container flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-emerald-400" />
              Deploy Doctor — AI copilot for CI/CD
            </div>
            <div>Built for hackathon · Aryan Choudhary</div>
          </div>
        </footer>
      </main>
    </div>
  );
}
