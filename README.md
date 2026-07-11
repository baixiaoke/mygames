# 时光杂货店 (Time Grocery Store)

> 怀旧模拟经营类微信小游戏

一款以中国80/90/00年代为背景的小店经营游戏。玩家扮演杂货店老板，从80年代白手起家，进货上架、服务顾客、升级店铺，穿越三个时代，收集满满的时代回忆。

---

## 技术栈

| 层 | 技术 |
|----|------|
| 游戏客户端 | Cocos Creator 3.8 + TypeScript |
| 平台 | 微信小游戏 |
| 后端 | Spring Boot 3.x + MyBatis-Plus |
| 数据库 | MySQL 8.0 |
| 缓存 | Redis 7.x |
| 后台管理 | Vue 2 + Element UI |

## 项目结构

```
D:\Testgame\
├── docs/                     # 设计文档
│   ├── game-design.md        # 游戏设计 (GDD)
│   ├── technical-design.md   # 技术架构设计
│   ├── ui-ux-design.md       # UI/UX 设计 (仿原版布局)
│   ├── cocos-scripts-design.md # Cocos Creator 脚本架构
│   ├── api-design.md         # 游戏端 API
│   ├── admin-design.md       # 后台管理系统设计
│   ├── admin-api-design.md   # 后台管理 API
│   ├── database-design.md    # 数据库设计 (13张表)
│   └── redis-design.md       # Redis 缓存设计
├── game-client/              # Cocos Creator 工程 (待开发)
├── game-server/              # Spring Boot 后端 (待开发)
├── game-admin/               # Vue2 后台管理 (待开发)
└── README.md
```

## 游戏特色

- **3个时代** — 1980s → 1990s → 2000s 穿越经营
- **5种顾客** — 普通/匆忙/大款/小朋友/收藏家，各有偏好
- **30件商品** — 每代10件，从麦芽糖到翻盖手机
- **18件收藏** — 怀旧老物件收集图鉴
- **7种升级** — 货架扩容/店面扩建/收银加速/口碑营销...

## 设计文档

完整设计文档请查看 [`docs/`](docs/) 目录。

## 开发状态

- [x] 游戏设计文档 (GDD)
- [x] 技术架构设计
- [x] UI/UX 设计
- [x] 数据库设计
- [x] API 接口设计
- [x] 后台管理系统设计
- [ ] Cocos Creator 前端开发
- [ ] Spring Boot 后端开发
- [ ] Vue2 后台管理开发

---

*仿《时光杂货店》微信小游戏，仅供学习交流。*
