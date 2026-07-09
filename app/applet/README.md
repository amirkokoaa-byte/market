# نظام إدارة السوبر ماركت الذكي

هذا المشروع عبارة عن نظام متكامل لإدارة السوبر ماركت مبني باستخدام تقنيات الويب الحديثة (React + TypeScript + Tailwind CSS).

## متطلبات تشغيل المشروع
لتشغيل المشروع محلياً، يجب أن يكون لديك:
- **Node.js** إصدار 18 أو أحدث.
- **npm** أو **yarn** كمدير للحزم.

## خطوات الإعداد والتشغيل
1. **تثبيت الحزم (Dependencies):**
   ```bash
   npm install
   ```

2. **تشغيل نسخة التطوير (Development Server):**
   ```bash
   npm run dev
   ```
   سيتم تشغيل السيرفر المحلي عادة على الرابط `http://localhost:3000`.

3. **بناء نسخة الإنتاج (Production Build):**
   ```bash
   npm run build
   ```
   سيتم تجميع الملفات وتجهيزها في مجلد `dist/` لرفعها على أي استضافة تدعم المواقع الثابتة (Static Hosting).

## إعداد قاعدة البيانات (Firebase Realtime Database)
النظام يدعم المزامنة السحابية عبر Firebase.
1. قم بإنشاء مشروع جديد على [Firebase Console](https://console.firebase.google.com/).
2. أضف تطبيق ويب (Web App) جديد.
3. قم بإنشاء Realtime Database وتأكد من ضبط القواعد (Rules) لتسمح بالقراءة والكتابة للمصادق عليهم (أو مفتوحة للاختبار فقط):
   ```json
   {
     "rules": {
       ".read": "true",
       ".write": "true"
     }
   }
   ```
4. انسخ إعدادات الـ Config الخاصة بـ Firebase والصقها في ملف `.env.example` أو مباشرة في الإعدادات داخل الكود حسب التهيئة، أو قم بإنشاء ملف `.env` وإضافة:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_DATABASE_URL=https://your_project-default-rtdb.firebaseio.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

## حساب المشرف الافتراضي (Default Admin Credentials)
عند تشغيل النظام لأول مرة، يمكنك تسجيل الدخول باستخدام الحساب الافتراضي التالي المدمج في النظام (لإعداد وتهيئة النظام):
- **رمز المرور / PIN Code:** `0000`

> **ملاحظة هامة:** يُرجى تغيير رمز مرور الإعدادات الافتراضي وإضافة حسابات فعلية للموظفين والمديرين من قسم "إعدادات الموظفين" فور الدخول لضمان أمان النظام.

## الهيكل العام وأهم الميزات
- **الكاشير (POS):** واجهة سريعة للبيع مع دعم الباركود وحساب الضرائب والخصومات ونقاط الولاء.
- **إدارة المخزون:** الجرد، تسجيل النواقص والتوالف، متابعة صلاحيات المنتجات والكميات.
- **إدارة الموظفين (HR):** الورديات، الرواتب والخصومات والمكافآت، تسجيل الحضور والانصراف.
- **العملاء والموردون:** إدارة الديون، وحسابات الآجل، ونظام نقاط الولاء للعملاء.
- **التقارير:** تقارير يومية وشهرية دقيقة لحساب الأرباح، المصروفات، والعجز أو الزيادة في ورديات الكاشير.
