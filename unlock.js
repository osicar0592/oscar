// 读书 App —— 付费内容解锁脚本（仅 content/part 接口）
// 触发接口: POST /resource-orchestration-system/book/v101/content/part
// 作用: 将响应中的「试听/付费未解锁」字段改写为「已解锁」，使客户端播放完整版音频/视频。

const url = $request.url;
console.log(`[dushu-unlock] 命中接口: ${url}`);

let body = $response.body;
if (!body) {
  console.log('[dushu-unlock] 响应体为空，跳过');
  $done({});
}

try {
  // 1. 该接口响应体是 Base64（响应头 reqentryption: BASE64）
  //    先按标准 Base64 解码；若失败则按 UTF-8 转义后再解码（兼容含中文的 Base64）
  let jsonStr;
  try {
    jsonStr = atob(body.trim());
  } catch (_) {
    // 含非 ASCII 的场景：先把 body 当 UTF-8 字符串转义
    const utf8Bytes = unescape(encodeURIComponent(body.trim()));
    jsonStr = atob(utf8Bytes);
  }

  let obj = JSON.parse(jsonStr);

  if (obj && obj.data) {
    const data = obj.data;

    // 音频解锁字段
    if (data.audioInfo) {
      const a = data.audioInfo;
      if (a.bookUnlocked === false) {
        console.log('[dushu-unlock] audioInfo.bookUnlocked: false -> true');
      }
      a.bookUnlocked = true;        // 关键：标记已解锁
      a.unlockChanceCount = 999;    // 剩余解锁次数
      a.trialDuration = a.duration || a.trialDuration;  // 试听时长拉满到完整时长
      a.trialHeadTime = 0;
      a.trialTailTime = 0;
      a.trialCompletedText = '';
      a.trialCompletedButtonText = '';
    }

    // 视频解锁字段
    if (data.videoInfo) {
      const v = data.videoInfo;
      v.trialDuration = v.duration || v.trialDuration;
      v.trialHeadTime = 0;
      v.trialTailTime = 0;
      v.trialCompletedText = '';
      v.trialCompletedButtonText = '';
    }

    // 顶层解锁状态字段
    if (data.free === false) {
      console.log('[dushu-unlock] data.free: false -> true');
    }
    data.free = true;              // 标记免费
    data.trial = false;            // 非试听
    data.label = 0;                // 去掉付费角标
    data.disabled = false;         // 确保可播放
    data.hasBought = true;         // 已购买
    data.unlockedText = '已解锁完整版';

    // 延长权益截止时间（毫秒时间戳，设为 10 年后）
    if (data.rightEndTime !== undefined) {
      data.rightEndTime = Date.now() + 10 * 365 * 24 * 3600 * 1000;
    }
  }

  // 2. 重新编码为 Base64 返回
  const newJsonStr = JSON.stringify(obj);
  const newBody = btoa(unescape(encodeURIComponent(newJsonStr)));

  console.log('[dushu-unlock] 改写完成');
  $done({ body: newBody });
} catch (e) {
  console.log(`[dushu-unlock] 处理异常: ${e}`);
  $done({});
}
