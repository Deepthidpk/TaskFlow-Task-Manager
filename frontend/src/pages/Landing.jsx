import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Circle,
  Flag,
  Layers,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';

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
  'To Do': 'bg-[#EAE0D2]/80 text-[#6F4E37] border-[#D6C2A8]',
  'In Progress': 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  Done: 'bg-[#EEF3EE] text-[#4D6B53] border-[#C7D6C9]',
};

const PRIORITY_BADGE = {
  Low: 'bg-[#F5F0E8] text-[#817366] border-[#E4D8C8]',
  Medium: 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  High: 'bg-[#F7EBE8] text-[#9E4737] border-[#E3BFB8]',
};

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Create Your Tasks',
    description: 'Capture everything you need to accomplish.',
  },
  {
    num: '02',
    title: 'Prioritize Your Work',
    description: 'Set priorities and manage deadlines.',
  },
  {
    num: '03',
    title: 'Track Your Progress',
    description: 'Update task statuses and celebrate completion.',
  },
];

export default function Landing() {
  const [previewTasks, setPreviewTasks] = useState(INITIAL_PREVIEW_TASKS);
  const [activeTab, setActiveTab] = useState('All');
  const [activeSection, setActiveSection] = useState('preview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const togglePreviewStatus = (id) => {
    setPreviewTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: STATUS_CYCLE[t.status] } : t))
    );
  };

  const filteredPreview =
    activeTab === 'All' ? previewTasks : previewTasks.filter((t) => t.status === activeTab);

  const completedCount = previewTasks.filter((t) => t.status === 'Done').length;
  const completionPct = Math.round((completedCount / previewTasks.length) * 100);

  // Scroll-reveal & active section observer
  useEffect(() => {
    const revealEls = document.querySelectorAll('.reveal-section');
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.14 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));

    const sectionIds = ['preview', 'features', 'workflow'];
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px' }
    );
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) sectionObserver.observe(el);
    });

    return () => {
      revealObserver.disconnect();
      sectionObserver.disconnect();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#33251D] flex flex-col overflow-x-hidden relative">
      {/* Subtle Background Grain & Radial Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Floating Sticky Navbar */}
      <div className="sticky top-3 z-40 px-4 sm:px-6">
        <header className="max-w-6xl mx-auto rounded-2xl bg-[#FFFDF9]/85 backdrop-blur-md border border-[#E4D8C8] shadow-card">
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-8 h-8 rounded-lg bg-[#493323] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                <Sparkles className="w-4 h-4 text-[#FFFDF9]" />
              </div>
              <span className="text-lg font-bold tracking-tight text-[#33251D]">TaskFlow</span>
            </Link>

            {/* Center Navigation */}
            <nav className="hidden md:flex items-center gap-1 bg-[#F5F0E8]/80 p-1 rounded-xl border border-[#E4D8C8]/70">
              {[
                { id: 'preview', label: 'Preview' },
                { id: 'features', label: 'Features' },
                { id: 'workflow', label: 'Workflow' },
              ].map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                    activeSection === item.id
                      ? 'bg-[#FFFDF9] text-[#33251D] shadow-card'
                      : 'text-[#817366] hover:text-[#33251D]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Right Auth Actions */}
            <div className="hidden sm:flex items-center gap-2.5 shrink-0">
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-medium text-[#6F4E37] hover:text-[#33251D] rounded-xl hover:bg-[#EAE0D2]/60 transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-xl shadow-card hover:shadow-card-hover transition-all duration-200 hover:-translate-y-0.5"
              >
                Sign Up
              </Link>
            </div>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="sm:hidden p-2 rounded-lg text-[#6F4E37] hover:bg-[#EAE0D2]/60 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="sm:hidden px-4 pb-4 pt-2 border-t border-[#E4D8C8] space-y-2">
              <div className="flex flex-col gap-1">
                {[
                  { id: 'preview', label: 'Preview' },
                  { id: 'features', label: 'Features' },
                  { id: 'workflow', label: 'Workflow' },
                ].map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3 py-2 rounded-lg text-sm font-medium text-[#6F4E37] hover:bg-[#EAE0D2]/50"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
              <div className="pt-2 flex items-center gap-2 border-t border-[#E4D8C8]">
                <Link
                  to="/login"
                  className="flex-1 text-center py-2 text-sm font-medium text-[#33251D] bg-[#F5F0E8] border border-[#E4D8C8] rounded-xl"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="flex-1 text-center py-2 text-sm font-semibold text-[#FFFDF9] bg-[#493323] rounded-xl"
                >
                  Sign Up
                </Link>
              </div>
            </div>
          )}
        </header>
      </div>

      <main className="flex-1 relative z-10">
        {/* Hero Section */}
        <section id="preview" className="relative pt-14 pb-20 lg:pt-20 lg:pb-28">
          {/* Layered Background Effects */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-45 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_75%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 w-[520px] h-[420px] rounded-full bg-[#D6C2A8]/35 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-28 -left-24 w-[420px] h-[360px] rounded-full bg-[#EAE0D2]/80 blur-3xl"
          />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Side — Hero Content */}
              <div className="lg:col-span-6 space-y-6">
                <div className="animate-fade-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#E4D8C8] shadow-card text-[#6F4E37] text-[11px] font-bold tracking-[0.12em] uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6F4E37]" />
                  CALM, FOCUSED TASK MANAGEMENT
                </div>

                <h1 className="animate-fade-up-delay text-4xl sm:text-5xl lg:text-[52px] font-bold tracking-tight text-[#33251D] leading-[1.08]">
                  Bring structure and clarity to{' '}
                  <span className="relative inline-block text-[#6F4E37]">
                    every task.
                    <span
                      aria-hidden="true"
                      className="absolute left-0 -bottom-1 w-full h-2.5 bg-[#D6C2A8]/55 rounded-full -z-10"
                    />
                  </span>
                </h1>

                <p className="animate-fade-up-delay-2 text-base sm:text-lg text-[#817366] leading-relaxed max-w-lg">
                  Your work, beautifully organized. Plan priorities, manage deadlines, and make
                  meaningful progress every day.
                </p>

                <div className="animate-fade-up-delay-2 flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    to="/register"
                    className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-xl shadow-card hover:shadow-card-hover transition-all duration-200 hover:-translate-y-0.5"
                  >
                    Get Started Free
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#33251D] bg-[#FFFDF9] border border-[#E4D8C8] hover:bg-[#EAE0D2]/60 rounded-xl shadow-card transition-all duration-200 hover:-translate-y-0.5"
                  >
                    Log in to Workspace
                  </Link>
                </div>
              </div>

              {/* Right Side — Floating Interactive Product Window */}
              <div className="lg:col-span-6 relative animate-fade-up-delay">
                <div className="animate-float-slow relative bg-gradient-to-b from-[#FFFDF9] to-[#FAF5EC] rounded-2xl border border-[#E4D8C8] shadow-[0_20px_50px_-15px_rgba(73,51,35,0.16)] p-5 sm:p-6 space-y-5">
                  {/* Window Top Bar */}
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E4D8C8]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#D6C2A8]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#A07855]/60" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#6F4E37]/70" />
                      <span className="ml-2 text-xs font-semibold text-[#817366]">
                        TaskFlow Workspace
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-[#6F4E37] bg-[#EAE0D2]/80 px-2.5 py-1 rounded-full border border-[#D6C2A8]">
                      {completionPct}% Complete
                    </span>
                  </div>

                  {/* Animated Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#817366]">
                      <span>Daily Completion</span>
                      <span>
                        {completedCount} of {previewTasks.length} tasks done
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#EAE0D2] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#6F4E37] to-[#493323] rounded-full transition-all duration-500"
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Interactive Filter Tabs */}
                  <div className="flex items-center gap-1 bg-[#F5F0E8] p-1 rounded-xl border border-[#E4D8C8]">
                    {['All', 'To Do', 'In Progress', 'Done'].map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-lg transition-all duration-200 ${
                          activeTab === tab
                            ? 'bg-[#FFFDF9] text-[#33251D] shadow-card'
                            : 'text-[#817366] hover:text-[#33251D]'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  {/* Interactive Task Rows */}
                  <div className="space-y-2.5 min-h-[200px]">
                    {filteredPreview.length === 0 ? (
                      <div className="h-44 flex items-center justify-center text-xs text-[#817366] border border-dashed border-[#D6C2A8] rounded-xl bg-[#FFFDF9]/50">
                        No tasks in &ldquo;{activeTab}&rdquo; — click another tab above.
                      </div>
                    ) : (
                      filteredPreview.map((item) => {
                        const isDone = item.status === 'Done';
                        return (
                          <div
                            key={item.id}
                            className="group flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E4D8C8] bg-[#FFFDF9] hover:bg-[#F5F0E8]/70 hover:border-[#D6C2A8] transition-all duration-200"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => togglePreviewStatus(item.id)}
                                className="shrink-0 transition-transform duration-150 hover:scale-110"
                                aria-label={`Cycle status for ${item.title}`}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#4D6B53]" />
                                ) : (
                                  <Circle className="w-4 h-4 text-[#A07855]" />
                                )}
                              </button>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm font-medium truncate transition-colors ${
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
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-all duration-150 active:scale-95 cursor-pointer ${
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

                {/* Subtle Floating Completion Pill */}
                <div className="hidden sm:flex items-center gap-2.5 absolute -bottom-4 -left-4 bg-[#FFFDF9] border border-[#E4D8C8] rounded-xl px-3.5 py-2 shadow-card-hover">
                  <div className="w-7 h-7 rounded-lg bg-[#EEF3EE] border border-[#C7D6C9] flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-[#4D6B53]" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#33251D]">Live Interactive Demo</p>
                    <p className="text-[10px] text-[#817366]">Click any status pill to update</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section — 3 Distinct Editorial Layouts */}
        <section id="features" className="reveal-section bg-[#FFFDF9] border-y border-[#E4D8C8] py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#33251D]">
                Everything you need to stay in control.
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#817366]">
                A simpler way to plan, prioritize, and complete your work.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Feature 1: Wide Featured Editorial Card */}
              <div className="lg:col-span-7 group rounded-2xl bg-gradient-to-br from-[#F5F0E8] to-[#EAE0D2]/60 border border-[#E4D8C8] p-7 sm:p-8 flex flex-col justify-between hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#493323] text-[#FFFDF9] flex items-center justify-center mb-5 transition-transform duration-300 group-hover:scale-105">
                    <Layers className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#33251D]">Smart Task Organization</h3>
                  <p className="mt-2 text-sm sm:text-base text-[#817366] max-w-md leading-relaxed">
                    Organize tasks and keep everything in one place.
                  </p>
                </div>

                <div className="mt-7 grid grid-cols-3 gap-2.5 pt-5 border-t border-[#D6C2A8]/60">
                  {['To Do', 'In Progress', 'Done'].map((label) => (
                    <div
                      key={label}
                      className="rounded-xl bg-[#FFFDF9] border border-[#E4D8C8] px-3 py-2.5 text-center"
                    >
                      <p className="text-xs font-semibold text-[#33251D]">{label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Feature 2: Warm Cream & Priority Pill Layout */}
              <div className="lg:col-span-5 group rounded-2xl bg-[#FFFDF9] border border-[#E4D8C8] p-7 sm:p-8 flex flex-col justify-between hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#EAE0D2] text-[#6F4E37] flex items-center justify-center mb-5 transition-transform duration-300 group-hover:rotate-3">
                    <Flag className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#33251D]">Priority & Deadline Tracking</h3>
                  <p className="mt-2 text-sm sm:text-base text-[#817366] leading-relaxed">
                    Focus on important work and stay ahead of deadlines.
                  </p>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-2 pt-5 border-t border-[#E4D8C8]">
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#F7EBE8] text-[#9E4737] border border-[#E3BFB8]">
                    High Priority
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#F7EFE1] text-[#946828] border border-[#E5D0AD]">
                    Medium
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#F5F0E8] text-[#817366] border border-[#E4D8C8]">
                    Low
                  </span>
                </div>
              </div>

              {/* Feature 3: Full-Width Warm Chocolate Accent Strip */}
              <div className="lg:col-span-12 group rounded-2xl bg-[#EAE0D2]/55 border border-[#D6C2A8] p-7 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6 hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300">
                <div className="flex items-start gap-4 max-w-xl">
                  <div className="w-11 h-11 rounded-xl bg-[#6F4E37] text-[#FFFDF9] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-[#33251D]">Progress at a Glance</h3>
                    <p className="mt-1.5 text-sm sm:text-base text-[#817366] leading-relaxed">
                      Understand your productivity through clear progress tracking.
                    </p>
                  </div>
                </div>

                <div className="md:w-72 bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] p-4 shrink-0">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#33251D] mb-2">
                    <span>Completion Rate</span>
                    <span className="text-[#6F4E37]">75%</span>
                  </div>
                  <div className="w-full h-2 bg-[#EAE0D2] rounded-full overflow-hidden">
                    <div className="h-full w-3/4 bg-[#6F4E37] rounded-full transition-all duration-500 group-hover:w-[82%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section id="workflow" className="reveal-section py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-xl mx-auto mb-14">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#33251D]">
                From planning to done, effortlessly.
              </h2>
            </div>

            <div className="relative">
              {/* Subtle connecting line on desktop */}
              <div
                aria-hidden="true"
                className="hidden md:block absolute top-8 left-[16%] right-[16%] h-px bg-[#D6C2A8]"
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
                {WORKFLOW_STEPS.map((step) => (
                  <div
                    key={step.num}
                    className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-7 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col items-start"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#493323] text-[#FFFDF9] text-sm font-bold flex items-center justify-center mb-5 shadow-card">
                      {step.num}
                    </div>
                    <h3 className="text-lg font-bold text-[#33251D]">{step.title}</h3>
                    <p className="mt-2 text-sm text-[#817366] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Final Call-to-Action Section */}
        <section className="reveal-section pb-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl bg-[#493323] text-[#FFFDF9] px-8 py-12 sm:px-12 sm:py-14 shadow-[0_20px_50px_-15px_rgba(73,51,35,0.35)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#A07855]/25 blur-3xl"
              />
              <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="max-w-xl">
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFDF9]">
                    Make room for meaningful progress.
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-[#EAE0D2]">
                    Bring your tasks together and take control of your day.
                  </p>
                </div>

                <Link
                  to="/register"
                  className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#33251D] bg-[#FFFDF9] hover:bg-[#F5F0E8] rounded-xl shadow-card transition-all duration-200 hover:-translate-y-0.5 shrink-0"
                >
                  Get Started Free
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Professional Footer */}
      <footer className="relative z-10 bg-[#FFFDF9] border-t border-[#E4D8C8] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <Link to="/" className="inline-flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#493323] flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-[#FFFDF9]" />
              </div>
              <span className="text-base font-bold text-[#33251D]">TaskFlow</span>
            </Link>
            <p className="text-xs text-[#817366]">
              Warm, focused task management for everyday clarity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#6F4E37]">
            <a href="#preview" className="hover:text-[#33251D] transition-colors">
              Preview
            </a>
            <a href="#features" className="hover:text-[#33251D] transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-[#33251D] transition-colors">
              Workflow
            </a>
            <Link to="/login" className="hover:text-[#33251D] transition-colors">
              Log in
            </Link>
            <Link to="/register" className="hover:text-[#33251D] transition-colors">
              Sign Up
            </Link>
          </div>

          <p className="text-xs text-[#817366]">
            &copy; {new Date().getFullYear()} TaskFlow. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
