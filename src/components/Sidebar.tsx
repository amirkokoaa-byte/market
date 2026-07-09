import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  PackageSearch, 
  ShoppingCart, 
  Users as UsersIcon, 
  Settings,
  Store,
  ShieldCheck,
  Truck,
  BarChart3,
  RotateCcw,
  Wallet,
  Receipt,
  ClipboardList,
  Printer,
  Percent,
  Trash2,
  UserCheck,
  ClipboardCheck,
  Bike
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useDatabase } from '../store/DatabaseContext';
import { Role } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type NavItem = {
  icon: React.ElementType;
  label: string;
  path: string;
  roles: Role[];
};

export const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: 'لوحة القيادة', path: '/', roles: ['admin', 'manager', 'supervisor'] },
  { icon: ShoppingCart, label: 'نقطة البيع', path: '/pos', roles: ['admin', 'manager', 'supervisor', 'employee'] },
  { icon: Bike, label: 'طلبات التوصيل', path: '/delivery', roles: ['admin', 'manager', 'supervisor'] },
  { icon: PackageSearch, label: 'المنتجات', path: '/products', roles: ['admin', 'manager', 'supervisor'] },
  { icon: ClipboardCheck, label: 'الجرد الدوري', path: '/stocktake', roles: ['admin', 'manager'] },
  { icon: Percent, label: 'إدارة العروض', path: '/offers', roles: ['admin', 'manager'] },
  { icon: Trash2, label: 'إعدام التوالف', path: '/damaged', roles: ['admin', 'manager', 'supervisor'] },
  { icon: RotateCcw, label: 'المرتجعات', path: '/returns', roles: ['admin', 'manager', 'supervisor', 'employee'] },
  { icon: Truck, label: 'الموردين والمشتريات', path: '/suppliers', roles: ['admin', 'manager'] },
  { icon: UsersIcon, label: 'العملاء', path: '/customers', roles: ['admin', 'manager', 'supervisor', 'employee'] },
  { icon: Receipt, label: 'المصروفات العامة', path: '/expenses', roles: ['admin', 'manager'] },
  { icon: Wallet, label: 'الخزينة الرئيسية', path: '/safe', roles: ['admin', 'manager'] },
  { icon: BarChart3, label: 'التقارير والإحصائيات', path: '/reports', roles: ['admin', 'manager'] },
  { icon: UserCheck, label: 'شؤون الموظفين', path: '/hr', roles: ['admin', 'manager', 'hr'] },
  { icon: Printer, label: 'طباعة الملصقات', path: '/barcode-printer', roles: ['admin', 'manager'] },
  { icon: ShieldCheck, label: 'المستخدمين', path: '/users', roles: ['admin'] },
  { icon: ClipboardList, label: 'سجل النظام', path: '/activity-log', roles: ['admin'] },
  { icon: Settings, label: 'الإعدادات', path: '/settings', roles: ['admin', 'manager'] },
];

const roleLabels: Record<Role, string> = {
  admin: 'مدير النظام',
  manager: 'مدير',
  supervisor: 'مشرف',
  employee: 'موظف',
  hr: 'موارد بشرية',
  delivery: 'طيار توصيل'
};

export const Sidebar = () => {
  const { currentUser, config } = useDatabase();

  const filteredNavItems = navItems.filter(item => {
    if (!currentUser) return false;
    if (currentUser.allowedPaths && currentUser.allowedPaths.length > 0) {
      if (currentUser.role === 'admin') return true;
      return currentUser.allowedPaths.includes(item.path);
    }
    return item.roles.includes(currentUser.role);
  });

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen shrink-0 transition-all duration-300">
      <div className="h-16 flex items-center px-6 bg-slate-950/50 border-b border-slate-800">
        <Store className="w-8 h-8 text-primary-500 ml-3" />
        <h1 className="text-xl font-bold text-white tracking-tight">{config.appName}</h1>
      </div>
      
      <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex items-center px-3 py-2.5 rounded-lg transition-colors group relative',
                  isActive
                    ? 'bg-primary-600/10 text-primary-500'
                    : 'hover:bg-slate-800 hover:text-slate-100'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn('w-5 h-5 ml-3', isActive ? 'text-primary-500' : 'text-slate-400 group-hover:text-slate-300')} />
                  <span className="font-medium text-sm">{item.label}</span>
                  {isActive && (
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary-500 rounded-l-full" />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center shrink-0">
            <span className="font-bold text-sm text-slate-300">
              {currentUser?.name.charAt(0)}
            </span>
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-medium text-slate-200 truncate">{currentUser?.name}</p>
            <p className="text-xs text-slate-500 truncate">{currentUser ? roleLabels[currentUser.role] : ''}</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
