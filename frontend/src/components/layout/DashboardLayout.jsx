import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import BottomNav from './BottomNav';
import UrgentNotificationModal from '../notifications/UrgentNotificationModal';

const DashboardLayout = () => {
  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-6">
          <Outlet />
        </main>
        <BottomNav />
      </div>
      <UrgentNotificationModal />
    </div>
  );
};

export default DashboardLayout;
