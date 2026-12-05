export interface Projectile2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  coreColor: string;
  life: number;
  maxLife: number;
  fromPlayer: boolean;
  kind: 'bolt' | 'missile' | 'shield' | 'mandala' | 'web' | 'dagger' | 'hex' | 'pym';
  pierce?: boolean;
  returning?: boolean;
  hitIds: Set<number>;
}

export interface Particle2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  glow: boolean;
}

export interface Shockwave2D {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

export interface SlashArc2D {
  x: number;
  y: number;
  facing: number;
  radius: number;
  angleOffset: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface Beam2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  color: string;
  coreColor: string;
  life: number;
  maxLife: number;
}

export interface LightningBolt2D {
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

export interface FloatingText2D {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface Afterimage2D {
  x: number;
  y: number;
  facing: number;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export class Vfx2D {
  public projectiles: Projectile2D[] = [];
  public particles: Particle2D[] = [];
  public shockwaves: Shockwave2D[] = [];
  public slashes: SlashArc2D[] = [];
  public beams: Beam2D[] = [];
  public lightnings: LightningBolt2D[] = [];
  public texts: FloatingText2D[] = [];
  public afterimages: Afterimage2D[] = [];

  public clearAll() {
    this.projectiles = [];
    this.particles = [];
    this.shockwaves = [];
    this.slashes = [];
    this.beams = [];
    this.lightnings = [];
    this.texts = [];
    this.afterimages = [];
  }

  public spawnProjectile(
    p: Omit<Projectile2D, 'hitIds' | 'maxLife'> & { maxLife?: number }
  ) {
    this.projectiles.push({
      ...p,
      maxLife: p.maxLife ?? p.life,
      hitIds: new Set<number>(),
    });
  }

  public spawnSlash(x: number, y: number, facing: number, radius: number, color: string, angleOffset = 0) {
    this.slashes.push({
      x,
      y,
      facing,
      radius,
      angleOffset,
      color,
      life: 0.19,
      maxLife: 0.19,
    });
  }

  public spawnShockwave(x: number, y: number, color: string, maxRadius = 150, life = 0.36, lineWidth = 6) {
    this.shockwaves.push({
      x,
      y,
      radius: 14,
      maxRadius,
      color,
      life,
      maxLife: life,
      lineWidth,
    });
  }

  public spawnBeam(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    coreColor = '#ffffff',
    width = 22,
    life = 0.28
  ) {
    this.beams.push({ x1, y1, x2, y2, color, coreColor, width, life, maxLife: life });
  }

  public spawnLightning(x1: number, y1: number, x2: number, y2: number, color = '#7dd3fc', width = 3.5) {
    const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
    const steps = 7;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const jx = (Math.random() - 0.5) * 34;
      const jy = (Math.random() - 0.5) * 28;
      pts.push({
        x: x1 + (x2 - x1) * t + jx,
        y: y1 + (y2 - y1) * t + jy,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.lightnings.push({ points: pts, color, life: 0.22, maxLife: 0.22, width });
  }

  public spawnExplosion(x: number, y: number, color: string, count = 16, speed = 260) {
    this.spawnShockwave(x, y, color, speed * 0.55, 0.32, 5);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.35 + Math.random() * 0.85);
      const life = 0.28 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * 5,
        color: i % 3 === 0 ? '#ffffff' : color,
        alpha: 1,
        life,
        maxLife: life,
        gravity: -420,
        glow: true,
      });
    }
  }

  public spawnSmoke(x: number, y: number, count = 6) {
    for (let i = 0; i < count; i++) {
      const life = 0.35 + Math.random() * 0.3;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y + Math.random() * 10,
        vx: (Math.random() - 0.5) * 65,
        vy: 45 + Math.random() * 65,
        size: 8 + Math.random() * 10,
        color: '#94a3b8',
        alpha: 0.55,
        life,
        maxLife: life,
        gravity: 30,
        glow: false,
      });
    }
  }

  public spawnFloatingText(x: number, y: number, text: string, color = '#fbbf24', scale = 1) {
    this.texts.push({
      x: x + (Math.random() - 0.5) * 24,
      y,
      vy: 68,
      text,
      color,
      scale,
      life: 0.78,
      maxLife: 0.78,
    });
  }

  public spawnAfterimage(x: number, y: number, facing: number, color: string, scale: number) {
    this.afterimages.push({
      x,
      y,
      facing,
      color,
      scale,
      life: 0.2,
      maxLife: 0.2,
    });
  }

  public update(dt: number, playerX: number, playerY: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.kind === 'shield' && p.life < p.maxLife * 0.52) {
        p.returning = true;
      }
      if (p.returning) {
        const dx = playerX - p.x;
        const dy = playerY + 40 - p.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        p.vx = (dx / len) * 760;
        p.vy = (dy / len) * 760;
        if (len < 34) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'missile') {
        this.particles.push({
          x: p.x,
          y: p.y,
          vx: -p.vx * 0.1,
          vy: (Math.random() - 0.5) * 30,
          size: 4,
          color: '#fb923c',
          alpha: 0.8,
          life: 0.18,
          maxLife: 0.18,
          gravity: 0,
          glow: true,
        });
      }
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const t = 1 - sw.life / sw.maxLife;
      sw.radius = 12 + (sw.maxRadius - 12) * (1 - (1 - t) * (1 - t));
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }

    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].life -= dt;
      if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const ft = this.texts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
      if (ft.life <= 0) this.texts.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    camX: number,
    camY: number,
    groundScreenY: number,
    zoom: number,
    elapsed: number
  ) {
    const sx = (wx: number) => viewW * 0.5 + (wx - camX) * zoom;
    const sy = (wy: number) => groundScreenY - (wy - camY) * zoom;

    // Afterimages
    for (const a of this.afterimages) {
      const ratio = a.life / a.maxLife;
      ctx.save();
      ctx.globalAlpha = ratio * 0.48;
      ctx.translate(sx(a.x), sy(a.y));
      ctx.scale(a.facing * zoom * a.scale, zoom * a.scale);
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.roundRect(-14, -70, 28, 66, 10);
      ctx.fill();
      ctx.restore();
    }

    // Shockwaves
    for (const sw of this.shockwaves) {
      const ratio = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = ratio;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth * zoom * ratio;
      ctx.beginPath();
      ctx.ellipse(sx(sw.x), sy(sw.y), sw.radius * zoom, sw.radius * zoom * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Slash Arcs
    for (const sl of this.slashes) {
      const ratio = Math.max(0, sl.life / sl.maxLife);
      ctx.save();
      ctx.translate(sx(sl.x), sy(sl.y));
      ctx.scale(sl.facing * zoom, zoom);
      ctx.rotate(sl.angleOffset);
      ctx.globalAlpha = ratio;
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = 10 * ratio;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius, -1.1, 1.05);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4 * ratio;
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius - 2, -0.85, 0.85);
      ctx.stroke();
      ctx.restore();
    }

    // Beams
    for (const bm of this.beams) {
      const ratio = Math.max(0, bm.life / bm.maxLife);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = ratio * 0.55;
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = bm.width * 1.9 * zoom * ratio;
      ctx.beginPath();
      ctx.moveTo(sx(bm.x1), sy(bm.y1));
      ctx.lineTo(sx(bm.x2), sy(bm.y2));
      ctx.stroke();

      ctx.globalAlpha = ratio;
      ctx.strokeStyle = bm.coreColor;
      ctx.lineWidth = bm.width * 0.75 * zoom * ratio;
      ctx.beginPath();
      ctx.moveTo(sx(bm.x1), sy(bm.y1));
      ctx.lineTo(sx(bm.x2), sy(bm.y2));
      ctx.stroke();
      ctx.restore();
    }

    // Jagged Lightning Bolts
    for (const lb of this.lightnings) {
      const ratio = Math.max(0, lb.life / lb.maxLife);
      ctx.save();
      ctx.globalAlpha = ratio;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = lb.color;
      ctx.lineWidth = lb.width * 2 * zoom;
      ctx.beginPath();
      lb.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(sx(pt.x), sy(pt.y));
        else ctx.lineTo(sx(pt.x), sy(pt.y));
      });
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = lb.width * 0.75 * zoom;
      ctx.stroke();
      ctx.restore();
    }

    // Projectiles
    for (const pr of this.projectiles) {
      const px = sx(pr.x);
      const py = sy(pr.y);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(zoom, zoom);

      if (pr.kind === 'shield') {
        ctx.rotate(elapsed * 22);
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === 'mandala') {
        ctx.rotate(elapsed * 14);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeRect(-9, -9, 18, 18);
      } else if (pr.kind === 'web') {
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        const ang = Math.atan2(-pr.vy, pr.vx);
        ctx.rotate(ang);
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pr.radius * 1.6, pr.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pr.coreColor;
        ctx.beginPath();
        ctx.ellipse(2, 0, pr.radius * 0.9, pr.radius * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Particles
    for (const pt of this.particles) {
      const ratio = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = pt.alpha * ratio;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(sx(pt.x), sy(pt.y), pt.size * zoom * (0.4 + 0.6 * ratio), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating Damage Numbers & Comic Words
    for (const ft of this.texts) {
      const ratio = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = Math.min(1, ratio * 1.4);
      ctx.font = `700 ${Math.round(16 * ft.scale * zoom)}px "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#090d16';
      ctx.strokeText(ft.text, sx(ft.x), sy(ft.y));
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx(ft.x), sy(ft.y));
      ctx.restore();
    }
  }
}
