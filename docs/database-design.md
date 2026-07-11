# 时光杂货店 — 数据库设计文档

> 数据库: MySQL 8.0
> 引擎: InnoDB
> 字符集: utf8mb4
> 排序: utf8mb4_unicode_ci

---

## 1. ER 图

```
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│   player     │       │    store     │       │   shelf      │
├──────────────┤       ├──────────────┤       ├──────────────┤
│ id (PK)      │──1:1──│ id (PK)      │──1:N──│ id (PK)      │
│ openid       │       │ player_id    │       │ store_id     │
│ nickname     │       │ cols         │       │ col          │
│ avatar_url   │       │ rows         │       │ row          │
│ coins        │       │ counter_col  │       │ capacity     │
│ reputation   │       │ counter_row  │       │              │
│ current_era  │       │ door_col     │       └──────┬───────┘
│ total_custom │       │ door_row     │              │
│ total_sales  │       │ decorations  │              │
│ current_day  │       │ created_at   │              │ 1:N
│ created_at   │       │ updated_at   │         ┌────┴───────────┐
│ updated_at   │       └──────────────┘         │  shelf_item    │
└──────┬───────┘                                ├────────────────┤
       │                                        │ id (PK)        │
       │ 1:N                                    │ shelf_id       │
       │                                        │ slot           │
┌──────┴───────┐       ┌──────────────┐        │ item_id        │
│  inventory   │       │player_upgrade│        └────────────────┘
├──────────────┤       ├──────────────┤
│ id (PK)      │       │ id (PK)      │       ┌──────────────┐
│ player_id    │       │ player_id    │       │ collection   │
│ item_id      │       │ upgrade_id   │       ├──────────────┤
│ quantity     │       │ level        │       │ id (PK)      │
│ updated_at   │       │ updated_at   │       │ player_id    │
└──────────────┘       └──────────────┘       │ collectible  │
                                               │ found_at     │
┌──────────────┐                              └──────────────┘
│ transaction  │
├──────────────┤       ┌──────────────┐
│ id (PK)      │       │  ad_record   │
│ player_id    │       ├──────────────┤
│ type         │       │ id (PK)      │
│ item_id      │       │ player_id    │
│ amount       │       │ ad_unit_id   │
│ coins_before │       │ reward_type  │
│ coins_after  │       │ reward_amount│
│ created_at   │       │ created_at   │
└──────────────┘       └──────────────┘
```

---

## 2. 建表 SQL

### 2.1 player — 玩家表

```sql
CREATE TABLE `player` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT COMMENT '玩家ID',
  `openid`        VARCHAR(64)  NOT NULL COMMENT '微信 openid',
  `unionid`       VARCHAR(64)  DEFAULT NULL COMMENT '微信 unionid',
  `nickname`      VARCHAR(64)  DEFAULT '时光店主' COMMENT '昵称',
  `avatar_url`    VARCHAR(512) DEFAULT NULL COMMENT '头像URL',
  `coins`         INT          NOT NULL DEFAULT 500 COMMENT '金币',
  `reputation`    INT          NOT NULL DEFAULT 0 COMMENT '声望',
  `current_era`   TINYINT      NOT NULL DEFAULT 0 COMMENT '当前时代(0:80s,1:90s,2:00s)',
  `total_customers_served` INT NOT NULL DEFAULT 0 COMMENT '总服务顾客数',
  `total_sales`   INT          NOT NULL DEFAULT 0 COMMENT '总销售额',
  `current_day`   INT          NOT NULL DEFAULT 1 COMMENT '游戏天数',
  `last_login_at` DATETIME     DEFAULT NULL COMMENT '最后登录时间',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `deleted`       TINYINT      NOT NULL DEFAULT 0 COMMENT '逻辑删除',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_openid` (`openid`),
  KEY `idx_coins` (`coins`),
  KEY `idx_reputation` (`reputation`),
  KEY `idx_updated_at` (`updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='玩家表';
```

### 2.2 store — 店铺表

```sql
CREATE TABLE `store` (
  `id`            BIGINT  NOT NULL AUTO_INCREMENT,
  `player_id`     BIGINT  NOT NULL COMMENT '玩家ID',
  `cols`          INT     NOT NULL DEFAULT 8 COMMENT '网格列数',
  `rows`          INT     NOT NULL DEFAULT 10 COMMENT '网格行数',
  `counter_col`   INT     NOT NULL DEFAULT 4 COMMENT '收银台列',
  `counter_row`   INT     NOT NULL DEFAULT 8 COMMENT '收银台行',
  `door_col`      INT     NOT NULL DEFAULT 4 COMMENT '门列',
  `door_row`      INT     NOT NULL DEFAULT 0 COMMENT '门行',
  `decorations`   JSON    DEFAULT NULL COMMENT '已放置装饰ID列表',
  `created_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_player_id` (`player_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='店铺表';
```

### 2.3 shelf — 货架表

```sql
CREATE TABLE `shelf` (
  `id`            BIGINT   NOT NULL AUTO_INCREMENT,
  `store_id`      BIGINT   NOT NULL COMMENT '店铺ID',
  `col`           INT      NOT NULL COMMENT '网格列',
  `row`           INT      NOT NULL COMMENT '网格行',
  `capacity`      INT      NOT NULL DEFAULT 4 COMMENT '容量',
  `created_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_store_id` (`store_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='货架表';
```

### 2.4 shelf_item — 货架商品表

```sql
CREATE TABLE `shelf_item` (
  `id`            BIGINT   NOT NULL AUTO_INCREMENT,
  `shelf_id`      BIGINT   NOT NULL COMMENT '货架ID',
  `slot`          INT      NOT NULL COMMENT '格子位置(0-based)',
  `item_id`       VARCHAR(64) NOT NULL COMMENT '商品ID',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_shelf_slot` (`shelf_id`, `slot`),
  KEY `idx_item_id` (`item_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='货架商品表';
```

### 2.5 inventory — 玩家库存表

```sql
CREATE TABLE `inventory` (
  `id`            BIGINT   NOT NULL AUTO_INCREMENT,
  `player_id`     BIGINT   NOT NULL COMMENT '玩家ID',
  `item_id`       VARCHAR(64) NOT NULL COMMENT '商品ID',
  `quantity`      INT      NOT NULL DEFAULT 0 COMMENT '库存数量',
  `updated_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_player_item` (`player_id`, `item_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='玩家库存表';
```

### 2.6 player_upgrade — 玩家升级表

```sql
CREATE TABLE `player_upgrade` (
  `id`            BIGINT   NOT NULL AUTO_INCREMENT,
  `player_id`     BIGINT   NOT NULL COMMENT '玩家ID',
  `upgrade_id`    VARCHAR(64) NOT NULL COMMENT '升级ID',
  `level`         INT      NOT NULL DEFAULT 0 COMMENT '当前等级',
  `updated_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_player_upgrade` (`player_id`, `upgrade_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='玩家升级表';
```

### 2.7 collection — 收藏品表

```sql
CREATE TABLE `collection` (
  `id`              BIGINT   NOT NULL AUTO_INCREMENT,
  `player_id`       BIGINT   NOT NULL COMMENT '玩家ID',
  `collectible_id`  VARCHAR(64) NOT NULL COMMENT '收藏品ID',
  `found_at`        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '获得时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_player_collectible` (`player_id`, `collectible_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收藏品表';
```

### 2.8 transaction — 交易流水表

```sql
CREATE TABLE `transaction` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `player_id`     BIGINT       NOT NULL COMMENT '玩家ID',
  `type`          VARCHAR(32)  NOT NULL COMMENT '类型: BUY_STOCK/SELL_ITEM/UPGRADE/AD_REWARD/TIP',
  `item_id`       VARCHAR(64)  DEFAULT NULL COMMENT '关联商品ID',
  `amount`        INT          NOT NULL DEFAULT 0 COMMENT '金币变动(正=收入,负=支出)',
  `coins_before`  INT          NOT NULL COMMENT '变动前金币',
  `coins_after`   INT          NOT NULL COMMENT '变动后金币',
  `detail`        JSON         DEFAULT NULL COMMENT '详情(JSON)',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_player_time` (`player_id`, `created_at`),
  KEY `idx_type` (`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='交易流水表';
```

### 2.9 ad_record — 广告记录表

```sql
CREATE TABLE `ad_record` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `player_id`     BIGINT       NOT NULL COMMENT '玩家ID',
  `ad_unit_id`    VARCHAR(128) NOT NULL COMMENT '广告单元ID',
  `reward_type`   VARCHAR(32)  NOT NULL COMMENT '奖励类型',
  `reward_amount` INT          NOT NULL COMMENT '奖励数量',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_player_date` (`player_id`, `created_at`),
  KEY `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='广告记录表';
```

### 2.10 game_config — 游戏配置表（管理后台维护）

```sql
CREATE TABLE `game_config` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `config_key`    VARCHAR(64)  NOT NULL COMMENT '配置键',
  `config_value`  JSON         NOT NULL COMMENT '配置值(JSON)',
  `version`       INT          NOT NULL DEFAULT 1 COMMENT '版本号',
  `description`   VARCHAR(256) DEFAULT NULL COMMENT '描述',
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_config_key` (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='游戏配置表';
```

---

### 2.11 admin_user — 管理员账号表

```sql
CREATE TABLE `admin_user` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `username`      VARCHAR(32)  NOT NULL COMMENT '用户名',
  `password`      VARCHAR(128) NOT NULL COMMENT '密码(BCrypt加密)',
  `nickname`      VARCHAR(32)  NOT NULL DEFAULT '' COMMENT '昵称',
  `role`          VARCHAR(32)  NOT NULL DEFAULT 'operator' COMMENT '角色: super_admin/operator/cs/auditor',
  `avatar`        VARCHAR(256) DEFAULT NULL COMMENT '头像URL',
  `status`        TINYINT      NOT NULL DEFAULT 1 COMMENT '状态: 1启用 0禁用',
  `last_login_at` DATETIME     DEFAULT NULL COMMENT '最后登录时间',
  `last_login_ip` VARCHAR(64)  DEFAULT NULL COMMENT '最后登录IP',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员账号表';

-- 初始化超级管理员 (密码: admin123, BCrypt加密)
INSERT INTO `admin_user` (username, password, nickname, role)
VALUES ('admin', '$2a$10$...', '超级管理员', 'super_admin');
```

### 2.12 announcement — 公告表

```sql
CREATE TABLE `announcement` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `title`         VARCHAR(128) NOT NULL COMMENT '公告标题',
  `content`       TEXT         NOT NULL COMMENT '公告内容(HTML)',
  `type`          VARCHAR(16)  NOT NULL DEFAULT 'notice' COMMENT '类型: notice/activity/maintenance',
  `status`        VARCHAR(16)  NOT NULL DEFAULT 'draft' COMMENT '状态: draft/published/offline',
  `start_time`    DATETIME     DEFAULT NULL COMMENT '生效时间',
  `end_time`      DATETIME     DEFAULT NULL COMMENT '失效时间',
  `created_by`    BIGINT       NOT NULL COMMENT '创建人(admin_user.id)',
  `published_at`  DATETIME     DEFAULT NULL COMMENT '发布时间',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_status_time` (`status`, `start_time`),
  KEY `idx_created_by` (`created_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='公告表';
```

### 2.13 admin_log — 操作审计日志表

```sql
CREATE TABLE `admin_log` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `admin_id`      BIGINT       NOT NULL COMMENT '操作人ID',
  `admin_name`    VARCHAR(32)  NOT NULL COMMENT '操作人用户名',
  `action`        VARCHAR(16)  NOT NULL COMMENT '操作: CREATE/UPDATE/DELETE/PUBLISH',
  `module`        VARCHAR(32)  NOT NULL COMMENT '模块: config_items/player/adjust_coins/announcement',
  `target`        VARCHAR(128) DEFAULT NULL COMMENT '操作对象(如商品ID/玩家ID)',
  `detail`        TEXT         DEFAULT NULL COMMENT '操作详情(JSON)',
  `ip`            VARCHAR(64)  DEFAULT NULL COMMENT '操作IP',
  `user_agent`    VARCHAR(256) DEFAULT NULL COMMENT '浏览器UA',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_admin_time` (`admin_id`, `created_at`),
  KEY `idx_module` (`module`),
  KEY `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员操作日志表';
```

---

## 3. 索引设计说明

| 表 | 索引 | 类型 | 用途 |
|----|------|------|------|
| player | uk_openid | UNIQUE | 微信登录查用户 |
| player | idx_coins | NORMAL | 财富排行榜 |
| player | idx_reputation | NORMAL | 声望排行榜 |
| shelf_item | uk_shelf_slot | UNIQUE | 防止同一货架位重复 |
| inventory | uk_player_item | UNIQUE | 玩家库存唯一 |
| player_upgrade | uk_player_upgrade | UNIQUE | 玩家升级唯一 |
| collection | uk_player_collectible | UNIQUE | 防止重复收集 |
| transaction | idx_player_time | NORMAL | 交易流水查询 |
| ad_record | idx_player_date | NORMAL | 广告频控 |
| admin_user | uk_username | UNIQUE | 管理员登录名唯一 |
| announcement | idx_status_time | NORMAL | 当前生效公告查询 |
| admin_log | idx_admin_time | NORMAL | 按管理员查操作日志 |
| admin_log | idx_created_at | NORMAL | 按时间查日志 |

---

## 4. 数据量估算

| 表 | 预估行数（1万DAU） | 单行大小 | 总大小 |
|----|---------------------|----------|--------|
| player | 50,000 | ~200B | 10MB |
| store | 50,000 | ~150B | 7.5MB |
| shelf | 200,000 | ~80B | 16MB |
| shelf_item | 600,000 | ~80B | 48MB |
| inventory | 1,500,000 | ~80B | 120MB |
| player_upgrade | 350,000 | ~80B | 28MB |
| collection | 500,000 | ~80B | 40MB |
| transaction | 5,000,000 | ~150B | 750MB |
| ad_record | 500,000 | ~100B | 50MB |
| admin_user | ~50 | ~200B | <1MB |
| announcement | ~500 | ~1KB | 0.5MB |
| game_config | ~50 | ~1KB | <1MB |
| admin_log | ~100,000 | ~500B | 50MB |
| **合计** | ~8,850,000 | | ~**1.12GB** |

交易流水表需要定期归档（保留近3个月）。

---

## 5. 分库分表策略（后期扩展）

初期单库单表即可。当日活超过 10 万时考虑：

- **垂直拆分**: player/store 主库，transaction 独立库
- **水平拆分**: transaction 按月分表 `transaction_202607`
- **读写分离**: 主库写入 + 2+ 从库读取

---

*本文档随业务发展持续更新。*
