export type ScreenState =
  | 'LOADING'
  | 'START'
  | 'CHAR_SELECT'
  | 'STAGE_SELECT'
  | 'PLAYING'
  | 'VICTORY'
  | 'GAME_OVER';

export type HeroId = 'swordsman' | 'brawler' | 'archeress';

export type ZoneId =
  | 'village'
  | 'forest'
  | 'mountain'
  | 'cave'
  | 'river'
  | 'battlefield'
  | 'enemy_territory'
  | 'castle';

export type EnemyArchetype =
  | 'footman'
  | 'crossbowman'
  | 'cavalry'
  | 'armored_guard'
  | 'war_general'
  | 'enemy_king';

export type ItemCategory = 'weapon' | 'armor' | 'consumable';

export interface GameItem {
  id: string;
  name: string;
  englishName: string;
  category: ItemCategory;
  description: string;
  atkBonus?: number;
  defBonus?: number;
  hpBonus?: number;
  healHp?: number;
  restoreEnergy?: number;
  valueGold: number;
  rarity: 'common' | 'rare' | 'royal';
  colorHex: string;
}

export interface InventoryEntry {
  itemId: string;
  quantity: number;
}

export type SkillType = 'basic' | 'signature' | 'ultimate' | 'guard' | 'evade';

export interface HeroSkill {
  id: string;
  type: SkillType;
  name: string;
  englishName: string;
  description: string;
  energyCost: number;
  energyGain?: number;
  damageMultiplier: number;
  isAoe?: boolean;
  stunChance?: number;
  critBonus?: number;
  color: string;
}

export interface HeroDefinition {
  id: HeroId;
  name: string;
  title: string;
  description: string;
  portraitUrl: string;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  critChance: number;
  primaryColor: number;
  accentColor: number;
  weaponType: 'sword' | 'gauntlet' | 'bow';
  skills: HeroSkill[];
}

export interface ZoneConfig {
  id: ZoneId;
  index: number;
  name: string;
  englishName: string;
  subtitle: string;
  description: string;
  skyDayHex: number;
  skyNightHex: number;
  fogDayHex: number;
  fogNightHex: number;
  groundColorHex: number;
  accentColorHex: number;
  hasRiver?: boolean;
  hasWaterfall?: boolean;
  isCave?: boolean;
  hasVillageProps?: boolean;
  hasBattleProps?: boolean;
  hasCastleProps?: boolean;
  enemyPool: EnemyArchetype[];
  minEnemies: number;
  maxEnemies: number; // Strictly <= 4
  hasNpcToRescue?: {
    name: string;
    dialogue: string;
    questId: string;
  };
  zoneQuestIds: string[];
}

export interface EnemyDefinition {
  archetype: EnemyArchetype;
  name: string;
  title: string;
  maxHp: number;
  atk: number;
  def: number;
  expReward: number;
  goldMin: number;
  goldMax: number;
  bodyColor: number;
  armorColor: number;
  scale: number;
  isBoss?: boolean;
}

export interface ActiveEnemy {
  uid: string;
  archetype: EnemyArchetype;
  name: string;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  expReward: number;
  goldMin: number;
  goldMax: number;
  stunned: boolean;
  isBoss?: boolean;
  slotIndex: number;
  worldX: number;
  worldZ: number;
  alive: boolean;
}

export interface LootDropInstance {
  uid: string;
  kind: 'gold' | 'item';
  itemId?: string;
  goldAmount?: number;
  label: string;
  worldX: number;
  worldZ: number;
  collected: boolean;
}

export type QuestCategory = 'main' | 'side';
export type QuestGoalType =
  | 'defeat_enemies'
  | 'collect_gold'
  | 'rescue_npc'
  | 'reach_zone'
  | 'scout_zone'
  | 'defeat_boss';

export interface QuestDefinition {
  id: string;
  category: QuestCategory;
  title: string;
  description: string;
  goalType: QuestGoalType;
  targetZoneId?: ZoneId;
  targetCount: number;
  rewardGold: number;
  rewardExp: number;
  rewardItemId?: string;
}

export interface QuestProgressState {
  questId: string;
  accepted: boolean;
  completed: boolean;
  claimed: boolean;
  progress: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  points: number;
}

export interface DamagePopup {
  id: string;
  text: string;
  kind: 'damage' | 'crit' | 'heal' | 'energy' | 'gold' | 'block' | 'miss' | 'info';
  screenX: number;
  screenY: number;
}

export interface ScreenMarker {
  id: string;
  label: string;
  sublabel?: string;
  hp?: number;
  maxHp?: number;
  screenX: number;
  screenY: number;
  visible: boolean;
  kind: 'enemy' | 'npc' | 'loot' | 'portal';
  isTargeted?: boolean;
}

export interface MiniMapEntity {
  id: string;
  kind: 'player' | 'enemy' | 'npc' | 'loot' | 'portal';
  x: number;
  z: number;
}

export type TurnPhase = 'PLAYER_TURN' | 'ANIMATING' | 'ENEMY_TURN' | 'ZONE_CLEAR';

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  volume: number;
  dayNightMode: 'auto' | 'day' | 'night';
  graphicsQuality: 'high' | 'balanced';
}

export interface PlayerStats {
  level: number;
  exp: number;
  expToNext: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number; // Always 10
  gold: number;
  score: number;
  enemiesDefeated: number;
  npcsRescued: number;
  questsCompleted: number;
  equippedWeaponId: string | null;
  equippedArmorId: string | null;
  guarding: boolean;
  evading: boolean;
}

export interface SaveGameData {
  heroId: HeroId;
  currentZoneIndex: number;
  unlockedZoneIndex: number;
  player: PlayerStats;
  inventory: InventoryEntry[];
  quests: Record<string, QuestProgressState>;
  unlockedAchievements: string[];
  bestScore: number;
  savedAt: string;
}
