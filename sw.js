/* Service worker：讓 GitHub Pages 上的版本可以安裝成 App，並且離線也打得開。

   直接開 index.html（file://）時瀏覽器根本沒有 service worker，main.js 的註冊會先擋掉。

   VERSION 與 ASSETS 由 tools/stamp.py 在每次建置時寫入。版本一變就是一個全新的快取、
   舊的整個刪掉，所以不會發生新舊檔案混用——那正是 2026-11-05 那次 Pages 快取事故的成因，
   這裡用的是同一套內容指紋。

   刻意不呼叫 skipWaiting()：新版本等到所有分頁關掉才接手。頁面跑到一半被換掉快取的話，
   之後才延遲載入的 vendor/pdf.worker.min.js 可能跟 pdf.min.js 不同版。 */
const VERSION = '5bb4f0dd7416';   // stamp
const ASSETS = ["./", "index.html", "css/style.css?v=bbf202c8", "vendor/pdf.min.js?v=a4641a26", "js/core.js?v=627e071e", "js/edit.js?v=ea6534cc", "js/word.js?v=2a81ba8b", "js/fields.js?v=58cc3caa", "js/main.js?v=cc7b98c2", "favicon.ico", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png", "vendor/pdf.worker.min.js", "範例範本.docx"];   // stamp

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 快取優先：整個版本的檔案在 install 時就備齊了，有就直接給；其餘（例如使用者自己選的檔案）走網路
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
