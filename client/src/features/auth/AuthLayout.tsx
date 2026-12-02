import { Activity, Users, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

const FEATURES = [
  { icon: Zap, title: 'Real-time sync', text: 'Every move shows up instantly for your whole team.' },
  { icon: Users, title: 'Built for teams', text: 'Invite teammates, assign work and see who is online.' },
  { icon: Activity, title: 'Full activity trail', text: 'Know who changed what, and when.' },
];

function MiniBoard() {
  const cols = [
    { title: 'To Do', cards: [['bg-sky-400', 'w-4/5'], ['bg-orange-400', 'w-3/5']] },
    { title: 'In Progress', cards: [['bg-rose-400', 'w-2/3'], ['bg-sky-400', 'w-4/5'], ['bg-slate-300', 'w-1/2']] },
    { title: 'Done', cards: [['bg-emerald-400', 'w-3/4']] },
  ];
  return (
    <div className="grid grid-cols-3 gap-3 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
      {cols.map((c) => (
        <div key={c.title} className="rounded-xl bg-white/10 p-2.5">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-white/70">{c.title}</p>
          <div className="space-y-2">
            {c.cards.map(([color, width], i) => (
              <div key={i} className="rounded-lg bg-white p-2.5 shadow-sm">
                <div className={`h-1.5 w-8 rounded-full ${color}`} />
                <div className={`mt-2 h-1.5 rounded-full bg-slate-200 ${width}`} />
                <div className="mt-1 h-1.5 w-1/3 rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-600 via-indigo-600 to-violet-700 p-12 lg:flex lg:flex-col">
        <div className="bg-grid pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-violet-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative my-auto max-w-lg">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight text-white">
            Plan, track and ship work together, in real time.
          </h2>
          <p className="mt-4 text-lg text-indigo-100">The task board your team actually enjoys opening every morning.</p>
          <div className="mt-10">
            <MiniBoard />
          </div>
          <ul className="mt-10 space-y-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                  <Icon className="h-5 w-5 text-white" />
                </span>
                <div>
                  <p className="font-semibold text-white">{title}</p>
                  <p className="text-sm text-indigo-100">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="relative flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <span className="lg:invisible">
            <Logo />
          </span>
          <ThemeToggle />
        </div>
        <div className="mx-auto my-auto w-full max-w-sm py-12">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </div>
  );
}
