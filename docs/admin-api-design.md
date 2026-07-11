# 时光杂货店 — 后台管理 API 设计文档

> 版本: 1.0
> 基础路径: `/admin/api`
> 鉴权方式: Admin JWT Token
> 数据格式: JSON

---

## 1. 通用响应体

```json
{
  "code": 200,
  "message": "success",
  "data": {},
  "timestamp": 1752234567890
}
```

## 2. 错误码

| 错误码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 参数错误 |
| 401 | 未登录 / Token 过期 |
| 403 | 无操作权限 |
| 20001 | 用户名或密码错误 |
| 20002 | 账号已被禁用 |
| 20003 | 配置ID已存在 |
| 20004 | 操作不允许（系统保护） |

---

## 3. 鉴权模块 `/admin/api/auth`

### 3.1 管理员登录

```
POST /admin/api/auth/login

Request:
{
  "username": "admin",
  "password": "admin123"
}

Response:
{
  "code": 200,
  "data": {
    "token": "eyJhbGciOi...",
    "adminUser": {
      "id": 1,
      "username": "admin",
      "nickname": "超级管理员",
      "role": "super_admin",
      "permissions": ["*"],
      "avatar": "https://..."
    }
  }
}
```

### 3.2 刷新 Token

```
POST /admin/api/auth/refresh

Request: { "token": "eyJ..." }
Response: { "code": 200, "data": { "token": "eyJ...", "expiresIn": 7200 } }
```

### 3.3 获取当前管理员信息

```
GET /admin/api/auth/me

Response:
{
  "code": 200,
  "data": {
    "id": 1, "username": "admin", "nickname": "超级管理员",
    "role": "super_admin", "permissions": ["*"]
  }
}
```

### 3.4 修改密码

```
PUT /admin/api/auth/password

Request:
{
  "oldPassword": "admin123",
  "newPassword": "newPass456"
}
```

---

## 4. 仪表盘 `/admin/api/dashboard`

### 4.1 核心指标

```
GET /admin/api/dashboard/summary

Response:
{
  "code": 200,
  "data": {
    "totalPlayers": 12580,
    "todayNewPlayers": 234,
    "todayActivePlayers": 3421,
    "onlinePlayers": 1028,
    "totalRevenue": 892410,        // 累计交易流水
    "todayRevenue": 12580,         // 今日流水
    "totalTransactions": 1248300,
    "avgRevenuePerPlayer": 70.9    // ARPU
  }
}
```

### 4.2 趋势数据

```
GET /admin/api/dashboard/trends?days=7

Response:
{
  "code": 200,
  "data": {
    "newPlayers": [     // 近7日新增
      { "date": "07-05", "count": 189 },
      { "date": "07-06", "count": 210 },
      ...
    ],
    "revenue": [        // 近7日收入
      { "date": "07-05", "amount": 11800 },
      ...
    ],
    "activeUsers": [    // 近7日活跃
      { "date": "07-05", "count": 3100 },
      ...
    ],
    "transactionsPerHour": [  // 今日每小时交易量
      { "hour": 0, "count": 42 },
      { "hour": 1, "count": 28 },
      ...
    ]
  }
}
```

### 4.3 数据分布

```
GET /admin/api/dashboard/distribution

Response:
{
  "code": 200,
  "data": {
    "eraDistribution": [
      { "era": 0, "name": "1980s", "count": 5120 },
      { "era": 1, "name": "1990s", "count": 4200 },
      { "era": 2, "name": "2000s", "count": 3260 }
    ],
    "topItems": [
      { "itemId": "candy_malt", "name": "麦芽糖", "soldCount": 15200 },
      { "itemId": "soda_orange", "name": "桔子汽水", "soldCount": 13800 },
      ...
    ]
  }
}
```

---

## 5. 玩家管理 `/admin/api/players`

### 5.1 玩家列表（分页+搜索）

```
GET /admin/api/players?page=1&size=20&keyword=小明&era=1&sort=coins_desc
     &startDate=2026-07-01&endDate=2026-07-11

Response:
{
  "code": 200,
  "data": {
    "total": 126,
    "page": 1,
    "size": 20,
    "list": [
      {
        "id": 10001,
        "nickname": "小明",
        "avatarUrl": "https://...",
        "level": 15,
        "coins": 12580,
        "reputation": 156,
        "currentEra": 1,
        "eraName": "1990年代",
        "totalCustomersServed": 320,
        "collectionCount": 4,
        "createdAt": "2026-07-01T10:00:00",
        "lastLoginAt": "2026-07-11T09:30:00",
        "status": "normal"       // normal / banned
      }
    ]
  }
}
```

### 5.2 玩家详情

```
GET /admin/api/players/{playerId}

Response:
{
  "code": 200,
  "data": {
    "profile": { ... },           // 基本信息
    "store": {
      "cols": 8, "rows": 10,
      "shelves": [ ... ],         // 货架+商品
      "decorations": ["decoration_neon"]
    },
    "inventory": { "candy_malt": 15, ... },
    "upgrades": { "shelf_capacity": 2, ... },
    "collection": [ { "id": "glass_marbles", "foundAt": "..." } ],
    "recentTransactions": [ ... ]  // 最近20条交易
  }
}
```

### 5.3 封禁/解封玩家

```
PUT /admin/api/players/{playerId}/status

Request:
{
  "status": "banned",            // normal / banned
  "reason": "违规操作"
}

Response:
{ "code": 200, "data": { "status": "banned" } }
```

### 5.4 修改玩家金币（补偿/处罚）

```
POST /admin/api/players/{playerId}/adjust-coins

Request:
{
  "amount": -500,                 // 正=补偿，负=扣除
  "reason": "处罚：利用漏洞刷金币"
}

Response:
{ "code": 200, "data": { "coinsBefore": 12580, "coinsAfter": 12080 } }
```

### 5.5 导出玩家数据

```
GET /admin/api/players/export?era=1&startDate=2026-07-01&endDate=2026-07-11

Response: Excel 文件流
Headers: Content-Type: application/vnd.ms-excel
```

---

## 6. 游戏配置 `/admin/api/config`

### 6.1 商品配置

```
GET    /admin/api/config/items?era=0                     # 商品列表
GET    /admin/api/config/items/{itemId}                  # 商品详情
POST   /admin/api/config/items                          # 新增商品
PUT    /admin/api/config/items/{itemId}                  # 编辑商品
DELETE /admin/api/config/items/{itemId}                  # 删除商品（软删除）

Request (新增/编辑):
{
  "id": "new_item_01",
  "name": "新商品",
  "era": 0,
  "tier": 0,
  "buyPrice": 5,
  "tags": ["food", "daily"],
  "spriteUrl": "https://...",
  "enabled": true
}
```

### 6.2 时代配置

```
GET    /admin/api/config/eras
PUT    /admin/api/config/eras/{eraId}

Request:
{
  "unlockCost": 3000,
  "unlockReputation": 100,
  "unlockCustomersServed": 50,
  "colors": {
    "floor": "#d4a574",
    "wall": "#f5e6ca",
    ...
  }
}
```

### 6.3 升级配置

```
GET    /admin/api/config/upgrades
PUT    /admin/api/config/upgrades/{upgradeId}

Request:
{
  "baseCost": 150,
  "growthFactor": 1.6,
  "maxLevel": 5,
  "effect": { "type": "shelfCapacity", "valuePerLevel": 2 }
}
```

### 6.4 顾客配置

```
GET    /admin/api/config/customers
PUT    /admin/api/config/customers/{type}

Request:
{
  "weight": 50,
  "patience": 45000,
  "budget": [10, 25],
  "basketMin": 1,
  "basketMax": 2,
  "speed": 80,
  "preferredTags": ["food"]
}
```

### 6.5 收藏品配置

```
GET    /admin/api/config/collections
POST   /admin/api/config/collections
PUT    /admin/api/config/collections/{id}
DELETE /admin/api/config/collections/{id}

Request:
{
  "id": "new_collectible",
  "name": "新收藏品",
  "era": 0,
  "rarity": 1,
  "desc": "一段描述..."
}
```

### 6.6 配置版本管理

```
POST /admin/api/config/publish

// 将所有待发布的配置变更打包为一个新版本
// → Redis config:version 各字段 +1
// → 客户端下次请求检测到版本更新 → 拉取最新配置

Response:
{ "code": 200, "data": { "newVersion": { "items": 4, "customers": 2 } } }
```

---

## 7. 交易流水 `/admin/api/transactions`

### 7.1 交易列表

```
GET /admin/api/transactions?page=1&size=20
    &playerId=10001&type=sell&itemId=candy_malt
    &startDate=2026-07-01&endDate=2026-07-11

Response:
{
  "code": 200,
  "data": {
    "total": 1248300,
    "totalAmount": 892410,
    "list": [
      {
        "id": 50001,
        "playerId": 10001,
        "playerName": "小明",
        "type": "SELL_ITEM",
        "typeName": "销售",
        "itemId": "candy_malt",
        "itemName": "麦芽糖",
        "amount": 5,
        "coinsBefore": 500,
        "coinsAfter": 505,
        "detail": "{\"shelfId\":1,\"slot\":0}",
        "createdAt": "2026-07-11T10:30:00"
      }
    ]
  }
}
```

### 7.2 交易统计

```
GET /admin/api/transactions/stats?startDate=2026-07-01&endDate=2026-07-11

Response:
{
  "code": 200,
  "data": {
    "totalTransactions": 1248300,
    "totalRevenue": 892410,
    "byType": [
      { "type": "BUY_STOCK", "name": "进货", "count": 320000, "amount": -1850000 },
      { "type": "SELL_ITEM", "name": "销售", "count": 800000, "amount": 2650000 },
      { "type": "UPGRADE",  "name": "升级", "count": 50000,  "amount": -420000 },
      { "type": "TIP",      "name": "小费", "count": 78300,  "amount": 892000 }
    ]
  }
}
```

### 7.3 导出流水

```
GET /admin/api/transactions/export?startDate=2026-07-01&endDate=2026-07-11

Response: CSV/Excel 文件流
```

---

## 8. 公告管理 `/admin/api/announcements`

### 8.1 公告列表

```
GET /admin/api/announcements?page=1&size=20&status=published

Response:
{
  "code": 200,
  "data": {
    "total": 15,
    "list": [
      {
        "id": 1,
        "title": "周末双倍金币活动",
        "content": "<p>本周末金币双倍...</p>",
        "type": "activity",              // notice / activity / maintenance
        "status": "published",           // draft / published / offline
        "startTime": "2026-07-12T00:00:00",
        "endTime": "2026-07-13T23:59:59",
        "createdBy": "admin",
        "createdAt": "2026-07-10T14:00:00",
        "publishedAt": "2026-07-10T14:05:00"
      }
    ]
  }
}
```

### 8.2 创建/编辑公告

```
POST   /admin/api/announcements          # 创建
PUT    /admin/api/announcements/{id}      # 编辑

Request:
{
  "title": "周末双倍金币活动",
  "content": "<p>本周末所有商品金币收益双倍！</p>",
  "type": "activity",
  "startTime": "2026-07-12T00:00:00",
  "endTime": "2026-07-13T23:59:59"
}
```

### 8.3 发布/下线公告

```
PUT /admin/api/announcements/{id}/status

Request:
{
  "status": "published"      // draft → published / published → offline
}
```

### 8.4 删除公告

```
DELETE /admin/api/announcements/{id}
```

---

## 9. 系统管理 `/admin/api/system`

### 9.1 管理员列表

```
GET /admin/api/system/admins?page=1&size=20

Response:
{
  "code": 200,
  "data": {
    "total": 8,
    "list": [
      {
        "id": 1,
        "username": "admin",
        "nickname": "超级管理员",
        "role": "super_admin",
        "status": "active",
        "lastLoginAt": "2026-07-11T09:00:00",
        "createdAt": "2026-06-01T00:00:00"
      }
    ]
  }
}
```

### 9.2 创建/编辑管理员

```
POST   /admin/api/system/admins
PUT    /admin/api/system/admins/{id}

Request:
{
  "username": "operator01",
  "password": "123456",         // 新建时必填，编辑时可选
  "nickname": "运营小王",
  "role": "operator"
}
```

### 9.3 启用/禁用管理员

```
PUT /admin/api/system/admins/{id}/status

Request: { "status": "disabled" }
```

### 9.4 操作日志

```
GET /admin/api/system/logs?page=1&size=20&adminId=1&action=delete
    &startDate=2026-07-01&endDate=2026-07-11

Response:
{
  "code": 200,
  "data": {
    "total": 3200,
    "list": [
      {
        "id": 1,
        "adminId": 1,
        "adminName": "admin",
        "action": "UPDATE",
        "module": "config_items",
        "target": "candy_malt",
        "detail": "修改商品进价: 3 → 5",
        "ip": "192.168.1.100",
        "createdAt": "2026-07-11T10:00:00"
      }
    ]
  }
}
```

### 9.5 系统设置

```
GET /admin/api/system/settings

Response:
{
  "code": 200,
  "data": {
    "maintenanceMode": false,
    "maintenanceMessage": "系统维护中，预计1小时后恢复",
    "maxActivePlayers": 10000,
    "registerEnabled": true,
    "adEnabled": true
  }
}

PUT /admin/api/system/settings

Request: { "maintenanceMode": true, "maintenanceMessage": "..." }
```

---

## 10. 接口权限矩阵

| 接口路径 | super_admin | operator | cs | auditor |
|----------|:-----------:|:--------:|:--:|:-------:|
| `/auth/*` | ✓ | ✓ | ✓ | ✓ |
| `/dashboard/*` | ✓ | ✓ | ✓ | - |
| `/players/list` | ✓ | ✓ | ✓ | ✓ |
| `/players/{id}` | ✓ | ✓ | ✓ | ✓ |
| `/players/{id}/status` | ✓ | - | - | - |
| `/players/{id}/adjust-coins` | ✓ | ✓ | - | - |
| `/config/items` (写) | ✓ | ✓ | - | - |
| `/config/items` (读) | ✓ | ✓ | ✓ | - |
| `/config/eras` (写) | ✓ | ✓ | - | - |
| `/config/upgrades` (写) | ✓ | ✓ | - | - |
| `/config/customers` (写) | ✓ | ✓ | - | - |
| `/config/collections` (写) | ✓ | ✓ | - | - |
| `/config/publish` | ✓ | ✓ | - | - |
| `/transactions/*` | ✓ | ✓ | - | ✓ |
| `/announcements` (写) | ✓ | ✓ | - | - |
| `/announcements` (读) | ✓ | ✓ | ✓ | ✓ |
| `/system/admins` | ✓ | - | - | - |
| `/system/logs` | ✓ | - | - | - |
| `/system/settings` | ✓ | ✓ | - | - |

---

*后台接口权限通过 AdminAuthInterceptor + @RequirePermission 注解实现。*
