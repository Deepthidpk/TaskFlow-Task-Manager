import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Filter, ShieldCheck, Sparkles } from 'lucide-react';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Private Workspace',
    description: 'Every account is isolated with JWT authentication and server-side ownership checks.',
  },
  {
    icon: Filter,
    title: 'Focused Filtering',
    description: 'Search by title, filter by status or priority, and sort tasks by due date.',
  },
  {
    icon: Clock,
    title: 'Instant Status Updates',
    description: 'Move tasks from To Do to In Progress and Done directly from your task list.',
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#33251D] flex flex-col">
      <header className="bg-[#FFFDF9]/90 backdrop-blur-sm border-b border-[#E4D8C8] sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#493323] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#FFFDF9]" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#33251D]">TaskFlow</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-medium text-[#6F4E37] hover:text-[#33251D] rounded-lg hover:bg-[#EAE0D2]/60 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 text-sm font-medium text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-20 lg:pt-24 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#33251D] leading-[1.12]">
                Calm, focused task management for everyday work.
              </h1>

              <p className="text-base sm:text-lg text-[#817366] leading-relaxed max-w-lg">
                TaskFlow helps you organize priorities, track deadlines, and move work forward
                without visual clutter.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-xl transition-colors"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#33251D] bg-[#FFFDF9] border border-[#E4D8C8] hover:bg-[#EAE0D2]/50 rounded-xl transition-colors"
                >
                  Sign In
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E4D8C8]">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#817366]">
                    Workspace Preview
                  </span>
                  <span className="text-xs font-medium text-[#6F4E37]">Today</span>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      title: 'Finalize API security audit',
                      status: 'In Progress',
                      badge: 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
                    },
                    {
                      title: 'Ship responsive task filters',
                      status: 'Done',
                      badge: 'bg-[#EEF3EE] text-[#4D6B53] border-[#C7D6C9]',
                    },
                    {
                      title: 'Prepare sprint review notes',
                      status: 'To Do',
                      badge: 'bg-[#EAE0D2]/70 text-[#6F4E37] border-[#D6C2A8]',
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="flex items-center justify-between p-3.5 rounded-xl border border-[#E4D8C8] bg-[#F5F0E8]/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-[#6F4E37] shrink-0" />
                        <span className="text-sm font-medium text-[#33251D] truncate">
                          {item.title}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium border shrink-0 ${item.badge}`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#FFFDF9] border-t border-[#E4D8C8] py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="p-6 rounded-2xl bg-[#F5F0E8]/70 border border-[#E4D8C8]"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#EAE0D2] flex items-center justify-center mb-4">
                      <Icon className="w-4 h-4 text-[#6F4E37]" />
                    </div>
                    <h3 className="text-base font-semibold text-[#33251D]">{feature.title}</h3>
                    <p className="mt-1.5 text-sm text-[#817366] leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#FFFDF9] border-t border-[#E4D8C8] py-5">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#817366]">
          <span>TaskFlow — Personal Task Management</span>
          <span>React · Django REST Framework · PostgreSQL</span>
        </div>
      </footer>
    </div>
  );
}
