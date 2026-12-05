import { SIDE_MISSIONS, WORLD_COLLECTIBLES } from '../data/worldZones';
import { GraphicsQuality, WeatherType, ZoneId } from '../types/game';

export interface ZoneSpan2D {
  id: ZoneId;
  minX: number;
  maxX: number;
  centerX: number;
  skyTopDay: string;
  skyBotDay: string;
  skyTopNight: string;
  skyBotNight: string;
  groundTop: string;
  groundBody: string;
  accent: string;
}

export const ZONE_SPANS_2D: Record<ZoneId, ZoneSpan2D> = {
  forest: {
    id: 'forest',
    minX: -6600,
    maxX: -4400,
    centerX: -5500,
    skyTopDay: '#1e4d5c',
    skyBotDay: '#68a392',
    skyTopNight: '#081822',
    skyBotNight: '#12313b',
    groundTop: '#2f6f44',
    groundBody: '#1b2b20',
    accent: '#4ade80',
  },
  desert: {
    id: 'desert',
    minX: -4400,
    maxX: -2200,
    centerX: -3300,
    skyTopDay: '#355c8a',
    skyBotDay: '#e89b5a',
    skyTopNight: '#141226',
    skyBotNight: '#3c2432',
    groundTop: '#b85d32',
    groundBody: '#592917',
    accent: '#fbbf24',
  },
  nyc: {
    id: 'nyc',
    minX: -2200,
    maxX: 2200,
    centerX: 0,
    skyTopDay: '#1d4ed8',
    skyBotDay: '#7dd3fc',
    skyTopNight: '#060c1f',
    skyBotNight: '#172554',
    groundTop: '#334155',
    groundBody: '#111827',
    accent: '#38bdf8',
  },
  wakanda: {
    id: 'wakanda',
    minX: 2200,
    maxX: 4400,
    centerX: 3300,
    skyTopDay: '#254f73',
    skyBotDay: '#81d4b8',
    skyTopNight: '#0b1026',
    skyBotNight: '#2c1e4a',
    groundTop: '#3c7a52',
    groundBody: '#1e2c26',
    accent: '#c084fc',
  },
  enemy_base: {
    id: 'enemy_base',
    minX: 4400,
    maxX: 6600,
    centerX: 5500,
    skyTopDay: '#2c222e',
    skyBotDay: '#69343b',
    skyTopNight: '#0e0a12',
    skyBotNight: '#2b1119',
    groundTop: '#3b3f4a',
    groundBody: '#171921',
    accent: '#f87171',
  },
  alien_planet: {
    id: 'alien_planet',
    minX: 6600,
    maxX: 8800,
    centerX: 7700,
    skyTopDay: '#3b154d',
    skyBotDay: '#a8436f',
    skyTopNight: '#12061e',
    skyBotNight: '#3b1045',
    groundTop: '#5e3566',
    groundBody: '#24122b',
    accent: '#e879f9',
  },
  space_orbit: {
    id: 'space_orbit',
    minX: 8800,
    maxX: 11000,
    centerX: 9900,
    skyTopDay: '#030712',
    skyBotDay: '#0c1b3a',
    skyTopNight: '#02040a',
    skyBotNight: '#091124',
    groundTop: '#2b3952',
    groundBody: '#0f172a',
    accent: '#60a5fa',
  },
};

export interface Platform2D {
  x: number;
  y: number;
  w: number;
  h: number;
  zone: ZoneId;
  style: 'stark' | 'rooftop' | 'wakanda' | 'wood' | 'mesa' | 'hydra' | 'titan' | 'orbit';
  oneWay: boolean;
}

export interface AmbientNpc2D {
  x: number;
  zone: ZoneId;
  vx: number;
  minX: number;
  maxX: number;
  shirtColor: string;
  hairColor: string;
  phase: number;
}

export interface TrafficCar2D {
  x: number;
  vx: number;
  minX: number;
  maxX: number;
  color: string;
  isPolice: boolean;
}

export interface WeatherDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
}

export interface StarSpec {
  rx: number;
  ry: number;
  size: number;
  phase: number;
}

export interface MissionCore2D {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  pulse: number;
}

export class World2D {
  public readonly minWorldX = -6550;
  public readonly maxWorldX = 10950;
  public readonly labHoleMinX = 5365;
  public readonly labHoleMaxX = 5635;
  public readonly labFloorY = -220;

  public platforms: Platform2D[] = [];
  public npcs: AmbientNpc2D[] = [];
  public cars: TrafficCar2D[] = [];
  public missionCores: MissionCore2D[] = [];
  public sideBeaconPositions = new Map<string, { x: number; y: number; zone: ZoneId }>();
  public collectiblePositions = new Map<string, { x: number; y: number; zone: ZoneId }>();

  private stars: StarSpec[] = [];
  private weatherDrops: WeatherDrop[] = [];
  private lightningFlash = 0;
  private lightningTimer = 4;

  constructor() {
    this.buildPlatforms();
    this.buildBeaconsAndCollectibles();
    this.buildAmbientLife();
    this.buildSkySeeds();
  }

  private buildPlatforms() {
    const p = (
      x: number,
      y: number,
      w: number,
      zone: ZoneId,
      style: Platform2D['style'],
      h = 18
    ) => {
      this.platforms.push({ x, y, w, h, zone, style, oneWay: true });
    };

    // NYC & Avengers Tower
    p(-180, 165, 360, 'nyc', 'stark', 20);
    p(-110, 305, 220, 'nyc', 'stark', 18);
    p(-760, 125, 260, 'nyc', 'rooftop');
    p(-460, 210, 210, 'nyc', 'rooftop');
    p(300, 130, 240, 'nyc', 'rooftop');
    p(610, 220, 250, 'nyc', 'rooftop');
    p(-1350, 140, 280, 'nyc', 'rooftop');
    p(1220, 145, 270, 'nyc', 'rooftop');

    // Northern Forest
    p(-5850, 115, 230, 'forest', 'wood');
    p(-5560, 205, 250, 'forest', 'wood');
    p(-5220, 130, 240, 'forest', 'wood');
    p(-4900, 185, 210, 'forest', 'wood');

    // Mojave Red Canyon
    p(-3760, 110, 260, 'desert', 'mesa');
    p(-3400, 195, 280, 'desert', 'mesa');
    p(-3020, 120, 250, 'desert', 'mesa');
    p(-2680, 175, 220, 'desert', 'mesa');

    // Wakanda
    p(2820, 120, 250, 'wakanda', 'wakanda');
    p(3180, 215, 310, 'wakanda', 'wakanda');
    p(3580, 140, 260, 'wakanda', 'wakanda');
    p(3940, 190, 220, 'wakanda', 'wakanda');

    // Hydra Fortress & Underground Lab
    p(4960, 135, 260, 'enemy_base', 'hydra');
    p(5800, 135, 260, 'enemy_base', 'hydra');
    p(5390, -105, 220, 'enemy_base', 'hydra'); // Catwalk inside subterranean shaft
    p(5150, -135, 190, 'enemy_base', 'hydra');
    p(5680, -135, 190, 'enemy_base', 'hydra');

    // Titan Rift
    p(7220, 115, 240, 'alien_planet', 'titan');
    p(7580, 210, 280, 'alien_planet', 'titan');
    p(7960, 135, 250, 'alien_planet', 'titan');
    p(8280, 240, 210, 'alien_planet', 'titan');

    // Orbital Space Arena
    p(9360, 120, 270, 'space_orbit', 'orbit');
    p(9740, 225, 340, 'space_orbit', 'orbit');
    p(10180, 130, 270, 'space_orbit', 'orbit');
    p(10540, 195, 220, 'space_orbit', 'orbit');
  }

  private buildBeaconsAndCollectibles() {
    const sideOffsets: Record<ZoneId, { x: number; y: number }> = {
      nyc: { x: 420, y: 0 },
      wakanda: { x: 3440, y: 0 },
      forest: { x: -5350, y: 0 },
      desert: { x: -3280, y: 0 },
      enemy_base: { x: 5500, y: -220 },
      alien_planet: { x: 7740, y: 0 },
      space_orbit: { x: 9920, y: 0 },
    };

    for (const sm of SIDE_MISSIONS) {
      const pos = sideOffsets[sm.zone];
      this.sideBeaconPositions.set(sm.id, { x: pos.x, y: pos.y, zone: sm.zone });
    }

    const colCoords: Record<string, { x: number; y: number }> = {
      col_nyc_1: { x: 240, y: 24 },
      col_nyc_2: { x: -630, y: 155 },
      col_nyc_3: { x: 0, y: 335 },
      col_wak_1: { x: 3330, y: 245 },
      col_wak_2: { x: 3710, y: 170 },
      col_for_1: { x: -5730, y: 145 },
      col_for_2: { x: -5430, y: 235 },
      col_des_1: { x: -3620, y: 140 },
      col_des_2: { x: -3260, y: 225 },
      col_lab_1: { x: 5090, y: 165 },
      col_lab_2: { x: 5500, y: -190 },
      col_ali_1: { x: 7340, y: 145 },
      col_ali_2: { x: 7720, y: 240 },
      col_spc_1: { x: 9500, y: 150 },
      col_spc_2: { x: 9910, y: 255 },
    };

    for (const col of WORLD_COLLECTIBLES) {
      const pos = colCoords[col.id] ?? { x: ZONE_SPANS_2D[col.zone].centerX, y: 30 };
      this.collectiblePositions.set(col.id, { x: pos.x, y: pos.y, zone: col.zone });
    }
  }

  private buildAmbientLife() {
    const shirtPalette = ['#38bdf8', '#f59e0b', '#e2e8f0', '#fb7185', '#34d399', '#a78bfa'];
    const addNpc = (zone: ZoneId, x: number, span: number, idx: number) => {
      this.npcs.push({
        x,
        zone,
        vx: (idx % 2 === 0 ? 1 : -1) * (42 + (idx % 4) * 10),
        minX: x - span,
        maxX: x + span,
        shirtColor: shirtPalette[idx % shirtPalette.length],
        hairColor: idx % 3 === 0 ? '#1e293b' : idx % 3 === 1 ? '#78350f' : '#d97706',
        phase: idx * 1.3,
      });
    };

    for (let i = 0; i < 8; i++) addNpc('nyc', -900 + i * 260, 220, i);
    for (let i = 0; i < 4; i++) addNpc('wakanda', 2750 + i * 330, 180, i + 8);
    for (let i = 0; i < 3; i++) addNpc('desert', -3750 + i * 380, 180, i + 12);

    const carColors = ['#facc15', '#eab308', '#0ea5e9', '#e2e8f0', '#ef4444'];
    for (let i = 0; i < 6; i++) {
      this.cars.push({
        x: -1600 + i * 620,
        vx: (i % 2 === 0 ? 1 : -1) * (150 + (i % 3) * 35),
        minX: -2050,
        maxX: 2050,
        color: carColors[i % carColors.length],
        isPolice: i === 2 || i === 5,
      });
    }
  }

  private buildSkySeeds() {
    for (let i = 0; i < 95; i++) {
      this.stars.push({
        rx: (Math.sin(i * 12.9898) * 43758.5453) % 1,
        ry: Math.abs((Math.sin(i * 78.233) * 19341.123) % 1) * 0.72,
        size: 1 + (i % 3) * 0.7,
        phase: i * 0.8,
      });
    }
    for (let i = 0; i < 110; i++) {
      this.weatherDrops.push({
        x: Math.random() * 1600,
        y: Math.random() * 900,
        speed: 520 + Math.random() * 340,
        len: 14 + Math.random() * 14,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }
  }

  public getZoneAt(x: number): ZoneId {
    if (x < -4400) return 'forest';
    if (x < -2200) return 'desert';
    if (x < 2200) return 'nyc';
    if (x < 4400) return 'wakanda';
    if (x < 6600) return 'enemy_base';
    if (x < 8800) return 'alien_planet';
    return 'space_orbit';
  }

  public getFloorAt(x: number): number {
    // Hydra Underground Lab recessed bunker floor
    if (x >= 5060 && x <= 5940) {
      return this.labFloorY;
    }
    return 0;
  }

  public hasCeilingAt(x: number): boolean {
    // Subterranean lab has solid ground deck on the left & right of the central shaft opening
    if ((x >= 5060 && x < this.labHoleMinX) || (x > this.labHoleMaxX && x <= 5940)) {
      return true;
    }
    return false;
  }

  public spawnMissionCores(zone: ZoneId, count: number) {
    this.missionCores = [];
    const span = ZONE_SPANS_2D[zone];
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * 220;
      const x = span.centerX + offset;
      // In Hydra Fortress, cores directly inside the central shaft sit on labFloorY (-220);
      // cores over solid bunker ground or outside the bunker sit cleanly at y = 0.
      const inBunkerShaft =
        zone === 'enemy_base' && x >= this.labHoleMinX - 10 && x <= this.labHoleMaxX + 10;
      const y = inBunkerShaft ? this.labFloorY : 0;
      this.missionCores.push({
        id: i + 1,
        x,
        y,
        hp: 340,
        maxHp: 340,
        destroyed: false,
        pulse: i * 0.9,
      });
    }
  }

  public clearMissionCores() {
    this.missionCores = [];
  }

  public updateAmbient(dt: number, weather: WeatherType, viewW: number, viewH: number) {
    for (const npc of this.npcs) {
      npc.x += npc.vx * dt;
      npc.phase += dt * 7;
      if (npc.x < npc.minX) {
        npc.x = npc.minX;
        npc.vx = Math.abs(npc.vx);
      } else if (npc.x > npc.maxX) {
        npc.x = npc.maxX;
        npc.vx = -Math.abs(npc.vx);
      }
    }

    for (const car of this.cars) {
      car.x += car.vx * dt;
      if (car.x < car.minX) {
        car.x = car.minX;
        car.vx = Math.abs(car.vx);
      } else if (car.x > car.maxX) {
        car.x = car.maxX;
        car.vx = -Math.abs(car.vx);
      }
    }

    for (const core of this.missionCores) {
      core.pulse += dt * 4;
    }

    if (weather === 'rain' || weather === 'storm') {
      for (const d of this.weatherDrops) {
        d.x -= d.speed * 0.25 * dt;
        d.y += d.speed * dt;
        if (d.y > viewH + 20) {
          d.y = -20;
          d.x = Math.random() * (viewW + 240);
        }
        if (d.x < -40) d.x += viewW + 240;
      }
    } else if (weather === 'cosmic') {
      for (const d of this.weatherDrops) {
        d.y -= 42 * dt;
        d.x += Math.sin(d.y * 0.02) * 20 * dt;
        if (d.y < -10) {
          d.y = viewH + 10;
          d.x = Math.random() * viewW;
        }
      }
    }

    if (weather === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 0.65;
        this.lightningTimer = 3.5 + Math.random() * 5;
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
    }
  }

  public drawBackground(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    camX: number,
    camY: number,
    groundScreenY: number,
    zoom: number,
    zone: ZoneId,
    dayRatio: number,
    weather: WeatherType,
    elapsed: number,
    quality: GraphicsQuality
  ) {
    const span = ZONE_SPANS_2D[zone];
    // Sun elevation (0 = midnight, 0.25 = dawn/day, 0.5 = noon, 0.75 = dusk)
    const sunElev = Math.sin(dayRatio * Math.PI); // 0 at night, 1 at noon
    const isSpace = zone === 'space_orbit';
    const dayBlend = isSpace ? 0.12 : Math.max(0, Math.min(1, sunElev * 1.25));

    // Sky Gradient
    const topCol = lerpHex(span.skyTopNight, span.skyTopDay, dayBlend);
    const botCol = lerpHex(span.skyBotNight, span.skyBotDay, dayBlend);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
    skyGrad.addColorStop(0, topCol);
    skyGrad.addColorStop(0.75, botCol);
    skyGrad.addColorStop(1, span.groundBody);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Stars at Night or Space / Titan
    const starAlpha = isSpace ? 0.92 : zone === 'alien_planet' ? 0.65 : Math.max(0, (1 - dayBlend) * 0.85);
    if (starAlpha > 0.05) {
      const starCount = quality === 'LOW' ? 40 : this.stars.length;
      for (let i = 0; i < starCount; i++) {
        const st = this.stars[i];
        const sx = (((Math.abs(st.rx) * viewW * 1.4 - camX * 0.025) % viewW) + viewW) % viewW;
        const sy = st.ry * viewH;
        const twinkle = 0.6 + 0.4 * Math.sin(elapsed * 2.5 + st.phase);
        ctx.fillStyle = `rgba(241, 245, 249, ${(starAlpha * twinkle).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, st.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Celestial Body (Sun / Moon / Earth / Shattered Titan Moon)
    this.drawCelestial(ctx, viewW, viewH, camX, zone, dayRatio, dayBlend, elapsed);

    // Distant Parallax Mountains / Skylines / Cruisers
    this.drawParallaxLayers(ctx, viewW, viewH, camX, camY, groundScreenY, zoom, zone, dayBlend, elapsed, quality);
  }

  private drawCelestial(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    camX: number,
    zone: ZoneId,
    dayRatio: number,
    dayBlend: number,
    elapsed: number
  ) {
    if (zone === 'space_orbit') {
      // Glowing curved Earth horizon on lower-right sky
      const ex = viewW * 0.72 - camX * 0.015;
      const ey = viewH * 0.92;
      const er = Math.min(viewW, viewH) * 0.52;
      const g = ctx.createRadialGradient(ex - er * 0.25, ey - er * 0.25, er * 0.1, ex, ey, er);
      g.addColorStop(0, '#38bdf8');
      g.addColorStop(0.65, '#1d4ed8');
      g.addColorStop(1, '#091126');
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (zone === 'alien_planet') {
      // Massive ringed crimson/violet Titan moon
      const mx = viewW * 0.75 - ((camX - 7700) * 0.02);
      const my = viewH * 0.24;
      ctx.save();
      const grad = ctx.createRadialGradient(mx - 22, my - 22, 10, mx, my, 82);
      grad.addColorStop(0, '#f0abfc');
      grad.addColorStop(0.5, '#9333ea');
      grad.addColorStop(1, '#3b0764');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mx, my, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(mx, my, 128, 22, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Standard Sun / Moon arc
    const cx = viewW * (0.18 + dayRatio * 0.64);
    const cy = viewH * (0.45 - Math.sin(dayRatio * Math.PI) * 0.31);
    const isDay = dayBlend > 0.35;
    ctx.save();
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, isDay ? 92 : 64);
    glow.addColorStop(0, isDay ? 'rgba(254, 240, 138, 0.95)' : 'rgba(226, 232, 240, 0.9)');
    glow.addColorStop(0.4, isDay ? 'rgba(251, 191, 36, 0.35)' : 'rgba(148, 163, 184, 0.25)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, isDay ? 92 : 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isDay ? '#fef08a' : '#e2e8f0';
    ctx.beginPath();
    ctx.arc(cx, cy, isDay ? 26 : 20, 0, Math.PI * 2);
    ctx.fill();

    // Soft drifting clouds
    ctx.fillStyle = isDay ? 'rgba(255,255,255,0.22)' : 'rgba(148,163,184,0.12)';
    for (let i = 0; i < 6; i++) {
      const cloudX = (((i * 340 + elapsed * (8 + i * 2) - camX * 0.06) % (viewW + 260)) + (viewW + 260)) % (viewW + 260) - 130;
      const cloudY = 65 + (i % 3) * 58;
      ctx.beginPath();
      ctx.ellipse(cloudX, cloudY, 72, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cloudX - 30, cloudY + 6, 44, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cloudX + 34, cloudY + 5, 48, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawParallaxLayers(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    _viewH: number,
    camX: number,
    _camY: number,
    groundScreenY: number,
    zoom: number,
    zone: ZoneId,
    dayBlend: number,
    elapsed: number,
    quality: GraphicsQuality
  ) {
    const horizonY = groundScreenY;

    if (zone === 'nyc') {
      // Far Manhattan skyline (0.2x parallax)
      this.drawSkylineStrip(ctx, viewW, horizonY, camX * 0.2, '#0f172a', 170, 95, dayBlend, false);
      // Mid Manhattan skyscrapers (0.45x parallax)
      this.drawSkylineStrip(ctx, viewW, horizonY, camX * 0.45, '#1e293b', 250, 72, dayBlend, quality !== 'LOW');
      // Iconic Avengers Tower at world X = 0
      const towerScreenX = viewW * 0.5 + (0 - camX) * zoom;
      if (towerScreenX > -350 && towerScreenX < viewW + 350) {
        this.drawAvengersTower(ctx, towerScreenX, horizonY, zoom, elapsed);
      }
    } else if (zone === 'wakanda') {
      this.drawMountainStrip(ctx, viewW, horizonY, camX * 0.18, '#16382b', 190);
      this.drawWakandaSpires(ctx, viewW, horizonY, camX * 0.45, elapsed);
      // Wakanda purple sky-shield shimmer arch
      ctx.save();
      ctx.strokeStyle = `rgba(192, 132, 252, ${(0.22 + 0.08 * Math.sin(elapsed * 2)).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(viewW * 0.5, horizonY + 120, Math.max(viewW * 0.6, 520), Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.restore();
    } else if (zone === 'forest') {
      this.drawMountainStrip(ctx, viewW, horizonY, camX * 0.16, '#13312d', 220);
      this.drawPineLayer(ctx, viewW, horizonY, camX * 0.38, '#194531', 110);
      this.drawPineLayer(ctx, viewW, horizonY, camX * 0.65, '#123625', 82);
    } else if (zone === 'desert') {
      this.drawMesaStrip(ctx, viewW, horizonY, camX * 0.18, '#7c331c', 180);
      this.drawMesaStrip(ctx, viewW, horizonY, camX * 0.42, '#5c2412', 120);
    } else if (zone === 'enemy_base') {
      this.drawSkylineStrip(ctx, viewW, horizonY, camX * 0.25, '#18181f', 165, 110, 0, false);
      // Sweeping Hydra red searchlights
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const bx = (((i * 420 - camX * 0.4) % viewW) + viewW) % viewW;
        const ang = -Math.PI / 2 + Math.sin(elapsed * 1.1 + i * 2) * 0.48;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.11)';
        ctx.beginPath();
        ctx.moveTo(bx, horizonY);
        ctx.lineTo(bx + Math.cos(ang - 0.11) * 620, horizonY + Math.sin(ang - 0.11) * 620);
        ctx.lineTo(bx + Math.cos(ang + 0.11) * 620, horizonY + Math.sin(ang + 0.11) * 620);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (zone === 'alien_planet') {
      this.drawMountainStrip(ctx, viewW, horizonY, camX * 0.22, '#2d123d', 210);
      // Floating shattered rocks & magenta crystal spires
      ctx.save();
      for (let i = 0; i < 7; i++) {
        const rx = (((i * 250 - camX * 0.45) % (viewW + 180)) + (viewW + 180)) % (viewW + 180) - 90;
        const ry = horizonY - 120 - (i % 3) * 55 + Math.sin(elapsed * 1.4 + i) * 10;
        ctx.fillStyle = '#4c1d63';
        ctx.beginPath();
        ctx.moveTo(rx - 22, ry);
        ctx.lineTo(rx, ry - 38);
        ctx.lineTo(rx + 24, ry - 4);
        ctx.lineTo(rx + 8, ry + 26);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    } else if (zone === 'space_orbit') {
      // Background Chitauri battle cruisers & plasma tracer lines
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const sx = (((i * 520 - camX * 0.25 + elapsed * 14) % (viewW + 300)) + (viewW + 300)) % (viewW + 300) - 150;
        const sy = horizonY - 220 - (i % 2) * 85;
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx - 90, sy);
        ctx.lineTo(sx - 35, sy - 16);
        ctx.lineTo(sx + 85, sy - 6);
        ctx.lineTo(sx + 105, sy + 6);
        ctx.lineTo(sx - 40, sy + 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sx - 86, sy - 3, 10, 6);
      }
      ctx.restore();
    }
  }

  private drawSkylineStrip(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    horizonY: number,
    scrollX: number,
    color: string,
    maxH: number,
    widthStep: number,
    dayBlend: number,
    withWindows: boolean
  ) {
    const startIdx = Math.floor(scrollX / widthStep) - 1;
    const count = Math.ceil(viewW / widthStep) + 3;
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const sx = idx * widthStep - scrollX;
      const hash = Math.abs(Math.sin(idx * 17.31) * 999);
      const bh = 65 + (hash % maxH);
      const bw = widthStep - 4;
      ctx.fillStyle = color;
      ctx.fillRect(sx, horizonY - bh, bw, bh + 4);
      if (withWindows) {
        const winAlpha = dayBlend > 0.55 ? 0.18 : 0.65;
        ctx.fillStyle = `rgba(253, 224, 71, ${winAlpha})`;
        for (let wy = horizonY - bh + 12; wy < horizonY - 14; wy += 16) {
          for (let wx = sx + 8; wx < sx + bw - 10; wx += 14) {
            if (((wx + wy + idx) * 7) % 5 !== 0) {
              ctx.fillRect(wx, wy, 6, 8);
            }
          }
        }
      }
    }
  }

  private drawAvengersTower(
    ctx: CanvasRenderingContext2D,
    cx: number,
    horizonY: number,
    zoom: number,
    elapsed: number
  ) {
    ctx.save();
    const s = zoom;
    const w = 135 * s;
    const h = 410 * s;
    const topY = horizonY - h;

    // Spire & Tapered Glass Body
    const towerGrad = ctx.createLinearGradient(cx - w / 2, topY, cx + w / 2, horizonY);
    towerGrad.addColorStop(0, '#38bdf8');
    towerGrad.addColorStop(0.35, '#1e3a5f');
    towerGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = towerGrad;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(cx - w * 0.52, horizonY);
    ctx.lineTo(cx - w * 0.42, topY + h * 0.25);
    ctx.lineTo(cx - w * 0.2, topY);
    ctx.lineTo(cx + w * 0.14, topY + h * 0.08);
    ctx.lineTo(cx + w * 0.44, topY + h * 0.25);
    ctx.lineTo(cx + w * 0.52, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stark Helipad Overhang Deck
    const padY = horizonY - 165 * s;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.fillRect(cx - w * 0.72, padY, w * 1.44, 14 * s);
    ctx.strokeRect(cx - w * 0.72, padY, w * 1.44, 14 * s);

    // Glowing "A" Avengers Emblem on Upper Tower
    const emblemY = topY + 86 * s;
    const glowAlpha = 0.65 + 0.35 * Math.sin(elapsed * 3.2);
    ctx.strokeStyle = `rgba(56, 189, 248, ${glowAlpha.toFixed(2)})`;
    ctx.lineWidth = Math.max(2, 3.5 * s);
    ctx.beginPath();
    ctx.arc(cx, emblemY, 22 * s, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.font = `700 ${Math.round(24 * s)}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A', cx, emblemY + 1);
    ctx.restore();
  }

  private drawMountainStrip(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    horizonY: number,
    scrollX: number,
    color: string,
    maxH: number
  ) {
    const step = 130;
    const startIdx = Math.floor(scrollX / step) - 2;
    const count = Math.ceil(viewW / step) + 4;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-40, horizonY + 10);
    for (let i = 0; i <= count; i++) {
      const idx = startIdx + i;
      const sx = idx * step - scrollX;
      const h = 70 + (Math.abs(Math.sin(idx * 13.7)) * maxH);
      ctx.lineTo(sx, horizonY - h);
    }
    ctx.lineTo(viewW + 40, horizonY + 10);
    ctx.closePath();
    ctx.fill();
  }

  private drawPineLayer(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    horizonY: number,
    scrollX: number,
    color: string,
    treeH: number
  ) {
    const step = 56;
    const startIdx = Math.floor(scrollX / step) - 2;
    const count = Math.ceil(viewW / step) + 4;
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const sx = idx * step - scrollX;
      const h = treeH * (0.75 + Math.abs(Math.sin(idx * 7.1)) * 0.45);
      ctx.beginPath();
      ctx.moveTo(sx, horizonY - h);
      ctx.lineTo(sx - 24, horizonY);
      ctx.lineTo(sx + 24, horizonY);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawMesaStrip(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    horizonY: number,
    scrollX: number,
    color: string,
    maxH: number
  ) {
    const step = 220;
    const startIdx = Math.floor(scrollX / step) - 1;
    const count = Math.ceil(viewW / step) + 3;
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const sx = idx * step - scrollX;
      const h = 60 + Math.abs(Math.sin(idx * 9.4)) * maxH;
      ctx.beginPath();
      ctx.moveTo(sx - 10, horizonY);
      ctx.lineTo(sx + 28, horizonY - h);
      ctx.lineTo(sx + step - 42, horizonY - h);
      ctx.lineTo(sx + step + 5, horizonY);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawWakandaSpires(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    horizonY: number,
    scrollX: number,
    elapsed: number
  ) {
    const step = 180;
    const startIdx = Math.floor(scrollX / step) - 1;
    const count = Math.ceil(viewW / step) + 3;
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const sx = idx * step - scrollX;
      const h = 110 + (Math.abs(Math.sin(idx * 5.3)) * 120);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx - 34, horizonY);
      ctx.quadraticCurveTo(sx - 24, horizonY - h * 0.7, sx, horizonY - h);
      ctx.quadraticCurveTo(sx + 24, horizonY - h * 0.7, sx + 34, horizonY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden disc ring
      ctx.fillStyle = `rgba(192, 132, 252, ${(0.4 + 0.3 * Math.sin(elapsed * 3 + idx)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, horizonY - h * 0.58, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  public drawForegroundWorld(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    camX: number,
    camY: number,
    groundScreenY: number,
    zoom: number,
    elapsed: number
  ) {
    const toScreenX = (wx: number) => viewW * 0.5 + (wx - camX) * zoom;
    const toScreenY = (wy: number) => groundScreenY - (wy - camY) * zoom;

    const minVisX = camX - (viewW * 0.6) / zoom;
    const maxVisX = camX + (viewW * 0.6) / zoom;

    // Ground slabs per visible zone
    for (const span of Object.values(ZONE_SPANS_2D)) {
      if (span.maxX < minVisX || span.minX > maxVisX) continue;
      const sx1 = toScreenX(Math.max(span.minX, minVisX - 80));
      const sx2 = toScreenX(Math.min(span.maxX, maxVisX + 80));
      const gy = toScreenY(0);

      // Hydra Underground Lab cutaway chamber (from x 5060..5940)
      if (span.id === 'enemy_base') {
        const leftDeckX = toScreenX(5060);
        const holeL = toScreenX(this.labHoleMinX);
        const holeR = toScreenX(this.labHoleMaxX);
        const rightDeckX = toScreenX(5940);
        const labFloorScreenY = toScreenY(this.labFloorY);

        // Dark bunker backdrop
        ctx.fillStyle = '#0e1118';
        ctx.fillRect(leftDeckX, gy, rightDeckX - leftDeckX, labFloorScreenY - gy);

        // Glowing containment reactor tubes inside Underground Lab
        for (let r = 0; r < 4; r++) {
          const rx = toScreenX(5140 + r * 225);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.fillRect(rx - 18 * zoom, gy + 32 * zoom, 36 * zoom, 155 * zoom);
          ctx.strokeRect(rx - 18 * zoom, gy + 32 * zoom, 36 * zoom, 155 * zoom);
        }

        // Lab subfloor
        ctx.fillStyle = '#27272a';
        ctx.fillRect(leftDeckX, labFloorScreenY, rightDeckX - leftDeckX, viewH - labFloorScreenY + 200);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(leftDeckX, labFloorScreenY, rightDeckX - leftDeckX, 4 * zoom);

        // Ground deck left & right of shaft opening
        ctx.fillStyle = span.groundBody;
        ctx.fillRect(sx1, gy, leftDeckX - sx1, viewH - gy + 200);
        ctx.fillRect(rightDeckX, gy, sx2 - rightDeckX, viewH - gy + 200);
        ctx.fillStyle = span.groundTop;
        ctx.fillRect(sx1, gy, holeL - sx1, 16 * zoom);
        ctx.fillRect(holeR, gy, sx2 - holeR, 16 * zoom);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(sx1, gy, holeL - sx1, 3 * zoom);
        ctx.fillRect(holeR, gy, sx2 - holeR, 3 * zoom);
      } else {
        ctx.fillStyle = span.groundBody;
        ctx.fillRect(sx1, gy, sx2 - sx1, viewH - gy + 240);
        ctx.fillStyle = span.groundTop;
        ctx.fillRect(sx1, gy, sx2 - sx1, 16 * zoom);
        // Subtle road markings in NYC & Desert
        if (span.id === 'nyc') {
          ctx.fillStyle = '#facc15';
          const dashStart = Math.floor(minVisX / 90) * 90;
          for (let dx = dashStart; dx < maxVisX; dx += 90) {
            if (dx >= -2200 && dx <= 2200) {
              ctx.fillRect(toScreenX(dx), gy + 7 * zoom, 42 * zoom, 3 * zoom);
            }
          }
        } else {
          ctx.fillStyle = span.accent;
          ctx.globalAlpha = 0.45;
          ctx.fillRect(sx1, gy, sx2 - sx1, 2.5 * zoom);
          ctx.globalAlpha = 1;
        }
      }

      // Zone Border Portal Gate at maxX
      if (span.maxX < this.maxWorldX - 60 && span.maxX >= minVisX && span.maxX <= maxVisX) {
        const px = toScreenX(span.maxX);
        ctx.save();
        const ringR = 54 * zoom;
        const pulse = 0.65 + 0.35 * Math.sin(elapsed * 4);
        ctx.strokeStyle = span.accent;
        ctx.globalAlpha = pulse;
        ctx.lineWidth = 4 * zoom;
        ctx.beginPath();
        ctx.ellipse(px, gy - ringR * 0.9, 18 * zoom, ringR * 0.9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Solid Platforms
    for (const pl of this.platforms) {
      if (pl.x + pl.w < minVisX || pl.x > maxVisX) continue;
      const sx = toScreenX(pl.x);
      const sy = toScreenY(pl.y);
      const sw = pl.w * zoom;
      const sh = pl.h * zoom;

      const fillMap: Record<Platform2D['style'], [string, string]> = {
        stark: ['#0f172a', '#38bdf8'],
        rooftop: ['#1e293b', '#64748b'],
        wakanda: ['#1f2937', '#c084fc'],
        wood: ['#3f2718', '#4ade80'],
        mesa: ['#7c2d12', '#f59e0b'],
        hydra: ['#18181b', '#ef4444'],
        titan: ['#3b0764', '#e879f9'],
        orbit: ['#172554', '#60a5fa'],
      };
      const [bg, top] = fillMap[pl.style];
      ctx.fillStyle = bg;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = top;
      ctx.fillRect(sx, sy, sw, 4 * zoom);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);
    }

    // Traffic Cars (NYC)
    for (const car of this.cars) {
      if (car.x < minVisX - 100 || car.x > maxVisX + 100) continue;
      const cx = toScreenX(car.x);
      const cy = toScreenY(0);
      const dir = car.vx >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(dir * zoom, zoom);
      ctx.fillStyle = car.color;
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-36, -24, 72, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-20, -36, 38, 13, 3);
      ctx.fill();
      ctx.stroke();
      if (car.isPolice) {
        ctx.fillStyle = Math.floor(elapsed * 6) % 2 === 0 ? '#ef4444' : '#38bdf8';
        ctx.fillRect(-5, -40, 10, 4);
      }
      // Wheels
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(-20, -5, 7, 0, Math.PI * 2);
      ctx.arc(20, -5, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Civilian NPCs
    for (const npc of this.npcs) {
      if (npc.x < minVisX - 60 || npc.x > maxVisX + 60) continue;
      const nx = toScreenX(npc.x);
      const ny = toScreenY(0);
      const stride = Math.sin(npc.phase) * 5;
      ctx.save();
      ctx.translate(nx, ny);
      ctx.scale(zoom, zoom);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2;
      // Legs
      ctx.beginPath();
      ctx.moveTo(-3, -18);
      ctx.lineTo(-3 + stride, 0);
      ctx.moveTo(3, -18);
      ctx.lineTo(3 - stride, 0);
      ctx.stroke();
      // Torso
      ctx.fillStyle = npc.shirtColor;
      ctx.fillRect(-7, -38, 14, 21);
      ctx.strokeRect(-7, -38, 14, 21);
      // Head
      ctx.fillStyle = '#f1c27d';
      ctx.beginPath();
      ctx.arc(0, -45, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = npc.hairColor;
      ctx.beginPath();
      ctx.arc(0, -48, 7, Math.PI, 0);
      ctx.fill();
      ctx.restore();
    }

    // Mission Cores
    for (const core of this.missionCores) {
      if (core.destroyed || core.x < minVisX - 80 || core.x > maxVisX + 80) continue;
      const sx = toScreenX(core.x);
      const sy = toScreenY(core.y + 38);
      const pulse = 1 + 0.12 * Math.sin(core.pulse);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(zoom * pulse, zoom * pulse);
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(22, 0);
      ctx.lineTo(0, 34);
      ctx.lineTo(-22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Health bar
      const pct = Math.max(0, core.hp / core.maxHp);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-26, -48, 52, 6);
      ctx.fillStyle = '#f87171';
      ctx.fillRect(-26, -48, 52 * pct, 6);
      ctx.restore();
    }
  }

  public drawBeaconsAndCollectibles(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    camX: number,
    camY: number,
    groundScreenY: number,
    zoom: number,
    collectedIds: string[],
    completedSideIds: string[],
    elapsed: number
  ) {
    const toScreenX = (wx: number) => viewW * 0.5 + (wx - camX) * zoom;
    const toScreenY = (wy: number) => groundScreenY - (wy - camY) * zoom;

    // Collectibles
    for (const col of WORLD_COLLECTIBLES) {
      if (collectedIds.includes(col.id)) continue;
      const pos = this.collectiblePositions.get(col.id);
      if (!pos) continue;
      const sx = toScreenX(pos.x);
      if (sx < -60 || sx > viewW + 60) continue;
      const bob = Math.sin(elapsed * 3.5 + pos.x * 0.05) * 6;
      const sy = toScreenY(pos.y + bob);

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(zoom, zoom);
      ctx.rotate(elapsed * 1.4);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Side Mission Beacons
    for (const sm of SIDE_MISSIONS) {
      if (completedSideIds.includes(sm.id)) continue;
      const pos = this.sideBeaconPositions.get(sm.id);
      if (!pos) continue;
      const sx = toScreenX(pos.x);
      if (sx < -80 || sx > viewW + 80) continue;
      const sy = toScreenY(pos.y);

      ctx.save();
      const grad = ctx.createLinearGradient(sx, sy - 220 * zoom, sx, sy);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0.42)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx - 18 * zoom, sy - 220 * zoom, 36 * zoom, 220 * zoom);

      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy - 42 * zoom, 14 * zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = `700 ${Math.round(13 * zoom)}px "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', sx, sy - 41 * zoom);
      ctx.restore();
    }
  }

  public drawWeatherOverlay(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    weather: WeatherType,
    quality: GraphicsQuality
  ) {
    if (weather === 'rain' || weather === 'storm') {
      const count = quality === 'LOW' ? 50 : this.weatherDrops.length;
      ctx.save();
      ctx.lineWidth = 1.4;
      for (let i = 0; i < count; i++) {
        const d = this.weatherDrops[i];
        ctx.strokeStyle = `rgba(186, 230, 253, ${d.alpha})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.25, d.y + d.len);
        ctx.stroke();
      }
      ctx.restore();
    } else if (weather === 'cosmic') {
      const count = quality === 'LOW' ? 35 : 75;
      ctx.save();
      for (let i = 0; i < count; i++) {
        const d = this.weatherDrops[i];
        ctx.fillStyle = i % 2 === 0 ? 'rgba(232, 121, 249, 0.55)' : 'rgba(96, 165, 250, 0.55)';
        ctx.beginPath();
        ctx.arc(d.x, d.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.lightningFlash > 0.02) {
      ctx.fillStyle = `rgba(224, 242, 254, ${Math.min(0.45, this.lightningFlash)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }
}

function lerpHex(a: string, b: string, t: number): string {
  const c1 = parseInt(a.slice(1), 16);
  const c2 = parseInt(b.slice(1), 16);
  const r1 = (c1 >> 16) & 255;
  const g1 = (c1 >> 8) & 255;
  const b1 = c1 & 255;
  const r2 = (c2 >> 16) & 255;
  const g2 = (c2 >> 8) & 255;
  const b2 = c2 & 255;
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${bl})`;
}
