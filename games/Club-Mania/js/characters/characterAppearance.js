// Club Mania v1.5.0 — Deterministic Character Appearance & 14 Adult NPC Categories

export const HAIRSTYLES = [
  'short', 'spiky', 'mohawk', 'bob', 'ponytail', 'undercut', 'wavy', 'curly',
  'dreads', 'bun', 'twintails', 'side_sweep', 'pompadour', 'braids', 'afro', 'slick_back',
];

export const HAIR_COLORS = [
  '#191420', // Midnight Black
  '#3b2316', // Espresso Brown
  '#6f4528', // Chestnut
  '#c99b42', // Honey Blonde
  '#e7d4a8', // Platinum
  '#a63429', // Auburn Copper
  '#f34cb5', // Neon Magenta
  '#28e9f5', // Electric Cyan
  '#9c6bff', // Cyber Violet
  '#dce3f0', // Silver Ash
];

export const SKIN_TONES = [
  '#fce1d2', '#f3cbb3', '#e4b191', '#cfa07c',
  '#b67d59', '#945f3e', '#73462c', '#52311f',
];

export const OUTFIT_COMBINATIONS = [
  { id: 'neon_jacket', name: 'Neon Bomber', top: '#28e9f5', accent: '#f34cb5', bottom: '#17142b', style: 'jacket' },
  { id: 'velvet_dress', name: 'Velvet Cocktail', top: '#f34cb5', accent: '#ffc666', bottom: '#c22989', style: 'dress' },
  { id: 'street_hoodie', name: 'Midnight Hoodie', top: '#493558', accent: '#28e9f5', bottom: '#1d1b2f', style: 'hoodie' },
  { id: 'gold_blazer', name: 'VIP Gold Blazer', top: '#211d38', accent: '#ffc666', bottom: '#121024', style: 'suit' },
  { id: 'cyber_crop', name: 'Cyber Crop', top: '#9c6bff', accent: '#28e9f5', bottom: '#231d3b', style: 'crop' },
  { id: 'emerald_silk', name: 'Emerald Silk', top: '#218c6e', accent: '#64e8aa', bottom: '#132a28', style: 'dress' },
  { id: 'crimson_moto', name: 'Crimson Moto', top: '#c92a49', accent: '#ffc666', bottom: '#1a1524', style: 'jacket' },
  { id: 'ivory_suit', name: 'Ivory Executive', top: '#e2e6f3', accent: '#ffc666', bottom: '#25233d', style: 'suit' },
  { id: 'sunset_shirt', name: 'Sunset Satin', top: '#e86f51', accent: '#ffc666', bottom: '#231936', style: 'shirt' },
  { id: 'indigo_denim', name: 'Indigo Street', top: '#3b5bdb', accent: '#28e9f5', bottom: '#1c2541', style: 'jacket' },
  { id: 'plum_turtleneck', name: 'Plum Lounge', top: '#6d3b7d', accent: '#f34cb5', bottom: '#1a152e', style: 'shirt' },
  { id: 'mint_techwear', name: 'Mint Techwear', top: '#2ca58d', accent: '#64e8aa', bottom: '#141a29', style: 'hoodie' },
  { id: 'obsidian_tux', name: 'Obsidian Tux', top: '#181829', accent: '#28e9f5', bottom: '#0f101d', style: 'suit' },
  { id: 'coral_party', name: 'Coral Party', top: '#ff5c8a', accent: '#ffc666', bottom: '#2d1a38', style: 'crop' },
  { id: 'cobalt_club', name: 'Cobalt Club', top: '#2962ff', accent: '#28e9f5', bottom: '#131933', style: 'shirt' },
  { id: 'amber_retro', name: 'Amber Disco', top: '#d9822b', accent: '#ffc666', bottom: '#2b1d28', style: 'shirt' },
  { id: 'rose_sequin', name: 'Rose Sequin', top: '#d63384', accent: '#ffe0f0', bottom: '#361630', style: 'dress' },
  { id: 'slate_minimal', name: 'Slate Minimal', top: '#4a5568', accent: '#64e8aa', bottom: '#1a202c', style: 'jacket' },
  { id: 'violet_rave', name: 'Violet Rave', top: '#7950f2', accent: '#f34cb5', bottom: '#1d1436', style: 'crop' },
  { id: 'champagne_gala', name: 'Champagne Gala', top: '#d4a24c', accent: '#fff2cc', bottom: '#261d24', style: 'dress' },
];

export const FOOTWEAR_STYLES = [
  { id: 'sneakers', color: '#f1f5f9', sole: '#28e9f5', height: 2.5 },
  { id: 'boots', color: '#1e1b2e', sole: '#475569', height: 4.0 },
  { id: 'heels', color: '#f34cb5', sole: '#ffc666', height: 3.2 },
  { id: 'loafers', color: '#4a3228', sole: '#261812', height: 2.4 },
  { id: 'hightops', color: '#3b82f6', sole: '#ffffff', height: 3.5 },
  { id: 'cyber_boots', color: '#14172b', sole: '#28e9f5', height: 4.2 },
  { id: 'dress_shoes', color: '#12121f', sole: '#334155', height: 2.5 },
  { id: 'platforms', color: '#9c6bff', sole: '#f34cb5', height: 4.0 },
];

export const ACCESSORIES = [
  'acc_none',
  'acc_shades',
  'acc_neon_visor',
  'acc_headphones',
  'acc_crown',
  'acc_earrings',
  'acc_chain',
  'acc_scarf',
  'acc_cap',
  'acc_beret',
  'acc_choker',
  'acc_halo_ring',
];

export const EXPRESSIONS = [
  'neutral', 'happy', 'excited', 'laughing', 'flirty', 'surprised', 'annoyed', 'tired',
];

export const BODY_SILHOUETTES = [
  { id: 'slim', torsoW: 9.2, hipW: 8.6, shoulderW: 10.0, heightScale: 0.98, headScale: 1.02 },
  { id: 'athletic', torsoW: 10.6, hipW: 9.2, shoulderW: 11.8, heightScale: 1.03, headScale: 1.0 },
  { id: 'curvy', torsoW: 9.6, hipW: 11.0, shoulderW: 9.8, heightScale: 0.99, headScale: 1.02 },
  { id: 'broad', torsoW: 11.8, hipW: 10.8, shoulderW: 12.8, heightScale: 1.05, headScale: 0.98 },
];

export const NPC_CATEGORIES = [
  { id: 'regular_guest', label: 'Regular Guest', budgetMin: 80, budgetMax: 180, tier: 'regular', danceBias: 0.72, socialBias: 0.7 },
  { id: 'first_time_visitor', label: 'First-Time Visitor', budgetMin: 60, budgetMax: 140, tier: 'regular', danceBias: 0.65, socialBias: 0.6 },
  { id: 'fashion_enthusiast', label: 'Fashion Enthusiast', budgetMin: 120, budgetMax: 260, tier: 'regular', danceBias: 0.7, socialBias: 0.85 },
  { id: 'dancer', label: 'Dancer', budgetMin: 70, budgetMax: 150, tier: 'regular', danceBias: 0.96, socialBias: 0.65 },
  { id: 'social_butterfly', label: 'Social Butterfly', budgetMin: 90, budgetMax: 200, tier: 'regular', danceBias: 0.75, socialBias: 0.95 },
  { id: 'quiet_visitor', label: 'Quiet Visitor', budgetMin: 75, budgetMax: 160, tier: 'regular', danceBias: 0.35, socialBias: 0.3 },
  { id: 'food_lover', label: 'Food Lover', budgetMin: 110, budgetMax: 240, tier: 'regular', danceBias: 0.4, socialBias: 0.65 },
  { id: 'music_enthusiast', label: 'Music Enthusiast', budgetMin: 85, budgetMax: 190, tier: 'regular', danceBias: 0.88, socialBias: 0.55 },
  { id: 'influencer', label: 'Influencer', budgetMin: 160, budgetMax: 340, tier: 'rich', danceBias: 0.72, socialBias: 0.92 },
  { id: 'vip_guest', label: 'VIP Guest', budgetMin: 260, budgetMax: 520, tier: 'rich', danceBias: 0.58, socialBias: 0.75 },
  { id: 'celebrity', label: 'Celebrity', budgetMin: 450, budgetMax: 900, tier: 'celebrity', danceBias: 0.68, socialBias: 0.88 },
  { id: 'business_guest', label: 'Business Guest', budgetMin: 200, budgetMax: 420, tier: 'rich', danceBias: 0.42, socialBias: 0.72 },
  { id: 'party_organizer', label: 'Party Organizer', budgetMin: 180, budgetMax: 380, tier: 'rich', danceBias: 0.86, socialBias: 0.96 },
  { id: 'troublemaker', label: 'Troublemaker', budgetMin: 50, budgetMax: 120, tier: 'poor', danceBias: 0.55, socialBias: 0.45 },
];

export const NPC_CATEGORY_MAP = new Map(NPC_CATEGORIES.map((c) => [c.id, c]));

const ADULT_FIRST_NAMES = [
  'Nara', 'Bayu', 'Sela', 'Raka', 'Dina', 'Farhan', 'Mika', 'Tasha',
  'Kevin', 'Alina', 'Reno', 'Vina', 'Bima', 'Celine', 'Arga', 'Maya',
  'Leo', 'Sora', 'Nadia', 'Hendra', 'Elena', 'Damar', 'Kira', 'Yuda',
  'Zoe', 'Gilang', 'Tia', 'Owen', 'Laras', 'Fajar', 'Hana', 'Rizal',
];

export function hashString(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || 'club_mania');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function seededIndex(hash, salt, length) {
  const mixed = hashString(`${hash}:${salt}`);
  return mixed % length;
}

export function generateCharacterAppearance(seedOrId, overrides = {}) {
  const h = typeof seedOrId === 'number' ? (Math.floor(seedOrId * 9973) >>> 0) : hashString(seedOrId);
  const categoryId = overrides.categoryId || NPC_CATEGORIES[seededIndex(h, 'cat', NPC_CATEGORIES.length - 1)].id;
  const outfitCombo = overrides.outfitCombo || OUTFIT_COMBINATIONS[seededIndex(h, 'outfit', OUTFIT_COMBINATIONS.length)];
  const footwear = overrides.footwear || FOOTWEAR_STYLES[seededIndex(h, 'shoe', FOOTWEAR_STYLES.length)];
  const silhouette = overrides.silhouette || BODY_SILHOUETTES[seededIndex(h, 'body', BODY_SILHOUETTES.length)];
  const hairStyle = overrides.hairStyle || HAIRSTYLES[seededIndex(h, 'hairStyle', HAIRSTYLES.length)];
  const hairColor = overrides.hairColor || HAIR_COLORS[seededIndex(h, 'hairColor', HAIR_COLORS.length)];
  const skinTone = overrides.skinTone || SKIN_TONES[seededIndex(h, 'skin', SKIN_TONES.length)];

  // Give stylish accessories more often to VIP/celebrity/fashion/influencer guests
  const highStyle = ['fashion_enthusiast', 'influencer', 'vip_guest', 'celebrity', 'party_organizer'].includes(categoryId);
  const accIdx = highStyle
    ? 1 + seededIndex(h, 'acc', ACCESSORIES.length - 1)
    : (seededIndex(h, 'accChance', 10) < 4 ? 1 + seededIndex(h, 'acc', ACCESSORIES.length - 1) : 0);
  const accessory = overrides.accessory || ACCESSORIES[accIdx];

  const name = overrides.name || ADULT_FIRST_NAMES[seededIndex(h, 'name', ADULT_FIRST_NAMES.length)];

  return {
    id: String(seedOrId),
    name,
    categoryId,
    skinTone,
    hairStyle,
    hairColor,
    outfitId: outfitCombo.id,
    outfitTop: overrides.outfitTop || outfitCombo.top,
    outfitAccent: overrides.outfitAccent || outfitCombo.accent,
    outfitBottom: overrides.outfitBottom || outfitCombo.bottom,
    outfitStyle: overrides.outfitStyle || outfitCombo.style,
    footwearId: footwear.id,
    footwearColor: footwear.color,
    footwearSole: footwear.sole,
    footwearHeight: footwear.height,
    accessory,
    silhouetteId: silhouette.id,
    silhouette,
    expression: overrides.expression || 'neutral',
  };
}

export function ensureDistinctAppearance(appearance, existingAppearances = []) {
  if (!existingAppearances.length) return appearance;
  const recent = existingAppearances.slice(-6);
  const collides = recent.some(
    (other) => other && other.hairStyle === appearance.hairStyle && other.outfitId === appearance.outfitId
  );
  if (!collides) return appearance;
  const altSeed = `${appearance.id}_alt_${recent.length}`;
  return generateCharacterAppearance(altSeed, {
    categoryId: appearance.categoryId,
    name: appearance.name,
  });
}
