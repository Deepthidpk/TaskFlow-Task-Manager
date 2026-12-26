import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Filter,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Private JWT Workspace',
    description:
      'Every account is strictly isolated with HttpOnly JWT authentication and server-side ownership checks.',
  },
  {
    icon: Filter,
    title: 'Instant Search & Filters',
    description:
      'Locate any deliverable in seconds with live title search, status/priority filters, and due-date sorting.',
  },
  {
    icon: BarChart3,
    title: 'Live Progress Analytics',
    description:
      'Monitor completion rate, active workload, and upcoming deadlines from a clean real-time dashboard.',
  },
  {
    icon: Clock,
    title: 'One-Click Status Updates',
    description:
      'Move tasks smoothly from To Do to In Progress and Done directly from your task list.',
  },
];

const INITIAL_PREVIEW_TASKS = [
  {
    id: 1,
    title: 'Finalize API security audit',
    due: 'Today',
    priority: 'High',
    status: 'In Progress',
  },
  {
    id: 2,
    title: 'Ship responsive task filters',
    due: 'Tomorrow',
    priority: 'Medium',
    status: 'Done',
  },
  {
    id: 3,
    title: 'Prepare sprint review notes',
    due: 'Dec 29',
    priority: 'Low',
    status: 'To Do',
  },
];

const STATUS_CYCLE = {
  'To Do': 'In Progress',
  'In Progress': 'Done',
  Done: 'To Do',
};

const STATUS_BADGE = {
  'To Do': 'bg-[#EAE0D2]/70 text-[#6F4E37] border-[#D6C2A8]',
  'In Progress': 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  Done: 'bg-[#EEF3EE] text-[#4D6B53] border-[#C7D6C9]',
};

const PRIORITY_BADGE = {
  Low: 'bg-[#F5F0E8] text-[#817366] border-[#E4D8C8]',
  Medium: 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  High: 'bg-[#F7EBE8] text-[#9E4737] border-[#E3BFB8]',
};

function RevealOnScroll({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(node);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function Landing() {
  const [previewTasks, setPreviewTasks] = useState(INITIAL_PREVIEW_TASKS);
  const [activeTab, setActiveTab] = useState('All');
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const togglePreviewStatus = (id) => {
    setPreviewTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: STATUS_CYCLE[t.status] } : t))
    );
  };

  const handlePreviewMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -relY * 6, y: relX * 6 });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  const filteredPreview =
    activeTab === 'All' ? previewTasks : previewTasks.filter((t) => t.status === activeTab);

  const completedCount = previewTasks.filter((t) => t.status === 'Done').length;
  const completionPct = Math.round((completedCount / previewTasks.length) * 100);

  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#33251D] flex flex-col overflow-x-hidden">
      {/* Sticky Header */}
      <header className="bg-[#FFFDF9]/85 backdrop-blur-md border-b border-[#E4D8C8] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-[#493323] flex items-center justify-center transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
              <Sparkles className="w-4 h-4 text-[#FFFDF9]" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#33251D]">TaskFlow</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6F4E37]">
            <a href="#preview" className="hover:text-[#33251D] transition-colors">
              Preview
            </a>
            <a href="#features" className="hover:text-[#33251D] transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-[#33251D] transition-colors">
              Workflow
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-medium text-[#6F4E37] hover:text-[#33251D] rounded-lg hover:bg-[#EAE0D2]/60 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="btn-shimmer px-4 py-2 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg shadow-card hover:shadow-card-hover transition-all duration-200 hover:-translate-y-0.5"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section id="preview" className="relative">
          {/* Drifting warm ambient orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 w-[720px] h-[380px] rounded-full bg-[#D6C2A8]/30 blur-3xl animate-drift-slow"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-28 right-8 w-72 h-72 rounded-full bg-[#EAE0D2]/80 blur-3xl animate-drift-reverse"
          />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-20 lg:pt-20 lg:pb-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Staggered Left Copy */}
              <div className="lg:col-span-6 space-y-6">
                <div className="animate-fade-up inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAE0D2]/80 border border-[#D6C2A8] text-[#493323] text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-[#6F4E37]" />
                  Calm, Focused Task Management
                </div>

                <h1 className="animate-fade-up-1 text-4xl sm:text-5xl font-bold tracking-tight text-[#33251D] leading-[1.1]">
                  Bring structure and clarity to{' '}
                  <span className="text-[#6F4E37] underline decoration-[#D6C2A8] decoration-4 underline-offset-4">
                    every task.
                  </span>
                </h1>

                <p className="animate-fade-up-2 text-base sm:text-lg text-[#817366] leading-relaxed max-w-xl">
                  TaskFlow is a modern personal task workspace designed for distraction-free
                  execution. Capture tasks, prioritize deadlines, and track progress in real time.
                </p>

                <div className="animate-fade-up-3 flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    to="/register"
                    className="btn-shimmer group inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-xl shadow-card hover:shadow-card-hover transition-all duration-200 hover:-translate-y-0.5"
                  >
                    Get Started Free
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#33251D] bg-[#FFFDF9] border border-[#E4D8C8] hover:bg-[#EAE0D2]/50 rounded-xl shadow-card transition-all duration-200 hover:-translate-y-0.5"
                  >
                    Log in to Workspace
                  </Link>
                </div>
              </div>

              {/* Right Interactive 3D-Tilt Preview */}
              <div
                className="lg:col-span-6 animate-fade-up-2"
                onMouseMove={handlePreviewMouseMove}
                onMouseLeave={resetTilt}
              >
                <div
                  style={{
                    transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                    transition: tilt.x === 0 && tilt.y === 0 ? 'transform 0.45s ease-out' : 'transform 0.1s ease-out',
                  }}
                >
                  <div className="animate-float-slow bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card-hover p-5 sm:p-6 space-y-5">
                    <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E4D8C8]">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#817366]">
                          Interactive Preview
                        </p>
                        <p className="text-xs text-[#817366] mt-0.5">
                          Click any task status pill to test
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#6F4E37] bg-[#F5F0E8] px-2.5 py-1 rounded-full border border-[#E4D8C8] transition-all duration-300">
                        {completionPct}% Done
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full h-2 bg-[#EAE0D2] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#6F4E37] rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex items-center gap-1.5 bg-[#F5F0E8] p-1 rounded-xl border border-[#E4D8C8]">
                      {['All', 'To Do', 'In Progress', 'Done'].map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setActiveTab(tab)}
                          className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-lg transition-all duration-200 ${
                            activeTab === tab
                              ? 'bg-[#FFFDF9] text-[#33251D] shadow-card scale-[1.02]'
                              : 'text-[#817366] hover:text-[#33251D]'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>

                    {/* Interactive Task Rows */}
                    <div className="space-y-2.5 min-h-[192px]">
                      {filteredPreview.length === 0 ? (
                        <div className="h-44 flex items-center justify-center text-xs text-[#817366] border border-dashed border-[#D6C2A8] rounded-xl">
                          No tasks in &ldquo;{activeTab}&rdquo;
                        </div>
                      ) : (
                        filteredPreview.map((item) => {
                          const isDone = item.status === 'Done';
                          return (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E4D8C8] bg-[#F5F0E8]/60 hover:bg-[#FFFDF9] hover:border-[#D6C2A8] transition-all duration-200"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {isDone ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#4D6B53] shrink-0 transition-transform duration-200 scale-110" />
                                ) : (
                                  <Circle className="w-4 h-4 text-[#A07855] shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p
                                    className={`text-sm font-medium truncate transition-colors duration-200 ${
                                      isDone ? 'line-through text-[#817366]' : 'text-[#33251D]'
                                    }`}
                                  >
                                    {item.title}
                                  </p>
                                  <p className="text-[11px] text-[#817366] flex items-center gap-1 mt-0.5">
                                    <Calendar className="w-3 h-3" />
                                    {item.due}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`hidden sm:inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                                    PRIORITY_BADGE[item.priority]
                                  }`}
                                >
                                  {item.priority}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => togglePreviewStatus(item.id)}
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
                                    STATUS_BADGE[item.status]
                                  }`}
                                  title="Click to cycle status"
                                >
                                  {item.status}
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section with Scroll Reveal */}
        <section id="features" className="bg-[#FFFDF9] border-y border-[#E4D8C8] py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <RevealOnScroll className="max-w-xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#33251D]">
                Designed for effortless focus
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#817366]">
                Every interaction is built to keep you moving without unnecessary complexity.
              </p>
            </RevealOnScroll>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {FEATURES.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <RevealOnScroll key={feature.title} delay={index * 90}>
                    <div className="h-full group p-6 rounded-2xl bg-[#F5F0E8]/70 border border-[#E4D8C8] hover:bg-[#FFFDF9] hover:shadow-card-hover hover:-translate-y-1.5 transition-all duration-300">
                      <div className="w-10 h-10 rounded-xl bg-[#EAE0D2] group-hover:bg-[#493323] flex items-center justify-center mb-4 transition-all duration-300 group-hover:scale-110">
                        <Icon className="w-5 h-5 text-[#6F4E37] group-hover:text-[#FFFDF9] transition-colors duration-300" />
                      </div>
                      <h3 className="text-base font-semibold text-[#33251D]">{feature.title}</h3>
                      <p className="mt-2 text-sm text-[#817366] leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </RevealOnScroll>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3-Step Workflow Section with Scroll Reveal */}
        <section id="workflow" className="py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <RevealOnScroll className="text-center max-w-xl mx-auto mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#33251D]">
                Three steps to a clearer day
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#817366]">
                Start organizing your personal tasks in under a minute.
              </p>
            </RevealOnScroll>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: '01',
                  title: 'Create your workspace',
                  desc: 'Sign up with your email and access your private, JWT-secured dashboard.',
                },
                {
                  step: '02',
                  title: 'Capture & prioritize',
                  desc: 'Add tasks with due dates and Low, Medium, or High priority levels.',
                },
                {
                  step: '03',
                  title: 'Track & complete',
                  desc: 'Filter by status, update progress in one click, and watch completion grow.',
                },
              ].map((item, index) => (
                <RevealOnScroll key={item.step} delay={index * 110}>
                  <div className="h-full bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300">
                    <span className="inline-block text-xs font-bold tracking-wider text-[#6F4E37] bg-[#EAE0D2] px-2.5 py-1 rounded-lg">
                      STEP {item.step}
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-[#33251D]">{item.title}</h3>
                    <p className="mt-1.5 text-sm text-[#817366] leading-relaxed">{item.desc}</p>
                  </div>
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="pb-16 lg:pb-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <RevealOnScroll>
              <div className="bg-[#EAE0D2] rounded-2xl border border-[#D6C2A8] p-8 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="max-w-xl">
                  <h2 className="text-2xl font-bold text-[#33251D]">
                    Ready to organize your workflow?
                  </h2>
                  <p className="mt-1.5 text-sm sm:text-base text-[#6F4E37]">
                    Create a free TaskFlow account or sign in to continue where you left off.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <Link
                    to="/register"
                    className="btn-shimmer px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-xl transition-all duration-200 hover:-translate-y-0.5"
                  >
                    Sign Up Free
                  </Link>
                  <Link
                    to="/login"
                    className="px-5 py-2.5 text-sm font-semibold text-[#33251D] bg-[#FFFDF9] border border-[#E4D8C8] hover:bg-[#F5F0E8] rounded-xl transition-all duration-200 hover:-translate-y-0.5"
                  >
                    Log in
                  </Link>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </section>
      </main>

      <footer className="bg-[#FFFDF9] border-t border-[#E4D8C8] py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#817366]">
          <span>TaskFlow — Personal Task Management Platform</span>
          <span>React · Tailwind CSS · Django REST Framework · PostgreSQL</span>
        </div>
      </footer>
    </div>
  );
}
