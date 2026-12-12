# Video World

完整可用的视频网站（非静态原型）。计划 v3.2，Phase 0 已完成。

## 架构
- 前端：Cloudflare Pages，`apps/web/`（原生 HTML/CSS/JS，科幻玻璃 UI）
- 后端：Cloudflare Workers + D1，`workers/api/`（自建认证）
- 图标：12 个独立 SVG 原样保留在 `apps/web/assets/icons/`，总览图仅参考不上线
- 数据库：`db/schema.sql`

## 当前状态（Phase 1 骨架，本地，未部署）
- 页面：首页 / 搜索 / 分类 / 播放器 / 收藏 / 历史 / 播放列表 / 个人中心 / 登录 / 注册 / 设置
- 本地收藏、历史、播放列表可用，同步队列带幂等标识与 tombstone 删除标记
- 视频来源未接入：YouTube 官方 API 第一、B 站/腾讯官方嵌入，界面明示待接入，不显示假结果
- 认证定案（2026-12-12 实测）：PBKDF2-SHA256 100,000 次（平台硬上限）+ 随机盐 + 服务端 pepper + 严格限流
- 邮箱验证/密码重置邮件先不开（无自有发信域名）；R2 按不可用处理（激活须绑卡），备份本地加密导出

## 边界
- 未建 GitHub 仓库、未建 Cloudflare 资源（除单独批准的测试 Worker video-world-hash-test）、未部署
- 0 预算、不绑卡、不付费；部署与建仓库须 Ma 批准

## 本地预览
`python3 -m http.server 8000 -d apps/web` 后打开 http://localhost:8000
