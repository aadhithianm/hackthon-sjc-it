import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Home, Droplets, History, User, PlusCircle, MapPin, Building2, Shield, ClipboardList, Activity } from 'lucide-react';

const roleBottomNav = {
  donor: [
    { path: '/donor', icon: Home, label: 'Home' },
    { path: '/donor/requests', icon: Droplets, label: 'Requests' },
    { path: '/donor/history', icon: History, label: 'History' },
    { path: '/donor/profile', icon: User, label: 'Profile' },
  ],
  requester: [
    { path: '/requester', icon: Home, label: 'Home' },
    { path: '/requester/create', icon: PlusCircle, label: 'Request' },
    { path: '/requester/track', icon: MapPin, label: 'Track' },
    { path: '/requester/profile', icon: User, label: 'Profile' },
  ],
  hospital: [
    { path: '/hospital', icon: Building2, label: 'Home' },
    { path: '/hospital/create-request', icon: PlusCircle, label: 'Request' },
    { path: '/hospital/active', icon: Activity, label: 'Active' },
    { path: '/hospital/profile', icon: User, label: 'Profile' },
  ],
  admin: [
    { path: '/admin', icon: Shield, label: 'Home' },
    { path: '/admin/users', icon: User, label: 'Users' },
    { path: '/admin/requests', icon: ClipboardList, label: 'Requests' },
    { path: '/admin/settings', icon: Building2, label: 'Settings' },
  ],
};

const BottomNav = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navItems = roleBottomNav[user?.role] || [];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all ${
                isActive
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'scale-110' : ''} transition-transform`} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
