import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  History,
  Search,
  Shield,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { adminService } from '../services/adminService';
import { extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import ConfirmationModal from '../components/ConfirmationModal';
import { LoadingSpinner } from '../components/LoadingSpinner';

const PAGE_SIZE = 10;

function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getInitials(name, email) {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState({
    total_users: 0,
    active_users: 0,
    deactivated_users: 0,
    newly_registered_users: 0,
    recent_audit_logs: [],
  });
  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [error, setError] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [confirmDeactivateUser, setConfirmDeactivateUser] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchDashboard = useCallback(async () => {
    setLoadingDashboard(true);
    try {
      const data = await adminService.getDashboard();
      setStats({
        total_users: data.total_users ?? 0,
        active_users: data.active_users ?? 0,
        deactivated_users: data.deactivated_users ?? 0,
        newly_registered_users: data.newly_registered_users ?? 0,
        recent_audit_logs: data.recent_audit_logs ?? [],
      });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load admin statistics.'));
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    setError('');
    try {
      const params = { page };
      if (searchQuery) params.search = searchQuery;
      if (statusFilter) params.status = statusFilter;
      if (roleFilter) params.role = roleFilter;
      const data = await adminService.getUsers(params);
      setUsers(data.results ?? []);
      setTotalCount(data.count ?? 0);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load registered users.'));
    } finally {
      setLoadingUsers(false);
    }
  }, [page, searchQuery, statusFilter, roleFilter]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleActivate = async (targetUser) => {
    setActionLoadingId(targetUser.id);
    try {
      const res = await adminService.activateUser(targetUser.id);
      showToast(res.message || `${targetUser.full_name} has been activated.`, 'success');
      await Promise.all([fetchDashboard(), fetchUsers()]);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to activate user.'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!confirmDeactivateUser) return;
    setActionLoadingId(confirmDeactivateUser.id);
    try {
      const res = await adminService.deactivateUser(confirmDeactivateUser.id);
      showToast(
        res.message || `${confirmDeactivateUser.full_name} has been deactivated.`,
        'success'
      );
      setConfirmDeactivateUser(null);
      await Promise.all([fetchDashboard(), fetchUsers()]);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to deactivate user.'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const summaryCards = [
    {
      label: 'Total Registered Users',
      value: stats.total_users,
      icon: Users,
      accentBg: 'bg-[#EAE0D2]',
      accentText: 'text-[#6F4E37]',
    },
    {
      label: 'Active Users',
      value: stats.active_users,
      icon: UserCheck,
      accentBg: 'bg-[#E9EFE6]',
      accentText: 'text-[#3E6B48]',
    },
    {
      label: 'Deactivated Users',
      value: stats.deactivated_users,
      icon: UserX,
      accentBg: 'bg-[#F7EBE8]',
      accentText: 'text-[#9E4737]',
    },
    {
      label: 'Newly Registered (7d)',
      value: stats.newly_registered_users,
      icon: UserPlus,
      accentBg: 'bg-[#F5ECD8]',
      accentText: 'text-[#9A6B2F]',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#EAE0D2] text-[#493323] text-xs font-semibold mb-2">
            <Shield className="w-3.5 h-3.5" />
            Administrator Console
          </div>
          <h1 className="text-2xl font-bold text-[#33251D] tracking-tight">
            Admin Dashboard
          </h1>
          <p className="text-sm text-[#817366] mt-0.5">
            Manage registered TaskFlow accounts, access status, and administrator activity.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] p-5 shadow-card flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-[#817366]">{card.label}</p>
                <p className="text-2xl font-bold text-[#33251D] mt-1">
                  {loadingDashboard ? '—' : card.value}
                </p>
              </div>
              <div
                className={`w-10 h-10 rounded-lg ${card.accentBg} flex items-center justify-center shrink-0`}
              >
                <Icon className={`w-5 h-5 ${card.accentText}`} />
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#F7EBE8] border border-[#E3BFB8] text-sm font-medium text-[#9E4737]">
          {error}
        </div>
      )}

      {/* User Management Table */}
      <div className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] shadow-card overflow-hidden">
        <div className="p-5 border-b border-[#E4D8C8] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#33251D]">User Management</h2>
            <p className="text-xs text-[#817366] mt-0.5">
              Activate or deactivate accounts without affecting user tasks or history.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#817366] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name or email..."
                aria-label="Search users"
                className="w-full sm:w-56 h-9 pl-9 pr-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] placeholder-[#817366]/80 focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by account status"
              className="h-9 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="DEACTIVATED">Deactivated</option>
            </select>

            {/* Role Filter */}
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by role"
              className="h-9 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
            >
              <option value="">All Roles</option>
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loadingUsers ? (
            <div className="py-12 flex justify-center">
              <LoadingSpinner size="md" />
            </div>
          ) : users.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#817366]">
              No users match the selected search or filter criteria.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F0E8]/70 border-b border-[#E4D8C8] text-xs font-semibold text-[#817366] uppercase tracking-wider">
                  <th className="py-3 px-5">User</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4">Registered Date</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D8C8] text-sm">
                {users.map((u) => {
                  const isSelfOrAdmin = u.role === 'ADMIN' || u.id === currentUser?.id;
                  const isBusy = actionLoadingId === u.id;

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-[#F5F0E8]/40 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          {u.profile_photo ? (
                            <img
                              src={u.profile_photo}
                              alt={u.full_name}
                              className="w-9 h-9 rounded-full object-cover border border-[#D6C2A8] shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[#EAE0D2] text-[#493323] font-semibold text-xs flex items-center justify-center border border-[#D6C2A8] shrink-0">
                              {getInitials(u.full_name, u.email)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-[#33251D] truncate">
                              {u.full_name}
                            </p>
                            <p className="text-xs text-[#817366]">
                              {u.task_count ?? 0} task{u.task_count === 1 ? '' : 's'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-[#33251D]">{u.email}</td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            u.role === 'ADMIN'
                              ? 'bg-[#493323] text-[#FFFDF9]'
                              : 'bg-[#EAE0D2] text-[#493323]'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            u.account_status === 'ACTIVE'
                              ? 'bg-[#E9EFE6] text-[#3E6B48] border-[#C8DBC2]'
                              : 'bg-[#F7EBE8] text-[#9E4737] border-[#E3BFB8]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.account_status === 'ACTIVE'
                                ? 'bg-[#3E6B48]'
                                : 'bg-[#9E4737]'
                            }`}
                          />
                          {u.account_status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-[#817366]">
                        {formatDate(u.date_joined)}
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        {isSelfOrAdmin ? (
                          <span className="text-xs font-medium text-[#817366]">
                            Protected
                          </span>
                        ) : u.account_status === 'ACTIVE' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeactivateUser(u)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#9E4737] bg-[#F7EBE8] hover:bg-[#E3BFB8]/50 border border-[#E3BFB8] transition-colors disabled:opacity-50"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleActivate(u)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#3E6B48] bg-[#E9EFE6] hover:bg-[#C8DBC2]/60 border border-[#C8DBC2] transition-colors disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {isBusy ? 'Activating...' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalCount > 0 && (
          <div className="px-5 py-3.5 border-t border-[#E4D8C8] bg-[#F5F0E8]/40 flex items-center justify-between text-xs text-[#817366]">
            <span>
              Showing page <strong className="text-[#33251D]">{page}</strong> of{' '}
              <strong className="text-[#33251D]">{totalPages}</strong> ({totalCount}{' '}
              user{totalCount === 1 ? '' : 's'})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4D8C8] bg-[#FFFDF9] text-[#33251D] hover:bg-[#EAE0D2]/60 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4D8C8] bg-[#FFFDF9] text-[#33251D] hover:bg-[#EAE0D2]/60 disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Recent Admin Audit Logs */}
      <div className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] shadow-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-4 h-4 text-[#6F4E37]" />
          <h2 className="text-base font-semibold text-[#33251D]">
            Recent Administrator Activity
          </h2>
        </div>

        {loadingDashboard ? (
          <div className="py-6 flex justify-center">
            <LoadingSpinner size="sm" />
          </div>
        ) : stats.recent_audit_logs.length === 0 ? (
          <p className="text-sm text-[#817366]">No administrator activity recorded yet.</p>
        ) : (
          <ul className="divide-y divide-[#E4D8C8]">
            {stats.recent_audit_logs.map((log) => (
              <li
                key={log.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
              >
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-[#EAE0D2] text-[#493323] mr-2">
                    {log.action_type}
                  </span>
                  <span className="text-[#33251D]">{log.description}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-[#817366] shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDateTime(log.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmationModal
        isOpen={Boolean(confirmDeactivateUser)}
        title="Deactivate User Account"
        message="Are you sure you want to deactivate this account? The user will no longer be able to log in."
        confirmLabel="Deactivate"
        onConfirm={handleConfirmDeactivate}
        onCancel={() => setConfirmDeactivateUser(null)}
        loading={
          Boolean(confirmDeactivateUser) &&
          actionLoadingId === confirmDeactivateUser?.id
        }
      />
    </div>
  );
}
