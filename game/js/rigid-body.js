/* Bodies own their mass properties; geometry and the solver remain independent. */
(function () {
  'use strict';
  const CW = window.CW, V = CW.V;
  let nextBodyId = 1;
  CW.Materials = {
    wood: { name: 'wood', density: 0.8, friction: 0.67, restitution: 0.12, color: '#c69359', light: '#e4b779', dark: '#795337' },
    metal: { name: 'metal', density: 2.2, friction: 0.48, restitution: 0.1, color: '#719093', light: '#a8bec0', dark: '#354f56' },
    rubber: { name: 'rubber', density: 1.1, friction: 0.94, restitution: 0.5, color: '#344548', light: '#637475', dark: '#182d32' },
    ice: { name: 'ice', density: 0.7, friction: 0.035, restitution: 0.14, color: '#aed8da', light: '#e2f7ef', dark: '#649caa' },
    gold: { name: 'gold', density: 1.65, friction: 0.57, restitution: 0.18, color: '#e9b63f', light: '#ffdf7a', dark: '#a77323' }
  };

  class RigidBody {
    constructor(shape, x, y, options) {
      const opts = options || {};
      this.id = nextBodyId++;
      this.shape = shape;
      this.position = { x, y };
      this.previousPosition = { x, y };
      this.velocity = { x: opts.vx || 0, y: opts.vy || 0 };
      this.angle = opts.angle || 0;
      this.previousAngle = this.angle;
      this.angularVelocity = opts.angularVelocity || 0;
      this.force = { x: 0, y: 0 };
      this.torque = 0;
      this.material = CW.Materials[opts.material || 'wood'];
      this.isStatic = !!opts.isStatic;
      this.isGold = !!opts.isGold;
      this.isWheel = !!opts.isWheel;
      this.isChassis = !!opts.isChassis;
      this.isWreckingBall = !!opts.isWreckingBall;
      this.isGround = !!opts.isGround;
      this.label = opts.label || '';
      this.sleeping = false;
      this.sleepTime = 0;
      this.lastImpact = -10;
      this.age = 0;
      this.spawnFlash = opts.quiet ? 0 : 0.3;
      const density = opts.density || this.material.density;
      let area, inertia;
      if (shape.type === 'circle') {
        area = Math.PI * shape.radius * shape.radius;
        this.mass = area * density / 1800;
        inertia = this.mass * shape.radius * shape.radius * 0.5;
      } else {
        let twiceArea = 0, inertiaSum = 0;
        const points = shape.vertices;
        for (let i = 0; i < points.length; i++) {
          const a = points[i], b = points[(i + 1) % points.length];
          const cross = Math.abs(V.cross(a, b));
          twiceArea += cross;
          inertiaSum += cross * (V.dot(a, a) + V.dot(a, b) + V.dot(b, b));
        }
        area = twiceArea / 2;
        this.mass = area * density / 1800;
        inertia = density / 1800 * inertiaSum / 12;
      }
      this.mass = Math.max(0.1, this.mass);
      this.inertia = Math.max(1, inertia);
      this.invMass = this.isStatic ? 0 : 1 / this.mass;
      this.invInertia = this.isStatic ? 0 : 1 / this.inertia;
      this.textureSeed = (this.id * 37) % 100;
    }

    vertices() {
      if (this.shape.type === 'circle') return [];
      const c = Math.cos(this.angle), s = Math.sin(this.angle);
      return this.shape.vertices.map(point => ({
        x: this.position.x + point.x * c - point.y * s,
        y: this.position.y + point.x * s + point.y * c
      }));
    }

    aabb() {
      if (this.shape.type === 'circle') {
        const r = this.shape.radius;
        return { minX: this.position.x - r, maxX: this.position.x + r, minY: this.position.y - r, maxY: this.position.y + r };
      }
      const vertices = this.vertices();
      return {
        minX: Math.min(...vertices.map(point => point.x)), maxX: Math.max(...vertices.map(point => point.x)),
        minY: Math.min(...vertices.map(point => point.y)), maxY: Math.max(...vertices.map(point => point.y))
      };
    }

    toLocal(point) { return V.rotate(V.sub(point, this.position), -this.angle); }
    toWorld(point) { return V.add(this.position, V.rotate(point, this.angle)); }

    wake() {
      if (this.isStatic) return;
      this.sleeping = false;
      this.sleepTime = 0;
    }

    applyForce(force, point) {
      if (this.isStatic) return;
      this.wake();
      this.force.x += force.x;
      this.force.y += force.y;
      if (point) this.torque += V.cross(V.sub(point, this.position), force);
    }

    applyImpulse(impulse, point, wake) {
      if (this.isStatic) return;
      if (wake !== false) this.wake();
      this.velocity.x += impulse.x * this.invMass;
      this.velocity.y += impulse.y * this.invMass;
      if (point) this.angularVelocity += V.cross(V.sub(point, this.position), impulse) * this.invInertia;
    }

    integrateForces(gravity, dt) {
      this.age += dt;
      this.spawnFlash = Math.max(0, this.spawnFlash - dt);
      if (this.isStatic || this.sleeping) return;
      this.velocity.x += (gravity.x + this.force.x * this.invMass) * dt;
      this.velocity.y += (gravity.y + this.force.y * this.invMass) * dt;
      this.angularVelocity += this.torque * this.invInertia * dt;
      this.velocity.x *= 1 / (1 + 0.045 * dt);
      this.velocity.y *= 1 / (1 + 0.045 * dt);
      this.angularVelocity *= 1 / (1 + 0.12 * dt);
      this.angularVelocity = V.clamp(this.angularVelocity, -35, 35);
      this.force.x = this.force.y = this.torque = 0;
    }

    integrateVelocity(dt) {
      this.previousPosition.x = this.position.x;
      this.previousPosition.y = this.position.y;
      this.previousAngle = this.angle;
      if (this.isStatic || this.sleeping) return;
      this.position.x += this.velocity.x * dt;
      this.position.y += this.velocity.y * dt;
      this.angle += this.angularVelocity * dt;
    }

    updateSleeping(dt) {
      if (this.isStatic || this.sleeping) return;
      if (V.length(this.velocity) < 8 && Math.abs(this.angularVelocity) < 0.08) {
        this.sleepTime += dt;
        if (this.sleepTime > 1) {
          this.sleeping = true;
          this.velocity.x = this.velocity.y = this.angularVelocity = 0;
        }
      } else this.sleepTime = 0;
    }
  }
  CW.RigidBody = RigidBody;
}());
