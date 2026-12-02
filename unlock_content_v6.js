// 读书 App 付费内容解锁 —— v6（内置 base64，不依赖 atob/btoa）
const FAR_FUTURE = 4102415999000;

// ===== 自实现 Base64 编解码（Loon 环境无 atob/btoa）=====
const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function b64Decode(input) {
  let str = String(input).replace(/[\s=]+$/, '');
  let output = '';
  let buffer = 0, bits = 0;
  for (let i = 0; i < str.length; i++) {
    const c = str.charAt(i);
    const idx = B64_CHARS.indexOf(c);
    if (idx === -1) continue;
    buffer = (buffer << 6) | idx;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output += String.fromCharCode((buffer >> bits) & 0xff);
    }
  }
  // 处理 UTF-8 字节 -> 字符串（中文等）
  return decodeURIComponent(escape(output));
}

function b64Encode(input) {
  const str = unescape(encodeURIComponent(String(input)));
  let output = '';
  let buffer = 0, bits = 0;
  for (let i = 0; i < str.length; i++) {
    buffer = (buffer << 8) | str.charCodeAt(i);
    bits += 8;
    while (bits >= 6) {
      bits -= 6;
      output += B64_CHARS[(buffer >> bits) & 0x3f];
    }
  }
  if (bits > 0) {
    output += B64_CHARS[(buffer << (6 - bits)) & 0x3f];
  }
  while (output.length % 4) output += '=';
  return output;
}

// ===== 解析 body 为 JSON 字符串 =====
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
  try { let dec = b64Decode(s); if (dec.trim().startsWith('{')) return dec.trim(); } catch (e) {}
  try { let j = JSON.parse(s); if (typeof j === 'string' && j.trim().startsWith('{')) return j.trim(); } catch (e) {}
  return null;
}

let body = $response.body;
let url = $request.url;
console.log('[unlock] URL=' + url);
console.log('[unlock] body类型=' + typeof body);

let jsonStr = toJsonStr(body);
if (!jsonStr) {
  console.log('[unlock] 无法解析body, 原始前200=' + String(body).substring(0, 200));
  $done({});
}

try {
  let obj = JSON.parse(jsonStr);
  let d = obj.data;
  if (!d) { console.log('[unlock] 无data'); $done({}); }

  console.log('[unlock] 改前 bookUnlocked=' + (d.audioInfo ? d.audioInfo.bookUnlocked : 'N/A') + ' rightType=' + d.rightType + ' label=' + d.label + ' free=' + d.free);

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

  console.log('[unlock] 改后 bookUnlocked=' + d.audioInfo.bookUnlocked + ' rightType=' + d.rightType + ' label=' + d.label + ' free=' + d.free);

  $done({ body: b64Encode(JSON.stringify(obj)) });
} catch (e) {
  console.log('[unlock] 异常: ' + e);
  $done({});
}
