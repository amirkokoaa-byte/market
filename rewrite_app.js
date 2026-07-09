import fs from 'fs';
let content = `import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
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
import { Role } from './types';

const AppRoutes = () => {
  const { currentUser, logout } = useDatabase();

  if (!currentUser) {
    return <Login />;
  }

  const isAllowed = (path: string, defaultRoles: Role[]) => {
    if (currentUser.role === 'admin') return true;
    if (currentUser.allowedPaths && currentUser.allowedPaths.length > 0) {
      return currentUser.allowedPaths.includes(path);
    }
    return defaultRoles.includes(currentUser.role);
  };

  const getFallbackRoute = () => {
    if (currentUser.role === 'admin') return '/';
    if (currentUser.allowedPaths && currentUser.allowedPaths.length > 0) {
      return currentUser.allowedPaths[0] || '/pos';
    }
    if (currentUser.role === 'employee') return '/pos';
    if (currentUser.role === 'hr') return '/hr';
    return '/pos';
  };
  
  const fallback = getFallbackRoute();

  return (
    <Router>
      <Routes>
        <Route path="/pos" element={isAllowed('/pos', ['admin', 'manager', 'supervisor', 'employee']) ? <POS /> : <Navigate to={fallback} replace />} />
        
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/" element={isAllowed('/', ['admin', 'manager', 'supervisor']) ? <Dashboard /> : <Navigate to={fallback} replace />} />
              <Route path="/products" element={isAllowed('/products', ['admin', 'manager', 'supervisor']) ? <Products /> : <Navigate to={fallback} replace />} />
              <Route path="/users" element={isAllowed('/users', ['admin']) ? <Users /> : <Navigate to={fallback} replace />} />
              <Route path="/suppliers" element={isAllowed('/suppliers', ['admin', 'manager']) ? <Suppliers /> : <Navigate to={fallback} replace />} />
              <Route path="/returns" element={isAllowed('/returns', ['admin', 'manager', 'supervisor', 'employee']) ? <Returns /> : <Navigate to={fallback} replace />} />
              <Route path="/damaged" element={isAllowed('/damaged', ['admin', 'manager', 'supervisor']) ? <DamagedGoods /> : <Navigate to={fallback} replace />} />
              <Route path="/delivery" element={isAllowed('/delivery', ['admin', 'manager', 'supervisor']) ? <DeliveryTracking /> : <Navigate to={fallback} replace />} />
              <Route path="/stocktake" element={isAllowed('/stocktake', ['admin', 'manager']) ? <Stocktake /> : <Navigate to={fallback} replace />} />
              <Route path="/expenses" element={isAllowed('/expenses', ['admin', 'manager']) ? <Expenses /> : <Navigate to={fallback} replace />} />
              <Route path="/safe" element={isAllowed('/safe', ['admin', 'manager']) ? <MainSafe /> : <Navigate to={fallback} replace />} />
              <Route path="/reports" element={isAllowed('/reports', ['admin', 'manager']) ? <Reports /> : <Navigate to={fallback} replace />} />
              <Route path="/customers" element={isAllowed('/customers', ['admin', 'manager', 'supervisor', 'employee']) ? <Customers /> : <Navigate to={fallback} replace />} />
              <Route path="/offers" element={isAllowed('/offers', ['admin', 'manager']) ? <Offers /> : <Navigate to={fallback} replace />} />
              <Route path="/activity-log" element={isAllowed('/activity-log', ['admin']) ? <ActivityLogPage /> : <Navigate to={fallback} replace />} />
              <Route path="/hr" element={isAllowed('/hr', ['admin', 'manager', 'hr']) ? <HR /> : <Navigate to={fallback} replace />} />
              <Route path="/barcode-printer" element={isAllowed('/barcode-printer', ['admin', 'manager']) ? <BarcodePrinter /> : <Navigate to={fallback} replace />} />
              <Route path="/settings" element={isAllowed('/settings', ['admin', 'manager']) ? <Settings /> : <Navigate to={fallback} replace />} />
              <Route path="*" element={<Navigate to={fallback} replace />} />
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
`;
fs.writeFileSync('src/App.tsx', content);
