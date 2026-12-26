import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Clock,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { showToast } = useToast();

  const searchParams = new URLSearchParams(location.search);
  const currentStatus = searchParams.get('status');

  const navItems = [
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
          className="fixed inset-0 z-30 bg-tf-brown-dark/30 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-tf-secondary/70 border-r border-tf-border flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0 bg-tf-secondary' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-tf-border">
          <Link to="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="w-7 h-7 rounded-lg bg-tf-brown-dark flex items-center justify-center">
              <span className="text-xs font-bold tracking-tight text-tf-card">TF</span>
            </div>
            <span className="text-base font-bold tracking-tight text-tf-text">TaskFlow</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-tf-muted hover:text-tf-text hover:bg-tf-accent/40"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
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
                    ? 'bg-tf-brown-dark text-tf-card shadow-card'
                    : 'text-tf-text/80 hover:bg-tf-accent/40 hover:text-tf-text'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    item.active ? 'text-tf-accent' : 'text-tf-brown-soft'
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-tf-border">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-tf-muted hover:bg-tf-terracotta-bg hover:text-tf-terracotta transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
