# 时光杂货店 — Redis 缓存设计文档

> 版本: 1.0
> Redis 版本: 7.x
> 客户端: Lettuce (Spring Data Redis)

---

## 1. 缓存架构总览

```
┌─────────────────────────────────────────────────────┐
│                    Redis 7.x                         │
│                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │  Token 缓存   │  │ 玩家状态缓存  │  │  排行榜     │ │
│  │  (Session)   │  │  (Player     │  │  (Sorted    │ │
│  │              │  │   State)     │  │   Set)      │ │
│  └──────────────┘  └──────────────┘  └────────────┘ │
│                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │  配置缓存     │  │  分布式锁     │  │  频率限制   │ │
│  │  (Config)    │  │  (RedLock)   │  │  (Rate      │ │
│  │              │  │              │  │   Limiter)  │ │
│  └──────────────┘  └──────────────┘  └────────────┘ │
│                                                      │
│  ┌──────────────┐  ┌──────────────┐                  │
│  │  在线玩家     │  │  数据统计     │                  │
│  │  (Online     │  │  (Analytics) │                  │
│  │   Players)   │  │              │                  │
│  └──────────────┘  └──────────────┘                  │
└─────────────────────────────────────────────────────┘
```

---

## 2. Key 设计规范

### 2.1 命名规范

```
{业务域}:{子域}:{唯一标识}

示例:
  token:access:10001          // 玩家10001的access token
  player:state:10001          // 玩家10001的游戏状态
  leaderboard:coins           // 财富排行榜
  config:items                // 商品配置
  lock:economy:10001          // 玩家10001的经济操作锁
  rate:buy_stock:10001        // 玩家10001进货频率
```

### 2.2 TTL 策略

| 缓存类型 | TTL | 策略 |
|----------|-----|------|
| Token | 24h | 与 JWT 有效期一致 |
| 玩家状态 | 30min | 操作时刷新，闲置过期 |
| 排行榜 | 5min | 定时刷新 |
| 游戏配置 | 1h | 后台修改时主动失效 |
| 分布式锁 | 10s | 防止死锁 |
| 频率限制 | 按窗口 | 滑动窗口 |
| 在线玩家 | 5min | 心跳续期 |
| 数据统计 | 1h | 定时刷新 |

---

## 3. 详细设计

### 3.1 Token 缓存

```
Key  : token:access:{playerId}
Type : String
Value: JWT Token 字符串
TTL  : 24h

Key  : token:refresh:{playerId}
Type : String
Value: Refresh Token
TTL  : 7d

Key  : token:blacklist:{jti}
Type : String
Value: "1"
TTL  : 到 Token 原定过期时间
```

**流程**:
1. 登录时生成 JWT，将 `token:access:{playerId}` 和 `token:refresh:{playerId}` 写入 Redis
2. 鉴权时先检查 Token 是否在黑名单，再查 Redis 确认有效
3. 退出登录/顶号时，将旧 Token 加入黑名单
4. Token 续期时更新 Redis 中的值

---

### 3.2 玩家状态缓存

```
Key  : player:state:{playerId}
Type : Hash
TTL  : 30min（每次操作刷新）

Hash Fields:
  coins               → 500
  reputation          → 42
  currentEra          → 0
  totalCustomersServed→ 15
  totalSales          → 320
  currentDay          → 3
```

**策略**:
- 玩家在线期间，状态数据存在 Redis Hash 中
- 每次经济操作（进货/结账/升级）直接更新 Redis
- 每 5 分钟异步批量同步到 MySQL
- 玩家离线 30 分钟后，数据从 Redis 淘汰，以 MySQL 为准
- 上线时从 MySQL 加载到 Redis

**数据一致性**:
```
写入路径:
  客户端 → API → Redis(更新) → MQ → MySQL(异步落盘)

读取路径:
  在线 → Redis → 命中返回
        → 未命中 → MySQL → 写入Redis → 返回
```

### 3.3 排行榜

```
Key  : leaderboard:coins
Type : Sorted Set
TTL  : 5min（定时刷新）

Member: playerId
Score : coins 数量

Key  : leaderboard:reputation
Type : Sorted Set
Member: playerId
Score : reputation 数量

Key  : leaderboard:collection
Type : Sorted Set
Member: playerId
Score : 收藏品数量
```

**更新策略**:
- 不实时更新（Sorted Set 增量更新性能差）
- 由定时任务每5分钟全量重建排行榜
- 重建时从 MySQL `player` 表读取 TOP 1000
- 减少实时写入压力

**查询示例**:
```java
// 获取财富榜 TOP 20
Set<ZSetOperations.TypedTuple<String>> top20 =
    redisTemplate.opsForZSet()
        .reverseRangeWithScores("leaderboard:coins", 0, 19);

// 获取我的排名
Long myRank = redisTemplate.opsForZSet()
    .reverseRank("leaderboard:coins", String.valueOf(playerId));
```

### 3.4 游戏配置缓存

```
Key  : config:items
Type : String (JSON)
Value: [{ id, name, era, tier, buyPrice, tags, ... }, ...]
TTL  : 1h

Key  : config:customers
Type : String (JSON)
Value: [{ type, name, weight, patience, budget, ... }, ...]
TTL  : 1h

Key  : config:upgrades:era:{eraId}
Type : String (JSON)
Value: [{ id, name, maxLevel, baseCost, ... }, ...]
TTL  : 1h

Key  : config:eras
Type : String (JSON)
Value: [{ id, name, yearRange, colors, ... }, ...]
TTL  : 1h

Key  : config:collections:era:{eraId}
Type : String (JSON)
Value: [{ id, name, rarity, desc, ... }, ...]
TTL  : 1h

Key  : config:version
Type : Hash
Fields:
  items       → 3
  customers   → 1
  upgrades    → 2
  eras        → 1
  collections → 1
```

**更新流程**:
```
管理后台修改配置
  ↓
更新 MySQL game_config 表，version+1
  ↓
更新 Redis 对应 config:xxx 缓存
  ↓
更新 config:version 中的对应字段
  ↓
客户端下次请求时检测到版本不一致 → 拉取新配置
```

### 3.5 分布式锁

```
Key  : lock:economy:{playerId}
Type : String
Value: 随机UUID（防止误删）
TTL  : 10s
```

**使用场景**:
- 防止同一玩家并发提交经济操作（进货/结账/升级）
- 防止货架操作的并发冲突

**实现**（Spring Data Redis + Lua 脚本）:

```java
public boolean tryLock(String lockKey, String lockValue, long timeoutSec) {
    // SET lockKey lockValue NX EX timeoutSec
    Boolean result = redisTemplate.opsForValue()
        .setIfAbsent(lockKey, lockValue, Duration.ofSeconds(timeoutSec));
    return Boolean.TRUE.equals(result);
}

public void unlock(String lockKey, String lockValue) {
    // Lua 脚本: 只有值匹配才删除
    String script = """
        if redis.call('get', KEYS[1]) == ARGV[1] then
            return redis.call('del', KEYS[1])
        else
            return 0
        end
        """;
    redisTemplate.execute(
        new DefaultRedisScript<>(script, Long.class),
        Collections.singletonList(lockKey), lockValue
    );
}
```

### 3.6 频率限制（Rate Limiter）

```
Key  : rate:{action}:{playerId}
Type : Sorted Set（滑动窗口）
TTL  : 窗口时长 + 1min
```

**实现（滑动窗口算法）**:

```java
public boolean isAllowed(String action, Long playerId, int maxRequests, long windowSec) {
    String key = "rate:" + action + ":" + playerId;
    long now = System.currentTimeMillis();
    long windowStart = now - windowSec * 1000;

    // 删除窗口外的记录
    redisTemplate.opsForZSet().removeRangeByScore(key, 0, windowStart);

    // 统计窗口内的请求数
    Long count = redisTemplate.opsForZSet().zCard(key);

    if (count != null && count >= maxRequests) {
        return false; // 触发限流
    }

    // 记录本次请求
    redisTemplate.opsForZSet().add(key, String.valueOf(now), now);
    redisTemplate.expire(key, Duration.ofSeconds(windowSec + 60));
    return true;
}
```

### 3.7 在线玩家

```
Key  : online:players
Type : Set
Value: playerId 集合
TTL  : 无（通过心跳检测清除）

Key  : online:heartbeat:{playerId}
Type : String
Value: 最后心跳时间戳
TTL  : 5min
```

**心跳流程**:
```
客户端每3分钟发送心跳
  ↓
服务端更新 online:heartbeat:{playerId} TTL=5min
  ↓
加入/更新 online:players Set
  ↓
定时任务每5分钟检查：
  - 过期的 heartbeat → 从 online:players 移除
  - 触发 player:state:{playerId} 同步到 MySQL
```

---

## 4. 缓存穿透/击穿/雪崩防护

| 问题 | 方案 | 实现 |
|------|------|------|
| **缓存穿透**（查不存在的数据） | 布隆过滤器 + 空值缓存 | 对 playerId 先过布隆过滤器；未见过的 key 缓存 null（TTL=1min） |
| **缓存击穿**（热点数据过期） | 互斥锁 / 永不过期 | 玩家状态用"读锁"防止同时回源 MySQL |
| **缓存雪崩**（大量 key 同时过期） | 随机 TTL | 所有 TTL 加 ±20% 随机偏差 |

```java
// 缓存穿透防护：先查布隆过滤器
public PlayerState getPlayerState(Long playerId) {
    if (!bloomFilter.mightContain(playerId)) {
        return null; // 一定不存在
    }
    // 查 Redis
    PlayerState state = redisTemplate.opsForHash()
        .entries("player:state:" + playerId);
    if (!state.isEmpty()) return state;

    // 缓存击穿防护：加锁回源
    String lockKey = "lock:state:" + playerId;
    String lockVal = UUID.randomUUID().toString();
    try {
        if (tryLock(lockKey, lockVal, 5)) {
            state = loadFromMySQL(playerId);
            cachePlayerState(playerId, state, 30 + ThreadLocalRandom.current().nextInt(6)); // TTL 30-36min
            return state;
        } else {
            Thread.sleep(100); // 等持锁者完成
            return getPlayerState(playerId); // 重试
        }
    } finally {
        unlock(lockKey, lockVal);
    }
}
```

---

## 5. 数据同步策略

### 5.1 Redis → MySQL 异步落盘

```
Redis 更新
  ↓
发消息到 Redis Stream (player:sync:stream)
  ↓
消费者批量读取（每5秒或累积50条）
  ↓
批量 UPDATE MySQL
```

### 5.2 配置更新推送

```
管理后台修改配置
  ↓
更新 MySQL + Redis
  ↓
Redis Pub/Sub 发布消息 (channel: config:update)
  ↓
所有服务节点收到通知 → 清除本地配置缓存
  ↓
下次请求重新从 Redis 加载
```

---

## 6. 监控指标

| 指标 | Key | 说明 |
|------|-----|------|
| 缓存在线命中率 | - | ≥ 95% |
| Redis 内存使用 | - | ≤ 可用内存的 70% |
| 分布式锁等待时间 | - | P99 ≤ 100ms |
| 限流触发次数 | rate 相关 key | 按 action 统计 |
| 在线玩家数 | online:players SCARD | 实时统计 |
| 数据同步延迟 | - | ≤ 5秒 |

---

*本文档在生产环境根据实际情况调整。*
