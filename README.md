<p align="center">
  <h1 align="center">📝 数据标注平台</h1>
  <p align="center">
    <em>支持「标注 → 质检 → 验收 → 产出」全流程的数据标注平台</em>
  </p>
</p>

---

## 🎯 平台概览

本平台包含两个独立入口，覆盖三种角色：

| 平台 | URL Path | 角色 | 职责 |
|------|----------|------|------|
| **管理平台** | `/operator` | 管理员(admin) | 建任务、管团队/角色、导入导出、数据验收 |
| **标注平台** | `/supplier` | 标注员(user) | 领取分发数据并标注 |
| **标注平台** | `/supplier` | 质检员(inspector) | 质检审核（通过/打回标注） |

```
数据接入 → 数据标注 → 数据质检 → 数据验收 → 数据产出
```

## 🧱 技术栈

| 层 | 技术 |
|----|------|
| **后端** | FastAPI + MongoDB (Beanie ODM) + Redis + MinIO |
| **前端** | React 18 + Vite + Ant Design 5 + React Query |
| **部署** | Docker Compose 一键编排 |

## 🚀 快速开始

### 前置条件

- Docker + Docker Compose
- 空闲端口：`8086`(前端) `16666`(后端API) `9000/9001`(MinIO)

### 一键启动

```bash
cd annotation-platform

# 复制环境变量
cp backend/.env.example backend/.env
# 编辑 backend/.env 填入你的 SECRET_KEY 等

# 构建并启动
docker compose build
docker compose up -d
```

### 初始化 MinIO 服务账号

```bash
docker compose exec minio mc alias set local http://localhost:9000 user password
docker compose exec minio mc admin user svcacct add local user \
  --access-key <你的MINIO_ACCESS_KEY> \
  --secret-key <你的MINIO_SECRET_KEY>
```

### 访问地址

| 入口 | 地址 |
|------|------|
| 管理平台 | http://localhost:8086/operator |
| 标注平台 | http://localhost:8086/supplier |
| API 文档 | http://localhost:16666/docs |

> 首个注册的账号自动成为管理员。

## 📁 项目结构

```
annotation-platform/
├── backend/                  # FastAPI 后端
│   ├── app/
│   │   ├── api/              # API 路由 & 依赖
│   │   ├── core/             # 配置、安全、异常
│   │   ├── crud/             # 数据操作层
│   │   ├── db/               # 数据库初始化 & session
│   │   ├── models/           # Beanie ODM 模型
│   │   ├── schemas/          # Pydantic 请求/响应模型
│   │   ├── client/           # MinIO 客户端
│   │   ├── scheduler/        # 定时任务
│   │   └── middleware/       # 中间件
│   ├── .env.example          # 环境变量模板
│   └── Dockerfile
├── frontend/                 # React 前端
│   └── src/
│       ├── apps/
│       │   ├── operator/     # 🔧 管理平台（管理员）
│       │   ├── supplier/     # 📋 标注平台（标注员/质检员）
│       │   └── login/        # 🔑 登录页
│       ├── components/       # 共享组件
│       ├── api/              # API 请求封装
│       └── locales/          # 国际化 (中/英)
├── data/                     # 示例数据
│   ├── 数据案例.xlsx          # 语音标注示例
│   └── 语音标注-工具配置.json  # 工具配置模板
├── docs/
│   └── MIGRATION.md          # 详细部署 & 使用文档
└── docker-compose.yaml       # Docker 服务编排
```

## ⚙️ 核心功能

- **标注任务管理**：创建任务、设置工具配置（JSON Schema）、送审比例
- **多格式导入**：支持 Excel / JSONL / Tool Config 上传
- **标注工作台**：支持自定义题型（枚举、文本、问卷等）、标记/Markdown渲染
- **质检+验收流程**：标注→质检→验收→产出，逐题审核，按比例抽样送审
- **团队协作**：团队管理、成员邀请、角色分配
- **统计看板**：标注进度、质检通过率、人员效率统计
- **数据导出**：支持导出 Excel 结果（原数据 + 标注列）

## 📖 详细文档

完整安装、使用与工作流说明请查看 **[docs/MIGRATION.md](docs/MIGRATION.md)**。

## 📄 License

MIT License — 详见 [LICENSE](LICENSE) 文件。