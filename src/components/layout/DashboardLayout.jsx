import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import BottomNav from './BottomNav';
import UrgentNotificationModal from '../notifications/UrgentNotificationModal';

const DashboardLayout = () => {
  return (
    <div className="flex min-h-screen bg-[#F4F6F9] text-[#111827] dark:bg-[#0C1016] dark:text-[#F3F4F6]">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        <Header />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
        <BottomNav />
      </div>
      <UrgentNotificationModal />
    </div>
  );
};

export default DashboardLayout;
