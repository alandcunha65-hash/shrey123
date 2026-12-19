import { useState } from 'react';
import { FuelVendProvider, useFuelVend } from './context/FuelVendContext';
import { LoginPortal } from './components/LoginPortal';
import { UserDashboard } from './components/UserDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { ToastContainer } from './components/ToastContainer';

type ActiveView = 'login' | 'user' | 'admin';

function FuelVendRouter() {
  const { userSession, adminSession, logoutUser, logoutAdmin } = useFuelVend();

  const [view, setView] = useState<ActiveView>(() => {
    if (adminSession) return 'admin';
    if (userSession) return 'user';
    return 'login';
  });

  // Strict session separation guards
  const resolvedView: ActiveView =
    view === 'admin' && !adminSession
      ? 'login'
      : view === 'user' && !userSession
        ? 'login'
        : view;

  return (
    <>
      {resolvedView === 'login' && (
        <LoginPortal
          onNavigateUser={() => setView('user')}
          onNavigateAdmin={() => setView('admin')}
        />
      )}

      {resolvedView === 'user' && (
        <UserDashboard
          onLogout={() => {
            logoutUser();
            setView('login');
          }}
          onSwitchToAdmin={() => {
            setView(adminSession ? 'admin' : 'login');
          }}
        />
      )}

      {resolvedView === 'admin' && (
        <AdminDashboard
          onLogout={() => {
            logoutAdmin();
            setView('login');
          }}
          onSwitchToUser={() => {
            setView(userSession ? 'user' : 'login');
          }}
        />
      )}

      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <FuelVendProvider>
      <FuelVendRouter />
    </FuelVendProvider>
  );
}
