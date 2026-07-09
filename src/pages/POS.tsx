import React, { useState, useEffect, useRef } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { Search, ShoppingCart, Trash2, Plus, Minus, CreditCard, Banknote, LogOut, LayoutDashboard, Store, Clock, Lock, Printer, Wifi, WifiOff, RefreshCw, Bike, MapPin, Phone, User } from 'lucide-react';
import { Product, Sale, SaleItem, Shift } from '../types';

export const POS = () => {
  const { products, sales, salesReturns, customers, addSale, currentUser, logout, config, shifts, addShift, updateShift, offers, isOnline, offlineSalesQueue, syncOfflineData } = useDatabase();
  const navigate = useNavigate();
  
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cart, setCart] = useState<(SaleItem & { product: Product })[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'debt'>('cash');
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');
  const [isDelivery, setIsDelivery] = useState(false);
  const [deliveryName, setDeliveryName] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [manualDiscount, setManualDiscount] = useState(0);
  const [usePoints, setUsePoints] = useState(false);
  const [lastSale, setLastSale] = useState<Sale | null>(null);

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Shift Management State
  const currentOpenShift = shifts.find(s => s.userId === currentUser?.id && s.status === 'open');
  const [showStartShift, setShowStartShift] = useState(!currentOpenShift);
  const [showCloseShift, setShowCloseShift] = useState(false);
  const [initialCash, setInitialCash] = useState('');
  const [actualCash, setActualCash] = useState('');

  // Focus barcode input on load
  useEffect(() => {
    if (!showStartShift && !showCloseShift) {
      barcodeInputRef.current?.focus();
    }
  }, [showStartShift, showCloseShift]);

  const handleStartShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const shift: Shift = {
      id: uuidv4(),
      userId: currentUser.id,
      startTime: new Date().toISOString(),
      initialCash: Number(initialCash),
      status: 'open'
    };
    addShift(shift);
    setShowStartShift(false);
  };

  const handleCloseShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOpenShift) return;
    
    const endTime = new Date().toISOString();
    
    // Calculate expected cash
    const shiftSales = sales.filter(s => 
      s.userId === currentUser?.id && 
      s.date >= currentOpenShift.startTime && 
      s.date <= endTime &&
      s.paymentMethod === 'cash'
    );
    const cashSalesTotal = shiftSales.reduce((sum, sale) => sum + sale.paidAmount, 0);

    const shiftReturns = salesReturns.filter(sr => 
      sr.userId === currentUser?.id &&
      sr.date >= currentOpenShift.startTime &&
      sr.date <= endTime &&
      sr.refundMethod === 'cash'
    );
    const cashReturnsTotal = shiftReturns.reduce((sum, sr) => sum + sr.totalAmount, 0);

    const expectedCash = currentOpenShift.initialCash + cashSalesTotal - cashReturnsTotal;
    const difference = Number(actualCash) - expectedCash;

    updateShift(currentOpenShift.id, {
      endTime,
      expectedCash,
      actualCash: Number(actualCash),
      difference,
      status: 'closed'
    });
    
    setShowCloseShift(false);
    setShowStartShift(true);
    setActualCash('');
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    let product = products.find(p => p.barcode === barcodeInput || p.name.includes(barcodeInput));
    let calculatedQuantity = 1;

    // Check for scale barcode (typically 13 digits starting with 20 or 2)
    if (!product && barcodeInput.length === 13) {
      const scalePrefix = config.hardware?.scaleBarcodePrefix || '20';
      if (barcodeInput.startsWith(scalePrefix)) {
        // Standard EAN-13 weight/price barcode
        // Example: 20 + ItemCode(5) + Price(5) + Checksum(1)
        // If prefix is 2 digits ('20'), we take 2 to 7 for item code. 
        // We'll safely use the next 5 digits after the prefix for the item code, 
        // and the 5 digits after that for the price.
        const prefixLen = scalePrefix.length;
        const itemCodePart = barcodeInput.substring(prefixLen, prefixLen + 5);
        const pricePart = barcodeInput.substring(prefixLen + 5, prefixLen + 10);
        const scalePrice = parseInt(pricePart, 10) / 100;
        
        product = products.find(p => p.barcode === itemCodePart);
        if (product && product.salePrice > 0) {
           calculatedQuantity = parseFloat((scalePrice / product.salePrice).toFixed(3));
        }
      }
    }
    
    if (product) {
      addToCart(product, calculatedQuantity);
    } else {
      // Optional: show a small temporary error/toast here
    }
    
    setBarcodeInput('');
  };

  const addToCart = (product: Product, quantityToAdd: number = 1) => {
    // Check for expiration
    if (product.hasExpiryDate && product.batches) {
      const now = new Date().getTime();
      const validBatches = product.batches.filter(b => new Date(b.expiryDate).getTime() >= now && b.quantity > 0);
      const validStock = validBatches.reduce((sum, b) => sum + b.quantity, 0);
      
      if (validStock <= 0) {
        alert('لا يمكن إضافة هذا المنتج: جميع التشغيلات منتهية الصلاحية أو غير متوفرة');
        return;
      }
    }

    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item => 
          item.productId === product.id 
            ? { ...item, quantity: item.quantity + quantityToAdd, total: (item.quantity + quantityToAdd) * item.unitPrice }
            : item
        );
      }
      return [...prev, {
        productId: product.id,
        product,
        quantity: quantityToAdd,
        unitPrice: product.salePrice,
        unitCost: product.purchasePrice,
        total: quantityToAdd * product.salePrice
      }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.productId === productId) {
        const newQuantity = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQuantity, total: newQuantity * item.unitPrice };
      }
      return item;
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.productId !== productId));
  };

  const activeOffers = offers.filter(o => o.active && new Date().getTime() >= new Date(o.startDate).getTime() && new Date().getTime() <= new Date(o.endDate).getTime());

  const calculateOffersDiscount = () => {
    let totalDiscount = 0;
    
    for (const offer of activeOffers) {
      const applicableItems = cart.filter(item => {
        if (offer.targetType === 'all') return true;
        if (offer.targetType === 'category') return item.product.categoryId === offer.targetId;
        if (offer.targetType === 'product') return item.product.id === offer.targetId;
        return false;
      });

      if (applicableItems.length === 0) continue;

      if (offer.type === 'percentage') {
        const applicableTotal = applicableItems.reduce((sum, item) => sum + item.total, 0);
        totalDiscount += applicableTotal * ((offer.value || 0) / 100);
      } else if (offer.type === 'fixed') {
        totalDiscount += (offer.value || 0);
      } else if (offer.type === 'buy_x_get_y') {
        const x = offer.buyQuantity || 1;
        const y = offer.getQuantity || 1;
        for (const item of applicableItems) {
          const totalGroups = Math.floor(item.quantity / (x + y));
          const freeUnits = totalGroups * y;
          totalDiscount += freeUnits * item.unitPrice;
        }
      }
    }
    return totalDiscount;
  };

  const offersDiscount = calculateOffersDiscount();
  const subTotal = cart.reduce((sum, item) => sum + item.total, 0);
  const taxRate = 0.14; // 14% VAT as an example for Egypt
  const taxAmount = Number((subTotal * taxRate).toFixed(2));
  
  // Loyalty calculations
  const selectedCustomerData = customers.find(c => c.id === selectedCustomer);
  const pointsAvailable = selectedCustomerData?.points || 0;
  const pointsValuePerPoint = config.loyaltySystem?.pointsValue || 1;
  const maxPointsDiscount = pointsAvailable * pointsValuePerPoint;
  
  let pointsDiscountAmount = 0;
  let pointsRedeemed = 0;
  
  if (usePoints && selectedCustomerData && config.loyaltySystem?.active) {
    // Attempt to cover the remaining total using points
    const totalBeforePoints = subTotal + taxAmount - (manualDiscount + offersDiscount) + (isDelivery ? deliveryFee : 0);
    // Don't discount more than the total
    pointsDiscountAmount = Math.min(totalBeforePoints, maxPointsDiscount);
    pointsRedeemed = Math.ceil(pointsDiscountAmount / pointsValuePerPoint);
  }

  const totalDiscount = manualDiscount + offersDiscount + pointsDiscountAmount;
  const finalTotal = Number(Math.max(0, subTotal + taxAmount - totalDiscount + (isDelivery ? deliveryFee : 0)).toFixed(2));

  const pointsEarned = (config.loyaltySystem?.active && selectedCustomer && !isDelivery) // simplified: maybe don't earn on delivery or do? Let's just do it
    ? Math.floor(finalTotal / (config.loyaltySystem?.pointsEarnRate || 100))
    : 0;

  const handleCheckout = () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'debt' && !selectedCustomer) {
      alert('الرجاء اختيار العميل للدفع الآجل');
      return;
    }

    const newSale: Sale = {
      id: uuidv4(),
      userId: currentUser?.id,
      customerId: selectedCustomer || undefined,
      items: cart.map(({ product, ...item }) => item),
      subTotal,
      discount: totalDiscount,
      total: finalTotal,
      paidAmount: paymentMethod === 'debt' ? 0 : finalTotal,
      paymentMethod,
      date: new Date().toISOString(),
      pointsEarned: (config.loyaltySystem?.active && selectedCustomer) ? Math.floor(finalTotal / (config.loyaltySystem.pointsEarnRate || 100)) : 0,
      pointsRedeemed: usePoints ? pointsRedeemed : 0,
      pointsDiscountAmount: usePoints ? pointsDiscountAmount : 0,
      ...(isDelivery && {
        isDelivery: true,
        customerName: deliveryName,
        customerPhone: deliveryPhone,
        customerAddress: deliveryAddress,
        deliveryFee,
        deliveryStatus: 'processing'
      })
    };

    addSale(newSale);
    setLastSale(newSale);
    
    // Hardware integration: Open cash drawer if paying by cash and NOT delivery (since delivery collects later)
    if (paymentMethod === 'cash' && !isDelivery && (config.hardware?.cashDrawerEnabled ?? true)) {
      console.log('HARDWARE: Sending ESC/POS command to open cash drawer: [27, 112, 0, 25, 250]');
      // In a real environment, this might trigger a WebUSB/WebSerial command or a local print server API.
    }

    setCart([]);
    setManualDiscount(0);
    setPaymentMethod('cash');
    setSelectedCustomer('');
    setUsePoints(false);
    setIsDelivery(false);
    setDeliveryName('');
    setDeliveryPhone('');
    setDeliveryAddress('');
    setDeliveryFee(0);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (showStartShift) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-300">
          <div className="flex flex-col items-center mb-6">
            <div className="w-16 h-16 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center mb-4">
              <Clock className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">بدء وردية جديدة</h2>
            <p className="text-slate-500 mt-2 text-center">قم بإدخال العهدة النقدية في الدرج لبدء الوردية الخاصة بك.</p>
          </div>
          
          <form onSubmit={handleStartShift}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الرصيد الافتتاحي (في الدرج)</label>
                <div className="relative">
                  <Banknote className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="number"
                    required
                    min="0"
                    value={initialCash}
                    onChange={(e) => setInitialCash(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 text-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    placeholder="0"
                  />
                </div>
              </div>
            </div>
            <div className="mt-8 flex gap-3">
              <button type="button" onClick={handleLogout} className="flex-1 py-3 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium transition-colors">
                تسجيل الخروج
              </button>
              <button type="submit" className="flex-1 py-3 bg-primary-600 text-white hover:bg-primary-700 rounded-xl font-bold transition-colors">
                فتح الوردية
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans text-slate-900 selection:bg-primary-200" dir="rtl">
      {/* POS Header */}
      <header className="h-16 bg-slate-900 text-white flex items-center justify-between px-6 shrink-0 shadow-md z-10">
        <div className="flex items-center gap-3">
          <Store className="w-6 h-6 text-primary-400" />
          <h1 className="text-xl font-bold tracking-tight">{config.appName} - الكاشير</h1>
          <span className="bg-slate-800 text-slate-300 px-3 py-1 rounded-full text-sm font-medium border border-slate-700 ml-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            {currentUser?.name}
          </span>
          
          {/* Network Indicator */}
          {isOnline ? (
            <span className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold border border-emerald-500/20 flex items-center gap-1.5" title="متصل بالسيرفر">
              <Wifi className="w-3.5 h-3.5" />
              متصل
              {offlineSalesQueue.length > 0 && (
                <button onClick={syncOfflineData} className="mr-2 flex items-center gap-1 hover:text-emerald-300">
                  <RefreshCw className="w-3 h-3" />
                  مزامنة ({offlineSalesQueue.length})
                </button>
              )}
            </span>
          ) : (
            <span className="bg-red-500/10 text-red-400 px-3 py-1 rounded-full text-xs font-bold border border-red-500/20 flex items-center gap-1.5" title="غير متصل - يتم حفظ الفواتير محلياً">
              <WifiOff className="w-3.5 h-3.5" />
              وضع عدم الاتصال ({offlineSalesQueue.length})
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowCloseShift(true)}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 hover:text-amber-300 rounded-lg text-sm font-medium transition-colors border border-amber-500/20"
          >
            <Lock className="w-4 h-4" />
            <span>تقفيل الوردية</span>
          </button>
          
          {currentUser?.role !== 'employee' && (
            <button 
              onClick={() => navigate('/')}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors border border-slate-700"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>لوحة الإدارة</span>
            </button>
          )}
          <div className="w-px h-6 bg-slate-700 mx-1"></div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-lg text-sm font-medium transition-colors"
          >
            <span>خروج</span>
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main POS Content */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Side: Cart & Checkout */}
        <div className="w-full lg:w-[450px] bg-white border-l border-slate-200 flex flex-col shadow-xl z-0">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h2 className="font-bold flex items-center gap-2 text-slate-800">
              <ShoppingCart className="w-5 h-5 text-primary-600" />
              سلة المشتريات
            </h2>
            <span className="bg-primary-100 text-primary-700 px-2.5 py-0.5 rounded-full text-sm font-bold">
              {cart.length} منتج
            </span>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/30">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <ShoppingCart className="w-16 h-16 mb-4 text-slate-200" />
                <p>السلة فارغة. قم بمسح باركود لإضافة منتجات.</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.productId} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-3 shadow-sm">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-900">{item.product.name}</h3>
                      <p className="text-sm text-slate-500">{item.unitPrice.toLocaleString()} ج.م / للوحدة</p>
                    </div>
                    <button 
                      onClick={() => removeFromCart(item.productId)}
                      className="text-slate-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg p-1">
                      <button onClick={() => updateQuantity(item.productId, 1)} className="p-1 hover:bg-white rounded-md text-slate-600 shadow-sm border border-transparent hover:border-slate-200 transition-all"><Plus className="w-4 h-4" /></button>
                      <span className="font-bold w-6 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.productId, -1)} className="p-1 hover:bg-white rounded-md text-slate-600 shadow-sm border border-transparent hover:border-slate-200 transition-all"><Minus className="w-4 h-4" /></button>
                    </div>
                    <span className="font-bold text-primary-600 text-lg">{item.total.toLocaleString()} ج.م</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Checkout Summary */}
          <div className="bg-white border-t border-slate-200 p-5 shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.05)]">
            <div className="space-y-3 mb-6 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>المجموع الفرعي:</span>
                <span className="font-medium">{subTotal.toLocaleString()} ج.م</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>الضريبة (14%):</span>
                <span className="font-medium">{taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
              </div>
              {offersDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium bg-emerald-50 p-2 rounded-lg -mx-2">
                  <span>خصم العروض:</span>
                  <span>- {offersDiscount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
                </div>
              )}
              
              {pointsDiscountAmount > 0 && (
                <div className="flex justify-between text-violet-600 font-medium bg-violet-50 p-2 rounded-lg -mx-2 border border-violet-100">
                  <span>خصم نقاط الولاء ({pointsRedeemed} نقطة):</span>
                  <span>- {pointsDiscountAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
                </div>
              )}

              <div className="flex justify-between items-center text-slate-600">
                <span>خصم إضافي يدوي:</span>
                <div className="flex items-center gap-2">
                  <input 
                    type="number" 
                    min="0"
                    value={manualDiscount || ''}
                    onChange={(e) => setManualDiscount(Number(e.target.value))}
                    placeholder="0"
                    className="w-20 text-left px-2 py-1 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:border-primary-500"
                  />
                  <span>ج.م</span>
                </div>
              </div>
              
              {isDelivery && (
                <div className="flex justify-between items-center text-slate-600 bg-orange-50 p-2 rounded-lg -mx-2 border border-orange-100">
                  <span className="flex items-center gap-1 text-orange-700 font-medium"><Bike className="w-4 h-4"/> مصاريف التوصيل:</span>
                  <div className="flex items-center gap-2">
                    <input 
                      type="number" 
                      min="0"
                      value={deliveryFee || ''}
                      onChange={(e) => setDeliveryFee(Number(e.target.value))}
                      placeholder="0"
                      className="w-20 text-left px-2 py-1 bg-white border border-orange-200 rounded text-orange-700 font-bold focus:outline-none focus:border-orange-500"
                    />
                    <span className="text-orange-700">ج.م</span>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-lg">
                <span className="font-bold text-slate-900">الإجمالي النهائي:</span>
                <span className="font-black text-2xl text-primary-600">{finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
              </div>
              
              {config.loyaltySystem?.active && selectedCustomer && finalTotal > 0 && (
                <div className="text-xs text-center text-violet-600 font-medium bg-violet-50 py-1 rounded-lg">
                  سيتم إضافة {Math.floor(finalTotal / (config.loyaltySystem.pointsEarnRate || 100))} نقطة ولاء لرصيد العميل
                </div>
              )}
            </div>

            <div className="mb-4">
              <label className="flex items-center gap-2 mb-3 cursor-pointer p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors">
                <input 
                  type="checkbox" 
                  checked={isDelivery}
                  onChange={(e) => {
                    setIsDelivery(e.target.checked);
                    if (e.target.checked) setPaymentMethod('cash'); // Usually cash for delivery
                  }}
                  className="w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-600"
                />
                <Bike className="w-5 h-5 text-slate-500" />
                <span className="font-bold text-slate-700 select-none">طلب دليفري (توصيل)</span>
              </label>

              {isDelivery && (
                <div className="space-y-2 mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="relative">
                    <User className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="text" placeholder="اسم العميل" value={deliveryName} onChange={e => setDeliveryName(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg py-2 pr-9 pl-3 text-sm outline-none focus:border-orange-500" />
                  </div>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="tel" placeholder="رقم الجوال" value={deliveryPhone} onChange={e => setDeliveryPhone(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg py-2 pr-9 pl-3 text-sm outline-none focus:border-orange-500" dir="ltr" />
                  </div>
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="text" placeholder="العنوان التفصيلي" value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg py-2 pr-9 pl-3 text-sm outline-none focus:border-orange-500" />
                  </div>
                </div>
              )}
            </div>

            {!isDelivery && (
              <>
                <div className="mb-4">
                  <label className="block text-xs font-bold text-slate-700 mb-1">العميل (اختياري للنقدي، إلزامي للآجل/النقاط)</label>
                  <select 
                    value={selectedCustomer}
                    onChange={(e) => {
                      setSelectedCustomer(e.target.value);
                      if (!e.target.value) setUsePoints(false);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2.5 px-3 focus:ring-2 focus:ring-primary-500 outline-none text-sm"
                  >
                    <option value="">-- عميل نقدي (بدون نقاط) --</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name} (مديونية: {c.debt.toLocaleString()})</option>
                    ))}
                  </select>
                  
                  {selectedCustomerData && config.loyaltySystem?.active && (
                    <div className="mt-2 bg-violet-50 border border-violet-100 rounded-lg p-3 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-violet-600 font-bold mb-1">نقاط الولاء المتاحة</p>
                        <p className="text-lg font-black text-violet-700">{pointsAvailable} نقطة <span className="text-xs font-medium opacity-75">(= {maxPointsDiscount} ج.م)</span></p>
                      </div>
                      {pointsAvailable > 0 && (
                        <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-2 rounded-lg border border-violet-200 shadow-sm hover:bg-violet-100 transition-colors">
                          <input 
                            type="checkbox"
                            checked={usePoints}
                            onChange={e => setUsePoints(e.target.checked)}
                            className="w-4 h-4 text-violet-600 rounded border-slate-300 focus:ring-violet-600"
                          />
                          <span className="text-sm font-bold text-violet-700">استبدال النقاط</span>
                        </label>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  <button 
                    onClick={() => setPaymentMethod('cash')}
                    className={`flex items-center justify-center gap-1 py-3 rounded-xl font-medium transition-all border-2 text-sm ${paymentMethod === 'cash' ? 'bg-primary-50 border-primary-500 text-primary-700' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                  >
                    <Banknote className="w-4 h-4" />
                    نقدي
                  </button>
                  <button 
                    onClick={() => setPaymentMethod('card')}
                    className={`flex items-center justify-center gap-1 py-3 rounded-xl font-medium transition-all border-2 text-sm ${paymentMethod === 'card' ? 'bg-primary-50 border-primary-500 text-primary-700' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                  >
                    <CreditCard className="w-4 h-4" />
                    بطاقة
                  </button>
                  <button 
                    onClick={() => setPaymentMethod('debt')}
                    className={`flex items-center justify-center gap-1 py-3 rounded-xl font-medium transition-all border-2 text-sm ${paymentMethod === 'debt' ? 'bg-primary-50 border-primary-500 text-primary-700' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                  >
                    <Search className="w-4 h-4" />
                    آجل
                  </button>
                </div>
              </>
            )}

            <button 
              onClick={handleCheckout}
              disabled={cart.length === 0}
              className="w-full bg-primary-600 hover:bg-primary-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white py-4 rounded-xl font-bold text-lg transition-colors shadow-lg shadow-primary-600/20 flex items-center justify-center gap-2"
            >
              دفع الإجمالي ({finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م)
            </button>
          </div>
        </div>

        {/* Right Side: Scanner & Products Grid */}
        <div className="flex-1 flex flex-col bg-slate-50/50 relative">
          
          {/* Scanner Input Header */}
          <div className="p-6 bg-white border-b border-slate-200 shadow-sm flex-shrink-0">
            <form onSubmit={handleBarcodeSubmit} className="max-w-2xl mx-auto">
              <label className="block text-sm font-bold text-slate-700 mb-2">إدخال الباركود للبيع السريع</label>
              <div className="relative flex shadow-sm rounded-xl overflow-hidden">
                <div className="flex-1 relative">
                  <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400" />
                  <input
                    ref={barcodeInputRef}
                    type="text"
                    value={barcodeInput}
                    onChange={e => setBarcodeInput(e.target.value)}
                    placeholder="قم بمسح الباركود أو ابحث باسم المنتج..."
                    className="w-full bg-slate-100 border-none pl-4 pr-14 py-4 text-lg focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-mono"
                    dir="ltr"
                    style={{ textAlign: 'right' }}
                  />
                </div>
                <button type="submit" className="bg-primary-600 hover:bg-primary-700 text-white px-8 font-bold transition-colors">
                  إضافة
                </button>
              </div>
            </form>
          </div>

          {/* Quick Add Grid */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-5xl mx-auto">
              <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <LayoutDashboard className="w-5 h-5 text-slate-400" />
                المنتجات المتاحة (لإضافة سريعة)
              </h3>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {products.length === 0 ? (
                  <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200 border-dashed">
                    لا توجد منتجات مضافة في النظام
                  </div>
                ) : (
                  products.map(product => {
                    let validStock = product.stock;
                    let isExpired = false;
                    
                    if (product.hasExpiryDate && product.batches) {
                      const now = new Date().getTime();
                      const validBatches = product.batches.filter(b => new Date(b.expiryDate).getTime() >= now && b.quantity > 0);
                      validStock = validBatches.reduce((sum, b) => sum + b.quantity, 0);
                      isExpired = product.stock > 0 && validStock <= 0;
                    }

                    return (
                      <button
                        key={product.id}
                        onClick={() => addToCart(product)}
                        disabled={product.stock <= 0 || isExpired}
                        className={`relative border rounded-2xl p-4 flex flex-col items-center text-center transition-all group ${isExpired ? 'bg-red-50 border-red-200 opacity-75' : 'bg-white border-slate-200 hover:border-primary-500 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed'}`}
                      >
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-3 transition-all ${isExpired ? 'bg-red-100' : 'bg-slate-100 group-hover:bg-primary-50 group-hover:scale-110'}`}>
                          <span className={`font-bold text-xl ${isExpired ? 'text-red-500' : 'text-slate-400 group-hover:text-primary-500'}`}>
                            {product.name.charAt(0)}
                          </span>
                        </div>
                        <h4 className={`font-bold text-sm leading-tight mb-1 line-clamp-2 ${isExpired ? 'text-red-900' : 'text-slate-900'}`}>{product.name}</h4>
                        <p className={`font-black mt-auto ${isExpired ? 'text-red-600' : 'text-primary-600'}`}>{product.salePrice.toLocaleString()} ج.م</p>
                        
                        {product.stock <= 0 ? (
                          <span className="absolute top-2 right-2 bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            نفذت الكمية
                          </span>
                        ) : isExpired ? (
                           <span className="absolute top-2 right-2 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                            منتهي الصلاحية
                          </span>
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
          
        </div>

      </div>

      {showCloseShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Lock className="w-5 h-5 text-amber-500" />
              تقفيل الوردية
            </h2>
            <form onSubmit={handleCloseShift}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ الفعلي الموجود بالدرج الآن</label>
                  <div className="relative">
                    <Banknote className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="number"
                      required
                      min="0"
                      value={actualCash}
                      onChange={(e) => setActualCash(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 text-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
                      placeholder="0"
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    سيتم مقارنة هذا المبلغ بالمبيعات النقدية المسجلة وحساب العجز أو الزيادة.
                  </p>
                </div>
              </div>
              <div className="mt-8 flex gap-3">
                <button type="button" onClick={() => setShowCloseShift(false)} className="flex-1 py-3 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium transition-colors">
                  إلغاء
                </button>
                <button type="submit" className="flex-1 py-3 bg-amber-500 text-white hover:bg-amber-600 rounded-xl font-bold transition-colors">
                  إنهاء الوردية
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {lastSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 print:bg-white print:p-0">
          <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200 print:shadow-none print:w-full print:max-w-none print:rounded-none">
            
            <div className="text-center mb-6 border-b border-dashed border-slate-300 pb-6">
              <Store className="w-10 h-10 mx-auto text-slate-900 mb-2 print:text-black" />
              <h2 className="text-2xl font-black text-slate-900 print:text-black">{config.appName}</h2>
              <p className="text-slate-500 text-sm mt-1 print:text-black">رقم الفاتورة: {lastSale.id.split('-')[0].toUpperCase()}</p>
              <p className="text-slate-500 text-sm print:text-black">{new Date(lastSale.date).toLocaleString('ar-EG')}</p>
              <p className="text-slate-500 text-sm mt-1 print:text-black">الكاشير: {currentUser?.name}</p>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-xs font-bold text-slate-500 border-b border-slate-200 pb-2 print:text-black">
                <span>الصنف</span>
                <span className="w-16 text-center">الكمية</span>
                <span className="w-20 text-left">الإجمالي</span>
              </div>
              {lastSale.items.map((item, idx) => {
                const product = products.find(p => p.id === item.productId);
                return (
                  <div key={idx} className="flex justify-between text-sm text-slate-700 print:text-black">
                    <span className="font-medium truncate pr-2">{product?.name || 'منتج محذوف'}</span>
                    <span className="w-16 text-center">{item.quantity}</span>
                    <span className="w-20 text-left font-bold">{item.total} ج.م</span>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-dashed border-slate-300 pt-4 space-y-2 mb-8">
              <div className="flex justify-between text-slate-600 print:text-black">
                <span>المجموع:</span>
                <span>{lastSale.subTotal.toLocaleString()} ج.م</span>
              </div>
              <div className="flex justify-between text-slate-600 print:text-black">
                <span>الضريبة:</span>
                <span>{(lastSale.subTotal * 0.14).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
              </div>
              {lastSale.discount > 0 && (
                <div className="flex justify-between text-slate-600 print:text-black">
                  <span>الخصم:</span>
                  <span>{lastSale.discount.toLocaleString()} ج.م</span>
                </div>
              )}
              <div className="flex justify-between text-xl font-black text-slate-900 pt-2 border-t border-slate-200 mt-2 print:text-black">
                <span>الإجمالي النهائي:</span>
                <span>{lastSale.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
              </div>
              <div className="flex justify-between text-slate-500 text-sm mt-2 print:text-black">
                <span>طريقة الدفع:</span>
                <span>{lastSale.paymentMethod === 'cash' ? 'نقدي' : 'بطاقة ائتمان'}</span>
              </div>
              {lastSale.pointsEarned ? (
                <div className="text-center text-sm font-medium mt-4 pt-4 border-t border-dashed border-slate-300 print:text-black">
                  اكتسبت {lastSale.pointsEarned} نقطة ولاء في هذه العملية!
                </div>
              ) : null}
              {lastSale.pointsRedeemed ? (
                <div className="text-center text-sm font-medium mt-4 pt-4 border-t border-dashed border-slate-300 print:text-black">
                  تم استبدال {lastSale.pointsRedeemed} نقطة بخصم {lastSale.pointsDiscountAmount} ج.م
                </div>
              ) : null}
            </div>

            <div className="text-center text-slate-500 text-sm font-medium mb-6 print:text-black">
              شكراً لزيارتكم!
            </div>

            <div className="flex gap-3 print:hidden">
              <button onClick={() => setLastSale(null)} className="flex-1 py-3 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium transition-colors">
                إغلاق
              </button>
              <button onClick={() => window.print()} className="flex-1 py-3 bg-primary-600 text-white hover:bg-primary-700 rounded-xl font-bold transition-colors flex items-center justify-center gap-2">
                <Printer className="w-5 h-5" />
                طباعة الفاتورة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
