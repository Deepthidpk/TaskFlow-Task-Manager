import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Search, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

function getPageTitle(pathname, search) {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/profile') return 'Settings';
  if (pathname === '/tasks') {
    const status = new URLSearchParams(search).get('status');
    if (status === 'To Do') return 'To Do';
    if (status === 'In Progress') return 'In Progress';
    if (status === 'Done') return 'Completed';
    return 'All Tasks';
  }
  return 'TaskFlow';
}

export default function Navbar({ onOpenSidebar }) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const pageTitle = getPageTitle(location.pathname, location.search);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/tasks?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/tasks');
    }
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    showToast('You have been logged out.', 'info');
    navigate('/login');
  };

  const initials = (user?.full_name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  return (
    <header className="h-16 bg-tf-card border-b border-tf-border sticky top-0 z-20">
      <div className="h-full max-w-6xl mx-auto px-6 sm:px-8 lg:px-10 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="lg:hidden p-2 -ml-2 rounded-lg text-tf-muted hover:text-tf-text hover:bg-tf-secondary"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <span className="text-sm font-semibold text-tf-text truncate">{pageTitle}</span>
        </div>

        <form onSubmit={handleSearch} className="flex-1 max-w-md">
          <div className="relative">
            <Search className="w-4 h-4 text-tf-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="w-full h-9 pl-10 pr-4 text-sm bg-tf-bg border border-tf-border rounded-lg text-tf-text placeholder:text-tf-muted focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown transition-colors"
            />
          </div>
        </form>

        <div className="relative shrink-0" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2.5 py-1.5 pl-1.5 pr-2.5 rounded-lg hover:bg-tf-secondary/60 transition-colors"
            aria-expanded={dropdownOpen}
            aria-haspopup="menu"
          >
            <div className="w-8 h-8 rounded-lg bg-tf-brown-dark text-tf-card text-xs font-semibold flex items-center justify-center">
              {initials}
            </div>
            <span className="hidden sm:inline text-sm font-medium text-tf-text max-w-[120px] truncate">
              {user?.full_name}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-tf-muted" />
          </button>

          {dropdownOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 bg-tf-card rounded-xl border border-tf-border shadow-card-hover py-1.5 z-40"
            >
              <div className="px-4 py-3 border-b border-tf-border">
                <p className="text-sm font-semibold text-tf-text truncate">{user?.full_name}</p>
                <p className="text-xs text-tf-muted truncate mt-0.5">{user?.email}</p>
              </div>
              <Link
                to="/profile"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-tf-text hover:bg-tf-bg transition-colors"
                role="menuitem"
              >
                <User className="w-4 h-4 text-tf-brown-soft" />
                Profile & Settings
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-tf-terracotta hover:bg-tf-terracotta-bg transition-colors"
                role="menuitem"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
