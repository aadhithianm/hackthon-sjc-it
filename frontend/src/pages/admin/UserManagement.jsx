import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { adminService } from '../../services/apiServices';
import { Badge, SkeletonCard } from '../../components/common';
import { toast } from 'sonner';
import {
  Users, Search, Filter, Plus, Edit, Trash2, Eye, Ban, ShieldCheck,
  ChevronLeft, ChevronRight, X, Loader2, UserCog, Download,
} from 'lucide-react';

const ROLES = ['donor', 'requester', 'hospital', 'admin'];
const STATUSES = ['active', 'suspended', 'banned'];
const VERIFICATIONS = ['pending', 'approved', 'rejected'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  // Filters
  const [filters, setFilters] = useState({
    search: '', role: '', status: '', verificationStatus: '', bloodGroup: '',
    page: 1, limit: 10, sortBy: 'createdAt', sortOrder: 'desc',
  });
  const [showFilters, setShowFilters] = useState(false);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Form state for create/edit
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', password: '', role: 'donor',
    bloodGroup: '', hospitalName: '', licenseNumber: '',
    accountStatus: 'active', verificationStatus: 'approved',
  });
  const [statusData, setStatusData] = useState({ status: '', reason: '' });

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await adminService.getAllUsers(params);
      setUsers(res.data.data.users);
      setTotal(res.data.data.total);
      setPages(res.data.data.pages);
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // Debounced search
  const [searchInput, setSearchInput] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setFilters(f => ({ ...f, search: searchInput, page: 1 })), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleFilterChange = (key, value) => {
    setFilters(f => ({ ...f, [key]: value, page: 1 }));
  };

  const clearFilters = () => {
    setSearchInput('');
    setFilters({ search: '', role: '', status: '', verificationStatus: '', bloodGroup: '', page: 1, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' });
  };

  const handleSort = (field) => {
    setFilters(f => ({
      ...f,
      sortBy: field,
      sortOrder: f.sortBy === field && f.sortOrder === 'asc' ? 'desc' : 'asc',
    }));
  };

  // CRUD Handlers
  const handleCreateUser = async () => {
    setActionLoading('create');
    try {
      await adminService.createUser(formData);
      toast.success('User created successfully');
      setShowCreateModal(false);
      resetForm();
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    } finally {
      setActionLoading(null);
    }
  };

  const handleEditUser = async () => {
    setActionLoading('edit');
    try {
      const { password, ...updateData } = formData;
      await adminService.updateUser(selectedUser._id, updateData);
      toast.success('User updated successfully');
      setShowEditModal(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStatusChange = async () => {
    setActionLoading('status');
    try {
      await adminService.updateUserStatus(selectedUser._id, statusData);
      toast.success(`User ${statusData.status} successfully`);
      setShowStatusModal(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteUser = async () => {
    setActionLoading('delete');
    try {
      await adminService.deleteUser(selectedUser._id);
      toast.success('User deleted successfully');
      setShowDeleteModal(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    } finally {
      setActionLoading(null);
    }
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      name: user.name, email: user.email, phone: user.phone, password: '',
      role: user.role, bloodGroup: user.bloodGroup || '',
      hospitalName: user.hospitalName || '', licenseNumber: user.licenseNumber || '',
      accountStatus: user.accountStatus, verificationStatus: user.verificationStatus,
    });
    setShowEditModal(true);
  };

  const openStatusModal = (user, status) => {
    setSelectedUser(user);
    setStatusData({ status, reason: '' });
    setShowStatusModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '', email: '', phone: '', password: '', role: 'donor',
      bloodGroup: '', hospitalName: '', licenseNumber: '',
      accountStatus: 'active', verificationStatus: 'approved',
    });
  };

  const SortIcon = ({ field }) => {
    if (filters.sortBy !== field) return null;
    return <span className="ml-1 text-red-500">{filters.sortOrder === 'asc' ? '↑' : '↓'}</span>;
  };

  const activeFilters = [filters.role, filters.status, filters.verificationStatus, filters.bloodGroup].filter(Boolean).length;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-red-500" /> User Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">{total} users total</p>
        </div>
        <button onClick={() => { resetForm(); setShowCreateModal(true); }}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-xl font-medium text-sm hover:opacity-90 transition-opacity">
          <Plus className="w-4 h-4" /> Create User
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, email, or phone..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none"
            />
          </div>
          <button onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors ${showFilters || activeFilters > 0 ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600'}`}>
            <Filter className="w-4 h-4" /> Filters {activeFilters > 0 && <span className="w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">{activeFilters}</span>}
          </button>
        </div>

        {/* Advanced Filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <select value={filters.role} onChange={(e) => handleFilterChange('role', e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none">
                  <option value="">All Roles</option>
                  {ROLES.map(r => <option key={r} value={r} className="capitalize">{r}</option>)}
                </select>
                <select value={filters.bloodGroup} onChange={(e) => handleFilterChange('bloodGroup', e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none">
                  <option value="">All Blood Groups</option>
                  {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                </select>
                <select value={filters.verificationStatus} onChange={(e) => handleFilterChange('verificationStatus', e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none">
                  <option value="">All Verification</option>
                  {VERIFICATIONS.map(v => <option key={v} value={v} className="capitalize">{v}</option>)}
                </select>
                <select value={filters.status} onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none">
                  <option value="">All Status</option>
                  {STATUSES.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
                </select>
              </div>
              {activeFilters > 0 && (
                <button onClick={clearFilters} className="text-xs text-red-500 mt-2 hover:underline">Clear all filters</button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                {[
                  { key: 'name', label: 'User' },
                  { key: 'role', label: 'Role' },
                  { key: 'bloodGroup', label: 'Blood' },
                  { key: 'verificationStatus', label: 'Verification' },
                  { key: 'accountStatus', label: 'Status' },
                  { key: 'reliabilityScore', label: 'Reliability' },
                  { key: 'createdAt', label: 'Joined' },
                ].map((col) => (
                  <th key={col.key} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-red-500 select-none" onClick={() => handleSort(col.key)}>
                    {col.label}<SortIcon field={col.key} />
                  </th>
                ))}
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(8)].map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" /></td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-slate-400">No users found</td></tr>
              ) : (
                users.map((user) => (
                  <motion.tr key={user._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-white">{user.name?.charAt(0)}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-white truncate">{user.name}</p>
                          <p className="text-xs text-slate-500 truncate">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="capitalize text-slate-700 dark:text-slate-300 text-xs font-medium px-2.5 py-1 bg-slate-100 dark:bg-slate-800 rounded-full">{user.role}</span>
                    </td>
                    <td className="px-4 py-3">
                      {user.bloodGroup ? (
                        <span className="text-sm font-bold text-red-600">{user.bloodGroup}</span>
                      ) : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3"><Badge variant={user.verificationStatus}>{user.verificationStatus}</Badge></td>
                    <td className="px-4 py-3">
                      <Badge variant={user.accountStatus === 'active' ? 'approved' : user.accountStatus === 'banned' ? 'rejected' : 'pending'}>
                        {user.accountStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {user.role === 'donor' ? (
                        <span className={`text-sm font-semibold ${user.reliabilityScore >= 80 ? 'text-emerald-600' : user.reliabilityScore >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                          {user.reliabilityScore ?? 100}%
                        </span>
                      ) : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{new Date(user.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => { setSelectedUser(user); setShowViewModal(true); }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-blue-500 transition-colors" title="View">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button onClick={() => openEditModal(user)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-amber-500 transition-colors" title="Edit">
                          <Edit className="w-4 h-4" />
                        </button>
                        {user.accountStatus === 'active' ? (
                          <button onClick={() => openStatusModal(user, 'suspended')}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-orange-500 transition-colors" title="Suspend">
                            <Ban className="w-4 h-4" />
                          </button>
                        ) : (
                          <button onClick={() => openStatusModal(user, 'active')}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-emerald-500 transition-colors" title="Activate">
                            <ShieldCheck className="w-4 h-4" />
                          </button>
                        )}
                        <button onClick={() => { setSelectedUser(user); setShowDeleteModal(true); }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-red-500 transition-colors" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500">
              Showing {((filters.page - 1) * filters.limit) + 1}–{Math.min(filters.page * filters.limit, total)} of {total}
            </p>
            <div className="flex items-center gap-1">
              <button onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))} disabled={filters.page <= 1}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              {[...Array(Math.min(pages, 5))].map((_, i) => {
                const pg = i + 1;
                return (
                  <button key={pg} onClick={() => setFilters(f => ({ ...f, page: pg }))}
                    className={`w-8 h-8 rounded-lg text-xs font-medium ${filters.page === pg ? 'bg-red-500 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600'}`}>
                    {pg}
                  </button>
                );
              })}
              <button onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))} disabled={filters.page >= pages}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>

      {/* ──── MODALS ──── */}
      {/* Create / Edit User Modal */}
      <AnimatePresence>
        {(showCreateModal || showEditModal) && (
          <Modal title={showCreateModal ? 'Create User' : 'Edit User'} onClose={() => { setShowCreateModal(false); setShowEditModal(false); }}>
            <div className="space-y-4">
              <Field label="Full Name" value={formData.name} onChange={v => setFormData(f => ({ ...f, name: v }))} />
              <Field label="Email" type="email" value={formData.email} onChange={v => setFormData(f => ({ ...f, email: v }))} />
              <Field label="Phone" value={formData.phone} onChange={v => setFormData(f => ({ ...f, phone: v }))} />
              {showCreateModal && <Field label="Password" type="password" value={formData.password} onChange={v => setFormData(f => ({ ...f, password: v }))} />}
              <div className="grid grid-cols-2 gap-3">
                <SelectField label="Role" value={formData.role} onChange={v => setFormData(f => ({ ...f, role: v }))} options={ROLES} />
                <SelectField label="Blood Group" value={formData.bloodGroup} onChange={v => setFormData(f => ({ ...f, bloodGroup: v }))} options={['', ...BLOOD_GROUPS]} />
              </div>
              {formData.role === 'hospital' && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Hospital Name" value={formData.hospitalName} onChange={v => setFormData(f => ({ ...f, hospitalName: v }))} />
                  <Field label="License Number" value={formData.licenseNumber} onChange={v => setFormData(f => ({ ...f, licenseNumber: v }))} />
                </div>
              )}
              {showEditModal && (
                <div className="grid grid-cols-2 gap-3">
                  <SelectField label="Account Status" value={formData.accountStatus} onChange={v => setFormData(f => ({ ...f, accountStatus: v }))} options={STATUSES} />
                  <SelectField label="Verification" value={formData.verificationStatus} onChange={v => setFormData(f => ({ ...f, verificationStatus: v }))} options={VERIFICATIONS} />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => { setShowCreateModal(false); setShowEditModal(false); }} className="px-4 py-2.5 text-sm text-slate-600 hover:text-slate-800 transition-colors">Cancel</button>
              <button onClick={showCreateModal ? handleCreateUser : handleEditUser} disabled={actionLoading}
                className="px-6 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-xl text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2">
                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {showCreateModal ? 'Create' : 'Save Changes'}
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* View User Modal */}
      <AnimatePresence>
        {showViewModal && selectedUser && (
          <Modal title="User Details" onClose={() => setShowViewModal(false)}>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center">
                  <span className="text-2xl font-bold text-white">{selectedUser.name?.charAt(0)}</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{selectedUser.name}</h3>
                  <p className="text-sm text-slate-500">{selectedUser.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <InfoRow label="Role" value={selectedUser.role} />
                <InfoRow label="Phone" value={selectedUser.phone} />
                <InfoRow label="Blood Group" value={selectedUser.bloodGroup || '—'} />
                <InfoRow label="Verification" value={selectedUser.verificationStatus} />
                <InfoRow label="Account Status" value={selectedUser.accountStatus} />
                <InfoRow label="Reliability" value={`${selectedUser.reliabilityScore ?? 100}%`} />
                <InfoRow label="Total Donations" value={selectedUser.totalDonations || 0} />
                <InfoRow label="Joined" value={new Date(selectedUser.createdAt).toLocaleDateString()} />
              </div>
              {selectedUser.hospitalName && <InfoRow label="Hospital" value={selectedUser.hospitalName} />}
              {selectedUser.licenseNumber && <InfoRow label="License" value={selectedUser.licenseNumber} />}
              {selectedUser.location?.address && <InfoRow label="Location" value={selectedUser.location.address} />}
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Status Change Modal */}
      <AnimatePresence>
        {showStatusModal && selectedUser && (
          <Modal title={`${statusData.status === 'active' ? 'Activate' : statusData.status === 'suspended' ? 'Suspend' : 'Ban'} User`} onClose={() => setShowStatusModal(false)}>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              Are you sure you want to <strong>{statusData.status}</strong> <strong>{selectedUser.name}</strong>?
            </p>
            <Field label="Reason (optional)" value={statusData.reason} onChange={v => setStatusData(s => ({ ...s, reason: v }))} />
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowStatusModal(false)} className="px-4 py-2.5 text-sm text-slate-600">Cancel</button>
              <button onClick={handleStatusChange} disabled={actionLoading}
                className={`px-6 py-2.5 text-white rounded-xl text-sm font-medium flex items-center gap-2 ${statusData.status === 'active' ? 'bg-emerald-600' : 'bg-orange-600'}`}>
                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Confirm
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {showDeleteModal && selectedUser && (
          <Modal title="Delete User" onClose={() => setShowDeleteModal(false)}>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              This action cannot be undone. Are you sure you want to permanently delete <strong>{selectedUser.name}</strong>?
            </p>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowDeleteModal(false)} className="px-4 py-2.5 text-sm text-slate-600">Cancel</button>
              <button onClick={handleDeleteUser} disabled={actionLoading}
                className="px-6 py-2.5 bg-red-600 text-white rounded-xl text-sm font-medium flex items-center gap-2">
                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Delete
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Reusable Sub-Components ───────────────────────────────
const Modal = ({ title, children, onClose }) => (
  <motion.div
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
    onClick={onClose}
  >
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
      className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><X className="w-5 h-5 text-slate-400" /></button>
      </div>
      {children}
    </motion.div>
  </motion.div>
);

const Field = ({ label, value, onChange, type = 'text' }) => (
  <div>
    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label}</label>
    <input type={type} value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none" />
  </div>
);

const SelectField = ({ label, value, onChange, options }) => (
  <div>
    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label}</label>
    <select value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none capitalize">
      {options.map(o => <option key={o} value={o} className="capitalize">{o || '—'}</option>)}
    </select>
  </div>
);

const InfoRow = ({ label, value }) => (
  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
    <p className="text-xs text-slate-500">{label}</p>
    <p className="text-sm font-medium text-slate-900 dark:text-white capitalize">{String(value)}</p>
  </div>
);

export default UserManagement;
