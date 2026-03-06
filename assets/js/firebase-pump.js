// ====================================
// Firebase Pump Control Module
// إدارة المضخة والري
// ====================================

import {
  database,
  ref,
  set,
  update,
  get,
  onValue,
  push,
  runTransaction
} from './firebase-config.js';

import { getCurrentUserId, isUserAuthenticated } from './firebase-auth.js';

// ====================================
// 📍 المسارات المساعدة لـ ESP32
// ====================================
const FARM_ID = "main";

function getPumpRef(userId, plotId) {
  return ref(database, `users/${userId}/farms/${FARM_ID}/plots/${plotId}/pump`);
}

function getPumpEventsRef(userId, plotId) {
  return ref(database, `users/${userId}/farms/${FARM_ID}/plots/${plotId}/events`);
}

function getSensorRef(userId, plotId) {
  return ref(database, `users/${userId}/farms/${FARM_ID}/plots/${plotId}/sensor`);
}

// ====================================
// 💧 تشغيل المضخة
// ====================================

export async function turnOnPump(plotId) {
  console.log('🚀 turnOnPump called with plotId:', plotId);
  try {
    if (!isUserAuthenticated()) {
      throw new Error('المستخدم غير مصادق عليه');
    }

    const userId = getCurrentUserId();
    if (!userId) {
      throw new Error('معرف المستخدم غير متوفر');
    }
    console.log('🔄 turnOnPump: userId =', userId, 'plotId =', plotId);
    const pumpRef = getPumpRef(userId, plotId);

    console.log('🔄 تحديث حالة المضخة إلى on...');
    console.log('📤 جاري إرسال التحديث إلى Firebase...');
    try {
      // استخدام transaction لمنع التعارض مع ESP32
      await runTransaction(pumpRef, (currentData) => {
        if (!currentData) {
          currentData = {};
        }
        console.log('📖 البيانات الحالية في transaction:', currentData);
        // تحديث الحالة إلى on مع الحفاظ على باقي البيانات
        return {
          ...currentData,
          mode: currentData.mode || 'manual',
          status: 'on'
        };
      });
      console.log('✅ تم إرسال التحديث بنجاح');
    } catch (updateError) {
      console.error('❌ خطأ في تحديث Firebase:', updateError.message);
      throw updateError;
    }

    console.log('✓ تم تحديث حالة المضخة إلى on');
    return true;
  } catch (error) {
    console.error('❌ خطأ في تشغيل المضخة:', error.message);
    throw error;
  }
}

// ====================================
// 🛑 إيقاف المضخة
// ====================================

export async function turnOffPump(plotId) {
  console.log('🚀 turnOffPump called with plotId:', plotId);
  try {
    if (!isUserAuthenticated()) {
      throw new Error('المستخدم غير مصادق عليه');
    }

    const userId = getCurrentUserId();
    if (!userId) {
      throw new Error('معرف المستخدم غير متوفر');
    }
    console.log('🔄 turnOffPump: userId =', userId, 'plotId =', plotId);
    const pumpRef = getPumpRef(userId, plotId);

    console.log('🔄 تحديث حالة المضخة إلى off...');
    console.log('📤 جاري إرسال التحديث إلى Firebase...');
    try {
      // استخدام transaction لمنع التعارض مع ESP32
      await runTransaction(pumpRef, (currentData) => {
        if (!currentData) {
          currentData = {};
        }
        console.log('📖 البيانات الحالية في transaction:', currentData);
        // تحديث الحالة إلى off مع الحفاظ على باقي البيانات
        return {
          ...currentData,
          mode: currentData.mode || 'manual',
          status: 'off'
        };
      });
      console.log('✅ تم إرسال التحديث بنجاح');
    } catch (updateError) {
      console.error('❌ خطأ في تحديث Firebase:', updateError.message);
      throw updateError;
    }

    console.log('✓ تم تحديث حالة المضخة إلى off');
    return true;
  } catch (error) {
    console.error('❌ خطأ في إيقاف المضخة:', error.message);
    throw error;
  }
}

// ====================================
// 🔄 الحصول على حالة المضخة
// ====================================

export async function getPumpStatus(plotId) {
  try {
    const userId = getCurrentUserId();
    const pumpRef = getPumpRef(userId, plotId);
    const snapshot = await get(pumpRef);

    if (snapshot.exists()) {
      const data = snapshot.val();
      console.log('📖 قراءة حالة المضخة من Firebase:', data);
      return {
        status: data.status || 'off',
        mode: data.mode || 'manual'
      };
    }
    console.log('📖 لا توجد بيانات حالة المضخة في Firebase');
    return { mode: 'manual', status: 'off' };
  } catch (error) {
    console.error('❌ خطأ في قراءة حالة المضخة:', error.message);
    return { mode: 'manual', status: 'off' };
  }
}

// ====================================
// 📡 الاستماع لحالة المضخة في الوقت الفعلي
// ====================================

export function listenToPumpStatus(plotId, callback) {
  try {
    const userId = getCurrentUserId();
    if (!userId) {
      console.error('❌ معرف المستخدم غير متوفر في listenToPumpStatus');
      return () => { };
    }
    console.log('📡 listenToPumpStatus: userId =', userId, 'plotId =', plotId);
    const pumpRef = getPumpRef(userId, plotId);

    const unsubscribe = onValue(pumpRef, (snapshot) => {
      try {
        console.log('📡 onValue triggered for pump status');
        if (snapshot.exists()) {
          console.log('📡 تحديث حالة المضخة من Firebase:', snapshot.val());
          const data = snapshot.val();
          callback({
            status: data.status || 'off',
            mode: data.mode || 'manual'
          });
        } else {
          console.log('📡 لا توجد بيانات حالة المضخة في Firebase');
          callback({ status: 'off', mode: 'manual' });
        }
      } catch (callbackError) {
        console.error('❌ خطأ في callback للاستماع للمضخة:', callbackError.message);
      }
    });

    return unsubscribe;
  } catch (error) {
    console.error('❌ خطأ في الاستماع للمضخة:', error.message);
    return () => { };
  }
}

// ====================================
// 🔀 تعيين نمط الري (يدوي/تلقائي)
// ====================================

export async function setIrrigationMode(plotId, mode) {
  try {
    if (!isUserAuthenticated()) {
      throw new Error('المستخدم غير مصادق عليه');
    }

    const userId = getCurrentUserId();

    if (!['manual', 'auto'].includes(mode)) {
      throw new Error('النمط يجب أن يكون "manual" أو "auto"');
    }

    const pumpRef = getPumpRef(userId, plotId);

    console.log(`🔄 تعيين نمط الري إلى ${mode}...`);
    try {
      // استخدام transaction لمنع التعارض مع ESP32
      await runTransaction(pumpRef, (currentData) => {
        if (!currentData) {
          currentData = {};
        }
        console.log('📖 البيانات الحالية في transaction:', currentData);
        // تحديث النمط مع الحفاظ على باقي البيانات
        return {
          ...currentData,
          mode: mode,
          status: currentData.status || 'off'
        };
      });
      console.log('✓ تم تعيين نمط الري:', mode);
    } catch (error) {
      console.error('❌ خطأ في تعيين نمط الري:', error.message);
      throw error;
    }
    return true;
  } catch (error) {
    console.error('❌ خطأ في تعيين نمط الري:', error.message);
    throw error;
  }
}

// ====================================
// الاستماع لبيانات الحساسات (ESP32)
// ====================================

export function listenToSensors(plotId, callback) {
  try {
    const userId = getCurrentUserId();
    const sensorRef = getSensorRef(userId, plotId);
    const unsubscribe = onValue(sensorRef, (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.val());
      }
    });
    return unsubscribe;
  } catch (error) {
    console.error('❌ خطأ في متابعة الحساسات:', error.message);
    return () => { };
  }
}

// ====================================
// 📖 الحصول على أحداث المضخة
// ====================================

export async function getPumpEvents(plotId, limitRows = 50) {
  try {
    const userId = getCurrentUserId();
    const eventsRef = getPumpEventsRef(userId, plotId);
    const snapshot = await get(eventsRef);

    if (snapshot.exists()) {
      const events = snapshot.val();
      const eventArray = Object.values(events)
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, limitRows);

      return eventArray;
    }
    return [];
  } catch (error) {
    console.error('❌ خطأ في قراءة أحداث المضخة:', error.message);
    return [];
  }
}

// ====================================
// 📊 إحصائيات المضخة (الاستهلاك المائي)
// ====================================

export async function getPumpStatistics(plotId) {
  try {
    const events = await getPumpEvents(plotId, 1000);

    let totalRunTime = 0;
    let eventCount = 0;
    const today = new Date().toDateString();

    events.forEach((event) => {
      if (event.duration) {
        totalRunTime += event.duration;
        eventCount++;
      }
    });

    const estimatedWaterUsage = totalRunTime * 0.1; // 0.1 لتر/ثانية (قابل للتعديل)

    return {
      totalRunTime,
      eventCount,
      estimatedWaterUsage: estimatedWaterUsage.toFixed(2),
      averageRunTime: eventCount > 0 ? (totalRunTime / eventCount).toFixed(2) : 0
    };
  } catch (error) {
    console.error('❌ خطأ في حساب إحصائيات المضخة:', error.message);
    return {
      totalRunTime: 0,
      eventCount: 0,
      estimatedWaterUsage: '0',
      averageRunTime: 0
    };
  }
}

// ====================================
// 🔔 الاستماع لأحداث المضخة
// ====================================

export function listenToPumpEvents(plotId, callback) {
  try {
    if (!isUserAuthenticated()) {
      throw new Error('المستخدم غير مصادق عليه');
    }

    const userId = getCurrentUserId();
    const eventsRef = getPumpEventsRef(userId, plotId);

    const unsubscribe = onValue(eventsRef, (snapshot) => {
      if (snapshot.exists()) {
        const events = Object.values(snapshot.val())
          .sort((a, b) => b.timestamp - a.timestamp);
        console.log('📡 تحديث أحداث المضخة:', plotId);
        callback(events);
      } else {
        callback([]);
      }
    });

    return unsubscribe;
  } catch (error) {
    console.error('❌ خطأ في الاستماع لأحداث المضخة:', error.message);
    return () => { };
  }
}

console.log('✓ Firebase Pump Module Loaded');
