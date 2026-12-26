import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Filter,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Strict User Isolation',
    description:
      'Every workspace is privately scoped to your account with JWT authentication and server-side ownership checks.',
  },
  {
    icon: Filter,
    title: 'Instant Search & Filters',
    description:
      'Find any task in seconds with live title search, status and priority filters, and flexible due-date sorting.',
  },
  {
    icon: BarChart3,
    title: 'Live Progress Overview',
    description:
      'Track completion percentage, status distribution, upcoming deadlines, and overdue items in real time.',
  },
  {
    icon: Clock,
    title: 'One-Click Status Updates',
    description:
      'Move tasks smoothly from To Do to In Progress and Done directly from your task list or dashboard.',
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">TaskFlow</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold">
                <Lock className="w-3.5 h-3.5" />
                Secure Personal Task Workspace
              </div>

              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
                Organize your work with clarity and{' '}
                <span className="text-indigo-600">momentum.</span>
              </h1>

              <p className="text-lg text-slate-600 leading-relaxed max-w-xl">
                TaskFlow is a modern task management platform built for focused execution. Create
                tasks, prioritize deadlines, track live progress, and stay on top of every
                deliverable.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all"
                >
                  Get Started Free
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Sign In to Workspace
                </Link>
              </div>
            </div>

            {/* Dashboard Preview Illustration */}
            <div className="lg:col-span-6">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xl p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-xs font-medium text-slate-400">TaskFlow Dashboard</span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[11px] font-medium text-slate-500">To Do</p>
                    <p className="mt-1 text-xl font-bold text-slate-900">4</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
                    <p className="text-[11px] font-medium text-indigo-600">In Progress</p>
                    <p className="mt-1 text-xl font-bold text-indigo-900">3</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                    <p className="text-[11px] font-medium text-emerald-700">Completed</p>
                    <p className="mt-1 text-xl font-bold text-emerald-900">9</p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      title: 'Finalize API security audit',
                      priority: 'High',
                      priorityClass: 'bg-rose-50 text-rose-700',
                      status: 'In Progress',
                      statusClass: 'bg-indigo-50 text-indigo-700',
                    },
                    {
                      title: 'Ship responsive task filters',
                      priority: 'Medium',
                      priorityClass: 'bg-amber-50 text-amber-700',
                      status: 'Done',
                      statusClass: 'bg-emerald-50 text-emerald-700',
                    },
                    {
                      title: 'Prepare sprint review notes',
                      priority: 'Low',
                      priorityClass: 'bg-slate-100 text-slate-600',
                      status: 'To Do',
                      statusClass: 'bg-slate-100 text-slate-700',
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-white"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="text-sm font-medium text-slate-800 truncate">
                          {item.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${item.priorityClass}`}
                        >
                          {item.priority}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${item.statusClass}`}
                        >
                          {item.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section className="bg-white border-t border-slate-200/80 py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Everything you need to stay productive
              </h2>
              <p className="mt-2 text-slate-600">
                Designed to feel fast, uncluttered, and dependable from your very first task.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="p-6 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:border-indigo-200 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5 text-indigo-600" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{feature.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200/80 py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>TaskFlow — Personal Task Management Platform</span>
          <span>Built with React, Tailwind CSS, Django REST Framework & PostgreSQL</span>
        </div>
      </footer>
    </div>
  );
}
