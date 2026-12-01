// 终极诊断：匹配所有 dushu365 请求，弹通知并记录 URL 到本地存储
const url = $request.url || '';
// 只弹 content/part 和 profile 相关的，避免刷屏
if (url.indexOf('content/part') !== -1 || url.indexOf('profile') !== -1 || url.indexOf('book') !== -1) {
  $notification.post('读书-捕获请求', 'URL', url);
}
console.log('[DIAG-ALL] URL=' + url);

// 记录所有 URL 到持久化存储，方便排查
try {
  let log = $persistentStore.read('diag_urls') || '';
  log += url + '\n';
  $persistentStore.write(log, 'diag_urls');
} catch(e) {}

// 如果匹配到 content/part，尝试解锁
if (url.indexOf('content/part') !== -1) {
  const FAR_FUTURE = 4102415999000;
  function decodeBody(body){ try{return atob(body.trim());}catch(_){return atob(unescape(encodeURIComponent(body.trim())));} }
  function encodeBody(s){ return btoa(unescape(encodeURIComponent(s))); }
  let body = $response.body;
  if(body){
    try {
      let obj = JSON.parse(decodeBody(body));
      let d = obj.data;
      if(d.audioInfo){ d.audioInfo.bookUnlocked = true; d.audioInfo.unlockChanceCount = 999; d.audioInfo.trialDuration = d.audioInfo.duration || d.audioInfo.trialDuration; }
      if(d.videoInfo){ d.videoInfo.trialDuration = d.videoInfo.duration || d.videoInfo.trialDuration; }
      d.free = true; d.trial = false; d.label = 0; d.disabled = false; d.hasBought = true;
      if(d.rightEndTime !== undefined){ d.rightEndTime = FAR_FUTURE; }
      $notification.post('读书-已解锁', 'content/part 改写成功', '');
      $done({ body: encodeBody(JSON.stringify(obj)) });
      return;
    } catch(e) { console.log('[DIAG-ALL] content/part 异常: ' + e); }
  }
}
$done({});
