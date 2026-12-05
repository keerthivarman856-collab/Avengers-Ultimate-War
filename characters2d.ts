import { HEROES } from '../data/heroes';
import { BOSSES } from '../data/worldZones';
import { BossId, EnemyType, HeroId, HeroSkin } from '../types/game';

export interface HeroRenderState {
  heroId: HeroId;
  skin: HeroSkin;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  isGrounded: boolean;
  isFlying: boolean;
  isBlocking: boolean;
  isPhasing: boolean;
  isWebSwinging: boolean;
  sizeScale: number;
  attackTimer: number;
  attackCombo: number;
  specialTimer: number;
  rallyBuffTimer: number;
  shieldThrown: boolean;
  elapsed: number;
}

export interface EnemyRenderState {
  id: number;
  type: EnemyType;
  isBoss: boolean;
  bossId?: BossId;
  name: string;
  x: number;
  y: number;
  vx: number;
  facing: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  liftedTimer: number;
  telegraphTimer: number;
  attackTimer: number;
  bossPhase: number;
  walkPhase: number;
  isLocked: boolean;
}

export function drawHero2D(
  ctx: CanvasRenderingContext2D,
  h: HeroRenderState,
  viewW: number,
  camX: number,
  camY: number,
  groundScreenY: number,
  floorY: number,
  zoom: number
) {
  const sx = viewW * 0.5 + (h.x - camX) * zoom;
  const sy = groundScreenY - (h.y - camY) * zoom;
  const def = HEROES[h.heroId];
  const scale = def.scaleFactor * h.sizeScale * zoom;

  // Web-swing tether line
  if (h.isWebSwinging) {
    const anchorX = sx + h.facing * 95 * zoom;
    const anchorY = sy - 230 * zoom;
    ctx.save();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.5 * zoom;
    ctx.beginPath();
    ctx.moveTo(sx + h.facing * 8 * scale, sy - 58 * scale);
    ctx.lineTo(anchorX, anchorY);
    ctx.stroke();
    ctx.restore();
  }

  // Ground drop shadow
  const heightAboveFloor = Math.max(0, h.y - floorY);
  const shadowScale = Math.max(0.32, 1 - heightAboveFloor / 280);
  const shadowY = groundScreenY - (floorY - camY) * zoom;
  ctx.save();
  ctx.fillStyle = `rgba(4, 7, 15, ${(0.45 * shadowScale).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(sx, shadowY + 2, 24 * scale * shadowScale, 6.5 * scale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const speedMag = Math.abs(h.vx);
  const running = h.isGrounded && speedMag > 25;
  const stride = running ? Math.sin(h.elapsed * 15) * 13 : 0;
  const armSwing = running ? Math.sin(h.elapsed * 15) * 0.65 : 0;
  const breathe = Math.sin(h.elapsed * 4.2) * 1.5;
  const atkProgress = h.attackTimer > 0 ? Math.sin((h.attackTimer / 0.24) * Math.PI) : 0;
  const tilt = h.isFlying ? Math.max(-0.35, Math.min(0.35, (h.vx / 450) * 0.28)) * h.facing : running ? 0.08 : 0;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(h.facing * scale, scale);
  ctx.rotate(tilt);

  if (h.isPhasing) {
    ctx.globalAlpha = 0.48;
  }

  // Rally / Kinetic / Rage Buff Halo
  if (h.rallyBuffTimer > 0 || h.specialTimer > 0) {
    ctx.save();
    ctx.strokeStyle = h.skin.emissive;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -40, 38 + Math.sin(h.elapsed * 14) * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const ink = '#090d16';
  const primary = h.skin.primary;
  const secondary = h.skin.secondary;
  const accent = h.skin.accent;
  const emissive = h.skin.emissive;

  // Flowing Cape (Thor, Doctor Strange, Scarlet Witch, Vision)
  if (
    h.heroId === 'thor' ||
    h.heroId === 'doctor_strange' ||
    h.heroId === 'scarlet_witch' ||
    h.heroId === 'vision'
  ) {
    const capeColor =
      h.heroId === 'vision'
        ? '#eab308'
        : h.heroId === 'scarlet_witch'
          ? '#be123c'
          : '#b91c1c';
    const flutter = Math.sin(h.elapsed * 7) * 5 + (speedMag > 40 || h.isFlying ? 14 : 2);
    ctx.fillStyle = capeColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -58 + breathe);
    ctx.quadraticCurveTo(-24 - flutter, -34, -22 - flutter * 1.2, -6);
    ctx.lineTo(-4, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Doctor Strange tall high collar
    if (h.heroId === 'doctor_strange') {
      ctx.beginPath();
      ctx.moveTo(-11, -56 + breathe);
      ctx.lineTo(-16, -73 + breathe);
      ctx.lineTo(-3, -63 + breathe);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Flight Jet Plumes (Iron Man & Vision)
  if (h.isFlying && (h.heroId === 'iron_man' || h.heroId === 'vision')) {
    const flameLen = 18 + Math.sin(h.elapsed * 32) * 6;
    ctx.fillStyle = emissive;
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(0, flameLen);
    ctx.lineTo(6, -2);
    ctx.closePath();
    ctx.fill();
  }

  // Back Leg
  drawLimb(ctx, -5, -26, -6 - stride * 0.85, -2, 8.5, secondary, ink);
  // Front Leg
  drawLimb(ctx, 5, -26, 6 + stride * 0.85, -2, 9, primary, ink);

  // Back Arm
  ctx.save();
  ctx.translate(-9, -52 + breathe);
  ctx.rotate(-armSwing - atkProgress * 0.35);
  drawLimb(ctx, 0, 0, -4, 22, 7.5, primary, ink);
  ctx.restore();

  // Torso (wider silhouette for Hulk)
  const torsoW = h.heroId === 'hulk' ? 34 : 24;
  const torsoH = h.heroId === 'hulk' ? 35 : 31;
  ctx.fillStyle = primary;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-torsoW / 2, -57 + breathe, torsoW, torsoH, 6);
  ctx.fill();
  ctx.stroke();

  // Hero-Specific Chest Details
  if (h.heroId === 'iron_man') {
    ctx.fillStyle = secondary;
    ctx.fillRect(-7, -53 + breathe, 14, 16);
    ctx.fillStyle = emissive;
    ctx.beginPath();
    ctx.arc(2, -46 + breathe, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.heroId === 'captain_america') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-9, -37 + breathe, 18, 9);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-9, -37 + breathe, 4, 9);
    ctx.fillRect(5, -37 + breathe, 4, 9);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(1, -47 + breathe, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.heroId === 'thor') {
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(-5, -51 + breathe, 3.6, 0, Math.PI * 2);
    ctx.arc(6, -51 + breathe, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.heroId === 'black_panther') {
    ctx.strokeStyle = emissive;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -54 + breathe);
    ctx.lineTo(0, -47 + breathe);
    ctx.lineTo(7, -54 + breathe);
    ctx.stroke();
  } else if (h.heroId === 'spider_man') {
    ctx.fillStyle = secondary;
    ctx.fillRect(-10, -40 + breathe, 20, 12);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(1, -47 + breathe, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.heroId === 'doctor_strange') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(1, -48 + breathe, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(1, -48 + breathe, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.heroId === 'ant_man') {
    ctx.fillStyle = secondary;
    ctx.fillRect(-11, -35 + breathe, 22, 6);
    ctx.fillStyle = emissive;
    ctx.fillRect(-3, -35 + breathe, 6, 6);
  } else if (h.heroId === 'vision') {
    ctx.fillStyle = secondary;
    ctx.fillRect(-8, -54 + breathe, 16, 18);
  }

  // Head & Iconic Mask / Helmet / Tiara
  ctx.save();
  ctx.translate(1, -69 + breathe);
  const skinTone =
    h.heroId === 'hulk'
      ? primary
      : h.heroId === 'vision'
        ? primary
        : '#f1c27d';
  const headBaseColor =
    h.heroId === 'iron_man' ||
    h.heroId === 'spider_man' ||
    h.heroId === 'black_panther' ||
    h.heroId === 'ant_man'
      ? primary
      : skinTone;

  ctx.fillStyle = headBaseColor;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.arc(0, 0, h.heroId === 'hulk' ? 13 : 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (h.heroId === 'iron_man') {
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.roundRect(1, -6, 9, 12, 3);
    ctx.fill();
    ctx.fillStyle = emissive;
    ctx.fillRect(3, -3, 6, 2.5);
  } else if (h.heroId === 'captain_america') {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(0, -1, 11, Math.PI * 0.85, Math.PI * 2.1);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-3, -10, 6, 5);
  } else if (h.heroId === 'spider_man') {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(2, -4);
    ctx.lineTo(10, -6);
    ctx.lineTo(7, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (h.heroId === 'black_panther') {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-6, -9);
    ctx.lineTo(-4, -17);
    ctx.lineTo(0, -10);
    ctx.moveTo(2, -10);
    ctx.lineTo(5, -17);
    ctx.lineTo(7, -8);
    ctx.fill();
    ctx.fillStyle = emissive;
    ctx.fillRect(3, -3, 6, 2.4);
  } else if (h.heroId === 'ant_man') {
    ctx.fillStyle = secondary;
    ctx.fillRect(1, -4, 9, 5);
    ctx.fillStyle = emissive;
    ctx.fillRect(3, -3, 6, 3);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-6, -18);
    ctx.moveTo(4, -10);
    ctx.lineTo(9, -18);
    ctx.stroke();
  } else if (h.heroId === 'thor') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-2, -3, 11, Math.PI * 0.85, Math.PI * 1.9);
    ctx.fill();
    ctx.fillStyle = emissive;
    ctx.fillRect(4, -3, 4, 2.5);
  } else if (h.heroId === 'scarlet_witch') {
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.arc(-2, -1, 11.5, Math.PI * 0.65, Math.PI * 1.9);
    ctx.fill();
    // Iconic Scarlet Crown Tiara
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(0, -17);
    ctx.lineTo(4, -10);
    ctx.lineTo(8, -16);
    ctx.lineTo(9, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (h.heroId === 'doctor_strange') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, -4, 11, Math.PI, 0);
    ctx.fill();
  } else if (h.heroId === 'vision') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(5, -7);
    ctx.lineTo(8, -4);
    ctx.lineTo(5, -1);
    ctx.lineTo(2, -4);
    ctx.closePath();
    ctx.fill();
  } else if (h.heroId === 'hulk') {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-9, -14, 18, 6);
    ctx.fillStyle = '#86efac';
    ctx.fillRect(4, -3, 5, 2.5);
  }
  ctx.restore();

  // Front Arm + Hero Signature Weapon / Aura
  ctx.save();
  ctx.translate(6, -52 + breathe);
  const punchRot = h.isBlocking
    ? -0.7
    : atkProgress > 0
      ? -1.45 * atkProgress
      : armSwing * 0.7;
  ctx.rotate(punchRot);
  drawLimb(ctx, 0, 0, 10 + atkProgress * 12, 16 - atkProgress * 14, h.heroId === 'hulk' ? 11 : 8, primary, ink);

  // Signature Weapons & Hand FX
  const handX = 11 + atkProgress * 12;
  const handY = 16 - atkProgress * 14;
  if (h.heroId === 'thor') {
    // Stormbreaker
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(handX - 4, handY + 10);
    ctx.lineTo(handX + 8, handY - 22);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(handX + 2, handY - 28, 16, 11, 2);
    ctx.fill();
    ctx.stroke();
    if (atkProgress > 0.1 || h.specialTimer > 0) {
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(handX + 10, handY - 22, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (h.heroId === 'captain_america' && !h.shieldThrown) {
    // Vibranium Shield
    const shX = h.isBlocking ? handX + 8 : handX + 2;
    const shY = h.isBlocking ? handY - 8 : handY;
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(shX, shY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(shX, shY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(shX, shY, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.heroId === 'doctor_strange') {
    // Rotating Eldritch Mandala Ring
    ctx.save();
    ctx.translate(handX + 4, handY);
    ctx.rotate(h.elapsed * 5);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
  } else if (h.heroId === 'scarlet_witch') {
    // Chaos Magic Orbiting Glow
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(handX + 4, handY, 6 + Math.sin(h.elapsed * 12) * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.heroId === 'iron_man' && (atkProgress > 0.1 || h.specialTimer > 0)) {
    ctx.fillStyle = emissive;
    ctx.beginPath();
    ctx.arc(handX + 3, handY, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Energy Guard Barrier when blocking
  if (h.isBlocking) {
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(16, -42, 36, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function drawEnemy2D(
  ctx: CanvasRenderingContext2D,
  e: EnemyRenderState,
  viewW: number,
  camX: number,
  camY: number,
  groundScreenY: number,
  floorY: number,
  zoom: number,
  elapsed: number
) {
  const sx = viewW * 0.5 + (e.x - camX) * zoom;
  if (sx < -240 || sx > viewW + 240) return;
  const sy = groundScreenY - (e.y - camY) * zoom;

  const bossDef = e.bossId ? BOSSES[e.bossId] : null;
  const baseScale = e.isBoss && bossDef
    ? bossDef.scale
    : e.type === 'heavy_mech' || e.type === 'mutated_beast'
      ? 1.24
      : e.type === 'elite_commander'
        ? 1.16
        : 0.98;
  const scale = baseScale * zoom;

  // Boss Telegraph Red Danger Ring on floor
  if (e.telegraphTimer > 0) {
    const ty = groundScreenY - (floorY - camY) * zoom;
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
    ctx.lineWidth = 3;
    const rad = 115 * zoom;
    ctx.beginPath();
    ctx.ellipse(sx, ty, rad, rad * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Ground Shadow
  const shadowY = groundScreenY - (floorY - camY) * zoom;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 15, 0.45)';
  ctx.beginPath();
  ctx.ellipse(sx, shadowY + 2, 26 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Target Lock Reticle
  if (e.isLocked) {
    ctx.save();
    ctx.translate(sx, sy - 46 * scale);
    ctx.rotate(elapsed * 2.5);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 38 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(e.facing * scale, scale);

  const ink = '#090d16';
  const flash = e.hitFlash > 0;
  const moving = Math.abs(e.vx) > 20;
  const stride = moving ? Math.sin(e.walkPhase) * 11 : 0;
  const armSwing = moving ? Math.sin(e.walkPhase) * 0.45 : 0;
  const bob = Math.sin(elapsed * 5 + e.id) * 1.5;
  const atk = e.attackTimer > 0 ? Math.sin((e.attackTimer / 0.28) * Math.PI) : 0;

  if (e.type === 'attack_drone' && !e.isBoss) {
    // Winged Chitauri Hover-Drone with twin plasma wings & thruster
    const hover = Math.sin(elapsed * 6 + e.id) * 6;
    ctx.translate(0, -45 + hover);

    // Rear thruster flame
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(-36 - Math.sin(elapsed * 28) * 5, 0);
    ctx.lineTo(-22, 4);
    ctx.closePath();
    ctx.fill();

    // Top & bottom swept Chitauri armor wings
    ctx.fillStyle = flash ? '#ffffff' : '#1e293b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, -5);
    ctx.lineTo(-8, -24);
    ctx.lineTo(14, -14);
    ctx.lineTo(26, 0);
    ctx.lineTo(14, 14);
    ctx.lineTo(-8, 24);
    ctx.lineTo(-18, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold/bronze wing trim & plasma cannon barrel
    ctx.fillStyle = flash ? '#ffffff' : '#d97706';
    ctx.fillRect(-4, -16, 14, 4);
    ctx.fillRect(-4, 12, 14, 4);
    ctx.fillStyle = '#475569';
    ctx.fillRect(16, 4, 14, 5);

    // Glowing Red Sensor Eye
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(10, -1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fecaca';
    ctx.beginPath();
    ctx.arc(11.5, -2, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  } else if (!e.isBoss && e.type === 'heavy_mech') {
    // Bulky Hydra Armored Siege Mech
    const bodyCol = flash ? '#ffffff' : '#3f4552';
    const plateCol = flash ? '#ffffff' : '#64748b';
    const hazard = flash ? '#ffffff' : '#f59e0b';

    // Thick hydraulic legs
    drawLimb(ctx, -9, -28, -11 - stride * 0.75, -2, 11.5, plateCol, ink);
    drawLimb(ctx, 9, -28, 11 + stride * 0.75, -2, 12, bodyCol, ink);

    // Back arm
    drawLimb(ctx, -14, -56 + bob, -18 - atk * 8, -32, 10, plateCol, ink);

    // Shoulder Rocket Pod
    ctx.fillStyle = plateCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-20, -76 + bob, 16, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-10, -73 + bob, 4, 4);
    ctx.fillRect(-10, -67 + bob, 4, 4);

    // Wide armored hull
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-19, -64 + bob, 38, 38, 7);
    ctx.fill();
    ctx.stroke();

    // Hazard stripe & chest reactor
    ctx.fillStyle = hazard;
    ctx.fillRect(-15, -36 + bob, 30, 5);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(5, -50 + bob, 6, 0, Math.PI * 2);
    ctx.fill();

    // Armored Cockpit Dome Head + Red Slit
    ctx.fillStyle = plateCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(2, -71 + bob, 11.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.lineTo(13, -64 + bob);
    ctx.lineTo(-9, -64 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(4, -70 + bob, 8, 3.2);

    // Heavy Power Gauntlet Arm
    ctx.save();
    ctx.translate(12, -54 + bob);
    ctx.rotate(-atk * 1.1 + armSwing * 0.4);
    drawLimb(ctx, 0, 0, 12 + atk * 10, 20 - atk * 12, 12, hazard, ink);
    ctx.restore();

    ctx.restore();
  } else if (!e.isBoss && e.type === 'alien_warrior') {
    // Feral Outrider Alien Raider (crouched, horned crest, dual claws)
    const bodyCol = flash ? '#ffffff' : '#4c1d95';
    const trimCol = flash ? '#ffffff' : '#1e1b4b';
    const glow = '#e879f9';

    // Reverse-jointed agile legs
    drawLimb(ctx, -6, -24, -10 - stride, -2, 8, trimCol, ink);
    drawLimb(ctx, 6, -24, 9 + stride, -2, 8.5, bodyCol, ink);

    // Dorsal energy spikes along back
    ctx.fillStyle = glow;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    for (let s = 0; s < 3; s++) {
      ctx.beginPath();
      ctx.moveTo(-10, -56 + s * 9 + bob);
      ctx.lineTo(-21, -60 + s * 9 + bob);
      ctx.lineTo(-10, -50 + s * 9 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Back slash arm
    ctx.save();
    ctx.translate(-6, -50 + bob);
    ctx.rotate(-armSwing * 0.7 - atk * 0.8);
    drawLimb(ctx, 0, 0, -3, 21, 7, trimCol, ink);
    ctx.restore();

    // Sleek angled alien torso
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-13, -58 + bob);
    ctx.lineTo(13, -55 + bob);
    ctx.lineTo(9, -24 + bob);
    ctx.lineTo(-9, -24 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing alien chest markings
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -50 + bob);
    ctx.lineTo(3, -43 + bob);
    ctx.lineTo(9, -50 + bob);
    ctx.stroke();

    // Horned Alien Skull
    ctx.save();
    ctx.translate(4, -67 + bob);
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11.5, 9.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Swept Horns
    ctx.fillStyle = trimCol;
    ctx.beginPath();
    ctx.moveTo(-2, -7);
    ctx.lineTo(-13, -18);
    ctx.lineTo(3, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = glow;
    ctx.fillRect(3, -3, 7, 3);
    ctx.restore();

    // Front Clawed Arm
    ctx.save();
    ctx.translate(8, -50 + bob);
    ctx.rotate(-atk * 1.4 + armSwing * 0.7);
    drawLimb(ctx, 0, 0, 12 + atk * 8, 17 - atk * 10, 8, bodyCol, ink);
    // Twin plasma claws
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(12 + atk * 8, 17 - atk * 10);
    ctx.lineTo(22 + atk * 10, 21 - atk * 12);
    ctx.moveTo(12 + atk * 8, 14 - atk * 10);
    ctx.lineTo(23 + atk * 10, 15 - atk * 12);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  } else if (!e.isBoss && e.type === 'mutated_beast') {
    // Hulking Bio-Lab Abomination with spiked shoulders & gamma veins
    const bodyCol = flash ? '#ffffff' : '#15803d';
    const trimCol = flash ? '#ffffff' : '#365314';
    const lime = '#a3e635';

    drawLimb(ctx, -9, -27, -11 - stride * 0.8, -2, 11, trimCol, ink);
    drawLimb(ctx, 9, -27, 11 + stride * 0.8, -2, 11.5, bodyCol, ink);

    // Back massive arm
    drawLimb(ctx, -15, -55 + bob, -18, -26, 11, trimCol, ink);

    // Massive hunched torso + shoulder spikes
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-18, -62 + bob, 36, 37, 9);
    ctx.fill();
    ctx.stroke();

    // Bone spikes
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(-14, -60 + bob);
    ctx.lineTo(-22, -73 + bob);
    ctx.lineTo(-6, -62 + bob);
    ctx.moveTo(8, -61 + bob);
    ctx.lineTo(18, -73 + bob);
    ctx.lineTo(16, -58 + bob);
    ctx.fill();
    ctx.stroke();

    // Radioactive Neon Gamma Veins
    ctx.strokeStyle = lime;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-8, -54 + bob);
    ctx.lineTo(0, -45 + bob);
    ctx.lineTo(9, -52 + bob);
    ctx.moveTo(0, -45 + bob);
    ctx.lineTo(2, -32 + bob);
    ctx.stroke();

    // Monster Head + Fangs
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(3, -71 + bob, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lime;
    ctx.fillRect(5, -75 + bob, 7, 3.2);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(4, -66 + bob, 8, 3);

    // Front smashing claw fist
    ctx.save();
    ctx.translate(12, -52 + bob);
    ctx.rotate(-atk * 1.35 + armSwing * 0.5);
    drawLimb(ctx, 0, 0, 12 + atk * 10, 21 - atk * 14, 12, bodyCol, ink);
    ctx.restore();

    ctx.restore();
  } else {
    // Robot Sentry, Elite Commander, and all 5 Unique Multi-Phase Bosses
    const isSentry = e.type === 'robot_sentry' && !e.isBoss;
    const isCommander = e.type === 'elite_commander' && !e.isBoss;

    const palette: Record<EnemyType, [string, string, string]> = {
      robot_sentry: ['#64748b', '#1e293b', '#ef4444'],
      heavy_mech: ['#3f4552', '#64748b', '#f97316'],
      alien_warrior: ['#4c1d95', '#1e1b4b', '#e879f9'],
      attack_drone: ['#334155', '#0f172a', '#ef4444'],
      mutated_beast: ['#15803d', '#365314', '#a3e635'],
      elite_commander: ['#7f1d1d', '#18181b', '#facc15'],
    };

    const [pCol, sCol, glowCol] = bossDef
      ? [bossDef.primaryColor, bossDef.accentColor, bossDef.emissiveColor]
      : palette[e.type];

    const bodyCol = flash ? '#ffffff' : pCol;
    const trimCol = flash ? '#ffffff' : sCol;

    // Flowing Cape for Bosses & Black Order Officers
    if (isCommander || e.bossId === 'loki_commander' || e.bossId === 'ebony_overlord' || e.bossId === 'thanos_eternal') {
      const capeCol =
        e.bossId === 'loki_commander'
          ? '#15803d'
          : e.bossId === 'ebony_overlord'
            ? '#312e81'
            : e.bossId === 'thanos_eternal'
              ? '#581c87'
              : '#991b1b';
      const flutter = Math.sin(elapsed * 6 + e.id) * 5 + (moving ? 10 : 2);
      ctx.fillStyle = flash ? '#ffffff' : capeCol;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, -58 + bob);
      ctx.quadraticCurveTo(-24 - flutter, -34, -22 - flutter, -6);
      ctx.lineTo(-4, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Legs
    drawLimb(ctx, -6, -26, -7 - stride * 0.8, -2, e.isBoss ? 10 : 8.5, trimCol, ink);
    drawLimb(ctx, 6, -26, 7 + stride * 0.8, -2, e.isBoss ? 10.5 : 9, bodyCol, ink);

    // Back Arm
    ctx.save();
    ctx.translate(-9, -52 + bob);
    ctx.rotate(-armSwing * 0.7 - atk * 0.4);
    drawLimb(ctx, 0, 0, -4, 22, e.isBoss ? 9 : 7.5, trimCol, ink);
    ctx.restore();

    // Torso
    const tw = e.isBoss ? 34 : 25;
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-tw / 2, -59 + bob, tw, 35, 6);
    ctx.fill();
    ctx.stroke();

    // Shoulder Pauldrons for Ultron, Thanos, Obsidian Titan & Sentries
    if (isSentry || isCommander || e.isBoss) {
      ctx.fillStyle = trimCol;
      ctx.beginPath();
      ctx.roundRect(-tw / 2 - 4, -62 + bob, 11, 10, 3);
      ctx.roundRect(tw / 2 - 7, -62 + bob, 11, 10, 3);
      ctx.fill();
      ctx.stroke();
    }

    // Boss Multi-Phase Aura
    if (e.isBoss && e.bossPhase >= 2) {
      ctx.strokeStyle = glowCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -42 + bob, 36 + Math.sin(elapsed * 8) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Chest Core / Emblem
    ctx.fillStyle = glowCol;
    ctx.beginPath();
    ctx.arc(2, -45 + bob, e.isBoss ? 5.5 : 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.save();
    ctx.translate(1, -70 + bob);
    ctx.fillStyle =
      e.bossId === 'thanos_eternal' && !flash
        ? '#7e22ce'
        : e.bossId === 'loki_commander' && !flash
          ? '#f1c27d'
          : trimCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, 0, e.isBoss ? 12 : 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ultron Sentry / Prime Face Visor
    if (isSentry || e.bossId === 'ultron_prime') {
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.moveTo(2, -4);
      ctx.lineTo(10, -6);
      ctx.lineTo(9, -1);
      ctx.lineTo(2, -1);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(3, 3, 7, 2.5);
    } else {
      ctx.fillStyle = glowCol;
      ctx.fillRect(3, -3, 6.5, 3);
    }

    // Boss / Commander Headgear
    if (e.bossId === 'thanos_eternal') {
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.fillRect(-11, -12, 23, 7);
      ctx.strokeRect(-11, -12, 23, 7);
    } else if (e.bossId === 'loki_commander') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-2, -9);
      ctx.lineTo(-10, -25);
      ctx.moveTo(4, -9);
      ctx.lineTo(14, -25);
      ctx.stroke();
    } else if (isCommander || e.bossId === 'ebony_overlord') {
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.moveTo(-3, -10);
      ctx.lineTo(2, -19);
      ctx.lineTo(7, -10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Front Arm + Boss/Enemy Signature Weapon
    ctx.save();
    ctx.translate(7, -51 + bob);
    ctx.rotate(-atk * 1.25 + armSwing * 0.6);

    if (e.bossId === 'thanos_eternal') {
      // Golden Infinity Gauntlet + 6 Stones
      drawLimb(ctx, 0, 0, 14 + atk * 8, 17 - atk * 10, 11, '#eab308', ink);
      const stones = ['#a855f7', '#38bdf8', '#ef4444', '#f97316', '#22c55e', '#facc15'];
      stones.forEach((sc, idx) => {
        ctx.fillStyle = sc;
        ctx.beginPath();
        ctx.arc(11 + atk * 8 + (idx % 3) * 3.5, 13 - atk * 10 + Math.floor(idx / 3) * 4, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (e.bossId === 'obsidian_titan') {
      // Colossal Twin-Spiked War Hammer
      drawLimb(ctx, 0, 0, 12 + atk * 8, 17 - atk * 10, 10, bodyCol, ink);
      const hx = 12 + atk * 8;
      const hy = 17 - atk * 10;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(hx - 4, hy + 10);
      ctx.lineTo(hx + 12, hy - 22);
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(hx + 4, hy - 29, 18, 13, 3);
      ctx.fill();
      ctx.stroke();
    } else if (isCommander || e.bossId === 'loki_commander') {
      // Cosmic Glaive / Chitauri Scepter
      drawLimb(ctx, 0, 0, 10 + atk * 8, 16 - atk * 10, 8, bodyCol, ink);
      const sx2 = 10 + atk * 8;
      const sy2 = 16 - atk * 10;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sx2 - 6, sy2 + 12);
      ctx.lineTo(sx2 + 16, sy2 - 22);
      ctx.stroke();
      ctx.fillStyle = e.bossId === 'loki_commander' ? '#38bdf8' : glowCol;
      ctx.beginPath();
      ctx.arc(sx2 + 16, sy2 - 22, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawLimb(ctx, 0, 0, 10 + atk * 9, 16 - atk * 10, e.isBoss ? 9 : 8, bodyCol, ink);
      if (isSentry || e.bossId === 'ultron_prime') {
        ctx.fillStyle = glowCol;
        ctx.beginPath();
        ctx.arc(11 + atk * 9, 16 - atk * 10, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.restore();
  }

  // Overhead Health Bar (Non-Bosses or Damaged Units)
  if (!e.isBoss && e.hp < e.maxHp) {
    const barW = 46 * zoom;
    const barH = 5.5 * zoom;
    const bx = sx - barW / 2;
    const by = sy - 92 * scale;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx, by, barW * Math.max(0, e.hp / e.maxHp), barH);
  }
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  fill: string,
  outline: string
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + 4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}
