/* Free-spinning wheels use point joints; the motor acts on the axle pair. */
(function () {
  'use strict';
  const CW = window.CW, V = CW.V;
  class VehicleController {
    constructor(game) {
      this.game = game;
      this.axles = [];
      this.driveDirection = 0;
    }

    buildVehicle(x, y, options) {
      const opts = options || {}, world = this.game.world;
      const chassis = world.addBody(CW.makeBox(x, y, 159, 31, { material: 'metal', isChassis: true, quiet: true }));
      const rear = world.addBody(CW.makeWheel(x - 53, y + 25, 32, { quiet: true }));
      const front = world.addBody(CW.makeWheel(x + 53, y + 25, 32, { quiet: true }));
      this.attachWheel(rear, chassis);
      this.attachWheel(front, chassis);
      if (opts.cargo) {
        world.addBody(CW.makeBox(x + 4, y - 46, 57, 57, { material: 'wood', quiet: true }));
      }
      for (const body of [chassis, rear, front]) {
        body.velocity.x = opts.vx || 0;
        body.velocity.y = opts.vy || 0;
      }
      return { chassis, wheels: [rear, front] };
    }

    attachWheel(wheel, chassis) {
      if (this.axles.some(axle => axle.wheel === wheel)) return false;
      const joint = this.game.world.addJoint(chassis, wheel, {
        localA: chassis.toLocal(wheel.position), localB: { x: 0, y: 0 }, type: 'pin'
      });
      chassis.isChassis = true;
      this.axles.push({ wheel, chassis, joint });
      return true;
    }

    tryAttachWheel(wheel) {
      const candidates = this.game.world.bodies.filter(body =>
        body !== wheel && !body.isStatic && body.shape.type !== 'circle' && body.shape.kind !== 'wedge');
      let nearest = null, distance = Infinity;
      for (const body of candidates) {
        const local = body.toLocal(wheel.position);
        const bounds = body.shape;
        const dx = Math.max(Math.abs(local.x) - bounds.width / 2, 0);
        const dy = Math.max(Math.abs(local.y) - bounds.height / 2, 0);
        const gap = Math.hypot(dx, dy);
        if (gap < 40 && V.length(local) < 180 && gap < distance) { nearest = body; distance = gap; }
      }
      if (nearest && this.attachWheel(wheel, nearest)) {
        this.game.toolbar.toast('Axle attached! Hold A / D to drive.');
        this.game.renderer.particles.emit(wheel.position.x, wheel.position.y, 12, { colors: ['#efb743', '#e9edce'], speed: 100, size: 3 });
      }
    }

    update(dt) {
      const world = this.game.world;
      this.axles = this.axles.filter(axle => world.bodies.includes(axle.wheel) && world.bodies.includes(axle.chassis));
      const keys = this.game.keys;
      const direction = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
        (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      this.driveDirection = direction;
      if (!direction) return;
      for (const axle of this.axles) {
        axle.wheel.wake(); axle.chassis.wake();
        const target = direction * 16;
        const torqueImpulse = V.clamp((target - axle.wheel.angularVelocity) * axle.wheel.inertia * 7 * dt,
          -axle.wheel.inertia * 35 * dt, axle.wheel.inertia * 35 * dt);
        axle.wheel.angularVelocity += torqueImpulse * axle.wheel.invInertia;
        axle.chassis.angularVelocity -= torqueImpulse * axle.chassis.invInertia * 0.14;
        // A small motor assist keeps the low-slung rover climbing its course.
        axle.chassis.applyForce({ x: direction * axle.chassis.mass * 110, y: 0 });
      }
    }
  }
  CW.VehicleController = VehicleController;
}());
