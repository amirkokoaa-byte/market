import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Printer, Search, Tag } from 'lucide-react';
import { Product } from '../types';

export const BarcodePrinter = () => {
  const { products, config } = useDatabase();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.barcode.includes(searchTerm)
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 hide-on-print">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">طباعة ملصقات الرفوف</h2>
          <p className="text-slate-500 mt-1">اختر منتجاً لطباعة ملصق تسعير وباركود له لوضعه على الرف</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 h-[600px] flex flex-col">
          <div className="relative mb-4">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="ابحث برقم الباركود أو اسم المنتج..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-4 focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
          
          <div className="overflow-y-auto flex-1 space-y-2 pr-1">
            {filteredProducts.length === 0 ? (
              <p className="text-center text-slate-400 py-8 text-sm">لا توجد منتجات مطابقة</p>
            ) : (
              filteredProducts.map(product => (
                <button
                  key={product.id}
                  onClick={() => setSelectedProduct(product)}
                  className={`w-full text-right p-3 rounded-xl border transition-all ${
                    selectedProduct?.id === product.id 
                      ? 'border-primary-500 bg-primary-50' 
                      : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-slate-900">{product.name}</div>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-xs text-slate-500 font-mono">{product.barcode}</span>
                    <span className="text-sm font-bold text-primary-600">{product.salePrice.toLocaleString()} ج.م</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="md:col-span-2 bg-slate-100 rounded-2xl border border-slate-200 shadow-inner p-8 flex flex-col items-center justify-center">
          {!selectedProduct ? (
            <div className="text-center text-slate-400">
              <Tag className="w-16 h-16 mx-auto text-slate-300 mb-4" />
              <p>اختر منتجاً من القائمة لمعاينة الملصق</p>
            </div>
          ) : (
            <div className="w-full max-w-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-slate-700">معاينة الملصق</h3>
                <button 
                  onClick={handlePrint}
                  className="bg-primary-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-primary-700 transition-colors flex items-center gap-2 shadow-sm"
                >
                  <Printer className="w-4 h-4" />
                  طباعة
                </button>
              </div>

              {/* The actual label to be printed */}
              <div className="bg-white border-2 border-dashed border-slate-300 p-8 flex justify-center items-center rounded-xl">
                <div className="print-label bg-white text-black p-4 border border-black w-64 text-center">
                  <div className="font-bold text-lg leading-tight mb-2 truncate px-1">{selectedProduct.name}</div>
                  <div className="text-4xl font-black mb-2">{selectedProduct.salePrice.toLocaleString()} <span className="text-lg">ج.م</span></div>
                  
                  {/* Fake barcode visualization */}
                  <div className="flex flex-col items-center justify-center mt-3">
                    <div className="flex gap-[2px] h-12 w-full justify-center px-4">
                      {selectedProduct.barcode.split('').map((char, i) => (
                        <div key={i} className={`bg-black h-full ${parseInt(char, 10) % 2 === 0 ? 'w-1' : 'w-2'}`}></div>
                      ))}
                      <div className="bg-black h-full w-1"></div>
                      <div className="bg-black h-full w-2"></div>
                      <div className="bg-black h-full w-1"></div>
                    </div>
                    <div className="text-xs font-mono mt-1 tracking-[0.2em]">{selectedProduct.barcode}</div>
                  </div>
                  <div className="text-[10px] text-gray-500 mt-2">{config.appName}</div>
                </div>
              </div>
              <p className="text-center text-xs text-slate-500 mt-4">
                سيتم طباعة محتوى الملصق فقط. تأكد من تفعيل خيار طباعة الخلفيات في إعدادات الطابعة إذا لزم الأمر.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
