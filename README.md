# AI问学卡家长端小程序 Demo

这是一个微信小程序原生家长端 demo，可直接用微信开发者工具导入。项目已接入真实微信授权链路：

- `wx.login` 获取临时 `code`，由服务端调用微信 `code2Session` 换取 `openid/session_key`
- `wx.getUserProfile` 获取头像昵称，并在服务端用 `session_key` 校验签名后保存
- `button open-type="getPhoneNumber"` 获取手机号授权 `code`，由服务端调用微信手机号接口换取手机号

> 微信 `appsecret` 必须只放在服务端，不能写入小程序前端。

## 运行方式

1. 复制服务端配置：

   ```bash
   cp .env.example .env
   ```

2. 编辑 `.env`，填写真实小程序 `WECHAT_MINIAPP_APPID` 和 `WECHAT_MINIAPP_SECRET`。

3. 启动授权 BFF：

   ```bash
   node server.js
   ```

4. 打开微信开发者工具，选择「导入项目」，项目目录选择当前目录：`parent-miniapp-fusion-demo`。

5. AppID 使用与 `.env` 一致的真实小程序 AppID，点击「编译」预览。

开发者工具内本地调试可保持 `project.config.json` 的 `urlCheck: false`。真机和线上版本需要把 `miniprogram/utils/wechat-auth.js` 里的 `API_CONFIG.baseUrl` 改成 HTTPS 域名，并在微信公众平台配置 request 合法域名。

## 页面

- 首页：今日简报、推荐话题、推荐任务
- 报告：周报概览、学科分布、兴趣标签、家长建议
- 问题：会话记录与问题列表
- 管理：使用时间、提醒开关、设备与家庭

## 授权接口

- `GET /api/health`：检查 BFF 与微信配置
- `POST /api/wechat/login`：小程序登录，入参 `{ code, scene, launchOptions }`
- `GET /api/me`：读取当前登录用户
- `POST /api/wechat/profile`：同步头像昵称
- `POST /api/wechat/phone`：同步手机号

本地 demo 会把用户数据保存到 `.data/wechat-users.json`。生产环境应替换为数据库，并加密保存 `session_key`、手机号等敏感字段。
