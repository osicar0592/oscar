// 读书 App 付费内容解锁（content/part）—— v3 稳健版
// 覆盖多种 body 形态 + 带调试日志
const FAR_FUTURE = 4102415999000;

function toJsonStr(body) {
  if (body == null) return null;

  // 二进制 -> 字符串
  if (typeof body === 'object' && !(body instanceof String)) {
    try {
      const u8 = new Uint8Array(body);
      let s = '';
      for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
      body = s;
    } catch (e) {}
  }

  let s = String(body).trim();

  // 1) 直接就是 JSON
  if (s.startsWith('{')) return s;

  // 2) 标准 Base64
  try {
    let dec = atob(s);
    if (dec.trim().startsWith('{')) return dec.trim();
  } catch (e) {}

  // 3) 含中文的 Base64
  try {
    let dec = atob(unescape(encodeURIComponent(s)));
    if (dec.trim().startsWith('{')) return dec.trim();
  } catch (e) {}

  // 4) 被引号包裹
  try {
    let j = JSON.parse(s);
    if (typeof j === 'string' && j.trim().startsWith('{')) return j.trim();
  } catch (e) {}

  return null;
}

let body = $response.body;
console.log('[unlock] 进入脚本, body类型=' + typeof body);

let jsonStr = toJsonStr(body);

if (!jsonStr) {
  let preview = '';
  try { preview = String(body).substring(0, 120); } catch (e) {}
  console.log('[unlock] 无法解析 body, 前120字符=' + preview);
  $done({});
}

try {
  let obj = JSON.parse(jsonStr);
  let d = obj.data;
  if (!d) {
    console.log('[unlock] 无 data 字段');
    $done({});
  }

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

  function b64encode(s) { return btoa(unescape(encodeURIComponent(s))); }
  console.log('[unlock] 改写成功, bookUnlocked 已置 true');
  $done({ body: b64encode(JSON.stringify(obj)) });
} catch (e) {
  console.log('[unlock] 异常: ' + e);
  $done({});
}
