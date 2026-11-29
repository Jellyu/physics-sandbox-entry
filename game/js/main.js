/* CRATEWORKS YARD — the yard is always open. No imports, assets or services. */
(function () {
  'use strict';
  const CW = window.CW, V = CW.V;

  class CrateworksGame {
    constructor() {
      this.canvas = document.getElementById('yard');
      this.world = new CW.PhysicsWorld();
      this.sound = new CW.SoundBank();
      this.keys = new Set();
      this.tool = 'box';
      this.material = 'wood';
      this.placementAngle = 0;
      this.pointer = { x: 0, y: 0, world: { x: 280, y: 365 }, inside: false, moved: false };
      this.pointerDown = null;
      this.hovered = null;
      this.paused = false;
      this.buildGrid = true;
      this.goalMode = false;
      this.challengeIndex = 0;
      this.won = false;
      this.winAge = 0;
      this.goalProgress = 0;
      this.lastBlast = -10;
      this.renderer = new CW.Renderer(this.canvas, this);
      this.vehicle = new CW.VehicleController(this);
      this.toolbar = new CW.Toolbar(this);
      this.rebuildPlacementPreview();
      this.installInputHandlers();
      const requested = new URLSearchParams(window.location.search).get('scene');
      const validScenes = ['tower', 'flight', 'goal', 'build', 'pancake', 'convoy', 'domino', 'siege'];
      this.loadScene(validScenes.includes(requested) ? requested : 'build');
      this.lastTime = performance.now();
      this.hudTimer = 0;
      this.animate = this.animate.bind(this);
      requestAnimationFrame(this.animate);
    }

    loadScene(name) {
      this.sceneName = name;
      this.world = new CW.PhysicsWorld();
      this.vehicle = new CW.VehicleController(this);
      this.world.onImpact = (point, impact, material) => {
        this.sound.thud(impact, material);
        if (impact > 170) {
          this.renderer.particles.impact(point.x, point.y, impact, material);
          const now = this.world.time;
          this.combo = now - this.lastImpactAt < 1.1 ? Math.min(this.combo + 1, 12) : 1;
          this.lastImpactAt = now; this.comboTimer = 1.1;
          this.score += Math.round(impact / 6) * this.combo;
          if (this.combo >= 5 && impact > 300) this.renderer.addComboPopup(point.x, point.y - 30, this.combo);
        }
        if (impact > 440) this.renderer.addShake(Math.min(6, impact / 160));
      };
      this.paused = false; this.won = false; this.winAge = 0; this.goalProgress = 0;
      this.score = 0; this.combo = 0; this.comboTimer = 0;
      this.lastImpactAt = -10; this.starsEarned = 0;
      this.hovered = null; this.pointerDown = null;
      this.renderer.particles.particles.length = 0;
      this.renderer.pan.x = this.renderer.pan.y = 0;
      this.renderer.shake = 0;
      this.renderer.comboPopups.length = 0;
      CW.Levels.build(this, name);
      this.toolbar.updateScene();
      this.toolbar.update();
      this.sound.click();
    }

    clearYard() {
      for (const body of [...this.world.bodies]) if (!body.isStatic) this.world.removeBody(body);
      this.world.joints.length = 0;
      this.vehicle.axles.length = 0;
      this.goldenCrate = null;
      this.scene.events.length = 0;
      this.scene.crane = null;
      this.scene.annotation = null;
      this.scene.headline = ['A CLEAN SLATE.', 'A FRESH MESS.'];
      this.scene.subtitle = 'Choose a part from the bin. Make something happen.';
      this.stagedPreview = null;
      this.won = false; this.goalProgress = 0;
      this.buildGrid = true;
      this.toolbar.toast('Yard cleared. What will you build?');
      this.sound.click();
    }

    selectTool(tool) {
      this.tool = tool;
      this.world.drag = null;
      this.rebuildPlacementPreview();
      this.toolbar.updateToolSelection();
      this.sound.click();
      this.canvas.style.cursor = tool === 'move' ? 'grab' : tool === 'eraser' ? 'not-allowed' : 'crosshair';
    }

    rebuildPlacementPreview() {
      this.previewBody = CW.createPart(this.tool, 0, 0, this.material, this.placementAngle);
      this.previewBody.spawnFlash = 0;
    }

    getPlacementPreview() {
      if (this.pointer.inside) return this.pointer.world;
      if (this.stagedPreview && !this.pointer.moved) return this.stagedPreview;
      return null;
    }

    spawnSelectedPart(point) {
      const body = CW.createPart(this.tool, point.x, Math.min(point.y, 659), this.material, this.placementAngle);
      this.world.addBody(body);
      if (body.isWheel) this.vehicle.tryAttachWheel(body);
      if (body.isWreckingBall) {
        const anchor = { x: point.x, y: Math.min(point.y - 180, 190) };
        this.world.addJoint(null, body, { type: 'distance', anchor, length: body.position.y - anchor.y });
        this.toolbar.toast('Wrecking ball rigged. Grab it, pull back, let go.');
      }
      this.renderer.particles.emit(point.x, point.y, 10, { speed: 90, size: 4, life: 0.4, color: body.material.light });
      this.sound.pop();
      return body;
    }

    applyBlastImpulse(point) {
      const now = performance.now() / 1000;
      if (now - this.lastBlast < 0.25) return;
      this.lastBlast = now;
      const radius = 260;
      for (const body of this.world.bodies) {
        if (body.isStatic) continue;
        const delta = V.sub(body.position, point);
        const distance = V.length(delta);
        if (distance > radius) continue;
        let normal = V.normalize(delta);
        if (distance < 1) normal = { x: 0.2, y: -1 };
        const strength = (1 - distance / radius) ** 0.65 * 940;
        const impulse = { x: normal.x * strength * body.mass, y: (normal.y - 0.3) * strength * body.mass };
        body.applyImpulse(impulse, { x: body.position.x + 12, y: body.position.y - 8 });
      }
      this.renderer.particles.blast(point.x, point.y);
      this.renderer.addShake(20);
      this.sound.blast();
    }

    celebrateWin(point) {
      if (this.won) return;
      this.starsEarned = this.world.time < 7 ? 3 : this.world.time < 14 ? 2 : 1;
      this.won = true; this.winAge = 0;
      this.renderer.particles.confetti(point.x, Math.min(450, point.y - 150));
      this.renderer.particles.confetti(750, 150);
      this.renderer.addShake(7);
      this.sound.win();
      this.toolbar.update();
    }

    togglePause() {
      this.paused = !this.paused;
      this.world.accumulator = 0;
      this.sound.click();
      this.toolbar.update();
    }

    updatePointer(event) {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = event.clientX - rect.left;
      this.pointer.y = event.clientY - rect.top;
      this.pointer.world = this.renderer.screenToWorld(this.pointer.x, this.pointer.y);
      this.pointer.inside = this.pointer.x > this.renderer.sidebar && this.pointer.y > this.renderer.top &&
        this.pointer.y < this.renderer.height - this.renderer.bottom;
      this.hovered = this.pointer.inside ? this.world.findBodyAt(this.pointer.world) : null;
    }

    startDragging(body, target) {
      body.wake();
      this.world.drag = { body, local: body.toLocal(target), target: { x: target.x, y: target.y } };
      this.canvas.style.cursor = 'grabbing';
    }

    releasePointer(event) {
      const drag = this.world.drag;
      if (drag && drag.body.isWheel) this.vehicle.tryAttachWheel(drag.body);
      if (this.pointerDown && this.pointerDown.pan && this.tool === 'blast' && this.pointerDown.distance < 9) {
        this.applyBlastImpulse(this.pointer.world);
      }
      this.world.drag = null;
      this.pointerDown = null;
      this.canvas.style.cursor = this.tool === 'move' ? 'grab' : 'crosshair';
      if (event && this.canvas.hasPointerCapture(event.pointerId)) this.canvas.releasePointerCapture(event.pointerId);
    }

    installInputHandlers() {
      window.addEventListener('resize', () => this.renderer.resize());
      document.addEventListener('pointerdown', () => this.sound.unlock(), { capture: true });
      this.canvas.addEventListener('contextmenu', event => event.preventDefault());
      this.canvas.addEventListener('pointerdown', event => {
        if (event.button !== 0 && event.button !== 1 && event.button !== 2) return;
        this.updatePointer(event);
        if (!this.pointer.inside) return;
        this.canvas.setPointerCapture(event.pointerId);
        const point = this.pointer.world;
        this.pointerDown = { x: this.pointer.x, y: this.pointer.y, distance: 0, pan: false,
          startPan: { x: this.renderer.pan.x, y: this.renderer.pan.y } };
        if (event.button === 1 || event.button === 2 || event.shiftKey) {
          this.pointerDown.pan = true;
          return;
        }
        if (this.tool === 'blast') { this.applyBlastImpulse(point); return; }
        if (this.tool === 'eraser') {
          if (this.hovered) { this.world.removeBody(this.hovered); this.sound.click(); }
          return;
        }
        // Any ordinary tool can grab a body; empty space places the chosen part.
        if (this.hovered) { this.startDragging(this.hovered, point); return; }
        if (this.tool === 'move') { this.pointerDown.pan = true; return; }
        this.spawnSelectedPart(point);
      });
      this.canvas.addEventListener('pointermove', event => {
        this.pointer.moved = true;
        this.updatePointer(event);
        if (this.pointerDown) {
          this.pointerDown.distance = Math.hypot(this.pointer.x - this.pointerDown.x, this.pointer.y - this.pointerDown.y);
          if (this.pointerDown.pan) {
            this.renderer.pan.x = V.clamp(this.pointerDown.startPan.x -
              (this.pointer.x - this.pointerDown.x) / this.renderer.zoom, -330, 400);
            this.renderer.pan.y = V.clamp(this.pointerDown.startPan.y -
              (this.pointer.y - this.pointerDown.y) / this.renderer.zoom, -180, 150);
            this.pointer.world = this.renderer.screenToWorld(this.pointer.x, this.pointer.y);
          }
        }
        if (this.world.drag) {
          this.world.drag.target = { x: this.pointer.world.x, y: this.pointer.world.y };
          // Position editing is still available while time is paused.
          if (this.paused) {
            const body = this.world.drag.body;
            const offset = V.rotate(this.world.drag.local, body.angle);
            body.position = V.sub(this.pointer.world, offset);
            body.velocity = { x: 0, y: 0 }; body.angularVelocity = 0;
          }
        }
      });
      this.canvas.addEventListener('pointerup', event => this.releasePointer(event));
      this.canvas.addEventListener('pointercancel', event => this.releasePointer(event));
      this.canvas.addEventListener('pointerleave', () => { if (!this.pointerDown) this.pointer.inside = false; });
      this.canvas.addEventListener('wheel', event => {
        if (!this.pointer.inside) return;
        event.preventDefault();
        this.placementAngle += Math.sign(event.deltaY) * Math.PI / 12;
      }, { passive: false });
      window.addEventListener('keydown', event => {
        if (event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
        this.sound.unlock();
        if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
        this.keys.add(event.code);
        if (event.repeat) return;
        const shortcuts = { Digit1: 'box', Digit2: 'ball', Digit3: 'plank', Digit4: 'wheel',
          Digit5: 'wedge', Digit6: 'wrecking', KeyE: 'eraser', KeyV: 'move' };
        if (shortcuts[event.code]) this.selectTool(shortcuts[event.code]);
        if (event.code === 'Space') this.togglePause();
        if (event.code === 'KeyR') this.placementAngle += Math.PI / 12;
        if (event.code === 'KeyB') this.applyBlastImpulse(this.pointer.world);
        if (event.code === 'Escape') { this.releasePointer(); this.selectTool('move'); }
        if ((event.code === 'Delete' || event.code === 'Backspace') && this.hovered) {
          event.preventDefault(); this.world.removeBody(this.hovered); this.hovered = null;
        }
      });
      window.addEventListener('keyup', event => this.keys.delete(event.code));
      window.addEventListener('blur', () => { this.keys.clear(); this.releasePointer(); });
      document.addEventListener('visibilitychange', () => {
        this.lastTime = performance.now(); this.world.accumulator = 0;
      });
    }

    animate(now) {
      const elapsed = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      if (!this.paused) {
        // Motor force is integrated once per fixed tick, independent of refresh rate.
        this.world.accumulator += elapsed;
        let steps = 0;
        while (this.world.accumulator >= this.world.fixedDt && steps++ < 8) {
          this.vehicle.update(this.world.fixedDt);
          this.world.step(this.world.fixedDt);
          CW.Levels.update(this);
          this.world.accumulator -= this.world.fixedDt;
        }
      }
      if (this.comboTimer > 0) {
        this.comboTimer -= elapsed;
        if (this.comboTimer <= 0) this.combo = 0;
      }
      if (this.won) this.winAge += elapsed;
      if (this.pointer.inside && !this.world.drag) this.hovered = this.world.findBodyAt(this.pointer.world);
      this.renderer.draw(elapsed);
      this.hudTimer += elapsed;
      if (this.hudTimer > 0.12) { this.toolbar.update(); this.hudTimer = 0; }
      requestAnimationFrame(this.animate);
    }
  }
  CW.CrateworksGame = CrateworksGame;
  CW.game = new CrateworksGame();
}());
