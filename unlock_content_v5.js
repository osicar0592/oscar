// 读书 App 付费内容解锁 —— v5 详细日志版
const FAR_FUTURE = 4102415999000;

function toJsonStr(body) {
  if (body == null) return null;
  if (typeof body === 'object' && !(body instanceof String)) {
    try {
      const u8 = new Uint8Array(body);
      let s = '';
      for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
      body = s;
    } catch (e) {}
  }
  let s = String(body).trim();
  if (s.startsWith('{')) return s;
  try { let dec = atob(s); if (dec.trim().startsWith('{')) return dec.trim(); } catch (e) {}
  try { let dec = atob(unescape(encodeURIComponent(s))); if (dec.trim().startsWith('{')) return dec.trim(); } catch (e) {}
  try { let j = JSON.parse(s); if (typeof j === 'string' && j.trim().startsWith('{')) return j.trim(); } catch (e) {}
  return null;
}

let body = $response.body;
let url = $request.url;
console.log('[unlock] URL=' + url);
console.log('[unlock] body类型=' + typeof body);

let jsonStr = toJsonStr(body);
if (!jsonStr) {
  console.log('[unlock] 无法解析body, 原始前200字符=' + String(body).substring(0, 200));
  $done({});
}

try {
  let obj = JSON.parse(jsonStr);
  let d = obj.data;
  if (!d) { console.log('[unlock] 无data字段'); $done({}); }

  // 记录改写前的值
  console.log('[unlock] 改前 bookUnlocked=' + (d.audioInfo ? d.audioInfo.bookUnlocked : 'N/A'));
  console.log('[unlock] 改前 rightType=' + d.rightType + ' label=' + d.label + ' free=' + d.free + ' memberOnly=' + d.memberOnly);

  if (d.audioInfo) {
    d.audioInfo.bookUnlocked = true;
    d.audioInfo.unlockChanceCount = 999;
    d.audioInfo.trialDuration = d.audioInfo.duration || d.audioInfo.trialDuration;
    d.audioInfo.trialHeadTime = 0;
    d.audioInfo.trialTailTime = 0;
    d.audioInfo.trialCompletedText = '';
    d.audioInfo.trialCompletedButtonText = '';
  }
  if (d.videoInfo) {
    d.videoInfo.trialDuration = d.videoInfo.duration || d.videoInfo.trialDuration;
    d.videoInfo.trialHeadTime = 0;
    d.videoInfo.trialTailTime = 0;
    d.videoInfo.trialCompletedText = '';
    d.videoInfo.trialCompletedButtonText = '';
  }

  d.free = true;
  d.trial = false;
  d.label = 0;
  d.disabled = false;
  d.hasBought = true;
  d.rightType = 1;
  d.listenMinute = 0;
  d.memberOnly = false;
  d.unlockedText = '已解锁完整版';
  if (d.rightEndTime !== undefined) { d.rightEndTime = FAR_FUTURE; }
  if (d.vipSubscription && typeof d.vipSubscription === 'object') {
    d.vipSubscription.userStatus = 11;
    d.vipSubscription.statusDesc = '已开通';
    d.vipSubscription.dateDesc = '2099-12-31到期';
  }

  console.log('[unlock] 改后 bookUnlocked=' + d.audioInfo.bookUnlocked + ' rightType=' + d.rightType + ' label=' + d.label + ' free=' + d.free + ' memberOnly=' + d.memberOnly);

  function b64encode(s) { return btoa(unescape(encodeURIComponent(s))); }
  $done({ body: b64encode(JSON.stringify(obj)) });
} catch (e) {
  console.log('[unlock] 异常: ' + e + ' | jsonStr前100=' + jsonStr.substring(0, 100));
  $done({});
}
