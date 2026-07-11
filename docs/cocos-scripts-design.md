# 时光杂货店 — Cocos Creator 脚本架构设计

> 版本: 1.0
> 引擎: Cocos Creator 3.8+
> 语言: TypeScript
> 架构模式: Manager 单例 + EventBus + Controller

---

## 1. 脚本架构概览

```
┌─────────────────────────────────────────────────────────┐
│                    core/ (核心单例)                       │
│  GameManager ──┬── NetworkManager                       │
│                ├── AuthManager                           │
│                ├── AudioManager                          │
│                ├── ConfigManager                         │
│                └── SaveManager                           │
├─────────────────────────────────────────────────────────┤
│                    store/ (店铺)                         │
│  StoreController ──┬── ShelfController                   │
│                    └── ShelfItem                         │
├─────────────────────────────────────────────────────────┤
│                    customer/ (顾客)                      │
│  CustomerSpawner ── CustomerController ── CustomerAI     │
├─────────────────────────────────────────────────────────┤
│                    economy/ (经济)                       │
│  EconomyController ── TransactionHandler                 │
├─────────────────────────────────────────────────────────┤
│                    ui/ (界面)                            │
│  TopBarUI / BottomBarUI / TabBarUI / SpeechBubbleUI     │
│  NotificationUI                                         │
│  panels/ (弹窗面板)                                     │
├─────────────────────────────────────────────────────────┤
│                    data/ (数据定义)                      │
│  ItemData / CustomerData / EraData / ...                │
├─────────────────────────────────────────────────────────┤
│                    utils/ (工具)                         │
│  EventBus / Pathfinding / Utils                         │
└─────────────────────────────────────────────────────────┘
```

---

## 2. 核心脚本详细设计

### 2.1 GameManager (游戏主控)

```typescript
// core/GameManager.ts
import { _decorator, Component, director } from 'cc';

@ccclass('GameManager')
export class GameManager extends Component {
  private static _instance: GameManager;

  // 游戏状态
  public gameState: GameState;
  public isPaused: boolean = false;
  public currentEra: number = 0;

  // 子管理器引用
  public networkManager: NetworkManager;
  public authManager: AuthManager;
  public configManager: ConfigManager;

  // ========== 生命周期 ==========
  onLoad() {
    GameManager._instance = this;
    cc.game.addPersistRootNode(this.node); // 常驻节点
  }

  async start() {
    await this.initManagers();
    await this.loadGameState();
    director.loadScene('MainScene');
  }

  // ========== 游戏循环 ==========
  update(dt: number) {
    if (this.isPaused) return;

    // 1. 顾客更新
    CustomerSpawner.instance?.update(dt);
    CustomerController.instance?.updateAll(dt);

    // 2. 经济结算（客户端预演，服务端权威）
    EconomyController.instance?.update(dt);

    // 3. UI 更新
    TopBarUI.instance?.updateDisplay();
  }

  // ========== 公共接口 ==========
  static get instance(): GameManager { return this._instance; }

  async loadGameState() {
    // 从服务端拉取完整状态 或 离线初始化
    const state = await this.networkManager.get('/api/v1/player/state');
    if (state) this.gameState = state;
  }

  transitionEra(newEra: number) {
    this.currentEra = newEra;
    EventBus.emit('era_changed', newEra);
    // 播放过渡动画
    // 更新场景配色
  }
}
```

### 2.2 NetworkManager (网络管理)

```typescript
// core/NetworkManager.ts
@ccclass('NetworkManager')
export class NetworkManager extends Component {
  private baseUrl: string = 'https://api.timestore.com/api/v1';
  private token: string = '';

  // HTTP 请求封装
  async get<T>(path: string): Promise<T | null> {
    return this.request<T>('GET', path);
  }

  async post<T>(path: string, body: any): Promise<T | null> {
    return this.request<T>('POST', path, body);
  }

  private async request<T>(
    method: string, path: string, body?: any
  ): Promise<T | null> {
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, this.baseUrl + path);
      xhr.setRequestHeader('Content-Type', 'application/json');
      if (this.token) {
        xhr.setRequestHeader('Authorization', `Bearer ${this.token}`);
      }
      xhr.onload = () => {
        if (xhr.status === 200) {
          const result = JSON.parse(xhr.responseText);
          resolve(result.data as T);
        } else if (xhr.status === 401) {
          AuthManager.instance?.refreshToken();
          resolve(null);
        } else {
          resolve(null);
        }
      };
      xhr.onerror = () => resolve(null);
      xhr.send(body ? JSON.stringify(body) : undefined);
    });
  }

  setToken(token: string) { this.token = token; }
}
```

### 2.3 EventBus (事件总线)

```typescript
// utils/EventBus.ts
export class EventBus {
  private static listeners: Map<string, Function[]> = new Map();

  static on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  static off(event: string, callback: Function) {
    const list = this.listeners.get(event);
    if (list) {
      const idx = list.indexOf(callback);
      if (idx >= 0) list.splice(idx, 1);
    }
  }

  static emit(event: string, ...args: any[]) {
    const list = this.listeners.get(event);
    if (list) list.forEach(cb => cb(...args));
  }
}

// 事件常量
export const GameEvents = {
  COINS_CHANGED:    'coins_changed',
  REPUTATION_CHANGED:'reputation_changed',
  CUSTOMER_ENTER:   'customer_enter',
  CUSTOMER_LEAVE:   'customer_leave',
  CUSTOMER_PAY:     'customer_pay',
  ERA_UNLOCKED:     'era_unlocked',
  ITEM_PLACED:      'item_placed',
  ITEM_REMOVED:     'item_removed',
  UPGRADE_DONE:     'upgrade_done',
  COLLECTIBLE_FOUND:'collectible_found',
  PANEL_OPEN:       'panel_open',
  PANEL_CLOSE:      'panel_close',
  STORE_EXPANDED:   'store_expanded',
};
```

### 2.4 CustomerAI (顾客状态机)

```typescript
// customer/CustomerAI.ts
export enum CustomerState {
  ENTERING,
  BROWSING,
  PICKING,
  QUEUING,
  PAYING,
  LEAVING_PAID,
  LEAVING_ANGRY,
  LEAVING_EMPTY,
}

@ccclass('CustomerAI')
export class CustomerAI extends Component {
  // 顾客属性
  public customerType: CustomerTypeData;
  public state: CustomerState = CustomerState.ENTERING;

  private patience: number = 45000;
  private patienceTimer: number = 0;
  private budget: number = 0;
  private basketSize: number = 0;
  private basket: ShelfItem[] = [];

  private movePath: Vec3[] = [];
  private phaseTimer: number = 0;
  private phaseDuration: number = 1500;

  // ========== 状态机 ==========
  update(dt: number) {
    this.patienceTimer += dt * 1000;
    if (this.patienceTimer >= this.patience) {
      this.changeState(CustomerState.LEAVING_ANGRY);
      return;
    }

    switch (this.state) {
      case CustomerState.ENTERING:  this.updateEntering(dt); break;
      case CustomerState.BROWSING:  this.updateBrowsing(dt); break;
      case CustomerState.PICKING:   this.updatePicking(dt);  break;
      case CustomerState.QUEUING:   this.updateQueuing(dt);  break;
      case CustomerState.PAYING:    this.updatePaying(dt);   break;
      case CustomerState.LEAVING_PAID:
      case CustomerState.LEAVING_ANGRY:
      case CustomerState.LEAVING_EMPTY:
        this.updateLeaving(dt); break;
    }
  }

  private changeState(newState: CustomerState) {
    this.state = newState;
    this.phaseTimer = 0;
  }

  // 进入店铺
  private updateEntering(dt: number) {
    this.moveAlongPath(dt);
    if (this.movePath.length === 0) {
      this.changeState(CustomerState.BROWSING);
      this.pickRandomShelf();
    }
  }

  // 浏览货架
  private updateBrowsing(dt: number) {
    this.moveAlongPath(dt);
    this.phaseTimer += dt;
    if (this.movePath.length === 0 && this.phaseTimer >= this.phaseDuration) {
      if (this.basket.length >= this.basketSize) {
        this.goToCounter();
      } else {
        this.tryPickItem();
      }
    }
  }

  // 挑选商品
  private updatePicking(dt: number) {
    this.phaseTimer += dt;
    if (this.phaseTimer >= this.phaseDuration) {
      this.finishPicking();
    }
  }

  // 排队结账
  private updateQueuing(dt: number) {
    this.moveAlongPath(dt);
    if (this.movePath.length === 0 && this.isNearCounter()) {
      if (this.basket.length > 0) {
        this.changeState(CustomerState.PAYING);
        this.phaseDuration = CustomerController.getCheckoutTime();
      } else {
        this.changeState(CustomerState.LEAVING_EMPTY);
      }
    }
  }

  // 正在付款
  private updatePaying(dt: number) {
    this.phaseTimer += dt;
    if (this.phaseTimer >= this.phaseDuration) {
      this.finishPayment();
    }
  }

  // 离开
  private updateLeaving(dt: number) {
    this.moveAlongPath(dt);
    if (this.movePath.length === 0) {
      CustomerController.instance?.removeCustomer(this);
    }
  }

  // ========== 行为方法 ==========
  private tryPickItem() {
    // 按标签偏好权重选货架
    const shelf = StoreController.instance?.getBestShelf(
      this.customerType.preferredTags
    );
    if (!shelf) {
      this.goToCounter();
      return;
    }

    // 走到货架旁
    this.moveTo(shelf.adjacentCell);
    this.changeState(CustomerState.PICKING);
    this.phaseDuration = 800 + Math.random() * 1200;
  }

  private finishPicking() {
    const shelf = this.getTargetShelf();
    if (!shelf) return;

    const item = shelf.pickItemForCustomer(this.customerType.preferredTags);
    if (item) {
      this.basket.push(item);
      EventBus.emit(GameEvents.ITEM_REMOVED, shelf, item);
    }

    if (this.basket.length >= this.basketSize) {
      this.goToCounter();
    } else {
      this.changeState(CustomerState.BROWSING);
    }
  }

  private finishPayment() {
    const totalBill = this.basket.reduce((sum, item) =>
      sum + item.getSellPrice(), 0);
    // 通过经济系统结算
    EconomyController.instance?.processCustomerSale(this, totalBill);
    this.changeState(CustomerState.LEAVING_PAID);
    this.moveTo(StoreController.instance?.doorCell);
  }

  // ========== 移动 ==========
  private moveAlongPath(dt: number) {
    if (this.movePath.length === 0) return;
    const target = this.movePath[0];
    const dir = target.clone().subtract(this.node.position);
    if (dir.length() < 2) {
      this.movePath.shift();
      if (this.movePath.length === 0) {
        this.node.position = target;
      }
    } else {
      const step = dir.normalize().multiplyScalar(this.customerType.speed * dt);
      this.node.position = this.node.position.add(step);
    }
  }

  private moveTo(cell: GridCell) {
    const from = StoreController.instance?.worldToGrid(this.node.position);
    this.movePath = Pathfinding.findPath(from, cell);
  }
}
```

### 2.5 ShelfController (货架控制)

```typescript
// store/ShelfController.ts
@ccclass('ShelfController')
export class ShelfController extends Component {
  public shelfData: ShelfData;
  public itemSlots: Node[] = [];

  onLoad() {
    // 初始化槽位
    this.itemSlots = this.node.children
      .filter(child => child.name.startsWith('slot_'));
  }

  // 摆放商品
  placeItem(itemId: string, slot?: number): boolean {
    const targetSlot = slot ?? this.findEmptySlot();
    if (targetSlot < 0) return false;

    const itemNode = instantiate(StoreItemPrefab);
    itemNode.getComponent(StoreItem).init(itemId);
    itemNode.parent = this.itemSlots[targetSlot];
    itemNode.position = Vec3.ZERO;

    this.shelfData.items[targetSlot] = itemId;
    EventBus.emit(GameEvents.ITEM_PLACED, this, targetSlot, itemId);
    return true;
  }

  // 取出商品
  removeItem(slot: number): string | null {
    const itemId = this.shelfData.items[slot];
    if (!itemId) return null;

    this.itemSlots[slot].destroyAllChildren();
    this.shelfData.items[slot] = null;
    return itemId;
  }

  // 按标签偏好选商品（供顾客AI调用）
  pickItemForCustomer(preferredTags: string[]): ShelfItem | null {
    const occupied = this.getOccupiedSlots();
    if (occupied.length === 0) return null;

    // 加权随机
    const weighted = occupied.map(slot => ({
      slot,
      itemId: this.shelfData.items[slot],
      weight: 1 + this.getTagMatchCount(this.shelfData.items[slot], preferredTags) * 3,
    }));

    const totalWeight = weighted.reduce((s, w) => s + w.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const w of weighted) {
      roll -= w.weight;
      if (roll <= 0) {
        this.removeItem(w.slot);
        return { itemId: w.itemId, shelf: this };
      }
    }
    return null;
  }

  private findEmptySlot(): number {
    return this.shelfData.items.findIndex(item => item === null);
  }

  private getOccupiedSlots(): number[] {
    return this.shelfData.items
      .map((item, idx) => item !== null ? idx : -1)
      .filter(idx => idx >= 0);
  }
}
```

### 2.6 EconomyController (经济控制)

```typescript
// economy/EconomyController.ts
@ccclass('EconomyController')
export class EconomyController extends Component {
  private static _instance: EconomyController;

  // ========== 进货 ==========
  async buyStock(itemId: string, quantity: number) {
    const result = await NetworkManager.instance?.post('/api/v1/economy/buy-stock', {
      itemId, quantity,
    });
    if (result) {
      GameManager.instance.gameState.coins = result.coins;
      GameManager.instance.gameState.inventory[itemId] = result.inventory[itemId];
      EventBus.emit(GameEvents.COINS_CHANGED, result.coins);
      NotificationUI.show(`进货成功! -${result.totalCost}💰`);
    }
  }

  // ========== 顾客结账 ==========
  async processCustomerSale(customer: CustomerAI, totalBill: number) {
    const result = await NetworkManager.instance?.post(
      '/api/v1/economy/checkout-batch', {
        sales: customer.basket.map(item => ({
          itemId: item.itemId,
          sellPrice: item.getSellPrice(),
          quantity: 1,
        })),
        tip: 0,
        customersServed: 1,
        nonce: Utils.generateNonce(),
      }
    );

    if (result) {
      GameManager.instance.gameState.coins = result.coins;
      GameManager.instance.gameState.reputation = result.reputation;

      // 金币飞出特效
      EffectsManager.playCoinEffect(customer.node.position);
      NotificationUI.showCoin(result.totalEarned, customer.node.position);

      // 检查时代解锁
      if (result.eraUnlocked) {
        GameManager.instance.transitionEra(result.eraUnlocked.eraId);
      }

      // 检查收藏品掉落
      if (result.collectibleDropped) {
        EventBus.emit(GameEvents.COLLECTIBLE_FOUND, result.collectibleDropped);
      }
    }
  }

  // ========== 服务端上架确认 ==========
  async confirmPlaceItem(shelfId: number, itemId: string, slot: number) {
    return NetworkManager.instance?.post('/api/v1/store/place-item', {
      shelfId, itemId, slot,
    });
  }

  static get instance(): EconomyController { return this._instance; }
}
```

### 2.7 StoreController (店铺总控)

```typescript
// store/StoreController.ts
@ccclass('StoreController')
export class StoreController extends Component {
  // 网格配置
  public gridCols: number = 10;
  public gridRows: number = 8;
  public cellSize: number = 75;

  // 关键位置
  public doorCell: GridCell = { col: 4, row: 0 };
  public counterCells: GridCell[] = [
    { col: 3, row: 5 }, { col: 4, row: 5 }, { col: 5, row: 5 }
  ];

  // 货架列表
  private shelves: ShelfController[] = [];

  // ========== 坐标转换 ==========
  gridToWorld(col: number, row: number): Vec3 {
    const startX = -(this.gridCols * this.cellSize) / 2 + this.cellSize / 2;
    const startY = this.gridRows * this.cellSize / 2 - this.cellSize / 2;
    return new Vec3(
      startX + col * this.cellSize,
      startY - row * this.cellSize,
      0
    );
  }

  worldToGrid(pos: Vec3): GridCell {
    const startX = -(this.gridCols * this.cellSize) / 2 + this.cellSize / 2;
    const startY = this.gridRows * this.cellSize / 2 - this.cellSize / 2;
    return {
      col: Math.round((pos.x - startX) / this.cellSize),
      row: Math.round((startY - pos.y) / this.cellSize),
    };
  }

  // ========== 货架管理 ==========
  registerShelf(shelf: ShelfController) {
    this.shelves.push(shelf);
  }

  getBestShelf(preferredTags: string[]): ShelfController | null {
    const stocked = this.shelves.filter(s => s.hasOccupiedSlots());
    if (stocked.length === 0) return null;
    // 按标签匹配权重选择...
    return stocked[0];
  }

  // ========== 寻路 ==========
  findPath(from: GridCell, to: GridCell): Vec3[] {
    const gridPath = Pathfinding.findPath(from, to, this.getWalkableGrid());
    return gridPath.map(cell => this.gridToWorld(cell.col, cell.row));
  }
}
```

---

## 3. UI 脚本设计

### 3.1 TopBarUI (顶部信息栏)

```typescript
// ui/TopBarUI.ts
@ccclass('TopBarUI')
export class TopBarUI extends Component {
  @property(Label) labelCoins: Label = null!;
  @property(Label) labelDiamond: Label = null!;
  @property(Label) labelReputation: Label = null!;
  @property(Label) labelDay: Label = null!;
  @property(Label) labelLevel: Label = null!;
  @property(ProgressBar) expBar: ProgressBar = null!;
  @property(ProgressBar) energyBar: ProgressBar = null!;
  @property(Button) btnTask: Button = null!;

  onLoad() {
    EventBus.on(GameEvents.COINS_CHANGED, this.onCoinsChanged, this);
    EventBus.on(GameEvents.REPUTATION_CHANGED, this.onRepChanged, this);
    this.btnTask.node.on(Button.EventType.CLICK, this.onTaskClick, this);
  }

  updateDisplay() {
    const state = GameManager.instance.gameState;
    this.labelCoins.string = Utils.formatNumber(state.coins);
    this.labelReputation.string = state.reputation.toString();
    this.labelDay.string = `第${state.currentDay}天`;
  }

  onCoinsChanged(coins: number) { this.labelCoins.string = Utils.formatNumber(coins); }
  onRepChanged(rep: number) { this.labelReputation.string = rep.toString(); }
  onTaskClick() { PanelManager.open('QuestPanel'); }
}
```

### 3.2 面板管理器

```typescript
// ui/PanelManager.ts
export class PanelManager {
  private static panels: Map<string, Node> = new Map();
  private static currentPanel: string | null = null;

  static register(name: string, node: Node) {
    this.panels.set(name, node);
    node.active = false;
  }

  static open(name: string) {
    if (this.currentPanel) this.close(this.currentPanel);
    const panel = this.panels.get(name);
    if (panel) {
      panel.active = true;
      // 入场动画
      tween(panel).to(0.3, { scale: new Vec3(1,1,1) }, { easing: 'backOut' }).start();
      this.currentPanel = name;
      GameManager.instance.isPaused = true;
      EventBus.emit(GameEvents.PANEL_OPEN, name);
    }
  }

  static close(name: string) {
    const panel = this.panels.get(name);
    if (panel) {
      tween(panel).to(0.2, { scale: new Vec3(0.9,0.9,0.9) })
        .call(() => { panel.active = false; }).start();
      this.currentPanel = null;
      GameManager.instance.isPaused = false;
      EventBus.emit(GameEvents.PANEL_CLOSE, name);
    }
  }
}
```

---

## 4. 数据流图

```
用户操作                    客户端处理                    服务端
────────                    ────────                    ────
点击[进货]按钮
  │
  ├──→ PanelManager.open('StockPanel')
  │      └── StockPanel 显示商品列表
  │
  点击商品 [进货+5]
  │
  ├──→ StockPanel.onBuyClick()
  │      ├── UI 立即反馈（按钮灰显，loading）
  │      └── EconomyController.buyStock(itemId, 5)
  │             ├── NetworkManager.post('/economy/buy-stock')
  │             │      └────── HTTPS ──────→ 服务端校验
  │             │                                ├── 扣金币
  │             │                                ├── 加库存
  │             │                                └── 返回最新状态
  │             │      ←──── 响应 ────────
  │             ├── 更新 gameState
  │             ├── EventBus.emit('coins_changed')
  │             │      └── TopBarUI 刷新金币
  │             └── NotificationUI.show('成功!')

点击货架空位
  │
  ├──→ ShelfController.onSlotClick()
  │      └── 弹出小菜单: [摆放] [取消]
  │
  选择 [摆放] → 选择库存商品
  │
  ├──→ ShelfController.placeItem(itemId, slot)
  │      ├── UI 立即显示商品精灵
  │      └── EconomyController.confirmPlaceItem(...)
  │             └── NetworkManager.post('/store/place-item')
  │                    └── 服务端确认 + 持久化
```

---

## 5. 数据结构 (TypeScript)

```typescript
// data/GameConfig.ts
export interface GameState {
  playerId: number;
  coins: number;
  reputation: number;
  currentEra: number;
  totalCustomersServed: number;
  totalSales: number;
  currentDay: number;
  store: StoreState;
  inventory: Record<string, number>;
  upgrades: Record<string, number>;
  collection: CollectionItem[];
  stats: GameStats;
}

export interface StoreState {
  id: number;
  cols: number;
  rows: number;
  counterCol: number;
  counterRow: number;
  doorCol: number;
  doorRow: number;
  decorations: string[];
  shelves: ShelfData[];
}

export interface ShelfData {
  id: number;
  col: number;
  row: number;
  capacity: number;
  items: (string | null)[];
}

export interface GridCell {
  col: number;
  row: number;
}

export interface ItemConfig {
  id: string;
  name: string;
  era: number;
  tier: number;
  buyPrice: number;
  tags: string[];
  spriteName: string;
}

export interface CustomerTypeData {
  type: string;
  name: string;
  weight: number;
  minEra: number;
  patience: number;
  budget: [number, number];
  basketMin: number;
  basketMax: number;
  speed: number;
  preferredTags: string[];
  spriteName: string;
}
```

---

## 6. Prefab 清单

| Prefab | 绑定脚本 | 用途 |
|--------|----------|------|
| Shelf | ShelfController | 货架+商品槽位 |
| Customer | CustomerAI | 顾客实体+状态机 |
| Shopkeeper | (Sprite only) | 店主展示 |
| StoreItem | StoreItem | 商品精灵 |
| CoinParticle | (Animation) | 金币特效 |
| Panel_Stock | StockPanel | 进货面板 |
| Panel_Upgrade | UpgradePanel | 升级面板 |
| Panel_Collection | CollectionPanel | 收藏图鉴 |

---

*本文档随着开发推进持续细化。*
