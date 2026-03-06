// Firebase Pump Test Script
// اختبار كتابة حالة المضخة في Firebase

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import { getDatabase, ref, set, get } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-database.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyB4_JgS0_Jkf63GSB0-IhCvG0h8OEufqcg",
  authDomain: "smartfarm-a185e.firebaseapp.com",
  databaseURL: "https://smartfarm-a185e-default-rtdb.firebaseio.com",
  projectId: "smartfarm-a185e",
  storageBucket: "smartfarm-a185e.firebasestorage.app",
  messagingSenderId: "425782465912",
  appId: "1:425782465912:web:84c86f67c333438c0f248d",
  measurementId: "G-N2GDCZPLNQ"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const auth = getAuth(app);

async function testFirebaseWrite() {
  try {
    console.log('🔄 محاولة تسجيل الدخول...');

    // تسجيل الدخول (استبدل بالبيانات الصحيحة)
    const userCredential = await signInWithEmailAndPassword(auth, 'test@example.com', 'password123');
    console.log('✅ تم تسجيل الدخول:', userCredential.user.uid);

    console.log('🔄 محاولة الكتابة في Firebase...');

    // محاولة كتابة في pumps/farm_001/pump_001/status
    const pumpStatusRef = ref(database, 'pumps/farm_001/pump_001/status');
    await set(pumpStatusRef, {
      state: 'on',
      mode: 'manual',
      lastUpdated: Date.now()
    });

    console.log('✅ تم الكتابة بنجاح في Firebase');

    // قراءة للتحقق
    const snapshot = await get(pumpStatusRef);
    if (snapshot.exists()) {
      console.log('📖 البيانات المقروءة:', snapshot.val());
    } else {
      console.log('❌ لا توجد بيانات');
    }

  } catch (error) {
    console.error('❌ خطأ:', error.code, error.message);
  }
}

// تشغيل الاختبار
testFirebaseWrite();