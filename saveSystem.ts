import { HEROES, HERO_LIST } from '../data/heroes';
import { ACHIEVEMENTS } from '../data/missions';
import { GameSettings, HeroId, HeroUpgradeState, SaveData } from '../types/game';

const SAVE_KEY = 'avengers_ultimate_war_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  quality: 'HIGH',
  musicVolume: 0.45,
  sfxVolume: 0.72,
  cameraSensitivity: 1.0,
  touchControls: 'auto',
  dayNightSpeed: 1.0,
  weatherOverride: 'dynamic',
  enforce16x9: false,
};

function createDefaultUpgrades(): Record<HeroId, HeroUpgradeState> {
  const upgrades = {} as Record<HeroId, HeroUpgradeState>;
  for (const hero of HERO_LIST) {
    upgrades[hero.id] = {
      level: 1,
      xp: 0,
      powerRank: 1,
      armorRank: 1,
      energyRank: 1,
      cooldownRank: 1,
      selectedSkinId: hero.skins[0].id,
    };
  }
  return upgrades;
}

export function createInitialSaveData(): SaveData {
  return {
    version: 2,
    selectedHero: 'iron_man',
    unlockedHeroes: HERO_LIST.filter((h) => h.unlockedByDefault).map((h) => h.id),
    heroUpgrades: createDefaultUpgrades(),
    tokens: 120,
    totalXp: 0,
    completedMissions: [],
    highestMissionUnlocked: 1,
    completedSideMissions: [],
    collectedIds: [],
    unlockedAchievements: [],
    enemiesDefeated: 0,
    bossesDefeated: 0,
    lastZone: 'nyc',
    settings: { ...DEFAULT_SETTINGS },
    lastSavedAt: Date.now(),
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = createInitialSaveData();

    const mergedUpgrades = { ...base.heroUpgrades };
    if (parsed.heroUpgrades) {
      for (const h of HERO_LIST) {
        if (parsed.heroUpgrades[h.id]) {
          mergedUpgrades[h.id] = {
            ...base.heroUpgrades[h.id],
            ...parsed.heroUpgrades[h.id],
          };
        }
      }
    }

    const migratedSettings: GameSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
    };
    // Migrate v1 saves that had letterbox enabled by default to full-screen
    if (!parsed.version || parsed.version < 2) {
      migratedSettings.enforce16x9 = false;
    }

    return {
      ...base,
      ...parsed,
      version: 2,
      heroUpgrades: mergedUpgrades,
      settings: migratedSettings,
    };
  } catch {
    return createInitialSaveData();
  }
}

export function persistSaveData(data: SaveData): SaveData {
  const updated: SaveData = { ...data, lastSavedAt: Date.now() };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return updated;
}

export function hasSavedProgress(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

export function resetSaveData(): SaveData {
  const fresh = createInitialSaveData();
  return persistSaveData(fresh);
}

export function getHeroEffectiveStats(heroId: HeroId, save: SaveData) {
  const def = HEROES[heroId];
  const upg = save.heroUpgrades[heroId] ?? {
    level: 1,
    xp: 0,
    powerRank: 1,
    armorRank: 1,
    energyRank: 1,
    cooldownRank: 1,
    selectedSkinId: def.skins[0].id,
  };

  const levelMult = 1 + (upg.level - 1) * 0.07;
  const maxHp = Math.round(def.maxHp * levelMult + (upg.armorRank - 1) * 140);
  const maxEnergy = Math.round(def.maxEnergy + (upg.energyRank - 1) * 18);
  const attackPower = Math.round(def.attackPower * levelMult + (upg.powerRank - 1) * 9);
  const defense = Math.round(def.defense + (upg.armorRank - 1) * 5);
  const cooldownFactor = Math.max(0.55, 1 - (upg.cooldownRank - 1) * 0.08);
  const skin = def.skins.find((s) => s.id === upg.selectedSkinId) ?? def.skins[0];

  return {
    def,
    upg,
    maxHp,
    maxEnergy,
    attackPower,
    defense,
    cooldownFactor,
    skin,
    xpToNext: upg.level * 220,
  };
}

export function evaluateAchievements(
  save: SaveData,
  extra?: { maxCombo?: number; visitedZonesCount?: number }
): { save: SaveData; newlyUnlocked: string[] } {
  const next = { ...save, unlockedAchievements: [...save.unlockedAchievements] };
  const newlyUnlocked: string[] = [];

  const grant = (id: string, condition: boolean) => {
    if (!condition || next.unlockedAchievements.includes(id)) return;
    next.unlockedAchievements.push(id);
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (ach) {
      next.tokens += ach.rewardTokens;
      newlyUnlocked.push(ach.title);
    }
  };

  grant('ach_first_blood', next.completedMissions.length >= 1);
  grant('ach_ch1', next.completedMissions.includes(10));
  grant('ach_ch2', next.completedMissions.includes(20));
  grant('ach_ch3', next.completedMissions.includes(30));
  grant('ach_ch4', next.completedMissions.includes(40));
  grant('ach_ch5', next.completedMissions.includes(50));
  grant('ach_all_heroes', next.unlockedHeroes.length >= HERO_LIST.length);
  grant('ach_slayer_50', next.enemiesDefeated >= 50);
  grant('ach_slayer_200', next.enemiesDefeated >= 200);
  grant('ach_collector_5', next.collectedIds.length >= 5);
  grant('ach_collector_all', next.collectedIds.length >= 15);
  grant('ach_side_3', next.completedSideMissions.length >= 3);
  grant('ach_side_all', next.completedSideMissions.length >= 7);
  grant(
    'ach_upgrade_5',
    Object.values(next.heroUpgrades).some((u) => u.level >= 5)
  );
  grant('ach_combo_15', (extra?.maxCombo ?? 0) >= 15);
  grant('ach_explorer', (extra?.visitedZonesCount ?? 0) >= 7);

  return { save: next, newlyUnlocked };
}
