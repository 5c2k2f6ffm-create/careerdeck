# CareerDeck 公网部署清单

## v1.0 发布范围

- 模板库只公开七个精选上线模板。
- AI 润色通过服务端调用，浏览器不接触 API Key。
- JD 匹配第一版支持粘贴文本，输出匹配优势、缺口、关键词建议和事实追问。
- PDF 与 Word 导出保留。
- 盲测流程不纳入产品流程。

## 上线前必须配置

- `DATABASE_URL`
- `CAREERDECK_OWNER_EMAIL`
- `CAREERDECK_OWNER_PASSWORD_HASH`
- `CAREERDECK_SESSION_SECRET`
- `CAREERDECK_INVITE_HASH_SECRET`
- `CAREERDECK_FEEDBACK_LOOKUP_SECRET`
- `CAREERDECK_AI_PROVIDER`、`CAREERDECK_AI_API_KEY`（启用 AI 时）

## 上线前必须验证

- `npm run db:migrate`
- `npm run deploy:preflight`
- 模板切换、模块增删改名、照片裁剪、实时预览。
- AI 润色成功、未配置、超时、额度用尽四种情况。
- JD 粘贴、匹配报告、长文本限制和事实锁定。
- PDF 打印导出和 Word 导出。
- 未登录访问管理后台会跳转登录页。
- 生产环境使用 HTTPS，Cookie 设置为 HttpOnly、Secure、SameSite。
- 日志中不得出现 API Key、简历全文或数据库连接串。

## 后续运营准备

- 隐私政策、数据删除说明、AI 使用说明。
- 数据库备份、错误监控、AI 调用量与费用监控。
- 域名、HTTPS 证书和生产环境回滚方案。
- 未来支持用户自接 API Key 时，必须增加加密存储、权限隔离和密钥删除入口。
