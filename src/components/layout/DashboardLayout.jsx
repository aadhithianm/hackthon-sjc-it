import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import BottomNav from './BottomNav';
import UrgentNotificationModal from '../notifications/UrgentNotificationModal';

const DashboardLayout = () => {
  return (
    <div className="flex min-h-screen bg-stone-50 text-stone-900">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        <Header />
        <main className="flex-1 p-4 lg:p-6 pb-24 lg:pb-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
        <BottomNav />
      </div>
      <UrgentNotificationModal />
    </div>
  );
};

export default DashboardLayout;
