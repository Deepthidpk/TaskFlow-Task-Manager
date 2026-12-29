import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Columns3,
  History,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Settings,
  Shield,
  Sparkles,
  Tags,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const searchParams = new URLSearchParams(location.search);
  const currentStatus = searchParams.get('status');

  const navItems = [
    ...(user?.role === 'ADMIN'
      ? [
          {
            label: 'Admin Dashboard',
            to: '/admin',
            icon: Shield,
            active: location.pathname === '/admin',
          },
        ]
      : []),
    {
      label: 'Dashboard',
      to: '/dashboard',
      icon: LayoutDashboard,
      active: location.pathname === '/dashboard',
    },
    {
      label: 'All Tasks',
      to: '/tasks',
      icon: ListTodo,
      active: location.pathname === '/tasks' && !currentStatus,
    },
    {
      label: 'Kanban Board',
      to: '/kanban',
      icon: Columns3,
      active: location.pathname === '/kanban',
    },
    {
      label: 'Calendar',
      to: '/calendar',
      icon: CalendarDays,
      active: location.pathname === '/calendar',
    },
    {
      label: 'Analytics',
      to: '/analytics',
      icon: BarChart3,
      active: location.pathname === '/analytics',
    },
    {
      label: 'Activity History',
      to: '/activity',
      icon: History,
      active: location.pathname === '/activity',
    },
    {
      label: 'Categories & Tags',
      to: '/categories-tags',
      icon: Tags,
      active: location.pathname === '/categories-tags',
    },
    {
      label: 'To Do',
      to: '/tasks?status=To+Do',
      icon: Circle,
      active: location.pathname === '/tasks' && currentStatus === 'To Do',
    },
    {
      label: 'In Progress',
      to: '/tasks?status=In+Progress',
      icon: Clock,
      active: location.pathname === '/tasks' && currentStatus === 'In Progress',
    },
    {
      label: 'Completed',
      to: '/tasks?status=Done',
      icon: CheckCircle2,
      active: location.pathname === '/tasks' && currentStatus === 'Done',
    },
    {
      label: 'Settings',
      to: '/profile',
      icon: Settings,
      active: location.pathname === '/profile',
    },
  ];

  const handleLogout = async () => {
    await logout();
    showToast('You have been logged out.', 'info');
    navigate('/login');
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#33251D]/30 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-[#EAE0D2] border-r border-[#E4D8C8] flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E4D8C8]">
          <Link to="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="w-8 h-8 rounded-lg bg-[#493323] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#FFFDF9]" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#33251D]">TaskFlow</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-[#817366] hover:text-[#33251D] hover:bg-[#D6C2A8]/40"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  item.active
                    ? 'bg-[#FFFDF9] text-[#493323] shadow-card border border-[#E4D8C8]'
                    : 'text-[#6F4E37] hover:bg-[#D6C2A8]/45 hover:text-[#33251D]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    item.active ? 'text-[#493323]' : 'text-[#817366]'
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E4D8C8]">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#6F4E37] hover:bg-[#D6C2A8]/45 hover:text-[#9E4737] transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
