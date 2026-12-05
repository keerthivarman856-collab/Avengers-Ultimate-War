export type HeroId =
  | 'iron_man'
  | 'thor'
  | 'hulk'
  | 'captain_america'
  | 'spider_man'
  | 'doctor_strange'
  | 'black_panther'
  | 'ant_man'
  | 'scarlet_witch'
  | 'vision';

export type ZoneId =
  | 'nyc'
  | 'wakanda'
  | 'forest'
  | 'desert'
  | 'enemy_base'
  | 'alien_planet'
  | 'space_orbit';

export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';

export type WeatherType = 'clear' | 'rain' | 'storm' | 'cosmic';

export type TouchControlsMode = 'auto' | 'on' | 'off';

export type GameScreen =
  | 'main_menu'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'hero_select'
  | 'story_mode'
  | 'upgrades'
  | 'achievements'
  | 'settings'
  | 'mission_complete'
  | 'victory_ending'
  | 'defeat';

export type EnemyType =
  | 'robot_sentry'
  | 'heavy_mech'
  | 'alien_warrior'
  | 'attack_drone'
  | 'mutated_beast'
  | 'elite_commander';

export type BossId =
  | 'loki_commander'
  | 'ultron_prime'
  | 'ebony_overlord'
  | 'obsidian_titan'
  | 'thanos_eternal';

export interface HeroSkin {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  emissive: string;
}

export interface HeroAbilityDef {
  id: string;
  name: string;
  description: string;
  cooldown: number;
  energyCost: number;
  type: 'projectile' | 'aoe' | 'buff' | 'mobility' | 'beam' | 'summon' | 'size' | 'phase' | 'telekinesis';
}

export interface HeroDef {
  id: HeroId;
  name: string;
  alias: string;
  role: string;
  color: string;
  accentColor: string;
  maxHp: number;
  maxEnergy: number;
  speed: number;
  jumpPower: number;
  attackPower: number;
  defense: number;
  canFly: boolean;
  canWebSwing?: boolean;
  scaleFactor: number;
  unlockCost: number;
  unlockedByDefault: boolean;
  bio: string;
  special1: HeroAbilityDef;
  special2: HeroAbilityDef;
  ultimate: HeroAbilityDef;
  movementPerk: string;
  skins: HeroSkin[];
  battleCry: string;
}

export interface DialogueLine {
  speaker: string;
  text: string;
}

export type MissionObjectiveType =
  | 'eliminate'
  | 'boss'
  | 'defend'
  | 'destroy_cores'
  | 'survive';

export interface MissionDef {
  id: number;
  chapter: 1 | 2 | 3 | 4 | 5;
  chapterTitle: string;
  title: string;
  zone: ZoneId;
  recommendedHero: HeroId;
  objectiveType: MissionObjectiveType;
  objectiveLabel: string;
  targetCount: number;
  enemyTypes: EnemyType[];
  bossId?: BossId;
  bossName?: string;
  xpReward: number;
  tokenReward: number;
  unlockHero?: HeroId;
  briefing: string;
  introDialogue: DialogueLine[];
  outroDialogue: DialogueLine[];
}

export interface SideMissionDef {
  id: string;
  title: string;
  zone: ZoneId;
  description: string;
  targetCount: number;
  xpReward: number;
  tokenReward: number;
  x: number;
  z: number;
}

export interface ZoneDef {
  id: ZoneId;
  name: string;
  subtitle: string;
  centerX: number;
  centerZ: number;
  baseY: number;
  radius: number;
  groundColor: string;
  accentColor: string;
  skyTint: string;
  defaultWeather: WeatherType;
  description: string;
  fastTravelLabel: string;
}

export interface BossDef {
  id: BossId;
  name: string;
  title: string;
  maxHp: number;
  scale: number;
  primaryColor: string;
  accentColor: string;
  emissiveColor: string;
  introQuote: string;
  defeatQuote: string;
}

export interface HeroUpgradeState {
  level: number;
  xp: number;
  powerRank: number;
  armorRank: number;
  energyRank: number;
  cooldownRank: number;
  selectedSkinId: string;
}

export interface GameSettings {
  quality: GraphicsQuality;
  musicVolume: number;
  sfxVolume: number;
  cameraSensitivity: number;
  touchControls: TouchControlsMode;
  dayNightSpeed: number;
  weatherOverride: WeatherType | 'dynamic';
  enforce16x9: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardTokens: number;
}

export interface SaveData {
  version: number;
  selectedHero: HeroId;
  unlockedHeroes: HeroId[];
  heroUpgrades: Record<HeroId, HeroUpgradeState>;
  tokens: number;
  totalXp: number;
  completedMissions: number[];
  highestMissionUnlocked: number;
  completedSideMissions: string[];
  collectedIds: string[];
  unlockedAchievements: string[];
  enemiesDefeated: number;
  bossesDefeated: number;
  lastZone: ZoneId;
  settings: GameSettings;
  lastSavedAt: number;
}

export interface LiveHudState {
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  ultimateCharge: number;
  comboCount: number;
  comboTimer: number;
  special1Cooldown: number;
  special1MaxCooldown: number;
  special2Cooldown: number;
  special2MaxCooldown: number;
  dodgeCooldown: number;
  isFlying: boolean;
  isBlocking: boolean;
  isPhasing: boolean;
  sizeState: 'normal' | 'tiny' | 'giant';
  currentZone: ZoneId;
  timeOfDayLabel: string;
  weather: WeatherType;
  lockedTargetName: string | null;
  lockedTargetHp: number;
  lockedTargetMaxHp: number;
  bossActive: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: number;
  } | null;
  activeObjective: {
    title: string;
    label: string;
    progress: number;
    target: number;
    timeRemaining?: number;
    isSideMission?: boolean;
  } | null;
  nearbyPrompt: string | null;
  playerX: number;
  playerZ: number;
  fps: number;
}

export interface MissionResult {
  missionId: number;
  title: string;
  xpEarned: number;
  tokensEarned: number;
  unlockedHero?: HeroId;
  isFinalMission: boolean;
  outroDialogue: DialogueLine[];
  durationSec: number;
}
