// data/customers.js — Customer type definitions
const CUSTOMER_TYPES = [
  {
    type: 'regular',
    name: '普通顾客',
    weight: 50,
    minEra: 0,
    patience: 45000,   // ms
    budget: [10, 25],
    basketMin: 1,
    basketMax: 2,
    speed: 80,         // px/s
    preferredTags: [],
    tipChanceMultiplier: 1.0,
    colors: { body: '#4a90d9', head: '#f5d5a0' },
  },
  {
    type: 'hurried',
    name: '匆忙顾客',
    weight: 25,
    minEra: 0,
    patience: 20000,
    budget: [5, 15],
    basketMin: 1,
    basketMax: 1,
    speed: 120,
    preferredTags: ['fast'],
    tipChanceMultiplier: 0.5,
    colors: { body: '#e67e22', head: '#f5d5a0' },
  },
  {
    type: 'bigspender',
    name: '大款',
    weight: 10,
    minEra: 0,
    patience: 60000,
    budget: [40, 100],
    basketMin: 3,
    basketMax: 5,
    speed: 55,
    preferredTags: ['luxury'],
    tipChanceMultiplier: 3.0,
    colors: { body: '#8e44ad', head: '#f5d5a0' },
  },
  {
    type: 'child',
    name: '小朋友',
    weight: 15,
    minEra: 0,
    patience: 30000,
    budget: [2, 8],
    basketMin: 1,
    basketMax: 1,
    speed: 90,
    preferredTags: ['candy', 'toy'],
    tipChanceMultiplier: 0.3,
    colors: { body: '#2ecc71', head: '#f5d5a0' },
  },
  {
    type: 'collector',
    name: '收藏家',
    weight: 0,  // Unlocked at era 1+
    minEra: 1,
    patience: 50000,
    budget: [50, 80],
    basketMin: 2,
    basketMax: 3,
    speed: 60,
    preferredTags: ['rare', 'nostalgia'],
    tipChanceMultiplier: 4.0,
    colors: { body: '#c0392b', head: '#f5d5a0' },
  },
];

// Get customer types available for current era, with their weights
function getCustomerTypesForEra(era) {
  return CUSTOMER_TYPES.filter(ct => ct.minEra <= era);
}

// Pick a random customer type weighted by their weight value
function pickRandomCustomerType(era) {
  const available = getCustomerTypesForEra(era);
  const totalWeight = available.reduce((sum, ct) => sum + ct.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const ct of available) {
    roll -= ct.weight;
    if (roll <= 0) return ct;
  }
  return available[0];
}
