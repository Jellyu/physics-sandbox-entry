/* CRATEWORKS YARD | fixed-step convex rigid-body solver. */
(function () {
  'use strict';
  const CW = window.CW = window.CW || {};
  const V = CW.V = {
    add: (a, b) => ({ x: a.x + b.x, y: a.y + b.y }),
    sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y }),
    mul: (a, s) => ({ x: a.x * s, y: a.y * s }),
    dot: (a, b) => a.x * b.x + a.y * b.y,
    cross: (a, b) => a.x * b.y - a.y * b.x,
    length: a => Math.hypot(a.x, a.y),
    normalize(a) {
      const length = Math.hypot(a.x, a.y) || 1;
      return { x: a.x / length, y: a.y / length };
    },
    rotate(a, angle) {
      const c = Math.cos(angle), s = Math.sin(angle);
      return { x: a.x * c - a.y * s, y: a.x * s + a.y * c };
    },
    clamp: (value, low, high) => Math.max(low, Math.min(high, value))
  };

  function projectVertices(vertices, axis) {
    let min = Infinity, max = -Infinity;
    for (const point of vertices) {
      const value = V.dot(point, axis);
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
    return { min, max };
  }

  function clipSegment(points, normal, offset) {
    if (points.length < 2) return points;
    const d0 = V.dot(normal, points[0]) - offset;
    const d1 = V.dot(normal, points[1]) - offset;
    const result = [];
    if (d0 <= 0) result.push(points[0]);
    if (d1 <= 0) result.push(points[1]);
    if (d0 * d1 < 0) {
      result.push(V.add(points[0], V.mul(V.sub(points[1], points[0]), d0 / (d0 - d1))));
    }
    return result.slice(0, 2);
  }

  function polygonCollision(a, b) {
    const av = a.vertices(), bv = b.vertices();
    let penetration = Infinity, referenceBody = null, referenceEdge = 0;
    let normal = null;
    for (let pass = 0; pass < 2; pass++) {
      const vertices = pass === 0 ? av : bv;
      for (let i = 0; i < vertices.length; i++) {
        const edge = V.sub(vertices[(i + 1) % vertices.length], vertices[i]);
        const axis = V.normalize({ x: edge.y, y: -edge.x });
        const pa = projectVertices(av, axis), pb = projectVertices(bv, axis);
        const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
        if (overlap < 0) return null;
        if (overlap < penetration) {
          penetration = overlap;
          normal = axis;
          referenceBody = pass;
          referenceEdge = i;
        }
      }
    }
    if (V.dot(normal, V.sub(b.position, a.position)) < 0) normal = V.mul(normal, -1);
    const refVertices = referenceBody === 0 ? av : bv;
    const incVertices = referenceBody === 0 ? bv : av;
    const refNormal = referenceBody === 0 ? normal : V.mul(normal, -1);
    // Select the outward face: parallel opposite edges share the SAT axis.
    let bestFace = -Infinity;
    for (let i = 0; i < refVertices.length; i++) {
      const edge = V.sub(refVertices[(i + 1) % refVertices.length], refVertices[i]);
      const dot = V.dot(V.normalize({ x: edge.y, y: -edge.x }), refNormal);
      if (dot > bestFace) { bestFace = dot; referenceEdge = i; }
    }
    let incidentEdge = 0, leastDot = Infinity;
    for (let i = 0; i < incVertices.length; i++) {
      const edge = V.sub(incVertices[(i + 1) % incVertices.length], incVertices[i]);
      const dot = V.dot(V.normalize({ x: edge.y, y: -edge.x }), refNormal);
      if (dot < leastDot) { leastDot = dot; incidentEdge = i; }
    }
    const r0 = refVertices[referenceEdge];
    const r1 = refVertices[(referenceEdge + 1) % refVertices.length];
    const tangent = V.normalize(V.sub(r1, r0));
    let clipped = [incVertices[incidentEdge], incVertices[(incidentEdge + 1) % incVertices.length]];
    clipped = clipSegment(clipped, V.mul(tangent, -1), -V.dot(tangent, r0));
    clipped = clipSegment(clipped, tangent, V.dot(tangent, r1));
    const points = clipped.filter(point => V.dot(refNormal, V.sub(point, r0)) <= 0.5)
      .map(point => {
        const depth = -V.dot(refNormal, V.sub(point, r0));
        return V.add(point, V.mul(refNormal, depth * 0.5));
      });
    if (!points.length) return null;
    return { a, b, normal, penetration, points };
  }

  function circleCircleCollision(a, b) {
    const delta = V.sub(b.position, a.position);
    const distance = V.length(delta), radius = a.shape.radius + b.shape.radius;
    if (distance >= radius) return null;
    const normal = distance > 0.0001 ? V.mul(delta, 1 / distance) : { x: 0, y: -1 };
    return {
      a, b, normal, penetration: radius - distance,
      points: [V.add(a.position, V.mul(normal, a.shape.radius - (radius - distance) * 0.5))]
    };
  }

  function circlePolygonCollision(circle, polygon) {
    const vertices = polygon.vertices();
    let nearest = null, nearestDistance = Infinity;
    let inside = true, faceDistance = -Infinity, faceNormal = null;
    for (let i = 0; i < vertices.length; i++) {
      const start = vertices[i], end = vertices[(i + 1) % vertices.length];
      const edge = V.sub(end, start), normal = V.normalize({ x: edge.y, y: -edge.x });
      const signedDistance = V.dot(V.sub(circle.position, start), normal);
      if (signedDistance > 0) inside = false;
      if (signedDistance > faceDistance) { faceDistance = signedDistance; faceNormal = normal; }
      const ratio = V.clamp(V.dot(V.sub(circle.position, start), edge) / V.dot(edge, edge), 0, 1);
      const point = V.add(start, V.mul(edge, ratio));
      const distance = V.length(V.sub(point, circle.position));
      if (distance < nearestDistance) { nearestDistance = distance; nearest = point; }
    }
    if (!inside && nearestDistance >= circle.shape.radius) return null;
    const normal = inside ? V.mul(faceNormal, -1) : V.normalize(V.sub(nearest, circle.position));
    return {
      a: circle, b: polygon, normal,
      penetration: inside ? circle.shape.radius - faceDistance : circle.shape.radius - nearestDistance,
      points: [inside ? V.add(circle.position, V.mul(faceNormal, -faceDistance)) : nearest]
    };
  }

  function detectCollision(a, b) {
    if (a.shape.type === 'circle' && b.shape.type === 'circle') return circleCircleCollision(a, b);
    if (a.shape.type === 'circle') return circlePolygonCollision(a, b);
    if (b.shape.type === 'circle') {
      const collision = circlePolygonCollision(b, a);
      if (collision) {
        collision.a = a; collision.b = b;
        collision.normal = V.mul(collision.normal, -1);
      }
      return collision;
    }
    return polygonCollision(a, b);
  }

  function velocityAtPoint(body, offset) {
    return {
      x: body.velocity.x - body.angularVelocity * offset.y,
      y: body.velocity.y + body.angularVelocity * offset.x
    };
  }

  function applyContactImpulse(a, b, impulse, ra, rb) {
    if (a.invMass) {
      a.velocity.x -= impulse.x * a.invMass;
      a.velocity.y -= impulse.y * a.invMass;
      a.angularVelocity -= V.cross(ra, impulse) * a.invInertia;
    }
    if (b.invMass) {
      b.velocity.x += impulse.x * b.invMass;
      b.velocity.y += impulse.y * b.invMass;
      b.angularVelocity += V.cross(rb, impulse) * b.invInertia;
    }
  }

  class PhysicsWorld {
    constructor() {
      this.bodies = [];
      this.joints = [];
      this.gravity = { x: 0, y: 1200 };
      this.fixedDt = 1 / 120;
      this.iterations = 12;
      this.accumulator = 0;
      this.time = 0;
      this.contacts = [];
      this.contactCache = new Map();
      this.onImpact = null;
      this.drag = null;
      this.maxBodies = 120;
    }

    addBody(body) {
      if (!body.isStatic && this.bodies.filter(item => !item.isStatic).length >= this.maxBodies) {
        const oldest = this.bodies.find(item => !item.isStatic && !item.isGold && !item.isChassis);
        if (oldest) this.removeBody(oldest);
      }
      this.bodies.push(body);
      return body;
    }

    removeBody(body) {
      this.bodies = this.bodies.filter(item => item !== body);
      this.joints = this.joints.filter(joint => joint.a !== body && joint.b !== body);
      if (this.drag && this.drag.body === body) this.drag = null;
    }

    addJoint(a, b, options) {
      const opts = options || {};
      const joint = {
        a, b, type: opts.type || 'pin',
        localA: opts.localA || { x: 0, y: 0 },
        localB: opts.localB || { x: 0, y: 0 },
        anchor: opts.anchor || { x: 0, y: 0 },
        length: opts.length || 0,
        collideConnected: !!opts.collideConnected
      };
      this.joints.push(joint);
      return joint;
    }

    findBodyAt(point) {
      for (let i = this.bodies.length - 1; i >= 0; i--) {
        const body = this.bodies[i];
        if (!body.isStatic && CW.pointInShape(point, body)) return body;
      }
      return null;
    }

    advance(elapsed) {
      this.accumulator += Math.min(elapsed, 0.06);
      let steps = 0;
      while (this.accumulator >= this.fixedDt && steps++ < 8) {
        this.step(this.fixedDt);
        this.accumulator -= this.fixedDt;
      }
    }

    collectContacts() {
      const contacts = [];
      const bounds = this.bodies.map(body => body.aabb());
      const noCollision = new Set(this.joints.filter(joint => joint.a && joint.b && !joint.collideConnected)
        .map(joint => Math.min(joint.a.id, joint.b.id) + ':' + Math.max(joint.a.id, joint.b.id)));
      for (let i = 0; i < this.bodies.length; i++) {
        const a = this.bodies[i], aa = bounds[i];
        for (let j = i + 1; j < this.bodies.length; j++) {
          const b = this.bodies[j], bb = bounds[j];
          if ((a.isStatic || a.sleeping) && (b.isStatic || b.sleeping)) continue;
          if (aa.maxX < bb.minX || aa.minX > bb.maxX || aa.maxY < bb.minY || aa.minY > bb.maxY) continue;
          if (noCollision.has(Math.min(a.id, b.id) + ':' + Math.max(a.id, b.id))) continue;
          const collision = detectCollision(a, b);
          if (collision) contacts.push(collision);
        }
      }
      return contacts;
    }

    prepareContacts(contacts) {
      for (const contact of contacts) {
        const { a, b, normal } = contact;
        contact.key = a.id + ':' + b.id;
        contact.tangent = { x: -normal.y, y: normal.x };
        contact.friction = Math.sqrt(a.material.friction * b.material.friction);
        const cached = this.contactCache.get(contact.key);
        contact.constraints = contact.points.map(point => {
          const ra = V.sub(point, a.position), rb = V.sub(point, b.position);
          const relative = V.sub(velocityAtPoint(b, rb), velocityAtPoint(a, ra));
          const speed = V.dot(relative, normal);
          const rnA = V.cross(ra, normal), rnB = V.cross(rb, normal);
          const rtA = V.cross(ra, contact.tangent), rtB = V.cross(rb, contact.tangent);
          const old = cached && cached.find(item => V.length(V.sub(item.point, point)) < 14);
          if (speed < -70) { a.wake(); b.wake(); }
          if (speed < -110 && this.onImpact && this.time - Math.max(a.lastImpact, b.lastImpact) > 0.1) {
            this.onImpact(point, -speed, a.material.name);
            a.lastImpact = b.lastImpact = this.time;
          }
          return {
            point, ra, rb,
            normalMass: 1 / (a.invMass + b.invMass + rnA * rnA * a.invInertia + rnB * rnB * b.invInertia || 1),
            tangentMass: 1 / (a.invMass + b.invMass + rtA * rtA * a.invInertia + rtB * rtB * b.invInertia || 1),
            bounce: speed < -100 ? -Math.min(a.material.restitution, b.material.restitution) * speed : 0,
            normalImpulse: old ? old.normalImpulse * 0.85 : 0,
            tangentImpulse: old ? old.tangentImpulse * 0.85 : 0
          };
        });
        for (const constraint of contact.constraints) {
          applyContactImpulse(a, b, V.add(V.mul(normal, constraint.normalImpulse),
            V.mul(contact.tangent, constraint.tangentImpulse)), constraint.ra, constraint.rb);
        }
      }
    }

    solveContact(contact) {
      const { a, b, normal, tangent } = contact;
      for (const constraint of contact.constraints) {
        let relative = V.sub(velocityAtPoint(b, constraint.rb), velocityAtPoint(a, constraint.ra));
        let impulse = (constraint.bounce - V.dot(relative, normal)) * constraint.normalMass;
        const previousNormal = constraint.normalImpulse;
        constraint.normalImpulse = Math.max(0, previousNormal + impulse);
        impulse = constraint.normalImpulse - previousNormal;
        applyContactImpulse(a, b, V.mul(normal, impulse), constraint.ra, constraint.rb);
        relative = V.sub(velocityAtPoint(b, constraint.rb), velocityAtPoint(a, constraint.ra));
        const previousTangent = constraint.tangentImpulse;
        const maxFriction = contact.friction * constraint.normalImpulse;
        constraint.tangentImpulse = V.clamp(previousTangent - V.dot(relative, tangent) * constraint.tangentMass,
          -maxFriction, maxFriction);
        applyContactImpulse(a, b, V.mul(tangent, constraint.tangentImpulse - previousTangent), constraint.ra, constraint.rb);
      }
    }

    solveJoint(joint, dt) {
      const a = joint.a, b = joint.b;
      const ra = a ? V.rotate(joint.localA, a.angle) : { x: 0, y: 0 };
      const rb = V.rotate(joint.localB, b.angle);
      const pa = a ? V.add(a.position, ra) : joint.anchor;
      const pb = V.add(b.position, rb);
      const delta = V.sub(pb, pa);
      const va = a ? velocityAtPoint(a, ra) : { x: 0, y: 0 };
      const vb = velocityAtPoint(b, rb);
      if (joint.type === 'distance') {
        const length = V.length(delta) || 1, normal = V.mul(delta, 1 / length);
        const error = length - joint.length;
        const mass = (a ? a.invMass : 0) + b.invMass +
          (a ? V.cross(ra, normal) ** 2 * a.invInertia : 0) + V.cross(rb, normal) ** 2 * b.invInertia;
        const impulse = -(V.dot(V.sub(vb, va), normal) + V.clamp(error * 0.16 / dt, -180, 180)) / (mass || 1);
        if (a) a.applyImpulse(V.mul(normal, -impulse), pa, false);
        b.applyImpulse(V.mul(normal, impulse), pb, false);
      } else {
        // Solve a 2x2 effective mass matrix so off-center axles resist drift.
        const invA = a ? a.invMass : 0, inertiaA = a ? a.invInertia : 0;
        const k11 = invA + b.invMass + ra.y * ra.y * inertiaA + rb.y * rb.y * b.invInertia;
        const k12 = -ra.x * ra.y * inertiaA - rb.x * rb.y * b.invInertia;
        const k22 = invA + b.invMass + ra.x * ra.x * inertiaA + rb.x * rb.x * b.invInertia;
        const relative = V.sub(vb, va);
        const bx = relative.x + V.clamp(delta.x * 0.17 / dt, -160, 160);
        const by = relative.y + V.clamp(delta.y * 0.17 / dt, -160, 160);
        const determinant = k11 * k22 - k12 * k12 || 1;
        const impulse = { x: (-k22 * bx + k12 * by) / determinant, y: (k12 * bx - k11 * by) / determinant };
        if (a) a.applyImpulse(V.mul(impulse, -1), pa, false);
        b.applyImpulse(impulse, pb, false);
      }
    }

    solveDragging(dt) {
      if (!this.drag) return;
      const { body, local, target } = this.drag;
      const anchor = V.add(body.position, V.rotate(local, body.angle));
      const velocity = velocityAtPoint(body, V.sub(anchor, body.position));
      const force = V.sub(V.mul(V.sub(target, anchor), 52 * body.mass), V.mul(velocity, 10 * body.mass));
      const maximum = body.mass * 7000;
      const length = V.length(force);
      body.applyImpulse(V.mul(force, dt * Math.min(1, maximum / (length || 1))), anchor);
    }

    step(dt) {
      this.time += dt;
      this.solveDragging(dt);
      for (const body of this.bodies) body.integrateForces(this.gravity, dt);
      const contacts = this.collectContacts();
      this.prepareContacts(contacts);
      for (let iteration = 0; iteration < this.iterations; iteration++) {
        for (const joint of this.joints) this.solveJoint(joint, dt);
        for (const contact of contacts) this.solveContact(contact);
      }
      for (const body of this.bodies) body.integrateVelocity(dt);
      // Split positional correction does not inject kinetic energy into stacks.
      for (let pass = 0; pass < 3; pass++) {
        const corrections = pass === 0 ? contacts : this.collectContacts();
        for (const contact of corrections) {
          const { a, b, normal, penetration } = contact;
          const inverseMass = a.invMass + b.invMass;
          if (!inverseMass) continue;
          const amount = Math.max(penetration - 0.3, 0) * 0.28 / inverseMass;
          if (a.invMass) {
            a.position.x -= normal.x * amount * a.invMass;
            a.position.y -= normal.y * amount * a.invMass;
          }
          if (b.invMass) {
            b.position.x += normal.x * amount * b.invMass;
            b.position.y += normal.y * amount * b.invMass;
          }
        }
      }
      this.contactCache.clear();
      for (const contact of contacts) this.contactCache.set(contact.key, contact.constraints);
      this.contacts = contacts;
      for (const body of this.bodies) {
        body.updateSleeping(dt);
        if (body.position.y > 3000 && !body.isStatic) this.removeBody(body);
      }
    }
  }
  CW.PhysicsWorld = PhysicsWorld;
  CW.detectCollision = detectCollision;
  CW.velocityAtPoint = velocityAtPoint;
}());
