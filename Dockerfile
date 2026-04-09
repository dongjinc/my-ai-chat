# syntax=docker.io/docker/dockerfile:1

# 阶段 1: 构建
FROM node:20-alpine AS builder

# 复制文件
COPY . .

# 安装 pnpm
RUN npm install -g pnpm

# 安装相关依赖
RUN pnpm i

# 构建 Next.js 应用
RUN pnpm build

# 阶段 3: 生产运行
FROM nginx:alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV HOSTNAME=localhost

# 创建非 root 用户
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# 复制必要文件
COPY --from=builder /public ./public
COPY --from=builder --chown=nextjs:nodejs .next/standalone ./
COPY --from=builder --chown=nextjs:nodejs .next/static ./.next/static

# 切换到非 root 用户
USER nextjs

# 启动应用
CMD ["node", "server.js"]
