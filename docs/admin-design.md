# 时光杂货店 — 后台管理系统设计文档

> 版本: 1.0
> 日期: 2026-07-11
> 前端: Vue 2 + Element UI + Vue Router + Vuex + Axios
> 后端: Spring Boot 3.x (与游戏服务共用) + MySQL + Redis
> 鉴权: 独立管理员 JWT (与玩家 Token 隔离)

---

## 1. 系统概述

后台管理系统用于运营人员管理游戏数据，包括：数据概览、玩家管理、游戏配置、交易审计、公告推送、管理员权限控制。

### 1.1 与游戏服务的关系

```
┌───────────────────────────────────────────────────────────┐
│                    Spring Boot 服务                         │
│                                                            │
│  ┌─────────────────────┐    ┌─────────────────────────┐   │
│  │   /api/v1/*         │    │   /admin/api/*           │   │
│  │   游戏客户端接口      │    │   后台管理接口            │   │
│  │   JWT (Player)      │    │   JWT (Admin)            │   │
│  │   Rate Limit: 宽松   │    │   Rate Limit: 严格       │   │
│  └────────┬────────────┘    └────────────┬────────────┘   │
│           │                              │                 │
│           └──────────┬───────────────────┘                 │
│                      ↓                                     │
│              Service 层（共用）                              │
│              MySQL + Redis                                  │
└───────────────────────────────────────────────────────────┘
```

---

## 2. 项目结构

```
game-admin/                          # Vue 2 后台前端
  package.json
  vue.config.js
  src/
    main.js                          # 入口
    App.vue                          # 根组件
    router/
      index.js                       # 路由配置
    store/
      index.js                       # Vuex store
      modules/
        user.js                      # 管理员登录状态
        app.js                       # 全局状态（侧栏、面包屑）
    api/
      request.js                     # Axios 封装 + 拦截器
      auth.js                        # 登录/登出
      dashboard.js                   # 概览数据
      player.js                      # 玩家管理
      config.js                      # 游戏配置
      transaction.js                 # 交易流水
      announcement.js                # 公告管理
      admin.js                       # 管理员管理
    views/
      login/
        index.vue                    # 登录页
      dashboard/
        index.vue                    # 数据概览仪表盘
      player/
        index.vue                    # 玩家列表
        detail.vue                   # 玩家详情
      config/
        items.vue                    # 商品配置
        eras.vue                     # 时代配置
        upgrades.vue                 # 升级配置
        customers.vue                # 顾客配置
        collections.vue              # 收藏品配置
      transaction/
        index.vue                    # 交易流水
      announcement/
        index.vue                    # 公告列表
        editor.vue                   # 公告编辑器
      admin/
        index.vue                    # 管理员列表
        role.vue                     # 角色管理
      system/
        settings.vue                 # 系统设置
    components/
      layout/
        Sidebar.vue                  # 侧边导航
        Navbar.vue                   # 顶部导航
        AppMain.vue                  # 主内容区
      common/
        Pagination.vue               # 分页组件
        ImageUpload.vue              # 图片上传
        JsonEditor.vue               # JSON 编辑器
    assets/
      styles/
        variables.scss               # 样式变量
        sidebar.scss                 # 侧栏样式
        common.scss                  # 通用样式
    utils/
      auth.js                        # Token 工具
      validate.js                    # 表单校验规则
      format.js                      # 格式化工具

game-server/                         # Spring Boot (新增后台模块)
  src/main/java/com/timestore/
    controller/admin/                # 后台管理 Controller
      AdminAuthController.java       # 后台登录
      DashboardController.java       # 数据概览
      PlayerManageController.java    # 玩家管理
      GameConfigController.java      # 游戏配置管理
      TransactionController.java     # 交易流水查询
      AnnouncementController.java    # 公告管理
      AdminUserController.java       # 管理员管理
      SystemController.java          # 系统设置
    service/admin/
      impl/
        AdminAuthServiceImpl.java
        DashboardServiceImpl.java
        PlayerManageServiceImpl.java
        GameConfigServiceImpl.java
        TransactionServiceImpl.java
        AnnouncementServiceImpl.java
        AdminUserServiceImpl.java
    entity/
      AdminUser.java                 # 管理员实体
      Announcement.java              # 公告实体
      AdminRole.java                 # 角色实体
      AdminLog.java                  # 操作日志
    mapper/
      AdminUserMapper.java
      AnnouncementMapper.java
      AdminLogMapper.java
    common/
      AdminAuthInterceptor.java      # 后台鉴权拦截器
      OperationLogAspect.java        # 操作日志 AOP
```

---

## 3. 功能模块

### 3.1 菜单结构

```
📊 数据概览
  └── 仪表盘

👥 玩家管理
  ├── 玩家列表
  └── 玩家详情 (通过列表进入)

⚙️ 游戏配置
  ├── 商品配置
  ├── 时代配置
  ├── 升级配置
  ├── 顾客配置
  └── 收藏品配置

📋 交易审计
  └── 交易流水

📢 运营管理
  ├── 公告管理
  └── 系统设置

🔐 系统管理
  ├── 管理员列表
  └── 操作日志
```

### 3.2 权限角色

| 角色 | 权限 |
|------|------|
| **超级管理员** | 全部权限 |
| **运营** | 数据概览 + 玩家管理 + 游戏配置 + 公告 |
| **客服** | 数据概览(只读) + 玩家管理(查看) |
| **审计** | 交易流水(只读) |

---

## 4. 页面详细设计

### 4.1 登录页

```
┌──────────────────────────────────────┐
│                                      │
│           🏪 时光杂货店               │
│           后台管理系统                 │
│                                      │
│   ┌──────────────────────────────┐   │
│   │  👤 用户名                    │   │
│   │  __________________________  │   │
│   │                              │   │
│   │  🔒 密码                     │   │
│   │  __________________________  │   │
│   │                              │   │
│   │  [ 登  录 ]                 │   │
│   └──────────────────────────────┘   │
│                                      │
└──────────────────────────────────────┘
```

### 4.2 仪表盘（首页）

```
┌──────────────────────────────────────────────────┐
│  📊 数据概览                        2026-07-11    │
├──────────────────────────────────────────────────┤
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐   │
│  │ 👤     │ │ 💰     │ │ 📦     │ │ 🔄     │   │
│  │ 总玩家  │ │ 总流水  │ │ 今日活跃│ │ 在线数  │   │
│  │ 12,580 │ │¥89万  │ │ 3,421  │ │ 1,028  │   │
│  └────────┘ └────────┘ └────────┘ └────────┘   │
│                                                   │
│  ┌─── 近7日新增玩家趋势 ──────────────────────┐   │
│  │  📈 折线图 (ECharts)                       │   │
│  └────────────────────────────────────────────┘   │
│                                                   │
│  ┌─── 近7日收入趋势 ─┐ ┌─── 时代分布 ─────────┐  │
│  │ 📈 折线图         │ │ 🥧 饼图: 80s/90s/00s │  │
│  └──────────────────┘ └───────────────────────┘  │
│                                                   │
│  ┌─── 今日交易量(小时) ──┐ ┌─── 热门商品 TOP10 ─┐ │
│  │ 📊 柱状图            │ │ 📋 排行榜列表       │ │
│  └─────────────────────┘ └─────────────────────┘ │
└──────────────────────────────────────────────────┘
```

### 4.3 玩家列表

```
┌──────────────────────────────────────────────────┐
│  玩家管理                                        │
├──────────────────────────────────────────────────┤
│  搜索: [🔍 玩家ID/昵称...]  时代: [全部▼]        │
│  注册时间: [起始日期] - [结束日期]                 │
│  [搜索] [重置] [导出Excel]                        │
├──────────────────────────────────────────────────┤
│  ID    │昵称   │等级│金币  │时代  │注册时间 │操作  │
│────────┼───────┼────┼──────┼─────┼────────┼──────│
│ 10001  │小明   │15  │12,580│90s  │07-01   │[详情]│
│ 10002  │小红   │8   │3,200 │80s  │07-03   │[详情]│
│ 10003  │大壮   │22  │45,000│00s  │06-28   │[详情]│
│  ...   │...    │... │...   │...  │...     │...   │
├──────────────────────────────────────────────────┤
│  共 12,580 条  [◀ 1 2 3 ... 629 ▶]  20条/页     │
└──────────────────────────────────────────────────┘
```

### 4.4 玩家详情

```
┌──────────────────────────────────────────────────┐
│  ←返回  玩家详情 - ID:10001                       │
├──────────────────────────────────────────────────┤
│  基本信息                                         │
│  ┌────────────────────────────────────────────┐  │
│  │ 头像  昵称: 小明   等级: 15                  │  │
│  │       注册: 2026-07-01  最后登录: 07-11     │  │
│  │       金币: 12,580  声望: 156  时代: 90s    │  │
│  │       总顾客: 320  总销售额: 8,500           │  │
│  └────────────────────────────────────────────┘  │
│                                                   │
│  店铺信息                                         │
│  ┌────────────────────────────────────────────┐  │
│  │ 货架数: 8  装饰: 霓虹灯招牌                  │  │
│  │ 升级: 货架容量Lv2 快捷收银Lv1 店面扩建Lv1    │  │
│  └────────────────────────────────────────────┘  │
│                                                   │
│  库存                                             │
│  ┌───商品────┬───数量───┬───价值───┐             │
│  │ 麦芽糖    │    15    │    45    │             │
│  │ 桔子汽水  │     8    │    32    │             │
│  │ ...       │   ...    │   ...    │             │
│  └───────────┴──────────┴──────────┘             │
│                                                   │
│  收藏品 (4/6)                                     │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐           │
│  │玻璃弹珠│ │电影票根│ │五分硬币│ │老照片 │           │
│  └──────┘ └──────┘ └──────┘ └──────┘           │
│                                                   │
│  最近交易 (最近20条)                               │
│  ┌────┬──────┬──────┬──────┬──────────┐         │
│  │类型 │商品  │金额  │金币变化│时间      │         │
│  ├────┼──────┼──────┼──────┼──────────┤         │
│  │销售 │麦芽糖│ +5   │500→505│07-11 10:30│       │
│  │进货 │麦芽糖│ -15  │505→490│07-11 10:25│       │
│  └────┴──────┴──────┴──────┴──────────┘         │
└──────────────────────────────────────────────────┘
```

### 4.5 商品配置

```
┌──────────────────────────────────────────────────┐
│  商品配置                          [+ 新增商品]   │
├──────────────────────────────────────────────────┤
│  筛选: 时代 [80s▼] 稀有度 [全部▼] [搜索]         │
├──────────────────────────────────────────────────┤
│  ID          │名称  │时代│进价│售价│稀有度│操作    │
│──────────────┼──────┼────┼────┼────┼──────┼───────│
│ candy_malt   │麦芽糖│80s │ 3  │ 5  │普通  │[编辑] │
│ soda_orange  │桔子汽水│80s│ 4  │ 7  │普通  │[编辑] │
│ toy_top      │陀螺  │80s │ 10 │ 20 │精良  │[编辑] │
│ radio_small  │收音机│80s │ 30 │ 84 │稀有  │[编辑] │
│ ...          │...   │... │... │... │...   │...    │
└──────────────────────────────────────────────────┘

编辑弹窗:
┌──────────────────────────────┐
│  编辑商品 - candy_malt       │
│                              │
│  商品ID: [candy_malt       ] │
│  名称:   [麦芽糖           ] │
│  时代:   [1980s ▾          ] │
│  稀有度: [普通 ▾           ] │
│  进价:   [3               ] │
│  标签:   [糖果] [怀旧] [+ ] │
│  图标:   [上传]              │
│                              │
│  [保存] [取消]               │
└──────────────────────────────┘
```

### 4.6 交易流水

```
┌──────────────────────────────────────────────────┐
│  交易流水                                        │
├──────────────────────────────────────────────────┤
│  筛选:                                            │
│  类型: [全部▼] 玩家ID: [____] 商品: [____]       │
│  日期: [起始] - [结束]                            │
│  [搜索] [导出CSV]                                 │
├──────────────────────────────────────────────────┤
│  ID   │玩家 │类型  │商品   │金额│金币变化  │时间  │
│───────┼─────┼──────┼───────┼────┼─────────┼──────│
│ 50001 │10001│销售  │麦芽糖  │ +5 │500→505  │10:30 │
│ 50000 │10001│进货  │麦芽糖*5│-15 │515→500  │10:25 │
│ 49999 │10002│升级  │货架扩容│-240│350→110  │10:20 │
│ 49998 │10003│销售  │BP机   │+224│800→1024 │10:18 │
│ ...   │...  │...   │...    │... │...      │...   │
├──────────────────────────────────────────────────┤
│  总流水: ¥892,410                                 │
│  共 1,248,300 条  [◀ 1 2 ... 62415 ▶]           │
└──────────────────────────────────────────────────┘
```

### 4.7 公告管理

```
┌──────────────────────────────────────────────────┐
│  公告管理                          [+ 新建公告]   │
├──────────────────────────────────────────────────┤
│  ┌──┬────────┬──────────┬──────┬──────┬──────┐  │
│  │ID│标题    │内容预览   │状态  │创建时间│操作  │  │
│  ├──┼────────┼──────────┼──────┼──────┼──────┤  │
│  │1 │周末双倍│本周末金币 │已发布│07-10 │[编辑]│  │
│  │  │金币活动│双倍...    │      │      │[下线]│  │
│  │2 │新商品  │90年代新商 │草稿  │07-09 │[编辑]│  │
│  │  │上线    │品已上线... │      │      │[发布]│  │
│  └──┴────────┴──────────┴──────┴──────┴──────┘  │
└──────────────────────────────────────────────────┘

公告编辑器:
┌──────────────────────────────────────┐
│  新建公告                            │
│                                      │
│  标题: [___________________________] │
│                                      │
│  内容:                                │
│  ┌────────────────────────────────┐  │
│  │  (富文本编辑器)                  │  │
│  │                                │  │
│  │                                │  │
│  └────────────────────────────────┘  │
│                                      │
│  类型: [通知▾]  (通知/活动/维护)      │
│  生效时间: [2026-07-11 10:00]       │
│  失效时间: [2026-07-13 23:59]       │
│                                      │
│  [保存草稿] [立即发布] [取消]         │
└──────────────────────────────────────┘
```

---

## 5. Vue 2 技术方案

### 5.1 依赖清单

```json
{
  "dependencies": {
    "vue": "^2.7.14",
    "vue-router": "^3.6.5",
    "vuex": "^3.6.2",
    "axios": "^1.6.0",
    "element-ui": "^2.15.14",
    "echarts": "^5.4.3",
    "vue-echarts": "^6.6.0",
    "dayjs": "^1.11.10",
    "nprogress": "^0.2.0",
    "vue-quill-editor": "^3.0.6",
    "xlsx": "^0.18.5"
  },
  "devDependencies": {
    "@vue/cli-service": "^5.0.8",
    "sass": "^1.69.0",
    "sass-loader": "^13.3.0",
    "eslint": "^8.50.0",
    "babel-eslint": "^10.1.0"
  }
}
```

### 5.2 路由设计

```javascript
// router/index.js
export const constantRoutes = [
  {
    path: '/login',
    component: () => import('@/views/login/index'),
    hidden: true,
  },
  {
    path: '/',
    component: Layout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        component: () => import('@/views/dashboard/index'),
        meta: { title: '数据概览', icon: 'el-icon-s-data', roles: ['admin','operator','cs'] },
      },
    ],
  },
  {
    path: '/player',
    component: Layout,
    meta: { title: '玩家管理', icon: 'el-icon-user' },
    children: [
      {
        path: 'index',
        component: () => import('@/views/player/index'),
        meta: { title: '玩家列表', roles: ['admin','operator','cs'] },
      },
      {
        path: 'detail/:id',
        component: () => import('@/views/player/detail'),
        hidden: true,
        meta: { title: '玩家详情', roles: ['admin','operator','cs'] },
      },
    ],
  },
  {
    path: '/config',
    component: Layout,
    meta: { title: '游戏配置', icon: 'el-icon-setting', roles: ['admin','operator'] },
    children: [
      { path: 'items',    component: ... , meta: { title: '商品配置' }},
      { path: 'eras',     component: ... , meta: { title: '时代配置' }},
      { path: 'upgrades', component: ... , meta: { title: '升级配置' }},
      { path: 'customers',component: ... , meta: { title: '顾客配置' }},
      { path: 'collections', component: ... , meta: { title: '收藏品配置' }},
    ],
  },
  // ... transaction, announcement, admin, system
];
```

### 5.3 Axios 封装

```javascript
// api/request.js
import axios from 'axios';
import store from '@/store';
import router from '@/router';
import { Message } from 'element-ui';

const service = axios.create({
  baseURL: process.env.VUE_APP_API_BASE + '/admin/api',
  timeout: 15000,
});

// 请求拦截器 - 注入 Admin Token
service.interceptors.request.use(
  config => {
    const token = store.getters.token;
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  error => Promise.reject(error)
);

// 响应拦截器
service.interceptors.response.use(
  response => {
    const res = response.data;
    if (res.code !== 200) {
      Message.error(res.message || '请求失败');
      if (res.code === 401) {
        store.dispatch('user/logout');
        router.push('/login');
      }
      return Promise.reject(new Error(res.message));
    }
    return res.data;
  },
  error => {
    Message.error(error.message || '网络错误');
    return Promise.reject(error);
  }
);

export default service;
```

### 5.4 Vuex Store 示例（管理员登录）

```javascript
// store/modules/user.js
const state = {
  token: localStorage.getItem('admin_token') || '',
  userInfo: JSON.parse(localStorage.getItem('admin_info') || '{}'),
};

const mutations = {
  SET_TOKEN(state, token) {
    state.token = token;
    localStorage.setItem('admin_token', token);
  },
  SET_USER_INFO(state, info) {
    state.userInfo = info;
    localStorage.setItem('admin_info', JSON.stringify(info));
  },
};

const actions = {
  async login({ commit }, { username, password }) {
    const data = await authApi.login({ username, password });
    commit('SET_TOKEN', data.token);
    commit('SET_USER_INFO', data.adminUser);
    return data;
  },
  async logout({ commit }) {
    await authApi.logout();
    commit('SET_TOKEN', '');
    commit('SET_USER_INFO', {});
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_info');
  },
};

export default { namespaced: true, state, mutations, actions };
```

---

## 6. 后端新增功能

### 6.1 鉴权体系

游戏与后台**鉴权隔离**：

| 维度 | 游戏端 | 后台端 |
|------|--------|--------|
| 登录接口 | `/api/v1/auth/login` | `/admin/api/auth/login` |
| Token 类型 | Player JWT | Admin JWT |
| Token Claims | `{playerId, openid}` | `{adminId, role, permissions}` |
| 拦截器 | `AuthInterceptor` | `AdminAuthInterceptor` |
| 认证方式 | 微信 code2Session | 用户名+密码 |

### 6.2 新增数据库表

见 `database-design.md` 补充的 4 张表：
- `admin_user` — 管理员账号
- `admin_role` — 角色权限
- `announcement` — 游戏公告
- `admin_log` — 操作审计日志

---

*后台管理系统与游戏服务共用 Spring Boot，通过独立的 `/admin/api/*` 路径隔离，生产环境建议 Nginx 对后台路径做 IP 白名单。*
