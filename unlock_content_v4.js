// 读书 App 付费内容解锁 —— v4 全字段版
// 同时覆盖 content 和 content/part 两个接口，改写全部权益字段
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
let jsonStr = toJsonStr(body);
if (!jsonStr) { console.log('[unlock] 无法解析body'); $done({}); }

try {
  let obj = JSON.parse(jsonStr);
  let d = obj.data;
  if (!d) { console.log('[unlock] 无data'); $done({}); }

  // === 1. 音频/视频解锁 ===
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

  // === 2. 顶层权益字段（关键）===
  d.free = true;                 // 免费
  d.trial = false;               // 非试听
  d.label = 0;                   // 去掉付费角标
  d.disabled = false;            // 可播放
  d.hasBought = true;            // 已购买
  d.rightType = 1;               // 权益类型改为「正式」 (原 0)
  d.listenMinute = 0;            // 试听分钟归零
  d.memberOnly = false;          // 非会员专属限制
  d.unlockedText = '已解锁完整版';
  if (d.rightEndTime !== undefined) { d.rightEndTime = FAR_FUTURE; }

  // === 3. vipSubscription 订阅状态 ===
  if (d.vipSubscription && typeof d.vipSubscription === 'object') {
    d.vipSubscription.userStatus = 11;      // 正式会员状态
    d.vipSubscription.statusDesc = '已开通';
    d.vipSubscription.dateDesc = '2099-12-31到期';
  }

  function b64encode(s) { return btoa(unescape(encodeURIComponent(s))); }
  console.log('[unlock] 改写成功');
  $done({ body: b64encode(JSON.stringify(obj)) });
} catch (e) {
  console.log('[unlock] 异常: ' + e);
  $done({});
}
