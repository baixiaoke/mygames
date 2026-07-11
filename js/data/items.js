// data/items.js — Stock item definitions
// eraMultiplier: buy/sell prices scaled by era inflation (era 0: 1.0, era 1: 1.4, era 2: 2.0)
// tier: 0=common, 1=uncommon, 2=rare
// profitMargins: tier0=1.6x, tier1=2.0x, tier2=2.8x

const ERA_INFLATION = [1.0, 1.4, 2.0];
const TIER_PROFIT_MULT = [1.6, 2.0, 2.8];

const ITEM_DATA = [
  // === Era 0: 1980s (10 items) ===
  { id: 'candy_malt', name: '麦芽糖', era: 0, tier: 0, buyPrice: 3, tags: ['candy', 'child'] },
  { id: 'soda_orange', name: '桔子汽水', era: 0, tier: 0, buyPrice: 4, tags: ['drink', 'fast'] },
  { id: 'notebook', name: '作业本', era: 0, tier: 0, buyPrice: 5, tags: ['stationery'] },
  { id: 'soap_bar', name: '香皂', era: 0, tier: 0, buyPrice: 6, tags: ['daily'] },
  { id: 'toy_top', name: '陀螺', era: 0, tier: 1, buyPrice: 10, tags: ['toy', 'child'] },
  { id: 'candy_jumping', name: '跳跳糖', era: 0, tier: 1, buyPrice: 8, tags: ['candy', 'child', 'nostalgia'] },
  { id: 'pencil_box', name: '铁皮铅笔盒', era: 0, tier: 1, buyPrice: 12, tags: ['stationery', 'nostalgia'] },
  { id: 'radio_small', name: '收音机', era: 0, tier: 2, buyPrice: 30, tags: ['luxury', 'rare'] },
  { id: 'camera_film', name: '胶卷相机', era: 0, tier: 2, buyPrice: 45, tags: ['luxury', 'rare', 'nostalgia'] },
  { id: 'thermos', name: '铁壳热水瓶', era: 0, tier: 1, buyPrice: 15, tags: ['daily', 'nostalgia'] },

  // === Era 1: 1990s (10 items) ===
  { id: 'instant_noodles', name: '方便面', era: 1, tier: 0, buyPrice: 5, tags: ['food', 'fast'] },
  { id: 'cassette_tape', name: '磁带', era: 1, tier: 0, buyPrice: 8, tags: ['music', 'nostalgia'] },
  { id: 'gameboy_card', name: '游戏卡带', era: 1, tier: 1, buyPrice: 20, tags: ['toy', 'child', 'nostalgia'] },
  { id: 'cola_can', name: '罐装可乐', era: 1, tier: 0, buyPrice: 4, tags: ['drink', 'fast'] },
  { id: 'bb_gun', name: 'BB弹枪', era: 1, tier: 1, buyPrice: 18, tags: ['toy', 'child'] },
  { id: 'walkman', name: '随身听', era: 1, tier: 2, buyPrice: 60, tags: ['music', 'luxury', 'nostalgia'] },
  { id: 'magic_cube', name: '魔方', era: 1, tier: 1, buyPrice: 14, tags: ['toy'] },
  { id: 'hair_clip', name: '蝴蝶发卡', era: 1, tier: 0, buyPrice: 7, tags: ['accessory'] },
  { id: 'pager', name: 'BP机', era: 1, tier: 2, buyPrice: 80, tags: ['luxury', 'rare', 'nostalgia'] },
  { id: 'comic_book', name: '漫画书', era: 1, tier: 0, buyPrice: 6, tags: ['book', 'child'] },

  // === Era 2: 2000s (10 items) ===
  { id: 'mp3_player', name: 'MP3播放器', era: 2, tier: 1, buyPrice: 30, tags: ['music', 'nostalgia'] },
  { id: 'mobile_phone', name: '翻盖手机', era: 2, tier: 2, buyPrice: 120, tags: ['luxury', 'rare', 'nostalgia'] },
  { id: 'chips_bag', name: '薯片', era: 2, tier: 0, buyPrice: 6, tags: ['food', 'fast'] },
  { id: 'cd_disc', name: 'CD唱片', era: 2, tier: 1, buyPrice: 22, tags: ['music'] },
  { id: 'yo_yo', name: '溜溜球', era: 2, tier: 0, buyPrice: 8, tags: ['toy', 'child'] },
  { id: 'digital_camera', name: '数码相机', era: 2, tier: 2, buyPrice: 100, tags: ['luxury', 'nostalgia'] },
  { id: 'sneakers', name: '名牌运动鞋', era: 2, tier: 1, buyPrice: 40, tags: ['accessory'] },
  { id: 'sticker_pack', name: '贴纸包', era: 2, tier: 0, buyPrice: 5, tags: ['stationery', 'child'] },
  { id: 'desk_lamp', name: '护眼台灯', era: 2, tier: 1, buyPrice: 25, tags: ['daily'] },
  { id: 'game_console', name: '掌上游戏机', era: 2, tier: 2, buyPrice: 150, tags: ['toy', 'luxury', 'nostalgia'] },
];

// Helper: get scaled prices for an item in a given era
function getItemPrices(item, era) {
  const inflate = ERA_INFLATION[Math.min(era, 2)];
  const profitMult = TIER_PROFIT_MULT[item.tier];
  const buy = Math.round(item.buyPrice * inflate);
  const sell = Math.round(item.buyPrice * inflate * profitMult);
  return { buy, sell, profit: sell - buy };
}

// Get all items available up to a given era
function getItemsForEra(era) {
  return ITEM_DATA.filter(item => item.era <= era);
}
