import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product, Category, Customer, Sale, User, AppConfig, Supplier, PurchaseInvoice, Shift, SaleReturn, PurchaseReturn, Expense, SafeTransaction, ActivityLog, Offer, DamageRecord, AttendanceRecord, SalaryDeduction, SalaryBonus, StocktakeSession } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { rtdb } from '../lib/firebase';
import { ref, onValue, set, update } from 'firebase/database';

interface DatabaseContextType {
  products: Product[];
  categories: Category[];
  customers: Customer[];
  sales: Sale[];
  salesReturns: SaleReturn[];
  users: User[];
  suppliers: Supplier[];
  purchases: PurchaseInvoice[];
  purchaseReturns: PurchaseReturn[];
  shifts: Shift[];
  expenses: Expense[];
  safeTransactions: SafeTransaction[];
  activityLogs: ActivityLog[];
  offers: Offer[];
  damageRecords: DamageRecord[];
  stocktakes: StocktakeSession[];
  attendanceRecords: AttendanceRecord[];
  salaryDeductions: SalaryDeduction[];
  salaryBonuses: SalaryBonus[];
  safeBalance: number;
  currentUser: User | null;
  config: AppConfig;
  updateConfig: (newConfig: Partial<AppConfig>) => void;
  login: (username: string, password?: string) => boolean;
  logout: () => void;
  addUser: (user: User) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  deleteUser: (id: string) => void;
  addProduct: (product: Product) => void;
  updateProduct: (id: string, product: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  addCategory: (category: Category) => void;
  addCustomer: (customer: Customer) => void;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  addCustomerPayment: (customerId: string, amount: number) => void;
  addSale: (sale: Sale) => void;
  updateSale: (id: string, updates: Partial<Sale>) => void;
  addSupplier: (supplier: Supplier) => void;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;
  addPurchase: (purchase: PurchaseInvoice) => void;
  addSupplierPayment: (supplierId: string, amount: number) => void;
  addSaleReturn: (saleReturn: SaleReturn) => void;
  addPurchaseReturn: (purchaseReturn: PurchaseReturn) => void;
  addShift: (shift: Shift) => void;
  updateShift: (id: string, updates: Partial<Shift>) => void;
  addExpense: (expense: Expense) => void;
  addSafeTransaction: (transaction: SafeTransaction) => void;
  logAction: (action: string, details: string) => void;
  addOffer: (offer: Offer) => void;
  updateOffer: (id: string, updates: Partial<Offer>) => void;
  deleteOffer: (id: string) => void;
  addDamageRecord: (record: DamageRecord) => void;
  addStocktake: (session: StocktakeSession) => void;
  updateStocktake: (id: string, updates: Partial<StocktakeSession>) => void;
  addAttendanceRecord: (record: AttendanceRecord) => void;
  updateAttendanceRecord: (id: string, updates: Partial<AttendanceRecord>) => void;
  addSalaryDeduction: (deduction: SalaryDeduction) => void;
  addSalaryBonus: (bonus: SalaryBonus) => void;
  isOnline: boolean;
  offlineSalesQueue: Sale[];
  syncOfflineData: () => void;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

const loadData = <T,>(key: string): T[] => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

export const DatabaseProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>(() => loadData<Product>('sm_products'));
  const [categories, setCategories] = useState<Category[]>(() => loadData<Category>('sm_categories'));
  const [customers, setCustomers] = useState<Customer[]>(() => loadData<Customer>('sm_customers'));
  const [sales, setSales] = useState<Sale[]>(() => loadData<Sale>('sm_sales'));
  const [salesReturns, setSalesReturns] = useState<SaleReturn[]>(() => loadData<SaleReturn>('sm_sales_returns'));
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => loadData<Supplier>('sm_suppliers'));
  const [purchases, setPurchases] = useState<PurchaseInvoice[]>(() => loadData<PurchaseInvoice>('sm_purchases'));
  const [purchaseReturns, setPurchaseReturns] = useState<PurchaseReturn[]>(() => loadData<PurchaseReturn>('sm_purchase_returns'));
  const [shifts, setShifts] = useState<Shift[]>(() => loadData<Shift>('sm_shifts'));
  const [expenses, setExpenses] = useState<Expense[]>(() => loadData<Expense>('sm_expenses'));
  const [safeTransactions, setSafeTransactions] = useState<SafeTransaction[]>(() => loadData<SafeTransaction>('sm_safe_transactions'));
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() => loadData<ActivityLog>('sm_activity_logs'));
  const [offers, setOffers] = useState<Offer[]>(() => loadData<Offer>('sm_offers'));
  const [damageRecords, setDamageRecords] = useState<DamageRecord[]>(() => loadData<DamageRecord>('sm_damage_records'));
  const [stocktakes, setStocktakes] = useState<StocktakeSession[]>(() => loadData<StocktakeSession>('sm_stocktakes'));
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(() => loadData<AttendanceRecord>('sm_attendance_records'));
  const [salaryDeductions, setSalaryDeductions] = useState<SalaryDeduction[]>(() => loadData<SalaryDeduction>('sm_salary_deductions'));
  const [salaryBonuses, setSalaryBonuses] = useState<SalaryBonus[]>(() => loadData<SalaryBonus>('sm_salary_bonuses'));
  const [offlineSalesQueue, setOfflineSalesQueue] = useState<Sale[]>(() => loadData<Sale>('sm_offline_sales'));
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const safeBalance = safeTransactions.reduce((sum, t) => t.type === 'in' ? sum + t.amount : sum - t.amount, 0);

  const [users, setUsers] = useState<User[]>(() => {
    const loadedUsers = loadData<User>('sm_users');
    if (loadedUsers.length === 0) {
      // Seed initial admin user if no users exist
      const initialAdmin: User = {
        id: uuidv4(),
        name: 'مدير النظام الرئيسي',
        username: 'admin',
        password: 'admin',
        role: 'admin',
        createdAt: new Date().toISOString()
      };
      return [initialAdmin];
    }
    return loadedUsers;
  });
  
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('sm_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [config, setConfig] = useState<AppConfig>(() => {
    const saved = localStorage.getItem('sm_config');
    return saved ? JSON.parse(saved) : { 
      appName: 'سوبر ماركت', 
      settingsPassword: '0000',
      loyaltySystem: { active: true, pointsEarnRate: 100, pointsValue: 1 }
    };
  });

  useEffect(() => {
    // Realtime sync for products from Firebase
    const productsRef = ref(rtdb, 'products');
    const unsubscribe = onValue(productsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const productsArray = Object.values(data) as Product[];
        setProducts(productsArray);
        localStorage.setItem('sm_products', JSON.stringify(productsArray));
      }
    });

    // If RTDB is empty but local storage has data, seed RTDB
    const initialLocalProducts = loadData<Product>('sm_products');
    if (initialLocalProducts.length > 0) {
      const updates: any = {};
      initialLocalProducts.forEach(p => updates[p.id] = p);
      update(productsRef, updates).catch(() => {}); // Catch permission errors silently
    }

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    localStorage.setItem('sm_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('sm_customers', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('sm_sales', JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem('sm_sales_returns', JSON.stringify(salesReturns));
  }, [salesReturns]);

  useEffect(() => {
    localStorage.setItem('sm_suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem('sm_purchases', JSON.stringify(purchases));
  }, [purchases]);

  useEffect(() => {
    localStorage.setItem('sm_purchase_returns', JSON.stringify(purchaseReturns));
  }, [purchaseReturns]);

  useEffect(() => {
    localStorage.setItem('sm_shifts', JSON.stringify(shifts));
  }, [shifts]);

  useEffect(() => {
    localStorage.setItem('sm_expenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('sm_safe_transactions', JSON.stringify(safeTransactions));
  }, [safeTransactions]);

  useEffect(() => {
    localStorage.setItem('sm_activity_logs', JSON.stringify(activityLogs));
  }, [activityLogs]);

  useEffect(() => {
    localStorage.setItem('sm_offers', JSON.stringify(offers));
  }, [offers]);

  useEffect(() => {
    localStorage.setItem('sm_damage_records', JSON.stringify(damageRecords));
  }, [damageRecords]);

  useEffect(() => {
    localStorage.setItem('sm_stocktakes', JSON.stringify(stocktakes));
  }, [stocktakes]);

  useEffect(() => {
    localStorage.setItem('sm_attendance_records', JSON.stringify(attendanceRecords));
  }, [attendanceRecords]);

  useEffect(() => {
    localStorage.setItem('sm_salary_deductions', JSON.stringify(salaryDeductions));
  }, [salaryDeductions]);

  useEffect(() => {
    localStorage.setItem('sm_salary_bonuses', JSON.stringify(salaryBonuses));
  }, [salaryBonuses]);

  useEffect(() => {
    localStorage.setItem('sm_offline_sales', JSON.stringify(offlineSalesQueue));
  }, [offlineSalesQueue]);

  useEffect(() => {
    localStorage.setItem('sm_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('sm_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('sm_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('sm_config', JSON.stringify(config));
  }, [config]);

  const logAction = (action: string, details: string) => {
    if (!currentUser) return;
    const newLog: ActivityLog = {
      id: uuidv4(),
      userId: currentUser.id,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    setActivityLogs(prev => [newLog, ...prev]);
  };

  const updateConfig = (newConfig: Partial<AppConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
  };

  const login = (username: string, password?: string) => {
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      setCurrentUser(user);
      return true;
    }
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const syncOfflineData = async () => {
    if (!isOnline || offlineSalesQueue.length === 0) return;
    
    // Sync all offline sales to RTDB
    const updates: any = {};
    offlineSalesQueue.forEach(sale => {
      updates[`sales/${sale.id}`] = sale;
    });

    try {
      await update(ref(rtdb), updates);
      setOfflineSalesQueue([]); // clear queue on success
      logAction('مزامنة البيانات', `تم مزامنة ${offlineSalesQueue.length} فاتورة للشبكة`);
    } catch (e) {
      console.error("Failed to sync offline sales", e);
    }
  };

  // Auto sync when back online
  useEffect(() => {
    if (isOnline) {
      syncOfflineData();
    }
  }, [isOnline]);

  const addUser = (user: User) => {
    setUsers(prev => [...prev, user]);
    logAction('إضافة مستخدم', `تم إضافة المستخدم: ${user.name}`);
  };

  const updateUser = (id: string, updates: Partial<User>) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, ...updates } : u));
    if (currentUser?.id === id) {
      setCurrentUser(prev => prev ? { ...prev, ...updates } : prev);
    }
    logAction('تعديل مستخدم', `تم تعديل بيانات مستخدم`);
  };

  const deleteUser = (id: string) => {
    const user = users.find(u => u.id === id);
    setUsers(prev => prev.filter(u => u.id !== id));
    if (user) logAction('حذف مستخدم', `تم حذف المستخدم: ${user.name}`);
  };

  const addProduct = (product: Product) => {
    setProducts((prev) => [...prev, product]);
    set(ref(rtdb, 'products/' + product.id), product).catch(() => {});
    logAction('إضافة منتج', `تم إضافة منتج جديد: ${product.name}`);
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    const product = products.find(p => p.id === id);
    if (product) {
      set(ref(rtdb, 'products/' + id), { ...product, ...updates }).catch(() => {});
      logAction('تعديل منتج', `تم تعديل منتج: ${product.name}`);
    }
  };

  const deleteProduct = (id: string) => {
    const product = products.find(p => p.id === id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    set(ref(rtdb, 'products/' + id), null).catch(() => {});
    if (product) logAction('حذف منتج', `تم حذف المنتج: ${product.name}`);
  };

  const addCategory = (category: Category) => {
    setCategories((prev) => [...prev, category]);
    logAction('إضافة قسم', `تم إضافة قسم جديد: ${category.name}`);
  };

  const addCustomer = (customer: Customer) => {
    setCustomers((prev) => [...prev, customer]);
    logAction('إضافة عميل', `تم إضافة عميل جديد: ${customer.name}`);
  };

  const updateCustomer = (id: string, updates: Partial<Customer>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    const customer = customers.find(c => c.id === id);
    if (customer) logAction('تعديل عميل', `تم تعديل بيانات العميل: ${customer.name}`);
  };

  const addCustomerPayment = (customerId: string, amount: number) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, debt: c.debt - amount } : c))
    );
    const customer = customers.find((c) => c.id === customerId);
    if (customer) logAction('سداد مديونية عميل', `تم سداد مبلغ ${amount} من العميل: ${customer.name}`);
    addSafeTransaction({
      id: uuidv4(),
      type: 'in',
      amount,
      description: `دفعة سداد من العميل: ${customer?.name || ''}`,
      source: 'customer_payment',
      referenceId: customerId,
      date: new Date().toISOString(),
      userId: currentUser?.id || '',
    });
  };

  const addSale = (sale: Sale) => {
    // Process sale: update product stock, update customer debt
    setProducts((prevProducts) => {
      let updatedProducts = [...prevProducts];
      const productUpdates: any = {};
      for (const item of sale.items) {
        updatedProducts = updatedProducts.map((p) => {
          if (p.id === item.productId) {
            const newStock = Math.max(0, p.stock - item.quantity);
            
            let updatedBatches = p.batches ? [...p.batches] : [];
            let remainingToDeduct = item.quantity;
            
            if (p.hasExpiryDate && updatedBatches.length > 0) {
              // Sort batches by expiry date (oldest first)
              updatedBatches.sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
              
              updatedBatches = updatedBatches.map(b => {
                if (remainingToDeduct <= 0) return b;
                if (b.quantity > 0) {
                  const deduct = Math.min(b.quantity, remainingToDeduct);
                  remainingToDeduct -= deduct;
                  return { ...b, quantity: b.quantity - deduct };
                }
                return b;
              });
            }

            const updatedProduct = { ...p, stock: newStock, batches: updatedBatches };
            productUpdates[p.id] = updatedProduct;
            return updatedProduct;
          }
          return p;
        });
      }
      if (Object.keys(productUpdates).length > 0) {
        update(ref(rtdb, 'products'), productUpdates).catch(() => {});
      }
      return updatedProducts;
    });

    if (sale.paymentMethod === 'debt' && sale.customerId) {
      setCustomers((prevCustomers) =>
        prevCustomers.map((c) =>
          c.id === sale.customerId ? { ...c, debt: c.debt + (sale.total - sale.paidAmount) } : c
        )
      );
    }
    
    // Update loyalty points
    if (sale.customerId && config.loyaltySystem?.active) {
      setCustomers((prevCustomers) =>
        prevCustomers.map((c) => {
          if (c.id === sale.customerId) {
            let updatedPoints = c.points || 0;
            if (sale.pointsRedeemed) {
              updatedPoints -= sale.pointsRedeemed;
            }
            if (sale.pointsEarned) {
              updatedPoints += sale.pointsEarned;
            }
            return { ...c, points: Math.max(0, updatedPoints) };
          }
          return c;
        })
      );
    }

    setSales((prev) => [...prev, sale]);
    
    if (isOnline) {
      set(ref(rtdb, 'sales/' + sale.id), sale).catch(() => {
        // Fallback to queue if firebase fails despite being "online"
        setOfflineSalesQueue(prev => [...prev, sale]);
      });
    } else {
      setOfflineSalesQueue(prev => [...prev, sale]);
    }

    logAction('إضافة فاتورة بيع', `تم إنشاء فاتورة بيع بقيمة ${sale.total} ج.م`);
  };

  const updateSale = (id: string, updates: Partial<Sale>) => {
    setSales(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const addSupplier = (supplier: Supplier) => {
    setSuppliers(prev => [...prev, supplier]);
    logAction('إضافة مورد', `تم إضافة مورد جديد: ${supplier.name}`);
  };

  const updateSupplier = (id: string, updates: Partial<Supplier>) => {
    setSuppliers(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    const supplier = suppliers.find(s => s.id === id);
    if (supplier) logAction('تعديل مورد', `تم تعديل بيانات المورد: ${supplier.name}`);
  };

  const addSafeTransaction = (transaction: SafeTransaction) => {
    setSafeTransactions(prev => [...prev, transaction]);
    logAction('عملية خزينة', `تم ${transaction.type === 'in' ? 'إيداع' : 'سحب'} مبلغ ${transaction.amount} ج.م - ${transaction.description}`);
  };

  const addExpense = (expense: Expense) => {
    setExpenses(prev => [...prev, expense]);
    logAction('إضافة مصروف', `تم إضافة مصروف بقيمة ${expense.amount} ج.م: ${expense.description}`);
    addSafeTransaction({
      id: uuidv4(),
      type: 'out',
      amount: expense.amount,
      description: `مصروفات (${expense.category}): ${expense.description}`,
      source: 'expense',
      referenceId: expense.id,
      date: expense.date,
      userId: expense.userId
    });
  };

  const addPurchase = (purchase: PurchaseInvoice) => {
    // Process purchase: update product stock, update supplier balance
    setProducts((prevProducts) => {
      let updatedProducts = [...prevProducts];
      for (const item of purchase.items) {
        updatedProducts = updatedProducts.map((p) => {
          if (p.id === item.productId) {
            return { ...p, stock: p.stock + item.quantity };
          }
          return p;
        });
      }
      return updatedProducts;
    });

    if (purchase.paymentMethod === 'debt' && purchase.supplierId) {
      setSuppliers((prevSuppliers) =>
        prevSuppliers.map((s) =>
          s.id === purchase.supplierId ? { ...s, balance: s.balance + (purchase.total - purchase.paidAmount) } : s
        )
      );
    }

    setPurchases((prev) => [...prev, purchase]);
    logAction('إضافة فاتورة مشتريات', `تم إضافة فاتورة مشتريات بقيمة ${purchase.total} ج.م`);
    
    if (purchase.paidAmount > 0) {
      addSafeTransaction({
        id: uuidv4(),
        type: 'out',
        amount: purchase.paidAmount,
        description: `سداد مشتريات - فاتورة ${purchase.id.split('-')[0].toUpperCase()}`,
        source: 'cash_purchase',
        referenceId: purchase.id,
        date: purchase.date,
        userId: currentUser?.id || ''
      });
    }
  };

  const addSupplierPayment = (supplierId: string, amount: number) => {
    setSuppliers((prev) => 
      prev.map(s => s.id === supplierId ? { ...s, balance: s.balance - amount } : s)
    );
    const supplier = suppliers.find(s => s.id === supplierId);
    if (supplier) logAction('سداد دفعة مورد', `تم سداد مبلغ ${amount} ج.م للمورد: ${supplier.name}`);
    addSafeTransaction({
      id: uuidv4(),
      type: 'out',
      amount,
      description: `دفعة سداد للمورد: ${supplier?.name || ''}`,
      source: 'supplier_payment',
      referenceId: supplierId,
      date: new Date().toISOString(),
      userId: currentUser?.id || ''
    });
  };

  const addSaleReturn = (saleReturn: SaleReturn) => {
    setProducts(prevProducts => {
      let updatedProducts = [...prevProducts];
      for (const item of saleReturn.items) {
        updatedProducts = updatedProducts.map(p => 
          p.id === item.productId ? { ...p, stock: p.stock + item.quantity } : p
        );
      }
      return updatedProducts;
    });
    setSalesReturns(prev => [...prev, saleReturn]);
    logAction('مرتجع مبيعات', `تم إضافة مرتجع مبيعات بقيمة ${saleReturn.totalAmount} ج.م`);
  };

  const addPurchaseReturn = (purchaseReturn: PurchaseReturn) => {
    setProducts(prevProducts => {
      let updatedProducts = [...prevProducts];
      for (const item of purchaseReturn.items) {
        updatedProducts = updatedProducts.map(p => 
          p.id === item.productId ? { ...p, stock: p.stock - item.quantity } : p
        );
      }
      return updatedProducts;
    });
    
    if (purchaseReturn.refundMethod === 'debt') {
      setSuppliers(prev => prev.map(s => 
        s.id === purchaseReturn.supplierId ? { ...s, balance: s.balance - purchaseReturn.totalAmount } : s
      ));
    }
    
    setPurchaseReturns(prev => [...prev, purchaseReturn]);
    logAction('مرتجع مشتريات', `تم إضافة مرتجع مشتريات بقيمة ${purchaseReturn.totalAmount} ج.م`);

    if (purchaseReturn.refundMethod === 'cash' && purchaseReturn.totalAmount > 0) {
      addSafeTransaction({
        id: uuidv4(),
        type: 'in',
        amount: purchaseReturn.totalAmount,
        description: `استرداد نقدي من مرتجع مشتريات - فاتورة ${purchaseReturn.id.split('-')[0].toUpperCase()}`,
        source: 'cash_return',
        referenceId: purchaseReturn.id,
        date: purchaseReturn.date,
        userId: currentUser?.id || ''
      });
    }
  };

  const addShift = (shift: Shift) => {
    setShifts(prev => [...prev, shift]);
    logAction('بدء وردية', 'بدء وردية كاشير جديدة');
  };

  const updateShift = (id: string, updates: Partial<Shift>) => {
    setShifts(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    if (updates.status === 'closed' && updates.actualCash !== undefined) {
      const shift = shifts.find(s => s.id === id);
      const user = users.find(u => u.id === shift?.userId);
      logAction('إنهاء وردية', `إنهاء وردية وتسليم نقدية بقيمة ${updates.actualCash} ج.م`);
      addSafeTransaction({
        id: uuidv4(),
        type: 'in',
        amount: updates.actualCash,
        description: `توريد نقدية وردية الكاشير: ${user?.name || ''}`,
        source: 'shift_close',
        referenceId: id,
        date: new Date().toISOString(),
        userId: currentUser?.id || ''
      });

      if (updates.difference !== undefined && updates.difference < 0) {
        addSalaryDeduction({
          id: uuidv4(),
          userId: shift?.userId || '',
          amount: Math.abs(updates.difference),
          reason: `عجز في نقدية الوردية بتاريخ ${new Date().toLocaleDateString('ar-EG')}`,
          date: new Date().toISOString(),
          type: 'shortage'
        });
      }
    }
  };

  const addOffer = (offer: Offer) => {
    setOffers(prev => [...prev, offer]);
    logAction('إضافة عرض', `تم إضافة عرض جديد: ${offer.name}`);
  };

  const updateOffer = (id: string, updates: Partial<Offer>) => {
    setOffers(prev => prev.map(o => o.id === id ? { ...o, ...updates } : o));
    const offer = offers.find(o => o.id === id);
    if (offer) logAction('تعديل عرض', `تم تعديل العرض: ${offer.name}`);
  };

  const deleteOffer = (id: string) => {
    const offer = offers.find(o => o.id === id);
    setOffers(prev => prev.filter(o => o.id !== id));
    if (offer) logAction('حذف عرض', `تم حذف العرض: ${offer.name}`);
  };

  const addDamageRecord = (record: DamageRecord) => {
    setDamageRecords(prev => [...prev, record]);
    logAction('إعدام توالف', `تم إعدام كمية ${record.quantity} من منتج ${record.productId}`);
  };

  const addStocktake = (session: StocktakeSession) => {
    setStocktakes(prev => [...prev, session]);
    logAction('جلسة جرد', `تم إنشاء جلسة جرد جديدة`);
  };

  const updateStocktake = (id: string, updates: Partial<StocktakeSession>) => {
    setStocktakes(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const addAttendanceRecord = (record: AttendanceRecord) => {
    setAttendanceRecords(prev => [...prev, record]);
    const user = users.find(u => u.id === record.userId);
    logAction('تسجيل حضور', `تم تسجيل حضور للموظف: ${user?.name}`);
  };

  const updateAttendanceRecord = (id: string, updates: Partial<AttendanceRecord>) => {
    setAttendanceRecords(prev => prev.map(a => a.id === id ? { ...a, ...updates } : a));
    logAction('تحديث انصراف', `تم تحديث سجل حضور وانصراف`);
  };

  const addSalaryDeduction = (deduction: SalaryDeduction) => {
    setSalaryDeductions(prev => [...prev, deduction]);
    const user = users.find(u => u.id === deduction.userId);
    logAction('خصم راتب', `تم تسجيل خصم ${deduction.amount} ج.م للموظف: ${user?.name} (${deduction.reason})`);
  };

  const addSalaryBonus = (bonus: SalaryBonus) => {
    setSalaryBonuses(prev => [...prev, bonus]);
    const user = users.find(u => u.id === bonus.userId);
    logAction('مكافأة راتب', `تم تسجيل مكافأة/سلفة ${bonus.amount} ج.م للموظف: ${user?.name} (${bonus.reason})`);
  };

  return (
    <DatabaseContext.Provider
      value={{
        products,
        categories,
        customers,
        sales,
        salesReturns,
        users,
        suppliers,
        purchases,
        purchaseReturns,
        shifts,
        expenses,
        safeTransactions,
        activityLogs,
        offers,
        damageRecords,
        stocktakes,
        attendanceRecords,
        salaryDeductions,
        salaryBonuses,
        safeBalance,
        currentUser,
        config,
        updateConfig,
        login,
        logout,
        addUser,
        updateUser,
        deleteUser,
        addProduct,
        updateProduct,
        deleteProduct,
        addCategory,
        addCustomer,
        updateCustomer,
        addCustomerPayment,
        addSale,
        updateSale,
        addSupplier,
        updateSupplier,
        addPurchase,
        addSupplierPayment,
        addSaleReturn,
        addPurchaseReturn,
        addShift,
        updateShift,
        addExpense,
        addSafeTransaction,
        logAction,
        addOffer,
        updateOffer,
        deleteOffer,
        addDamageRecord,
        addStocktake,
        updateStocktake,
        addAttendanceRecord,
        updateAttendanceRecord,
        addSalaryDeduction,
        addSalaryBonus,
        isOnline,
        offlineSalesQueue,
        syncOfflineData
      }}
    >
      {children}
    </DatabaseContext.Provider>
  );
};

export const useDatabase = () => {
  const context = useContext(DatabaseContext);
  if (context === undefined) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
};
