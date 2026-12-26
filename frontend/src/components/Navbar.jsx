import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Search, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Navbar({ onOpenSidebar }) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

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
    <header className="h-16 bg-[#FFFDF9] border-b border-[#E4D8C8] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-3 lg:hidden">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="p-2 rounded-lg text-[#6F4E37] hover:text-[#33251D] hover:bg-[#EAE0D2]/60"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSearch} className="flex-1 max-w-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-[#817366] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks..."
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#F5F0E8] border border-[#E4D8C8] rounded-lg text-[#33251D] placeholder:text-[#817366] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855] transition-colors"
          />
        </div>
      </form>

      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          className="flex items-center gap-2.5 p-1.5 pr-2.5 rounded-xl hover:bg-[#F5F0E8] border border-transparent hover:border-[#E4D8C8] transition-colors"
          aria-expanded={dropdownOpen}
          aria-haspopup="menu"
        >
          <div className="w-8 h-8 rounded-full bg-[#493323] text-[#FFFDF9] text-xs font-semibold flex items-center justify-center overflow-hidden ring-1 ring-[#D6C2A8]">
            {user?.profile_photo ? (
              <img
                src={user.profile_photo}
                alt={user?.full_name || 'Profile'}
                className="w-full h-full object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <span className="hidden md:block text-xs font-medium text-[#33251D] max-w-[120px] truncate">
            {user?.full_name}
          </span>
          <ChevronDown className="w-4 h-4 text-[#817366]" />
        </button>

        {dropdownOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-52 bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] shadow-card-hover py-1.5 z-30"
          >
            <div className="px-4 py-2.5 border-b border-[#E4D8C8]">
              <p className="text-sm font-semibold text-[#33251D] truncate">{user?.full_name}</p>
              <p className="text-xs text-[#817366] truncate">{user?.email}</p>
            </div>
            <Link
              to="/profile"
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#33251D] hover:bg-[#F5F0E8] transition-colors"
              role="menuitem"
            >
              <User className="w-4 h-4 text-[#817366]" />
              Settings
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#9E4737] hover:bg-[#F7EBE8] transition-colors"
              role="menuitem"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
