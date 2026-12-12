# Security notes
- 密码：PBKDF2-SHA256 100,000 次（Workers 平台硬上限，2026-12-12 实测）+ 每用户随机盐 + 服务端 pepper（Workers Secret PASSWORD_PEPPER）。低于 OWASP 推荐 600,000 次，靠 pepper 与登录限流补强，残留风险明示。哈希记录带算法与迭代数版本，登录时可自动升级。
- 会话：CSPRNG Token，库里只存 SHA-256 哈希；Cookie HttpOnly + Secure + SameSite=Lax；7 天过期，可撤销。
- 可信 IP：只取 CF-Connecting-IP，不信 X-Forwarded-For。
- 限流：登录/注册/重置以 D1 持久化计数为准，内存窗口仅辅助。
- 全部 SQL 用 Prepared Statements 参数绑定；每用户资源验所属权。
- 密钥只放 Workers Secrets，不进仓库与日志。
- 备份：本地加密导出（R2 激活须绑卡，按不可用处理），保留 4 周，季度恢复演练。
