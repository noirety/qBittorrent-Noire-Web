# qBittorrent-Noire-Web

## 关于

qBittorrent-Noire-Web 是 qBittorrent 的第三方 WebUI，提供桌面工作台和独立的移动界面。通过 qBittorrent 的备用 Web UI 功能部署，沿用原有地址、账号和任务数据。前端通过同源 Web API 连接 qBittorrent。

兼容 qBittorrent 4.6.7 和 5.x。部分设置和任务操作取决于服务端的 Web API 版本。

## 技术栈

- React 18、Vite 7
- Ant Design 6（桌面端）、Ant Design Mobile 5（移动端）
- i18next、react-i18next（简体中文、英文）
- qBittorrent Web API

## 预览

**桌面端 · 浅色主题**

![qBittorrent-Noire-Web 桌面端的任务列表、筛选侧栏和状态栏](docs/screenshots/desktop.png)

**移动端 · 浅色主题**

<img src="docs/screenshots/mobile.png" width="320" alt="qBittorrent-Noire-Web 移动端的任务列表、进度和底部导航">

截图使用演示数据。

## 功能

- **任务浏览** · 按名称搜索，按状态、分类、标签和 Tracker 筛选。桌面表格支持分页、排序、多选和调整列宽。
- **批量添加和管理** · 添加磁力链接、种子 URL 和 `.torrent` 文件，设置保存位置与分类，查看逐项结果。支持暂停、恢复、校验、调整队列和移动任务。
- **任务详情** · 查看传输概况、Tracker、节点和 HTTP 来源，管理文件的下载优先级和任务选项。
- **RSS** · 浏览订阅和文章、管理分组，并配置自动下载规则。
- **设置与监控** · 管理服务器设置和限速，查看传输速度、剩余空间和执行日志。
- **界面偏好** · 自动选择桌面或移动界面，也支持手动切换。提供浅色、深色、简体中文和英文。

## 快速开始

进入部署目录，用 `wget` 下载并解压预构建包。解压后应得到 `qbittorrent-noire-web/`，其中包含 `public/index.html` 和 `private/index.html`。 [Releases](https://github.com/noirety/qbittorrent-noire-web/releases)

```sh
wget https://github.com/noirety/qbittorrent-noire-web/releases/latest/download/qbittorrent-noire-web.zip
unzip qbittorrent-noire-web.zip
```

### Docker Compose

已有容器时，把解压得到的 `qbittorrent-noire-web/` 以只读方式挂载到容器内的 `/qbittorrent-noire-web`，再运行 `docker compose up -d` 应用配置。新建容器时，将下面的配置保存为 `docker-compose.yml`，与解压目录放在同一级。按宿主机目录所有者调整 `PUID` 和 `PGID`。 [LinuxServer.io 镜像说明](https://docs.linuxserver.io/images/docker-qbittorrent/)

```yaml
services:
  qbittorrent:
    image: lscr.io/linuxserver/qbittorrent:5.3.1
    restart: unless-stopped
    environment:
      PUID: "1000"
      PGID: "1000"
      TZ: Asia/Shanghai
      WEBUI_PORT: "8080"
      TORRENTING_PORT: "6881"
    ports:
      - "8080:8080"
      - "6881:6881/tcp"
      - "6881:6881/udp"
    volumes:
      - ./config:/config
      - ./downloads:/downloads
      - ./qbittorrent-noire-web:/qbittorrent-noire-web:ro
```

```sh
docker compose up -d
docker compose logs qbittorrent
```

新容器首次启动后，在日志中查看 `admin` 用户的临时密码。打开 `http://服务器地址:8080/` 登录，可在 qBittorrent 的 Web UI 设置里修改账号和密码。已有容器继续使用原有凭据。

### 启用备用 Web UI

1. 在 qBittorrent 原版界面打开「选项 → Web UI」，勾选「使用备用 Web UI」。
2. Docker 部署填写 `/qbittorrent-noire-web`。其他安装方式填写解压目录的绝对路径，并确保 qBittorrent 进程可读取它。
3. 保存并刷新原有 WebUI 地址。

恢复原版时，在「服务器设置 → Web UI」关闭备用 Web UI。如果页面无法打开，停止 qBittorrent，在其配置文件的 `[Preferences]` 下设置 `WebUI\AlternativeUIEnabled=false`，然后重新启动。 [qBittorrent 备用 Web UI 文档](https://github.com/qbittorrent/qBittorrent/wiki/Alternate-WebUI-usage)

## 开发指南

使用 Node.js 22.12 或更高版本。在项目根目录创建 `.env.local`，将地址换成开发时连接的 qBittorrent 服务地址。

```dotenv
QBITTORRENT_ORIGIN=http://127.0.0.1:8080
```

```sh
npm ci
npm run dev
```

打开 Vite 输出的本地地址并登录。开发代理会保留后端地址的路径前缀。运行 `npm run build` 生成可部署的 `dist/public/` 和 `dist/private/`。

| 路径 | 用途 |
| --- | --- |
| `src/desktop/`、`src/mobile/` | 桌面和移动界面 |
| `src/common/` | Web API、国际化、任务状态和共享业务逻辑 |
| `scripts/package.mjs` | 整理公开登录页与登录后的静态文件 |
| `docs/screenshots/` | 项目预览截图 |

- [qBittorrent 4.x Web API](https://github.com/qbittorrent/qBittorrent/wiki/WebUI-API-(qBittorrent-4.1))
- [qBittorrent 5.x Web API](https://github.com/qbittorrent/qBittorrent/wiki/WebUI-API-(qBittorrent-5.0))
- [Web API 变更记录](https://github.com/qbittorrent/qBittorrent/blob/master/WebAPI_Changelog.md)
