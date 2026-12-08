import { Outlet } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import Header from './Header';
import BottomNav from './BottomNav';
import UrgentNotificationBanner from '../notifications/UrgentNotificationBanner';

const DashboardLayout = () => {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <a href="#main-content" className="skip-link">
        {t.skipToMain}
      </a>
      <Header />
      <UrgentNotificationBanner />
      <main
        id="main-content"
        className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-20 md:pb-10"
      >
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
};

export default DashboardLayout;
