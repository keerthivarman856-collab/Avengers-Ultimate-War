import { audioEngine } from '../audio/audioEngine';
import { HEROES } from '../data/heroes';
import { BOSSES, SIDE_MISSIONS, WORLD_COLLECTIBLES, ZONES } from '../data/worldZones';
import { getHeroEffectiveStats } from '../state/saveSystem';
import {
  BossId,
  EnemyType,
  GameSettings,
  HeroId,
  HeroSkin,
  LiveHudState,
  MissionDef,
  MissionResult,
  SaveData,
  SideMissionDef,
  WeatherType,
  ZoneId,
} from '../types/game';
import { drawEnemy2D, drawHero2D, EnemyRenderState } from './characters2d';
import { Vfx2D } from './vfx2d';
import { World2D, ZONE_SPANS_2D } from './world2d';

interface ActiveEnemy2D {
  id: number;
  type: EnemyType;
  isBoss: boolean;
  bossId?: BossId;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  maxHp: number;
  attackPower: number;
  speed: number;
  attackRange: number;
  isRanged: boolean;
  isFlying: boolean;
  attackCooldown: number;
  attackAnimTimer: number;
  hitFlash: number;
  liftedTimer: number;
  bossPhase: number;
  telegraphTimer: number;
  walkPhase: number;
  isMissionEnemy: boolean;
  patrolCenterX: number;
  patrolDir: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: LiveHudState) => void;
  onMissionComplete: (result: MissionResult) => void;
  onSideMissionComplete: (side: SideMissionDef) => void;
  onCollectibleFound: (id: string, label: string) => void;
  onEnemyKilled: (isBoss: boolean) => void;
  onZoneVisited: (zone: ZoneId) => void;
  onComboMilestone: (combo: number) => void;
  onPlayerDefeated: () => void;
  onPauseRequest: () => void;
  onQuickHeroCycle: () => void;
  onOpenMapRequest: () => void;
}

export interface TouchInputState {
  moveX: number;
  moveY: number;
  lookDeltaX: number;
  lookDeltaY: number;
  isBlocking: boolean;
}

export class GameEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private world: World2D;
  private vfx: Vfx2D;

  private callbacks: EngineCallbacks;
  private save: SaveData;
  private settings: GameSettings;

  // Screen sizing
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;
  private zoom = 1.0;
  private userZoomOffset = 0;
  private resizeObserver: ResizeObserver | null = null;

  // Mode & Mission State
  private isPlaying = false;
  private isPaused = false;
  private showcaseMode = true;
  private activeMission: MissionDef | null = null;
  private activeSideMission: SideMissionDef | null = null;
  private missionProgress = 0;
  private missionTimer = 0;
  private missionElapsed = 0;
  private spawnCooldown = 0;

  // Player Hero State
  private heroId: HeroId = 'iron_man';
  private heroSkin: HeroSkin = HEROES.iron_man.skins[0];
  private playerX = 0;
  private playerY = 0;
  private playerVx = 0;
  private playerVy = 0;
  private facing = 1;
  private hp = 1100;
  private maxHp = 1100;
  private energy = 120;
  private maxEnergy = 120;
  private attackPower = 42;
  private defense = 18;
  private cooldownFactor = 1;
  private ultimateCharge = 45;

  private isGrounded = true;
  private isFlying = false;
  private isBlocking = false;
  private isPhasing = false;
  private phaseTimer = 0;
  private sizeState: 'normal' | 'tiny' | 'giant' = 'normal';
  private sizeTimer = 0;
  private rallyBuffTimer = 0;
  private dropThroughTimer = 0;

  private attackTimer = 0;
  private attackCombo = 0;
  private comboResetTimer = 0;
  private hitComboCount = 0;
  private hitComboTimer = 0;
  private specialTimer = 0;
  private special1Cd = 0;
  private special2Cd = 0;
  private dodgeCd = 0;
  private dodgeTimer = 0;
  private jumpCount = 0;
  private webSwingTimer = 0;

  // 2D Camera
  private camX = 0;
  private camY = 60;
  private cameraShake = 0;

  // Inputs
  private keys: Record<string, boolean> = {};
  public touchInput: TouchInputState;
  private aimWorldX = 120;
  private aimWorldY = 40;
  private hasMouseAim = false;

  // Enemies & Targeting
  private enemies: ActiveEnemy2D[] = [];
  private nextEnemyId = 1;
  private lockedEnemyId: number | null = null;

  // Loop & Timing
  private frameId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private dayRatio = 0.34;
  private hudThrottle = 0;
  private fpsSamples = 60;
  private visitedZones = new Set<ZoneId>(['nyc']);
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSave: SaveData,
    callbacks: EngineCallbacks,
    sharedTouchInput?: TouchInputState
  ) {
    this.container = container;
    this.save = initialSave;
    this.settings = initialSave.settings;
    this.callbacks = callbacks;
    this.touchInput = sharedTouchInput ?? {
      moveX: 0,
      moveY: 0,
      lookDeltaX: 0,
      lookDeltaY: 0,
      isBlocking: false,
    };

    this.canvas = document.createElement('canvas');
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to initialize 2D canvas context');
    }
    this.ctx = ctx;

    this.world = new World2D();
    this.vfx = new Vfx2D();

    this.applySaveAndHero(initialSave, initialSave.selectedHero);
    this.applyGraphicsQuality(this.settings.quality);
    this.spawnAmbientPatrols();

    this.handleResize();
    this.bindEvents();

    this.lastTime = performance.now();
    this.tick();
  }

  public applyGraphicsQuality(q: GameSettings['quality']) {
    this.settings.quality = q;
    this.dpr =
      q === 'ULTRA'
        ? Math.min(window.devicePixelRatio || 1, 2)
        : q === 'HIGH'
          ? Math.min(window.devicePixelRatio || 1, 1.5)
          : q === 'MEDIUM'
            ? 1.15
            : 1.0;
    this.handleResize();
  }

  public updateSaveData(save: SaveData) {
    this.save = save;
    this.settings = save.settings;
    this.applyGraphicsQuality(save.settings.quality);
    if (save.selectedHero !== this.heroId) {
      this.switchHero(save.selectedHero);
    } else {
      const stats = getHeroEffectiveStats(this.heroId, save);
      this.heroSkin = stats.skin;
      this.maxHp = stats.maxHp;
      this.hp = Math.min(this.hp, this.maxHp);
      this.maxEnergy = stats.maxEnergy;
      this.attackPower = stats.attackPower;
      this.defense = stats.defense;
      this.cooldownFactor = stats.cooldownFactor;
    }
  }

  public applySaveAndHero(save: SaveData, heroId: HeroId) {
    this.save = save;
    this.switchHero(heroId, true);
  }

  public switchHero(heroId: HeroId, resetHp = false) {
    const prevHpRatio = this.maxHp > 0 ? this.hp / this.maxHp : 1;
    this.heroId = heroId;
    const stats = getHeroEffectiveStats(heroId, this.save);
    this.heroSkin = stats.skin;

    this.maxHp = stats.maxHp;
    this.hp = resetHp ? this.maxHp : Math.max(120, Math.round(this.maxHp * prevHpRatio));
    this.maxEnergy = stats.maxEnergy;
    this.energy = Math.min(this.maxEnergy, Math.max(this.energy, this.maxEnergy * 0.6));
    this.attackPower = stats.attackPower;
    this.defense = stats.defense;
    this.cooldownFactor = stats.cooldownFactor;

    this.isFlying = false;
    this.isPhasing = false;
    this.sizeState = 'normal';
    this.sizeTimer = 0;
    this.vfx.spawnShockwave(this.playerX, this.playerY + 32, stats.skin.emissive, 120, 0.35, 5);
  }

  public setMode(mode: 'showcase' | 'playing' | 'paused') {
    this.showcaseMode = mode === 'showcase';
    this.isPlaying = mode === 'playing';
    this.isPaused = mode === 'paused';
  }

  public startOpenWorld(zone: ZoneId) {
    this.clearMissionState();
    this.teleportToZone(zone);
    this.spawnAmbientPatrols();
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;
    this.setMode('playing');
    audioEngine.setMusicMood('explore');
    this.emitHudState();
  }

  public startStoryMission(mission: MissionDef) {
    this.clearMissionState();
    // Keep story battle arena focused exclusively on active mission enemies
    this.enemies = [];
    this.lockedEnemyId = null;

    this.activeMission = mission;
    this.missionProgress = 0;
    this.missionElapsed = 0;
    this.missionTimer = mission.objectiveType === 'survive' ? mission.targetCount : 0;
    this.spawnCooldown = 0.8;
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;
    this.ultimateCharge = Math.max(this.ultimateCharge, 50);

    this.teleportToZone(mission.zone);
    // Story missions scripted inside the Underground Laboratory deploy straight into the bunker
    if (mission.id === 7 || mission.id === 29 || mission.id === 42) {
      this.playerX = 5500;
      this.playerY = this.world.labFloorY;
      this.camX = this.playerX;
      this.camY = this.playerY + 75;
    }

    if (mission.objectiveType === 'destroy_cores') {
      this.world.spawnMissionCores(mission.zone, mission.targetCount);
    }

    if (mission.objectiveType === 'boss' && mission.bossId) {
      this.spawnBoss(mission.bossId, mission.zone);
      this.spawnMissionWave(mission.zone, mission.enemyTypes, 2);
      audioEngine.setMusicMood('boss');
    } else {
      const initialWave = Math.min(4, Math.max(3, Math.ceil(mission.targetCount * 0.5)));
      this.spawnMissionWave(mission.zone, mission.enemyTypes, initialWave);
      audioEngine.setMusicMood('combat');
    }

    this.vfx.spawnFloatingText(this.playerX, this.playerY + 135, mission.title.toUpperCase(), '#fbbf24', 1.25);
    this.setMode('playing');
    this.emitHudState();
  }

  public startSideMission(side: SideMissionDef) {
    this.clearMissionState();
    this.enemies = this.enemies.filter((e) => this.world.getZoneAt(e.x) !== side.zone);
    this.lockedEnemyId = null;

    this.teleportToZone(side.zone);
    const beaconPos = this.world.sideBeaconPositions.get(side.id);
    if (beaconPos) {
      this.playerX = beaconPos.x;
      this.playerY = beaconPos.y;
      this.playerVx = 0;
      this.playerVy = 0;
      this.isGrounded = true;
      this.camX = this.playerX;
      this.camY = this.playerY + 75;
    }

    this.activeSideMission = side;
    this.missionProgress = 0;
    this.missionElapsed = 0;
    this.spawnCooldown = 0.6;
    this.hp = Math.max(this.hp, Math.round(this.maxHp * 0.85));
    this.energy = this.maxEnergy;

    this.spawnMissionWave(
      side.zone,
      ['alien_warrior', 'robot_sentry', 'heavy_mech'],
      Math.min(4, side.targetCount)
    );

    this.vfx.spawnFloatingText(this.playerX, this.playerY + 130, side.title.toUpperCase(), '#38bdf8', 1.2);
    this.setMode('playing');
    audioEngine.playSfx('portal');
    audioEngine.setMusicMood('combat');
    this.emitHudState();
  }

  public teleportToZone(zone: ZoneId) {
    const span = ZONE_SPANS_2D[zone];
    this.playerX = span.centerX;
    this.playerY = zone === 'enemy_base' ? 0 : this.world.getFloorAt(span.centerX);
    if (zone === 'enemy_base') {
      // Spawn cleanly near bunker overlook deck
      this.playerX = 5200;
      this.playerY = 0;
    }
    this.playerVx = 0;
    this.playerVy = 0;
    this.isGrounded = true;
    this.isFlying = false;
    this.camX = this.playerX;
    this.camY = this.playerY + 75;
    this.vfx.spawnShockwave(this.playerX, this.playerY + 40, span.accent, 150, 0.45, 6);
    audioEngine.playSfx('portal');

    if (!this.visitedZones.has(zone)) {
      this.visitedZones.add(zone);
      this.callbacks.onZoneVisited(zone);
    }
  }

  private clearMissionState() {
    this.activeMission = null;
    this.activeSideMission = null;
    this.missionProgress = 0;
    this.missionTimer = 0;
    this.spawnCooldown = 0;
    this.world.clearMissionCores();
    this.vfx.clearAll();
    this.enemies = this.enemies.filter((e) => !e.isMissionEnemy && !e.isBoss);
  }

  private spawnAmbientPatrols() {
    this.enemies = this.enemies.filter((e) => e.isMissionEnemy || e.isBoss);
    const zoneEnemyPool: Record<ZoneId, EnemyType[]> = {
      nyc: ['robot_sentry', 'attack_drone'],
      wakanda: ['alien_warrior', 'heavy_mech'],
      forest: ['robot_sentry', 'mutated_beast'],
      desert: ['heavy_mech', 'attack_drone'],
      enemy_base: ['robot_sentry', 'mutated_beast', 'elite_commander'],
      alien_planet: ['alien_warrior', 'elite_commander'],
      space_orbit: ['attack_drone', 'alien_warrior', 'elite_commander'],
    };

    for (const [zKey, span] of Object.entries(ZONE_SPANS_2D)) {
      const z = zKey as ZoneId;
      const pool = zoneEnemyPool[z];
      const count = z === 'nyc' ? 4 : 3;
      for (let i = 0; i < count; i++) {
        let x = span.centerX + (i - 1.5) * 320;
        if (z === 'enemy_base' && x >= this.world.labHoleMinX - 25 && x <= this.world.labHoleMaxX + 25) {
          x = i % 2 === 0 ? 5220 : 5780;
        }
        const type = pool[i % pool.length];
        this.spawnEnemy(type, x, false);
      }
    }
  }

  private resolveSafeSpawnX(zone: ZoneId, rawX: number): number {
    const span = ZONE_SPANS_2D[zone];
    let x = Math.max(span.minX + 120, Math.min(span.maxX - 120, rawX));
    if (zone === 'enemy_base') {
      if (this.playerY < -15) {
        x = Math.max(5095, Math.min(5905, x));
      } else if (x >= this.world.labHoleMinX - 25 && x <= this.world.labHoleMaxX + 25) {
        x = x < 5500 ? this.world.labHoleMinX - 65 : this.world.labHoleMaxX + 65;
      }
    }
    return x;
  }

  private spawnMissionWave(zone: ZoneId, types: EnemyType[], count: number) {
    if (count <= 0) return;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const dist = 240 + Math.random() * 250;
      const x = this.resolveSafeSpawnX(zone, this.playerX + side * dist);
      const type = types[i % types.length];
      this.spawnEnemy(type, x, true);
    }
  }

  private spawnEnemy(type: EnemyType, x: number, isMissionEnemy: boolean) {
    const statsMap: Record<
      EnemyType,
      { name: string; hp: number; atk: number; spd: number; range: number; ranged: boolean; fly: boolean }
    > = {
      robot_sentry: { name: 'Ultron Sentry', hp: 220, atk: 18, spd: 165, range: 62, ranged: false, fly: false },
      heavy_mech: { name: 'Hydra Heavy Mech', hp: 460, atk: 32, spd: 120, range: 76, ranged: false, fly: false },
      alien_warrior: { name: 'Outrider Raider', hp: 280, atk: 24, spd: 215, range: 64, ranged: false, fly: false },
      attack_drone: { name: 'Chitauri Drone', hp: 190, atk: 20, spd: 205, range: 340, ranged: true, fly: true },
      mutated_beast: { name: 'Bio-Lab Abomination', hp: 410, atk: 30, spd: 185, range: 74, ranged: false, fly: false },
      elite_commander: { name: 'Black Order Officer', hp: 560, atk: 38, spd: 175, range: 300, ranged: true, fly: false },
    };

    const st = statsMap[type];
    const onRoofDeck = this.playerY >= -15 && this.world.hasCeilingAt(x);
    const groundY = onRoofDeck ? 0 : this.world.getFloorAt(x);
    const baseY = type === 'attack_drone' ? this.playerY + 95 : groundY;
    this.enemies.push({
      id: this.nextEnemyId++,
      type,
      isBoss: false,
      name: st.name,
      x,
      y: baseY,
      vx: 0,
      vy: 0,
      facing: x >= this.playerX ? -1 : 1,
      hp: st.hp,
      maxHp: st.hp,
      attackPower: st.atk,
      speed: st.spd,
      attackRange: st.range,
      isRanged: st.ranged,
      isFlying: st.fly,
      attackCooldown: 0.7 + Math.random() * 0.8,
      attackAnimTimer: 0,
      hitFlash: 0,
      liftedTimer: 0,
      bossPhase: 1,
      telegraphTimer: 0,
      walkPhase: Math.random() * 6,
      isMissionEnemy,
      patrolCenterX: x,
      patrolDir: Math.random() > 0.5 ? 1 : -1,
    });
  }

  private spawnBoss(bossId: BossId, zone: ZoneId) {
    const def = BOSSES[bossId];
    const bx = this.resolveSafeSpawnX(zone, this.playerX + 320);
    const by = this.playerY >= -15 && this.world.hasCeilingAt(bx) ? 0 : this.world.getFloorAt(bx);

    this.enemies.push({
      id: this.nextEnemyId++,
      type: 'elite_commander',
      isBoss: true,
      bossId,
      name: def.name,
      x: bx,
      y: by,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: def.maxHp,
      maxHp: def.maxHp,
      attackPower: 48,
      speed: 170,
      attackRange: 98,
      isRanged: true,
      isFlying: false,
      attackCooldown: 1.5,
      attackAnimTimer: 0,
      hitFlash: 0,
      liftedTimer: 0,
      bossPhase: 1,
      telegraphTimer: 0,
      walkPhase: 0,
      isMissionEnemy: true,
      patrolCenterX: bx,
      patrolDir: -1,
    });

    this.vfx.spawnShockwave(bx, by + 40, def.emissiveColor, 200, 0.6, 8);
    this.vfx.spawnFloatingText(bx, by + 130, def.name.toUpperCase(), '#f87171', 1.35);
    audioEngine.playSfx('heavy');
  }

  // ==================== PLAYER COMBAT & POWERS ====================

  private getAimVelocity(speed: number, fallbackVy = 0): { vx: number; vy: number } {
    if (this.lockedEnemyId !== null) {
      const locked = this.enemies.find((e) => e.id === this.lockedEnemyId);
      if (locked) {
        const dx = locked.x - this.playerX;
        const dy = locked.y + 42 - (this.playerY + 46);
        const len = Math.max(1, Math.hypot(dx, dy));
        this.facing = dx >= 0 ? 1 : -1;
        return { vx: (dx / len) * speed, vy: (dy / len) * speed };
      }
    }
    if (this.hasMouseAim) {
      const dx = this.aimWorldX - this.playerX;
      const dy = this.aimWorldY - (this.playerY + 46);
      const len = Math.max(1, Math.hypot(dx, dy));
      return { vx: (dx / len) * speed, vy: (dy / len) * speed };
    }
    return { vx: this.facing * speed, vy: fallbackVy };
  }

  public triggerLightAttack() {
    if (!this.isPlaying || this.isPaused || this.attackTimer > 0.08) return;
    if (this.hasMouseAim) {
      this.facing = this.aimWorldX >= this.playerX ? 1 : -1;
    }
    this.attackTimer = 0.24;
    this.attackCombo = (this.attackCombo + 1) % 3;
    this.comboResetTimer = 1.1;

    const dmgScale = this.sizeState === 'giant' ? 2.1 : this.attackCombo === 2 ? 1.45 : 1.0;
    const buffMult = this.rallyBuffTimer > 0 ? 1.35 : 1.0;
    const dmg = Math.round(this.attackPower * dmgScale * buffMult);
    const reach = this.sizeState === 'giant' ? 165 : this.heroId === 'hulk' ? 125 : 102;

    audioEngine.playSfx(this.heroId === 'thor' || this.heroId === 'hulk' ? 'heavy' : 'punch');

    const hitX = this.playerX + this.facing * (reach * 0.55);
    const hitY = this.playerY + 42 * this.getScale();
    this.vfx.spawnSlash(hitX, hitY, this.facing, reach * 0.52, this.heroSkin.emissive, (this.attackCombo - 1) * 0.3);

    // Ranged caster hero combo projectiles
    if (this.heroId === 'iron_man' || this.heroId === 'scarlet_witch' || this.heroId === 'doctor_strange') {
      const aim = this.getAimVelocity(720);
      this.vfx.spawnProjectile({
        x: this.playerX + this.facing * 26,
        y: this.playerY + 48,
        vx: aim.vx,
        vy: aim.vy,
        radius: 10,
        damage: Math.round(dmg * 0.72),
        color: this.heroSkin.emissive,
        coreColor: '#ffffff',
        life: 0.9,
        fromPlayer: true,
        kind: this.heroId === 'doctor_strange' ? 'mandala' : this.heroId === 'scarlet_witch' ? 'hex' : 'bolt',
      });
    }

    this.applyAreaDamage(hitX, hitY, reach * 0.85, dmg, this.attackCombo === 2);
  }

  public triggerHeavyAttack() {
    if (!this.isPlaying || this.isPaused || this.attackTimer > 0.1) return;
    if (this.hasMouseAim) {
      this.facing = this.aimWorldX >= this.playerX ? 1 : -1;
    }
    this.attackTimer = 0.34;
    const buffMult = this.rallyBuffTimer > 0 ? 1.35 : 1.0;
    const giantMult = this.sizeState === 'giant' ? 2.2 : 1.0;
    const dmg = Math.round(this.attackPower * 1.95 * buffMult * giantMult);

    audioEngine.playSfx('heavy');
    const hitX = this.playerX + this.facing * 68;
    const hitY = this.playerY + 36;
    this.vfx.spawnShockwave(hitX, this.playerY + 8, this.heroSkin.accent, 145, 0.34, 6);
    this.vfx.spawnSlash(hitX, hitY, this.facing, 86, this.heroSkin.accent, 0);
    this.cameraShake = Math.max(this.cameraShake, 0.22);

    this.applyAreaDamage(hitX, hitY, 130, dmg, true);
  }

  public triggerJumpOrFly() {
    if (!this.isPlaying || this.isPaused) return;
    const def = HEROES[this.heroId];

    // Hold Down + Jump to drop through one-way platforms
    if ((this.keys['KeyS'] || this.keys['ArrowDown']) && this.isGrounded && this.playerY > 10) {
      this.dropThroughTimer = 0.25;
      this.isGrounded = false;
      this.playerY -= 4;
      this.playerVy = -140;
      return;
    }

    if (this.isGrounded) {
      this.playerVy = def.jumpPower * 46;
      this.isGrounded = false;
      this.jumpCount = 1;
      audioEngine.playSfx('jump');
      this.vfx.spawnSmoke(this.playerX, this.playerY, 4);
    } else if (def.canFly) {
      this.isFlying = !this.isFlying;
      if (this.isFlying) {
        this.playerVy = 120;
        audioEngine.playSfx('repulsor');
      }
    } else if (def.canWebSwing) {
      this.playerVy = def.jumpPower * 44;
      this.playerVx = this.facing * 490;
      this.webSwingTimer = 0.65;
      audioEngine.playSfx('web');
    } else if (this.jumpCount < 2) {
      this.playerVy = def.jumpPower * 42;
      this.jumpCount = 2;
      audioEngine.playSfx('jump');
      this.vfx.spawnShockwave(this.playerX, this.playerY, '#e2e8f0', 65, 0.25, 3);
    }
  }

  public toggleFlightOrPerk() {
    if (!this.isPlaying || this.isPaused) return;
    const def = HEROES[this.heroId];
    if (def.canFly) {
      this.isFlying = !this.isFlying;
      if (this.isFlying) {
        this.isGrounded = false;
        this.playerVy = Math.max(this.playerVy, 180);
        audioEngine.playSfx('repulsor');
      }
    } else if (def.canWebSwing) {
      this.playerVy = 540;
      this.playerVx = this.facing * 520;
      this.isGrounded = false;
      this.webSwingTimer = 0.72;
      audioEngine.playSfx('web');
    } else if (this.heroId === 'ant_man') {
      this.triggerSpecial1();
    } else {
      this.triggerDodge();
    }
  }

  public triggerDodge() {
    if (!this.isPlaying || this.isPaused || this.dodgeCd > 0) return;
    this.dodgeCd = 0.9 * this.cooldownFactor;
    this.dodgeTimer = 0.28;
    const dir = this.keys['KeyA'] || this.keys['ArrowLeft'] ? -1 : this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : this.facing;
    this.facing = dir;
    this.playerVx = dir * 740;
    audioEngine.playSfx('dodge');
    for (let i = 0; i < 3; i++) {
      this.vfx.spawnAfterimage(this.playerX - dir * i * 18, this.playerY, dir, this.heroSkin.emissive, this.getScale());
    }
  }

  public setBlocking(active: boolean) {
    this.isBlocking = active;
  }

  public triggerSpecial1() {
    if (!this.isPlaying || this.isPaused || this.special1Cd > 0) return;
    const def = HEROES[this.heroId];
    if (this.energy < def.special1.energyCost) return;
    if (this.hasMouseAim) {
      this.facing = this.aimWorldX >= this.playerX ? 1 : -1;
    }

    this.energy -= def.special1.energyCost;
    this.special1Cd = def.special1.cooldown * this.cooldownFactor;
    this.specialTimer = 0.38;
    const dmg = Math.round(this.attackPower * 2.2);

    switch (this.heroId) {
      case 'iron_man': {
        audioEngine.playSfx('repulsor');
        const aim = this.getAimVelocity(860);
        for (let i = 0; i < 2; i++) {
          this.vfx.spawnProjectile({
            x: this.playerX + this.facing * 26,
            y: this.playerY + 48 + (i === 0 ? 8 : -8),
            vx: aim.vx,
            vy: aim.vy + (i - 0.5) * 35,
            radius: 12,
            damage: Math.round(dmg * 0.65),
            color: '#38bdf8',
            coreColor: '#ffffff',
            life: 1.05,
            fromPlayer: true,
            kind: 'bolt',
          });
        }
        break;
      }
      case 'thor': {
        audioEngine.playSfx('lightning');
        const target = this.findNearestEnemy(520);
        const tx = target ? target.x : this.playerX + this.facing * 260;
        const ty = target ? target.y + 42 : this.playerY + 35;
        this.vfx.spawnLightning(tx, ty + 380, tx, ty, '#7dd3fc', 4.5);
        this.vfx.spawnShockwave(tx, ty, '#38bdf8', 155, 0.35, 6);
        this.applyAreaDamage(tx, ty, 155, dmg, true);
        break;
      }
      case 'hulk': {
        audioEngine.playSfx('explosion');
        this.cameraShake = 0.3;
        const hx = this.playerX + this.facing * 120;
        this.vfx.spawnShockwave(hx, this.playerY + 42, '#4ade80', 180, 0.35, 8);
        this.applyAreaDamage(hx, this.playerY + 42, 185, dmg, true);
        break;
      }
      case 'captain_america': {
        audioEngine.playSfx('shield');
        const aim = this.getAimVelocity(720);
        this.vfx.spawnProjectile({
          x: this.playerX + this.facing * 24,
          y: this.playerY + 46,
          vx: aim.vx,
          vy: aim.vy,
          radius: 18,
          damage: dmg,
          color: '#dc2626',
          coreColor: '#f8fafc',
          life: 1.25,
          fromPlayer: true,
          kind: 'shield',
          pierce: true,
        });
        break;
      }
      case 'spider_man': {
        audioEngine.playSfx('web');
        const aim = this.getAimVelocity(820);
        for (let i = -1; i <= 1; i++) {
          this.vfx.spawnProjectile({
            x: this.playerX + this.facing * 22,
            y: this.playerY + 44,
            vx: aim.vx,
            vy: aim.vy + i * 85,
            radius: 9,
            damage: Math.round(dmg * 0.48),
            color: '#f8fafc',
            coreColor: '#e2e8f0',
            life: 0.85,
            fromPlayer: true,
            kind: 'web',
          });
        }
        break;
      }
      case 'doctor_strange': {
        audioEngine.playSfx('repulsor');
        for (let i = -1; i <= 1; i += 2) {
          this.vfx.spawnProjectile({
            x: this.playerX + this.facing * 24,
            y: this.playerY + 46,
            vx: this.facing * 740,
            vy: i * 45,
            radius: 14,
            damage: Math.round(dmg * 0.65),
            color: '#fb923c',
            coreColor: '#fef08a',
            life: 1.1,
            fromPlayer: true,
            kind: 'mandala',
            pierce: true,
          });
        }
        break;
      }
      case 'black_panther': {
        audioEngine.playSfx('repulsor');
        for (let i = -1; i <= 1; i++) {
          this.vfx.spawnProjectile({
            x: this.playerX + this.facing * 20,
            y: this.playerY + 45,
            vx: this.facing * 880,
            vy: i * 65,
            radius: 10,
            damage: Math.round(dmg * 0.5),
            color: '#c084fc',
            coreColor: '#f3e8ff',
            life: 0.85,
            fromPlayer: true,
            kind: 'dagger',
          });
        }
        break;
      }
      case 'ant_man': {
        audioEngine.playSfx('size_shift');
        this.sizeState = this.sizeState === 'tiny' ? 'normal' : 'tiny';
        this.sizeTimer = this.sizeState === 'tiny' ? 7.5 : 0;
        this.vfx.spawnShockwave(this.playerX, this.playerY + 24, '#38bdf8', 95, 0.3, 4);
        break;
      }
      case 'scarlet_witch': {
        audioEngine.playSfx('repulsor');
        for (let i = -1; i <= 1; i++) {
          this.vfx.spawnProjectile({
            x: this.playerX + this.facing * 22,
            y: this.playerY + 48,
            vx: this.facing * 780,
            vy: i * 55,
            radius: 12,
            damage: Math.round(dmg * 0.6),
            color: '#f43f5e',
            coreColor: '#ffe4e6',
            life: 0.95,
            fromPlayer: true,
            kind: 'hex',
          });
        }
        break;
      }
      case 'vision': {
        audioEngine.playSfx('repulsor');
        const bx1 = this.playerX + this.facing * 18;
        const by1 = this.playerY + 62;
        const bx2 = bx1 + this.facing * 520;
        this.vfx.spawnBeam(bx1, by1, bx2, by1, '#facc15', '#ffffff', 16, 0.32);
        this.hitEnemiesInLine(bx1, by1, bx2, by1, 56, dmg);
        break;
      }
    }
  }

  public triggerSpecial2() {
    if (!this.isPlaying || this.isPaused || this.special2Cd > 0) return;
    const def = HEROES[this.heroId];
    if (this.energy < def.special2.energyCost) return;
    if (this.hasMouseAim) {
      this.facing = this.aimWorldX >= this.playerX ? 1 : -1;
    }

    this.energy -= def.special2.energyCost;
    this.special2Cd = def.special2.cooldown * this.cooldownFactor;
    this.specialTimer = 0.45;
    const dmg = Math.round(this.attackPower * 3.1);

    switch (this.heroId) {
      case 'iron_man': {
        audioEngine.playSfx('explosion');
        for (let i = 0; i < 6; i++) {
          this.vfx.spawnProjectile({
            x: this.playerX + this.facing * 15,
            y: this.playerY + 55,
            vx: this.facing * (480 + i * 55),
            vy: 160 - i * 52,
            radius: 11,
            damage: Math.round(dmg * 0.4),
            color: '#fb923c',
            coreColor: '#fef08a',
            life: 1.1,
            fromPlayer: true,
            kind: 'missile',
          });
        }
        break;
      }
      case 'thor': {
        audioEngine.playSfx('lightning');
        this.cameraShake = 0.35;
        this.vfx.spawnShockwave(this.playerX, this.playerY + 12, '#38bdf8', 250, 0.45, 9);
        this.vfx.spawnLightning(this.playerX, this.playerY + 400, this.playerX, this.playerY, '#bae6fd', 6);
        this.applyAreaDamage(this.playerX, this.playerY + 35, 250, dmg, true);
        break;
      }
      case 'hulk': {
        audioEngine.playSfx('explosion');
        this.cameraShake = 0.45;
        this.vfx.spawnShockwave(this.playerX, this.playerY + 6, '#22c55e', 280, 0.48, 10);
        this.vfx.spawnSmoke(this.playerX, this.playerY, 10);
        this.applyAreaDamage(this.playerX, this.playerY + 30, 275, Math.round(dmg * 1.15), true);
        break;
      }
      case 'captain_america': {
        audioEngine.playSfx('heavy');
        this.playerVx = this.facing * 640;
        const sx = this.playerX + this.facing * 95;
        this.vfx.spawnShockwave(sx, this.playerY + 36, '#3b82f6', 185, 0.38, 7);
        this.applyAreaDamage(sx, this.playerY + 36, 185, dmg, true);
        break;
      }
      case 'spider_man': {
        audioEngine.playSfx('web');
        this.vfx.spawnShockwave(this.playerX, this.playerY + 20, '#f8fafc', 220, 0.38, 6);
        for (const en of this.enemies) {
          if (Math.abs(en.x - this.playerX) < 320 && Math.abs(en.y - this.playerY) < 160) {
            en.x = this.playerX + this.facing * 68;
          }
        }
        this.applyAreaDamage(this.playerX + this.facing * 68, this.playerY + 35, 190, dmg, true);
        break;
      }
      case 'doctor_strange': {
        audioEngine.playSfx('portal');
        const destX = Math.max(this.world.minWorldX + 60, Math.min(this.world.maxWorldX - 60, this.playerX + this.facing * 260));
        this.vfx.spawnShockwave(this.playerX, this.playerY + 40, '#f97316', 120, 0.35, 6);
        this.playerX = destX;
        this.vfx.spawnShockwave(this.playerX, this.playerY + 40, '#fb923c', 210, 0.42, 8);
        this.applyAreaDamage(this.playerX, this.playerY + 40, 210, dmg, true);
        break;
      }
      case 'black_panther': {
        audioEngine.playSfx('explosion');
        this.vfx.spawnShockwave(this.playerX, this.playerY + 36, '#a855f7', 240, 0.42, 9);
        this.applyAreaDamage(this.playerX, this.playerY + 36, 240, dmg, true);
        break;
      }
      case 'ant_man': {
        audioEngine.playSfx('repulsor');
        this.vfx.spawnProjectile({
          x: this.playerX + this.facing * 24,
          y: this.playerY + 42,
          vx: this.facing * 680,
          vy: 0,
          radius: 14,
          damage: dmg,
          color: '#38bdf8',
          coreColor: '#ef4444',
          life: 1.0,
          fromPlayer: true,
          kind: 'pym',
        });
        break;
      }
      case 'scarlet_witch': {
        audioEngine.playSfx('portal');
        for (const en of this.enemies) {
          if (Math.abs(en.x - this.playerX) < 320) {
            en.liftedTimer = 1.1;
            en.vy = 320;
            this.vfx.spawnShockwave(en.x, en.y + 40, '#f43f5e', 75, 0.4, 4);
          }
        }
        this.applyAreaDamage(this.playerX, this.playerY + 45, 320, dmg, true);
        break;
      }
      case 'vision': {
        audioEngine.playSfx('portal');
        this.isPhasing = true;
        this.phaseTimer = 5.0;
        this.vfx.spawnShockwave(this.playerX, this.playerY + 40, '#fde047', 190, 0.4, 6);
        this.applyAreaDamage(this.playerX, this.playerY + 40, 190, Math.round(dmg * 0.7), true);
        break;
      }
    }
  }

  public triggerUltimate() {
    if (!this.isPlaying || this.isPaused || this.ultimateCharge < 100) return;
    this.ultimateCharge = 0;
    this.specialTimer = 0.8;
    this.cameraShake = 0.55;

    const dmg = Math.round(this.attackPower * 5.2);
    audioEngine.playSfx('explosion');

    switch (this.heroId) {
      case 'iron_man': {
        const bx1 = this.playerX + this.facing * 20;
        const by1 = this.playerY + 48;
        const bx2 = bx1 + this.facing * 720;
        this.vfx.spawnBeam(bx1, by1, bx2, by1, '#38bdf8', '#ffffff', 38, 0.55);
        this.hitEnemiesInLine(bx1, by1, bx2, by1, 95, dmg);
        break;
      }
      case 'thor': {
        for (let i = -2; i <= 2; i++) {
          const tx = this.playerX + i * 110;
          this.vfx.spawnLightning(tx, this.playerY + 460, tx, this.playerY, '#7dd3fc', 6);
          this.vfx.spawnExplosion(tx, this.playerY + 25, '#38bdf8', 10, 220);
        }
        this.applyAreaDamage(this.playerX, this.playerY + 40, 380, dmg, true);
        break;
      }
      case 'hulk': {
        this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.25));
        this.vfx.spawnExplosion(this.playerX, this.playerY + 20, '#22c55e', 28, 360);
        this.vfx.spawnFloatingText(this.playerX, this.playerY + 110, 'WORLDBREAKER!', '#4ade80', 1.45);
        this.applyAreaDamage(this.playerX, this.playerY + 35, 390, Math.round(dmg * 1.15), true);
        break;
      }
      case 'captain_america': {
        this.rallyBuffTimer = 9.0;
        this.vfx.spawnShockwave(this.playerX, this.playerY + 35, '#60a5fa', 340, 0.6, 10);
        this.vfx.spawnFloatingText(this.playerX, this.playerY + 100, 'AVENGERS ASSEMBLE!', '#60a5fa', 1.35);
        this.applyAreaDamage(this.playerX, this.playerY + 35, 340, Math.round(dmg * 0.85), true);
        break;
      }
      case 'ant_man': {
        this.sizeState = 'giant';
        this.sizeTimer = 10.0;
        this.vfx.spawnExplosion(this.playerX, this.playerY + 20, '#ef4444', 22, 300);
        this.vfx.spawnFloatingText(this.playerX, this.playerY + 140, 'GIANT-MAN!', '#f87171', 1.5);
        this.applyAreaDamage(this.playerX, this.playerY + 40, 320, Math.round(dmg * 0.8), true);
        break;
      }
      default: {
        this.vfx.spawnExplosion(this.playerX, this.playerY + 40, this.heroSkin.emissive, 28, 360);
        this.vfx.spawnShockwave(this.playerX, this.playerY + 40, this.heroSkin.accent, 380, 0.55, 11);
        this.applyAreaDamage(this.playerX, this.playerY + 40, 380, dmg, true);
        break;
      }
    }
  }

  public toggleTargetLock() {
    if (this.lockedEnemyId !== null) {
      this.lockedEnemyId = null;
      return;
    }
    const nearest = this.findNearestEnemy(680);
    this.lockedEnemyId = nearest ? nearest.id : null;
  }

  public interactNearby() {
    if (!this.isPlaying || this.isPaused || this.activeMission || this.activeSideMission) return;
    for (const sm of SIDE_MISSIONS) {
      if (this.save.completedSideMissions.includes(sm.id)) continue;
      const pos = this.world.sideBeaconPositions.get(sm.id);
      if (!pos) continue;
      if (Math.hypot(this.playerX - pos.x, this.playerY - pos.y) < 120) {
        this.enemies = this.enemies.filter((e) => this.world.getZoneAt(e.x) !== sm.zone);
        this.activeSideMission = sm;
        this.missionProgress = 0;
        this.spawnCooldown = 0.6;
        this.spawnMissionWave(sm.zone, ['alien_warrior', 'robot_sentry', 'heavy_mech'], Math.min(4, sm.targetCount));
        this.vfx.spawnFloatingText(this.playerX, this.playerY + 130, sm.title.toUpperCase(), '#38bdf8', 1.2);
        audioEngine.playSfx('portal');
        audioEngine.setMusicMood('combat');
        this.emitHudState();
        return;
      }
    }
  }

  private getScale(): number {
    return this.sizeState === 'giant' ? 2.65 : this.sizeState === 'tiny' ? 0.45 : 1.0;
  }

  private findNearestEnemy(maxDist: number): ActiveEnemy2D | null {
    let best: ActiveEnemy2D | null = null;
    let bestD = maxDist;
    for (const en of this.enemies) {
      const d = Math.hypot(en.x - this.playerX, en.y - this.playerY);
      if (d < bestD) {
        bestD = d;
        best = en;
      }
    }
    return best;
  }

  private applyAreaDamage(cx: number, cy: number, radius: number, damage: number, heavy: boolean) {
    let anyHit = false;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      if (Math.hypot(en.x - cx, en.y + 38 - cy) <= radius) {
        this.damageEnemyAt(i, damage, heavy);
        anyHit = true;
      }
    }
    for (const core of this.world.missionCores) {
      if (core.destroyed) continue;
      if (Math.hypot(core.x - cx, core.y + 36 - cy) <= radius) {
        core.hp -= damage;
        this.vfx.spawnExplosion(core.x, core.y + 36, '#ef4444', 8, 160);
        this.vfx.spawnFloatingText(core.x, core.y + 82, `-${damage}`, '#fca5a5', 1);
        anyHit = true;
        if (core.hp <= 0) {
          core.destroyed = true;
          this.missionProgress += 1;
          this.vfx.spawnExplosion(core.x, core.y + 36, '#fb923c', 22, 310);
          audioEngine.playSfx('explosion');
        }
      }
    }
    if (anyHit) {
      this.registerHitCombo();
    }
  }

  private hitEnemiesInLine(x1: number, y1: number, x2: number, _y2: number, thickness: number, damage: number) {
    const minX = Math.min(x1, x2) - thickness;
    const maxX = Math.max(x1, x2) + thickness;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      if (en.x >= minX && en.x <= maxX && Math.abs(en.y + 38 - y1) <= thickness + 35) {
        this.damageEnemyAt(i, damage, true);
        this.registerHitCombo();
      }
    }
    for (const core of this.world.missionCores) {
      if (core.destroyed) continue;
      if (core.x >= minX && core.x <= maxX && Math.abs(core.y + 36 - y1) <= thickness + 38) {
        core.hp -= damage;
        this.vfx.spawnExplosion(core.x, core.y + 36, '#ef4444', 8, 160);
        this.vfx.spawnFloatingText(core.x, core.y + 82, `-${damage}`, '#fca5a5', 1);
        this.registerHitCombo();
        if (core.hp <= 0) {
          core.destroyed = true;
          this.missionProgress += 1;
          this.vfx.spawnExplosion(core.x, core.y + 36, '#fb923c', 22, 310);
          audioEngine.playSfx('explosion');
        }
      }
    }
  }

  private damageEnemyAt(idx: number, rawDmg: number, heavy: boolean) {
    const en = this.enemies[idx];
    if (!en) return;
    const isCrit = heavy || Math.random() < 0.22;
    const dmg = Math.round(rawDmg * (isCrit ? 1.2 : 1));
    en.hp -= dmg;
    en.hitFlash = 0.14;
    if (heavy && !en.isBoss) {
      en.vx = (en.x >= this.playerX ? 1 : -1) * 230;
      en.vy = 190;
    }

    this.ultimateCharge = Math.min(100, this.ultimateCharge + (en.isBoss ? 5 : 9));
    this.vfx.spawnExplosion(en.x, en.y + 42, isCrit ? '#fbbf24' : '#ef4444', 6, 150);
    this.vfx.spawnFloatingText(
      en.x,
      en.y + (en.isBoss ? 120 : 88),
      isCrit ? `${dmg}!` : `${dmg}`,
      isCrit ? '#fbbf24' : '#ffffff',
      isCrit ? 1.25 : 1.0
    );

    if (en.isBoss) {
      const hpRatio = en.hp / en.maxHp;
      if (hpRatio < 0.35 && en.bossPhase < 3) {
        en.bossPhase = 3;
        this.vfx.spawnShockwave(en.x, en.y + 40, '#f43f5e', 240, 0.55, 8);
        audioEngine.playSfx('heavy');
      } else if (hpRatio < 0.7 && en.bossPhase < 2) {
        en.bossPhase = 2;
        this.vfx.spawnShockwave(en.x, en.y + 40, '#f59e0b', 200, 0.45, 6);
      }
    }

    if (en.hp <= 0) {
      const wasBoss = en.isBoss;
      const wasMission = en.isMissionEnemy;
      this.vfx.spawnExplosion(en.x, en.y + 42, wasBoss ? '#facc15' : '#fb923c', wasBoss ? 34 : 16, wasBoss ? 360 : 230);
      if (wasBoss) audioEngine.playSfx('explosion');
      this.enemies.splice(idx, 1);
      if (this.lockedEnemyId === en.id) this.lockedEnemyId = null;

      this.callbacks.onEnemyKilled(wasBoss);

      if (this.activeMission) {
        if (this.activeMission.objectiveType === 'boss' && wasBoss) {
          this.missionProgress = 1;
        } else if (
          wasMission &&
          (this.activeMission.objectiveType === 'eliminate' ||
            this.activeMission.objectiveType === 'defend')
        ) {
          this.missionProgress += 1;
        }
      } else if (this.activeSideMission && wasMission) {
        this.missionProgress += 1;
      }
    }
  }

  private registerHitCombo() {
    this.hitComboCount += 1;
    this.hitComboTimer = 3.2;
    if (this.hitComboCount === 15) {
      this.callbacks.onComboMilestone(15);
    }
  }

  // ==================== MAIN TICK ====================

  private tick = () => {
    if (this.disposed) return;
    this.frameId = requestAnimationFrame(this.tick);

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;
    this.fpsSamples = this.fpsSamples * 0.92 + (1 / dt) * 0.08;

    if (!this.isPaused) {
      this.dayRatio = (this.dayRatio + dt * 0.0045 * this.settings.dayNightSpeed) % 1;

      if (this.showcaseMode) {
        this.updateShowcase(dt);
      } else if (this.isPlaying) {
        this.updatePlayer(dt);
        this.updateEnemies(dt);
        this.updateProjectilesCollision();
        this.updateCollectiblesAndMission(dt);
      }

      const curZone = this.world.getZoneAt(this.playerX);
      const weather = this.getActiveWeather(curZone);
      this.world.updateAmbient(dt, weather, this.viewW, this.viewH);
      this.vfx.update(dt, this.playerX, this.playerY);
    }

    this.renderFrame();

    this.hudThrottle += dt;
    if (this.isPlaying && this.hudThrottle >= 0.075) {
      this.hudThrottle = 0;
      this.emitHudState();
    }
  };

  private updateShowcase(dt: number) {
    this.playerX = Math.sin(this.elapsed * 0.45) * 140;
    this.playerY = 175 + Math.sin(this.elapsed * 1.4) * 26;
    this.facing = Math.cos(this.elapsed * 0.45) >= 0 ? 1 : -1;
    this.isFlying = HEROES[this.heroId].canFly;
    this.camX += (this.playerX - this.camX) * Math.min(1, dt * 3);
    this.camY += (180 - this.camY) * Math.min(1, dt * 3);
  }

  private updatePlayer(dt: number) {
    const def = HEROES[this.heroId];

    // Timers & cooldowns
    if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
    if (this.specialTimer > 0) this.specialTimer = Math.max(0, this.specialTimer - dt);
    if (this.special1Cd > 0) this.special1Cd = Math.max(0, this.special1Cd - dt);
    if (this.special2Cd > 0) this.special2Cd = Math.max(0, this.special2Cd - dt);
    if (this.dodgeCd > 0) this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    if (this.dodgeTimer > 0) this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    if (this.webSwingTimer > 0) this.webSwingTimer = Math.max(0, this.webSwingTimer - dt);
    if (this.rallyBuffTimer > 0) this.rallyBuffTimer = Math.max(0, this.rallyBuffTimer - dt);
    if (this.phaseTimer > 0) {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.isPhasing = false;
    }
    if (this.sizeTimer > 0) {
      this.sizeTimer -= dt;
      if (this.sizeTimer <= 0) this.sizeState = 'normal';
    }
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.attackCombo = 0;
    }
    if (this.hitComboTimer > 0) {
      this.hitComboTimer -= dt;
      if (this.hitComboTimer <= 0) this.hitComboCount = 0;
    }

    this.energy = Math.min(this.maxEnergy, this.energy + (12 + this.save.heroUpgrades[this.heroId].energyRank * 1.5) * dt);
    this.isBlocking = Boolean(this.keys['KeyQ'] || this.touchInput.isBlocking);

    // Input axes
    let moveX = this.touchInput.moveX;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveX += 1;
    moveX = Math.max(-1, Math.min(1, moveX));

    let moveY = this.touchInput.moveY;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveY += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveY -= 1;
    moveY = Math.max(-1, Math.min(1, moveY));

    const speedMult =
      (this.sizeState === 'tiny' ? 1.55 : this.sizeState === 'giant' ? 0.85 : 1.0) *
      (this.rallyBuffTimer > 0 ? 1.2 : 1.0) *
      (this.isBlocking ? 0.45 : 1.0);
    const maxSpeed = def.speed * 26 * speedMult;

    if (this.dodgeTimer <= 0 && this.webSwingTimer <= 0) {
      const targetVx = moveX * maxSpeed;
      const accel = this.isGrounded ? 18 : 10;
      this.playerVx += (targetVx - this.playerVx) * Math.min(1, dt * accel);
    }

    if (Math.abs(moveX) > 0.12) {
      this.facing = moveX > 0 ? 1 : -1;
    }

    // Flight vs Gravity
    if (this.isFlying) {
      const targetVy = moveY * maxSpeed * 0.92;
      this.playerVy += (targetVy - this.playerVy) * Math.min(1, dt * 10);
      this.isGrounded = false;
    } else {
      this.playerVy -= 1850 * dt;
      // W/Up can jump cleanly for ground heroes if grounded
      if (moveY > 0.65 && this.isGrounded && !def.canFly) {
        this.triggerJumpOrFly();
      }
    }

    const prevY = this.playerY;
    this.playerX += this.playerVx * dt;
    this.playerY += this.playerVy * dt;

    // World horizontal clamp
    this.playerX = Math.max(this.world.minWorldX, Math.min(this.world.maxWorldX, this.playerX));

    // Underground Lab wall containment when below y = 0
    if (this.playerY < -8) {
      if (this.playerX < 5075) this.playerX = 5075;
      if (this.playerX > 5925) this.playerX = 5925;
      // Ceiling deck collision when inside subterranean lab
      if (this.world.hasCeilingAt(this.playerX) && this.playerY > -45 && this.playerVy > 0) {
        this.playerY = -45;
        this.playerVy = 0;
      }
    }

    // One-way platform collision
    let landed = false;
    if (this.playerVy <= 0 && this.dropThroughTimer <= 0) {
      for (const pl of this.world.platforms) {
        if (this.playerX >= pl.x - 10 && this.playerX <= pl.x + pl.w + 10) {
          if (prevY >= pl.y - 4 && this.playerY <= pl.y) {
            this.playerY = pl.y;
            this.playerVy = 0;
            landed = true;
            this.isFlying = false;
            this.jumpCount = 0;
            break;
          }
        }
      }
    }

    // Ground / Lab Floor collision
    const floorY = this.world.getFloorAt(this.playerX);
    // Ground bridge around Underground Lab shaft
    const onLabRoof =
      this.world.hasCeilingAt(this.playerX) && prevY >= -4 && this.playerY <= 0 && this.playerVy <= 0;

    if (onLabRoof) {
      this.playerY = 0;
      this.playerVy = 0;
      landed = true;
      this.isFlying = false;
      this.jumpCount = 0;
    } else if (this.playerY <= floorY) {
      this.playerY = floorY;
      this.playerVy = 0;
      landed = true;
      this.isFlying = false;
      this.jumpCount = 0;
    }
    this.isGrounded = landed;

    // Zone visit tracking
    const zone = this.world.getZoneAt(this.playerX);
    if (!this.visitedZones.has(zone)) {
      this.visitedZones.add(zone);
      this.callbacks.onZoneVisited(zone);
    }

    // Camera follow with look-ahead
    const lookAhead = this.facing * 85;
    const targetCamX = this.playerX + lookAhead + this.touchInput.lookDeltaX * 1.4;
    const targetCamY = this.playerY + (this.sizeState === 'giant' ? 120 : 75) - this.touchInput.lookDeltaY * 0.6;
    this.touchInput.lookDeltaX = 0;
    this.touchInput.lookDeltaY = 0;

    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 7);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 6);
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt);
  }

  private updateEnemies(dt: number) {
    const playerZone = this.world.getZoneAt(this.playerX);

    for (let i = 0; i < this.enemies.length; i++) {
      const en = this.enemies[i];
      if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
      if (en.attackCooldown > 0) en.attackCooldown = Math.max(0, en.attackCooldown - dt);
      if (en.attackAnimTimer > 0) en.attackAnimTimer = Math.max(0, en.attackAnimTimer - dt);

      if (en.liftedTimer > 0) {
        en.liftedTimer -= dt;
        en.y += 110 * dt;
        continue;
      }

      const dx = this.playerX - en.x;
      const dy = this.playerY - en.y;
      const dist = Math.hypot(dx, dy);

      // Boss Telegraphed Slam
      if (en.telegraphTimer > 0) {
        en.telegraphTimer -= dt;
        if (en.telegraphTimer <= 0) {
          en.attackAnimTimer = 0.28;
          this.vfx.spawnExplosion(en.x, en.y + 15, '#ef4444', 18, 280);
          this.cameraShake = 0.35;
          if (Math.hypot(this.playerX - en.x, this.playerY - en.y) < 130) {
            this.damagePlayer(en.attackPower * 1.55);
          }
        }
        continue;
      }

      if (dist < 650 || en.isMissionEnemy || en.isBoss) {
        en.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > en.attackRange * 0.8) {
          en.vx = en.facing * en.speed;
          en.walkPhase += dt * 10;
        } else {
          en.vx *= 0.8;
          if (en.attackCooldown <= 0) {
            if (en.isBoss && en.bossPhase >= 2 && Math.random() < 0.35) {
              en.telegraphTimer = 0.85;
              en.attackCooldown = 2.6;
            } else if (en.isRanged && Math.abs(dx) > 105) {
              const spd = 480;
              const len = Math.max(1, dist);
              this.vfx.spawnProjectile({
                x: en.x + en.facing * 24,
                y: en.y + 44,
                vx: (dx / len) * spd,
                vy: (dy / len) * spd,
                radius: en.isBoss ? 12 : 8,
                damage: en.attackPower,
                color: en.isBoss ? '#e879f9' : '#ef4444',
                coreColor: '#ffffff',
                life: 1.5,
                fromPlayer: false,
                kind: 'bolt',
              });
              en.attackAnimTimer = 0.28;
              en.attackCooldown = en.isBoss ? 1.25 : 1.85;
            } else if (dist < en.attackRange + 35) {
              this.vfx.spawnSlash(en.x + en.facing * 35, en.y + 40, en.facing, 56, '#ef4444', 0);
              this.damagePlayer(en.attackPower);
              en.attackAnimTimer = 0.28;
              en.attackCooldown = en.isBoss ? 1.1 : 1.45;
            }
          }
        }
      } else {
        // Patrol
        en.vx = en.patrolDir * en.speed * 0.45;
        en.facing = en.patrolDir;
        en.walkPhase += dt * 6;
        if (Math.abs(en.x - en.patrolCenterX) > 220) {
          en.patrolDir *= -1;
        }
      }

      en.x += en.vx * dt;
      if (en.y < -8) {
        if (en.x < 5075) en.x = 5075;
        if (en.x > 5925) en.x = 5925;
      }

      if (en.isFlying) {
        const targetFlyY = this.playerY + 68 + Math.sin(this.elapsed * 2.5 + en.id) * 24;
        en.y += (targetFlyY - en.y) * Math.min(1, dt * 3);
      } else {
        const prevEnY = en.y;
        en.vy -= 1700 * dt;
        en.y += en.vy * dt;
        const onLabRoof =
          this.world.hasCeilingAt(en.x) && prevEnY >= -4 && en.y <= 0 && en.vy <= 0;
        const fl = this.world.getFloorAt(en.x);
        if (onLabRoof) {
          en.y = 0;
          en.vy = 0;
        } else if (en.y <= fl) {
          en.y = fl;
          en.vy = 0;
        }
      }
    }

    // Keep mission waves populated without dead air or over-spawning
    if (this.activeMission && this.activeMission.objectiveType !== 'boss') {
      const missionAlive = this.enemies.filter((e) => e.isMissionEnemy).length;
      const needed = this.activeMission.targetCount - this.missionProgress;
      this.spawnCooldown -= dt;
      if (missionAlive === 0 && needed > 0) {
        this.spawnCooldown = Math.min(this.spawnCooldown, 0.35);
      }
      if (
        missionAlive < 4 &&
        this.spawnCooldown <= 0 &&
        (this.activeMission.objectiveType === 'survive' ||
          this.activeMission.objectiveType === 'destroy_cores' ||
          missionAlive < needed)
      ) {
        const batch =
          this.activeMission.objectiveType === 'survive' ||
          this.activeMission.objectiveType === 'destroy_cores'
            ? Math.min(3, 4 - missionAlive)
            : Math.min(3, Math.max(1, needed - missionAlive));
        this.spawnMissionWave(playerZone, this.activeMission.enemyTypes, batch);
        this.spawnCooldown = 2.6;
      }
    } else if (this.activeSideMission) {
      const sideAlive = this.enemies.filter((e) => e.isMissionEnemy).length;
      const needed = this.activeSideMission.targetCount - this.missionProgress;
      this.spawnCooldown -= dt;
      if (sideAlive === 0 && needed > 0) {
        this.spawnCooldown = Math.min(this.spawnCooldown, 0.35);
      }
      if (sideAlive < 3 && sideAlive < needed && this.spawnCooldown <= 0) {
        const batch = Math.min(3, Math.max(1, needed - sideAlive));
        this.spawnMissionWave(this.activeSideMission.zone, ['alien_warrior', 'robot_sentry', 'heavy_mech'], batch);
        this.spawnCooldown = 2.2;
      }
    }
  }

  private updateProjectilesCollision() {
    for (let i = this.vfx.projectiles.length - 1; i >= 0; i--) {
      const pr = this.vfx.projectiles[i];
      if (pr.fromPlayer) {
        let hit = false;
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const en = this.enemies[j];
          if (pr.hitIds.has(en.id)) continue;
          if (Math.hypot(pr.x - en.x, pr.y - (en.y + 42)) < pr.radius + (en.isBoss ? 48 : 30)) {
            pr.hitIds.add(en.id);
            this.damageEnemyAt(j, pr.damage, pr.kind === 'shield' || pr.kind === 'missile');
            this.registerHitCombo();
            hit = true;
            if (!pr.pierce) break;
          }
        }
        // Check Mission Cores
        if (!hit || pr.pierce) {
          for (const core of this.world.missionCores) {
            if (core.destroyed) continue;
            if (Math.hypot(pr.x - core.x, pr.y - (core.y + 38)) < pr.radius + 32) {
              core.hp -= pr.damage;
              this.vfx.spawnExplosion(core.x, core.y + 38, '#ef4444', 8, 150);
              this.vfx.spawnFloatingText(core.x, core.y + 82, `-${pr.damage}`, '#fca5a5', 1);
              hit = true;
              if (core.hp <= 0) {
                core.destroyed = true;
                this.missionProgress += 1;
                audioEngine.playSfx('explosion');
              }
              if (!pr.pierce) break;
            }
          }
        }
        if (hit && !pr.pierce) {
          this.vfx.projectiles.splice(i, 1);
        }
      } else {
        if (Math.hypot(pr.x - this.playerX, pr.y - (this.playerY + 42)) < pr.radius + 26 * this.getScale()) {
          this.damagePlayer(pr.damage);
          this.vfx.projectiles.splice(i, 1);
        }
      }
    }
  }

  private damagePlayer(rawDmg: number) {
    if (this.dodgeTimer > 0 || this.isPhasing) {
      this.vfx.spawnFloatingText(this.playerX, this.playerY + 95, 'EVADE!', '#38bdf8', 1.1);
      return;
    }
    if (this.sizeState === 'tiny' && Math.random() < 0.45) {
      this.vfx.spawnFloatingText(this.playerX, this.playerY + 85, 'DODGE', '#38bdf8', 1);
      return;
    }

    const blockMult = this.isBlocking ? 0.22 : 1.0;
    const defMitigation = 100 / (100 + this.defense + (this.rallyBuffTimer > 0 ? 18 : 0));
    const finalDmg = Math.max(4, Math.round(rawDmg * blockMult * defMitigation));
    this.hp = Math.max(0, this.hp - finalDmg);

    if (this.isBlocking) {
      this.vfx.spawnFloatingText(this.playerX, this.playerY + 95, 'BLOCKED', '#60a5fa', 1.05);
      audioEngine.playSfx('shield');
    } else {
      this.vfx.spawnFloatingText(this.playerX, this.playerY + 95, `-${finalDmg}`, '#fb7185', 1);
      this.cameraShake = Math.max(this.cameraShake, 0.16);
    }

    if (this.hp <= 0) {
      this.setMode('paused');
      this.callbacks.onPlayerDefeated();
    }
  }

  private updateCollectiblesAndMission(dt: number) {
    // Collectibles auto-pickup
    for (const col of WORLD_COLLECTIBLES) {
      if (this.save.collectedIds.includes(col.id)) continue;
      const pos = this.world.collectiblePositions.get(col.id);
      if (!pos) continue;
      if (Math.hypot(this.playerX - pos.x, this.playerY + 35 - pos.y) < 58) {
        this.vfx.spawnExplosion(pos.x, pos.y, '#facc15', 14, 180);
        audioEngine.playSfx('collect');
        this.callbacks.onCollectibleFound(col.id, col.label);
      }
    }

    // Active Story Mission completion check
    if (this.activeMission) {
      this.missionElapsed += dt;
      if (this.activeMission.objectiveType === 'survive') {
        this.missionTimer = Math.max(0, this.missionTimer - dt);
        this.missionProgress = Math.round(this.activeMission.targetCount - this.missionTimer);
        if (this.missionTimer <= 0) {
          this.completeStoryMission();
        }
      } else if (this.missionProgress >= this.activeMission.targetCount) {
        this.completeStoryMission();
      }
    } else if (this.activeSideMission) {
      if (this.missionProgress >= this.activeSideMission.targetCount) {
        const finished = this.activeSideMission;
        this.activeSideMission = null;
        this.enemies = this.enemies.filter((e) => !e.isMissionEnemy);
        if (this.enemies.length === 0) {
          this.spawnAmbientPatrols();
        }
        this.vfx.spawnFloatingText(this.playerX, this.playerY + 135, 'SIDE MISSION COMPLETE!', '#34d399', 1.3);
        audioEngine.playSfx('level_up');
        audioEngine.setMusicMood('explore');
        this.callbacks.onSideMissionComplete(finished);
        this.emitHudState();
      }
    }
  }

  private completeStoryMission() {
    if (!this.activeMission) return;
    const m = this.activeMission;
    this.activeMission = null;
    this.enemies = this.enemies.filter((e) => !e.isMissionEnemy && !e.isBoss);
    this.world.clearMissionCores();
    this.setMode('paused');
    audioEngine.playSfx('level_up');
    audioEngine.setMusicMood('menu');

    this.callbacks.onMissionComplete({
      missionId: m.id,
      title: m.title,
      xpEarned: m.xpReward,
      tokensEarned: m.tokenReward,
      unlockedHero: m.unlockHero,
      isFinalMission: m.id === 50,
      outroDialogue: m.outroDialogue,
      durationSec: Math.max(1, Math.round(this.missionElapsed)),
    });
  }

  private getActiveWeather(zone: ZoneId): WeatherType {
    if (this.settings.weatherOverride !== 'dynamic') {
      return this.settings.weatherOverride;
    }
    return ZONES[zone].defaultWeather;
  }

  // ==================== 2D RENDER ====================

  private renderFrame() {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Responsive 2D zoom so 720p virtual framing scales cleanly to desktop & mobile landscape
    const baseZoom = Math.max(0.68, Math.min(1.45, h / 660));
    const giantZoomOut = this.sizeState === 'giant' ? 0.86 : 1.0;
    this.zoom = Math.max(0.55, Math.min(1.5, baseZoom * giantZoomOut + this.userZoomOffset));

    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * 14 * this.cameraShake * 3 : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * 14 * this.cameraShake * 3 : 0;
    const drawCamX = this.camX + shakeX;
    const drawCamY = this.camY + shakeY;
    const groundScreenY = h * 0.78;

    const curZone = this.world.getZoneAt(this.playerX);
    const weather = this.getActiveWeather(curZone);

    // 1. Sky, Sun/Moon, Parallax Skylines & Biomes
    this.world.drawBackground(
      ctx,
      w,
      h,
      drawCamX,
      drawCamY,
      groundScreenY,
      this.zoom,
      curZone,
      this.dayRatio,
      weather,
      this.elapsed,
      this.settings.quality
    );

    // 2. Ground, Underground Lab, Platforms, Traffic, NPCs, Mission Cores
    this.world.drawForegroundWorld(
      ctx,
      w,
      h,
      drawCamX,
      drawCamY,
      groundScreenY,
      this.zoom,
      this.elapsed
    );

    // 3. Collectibles & Side Mission Beacons
    this.world.drawBeaconsAndCollectibles(
      ctx,
      w,
      drawCamX,
      drawCamY,
      groundScreenY,
      this.zoom,
      this.save.collectedIds,
      this.save.completedSideMissions,
      this.elapsed
    );

    // 4. Enemies & Bosses
    for (const en of this.enemies) {
      const renderEn: EnemyRenderState = {
        id: en.id,
        type: en.type,
        isBoss: en.isBoss,
        bossId: en.bossId,
        name: en.name,
        x: en.x,
        y: en.y,
        vx: en.vx,
        facing: en.facing,
        hp: en.hp,
        maxHp: en.maxHp,
        hitFlash: en.hitFlash,
        liftedTimer: en.liftedTimer,
        telegraphTimer: en.telegraphTimer,
        attackTimer: en.attackAnimTimer,
        bossPhase: en.bossPhase,
        walkPhase: en.walkPhase,
        isLocked: this.lockedEnemyId === en.id,
      };
      const shadowFloor =
        en.y >= -4 && this.world.hasCeilingAt(en.x) ? 0 : this.world.getFloorAt(en.x);
      drawEnemy2D(
        ctx,
        renderEn,
        w,
        drawCamX,
        drawCamY,
        groundScreenY,
        shadowFloor,
        this.zoom,
        this.elapsed
      );
    }

    // 5. Player Hero
    const shieldThrown = this.vfx.projectiles.some((p) => p.fromPlayer && p.kind === 'shield');
    drawHero2D(
      ctx,
      {
        heroId: this.heroId,
        skin: this.heroSkin,
        x: this.playerX,
        y: this.playerY,
        vx: this.playerVx,
        vy: this.playerVy,
        facing: this.facing,
        isGrounded: this.isGrounded,
        isFlying: this.isFlying,
        isBlocking: this.isBlocking,
        isPhasing: this.isPhasing,
        isWebSwinging: this.webSwingTimer > 0,
        sizeScale: this.getScale(),
        attackTimer: this.attackTimer,
        attackCombo: this.attackCombo,
        specialTimer: this.specialTimer,
        rallyBuffTimer: this.rallyBuffTimer,
        shieldThrown,
        elapsed: this.elapsed,
      },
      w,
      drawCamX,
      drawCamY,
      groundScreenY,
      this.world.getFloorAt(this.playerX),
      this.zoom
    );

    // 6. Combat VFX, Projectiles, Beams, Lightning & Damage Numbers
    this.vfx.draw(ctx, w, drawCamX, drawCamY, groundScreenY, this.zoom, this.elapsed);

    // 7. Mission Target Markers & Off-Screen Edge Indicators
    if (this.isPlaying) {
      this.drawMissionIndicators(ctx, w, h, drawCamX, drawCamY, groundScreenY);
    }

    // 8. Dynamic Weather Overlay (Rain / Lightning / Cosmic Embers)
    this.world.drawWeatherOverlay(ctx, w, h, weather, this.settings.quality);

    ctx.restore();
  }

  private drawMissionIndicators(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    camX: number,
    camY: number,
    groundScreenY: number
  ) {
    const toScreen = (wx: number, wy: number) => ({
      sx: w * 0.5 + (wx - camX) * this.zoom,
      sy: groundScreenY - (wy - camY) * this.zoom,
    });

    const drawChevron = (sx: number, sy: number, color: string, label?: string) => {
      const bob = Math.sin(this.elapsed * 6) * 4;
      const y = sy + bob;
      ctx.save();
      ctx.fillStyle = color;
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, y + 9);
      ctx.lineTo(sx - 7, y - 3);
      ctx.lineTo(sx + 7, y - 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (label) {
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.fillText(label, sx, y - 8);
      }
      ctx.restore();
    };

    const offscreenTargets: { wx: number; wy: number; label: string; color: string }[] = [];

    // Highlight active mission enemies & bosses
    for (const en of this.enemies) {
      if (!en.isMissionEnemy && !en.isBoss) continue;
      const topY = en.y + (en.isBoss ? 145 : 108);
      const { sx, sy } = toScreen(en.x, topY);
      const inView = sx >= 24 && sx <= w - 24 && sy >= 36 && sy <= h - 36;
      if (inView) {
        drawChevron(sx, sy, en.isBoss ? '#f43f5e' : '#fbbf24', en.isBoss ? 'BOSS' : undefined);
      } else {
        offscreenTargets.push({
          wx: en.x,
          wy: en.y + 45,
          label: en.isBoss ? 'BOSS' : 'TARGET',
          color: en.isBoss ? '#f43f5e' : '#fbbf24',
        });
      }
    }

    // Highlight un-destroyed Mission Cores
    for (const core of this.world.missionCores) {
      if (core.destroyed) continue;
      const { sx, sy } = toScreen(core.x, core.y + 102);
      const inView = sx >= 24 && sx <= w - 24 && sy >= 36 && sy <= h - 36;
      if (inView) {
        drawChevron(sx, sy, '#fb7185', 'CORE');
      } else {
        offscreenTargets.push({
          wx: core.x,
          wy: core.y + 45,
          label: 'CORE',
          color: '#fb7185',
        });
      }
    }

    // Draw up to 3 off-screen directional edge badges so players never lose track of objectives
    const shown = offscreenTargets.slice(0, 3);
    for (let i = 0; i < shown.length; i++) {
      const t = shown[i];
      const { sx, sy } = toScreen(t.wx, t.wy);
      const isLeft = sx < 24;
      const isRight = sx > w - 24;
      const isBelow = sy > h - 36;
      const isAbove = sy < 48;

      const edgeX = isLeft ? 74 : isRight ? w - 74 : Math.max(90, Math.min(w - 90, sx));
      const edgeY = isBelow ? h - 108 : isAbove ? 92 : Math.max(108, Math.min(h - 115, sy + i * 28));
      const arrow = isLeft ? '◄ ' : isRight ? ' ►' : isBelow ? ' ▼' : ' ▲';
      const distMeters = Math.round(Math.hypot(t.wx - this.playerX, t.wy - this.playerY) / 18);
      const text = isLeft ? `◄ ${t.label} ${distMeters}m` : `${t.label} ${distMeters}m${arrow}`;

      ctx.save();
      ctx.font = 'bold 11px sans-serif';
      const tw = ctx.measureText(text).width + 18;
      ctx.fillStyle = 'rgba(9, 13, 24, 0.88)';
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(edgeX - tw / 2, edgeY - 12, tw, 24, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = t.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, edgeX, edgeY + 0.5);
      ctx.restore();
    }
  }

  private emitHudState() {
    const def = HEROES[this.heroId];
    const curZone = this.world.getZoneAt(this.playerX);
    const weather = this.getActiveWeather(curZone);

    const boss = this.enemies.find((e) => e.isBoss);
    const locked = this.lockedEnemyId ? this.enemies.find((e) => e.id === this.lockedEnemyId) : null;

    let nearbyPrompt: string | null = null;
    if (!this.activeMission && !this.activeSideMission) {
      for (const sm of SIDE_MISSIONS) {
        if (this.save.completedSideMissions.includes(sm.id)) continue;
        const pos = this.world.sideBeaconPositions.get(sm.id);
        if (pos && Math.hypot(this.playerX - pos.x, this.playerY - pos.y) < 120) {
          nearbyPrompt = `Press E or Tap: Start "${sm.title}"`;
          break;
        }
      }
    }

    const timeLabel =
      this.dayRatio < 0.2
        ? 'Midnight'
        : this.dayRatio < 0.35
          ? 'Dawn'
          : this.dayRatio < 0.65
            ? 'Daylight'
            : this.dayRatio < 0.8
              ? 'Golden Sunset'
              : 'Nightfall';

    this.callbacks.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: Math.round(this.maxHp),
      energy: Math.round(this.energy),
      maxEnergy: Math.round(this.maxEnergy),
      ultimateCharge: Math.round(this.ultimateCharge),
      comboCount: this.hitComboCount,
      comboTimer: this.hitComboTimer,
      special1Cooldown: Number(this.special1Cd.toFixed(1)),
      special1MaxCooldown: def.special1.cooldown * this.cooldownFactor,
      special2Cooldown: Number(this.special2Cd.toFixed(1)),
      special2MaxCooldown: def.special2.cooldown * this.cooldownFactor,
      dodgeCooldown: Number(this.dodgeCd.toFixed(1)),
      isFlying: this.isFlying,
      isBlocking: this.isBlocking,
      isPhasing: this.isPhasing,
      sizeState: this.sizeState,
      currentZone: curZone,
      timeOfDayLabel: timeLabel,
      weather,
      lockedTargetName: locked ? locked.name : null,
      lockedTargetHp: locked ? Math.max(0, Math.round(locked.hp)) : 0,
      lockedTargetMaxHp: locked ? locked.maxHp : 1,
      bossActive: boss
        ? {
            name: BOSSES[boss.bossId!].name,
            title: BOSSES[boss.bossId!].title,
            hp: Math.max(0, Math.round(boss.hp)),
            maxHp: boss.maxHp,
            phase: boss.bossPhase,
          }
        : null,
      activeObjective: this.activeMission
        ? {
            title: this.activeMission.title,
            label: this.activeMission.objectiveLabel,
            progress: this.missionProgress,
            target: this.activeMission.targetCount,
            timeRemaining:
              this.activeMission.objectiveType === 'survive'
                ? Math.ceil(this.missionTimer)
                : undefined,
            isSideMission: false,
          }
        : this.activeSideMission
          ? {
              title: this.activeSideMission.title,
              label: 'Clear Hostiles',
              progress: this.missionProgress,
              target: this.activeSideMission.targetCount,
              isSideMission: true,
            }
          : null,
      nearbyPrompt,
      playerX: Math.round(this.playerX),
      playerZ: Math.round(this.playerY),
      fps: Math.round(this.fpsSamples),
    });
  }

  // ==================== INPUT & LIFECYCLE ====================

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    audioEngine.unlock();

    if (e.code === 'Escape') {
      if (this.isPlaying || this.isPaused) {
        this.callbacks.onPauseRequest();
      }
      return;
    }

    if (!this.isPlaying || this.isPaused) return;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        this.triggerJumpOrFly();
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.triggerDodge();
        break;
      case 'Digit1':
        this.triggerSpecial1();
        break;
      case 'Digit2':
        this.triggerSpecial2();
        break;
      case 'Digit3':
      case 'KeyR':
        this.triggerUltimate();
        break;
      case 'KeyF':
        this.toggleFlightOrPerk();
        break;
      case 'KeyT':
        this.toggleTargetLock();
        break;
      case 'KeyE':
        this.interactNearby();
        break;
      case 'Tab':
        e.preventDefault();
        this.callbacks.onQuickHeroCycle();
        break;
      case 'KeyM':
        this.callbacks.onOpenMapRequest();
        break;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private updateAimFromPointer(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const groundScreenY = this.viewH * 0.78;
    this.aimWorldX = this.camX + (lx - this.viewW * 0.5) / this.zoom;
    this.aimWorldY = this.camY + (groundScreenY - ly) / this.zoom;
    this.hasMouseAim = true;
  }

  private onPointerDown = (e: PointerEvent) => {
    audioEngine.unlock();
    if (!this.isPlaying || this.isPaused) return;
    if (e.pointerType === 'mouse') {
      this.updateAimFromPointer(e);
      if (e.button === 0) {
        this.triggerLightAttack();
      } else if (e.button === 2) {
        this.triggerHeavyAttack();
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isPlaying || this.isPaused) return;
    if (e.pointerType === 'mouse' && e.target === this.canvas) {
      this.updateAimFromPointer(e);
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onWheel = (e: WheelEvent) => {
    if (!this.isPlaying) return;
    this.userZoomOffset = Math.max(-0.25, Math.min(0.35, this.userZoomOffset - e.deltaY * 0.0005));
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.viewW = w;
    this.viewH = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.canvas.removeEventListener('wheel', this.onWheel);

    if (this.canvas.parentNode === this.container) {
      this.container.removeChild(this.canvas);
    }
  }
}
