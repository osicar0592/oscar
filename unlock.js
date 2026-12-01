// 读书 App —— 付费内容解锁 + 会员伪装脚本
// 覆盖两个接口：
//   1. /resource-orchestration-system/book/v101/content/part  -> 解锁付费内容
//   2. /fs-member/user/profile/v100/detail                    -> 伪装已登录会员(oscar, 会员到2099年)
// 响应体均为 Base64（响应头 reqentryption: BASE64）

const url = $request.url;
const FAR_FUTURE = 4102415999000; // 2099-12-31 23:59:59 毫秒时间戳

function decodeBody(body) {
  // 该接口响应体是 Base64；先标准解码，失败则按 UTF-8 转义后再解码（兼容中文）
  try {
    return atob(body.trim());
  } catch (_) {
    return atob(unescape(encodeURIComponent(body.trim())));
  }
}

function encodeBody(jsonStr) {
  return btoa(unescape(encodeURIComponent(jsonStr)));
}

let body = $response.body;
if (!body) {
  console.log('[dushu-unlock] 响应体为空，跳过');
  $done({});
}

try {
  let jsonStr = decodeBody(body);
  let obj = JSON.parse(jsonStr);

  // ============ 接口 1：content/part 解锁付费内容 ============
  if (url.indexOf('/book/v101/content/part') !== -1) {
    console.log('[dushu-unlock] 命中 content/part，改写解锁字段');
    if (obj && obj.data) {
      const data = obj.data;
      if (data.audioInfo) {
        const a = data.audioInfo;
        a.bookUnlocked = true;       // 关键：标记已解锁
        a.unlockChanceCount = 999;
        a.trialDuration = a.duration || a.trialDuration;
        a.trialHeadTime = 0;
        a.trialTailTime = 0;
        a.trialCompletedText = '';
        a.trialCompletedButtonText = '';
      }
      if (data.videoInfo) {
        const v = data.videoInfo;
        v.trialDuration = v.duration || v.trialDuration;
        v.trialHeadTime = 0;
        v.trialTailTime = 0;
        v.trialCompletedText = '';
        v.trialCompletedButtonText = '';
      }
      data.free = true;
      data.trial = false;
      data.label = 0;
      data.disabled = false;
      data.hasBought = true;
      data.unlockedText = '已解锁完整版';
      if (data.rightEndTime !== undefined) {
        data.rightEndTime = FAR_FUTURE;
      }
    }
  }
  // ============ 接口 2：profile/detail 伪装已登录会员 ============
  else if (url.indexOf('/fs-member/user/profile/v100/detail') !== -1) {
    console.log('[dushu-unlock] 命中 profile/detail，伪装会员');
    if (obj && obj.data) {
      const data = obj.data;
      // 已登录身份
      data.username = 'oscar';
      data.mobile = '18888888888';
      data.encryptedMobile = '188****8888';
      data.areaCode = '+86';
      data.bindWeChat = true;
      data.statusInVipCode = 11;   // 会员代码 11 = 正式会员
      data.statusInVipSwitch = 1;
      data.temp = false;

      // 会员权益：所有 vipInfos 项都改为正式会员(11)，到期时间到 2099 年
      if (Array.isArray(data.vipInfos)) {
        data.vipInfos.forEach((item) => {
          if (item && typeof item === 'object') {
            item.memberVipRoleCode = 11;
            item.rightsEndTime = FAR_FUTURE;
            item.rightsStartTime = 1577203200000; // 一个较早的起始时间
          }
        });
      }
      // 若无 vipInfos 则补一个
      if (!data.vipInfos || data.vipInfos.length === 0) {
        data.vipInfos = [
          {
            businessType: 1,
            memberVipRoleCode: 11,
            rightsEndTime: FAR_FUTURE,
            rightsStartTime: 1577203200000
          }
        ];
      }

      // 余额/积分归零为正常，不改动以免引起校验异常；如需要可设为较大值
      // data.iosBalance / data.androidBalance 保持原值
    }
  }

  const newBody = encodeBody(JSON.stringify(obj));
  console.log('[dushu-unlock] 改写完成');
  $done({ body: newBody });
} catch (e) {
  console.log(`[dushu-unlock] 处理异常: ${e}`);
  $done({});
}
