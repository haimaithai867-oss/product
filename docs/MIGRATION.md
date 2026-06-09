# 数据标注平台 — 安装运行说明

支持「标注 → 质检 → 验收 → 产出」全流程的数据标注平台，含三种角色、送审比例抽样、语音评论 Excel 工作流。本文档用于在新机器上从零安装并运行。

---

## 0. 包内容

```
.
├── annotation-platform/      # 全部源码
│   ├── backend/              # FastAPI + MongoDB + Redis + MinIO 后端
│   │   └── .env              # 后端配置（已含 MinIO AK/SK，无需改）
│   ├── frontend/             # React + Vite 前端（operator 管理端 + supplier 标注端）
│   └── docker-compose.yaml   # 一键编排
├── data/                     # 示例数据
│   ├── 数据案例.xlsx          # 语音标注示例数据（用于「上传Excel」测试）
│   └── 语音标注-工具配置.json  # 语音标注任务的工具配置（建任务时导入）
└── docs/
    └── MIGRATION.md          # 本文件
```

> 包内**不含** `node_modules` / 构建产物——都会在 `docker compose build` 时自动生成。

---

## 1. 前置依赖

- **Docker** + **Docker Compose**：
  - macOS：可用 **Colima**（`brew install colima docker docker-compose`，然后 `colima start`），或 Docker Desktop。
  - Linux：Docker Engine + compose 插件。
- 需要联网拉取基础镜像（node、nginx、python、mongo、redis、minio）。
- 空闲端口：`8086`(前端) `16666`(后端API) `9000/9001`(MinIO) `16019`(Mongo) `16280`(Redis)。

> **中国网络注意**：若拉取 docker.io 基础镜像超时，给 Docker 配镜像加速（如 `docker.m.daocloud.io`）。Colima 可在 `~/.colima/default/colima.yaml` 加 `registry-mirrors` 后 `colima restart`。

---

## 2. 一键启动

```bash
cd annotation-platform

# 如用 Colima 先启动虚拟机
colima start          # Docker Desktop 用户跳过

# 构建并启动全部服务（首次构建约 5-10 分钟）
docker compose build
docker compose up -d

docker compose ps     # 确认容器都 Up
```

---

## 3. 唯一的手动后置步骤：创建 MinIO 服务账号

后端用 `backend/.env` 里的 AK/SK 访问 MinIO，需手动创建一次该服务账号：

```bash
docker compose exec minio mc alias set local http://localhost:9000 user password

docker compose exec minio mc admin user svcacct add local user \
  --access-key MekKrisWUnFFtsEk \
  --secret-key XK4uxD1czzYFJCRTcM70jVrchccBdy6C
```

> 不做这步，上传/导出数据会失败。只需执行一次（数据持久化在 volume）。

---

## 4. 访问与首个账号

| 入口 | 地址 |
|---|---|
| 管理平台（管理员） | http://localhost:8086/operator |
| 标注平台（标注员/质检员） | http://localhost:8086/supplier |
| 后端 API 文档 | http://localhost:16666/docs |
| MinIO 控制台 | http://localhost:9001 （user / password） |

- **首个注册的账号自动成为管理员（admin）**。
- 角色与平台：
  - **管理员(admin)** → 管理平台 `/operator`：建任务、管角色/团队、导入导出、数据验收。
  - **质检员(inspector)** → 标注平台 `/supplier`：质检任务（查看 + 通过/打回标注员数据）。
  - **标注员(user)** → 标注平台 `/supplier`：领取分发的数据并标注。
- 改角色：管理平台 → 用户管理 → 账号管理 → 修改角色。

---

## 5. 语音标注工作流（xlsx）

1. 管理平台「建任务」→ 工具配置 → **上传 JSON 配置**，选 `data/语音标注-工具配置.json`（定义 4 个枚举题：语音质量/相关性/使用场景/听感）。
2. 任务详情页「**上传Excel**」导入 `data/数据案例.xlsx`。
3. 标注完成后，任务详情页「**导出Excel结果**」导出（原列 + 标注状态 + 4 个标注列）。

---

## 6. 数据流与角色

```
数据接入 → 数据标注 → 数据质检 → 数据验收 → 数据产出
```
- **质检（质检员）**：逐题「通过 / 打回重做」，打回回到**标注**环节；可按标注员「提交数据」锁定质检结果。
- **验收（管理员）**：逐题「验收通过 / 退回质检」，退回回到**质检**环节；可按标注员「验收提交」（产出）。
- **送审比例**：建任务时设置（0-100%）。上一环节完成的数据按比例抽样自动流入下一环节（标注→质检、质检→验收）。100%=全部送审。

---

## 7. 改代码后如何重新部署

```bash
docker compose build backend && docker compose up -d backend     # 改了后端
docker compose build frontend && docker compose up -d frontend   # 改了前端
docker compose build backend frontend && docker compose up -d    # 都改了
```
> 前端是 nginx 静态托管，验证时用硬刷新（Cmd/Ctrl+Shift+R）。

---

## 8. 常见问题

- **平台打不开 / docker 连不上**：多半是 Docker 运行时停了（Mac 关机会停 Colima）。`colima start && docker compose up -d` 即可，数据在 volume 里不丢。
- **构建报 `no space left on device`**：`docker image prune -f && docker container prune -f` 清理后重建。
- **前端构建对 Node 版本敏感**：`frontend/Dockerfile` 已固定 `node:22-alpine` + `pnpm@9`，勿降级。
- **MinIO 镜像**：compose 用的是 `bitnamilegacy/minio:2022`，勿改回 `bitnami/minio:2022`。

完成以上步骤后，平台即可正常运行。
