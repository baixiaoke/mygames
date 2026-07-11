# 时光杂货店 — API 接口设计文档

> 版本: 1.0
> 基础路径: `/api/v1`
> 鉴权方式: JWT Token (Header: `Authorization: Bearer <token>`)
> 数据格式: JSON
> 通用响应体: `Result<T>`

---

## 1. 通用规范

### 1.1 统一响应体

```json
{
  "code": 200,
  "message": "success",
  "data": {},
  "timestamp": 1752234567890
}
```

### 1.2 业务错误码

| 错误码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 参数错误 |
| 401 | 未登录 / Token 过期 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |
| 10001 | 金币不足 |
| 10002 | 货架已满 |
| 10003 | 库存不足 |
| 10004 | 升级已满级 |
| 10005 | 时代条件未满足 |
| 10006 | 操作频率过快 |
| 10007 | 数据异常（疑似作弊） |

### 1.3 通用请求头

```
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
X-Timestamp: 1752234567890           // 客户端时间戳（防重放）
X-Nonce: a1b2c3d4e5f6               // 随机串（防重放）
```

---

## 2. 接口清单

### 2.1 鉴权模块 `/api/v1/auth`

#### 2.1.1 微信登录

```
POST /api/v1/auth/login

Request:
{
  "code": "061abc123",         // wx.login() 返回的 code
  "nickname": "玩家昵称",       // 微信昵称（可选）
  "avatarUrl": "https://..."   // 微信头像（可选）
}

Response:
{
  "code": 200,
  "data": {
    "token": "eyJhbGciOi...",
    "expiresIn": 86400,
    "player": {
      "playerId": 10001,
      "nickname": "玩家昵称",
      "avatarUrl": "https://...",
      "level": 1,
      "coins": 500,
      "currentEra": 0,
      "createdAt": "2026-07-11T10:00:00"
    }
  }
}
```

#### 2.1.2 Token 续期

```
POST /api/v1/auth/refresh

Request:
{
  "token": "eyJhbGciOi..."
}

Response:
{
  "code": 200,
  "data": {
    "token": "eyJhbGciOi...",
    "expiresIn": 86400
  }
}
```

#### 2.1.3 检查配置版本

```
GET /api/v1/auth/config-version

Response:
{
  "code": 200,
  "data": {
    "itemsVersion": 3,
    "customersVersion": 1,
    "upgradesVersion": 2,
    "erasVersion": 1,
    "collectionsVersion": 1
  }
}
```

---

### 2.2 玩家模块 `/api/v1/player`

#### 2.2.1 获取玩家完整状态

```
GET /api/v1/player/state

Response:
{
  "code": 200,
  "data": {
    "playerId": 10001,
    "coins": 500,
    "reputation": 42,
    "currentEra": 0,
    "totalCustomersServed": 15,
    "totalSales": 320,
    "currentDay": 3,
    "store": {
      "id": 1,
      "cols": 8,
      "rows": 10,
      "counterCol": 4,
      "counterRow": 8,
      "doorCol": 4,
      "doorRow": 0,
      "decorations": [],
      "shelves": [
        {
          "id": 1,
          "col": 2,
          "row": 3,
          "capacity": 4,
          "items": [
            { "slot": 0, "itemId": "candy_malt" },
            { "slot": 2, "itemId": "soda_orange" }
          ]
        },
        {
          "id": 2,
          "col": 5,
          "row": 3,
          "capacity": 4,
          "items": []
        }
      ]
    },
    "inventory": {
      "candy_malt": 10,
      "soda_orange": 5
    },
    "upgrades": {
      "shelf_capacity": 1,
      "store_rows": 0,
      "store_cols": 0,
      "faster_checkout": 0,
      "customer_patience": 0,
      "tip_chance": 0,
      "decoration_neon": 0
    },
    "collection": [
      { "id": "glass_marbles", "foundAt": "2026-07-11T10:30:00" }
    ],
    "stats": {
      "totalCoinsEarned": 800,
      "totalCoinsSpent": 300,
      "customersLost": 2
    }
  }
}
```

#### 2.2.2 获取玩家简要信息

```
GET /api/v1/player/profile

Response:
{
  "code": 200,
  "data": {
    "playerId": 10001,
    "nickname": "玩家昵称",
    "avatarUrl": "https://...",
    "level": 1,
    "currentEra": 0,
    "currentDay": 3
  }
}
```

---

### 2.3 店铺模块 `/api/v1/store`

#### 2.3.1 放置商品到货架

```
POST /api/v1/store/place-item

Request:
{
  "shelfId": 1,
  "itemId": "candy_malt",
  "slot": 0                  // 可选，不传则自动选第一个空位
}

Response:
{
  "code": 200,
  "data": {
    "shelfId": 1,
    "slot": 0,
    "itemId": "candy_malt",
    "inventory": {           // 返回更新后的库存
      "candy_malt": 9
    }
  }
}
```

#### 2.3.2 从货架取回商品

```
POST /api/v1/store/remove-item

Request:
{
  "shelfId": 1,
  "slot": 0
}

Response:
{
  "code": 200,
  "data": {
    "shelfId": 1,
    "slot": 0,
    "inventory": {
      "candy_malt": 10
    }
  }
}
```

#### 2.3.3 添加货架

```
POST /api/v1/store/add-shelf

Request:
{
  "col": 6,
  "row": 5
}

Response:
{
  "code": 200,
  "data": {
    "shelf": {
      "id": 3,
      "col": 6,
      "row": 5,
      "capacity": 6,          // 含升级加成
      "items": []
    }
  }
}
```

---

### 2.4 经济模块 `/api/v1/economy`

#### 2.4.1 进货

```
POST /api/v1/economy/buy-stock

Request:
{
  "itemId": "candy_malt",
  "quantity": 5
}

Response:
{
  "code": 200,
  "data": {
    "itemId": "candy_malt",
    "quantity": 5,
    "totalCost": 15,
    "coins": 485,               // 剩余金币
    "inventory": {
      "candy_malt": 15
    }
  }
}
```

**错误**:
- `10001`: 金币不足
- `10006`: 操作频率过快

#### 2.4.2 顾客结账（批量）

```
POST /api/v1/economy/checkout-batch

Request:
{
  "sales": [
    {
      "itemId": "candy_malt",
      "sellPrice": 5,
      "quantity": 1
    },
    {
      "itemId": "toy_top",
      "sellPrice": 18,
      "quantity": 1
    }
  ],
  "tip": 0,
  "customersServed": 1,
  "nonce": "a1b2c3d4"          // 防重放
}

Response:
{
  "code": 200,
  "data": {
    "totalEarned": 23,
    "tip": 0,
    "reputationGained": 2,
    "coins": 508,
    "reputation": 44,
    "totalCustomersServed": 16,
    "eraUnlocked": null,         // 如果解锁了新时代表: { eraId: 1, eraName: "1990年代" }
    "collectibleDropped": null   // 如果掉落了收藏品: { id: "glass_marbles", name: "玻璃弹珠" }
  }
}
```

**注意**: 客户端每处理完一个顾客，将结账信息发给服务端。服务端做合法性校验：
- 售价是否正确
- 货架上是否真的有这些商品
- 扣除对应货架上的商品

---

### 2.5 升级模块 `/api/v1/upgrade`

#### 2.5.1 获取可升级列表

```
GET /api/v1/upgrade/list

Response:
{
  "code": 200,
  "data": [
    {
      "id": "shelf_capacity",
      "name": "货架扩容",
      "description": "每个货架多放2件商品",
      "currentLevel": 1,
      "maxLevel": 5,
      "nextCost": 240,
      "effect": "货架容量 +2",
      "canAfford": true
    },
    {
      "id": "store_rows",
      "currentLevel": 0,
      "maxLevel": 4,
      "nextCost": 500,
      "effect": "店面+1排",
      "canAfford": true
    }
  ]
}
```

#### 2.5.2 购买升级

```
POST /api/v1/upgrade/purchase

Request:
{
  "upgradeId": "shelf_capacity"
}

Response:
{
  "code": 200,
  "data": {
    "upgradeId": "shelf_capacity",
    "newLevel": 2,
    "cost": 240,
    "coins": 260,
    "effect": "货架容量 +4"
  }
}
```

**错误**:
- `10001`: 金币不足
- `10004`: 已满级
- `10005`: 时代未解锁

---

### 2.6 收藏模块 `/api/v1/collection`

#### 2.6.1 获取收藏列表

```
GET /api/v1/collection/list

Response:
{
  "code": 200,
  "data": [
    {
      "id": "glass_marbles",
      "name": "玻璃弹珠",
      "era": 0,
      "rarity": 0,
      "desc": "小时候在地上弹来弹去的玻璃珠子",
      "collected": true,
      "foundAt": "2026-07-11T10:30:00"
    },
    {
      "id": "movie_ticket",
      "name": "电影票根",
      "era": 0,
      "rarity": 1,
      "desc": "一张泛黄的老电影票，《少林寺》",
      "collected": false,
      "foundAt": null
    }
  ]
}
```

#### 2.6.2 上报收藏品掉落

```
POST /api/v1/collection/report-drop

Request:
{
  "itemId": "glass_marbles"
}

Response:
{
  "code": 200,
  "data": {
    "id": "glass_marbles",
    "name": "玻璃弹珠",
    "era": 0,
    "rarity": 0,
    "desc": "小时候在地上弹来弹去的玻璃珠子",
    "firstTime": true
  }
}
```

---

### 2.7 排行榜模块 `/api/v1/leaderboard`

#### 2.7.1 获取排行榜

```
GET /api/v1/leaderboard?type=coins&page=1&size=20

Response:
{
  "code": 200,
  "data": {
    "list": [
      {
        "rank": 1,
        "playerId": 10001,
        "nickname": "玩家A",
        "avatarUrl": "https://...",
        "score": 50000      // coins / reputation / collectionCount
      }
    ],
    "myRank": {
      "rank": 42,
      "score": 500
    }
  }
}
```

**排行类型**:
- `coins` — 财富榜
- `reputation` — 声望榜
- `collection` — 收集榜

---

### 2.8 广告模块 `/api/v1/ad`

#### 2.8.1 上报广告观看完成（激励视频）

```
POST /api/v1/ad/reward

Request:
{
  "adUnitId": "adunit-xxx",
  "rewardType": "coins"       // coins / double_income
}

Response:
{
  "code": 200,
  "data": {
    "reward": {
      "type": "coins",
      "amount": 100,
      "coins": 600
    }
  }
}
```

---

## 3. 接口调用频率限制

| 接口 | 限制 | 说明 |
|------|------|------|
| `/auth/login` | 10次/分钟 | 防暴力登录 |
| `/economy/buy-stock` | 30次/分钟 | 合理进货 |
| `/economy/checkout-batch` | 60次/分钟 | 高频结账 |
| `/store/place-item` | 60次/分钟 | 上架操作 |
| `/upgrade/purchase` | 20次/分钟 | 升级操作 |
| `/ad/reward` | 5次/分钟 | 广告奖励 |

---

## 4. WebSocket 接口（可选）

### 4.1 连接

```
ws://hostname/ws/game?token=<jwt_token>
```

### 4.2 服务端推送事件

```json
// 排行榜更新
{
  "type": "leaderboard_update",
  "data": { "type": "coins", "rank": 41 }
}

// 系统通知
{
  "type": "system_notice",
  "data": { "message": "周末双倍金币活动开始!" }
}

// 被顶号
{
  "type": "kick_out",
  "data": { "reason": "账号在其他设备登录" }
}
```

---

*本文档开发过程中接口可能调整。*
