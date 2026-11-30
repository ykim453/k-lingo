importScripts('daily-words.js');
self.addEventListener('push', event => {
  const day = event.data?.text();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) return;
  event.waitUntil(self.registration.showNotification('K-Lingo · 오늘의 한국어 단어 5개', {
    body: DailyWords.forDay(day).map(card => card[0]).join(' · '),
    tag: 'klingo-daily-'+day, data: {day}
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL('./#daily',self.registration.scope).href;
    const tabs = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const tab = tabs.find(item => new URL(item.url).origin === self.location.origin);
    if (tab) { await tab.navigate(url); await tab.focus(); }
    else await self.clients.openWindow(url);
  })());
});
