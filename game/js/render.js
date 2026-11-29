/* Canvas workshop: procedural materials, parallax scenery and responsive framing. */
(function () {
  'use strict';
  const CW = window.CW, V = CW.V;
  const palette = CW.palette = {
    ink: '#1d2b33', muted: '#9bb9d1', paper: '#effbff', amber: '#ffc21f',
    orange: '#f58232', teal: '#16bad5', line: '#446583'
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
      if (this.particles.length > 1200) this.particles.splice(0, this.particles.length - 1200);
    }

    dust(x, y, speed) {
      this.emit(x, y, Math.min(22, Math.max(5, Math.floor(speed / 28))), {
        speed: Math.min(210, speed * 0.32), size: 17, life: 1.35, lift: 65,
        gravity: -18, colors: ['#dbc09a', '#e8c99e', '#a8b3bd']
      });
    }

    impact(x, y, speed, material) {
      this.dust(x, y, speed);
      if (speed < 280) return;
      this.emit(x, y, 1, { type: 'flash', size: Math.min(48, speed / 12), life: 0.24,
        speed: 1, gravity: 0, color: '#fff4b5' });
      this.emit(x, y, 7, { type: 'spark', speed: 300, size: 7, life: 0.4,
        lift: 85, colors: ['#fff6cd', '#ffc21f', '#ff8a34'] });
      if (material === 'wood') this.emit(x, y, 3 + Math.floor(Math.random() * 4), {
        type: 'chip', speed: 250, size: 10, life: 1.1, lift: 110,
        gravity: 650, colors: ['#995026', '#edb46c', '#bd642c']
      });
    }

    blast(x, y) {
      this.emit(x, y, 1, { type: 'blast', size: 220, speed: 1, life: 0.55, gravity: 0, color: '#ffce3c' });
      this.emit(x, y, 72, { type: 'chip', speed: 650, size: 13, life: 1.4, lift: 100,
        gravity: 530, colors: ['#ffb629', '#fb7635', '#a9c9df', '#ffe6a6'] });
      this.dust(x, y, 800);
    }

    confetti(x, y) {
      this.emit(x, y, 210, {
        speed: 560, lift: 180, size: 14, life: 4.5, gravity: 180, type: 'confetti',
        colors: ['#ffc21f', '#13d9e8', '#ff4e6b', '#fcfcf0', '#a16cff', '#ff822d']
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
        } else if (particle.type === 'chip') {
          context.fillRect(-particle.size / 2, -particle.size / 5, particle.size, particle.size * 0.4);
          context.strokeStyle = '#653a26'; context.lineWidth = 1; context.strokeRect(-particle.size / 2, -particle.size / 5, particle.size, particle.size * 0.4);
        } else if (particle.type === 'flash' || particle.type === 'spark' || particle.type === 'sparkle') {
          const radius = particle.size * (particle.type === 'flash' ? 0.6 + particle.life / particle.maxLife : 1);
          context.beginPath();
          for (let i = 0; i < 16; i++) {
            const a = i * Math.PI / 8, r = radius * (i % 2 ? 0.24 : 1);
            context.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          context.closePath(); context.fill();
        } else if (particle.type === 'blast') {
          const age = 1 - particle.life / particle.maxLife, radius = particle.size * (0.12 + age);
          context.globalAlpha *= 1 - age;
          context.beginPath(); context.arc(0, 0, radius, 0, Math.PI * 2);
          context.lineWidth = 14 * (1 - age) + 2; context.strokeStyle = '#fff0b1'; context.stroke();
          context.globalAlpha *= 0.65; context.fill();
        } else {
          context.globalAlpha *= 0.63;
          const growth = 1 + (1 - particle.life / particle.maxLife) * 2.4;
          // A dense core with a feathered edge reads as dust, without hiding
          // every brace and rivet behind a stack of hard-edged discs.
          if (particle.type === 'dust' && /^#[0-9a-f]{6}$/i.test(particle.color)) {
            const radius = particle.size * growth;
            const puff = context.createRadialGradient(0, 0, 0, 0, 0, radius);
            puff.addColorStop(0, particle.color);
            puff.addColorStop(0.5, particle.color + 'bb');
            puff.addColorStop(1, particle.color + '00');
            context.fillStyle = puff;
          }
          context.beginPath();
          context.arc(0, 0, particle.size * growth, 0, Math.PI * 2);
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
      this.comboPopups = [];
      this.camera = { x: 640, y: 390 };
      this.pan = { x: 0, y: 0 };
      this.shake = 0;
      this.time = 0;
      this.width = this.height = 0;
      this.zoom = 1;
      this.resize();
    }

    addComboPopup(x, y, combo) {
      if (this.comboPopups.some(popup => popup.age < 0.38)) return;
      this.comboPopups.push({ x, y, combo, age: 0 });
      if (this.comboPopups.length > 3) this.comboPopups.shift();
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
      const gradient = context.createLinearGradient(0, 0, 0, 690);
      gradient.addColorStop(0, '#1f6fd6');
      gradient.addColorStop(1, '#9fe8ff');
      context.fillStyle = gradient;
      context.fillRect(-2000, -2000, 6000, 5000);
      const glow = context.createRadialGradient(1110, 145, 55, 1110, 145, 180);
      glow.addColorStop(0, '#ffdd7788'); glow.addColorStop(1, '#ffdd7700');
      context.fillStyle = glow; context.fillRect(930, -35, 360, 360);
      context.fillStyle = '#ffdc70'; context.beginPath(); context.arc(1110, 145, 72, 0, Math.PI * 2); context.fill();
      // Three broad, flat clouds stay legible at contact-sheet size.
      context.fillStyle = '#dcfaff';
      [[190, 180, 1], [670, 102, 0.8], [1280, 285, 1.1]].forEach(([x, y, scale]) => {
        context.save(); context.translate(x, y); context.scale(scale, scale);
        roundedRect(context, -100, 0, 220, 30, 15); context.fill();
        context.beginPath(); context.arc(-34, 1, 34, Math.PI, 0); context.arc(25, 0, 47, Math.PI, 0); context.fill();
        context.restore();
      });
      // Parallax offsets counter part of the camera movement for depth while panning.
      for (let layer = 0; layer < 3; layer++) {
        context.save(); context.translate(this.pan.x * (0.7 - layer * 0.22), 0);
        context.fillStyle = ['#4d9bd2', '#34658e', '#24445e'][layer];
        const baseline = 500 + layer * 82;
        for (let i = -3; i < 12; i++) {
          const x = i * 185 + layer * 70, roof = baseline - 70 - ((i + 15) * 43 % 105);
          context.fillRect(x, roof, 160, 700 - roof);
          context.beginPath(); context.moveTo(x, roof); context.lineTo(x + 110, roof - 42);
          context.lineTo(x + 160, roof); context.fill();
          if (layer === 1) {
            context.fillRect(x + 19, roof - 90, 23, 97);
            context.fillStyle = '#80c8e5';
            for (let j = 0; j < 3; j++) context.fillRect(x + 22 + j * 43, roof + 24, 24, 17);
            context.fillStyle = '#34658e';
          }
        }
        if (layer === 1) {
          context.strokeStyle = '#34658e'; context.lineWidth = 9;
          context.beginPath(); context.moveTo(60, 595); context.lineTo(92, 278); context.lineTo(155, 595);
          context.moveTo(92, 280); context.lineTo(340, 280); context.moveTo(92, 230); context.lineTo(340, 280);
          context.moveTo(295, 280); context.lineTo(295, 390); context.stroke();
          context.fillRect(1160, 291, 95, 77);
          context.lineWidth = 7; context.beginPath(); context.moveTo(1170, 368); context.lineTo(1150, 565);
          context.moveTo(1245, 368); context.lineTo(1265, 565); context.moveTo(1150, 565); context.lineTo(1245, 368); context.stroke();
        }
        context.restore();
      }
    }

    drawGrid() {
      const context = this.context;
      context.save();
      context.strokeStyle = '#c2f2ff20';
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
      if (this.game.sceneName === 'convoy') {
        context.save(); context.beginPath();
        context.rect(-2000, 690, 2530, 2500);
        context.rect(930, 690, 3070, 2500);
        context.rect(530, 790, 400, 2400);
        context.clip();
      }
      context.fillStyle = '#263e55';
      context.fillRect(-2000, 690, 6000, 2500);
      context.fillStyle = '#182b3b';
      context.fillRect(-2000, 690, 6000, 10);
      context.fillStyle = '#ffcc26';
      context.fillRect(-2000, 700, 6000, 20);
      context.save();
      context.beginPath(); context.rect(-2000, 700, 6000, 20); context.clip();
      context.fillStyle = '#172733';
      for (let x = -2000; x < 4000; x += 43) {
        context.beginPath(); context.moveTo(x, 720); context.lineTo(x + 20, 720);
        context.lineTo(x + 40, 700); context.lineTo(x + 20, 700); context.fill();
      }
      context.restore();
      context.strokeStyle = '#35546c'; context.lineWidth = 1;
      for (let x = -2000; x < 4000; x += 120) {
        context.beginPath(); context.moveTo(x, 730); context.lineTo(x + 20, 790); context.stroke();
        context.fillStyle = '#56728a'; context.fillRect(x + 43, 751, 4, 3);
      }
      for (let i = 0; i < 240; i++) {
        context.fillStyle = i % 2 ? '#7292ab45' : '#0e243955';
        context.fillRect((i * 97) % 2200 - 400, 727 + (i * 43) % 100, 2 + i % 3, 2);
      }
      context.font = 'bold 11px monospace'; context.fillStyle = '#90afc5';
      context.fillText('LOAD ZONE  //  KEEP CREATING', 30, 754);
      context.fillText('CW—08    /    EST. 2026', 1010, 754);
      if (this.game.sceneName === 'convoy') {
        context.restore();
        context.fillStyle = '#182b3b'; context.fillRect(530, 790, 400, 10);
        context.fillStyle = '#ffcc26'; context.fillRect(530, 800, 400, 8);
      }
    }

    drawCrane() {
      if (!this.game.scene.crane) return;
      const context = this.context, crane = this.game.scene.crane;
      context.save();
      context.strokeStyle = '#f5b828'; context.lineWidth = 11;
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
      context.fillStyle = '#1d2b33';
      context.fillRect(crane.x - 47, 669, 92, 21);
      context.fillStyle = '#24445e';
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
      context.strokeStyle = '#733a2380'; context.lineWidth = 1.5;
      for (let y = -h / 2 + 12; y < h / 2; y += 15) {
        context.beginPath(); context.moveTo(-w / 2, y);
        context.bezierCurveTo(-w / 6, y - 4, w / 5, y + 4, w / 2, y); context.stroke();
      }
      if (shape.kind === 'box') {
        context.fillStyle = body.isGold ? '#ffe786' : '#ffc274';
        context.fillRect(-w / 2 + 4, -h / 2 + 4, w - 8, 7);
        context.fillRect(-w / 2 + 4, h / 2 - 11, w - 8, 7);
        context.fillRect(-w / 2 + 4, -h / 2 + 9, 7, h - 18);
        context.fillRect(w / 2 - 11, -h / 2 + 9, 7, h - 18);
        context.lineWidth = 7; context.strokeStyle = body.isGold ? '#ffe786' : '#ffc274';
        context.beginPath(); context.moveTo(-w / 2 + 12, h / 2 - 12); context.lineTo(w / 2 - 12, -h / 2 + 12);
        context.moveTo(-w / 2 + 12, -h / 2 + 12); context.lineTo(w / 2 - 12, h / 2 - 12); context.stroke();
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
      context.fillStyle = '#e3f5ff35';
      context.fillRect(-w / 2, -h / 2, w, h * 0.35);
      context.strokeStyle = '#e9f7ff77'; context.lineWidth = 7;
      context.beginPath(); context.moveTo(-w / 3, h / 2); context.lineTo(w / 4, -h / 2); context.stroke();
      context.strokeStyle = '#203d4944'; context.lineWidth = 1;
      for (let x = -w; x < w; x += 15) {
        context.beginPath(); context.moveTo(x, h / 2); context.lineTo(x + h, -h / 2); context.stroke();
      }
      context.fillStyle = '#d8efff'; context.strokeStyle = '#263e55'; context.lineWidth = 1.5;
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
      context.fillStyle = '#cadff0'; context.strokeStyle = '#1d2b33'; context.lineWidth = 3;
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
          context.save(); context.globalAlpha = 0.075 * (4 - i);
          context.translate(body.position.x - body.velocity.x * 0.028 * i, body.position.y - body.velocity.y * 0.028 * i);
          context.rotate(body.angle - body.angularVelocity * 0.018 * i);
          this.traceShape(body); context.fillStyle = body.material.dark; context.fill(); context.restore();
        }
        context.strokeStyle = '#effaff'; context.lineWidth = 3; context.globalAlpha = 0.6;
        for (let i = -1; i <= 1; i++) {
          const dx = body.velocity.x / speed, dy = body.velocity.y / speed, offset = i * 13;
          context.beginPath(); context.moveTo(body.position.x - dx * 40 - dy * offset, body.position.y - dy * 40 + dx * offset);
          context.lineTo(body.position.x - body.velocity.x * 0.16 - dy * offset, body.position.y - body.velocity.y * 0.16 + dx * offset); context.stroke();
        }
        context.restore();
      }
      if (!ghost && !body.isStatic) {
        const bounds = body.aabb(), altitude = Math.max(0, 690 - bounds.maxY);
        context.save(); context.globalAlpha = 0.36 * Math.max(0.12, 1 - altitude / 650);
        context.fillStyle = '#081f32'; context.shadowColor = '#081f32'; context.shadowBlur = 8; context.beginPath();
        context.ellipse(body.position.x + altitude * 0.08, 687, Math.max(16, (bounds.maxX - bounds.minX) * 0.48), 5 + altitude * 0.014, 0, 0, Math.PI * 2);
        context.fill(); context.restore();
      }
      context.save();
      context.translate(body.position.x, body.position.y); context.rotate(body.angle);
      if (ghost) context.globalAlpha = 0.45;
      if (body.isGold && !ghost) {
        context.save();
        const radius = 95 + Math.sin(this.time * 5) * 14;
        const glow = context.createRadialGradient(0, 0, 12, 0, 0, radius);
        glow.addColorStop(0, '#ffdd35cc'); glow.addColorStop(1, '#ffc21f00');
        context.fillStyle = glow; context.beginPath(); context.arc(0, 0, radius, 0, Math.PI * 2); context.fill(); context.restore();
      }
      this.traceShape(body);
      const material = body.material.name;
      context.fillStyle = body.isWheel ? '#182330' : material === 'wood' ?
        'hsl(' + (28 + body.textureSeed % 11) + ',74%,' + (51 + body.textureSeed % 12) + '%)' :
        ({ metal: '#6f93b8', ice: '#8fe8ffcc', rubber: '#e5484d', gold: '#ffc21f' }[material] || body.material.color);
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
        context.strokeStyle = '#ffffffdf'; context.lineWidth = 7;
        context.beginPath(); context.moveTo(-25, 18); context.lineTo(13, -23); context.stroke();
        context.lineWidth = 1.5; context.beginPath(); context.moveTo(-10, 24); context.lineTo(28, -17); context.stroke();
      } else if (shape.type === 'circle') {
        context.strokeStyle = '#ffffffbb'; context.lineWidth = 5; context.lineCap = 'round';
        context.beginPath(); context.arc(0, 0, shape.radius * 0.68, Math.PI * 1.06, Math.PI * 1.6); context.stroke();
      }
      if (body.isChassis) {
        context.fillStyle = '#edb64f'; context.fillRect(-25, -7, 49, 14);
        context.fillStyle = '#334746'; context.font = 'bold 10px monospace'; context.textAlign = 'center';
        context.fillText('CW–08', 0, 4);
      }
      if (shape.type !== 'circle') {
        context.strokeStyle = '#ffffff88'; context.lineWidth = 3;
        context.beginPath(); context.moveTo(-shape.width / 2 + 4, -shape.height / 2 + 3);
        context.lineTo(shape.width / 2 - 4, -shape.height / 2 + 3); context.stroke();
      }
      context.restore();
      this.traceShape(body); context.lineWidth = ghost ? 2 : 3;
      context.strokeStyle = ghost ? '#3ff5ed' : '#1d2b33'; context.stroke();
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
      context.fillStyle = '#ff4e43'; context.strokeStyle = '#1d2b33'; context.lineWidth = 2.5;
      context.beginPath(); context.moveTo(x + 2, y - 143);
      context.bezierCurveTo(x + 24, y - 155 + wave, x + 49, y - 130 - wave, x + 73, y - 139 + wave);
      context.lineTo(x + 60, y - 115); context.lineTo(x + 73, y - 92 + wave);
      context.bezierCurveTo(x + 47, y - 85 - wave, x + 23, y - 112 + wave, x + 2, y - 98);
      context.closePath(); context.fill(); context.stroke();
      context.fillStyle = '#ffedc1'; context.font = 'bold 21px Arial'; context.fillText('★', x + 20, y - 116);
      context.fillStyle = '#d0eeff'; context.font = 'bold 10px monospace'; context.textAlign = 'center';
      context.fillText('FINISH', x + 2, y + 24);
      context.restore();
    }

    drawSceneLabels() {
      const context = this.context, scene = this.game.scene;
      context.save();
      const headline = scene.headline || ['MAKE A LITTLE', 'MAYHEM.'];
      context.font = '900 40px Arial';
      const caption = headline.join(' '), width = Math.min(710, context.measureText(caption).width + 32);
      context.fillStyle = '#102b45d9'; roundedRect(context, 24, 26, width, 84, 10); context.fill();
      context.fillStyle = '#f3fbff'; context.fillText(caption, 40, 70, width - 30);
      context.fillStyle = '#a8eaff'; context.font = '14px Arial';
      context.fillText(scene.subtitle || 'A few spare parts. Endless possibilities.', 41, 94, width - 34);
      if (scene.annotation) {
        const label = scene.annotation;
        context.save(); context.translate(label.x, label.y); context.rotate(-0.055);
        roundedRect(context, -8, -21, label.text.length * 7.2 + 19, 31, 4);
        context.fillStyle = '#102b45dd'; context.fill(); context.strokeStyle = '#82d9f4'; context.lineWidth = 1.5; context.stroke();
        context.fillStyle = '#fff1af'; context.font = 'bold 12px monospace'; context.fillText(label.text, 2, -1);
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
      context.save(); context.font = 'bold 12px monospace'; context.textAlign = 'center';
      context.fillStyle = '#102b45dd'; roundedRect(context, placement.x - 67, placement.y + 47, 134, 25, 5); context.fill();
      context.fillStyle = '#9cfff6'; context.fillText('CLICK TO PLACE', placement.x, placement.y + 64);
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
      const middleY = this.top + this.stageHeight * 0.25;
      const width = Math.min(this.stageWidth - 35, 520), height = 118;
      context.save();
      context.translate(middleX, middleY);
      const bounce = Math.min(1, game.winAge * 4);
      context.scale(0.9 + bounce * 0.1, 0.9 + bounce * 0.1);
      context.fillStyle = '#142b4066'; roundedRect(context, -width / 2 + 3, -height / 2 + 5, width, height, 8); context.fill();
      context.fillStyle = '#ffca35de'; roundedRect(context, -width / 2, -height / 2, width, height, 8); context.fill();
      context.strokeStyle = '#263e41'; context.lineWidth = 2; context.stroke();
      context.fillStyle = '#172c3f'; context.textAlign = 'center'; context.font = '900 33px Arial';
      context.fillText(game.goalType === 'flag' ? 'FLAG REACHED!' : 'GOAL!', 0, -16);
      context.font = 'bold 13px Arial';
      context.fillText(game.goalType === 'flag' ? 'That’s how we roll. Keep experimenting!' : 'Golden crate down! Beautiful destruction.', 0, 8, width - 24);
      context.font = '900 26px Arial';
      for (let i = 0; i < 3; i++) {
        context.fillStyle = i < game.starsEarned ? '#172c3f' : '#172c3f55';
        context.fillText('★', (i - 1) * 34, 40);
      }
      context.fillStyle = '#172c3f';
      context.font = '9px monospace'; context.fillText('CHALLENGE COMPLETE  /  THE YARD IS STILL YOURS', 0, 58, width - 24);
      context.restore();
    }

    draw(dt) {
      const context = this.context;
      this.time += dt; this.shake *= Math.exp(-dt * 8);
      const gold = this.game.goldenCrate;
      if (gold && Math.floor(this.time * 16) !== Math.floor((this.time - dt) * 16)) {
        this.particles.emit(gold.position.x + Math.sin(this.time * 17) * 46, gold.position.y - 25, 1,
          { type: 'sparkle', speed: 28, size: 10, life: 0.7, gravity: -35, color: '#fff4ac' });
      }
      this.particles.update(dt);
      for (const popup of this.comboPopups) popup.age += dt;
      this.comboPopups = this.comboPopups.filter(popup => popup.age <= 0.9);
      context.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      context.clearRect(0, 0, this.width, this.height);
      context.fillStyle = '#225d92'; context.fillRect(0, 0, this.width, this.height);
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
      context.save(); context.font = '900 34px Arial'; context.textAlign = 'center';
      context.lineWidth = 7; context.strokeStyle = '#102b45'; context.fillStyle = '#ffc21f';
      for (const popup of this.comboPopups) {
        context.globalAlpha = 1 - popup.age / 0.9;
        const text = 'COMBO ×' + popup.combo, y = popup.y - popup.age * 46;
        context.strokeText(text, popup.x, y); context.fillText(text, popup.x, y);
      }
      context.restore();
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
