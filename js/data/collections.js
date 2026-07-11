// data/collections.js — Nostalgia collectible items
const COLLECTION_DATA = [
  // Era 0: 1980s
  { id: 'glass_marbles', name: '玻璃弹珠', era: 0, rarity: 0, desc: '小时候在地上弹来弹去的玻璃珠子' },
  { id: 'movie_ticket', name: '电影票根', era: 0, rarity: 1, desc: '一张泛黄的老电影票，《少林寺》' },
  { id: 'food_stamps', name: '粮票', era: 0, rarity: 1, desc: '计划经济时代的记忆，一斤面粉' },
  { id: 'old_coin', name: '五分硬币', era: 0, rarity: 0, desc: '能买一根冰棍的五分钱硬币' },
  { id: 'paper_cutout', name: '剪纸窗花', era: 0, rarity: 0, desc: '过年时贴在窗户上的红剪纸' },
  { id: 'old_photo', name: '黑白老照片', era: 0, rarity: 2, desc: '一张充满年代感的黑白全家福' },

  // Era 1: 1990s
  { id: 'tamagotchi', name: '电子宠物', era: 1, rarity: 1, desc: '当年风靡全校的电子宠物机' },
  { id: 'pager_card', name: 'BP机号码卡', era: 1, rarity: 1, desc: '写满传呼号码的小卡片' },
  { id: 'game_token', name: '街机币', era: 1, rarity: 0, desc: '街机厅里的游戏代币，拳皇97' },
  { id: 'sticker_photo', name: '大头贴', era: 1, rarity: 0, desc: '和朋友一起拍的大头贴照片' },
  { id: 'cd_cover', name: 'CD封面', era: 1, rarity: 0, desc: '一张流行歌曲CD的封面插页' },
  { id: 'phone_card', name: '电话IC卡', era: 1, rarity: 2, desc: '200电话卡，给远方的朋友打电话' },

  // Era 2: 2000s
  { id: 'qq_penguin', name: 'QQ公仔', era: 2, rarity: 1, desc: '腾讯QQ的企鹅毛绒玩偶' },
  { id: 'mp3_small', name: '迷你MP3', era: 2, rarity: 1, desc: '只有128MB的小MP3播放器' },
  { id: 'pop_star_card', name: '明星卡片', era: 2, rarity: 0, desc: '周杰伦的明星收藏卡片' },
  { id: 'nokia_faceplate', name: '诺基亚外壳', era: 2, rarity: 0, desc: '可以换壳的诺基亚手机彩壳' },
  { id: 'flash_drive', name: 'U盘', era: 2, rarity: 0, desc: '64MB的闪存U盘，当年可珍贵了' },
  { id: 'xbox_cd', name: '游戏光盘', era: 2, rarity: 2, desc: '一张正版游戏光盘，带着说明书' },
];

const RARITY_WEIGHTS = [60, 30, 10]; // common, uncommon, rare
const COLLECTION_DROP_BASE = 0.01;   // 1% base drop chance on purchase
const COLLECTION_DROP_HAPPY = 0.02;  // 2% on happy customer

// Pick a random collectible weighted by rarity for current era
function pickRandomCollectible(era) {
  const available = COLLECTION_DATA.filter(c => c.era === era);
  if (available.length === 0) return null;
  const totalWeight = available.reduce((sum, c) => sum + RARITY_WEIGHTS[c.rarity], 0);
  let roll = Math.random() * totalWeight;
  for (const c of available) {
    roll -= RARITY_WEIGHTS[c.rarity];
    if (roll <= 0) return c;
  }
  return available[0];
}
