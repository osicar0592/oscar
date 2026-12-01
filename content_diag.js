// 专门针对 content/part 的诊断脚本：触发即弹通知，并打印完整 URL
const url = $request.url || '';
$notification.post('读书-内容接口诊断', 'content/part 已触发', 'URL: ' + url);
console.log('[CONTENT-DIAG] 触发 URL=' + url);

const FAR_FUTURE = 4102415999000;
function decodeBody(body){ try{return atob(body.trim());}catch(_){return atob(unescape(encodeURIComponent(body.trim())));} }
function encodeBody(s){ return btoa(unescape(encodeURIComponent(s))); }

let body = $response.body;
if(!body){ console.log('[CONTENT-DIAG] body 为空'); $done({}); }

try {
  let obj = JSON.parse(decodeBody(body));
  let d = obj.data;
  if(d.audioInfo){
    d.audioInfo.bookUnlocked = true;
    d.audioInfo.unlockChanceCount = 999;
    d.audioInfo.trialDuration = d.audioInfo.duration || d.audioInfo.trialDuration;
    d.audioInfo.trialCompletedText = '';
    d.audioInfo.trialCompletedButtonText = '';
  }
  if(d.videoInfo){
    d.videoInfo.trialDuration = d.videoInfo.duration || d.videoInfo.trialDuration;
    d.videoInfo.trialCompletedText = '';
    d.videoInfo.trialCompletedButtonText = '';
  }
  d.free = true;
  d.trial = false;
  d.label = 0;
  d.disabled = false;
  d.hasBought = true;
  d.unlockedText = '已解锁完整版';
  if(d.rightEndTime !== undefined){ d.rightEndTime = FAR_FUTURE; }

  console.log('[CONTENT-DIAG] 改写成功，bookUnlocked 已置 true');
  $done({ body: encodeBody(JSON.stringify(obj)) });
} catch(e) {
  console.log('[CONTENT-DIAG] 异常: ' + e);
  $done({});
}
