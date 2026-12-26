import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Filter, BarChart3, ShieldCheck } from 'lucide-react';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Private Workspace',
    description: 'Every account is isolated with JWT authentication and server-side ownership checks.',
  },
  {
    icon: Filter,
    title: 'Focused Filtering',
    description: 'Search by title, filter by status or priority, and sort by upcoming deadlines.',
  },
  {
    icon: BarChart3,
    title: 'Clear Progress',
    description: 'Monitor completion rate, active tasks, and upcoming deadlines at a glance.',
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-tf-bg text-tf-text flex flex-col">
      <header className="bg-tf-card/90 backdrop-blur-xs border-b border-tf-border sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-tf-brown-dark flex items-center justify-center">
              <span className="text-xs font-bold tracking-tight text-tf-card">TF</span>
            </div>
            <span className="text-base font-bold tracking-tight text-tf-text">TaskFlow</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-medium text-tf-text hover:bg-tf-secondary rounded-lg transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 text-sm font-semibold text-tf-card bg-tf-brown-dark hover:bg-tf-brown rounded-lg transition-colors"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-tf-brown-soft">
                Personal Task Management
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-tf-text leading-tight">
                Calm, structured task management for daily focus.
              </h1>
              <p className="text-base text-tf-muted leading-relaxed">
                Organize priorities, track deadlines, and move work forward in an uncluttered
                workspace designed for clarity.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-tf-card bg-tf-brown-dark hover:bg-tf-brown rounded-lg transition-colors"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login"
                  className="px-5 py-2.5 text-sm font-medium text-tf-text bg-tf-card border border-tf-border hover:bg-tf-secondary rounded-lg transition-colors"
                >
                  Sign In
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-tf-card rounded-2xl border border-tf-border shadow-card p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-tf-border">
                  <span className="text-xs font-semibold uppercase tracking-wider text-tf-muted">
                    Today&apos;s Overview
                  </span>
                  <span className="text-xs font-medium text-tf-brown">75% complete</span>
                </div>

                <div className="space-y-2.5">
                  {[
                    { title: 'Finalize Q4 product roadmap', status: 'In Progress' },
                    { title: 'Review API security checklist', status: 'Done' },
                    { title: 'Prepare weekly team notes', status: 'To Do' },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-tf-bg border border-tf-border"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-tf-brown-soft shrink-0" />
                        <span className="text-sm font-medium text-tf-text truncate">
                          {item.title}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-tf-muted shrink-0">
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-tf-border bg-tf-card py-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="p-5 rounded-xl bg-tf-bg border border-tf-border"
                >
                  <Icon className="w-5 h-5 text-tf-brown mb-3" />
                  <h2 className="text-sm font-semibold text-tf-text">{feature.title}</h2>
                  <p className="mt-1.5 text-sm text-tf-muted leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-tf-border bg-tf-bg py-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-tf-muted">
          <span>TaskFlow</span>
          <span>Minimalist Task Management Platform</span>
        </div>
      </footer>
    </div>
  );
}
