// 读书 App 付费内容解锁（仅 content/part）
// 简洁版：不做任何通知、不存储，只改字段
const FAR_FUTURE = 4102415999000;

function b64decode(s){ try{ return atob(s); } catch(e){ return atob(unescape(encodeURIComponent(s))); } }
function b64encode(s){ return btoa(unescape(encodeURIComponent(s))); }

let body = $response.body;
if (!body) { $done({}); }

try {
  let obj = JSON.parse(b64decode(body));
  let d = obj.data;
  if (!d) { $done({}); }

  if (d.audioInfo) {
    d.audioInfo.bookUnlocked = true;
    d.audioInfo.unlockChanceCount = 999;
    d.audioInfo.trialDuration = d.audioInfo.duration || d.audioInfo.trialDuration;
    d.audioInfo.trialCompletedText = '';
    d.audioInfo.trialCompletedButtonText = '';
  }
  if (d.videoInfo) {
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
  if (d.rightEndTime !== undefined) { d.rightEndTime = FAR_FUTURE; }

  $done({ body: b64encode(JSON.stringify(obj)) });
} catch (e) {
  $done({});
}
