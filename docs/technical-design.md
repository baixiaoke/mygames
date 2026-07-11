# 时光杂货店 — 技术设计文档 (TDD)

> 版本: 3.0
> 日期: 2026-07-11
> 前端: Cocos Creator 3.8 + 微信小游戏平台
> 后端: Spring Boot 3.x + MySQL 8.0 + Redis 7.x
> 通信: HTTPS REST API + WebSocket (可选)

---

## 1. 技术选型

### 1.1 前端（Cocos Creator + 微信小游戏）

| 技术点 | 选型 | 版本/说明 |
|--------|------|-----------|
| 游戏引擎 | Cocos Creator | 3.8.x LTS |
| 开发语言 | TypeScript | 严格模式 |
| 渲染模式 | 2D (Sprite + Label + Animation) | 像素风格 2D 渲染 |
| UI 系统 | Cocos Widget + Layout + Prefab | 自适应布局 |
| 动画 | Cocos Animation + Tween | 帧动画 + 缓动 |
| 网络 | XMLHttpRequest → wx.request() | Cocos 内置网络适配 |
| 本地存储 | sys.localStorage → wx.setStorageSync() | Cocos 内置适配 |
| 登录 | wx.login() → code → 后端换 JWT | 微信 OAuth 2.0 |
| 广告 | wx.createRewardedVideoAd() | 激励视频 |
| 分享 | wx.shareAppMessage() | 分享拉新 |
| 分包 | Cocos Asset Bundle | 首包 < 4MB, 分包 < 8MB |
| 构建 | Cocos 构建面板 → wechatgame | 一键出微信小游戏包 |

### 1.2 后端

| 技术点 | 选型 | 版本 |
|--------|------|------|
| 框架 | Spring Boot | 3.2+ |
| JDK | Java 17+ | LTS |
| ORM | MyBatis-Plus | 3.5+ |
| 数据库 | MySQL | 8.0+ |
| 缓存 | Redis | 7.x |
| 序列化 | Jackson + Protobuf（高频接口） | JSON + 二进制 |
| 鉴权 | Spring Security + JWT | 无状态鉴权 |
| API 文档 | Knife4j / SpringDoc | OpenAPI 3.0 |
| 构建工具 | Maven | 3.9+ |

---

## 2. 项目结构

```
D:\Testgame\
  TimeStoreClient/              # Cocos Creator 工程
    assets/
      scenes/
        MainScene.scene         # 主场景（店铺经营）
        LoadingScene.scene      # 加载/登录场景
      scripts/
        core/
          GameManager.ts        # 游戏主控（单例）
          NetworkManager.ts     # 网络请求封装
          AuthManager.ts        # 登录鉴权管理
          AudioManager.ts       # 音频管理
          ConfigManager.ts      # 配置数据管理
          SaveManager.ts        # 本地存储
        store/
          StoreController.ts    # 店铺总控制
          ShelfController.ts    # 货架管理
          ShelfItem.ts          # 货架商品
        customer/
          CustomerSpawner.ts    # 顾客生成器
          CustomerController.ts # 顾客行为控制
          CustomerAI.ts         # 顾客状态机+寻路
        economy/
          EconomyController.ts  # 经济逻辑
          TransactionHandler.ts # 交易处理
        ui/
          TopBarUI.ts           # 顶部信息栏
          BottomBarUI.ts        # 底部功能按钮
          TabBarUI.ts           # 底部导航Tab
          SpeechBubbleUI.ts     # 对话气泡
          NotificationUI.ts     # 浮动通知
          panels/
            StockPanel.ts       # 进货面板
            UpgradePanel.ts     # 升级面板
            CollectionPanel.ts  # 收藏图鉴
            QuestPanel.ts       # 任务面板
        data/
          ItemData.ts           # 商品配置数据
          CustomerData.ts       # 顾客配置数据
          EraData.ts            # 时代配置数据
          UpgradeData.ts        # 升级配置数据
          CollectionData.ts     # 收藏品数据
          GameConfig.ts         # 游戏常量
        utils/
          Pathfinding.ts        # BFS 寻路算法
          EventBus.ts           # 事件总线
          Utils.ts              # 工具方法
      resources/                # 动态加载资源
        prefabs/
          Shelf.prefab          # 货架预制体
          Customer.prefab       # 顾客预制体
          Shopkeeper.prefab     # 店主预制体
          StoreItem.prefab      # 商品精灵预制体
        atlas/
          ui_atlas.plist        # UI 图集
          store_atlas.plist     # 场景图集
          items_atlas.plist     # 商品图集
          characters_atlas.plist# 角色图集
        fonts/
          pixel_font.font       # 像素 BMFont
      textures/                 # 直接引用的贴图
        bg_floor.png            # 地板
        bg_wall.png             # 墙壁
        bg_door.png             # 门
        shelf.png               # 货架
        counter.png             # 收银台
        ...
    settings/
    profiles/
    extensions/                 # 自定义扩展(可选)
    package.json
    tsconfig.json

  game-server/                  # Spring Boot 后端
    pom.xml
    src/main/java/com/timestore/
      TimeStoreApplication.java
      config/
        SecurityConfig.java
        RedisConfig.java
        MyBatisPlusConfig.java
        WebSocketConfig.java
        WxConfig.java
      controller/
        AuthController.java
        PlayerController.java
        StoreController.java
        EconomyController.java
        UpgradeController.java
        CollectionController.java
        LeaderboardController.java
      service/
        impl/
          AuthServiceImpl.java
          PlayerServiceImpl.java
          StoreServiceImpl.java
          EconomyServiceImpl.java
          UpgradeServiceImpl.java
          CollectionServiceImpl.java
      mapper/
        PlayerMapper.java
        StoreMapper.java
        InventoryMapper.java
        UpgradeMapper.java
        CollectionMapper.java
        TransactionMapper.java
      entity/
        Player.java
        Store.java
        Shelf.java
        Inventory.java
        PlayerUpgrade.java
        Collection.java
        Transaction.java
      model/
        dto/
        vo/
        req/
      common/
        Result.java
        BizException.java
        WxAuthUtil.java
        JwtUtil.java
      interceptor/
        AuthInterceptor.java
    src/main/resources/
      application.yml
      application-dev.yml
      application-prod.yml

  docs/
    game-design.md              # 游戏设计文档 (GDD)
    technical-design.md         # 技术设计文档 (TDD) ← 本文件
    api-design.md               # API 接口设计
    database-design.md          # 数据库设计
    redis-design.md             # Redis 缓存设计
    ui-ux-design.md             # UI/UX 设计 (Cocos Creator)
    cocos-scripts-design.md     # Cocos Creator 脚本设计
```

---

## 3. 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│              Cocos Creator 客户端 (TypeScript)                   │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ GameManager  │  │ NetworkMgr   │  │    UI Layer          │  │
│  │ (游戏主控)    │  │ (HTTP+WS)   │  │  TopBar / BottomBar  │  │
│  │              │  │              │  │  Panels / Notifys    │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
│         │                 │                      │              │
│  ┌──────┴─────────────────┴──────────────────────┴───────────┐ │
│  │                    EventBus (事件总线)                      │ │
│  │  'coins_changed' | 'customer_enter' | 'era_unlocked' ... │ │
│  └───────────────────────────────────────────────────────────┘ │
│         │                 │                      │              │
│  ┌──────┴───────┐  ┌──────┴───────┐  ┌──────────┴───────────┐ │
│  │ StoreCtrl    │  │ CustomerCtrl │  │ EconomyCtrl          │ │
│  │ ShelfCtrl    │  │ CustomerAI   │  │ TransactionHandler   │ │
│  │ (店铺+货架)   │  │ (顾客+AI)    │  │ (经济+交易)          │ │
│  └──────────────┘  └──────────────┘  └──────────────────────┘ │
│                                                                  │
│  Cocos 引擎层: Sprite / Animation / Tween / Widget / Prefab     │
└──────────────────────────────────────┬───────────────────────────┘
                                       │ wx.request / wx.login
                                       │ HTTPS + JWT Token
┌──────────────────────────────────────┼───────────────────────────┐
│                        Nginx (反向代理 + SSL)                     │
└──────────────────────────────────────┼───────────────────────────┘
                                                     │ HTTPS/WSS
                                                     │
┌────────────────────────────────────────────────────┼───────────┐
│                        Nginx (反向代理 + SSL)       │           │
└────────────────────────────────────────────────────┼───────────┘
                                                     │
┌────────────────────────────────────────────────────┼───────────┐
│                   Spring Boot 后端集群               │           │
│  ┌────────────────────────────────────────────────┐│           │
│  │           拦截器层 (AuthInterceptor + JWT)       ││           │
│  ├────────────────────────────────────────────────┤│           │
│  │  Controller  │  Controller  │  Controller      ││           │
│  │  Auth        │  Store       │  Economy         ││           │
│  ├──────────────┴──────────────┴──────────────────┤│           │
│  │              Service 业务逻辑层                  ││           │
│  │  ┌──────────┐ ┌──────────┐ ┌───────────────┐ ││           │
│  │  │ 玩家服务 │ │ 经济服务 │ │ 收藏服务      │ ││           │
│  │  └──────────┘ └──────────┘ └───────────────┘ ││           │
│  ├───────────────────────────────────────────────┤│           │
│  │              Mapper 数据访问层                  ││           │
│  │  MyBatis-Plus + 读写分离                       ││           │
│  └─────────────────────┬─────────────────────────┘│           │
└────────────────────────┼──────────────────────────┘           │
                         │                                       │
          ┌──────────────┴──────────────┐                       │
          │                             │                        │
┌─────────┴─────────┐       ┌─────────┴─────────┐              │
│   MySQL 8.0       │       │   Redis 7.x       │              │
│   (持久存储)       │       │   (缓存/会话)     │              │
│   - 玩家数据       │       │   - Token 黑/白名单│              │
│   - 店铺数据       │       │   - 玩家在线状态   │              │
│   - 交易流水       │       │   - 排行榜         │              │
│   - 收藏记录       │       │   - 热门数据缓存   │              │
│   - 配置数据       │       │   - 分布式锁       │              │
└───────────────────┘       └───────────────────┘              │
```

---

## 4. 核心流程设计

### 4.1 登录鉴权流程

```
客户端                          服务端                    微信服务器
  │                               │                         │
  │  1. wx.login()                │                         │
  │ ───────────────────────────────────────────────────→   │
  │  2. 返回 code                 │                         │
  │ ←───────────────────────────────────────────────────    │
  │                               │                         │
  │  3. POST /api/auth/login      │                         │
  │     { code, rawData }         │                         │
  │ ─────────────────────────────→│                         │
  │                               │  4. code2Session(code)  │
  │                               │ ───────────────────────→│
  │                               │  5. { openid, unionid } │
  │                               │ ←───────────────────────│
  │                               │                         │
  │                               │  6. 查/建用户            │
  │                               │  7. 生成 JWT Token      │
  │                               │  8. Redis 存 token      │
  │                               │                         │
  │  9. { token, playerInfo }     │                         │
  │ ←─────────────────────────────│                         │
  │                               │                         │
  │  10. 后续请求 Header:         │                         │
  │      Authorization: Bearer    │                         │
  │      {token}                  │                         │
  │ ─────────────────────────────→│  11. 校验 JWT + Redis   │
  │                               │     Token 是否有效      │
```

### 4.2 游戏数据同步策略

采用**服务端权威**模式：

```
客户端操作                  服务端校验                  数据落盘
    │                          │                         │
    │ 操作请求（买货/上架/收银） │                         │
    │ ────────────────────────→│                         │
    │                          │ 1. 校验合法性            │
    │                          │    - 金币是否足够        │
    │                          │    - 货架是否有空位      │
    │                          │    - 是否有异常数据      │
    │                          │                         │
    │                          │ 2. 执行逻辑              │
    │                          │ 3. 更新 MySQL（异步）    │
    │                          │ ────────────────────────→│
    │                          │ 4. 更新 Redis 缓存       │
    │                          │ ──────→│                │
    │  返回最新状态             │        │                │
    │ ←────────────────────────│        │                │
    │                          │        │                │
```

### 4.3 断线重连 / 恢复流程

```
客户端重新进入小游戏
  │
  │ 1. 检查本地 token（wx.getStorageSync('token')）
  │
  ├─ 有 token →
  │   2. POST /api/auth/refresh 验证 token 有效性
  │   3. 有效 → GET /api/player/state 拉取最新游戏状态
  │   4. 无效 → 重新走登录流程
  │
  └─ 无 token → 重新走登录流程

  │
  │ 5. 同步本地缓存数据（商品配置/顾客配置）
  │    - 服务端可下发配置版本号
  │    - 版本一致 → 使用本地缓存
  │    - 版本不一致 → 拉取最新配置
  │
  │ 6. 进入游戏主循环
```

---

## 5. 安全性设计

| 安全问题 | 防范措施 |
|----------|----------|
| 客户端篡改金币 | 金币等核心数据以服务端为准，客户端仅做展示 |
| 重放攻击 | 关键操作加 nonce + timestamp 校验 |
| 并发超卖 | Redis 分布式锁 + 数据库乐观锁 |
| Token 泄露 | Token 有效期24h + Refresh Token + Redis 黑名单 |
| 羊毛党刷金币 | 操作频率限制（Rate Limiter）+ 异常行为检测 |
| 配置篡改 | 商品/升级等配置从服务端下发，本地不可改 |

---

## 6. 高并发策略

### 6.1 预估并发量

| 场景 | QPS | 说明 |
|------|-----|------|
| 登录 | ~500 | 高峰期 |
| 拉取状态 | ~2000 | 进入游戏 |
| 进货/上架 | ~500 | 高频操作 |
| 顾客结账 | ~1000 | 自动化触发 |
| 排行榜查询 | ~200 | 定时刷新 |

### 6.2 优化策略

- **读写分离**: MySQL 主库写入，从库读取
- **Redis 缓存**: 玩家在线状态存 Redis，减少 DB 查询
- **批量提交**: 多个小操作合并提交（如连续上架）
- **异步处理**: 交易流水、日志等非关键路径异步写
- **CDN**: 小游戏代码包 CDN 加速分发

---

*本文档在开发过程中持续更新。*
