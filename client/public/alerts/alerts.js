(() => {
  const $ = id => document.getElementById(id);
  const cfg = window.MARSA_ALERTS || {};
  const preview = ['localhost','127.0.0.1','[::1]'].includes(location.hostname)
    || location.protocol === 'file:';
  const configured = location.protocol === 'https:' && location.origin === cfg.origin &&
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(cfg.appId);
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  let ar = new URLSearchParams(location.search).get('lang') === 'ar';
  const t = (en,arabic) => ar ? arabic : en;
  const key = 'marsa:offers:v1:' + (preview ? 'demo' : cfg.appId);
  function remember(value) {
    try { if(value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch {}
  }
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  let sdk, busy = false, failed = false, stopped = false;
  let enabled = preview && saved === 'on';
  let ready = false;
  const unsupported = !('Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window);
  function render() {
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    $('lang').textContent = t('العربية','English');
    $('preview').hidden = !preview;
    $('preview').textContent = t('Local preview · No notifications will be sent','معاينة محلية · لن تُرسل أي تنبيهات');
    $('title').textContent = t('Offers & festive gifts','عروض وهدايا المناسبات');
    $('description').textContent = t('Receive MARSA SELECT promotional notifications on this browser for price drops, Ramadan collections and Eid gifts. No purchase required.',
      'تلقَّ تنبيهات مرسى سيليكت الترويجية عبر هذا المتصفح عن التخفيضات وتشكيلات رمضان وهدايا العيد. لا يلزم الشراء.');
    $('note').textContent = t('By continuing, you agree to OneSignal processing this browser’s subscription, device information and language for these alerts. Turn them off here anytime.',
      'بالمتابعة، توافق على معالجة OneSignal لبيانات اشتراك المتصفح والجهاز واللغة لإرسال هذه التنبيهات. يمكنك إيقافها هنا في أي وقت.');
    $('privacy').textContent = t('Privacy policy','سياسة الخصوصية');
    $('contact').textContent = t('Contact us','تواصل معنا');
    $('home').textContent = t('Back to store','العودة للمتجر');
    let message = enabled ? t('Offer alerts are on for this browser.','تنبيهات العروض مفعّلة في هذا المتصفح.')
      : stopped ? t('Offer alerts are off.','تم إيقاف تنبيهات العروض.') : '';
    let label = enabled ? t('Turn off offer alerts','إيقاف تنبيهات العروض')
      : ready ? t('Allow promotional notifications','السماح بالتنبيهات الترويجية')
      : t('I agree · Continue','أوافق وأتابع');
    let disabled = busy;
    if (busy) label = t('Please wait…','يرجى الانتظار…');
    else if (!preview && !configured) {
      disabled = true;
      label = t('Coming soon','قريباً');
      message = t('Subscriptions are not open yet.','الاشتراك غير متاح حالياً.');
    } else if (!preview && ios && !installed) {
      disabled = true;
      label = t('Open from Home Screen','افتح من الشاشة الرئيسية');
      message = t('On iOS 16.4 or later, tap Share, then Add to Home Screen. Open the store icon and choose Manage offer alerts in the footer.',
        'على iOS 16.4 أو أحدث، اختر مشاركة ثم إضافة إلى الشاشة الرئيسية. افتح أيقونة المتجر واختر إدارة تنبيهات العروض أسفل الصفحة.');
    } else if (!preview && unsupported) {
      disabled = true;
      label = t('Browser not supported','المتصفح غير مدعوم');
      message = t('Try a browser that supports web notifications.','جرّب متصفحاً يدعم تنبيهات الويب.');
    } else if (!preview && !enabled && Notification.permission === 'denied') {
      disabled = true;
      label = t('Notifications blocked','التنبيهات محظورة');
      message = t('You can change this site’s permission in browser settings.','يمكنك تغيير إذن هذا الموقع من إعدادات المتصفح.');
    } else if (failed) {
      message = t('Could not verify your preference. Retry or block notifications in site settings.','تعذر تأكيد اختيارك. أعد المحاولة أو احظر التنبيهات في إعدادات الموقع.');
    }
    $('status').textContent = message;
    $('action').textContent = label;
    $('action').disabled = disabled;
  }
  function sync() {
    enabled = !!sdk.User.PushSubscription.optedIn;
    if (enabled) remember('on');
    render();
  }
  async function connect() {
    busy = true;
    failed = false;
    render();
    try {
      if (!preview && !sdk) {
        const service = await new Promise((resolve,reject) => {
          const timer = setTimeout(()=>reject(Error('SDK timeout')),15000);
          window.OneSignalDeferred = window.OneSignalDeferred || [];
          window.OneSignalDeferred.push(os => { clearTimeout(timer); resolve(os); });
          const script = document.createElement('script');
          script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
          script.onerror = () => { clearTimeout(timer); reject(Error('SDK unavailable')); };
          document.head.append(script);
        });
        await service.init({
          appId:cfg.appId, autoResubscribe:false, notifyButton:{enable:false},
          serviceWorkerPath:'push/onesignal/OneSignalSDKWorker.js',
          serviceWorkerParam:{scope:'/push/onesignal/'}
        });
        sdk = service;
        sdk.User.PushSubscription.addEventListener('change',sync);
        sync();
      }
      ready = true;
    } catch { failed = true; }
    finally { busy=false; render(); }
  }
  $('lang').onclick = () => { ar=!ar; render(); };
  $('action').onclick = async () => {
    if (busy || $('action').disabled) return;
    if (!ready && !enabled) return connect();
    const turnOff = enabled;
    busy=true; failed=false; stopped=false;
    render();
    try {
      if (preview) enabled = !turnOff;
      else {
        const sub = sdk.User.PushSubscription;
        if (turnOff) await sub.optOut();
        else {
          await sub.optIn();
          if (sub.optedIn) await sdk.User.setLanguage(ar?'ar':'en');
        }
        enabled = !!sub.optedIn;
      }
      if (turnOff && !enabled) { remember(null); stopped=true; }
      else if (enabled && !turnOff) remember('on');
      else failed=true;
    } catch { failed=true; }
    finally { busy=false; render(); }
  };
  render();
  // Only reconnect automatically on a browser that previously opted in.
  if (!preview && configured && saved==='on' && !unsupported && (!ios || installed)) connect();
})();
