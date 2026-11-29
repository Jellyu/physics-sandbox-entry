/* Canvas workshop: procedural materials, parallax scenery and responsive framing. */
(function () {
  'use strict';
  const CW = window.CW, V = CW.V;
  const palette = CW.palette = {
    ink: '#263e41', muted: '#748883', paper: '#f5f2e8', amber: '#efad42',
    orange: '#df713e', teal: '#3e7773', line: '#c7d1c6'
  };

  class ParticleSystem {
    constructor() { this.particles = []; }

    emit(x, y, count, options) {
      const opts = options || {};
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (opts.speed || 130) * (0.2 + Math.random() * 0.8);
        this.particles.push({
          x, y, vx: Math.cos(angle) * speed + (opts.vx || 0),
          vy: Math.sin(angle) * speed - (opts.lift || 0),
          life: (opts.life || 0.65) * (0.5 + Math.random() * 0.5),
          maxLife: opts.life || 0.65,
          size: (opts.size || 5) * (0.35 + Math.random() * 0.65),
          color: opts.colors ? opts.colors[i % opts.colors.length] : (opts.color || '#b9aa8b'),
          gravity: opts.gravity === undefined ? 300 : opts.gravity,
          angle, spin: (Math.random() - 0.5) * 12,
          type: opts.type || 'dust'
        });
      }
      if (this.particles.length > 850) this.particles.splice(0, this.particles.length - 850);
    }

    dust(x, y, speed) {
      this.emit(x, y, Math.min(14, Math.floor(speed / 45)), {
        speed: Math.min(230, speed * 0.38), size: 6, life: 0.7, lift: 40
      });
    }

    confetti(x, y) {
      this.emit(x, y, 160, {
        speed: 530, lift: 220, size: 9, life: 4, gravity: 210, type: 'confetti',
        colors: ['#e9ad39', '#3c807b', '#e77749', '#f9edc7', '#5e969a']
      });
    }

    update(dt) {
      for (const particle of this.particles) {
        particle.life -= dt;
        particle.vy += particle.gravity * dt;
        particle.vx *= 1 - Math.min(0.9, dt * 0.7);
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.angle += particle.spin * dt;
      }
      this.particles = this.particles.filter(particle => particle.life > 0);
    }

    draw(context) {
      for (const particle of this.particles) {
        context.save();
        context.globalAlpha = Math.min(1, particle.life / (particle.maxLife * 0.4));
        context.fillStyle = particle.color;
        context.translate(particle.x, particle.y);
        context.rotate(particle.angle);
        if (particle.type === 'confetti') {
          context.scale(Math.cos(particle.life * 8) * 0.65 + 0.35, 1);
          context.fillRect(-particle.size / 2, -particle.size / 3, particle.size, particle.size * 0.6);
        } else {
          context.globalAlpha *= 0.45;
          context.beginPath();
          context.arc(0, 0, particle.size, 0, Math.PI * 2);
          context.fill();
        }
        context.restore();
      }
    }
  }

  function roundedRect(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  class Renderer {
    constructor(canvas, game) {
      this.canvas = canvas;
      this.context = canvas.getContext('2d');
      this.game = game;
      this.particles = new ParticleSystem();
      this.camera = { x: 640, y: 390 };
      this.pan = { x: 0, y: 0 };
      this.shake = 0;
      this.time = 0;
      this.width = this.height = 0;
      this.zoom = 1;
      this.resize();
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.sidebar = this.width < 760 ? 168 : 224;
      this.top = 80;
      this.bottom = 42;
      this.stageWidth = this.width - this.sidebar;
      this.stageHeight = this.height - this.top - this.bottom;
      this.zoom = Math.max(0.25, Math.min(this.stageWidth / 1280, this.stageHeight / 780));
      this.origin = { x: this.sidebar + this.stageWidth / 2, y: this.top + this.stageHeight / 2 };
    }

    screenToWorld(x, y) {
      return {
        x: (x - this.origin.x) / this.zoom + this.camera.x + this.pan.x,
        y: (y - this.origin.y) / this.zoom + this.camera.y + this.pan.y
      };
    }

    worldToScreen(point) {
      return {
        x: (point.x - this.camera.x - this.pan.x) * this.zoom + this.origin.x,
        y: (point.y - this.camera.y - this.pan.y) * this.zoom + this.origin.y
      };
    }

    addShake(amount) { this.shake = Math.min(20, this.shake + amount); }

    traceShape(body) {
      const context = this.context, shape = body.shape;
      context.beginPath();
      if (shape.type === 'circle') context.arc(0, 0, shape.radius, 0, Math.PI * 2);
      else {
        shape.vertices.forEach((point, i) => {
          if (i === 0) context.moveTo(point.x, point.y);
          else context.lineTo(point.x, point.y);
        });
        context.closePath();
      }
    }

    drawBackground() {
      const context = this.context;
      const gradient = context.createLinearGradient(0, -100, 0, 720);
      gradient.addColorStop(0, '#edf2e8');
      gradient.addColorStop(0.7, '#dce6da');
      gradient.addColorStop(1, '#cfdcd1');
      context.fillStyle = gradient;
      context.fillRect(-2000, -2000, 6000, 5000);
      context.fillStyle = '#d4dfd3';
      context.beginPath();
      context.arc(1100, 170, 118, 0, Math.PI * 2);
      context.fill();
      // Long, quiet warehouse silhouette behind the active yard.
      context.fillStyle = '#c4d1c6';
      context.beginPath();
      context.moveTo(-300, 690); context.lineTo(-300, 485);
      for (let i = -300; i < 1600; i += 170) {
        context.lineTo(i + 120, 430); context.lineTo(i + 120, 485); context.lineTo(i + 170, 485);
      }
      context.lineTo(1600, 690); context.closePath(); context.fill();
      context.fillStyle = '#dce5d9';
      for (let x = -200; x < 1600; x += 170) {
        context.fillRect(x, 511, 110, 83);
        context.fillStyle = '#bfcec3';
        context.fillRect(x + 52, 511, 6, 83);
        context.fillStyle = '#dce5d9';
      }
      context.strokeStyle = '#b3c4b9';
      context.lineWidth = 2;
      for (let x = -200; x < 1600; x += 90) {
        context.beginPath(); context.moveTo(x, 623); context.lineTo(x, 687); context.stroke();
      }
      context.beginPath(); context.moveTo(-300, 635); context.lineTo(1700, 635); context.stroke();
      context.fillStyle = '#adbfaf';
      context.font = '900 105px Arial';
      context.globalAlpha = 0.2;
      context.fillText('YARD / 08', 820, 397);
      context.globalAlpha = 1;
      // Atmospheric utility lines and distant birds.
      context.strokeStyle = '#bccbbd'; context.lineWidth = 2;
      context.beginPath(); context.moveTo(-200, 350); context.quadraticCurveTo(450, 420, 1400, 310); context.stroke();
      [1030, 1090, 1110].forEach((x, i) => {
        const y = 130 + i * 19;
        context.beginPath(); context.moveTo(x - 7, y + 3); context.quadraticCurveTo(x - 3, y - 4, x, y);
        context.quadraticCurveTo(x + 3, y - 4, x + 8, y + 2); context.stroke();
      });
    }

    drawGrid() {
      const context = this.context;
      context.save();
      context.strokeStyle = '#758f8130';
      context.lineWidth = 0.7;
      for (let x = -400; x <= 1800; x += 40) {
        context.beginPath(); context.moveTo(x, 60); context.lineTo(x, 690); context.stroke();
      }
      for (let y = 90; y < 690; y += 40) {
        context.beginPath(); context.moveTo(-400, y); context.lineTo(1800, y); context.stroke();
      }
      context.fillStyle = '#8da394';
      for (let x = 0; x <= 1280; x += 200) {
        context.font = '10px monospace';
        context.fillText(String(x).padStart(4, '0'), x + 5, 710);
      }
      context.restore();
    }

    drawGround() {
      const context = this.context;
      context.fillStyle = '#b8c5af';
      context.fillRect(-2000, 690, 6000, 2500);
      context.fillStyle = '#354c48';
      context.fillRect(-2000, 690, 6000, 10);
      context.fillStyle = '#e9b74e';
      context.fillRect(-2000, 700, 6000, 20);
      context.save();
      context.beginPath(); context.rect(-2000, 700, 6000, 20); context.clip();
      context.fillStyle = '#3e5147';
      for (let x = -2000; x < 4000; x += 43) {
        context.beginPath(); context.moveTo(x, 720); context.lineTo(x + 20, 720);
        context.lineTo(x + 40, 700); context.lineTo(x + 20, 700); context.fill();
      }
      context.restore();
      context.strokeStyle = '#8b9f8c'; context.lineWidth = 1;
      for (let x = -2000; x < 4000; x += 120) {
        context.beginPath(); context.moveTo(x, 730); context.lineTo(x + 20, 790); context.stroke();
        context.fillStyle = '#91a48d'; context.fillRect(x + 43, 751, 4, 3);
      }
      context.font = 'bold 11px monospace'; context.fillStyle = '#5b7464';
      context.fillText('LOAD ZONE  //  KEEP CREATING', 30, 754);
      context.fillText('CW—08    /    EST. 2026', 1010, 754);
    }

    drawCrane() {
      if (!this.game.scene.crane) return;
      const context = this.context, crane = this.game.scene.crane;
      context.save();
      context.strokeStyle = '#879e88'; context.lineWidth = 11;
      context.beginPath(); context.moveTo(crane.x, 689); context.lineTo(crane.x, crane.y);
      context.lineTo(crane.end, crane.y); context.stroke();
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(crane.x - 23, 689); context.lineTo(crane.x - 23, crane.y - 15);
      context.lineTo(crane.end, crane.y - 15); context.lineTo(crane.end, crane.y + 15);
      context.lineTo(crane.x + 20, crane.y + 15); context.lineTo(crane.x + 20, 689);
      for (let y = crane.y + 25; y < 680; y += 58) {
        context.moveTo(crane.x - 23, y); context.lineTo(crane.x + 20, y + 50);
        context.moveTo(crane.x + 20, y); context.lineTo(crane.x - 23, y + 50);
      }
      for (let x = crane.x; x < crane.end - 35; x += 55) {
        context.moveTo(x, crane.y - 15); context.lineTo(x + 50, crane.y + 15);
      }
      context.stroke();
      context.fillStyle = '#728a75';
      context.fillRect(crane.x - 47, 669, 92, 21);
      context.fillStyle = '#a7b99c';
      context.fillRect(crane.x - 53, crane.y - 35, 74, 19);
      context.fillStyle = '#e9b954';
      context.fillRect(crane.x - 47, crane.y - 31, 62, 11);
      context.restore();
    }

    drawJoints() {
      const context = this.context;
      for (const joint of this.game.world.joints) {
        const a = joint.a ? joint.a.toWorld(joint.localA) : joint.anchor;
        const b = joint.b.toWorld(joint.localB);
        if (joint.type === 'distance') {
          context.strokeStyle = '#34494b'; context.lineWidth = 5;
          context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
          context.save(); context.setLineDash([5, 7]); context.strokeStyle = '#bdc6b6'; context.lineWidth = 2;
          context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke(); context.restore();
          context.fillStyle = '#e8ad43'; context.strokeStyle = '#354b43'; context.lineWidth = 3;
          context.beginPath(); context.arc(a.x, a.y, 9, 0, Math.PI * 2); context.fill(); context.stroke();
        } else {
          context.strokeStyle = '#263d40'; context.lineWidth = 7;
          context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
        }
      }
    }

    drawWoodTexture(body) {
      const context = this.context, shape = body.shape;
      const w = shape.width || shape.radius * 2, h = shape.height || shape.radius * 2;
      context.strokeStyle = body.material.dark + '66'; context.lineWidth = 1;
      for (let y = -h / 2 + 12; y < h / 2; y += 15) {
        context.beginPath(); context.moveTo(-w / 2, y);
        context.bezierCurveTo(-w / 6, y - 4, w / 5, y + 4, w / 2, y); context.stroke();
      }
      if (shape.kind === 'box') {
        context.fillStyle = body.material.light;
        context.fillRect(-w / 2 + 4, -h / 2 + 4, w - 8, 7);
        context.fillRect(-w / 2 + 4, h / 2 - 11, w - 8, 7);
        context.fillRect(-w / 2 + 4, -h / 2 + 9, 7, h - 18);
        context.fillRect(w / 2 - 11, -h / 2 + 9, 7, h - 18);
        context.lineWidth = 7; context.strokeStyle = body.material.light;
        context.beginPath(); context.moveTo(-w / 2 + 12, h / 2 - 12); context.lineTo(w / 2 - 12, -h / 2 + 12); context.stroke();
        context.lineWidth = 1; context.strokeStyle = body.material.dark + '88';
        context.strokeRect(-w / 2 + 11, -h / 2 + 11, w - 22, h - 22);
        context.fillStyle = body.material.dark;
        for (const x of [-w / 2 + 8, w / 2 - 8]) {
          for (const y of [-h / 2 + 8, h / 2 - 8]) context.fillRect(x - 1, y - 1, 2, 2);
        }
        if (body.id % 3 === 0) {
          context.save(); context.rotate(-Math.PI / 2);
          context.font = 'bold 7px monospace'; context.fillStyle = '#654d37aa';
          context.fillText('CW / 08', -17, 3); context.restore();
        }
      }
    }

    drawMetalTexture(body) {
      const context = this.context, shape = body.shape;
      const w = shape.width || shape.radius * 2, h = shape.height || shape.radius * 2;
      context.fillStyle = '#ffffff20';
      context.fillRect(-w / 2, -h / 2, w, h * 0.35);
      context.strokeStyle = '#203d4944'; context.lineWidth = 1;
      for (let x = -w; x < w; x += 15) {
        context.beginPath(); context.moveTo(x, h / 2); context.lineTo(x + h, -h / 2); context.stroke();
      }
      context.fillStyle = '#c1cfbf'; context.strokeStyle = '#365057'; context.lineWidth = 1.5;
      if (shape.type !== 'circle') {
        for (const point of shape.vertices) {
          const inset = V.mul(point, 0.74);
          context.beginPath(); context.arc(inset.x, inset.y, 3, 0, Math.PI * 2); context.fill(); context.stroke();
        }
      } else {
        context.beginPath(); context.arc(0, 0, shape.radius * 0.69, 0, Math.PI * 2); context.stroke();
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          context.beginPath(); context.arc(Math.cos(a) * shape.radius * 0.72, Math.sin(a) * shape.radius * 0.72, 3, 0, Math.PI * 2);
          context.fill(); context.stroke();
        }
      }
    }

    drawWheelTexture(body) {
      const context = this.context, radius = body.shape.radius;
      context.strokeStyle = '#788983'; context.lineWidth = 2.5;
      for (let i = 0; i < 20; i++) {
        const a = i * Math.PI / 10;
        context.beginPath();
        context.moveTo(Math.cos(a) * (radius - 3), Math.sin(a) * (radius - 3));
        context.lineTo(Math.cos(a + 0.07) * (radius - 9), Math.sin(a + 0.07) * (radius - 9)); context.stroke();
      }
      context.fillStyle = '#b4c3b7'; context.strokeStyle = '#1f383d'; context.lineWidth = 3;
      context.beginPath(); context.arc(0, 0, radius * 0.52, 0, Math.PI * 2); context.fill(); context.stroke();
      context.strokeStyle = '#55716f'; context.lineWidth = 4;
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        context.beginPath(); context.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        context.lineTo(Math.cos(a) * radius * 0.42, Math.sin(a) * radius * 0.42); context.stroke();
      }
      context.fillStyle = '#eab44c'; context.strokeStyle = '#334b45'; context.lineWidth = 2;
      context.beginPath(); context.arc(0, 0, 6, 0, Math.PI * 2); context.fill(); context.stroke();
    }

    drawBody(body, ghost) {
      if (body.isGround) return;
      const context = this.context, shape = body.shape;
      const speed = V.length(body.velocity);
      if (!ghost && speed > 350) {
        context.save();
        for (let i = 3; i >= 1; i--) {
          context.save(); context.globalAlpha = 0.045 * (4 - i);
          context.translate(body.position.x - body.velocity.x * 0.018 * i, body.position.y - body.velocity.y * 0.018 * i);
          context.rotate(body.angle - body.angularVelocity * 0.018 * i);
          this.traceShape(body); context.fillStyle = body.material.dark; context.fill(); context.restore();
        }
        context.restore();
      }
      if (!ghost) {
        const bounds = body.aabb(), altitude = Math.max(0, 690 - bounds.maxY);
        context.save(); context.globalAlpha = 0.15 * Math.max(0.15, 1 - altitude / 600);
        context.fillStyle = '#355047'; context.beginPath();
        context.ellipse(body.position.x + altitude * 0.08, 687, Math.max(16, (bounds.maxX - bounds.minX) * 0.48), 5 + altitude * 0.014, 0, 0, Math.PI * 2);
        context.fill(); context.restore();
      }
      context.save();
      context.translate(body.position.x, body.position.y); context.rotate(body.angle);
      if (ghost) context.globalAlpha = 0.45;
      if (body.isGold && !ghost) {
        context.save();
        const glow = context.createRadialGradient(0, 0, 12, 0, 0, 90);
        glow.addColorStop(0, '#ffd65360'); glow.addColorStop(1, '#ffd65300');
        context.fillStyle = glow; context.beginPath(); context.arc(0, 0, 90, 0, Math.PI * 2); context.fill(); context.restore();
      }
      this.traceShape(body);
      context.fillStyle = body.material.color;
      if (!ghost) { context.shadowColor = '#31483f25'; context.shadowBlur = 4; context.shadowOffsetY = 4; }
      context.fill(); context.shadowBlur = 0; context.shadowOffsetY = 0;
      context.save(); this.traceShape(body); context.clip();
      if (body.isWheel) this.drawWheelTexture(body);
      else if (body.material.name === 'wood') this.drawWoodTexture(body);
      else if (body.material.name === 'metal') this.drawMetalTexture(body);
      else if (body.material.name === 'gold') {
        this.drawWoodTexture(body);
        context.fillStyle = '#fff0a4';
        context.font = 'bold 25px Arial'; context.textAlign = 'center'; context.textBaseline = 'middle';
        context.fillText('★', 0, 1);
      } else if (body.material.name === 'ice') {
        context.strokeStyle = '#e9fff1'; context.lineWidth = 3;
        context.beginPath(); context.moveTo(-25, 18); context.lineTo(13, -23); context.stroke();
        context.lineWidth = 1.5; context.beginPath(); context.moveTo(-10, 24); context.lineTo(28, -17); context.stroke();
      } else if (shape.type === 'circle') {
        context.strokeStyle = '#a0b5a366'; context.lineWidth = 3;
        context.beginPath(); context.arc(0, 0, shape.radius * 0.7, 0, Math.PI * 2); context.stroke();
      }
      if (body.isChassis) {
        context.fillStyle = '#edb64f'; context.fillRect(-25, -7, 49, 14);
        context.fillStyle = '#334746'; context.font = 'bold 10px monospace'; context.textAlign = 'center';
        context.fillText('CW–08', 0, 4);
      }
      context.restore();
      this.traceShape(body); context.lineWidth = ghost ? 2 : 2.5;
      context.strokeStyle = ghost ? palette.teal : body.material.dark; context.stroke();
      if (ghost) {
        context.setLineDash([5, 5]); context.strokeStyle = '#2b7469'; context.lineWidth = 1.5;
        const w = shape.width || shape.radius * 2, h = shape.height || shape.radius * 2;
        context.strokeRect(-w / 2 - 7, -h / 2 - 7, w + 14, h + 14);
      }
      if (body.spawnFlash > 0 && !ghost) {
        this.traceShape(body); context.globalAlpha = body.spawnFlash * 0.8; context.fillStyle = '#fff8d5'; context.fill();
      }
      if (body === this.game.hovered && !ghost) {
        this.traceShape(body); context.lineWidth = 3; context.strokeStyle = '#fff7d2'; context.stroke();
      }
      context.restore();
    }

    drawFlag(flag) {
      const context = this.context, x = flag.x, y = flag.y;
      context.save();
      context.fillStyle = '#455d51'; context.fillRect(x - 16, y - 6, 32, 6);
      context.strokeStyle = '#314b43'; context.lineWidth = 5;
      context.beginPath(); context.moveTo(x, y); context.lineTo(x, y - 147); context.stroke();
      context.fillStyle = '#efb94a'; context.beginPath(); context.arc(x, y - 149, 6, 0, Math.PI * 2); context.fill();
      const wave = Math.sin(this.time * 4) * 7;
      context.fillStyle = '#e67342'; context.strokeStyle = '#a55c36'; context.lineWidth = 1.5;
      context.beginPath(); context.moveTo(x + 2, y - 143);
      context.bezierCurveTo(x + 24, y - 155 + wave, x + 49, y - 130 - wave, x + 73, y - 139 + wave);
      context.lineTo(x + 60, y - 115); context.lineTo(x + 73, y - 92 + wave);
      context.bezierCurveTo(x + 47, y - 85 - wave, x + 23, y - 112 + wave, x + 2, y - 98);
      context.closePath(); context.fill(); context.stroke();
      context.fillStyle = '#ffedc1'; context.font = 'bold 21px Arial'; context.fillText('★', x + 20, y - 116);
      context.fillStyle = '#49695a'; context.font = 'bold 10px monospace'; context.textAlign = 'center';
      context.fillText('FINISH', x + 2, y + 24);
      context.restore();
    }

    drawSceneLabels() {
      const context = this.context, scene = this.game.scene;
      context.save();
      context.fillStyle = palette.teal; context.font = 'bold 11px monospace';
      context.fillText('AN OPEN-AIR EXPERIMENT IN CAUSE & EFFECT', 30, 64);
      context.fillStyle = palette.ink; context.font = '900 49px Arial';
      const headline = scene.headline || ['MAKE A LITTLE', 'MAYHEM.'];
      context.fillText(headline[0], 27, 122);
      context.fillText(headline[1], 27, 173);
      context.fillStyle = '#617b6e'; context.font = '14px Arial';
      context.fillText(scene.subtitle || 'A few spare parts. Endless possibilities.', 31, 202);
      context.fillStyle = '#688375'; context.fillRect(31, 222, 39, 3);
      if (scene.annotation) {
        const label = scene.annotation;
        context.save(); context.translate(label.x, label.y); context.rotate(-0.055);
        roundedRect(context, -8, -21, label.text.length * 7.2 + 19, 31, 4);
        context.fillStyle = '#f4f0dd'; context.fill(); context.strokeStyle = '#a9b697'; context.lineWidth = 1; context.stroke();
        context.fillStyle = '#5b705b'; context.font = 'bold 12px monospace'; context.fillText(label.text, 2, -1);
        context.restore();
      }
      context.restore();
    }

    drawPlacementGhost() {
      const game = this.game, context = this.context;
      const placement = game.getPlacementPreview();
      if (!placement || game.world.drag) return;
      if (game.tool === 'blast') {
        context.save(); context.strokeStyle = '#d87643'; context.fillStyle = '#e9933820';
        context.setLineDash([7, 6]); context.lineWidth = 2;
        context.beginPath(); context.arc(placement.x, placement.y, 155, 0, Math.PI * 2); context.fill(); context.stroke();
        context.setLineDash([]); context.beginPath();
        context.moveTo(placement.x - 11, placement.y); context.lineTo(placement.x + 11, placement.y);
        context.moveTo(placement.x, placement.y - 11); context.lineTo(placement.x, placement.y + 11); context.stroke(); context.restore();
        return;
      }
      if (game.tool === 'move' || game.tool === 'eraser') return;
      const ghost = game.previewBody;
      ghost.position.x = placement.x; ghost.position.y = placement.y; ghost.angle = game.placementAngle;
      this.drawBody(ghost, true);
      context.save(); context.fillStyle = '#3c7265'; context.font = 'bold 11px monospace'; context.textAlign = 'center';
      context.fillText('CLICK TO PLACE', placement.x, placement.y + 62);
      context.restore();
    }

    drawDragSpring() {
      const drag = this.game.world.drag;
      if (!drag) return;
      const context = this.context, anchor = drag.body.toWorld(drag.local);
      context.save(); context.strokeStyle = '#edb443'; context.lineWidth = 3;
      context.setLineDash([6, 5]); context.beginPath(); context.moveTo(anchor.x, anchor.y);
      context.lineTo(drag.target.x, drag.target.y); context.stroke(); context.setLineDash([]);
      context.fillStyle = '#fff3bd'; context.beginPath(); context.arc(anchor.x, anchor.y, 5, 0, Math.PI * 2); context.fill();
      context.restore();
    }

    drawWinBanner() {
      const game = this.game;
      if (!game.won) return;
      const context = this.context;
      const middleX = this.sidebar + this.stageWidth / 2;
      const middleY = this.top + Math.min(150, this.stageHeight * 0.24);
      const width = Math.min(this.stageWidth - 35, 560), height = 122;
      context.save();
      context.translate(middleX, middleY);
      const bounce = Math.min(1, game.winAge * 4);
      context.scale(0.9 + bounce * 0.1, 0.9 + bounce * 0.1);
      context.fillStyle = '#263e41'; roundedRect(context, -width / 2 + 5, -height / 2 + 7, width, height, 8); context.fill();
      context.fillStyle = '#f3bb4d'; roundedRect(context, -width / 2, -height / 2, width, height, 8); context.fill();
      context.strokeStyle = '#263e41'; context.lineWidth = 2; context.stroke();
      context.fillStyle = '#263e41'; context.textAlign = 'center'; context.font = '900 43px Arial';
      context.fillText(game.goalType === 'flag' ? 'FLAG REACHED!' : 'GOAL!', 0, -5);
      context.font = 'bold 15px Arial';
      context.fillText(game.goalType === 'flag' ? 'That’s how we roll. Keep experimenting!' : 'Golden crate down! Beautiful destruction.', 0, 24);
      context.font = '10px monospace'; context.fillText('CHALLENGE COMPLETE  /  THE YARD IS STILL YOURS', 0, 45);
      context.restore();
    }

    draw(dt) {
      const context = this.context;
      this.time += dt; this.shake *= Math.exp(-dt * 8);
      this.particles.update(dt);
      context.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      context.clearRect(0, 0, this.width, this.height);
      context.fillStyle = '#e6ece1'; context.fillRect(0, 0, this.width, this.height);
      context.save(); context.beginPath(); context.rect(this.sidebar, this.top, this.stageWidth, this.stageHeight); context.clip();
      context.translate(this.origin.x + (Math.random() - 0.5) * this.shake,
        this.origin.y + (Math.random() - 0.5) * this.shake);
      context.scale(this.zoom, this.zoom);
      context.translate(-this.camera.x - this.pan.x, -this.camera.y - this.pan.y);
      this.drawBackground();
      if (this.game.buildGrid) this.drawGrid();
      this.drawCrane();
      this.drawGround();
      if (this.game.scene.flag) this.drawFlag(this.game.scene.flag);
      this.drawSceneLabels();
      this.drawJoints();
      for (const body of this.game.world.bodies) this.drawBody(body, false);
      this.particles.draw(context);
      this.drawPlacementGhost();
      this.drawDragSpring();
      context.restore();
      this.drawWinBanner();
      if (this.game.paused) {
        context.fillStyle = '#263e41';
        roundedRect(context, this.sidebar + 24, this.height - 99, 112, 35, 5); context.fill();
        context.fillStyle = '#f1be55'; context.font = 'bold 12px monospace';
        context.fillText('Ⅱ  PAUSED', this.sidebar + 40, this.height - 77);
      }
    }
  }
  CW.Renderer = Renderer;
  CW.ParticleSystem = ParticleSystem;
  CW.roundedRect = roundedRect;
}());
