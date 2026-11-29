/* Convex, counter-clockwise geometry in canvas coordinates. */
(function () {
  'use strict';
  const CW = window.CW, V = CW.V;
  function boxGeometry(width, height) {
    return {
      type: 'polygon', kind: 'box', width, height,
      vertices: [
        { x: -width / 2, y: -height / 2 }, { x: width / 2, y: -height / 2 },
        { x: width / 2, y: height / 2 }, { x: -width / 2, y: height / 2 }
      ]
    };
  }
  CW.makeBox = function (x, y, width, height, options) {
    return new CW.RigidBody(boxGeometry(width || 58, height || 58), x, y, options);
  };
  CW.makeBall = function (x, y, radius, options) {
    return new CW.RigidBody({ type: 'circle', kind: 'ball', radius: radius || 28 }, x, y, options);
  };
  CW.makePlank = function (x, y, width, options) {
    const body = CW.makeBox(x, y, width || 150, 20, options);
    body.shape.kind = 'plank';
    return body;
  };
  CW.makeWheel = function (x, y, radius, options) {
    return CW.makeBall(x, y, radius || 30, Object.assign({ material: 'rubber', isWheel: true }, options));
  };
  CW.makeTriangle = function (x, y, width, height, options) {
    const w = width || 120, h = height || 85;
    // The centroid is the body's origin, not the bounding rectangle center.
    return new CW.RigidBody({
      type: 'polygon', kind: 'wedge', width: w, height: h,
      vertices: [{ x: -w * 2 / 3, y: h / 3 }, { x: w / 3, y: -h * 2 / 3 }, { x: w / 3, y: h / 3 }]
    }, x, y, options);
  };
  CW.makeWreckingBall = function (x, y, radius, options) {
    return CW.makeBall(x, y, radius || 48, Object.assign({ material: 'metal', isWreckingBall: true, density: 3.8 }, options));
  };
  CW.getShapeVertices = body => body.vertices();
  CW.getShapeAABB = body => body.aabb();
  CW.getSATAxes = function (vertices) {
    return vertices.map((point, i) => {
      const edge = V.sub(vertices[(i + 1) % vertices.length], point);
      return V.normalize({ x: edge.y, y: -edge.x });
    });
  };
  CW.pointInShape = function (point, body) {
    const local = body.toLocal(point);
    if (body.shape.type === 'circle') return V.length(local) <= body.shape.radius;
    const vertices = body.shape.vertices;
    for (let i = 0; i < vertices.length; i++) {
      if (V.cross(V.sub(vertices[(i + 1) % vertices.length], vertices[i]), V.sub(local, vertices[i])) < 0) return false;
    }
    return true;
  };
  CW.createPart = function (tool, x, y, material, angle) {
    const options = { material, angle: angle || 0 };
    switch (tool) {
      case 'ball': return CW.makeBall(x, y, 29, options);
      case 'plank': return CW.makePlank(x, y, 158, options);
      case 'wheel': return CW.makeWheel(x, y, 31, Object.assign(options, { material: 'rubber' }));
      case 'wedge': return CW.makeTriangle(x, y, 114, 82, options);
      case 'wrecking': return CW.makeWreckingBall(x, y, 48, options);
      default: return CW.makeBox(x, y, 59, 59, options);
    }
  };
}());
