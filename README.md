# plus-app

RuoYi-Vue-Plus 移动端/微信小程序端，当前优先支持微信小程序。

## 常用命令

通用配置位于 `env/.env`，开发和生产配置分别位于 `env/.env.development` 与 `env/.env.production`。运行前按环境填写接口地址、应用 ID 和客户端 ID。小程序上传私钥文件不会提交到仓库。

```bash
pnpm install
pnpm dev:mp
pnpm build:mp
pnpm typecheck
pnpm lint
```

## 当前范围

- 登录、验证码、退出登录
- 首页工作台
- 待办/已办/抄送任务
- 审批详情、同意、驳回
- 请假申请、草稿、提交、撤销、删除
- 消息中心
- 我的、个人资料、头像上传、修改密码

## 说明

工程使用 uni-app + Vue 3 + TypeScript + Pinia，代码检查使用 `oxlint`，格式化使用 `oxfmt`。
