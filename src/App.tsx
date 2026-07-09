import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { DatabaseProvider, useDatabase } from './store/DatabaseContext';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Products } from './pages/Products';
import { Login } from './pages/Login';
import { Users } from './pages/Users';
import { POS } from './pages/POS';
import { Settings } from './pages/Settings';
import { Suppliers } from './pages/Suppliers';
import { Reports } from './pages/Reports';
import { Returns } from './pages/Returns';
import { Expenses } from './pages/Expenses';
import { MainSafe } from './pages/MainSafe';
import { Customers } from './pages/Customers';
import { ActivityLogPage } from './pages/ActivityLog';
import { BarcodePrinter } from './pages/BarcodePrinter';
import { Offers } from './pages/Offers';
import { DamagedGoods } from './pages/DamagedGoods';
import { Stocktake } from './pages/Stocktake';
import { DeliveryTracking } from './pages/DeliveryTracking';
import { HR } from './pages/HR';
import { UserCheck, LogOut } from 'lucide-react';

const AppRoutes = () => {
  const { currentUser, logout } = useDatabase();

  if (!currentUser) {
    return <Login />;
  }

  if (currentUser.role === 'employee') {
    return (
      <Router>
        <Routes>
          <Route path="/pos" element={<POS />} />
          <Route path="*" element={<Navigate to="/pos" replace />} />
        </Routes>
      </Router>
    );
  }

  if (currentUser.role === 'hr') {
    return (
      <Router>
        <div className="flex flex-col h-screen bg-slate-50 overflow-hidden font-sans text-slate-900 selection:bg-primary-200" dir="rtl">
          <header className="h-16 bg-slate-900 text-white flex items-center justify-between px-6 shrink-0 z-10 shadow-md">
            <div className="flex items-center gap-3">
              <UserCheck className="w-6 h-6 text-primary-400" />
              <h1 className="text-xl font-bold tracking-tight">نظام الموارد البشرية</h1>
              <span className="bg-slate-800 text-slate-300 px-3 py-1 rounded-full text-sm font-medium border border-slate-700 ml-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                {currentUser?.name}
              </span>
            </div>
            <button 
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-lg text-sm font-medium transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل خروج</span>
            </button>
          </header>
          <main className="flex-1 overflow-auto p-4 sm:p-6 bg-slate-50/50">
            <Routes>
              <Route path="/" element={<HR />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </Router>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/pos" element={<POS />} />
        
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/" element={['admin', 'manager', 'supervisor'].includes(currentUser.role) ? <Dashboard /> : <Navigate to="/pos" replace />} />
              <Route path="/products" element={['admin', 'manager', 'supervisor'].includes(currentUser.role) ? <Products /> : <Navigate to="/pos" replace />} />
              <Route path="/users" element={currentUser.role === 'admin' ? <Users /> : <Navigate to="/" replace />} />
              <Route path="/suppliers" element={['admin', 'manager'].includes(currentUser.role) ? <Suppliers /> : <Navigate to="/" replace />} />
              <Route path="/returns" element={['admin', 'manager', 'supervisor'].includes(currentUser.role) ? <Returns /> : <Navigate to="/" replace />} />
              <Route path="/damaged" element={['admin', 'manager', 'supervisor'].includes(currentUser.role) ? <DamagedGoods /> : <Navigate to="/" replace />} />
              <Route path="/delivery" element={['admin', 'manager', 'supervisor'].includes(currentUser.role) ? <DeliveryTracking /> : <Navigate to="/" replace />} />
              <Route path="/stocktake" element={['admin', 'manager'].includes(currentUser.role) ? <Stocktake /> : <Navigate to="/" replace />} />
              <Route path="/expenses" element={['admin', 'manager'].includes(currentUser.role) ? <Expenses /> : <Navigate to="/" replace />} />
              <Route path="/safe" element={['admin', 'manager'].includes(currentUser.role) ? <MainSafe /> : <Navigate to="/" replace />} />
              <Route path="/reports" element={['admin', 'manager'].includes(currentUser.role) ? <Reports /> : <Navigate to="/" replace />} />
              <Route path="/customers" element={['admin', 'manager', 'supervisor'].includes(currentUser.role) ? <Customers /> : <Navigate to="/" replace />} />
              <Route path="/offers" element={['admin', 'manager'].includes(currentUser.role) ? <Offers /> : <Navigate to="/" replace />} />
              <Route path="/activity-log" element={currentUser.role === 'admin' ? <ActivityLogPage /> : <Navigate to="/" replace />} />
              <Route path="/hr" element={['admin', 'manager', 'hr'].includes(currentUser.role) ? <HR /> : <Navigate to="/" replace />} />
              <Route path="/barcode-printer" element={['admin', 'manager'].includes(currentUser.role) ? <BarcodePrinter /> : <Navigate to="/" replace />} />
              <Route path="/settings" element={['admin', 'manager'].includes(currentUser.role) ? <Settings /> : <Navigate to="/" replace />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </Router>
  );
};

export default function App() {
  return (
    <DatabaseProvider>
      <AppRoutes />
    </DatabaseProvider>
  );
}
