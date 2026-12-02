// 读书小程序 付费内容解锁 v1
// 目标：会员过期后仍能听完整版（完整音频 audioUrl 已无鉴权暴露）
// 覆盖两个接口（响应均为明文 JSON，无需 base64）：
//   1. /resource-orchestration-system/miniapp/book/v101/content  -> 解锁书籍内容
//   2. /user-orchestration/miniapp/user/v100/userInfo            -> 伪装正式会员

const FAR_FUTURE = 4102415999000; // 2099-12-31 毫秒时间戳

let url = $request.url;
let body = $response.body;

if (!body) {
  console.log('[wx-unlock] body 为空');
  $done({});
}

try {
  let obj = JSON.parse(body);

  // ===== 接口 1：书籍内容 content =====
  if (url.indexOf('/miniapp/book/v101/content') !== -1) {
    console.log('[wx-unlock] 命中 content 接口');
    let d = obj.data;
    if (d) {
      // 顶层权益字段 -> 正式会员
      d.free = true;
      d.trial = false;
      d.label = 0;
      d.rightType = 1;
      d.memberOnly = false;
      d.hasBought = true;
      d.unlockedText = '已解锁完整版';
      if (d.rightEndTime !== undefined) { d.rightEndTime = FAR_FUTURE; }

      // audioInfo：试听时长拉满到完整时长（播放器据此决定播多久）
      if (d.audioInfo) {
        let ai = d.audioInfo;
        // 关键：把试听 URL 也指向完整版 URL，双保险
        if (ai.audioUrl && ai.trialAudioUrl) {
          ai.trialAudioUrl = ai.audioUrl;
        }
        ai.trialDuration = ai.duration || ai.trialDuration;
        ai.trialCompletedText = '';
        ai.trialCompletedButtonText = '';
      }
      // videoInfo 同理
      if (d.videoInfo) {
        let vi = d.videoInfo;
        vi.trialDuration = vi.duration || vi.trialDuration;
        vi.trialCompletedText = '';
        vi.trialCompletedButtonText = '';
      }
    }
  }
  // ===== 接口 2：用户权益 userInfo =====
  else if (url.indexOf('/miniapp/user/v100/userInfo') !== -1) {
    console.log('[wx-unlock] 命中 userInfo 接口');
    let d = obj.data;
    if (d) {
      d.hasVip = true;
      d.hasTrail = false;
      d.userRoleCode = 11;        // 11 = 正式会员
      d.rightsEndTime = FAR_FUTURE; // 会员到 2099 年
    }
  }

  console.log('[wx-unlock] 改写完成');
  $done({ body: JSON.stringify(obj) });
} catch (e) {
  console.log('[wx-unlock] 异常: ' + e);
  $done({});
}
