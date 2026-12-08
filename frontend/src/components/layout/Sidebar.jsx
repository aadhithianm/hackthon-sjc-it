import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home, Bell, User, Menu, X, LogOut, Droplets, ClipboardList,
  Building2, Shield, History, FileCheck, Settings, BarChart3,
  Users, CheckSquare, Activity, PlusCircle, MapPin, ChevronDown
} from 'lucide-react';

const roleNavItems = {
  donor: [
    { path: '/donor', icon: Home, label: 'Home' },
    { path: '/donor/requests', icon: Droplets, label: 'Requests' },
    { path: '/donor/history', icon: History, label: 'History' },
    { path: '/donor/verification', icon: FileCheck, label: 'Verification' },
    { path: '/donor/profile', icon: User, label: 'Profile' },
  ],
  requester: [
    { path: '/requester', icon: Home, label: 'Dashboard' },
    { path: '/requester/create', icon: PlusCircle, label: 'Create Request' },
    { path: '/requester/track', icon: MapPin, label: 'Track' },
    { path: '/requester/history', icon: History, label: 'History' },
    { path: '/requester/verification', icon: FileCheck, label: 'Verification' },
    { path: '/requester/profile', icon: User, label: 'Profile' },
  ],
  hospital: [
    { path: '/hospital', icon: Building2, label: 'Dashboard' },
    { path: '/hospital/create-request', icon: PlusCircle, label: 'Create Request' },
    { path: '/hospital/active', icon: Activity, label: 'Active Requests' },
    { path: '/hospital/verify-donors', icon: CheckSquare, label: 'Verify Donors' },
    { path: '/hospital/history', icon: History, label: 'History' },
    { path: '/hospital/reports', icon: BarChart3, label: 'Reports' },
    { path: '/hospital/profile', icon: User, label: 'Profile' },
  ],
  admin: [
    { path: '/admin', icon: Shield, label: 'Dashboard' },
    { path: '/admin/users', icon: Users, label: 'Users' },
    { path: '/admin/hospitals', icon: Building2, label: 'Hospitals' },
    { path: '/admin/verifications', icon: CheckSquare, label: 'Verifications' },
    { path: '/admin/requests', icon: ClipboardList, label: 'Requests' },
    { path: '/admin/reports', icon: BarChart3, label: 'Reports' },
    { path: '/admin/settings', icon: Settings, label: 'Settings' },
  ],
};

const Sidebar = () => {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = roleNavItems[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside
      className={`hidden lg:flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-screen sticky top-0 transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 p-4 border-b border-slate-200 dark:border-slate-800">
        <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center flex-shrink-0">
          <Droplets className="w-6 h-6 text-white" />
        </div>
        {!collapsed && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="overflow-hidden">
            <h1 className="font-bold text-lg text-slate-900 dark:text-white leading-tight">
              BloodLink
            </h1>
            <p className="text-xs text-slate-500">Save Lives</p>
          </motion.div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                isActive
                  ? 'bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 font-medium'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-red-600 dark:text-red-400' : ''}`} />
              {!collapsed && <span className="text-sm">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800">
        <div className={`flex items-center gap-3 p-2 rounded-xl ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-9 h-9 rounded-full bg-gradient-primary flex items-center justify-center flex-shrink-0">
            <span className="text-white text-sm font-bold">
              {user?.name?.charAt(0)?.toUpperCase()}
            </span>
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950 text-slate-400 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
