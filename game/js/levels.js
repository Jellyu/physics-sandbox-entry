/* Four live industrial postcards, assembled entirely from editable physics parts. */
(function () {
  'use strict';
  const CW = window.CW;

  function spawnWoodenCrate(game, x, y, size, options) {
    return game.world.addBody(CW.makeBox(x, y, size || 68, size || 68,
      Object.assign({ material: 'wood', quiet: true }, options)));
  }

  function buildGround(game) {
    game.world.addBody(CW.makeBox(640, 760, 6000, 140, { isStatic: true, isGround: true, quiet: true }));
    game.world.addBody(CW.makeBox(-650, 300, 60, 1800, { isStatic: true, isGround: true, quiet: true }));
    game.world.addBody(CW.makeBox(2200, 300, 60, 1800, { isStatic: true, isGround: true, quiet: true }));
  }

  function plank(game, x, y, width, options) {
    return game.world.addBody(CW.makePlank(x, y, width, Object.assign({ quiet: true }, options)));
  }

  function buildCrateTower(game, x, rows, options) {
    const opts = options || {}, crates = [], size = 68;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < 2; column++) {
        const material = row === 0 && opts.metalFeet ? 'metal' :
          row === 2 ? 'ice' : (row + column) % 4 === 0 ? 'metal' : 'wood';
        crates.push(spawnWoodenCrate(game, x + (column ? 34 : -34), 656 - row * size, size, { material }));
      }
    }
    const top = 690 - rows * size;
    const cap = plank(game, x, top - 10, 184, { material: 'metal' });
    let goldenCrate = null;
    if (!opts.noGold) {
      goldenCrate = spawnWoodenCrate(game, x, top - 54, 68, { material: 'gold', isGold: true });
      game.goldenCrate = goldenCrate; game.goldStartY = goldenCrate.position.y;
    }
    return { crates, cap, goldenCrate };
  }

  function hangWreckingBall(game, anchor, position, velocity) {
    const ball = game.world.addBody(CW.makeWreckingBall(position.x, position.y, 58, { quiet: true }));
    ball.velocity.x = velocity ? velocity.x : 0; ball.velocity.y = velocity ? velocity.y : 0;
    game.world.addJoint(null, ball, { type: 'distance', anchor,
      length: Math.hypot(position.x - anchor.x, position.y - anchor.y) });
    return ball;
  }

  function pyramid(game, x, count, size) {
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count - row; col++) {
        spawnWoodenCrate(game, x + (col - (count - row - 1) / 2) * size,
          690 - size / 2 - row * size, size, { material: row === 1 && col === 0 ? 'ice' : 'wood' });
      }
    }
  }

  function scatterSpareParts(game) {
    spawnWoodenCrate(game, 58, 656, 68);
    game.world.addBody(CW.makeBall(145, 658, 32, { material: 'rubber', quiet: true }));
    plank(game, 240, 680, 110);
    game.world.addBody(CW.makeWheel(340, 656, 34, { quiet: true }));
    game.world.addBody(CW.makeTriangle(1178, 664, 90, 78, { material: 'metal', quiet: true }));
    game.world.addBody(CW.makeWreckingBall(1260, 654, 36, { quiet: true }));
  }

  function buildBusyYard(game) {
    const scene = game.scene;
    scene.headline = ['MAKE A LITTLE', 'MAYHEM.'];
    scene.subtitle = 'Build it. Rig it. See what gravity thinks.';
    scene.crane = { x: 600, y: 130, end: 840 };
    scene.annotation = { x: 780, y: 371, text: 'BRIDGE / WORK IN PROGRESS' };
    buildCrateTower(game, 450, 4, { metalFeet: true, noGold: true });
    buildCrateTower(game, 1040, 4, { metalFeet: true, noGold: true });
    // Two cantilevers end in a deliberate opening beneath the crane load.
    plank(game, 490, 388, 250, { material: 'wood' });
    plank(game, 1025, 388, 320, { material: 'metal' });
    const gold = spawnWoodenCrate(game, 1040, 344, 68, { material: 'gold', isGold: true });
    game.goldenCrate = gold; game.goldStartY = gold.position.y;
    const load = spawnWoodenCrate(game, 774, 262, 78, { material: 'wood' });
    game.world.addJoint(null, load, { type: 'distance', anchor: { x: 774, y: 130 }, length: 132 });
    game.vehicle.buildVehicle(740, 633, { cargo: true });
    spawnWoodenCrate(game, 688, 588, 52, { material: 'ice' });
    spawnWoodenCrate(game, 804, 588, 52, { material: 'wood' });
    scatterSpareParts(game);
    game.buildGrid = true; game.stagedPreview = { x: 775, y: 416 };
  }

  function buildTowerScene(game, calm) {
    const scene = game.scene;
    scene.headline = calm ? ['THINK BIG.', 'TOPPLE BIGGER.'] : ['BUILT TO', 'COME DOWN.'];
    scene.subtitle = 'Two towers. One golden crate. Absolutely no warranty.';
    scene.crane = { x: 115, y: 128, end: 230 };
    scene.annotation = { x: 825, y: 211, text: 'GOLD GOES DOWN ↓' };
    const left = buildCrateTower(game, 430, 5, { metalFeet: true, noGold: true });
    const right = buildCrateTower(game, 1050, 5, { metalFeet: true, noGold: true });
    // Broad caps carry a real, freely movable bridge and sixth-row battlements.
    const bridge = plank(game, 740, 320, 770, { material: 'wood' });
    for (const x of [396, 464, 1016, 1084]) spawnWoodenCrate(game, x, 276, 68,
      { material: x < 500 ? 'wood' : 'metal' });
    const gold = spawnWoodenCrate(game, 740, 276, 68, { material: 'gold', isGold: true });
    game.goldenCrate = gold; game.goldStartY = gold.position.y;
    pyramid(game, 740, 3, 64);
    plank(game, 740, 488, 460, { material: 'metal' });
    spawnWoodenCrate(game, 1210, 656, 68, { material: 'metal' });
    spawnWoodenCrate(game, 1210, 588, 68, { material: 'wood' });
    plank(game, 1204, 544, 140, { material: 'metal' });
    for (let i = 0; i < 2; i++) game.world.addBody(CW.makeBall(1174 + i * 60, 504, 30,
      { material: i ? 'ice' : 'rubber', quiet: true }));
    const ball = hangWreckingBall(game, { x: 220, y: 128 }, { x: 220, y: 421 });
    game.vehicle.buildVehicle(130, 633, { cargo: true });
    game.buildGrid = false;
    if (!calm) scene.events.push({ at: 0.68, action() {
      for (const body of game.world.bodies) if (!body.isStatic) body.wake();
      ball.applyImpulse({ x: ball.mass * 1190, y: 0 });
      for (const [tower, direction] of [[left, 1], [right, -1]]) {
        const crate = tower.crates[6];
        crate.applyImpulse({ x: crate.mass * 340 * direction, y: -crate.mass * 65 },
          { x: crate.position.x, y: crate.position.y - 25 });
        game.renderer.particles.impact(crate.position.x, crate.position.y, 450, 'wood');
      }
      for (let i = 0; i < 3; i++) game.world.addBody(CW.makeBall(615 + i * 128, 160 - i * 20, 34,
        { material: i === 1 ? 'ice' : 'rubber', vy: 260, vx: (i - 1) * 60, quiet: true }));
      game.renderer.particles.dust(bridge.position.x, bridge.position.y, 440);
      game.renderer.addShake(10);
    } });
  }

  function buildVehicleCourse(game, launched) {
    const scene = game.scene;
    scene.headline = launched ? ['LESS ROAD.', 'MORE AIR.'] : ['SPARE PARTS.', 'REAL AMBITION.'];
    scene.subtitle = 'Aerodynamics sold separately. A / D to drive.';
    scene.annotation = { x: 530, y: 450, text: 'LAUNCH / NO BRAKES' };
    scene.flag = { x: 1210, y: 690 }; game.goalType = 'flag'; game.buildGrid = false;
    game.world.addBody(CW.makeTriangle(730, 608, 420, 246, { isStatic: true, material: 'metal', quiet: true }));
    // A level launch lip supports both axles until the timed launch fires.
    plank(game, 820, 434, 160, { isStatic: true, material: 'metal' });
    const rover = game.vehicle.buildVehicle(launched ? 805 : 165, launched ? 367 : 633);
    game.courseVehicle = rover;
    const cart = game.vehicle.buildVehicle(350, 633, { cargo: true });
    spawnWoodenCrate(game, 297, 588, 52, { material: 'ice' });
    pyramid(game, 1100, 3, 64);
    spawnWoodenCrate(game, 40, 656, 68, { material: 'metal' });
    spawnWoodenCrate(game, 40, 588, 68);
    game.world.addBody(CW.makeWheel(1255, 656, 34, { quiet: true }));
    if (launched) scene.events.push({ at: 0.68, action() {
      for (const body of [rover.chassis, ...rover.wheels]) {
        body.wake(); body.velocity.x = 330; body.velocity.y = -540; body.angularVelocity = -0.35;
      }
      for (const wheel of rover.wheels) wheel.angularVelocity = 14;
      for (const body of [cart.chassis, ...cart.wheels]) { body.wake(); body.velocity.x = 135; }
      game.renderer.particles.emit(872, 424, 50, { speed: 200, size: 22, life: 1.8, lift: 100, gravity: -10,
        colors: ['#d4b58e', '#e8cc9b', '#abb8c3'] });
      game.renderer.addShake(4);
    } });
  }

  function buildGoalCelebration(game) {
    const scene = game.scene;
    scene.headline = ['THAT’S A', 'SOLID RESULT.'];
    scene.subtitle = 'Another successful structural disagreement.';
    scene.annotation = { x: 850, y: 439, text: 'GRAVITY: 1 / TOWER: 0' };
    scene.crane = { x: 160, y: 140, end: 370 }; game.buildGrid = false;
    for (let i = 0; i < 12; i++) {
      const x = i < 6 ? 80 + i * 86 : 820 + (i - 6) * 75;
      const angle = Math.sin(i * 3.7) * 0.58, size = 60 + i % 3 * 4;
      const y = 690 - size / 2 * (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle)));
      spawnWoodenCrate(game, x, y, size, { angle, material: i % 4 === 0 ? 'ice' : i % 3 === 0 ? 'metal' : 'wood' });
      if (i % 3 === 0) plank(game, x + 15, y - 59, 155, { material: 'metal', angle: i % 2 ? -0.3 : 0.32 });
    }
    plank(game, 483, 577, 230, { angle: -0.18 });
    plank(game, 971, 575, 240, { material: 'metal', angle: 0.23 });
    game.world.addBody(CW.makeWheel(570, 656, 34, { quiet: true }));
    hangWreckingBall(game, { x: 370, y: 140 }, { x: 370, y: 632 });
    const gold = spawnWoodenCrate(game, 696, 655, 68, { material: 'gold', isGold: true, vy: 45, angle: -0.04 });
    game.goldenCrate = gold; game.goldStartY = 276;
    game.renderer.particles.confetti(540, 230);
    game.renderer.particles.confetti(960, 185);
    scene.events.push({ at: 0.68, action() {
      gold.applyImpulse({ x: gold.mass * 50, y: -gold.mass * 650 });
      game.renderer.particles.confetti(760, 210);
      game.renderer.particles.dust(695, 676, 480);
    } });
  }

  function checkGoldenCrateGoal(game) {
    const crate = game.goldenCrate;
    if (!crate || game.won) return;
    game.goalProgress = CW.V.clamp((crate.position.y - game.goldStartY) / Math.max(1, 657 - game.goldStartY), 0, 1);
    const touchesGround = game.world.contacts.some(contact =>
      (contact.a === crate && contact.b.isGround) || (contact.b === crate && contact.a.isGround));
    if (touchesGround && crate.position.y > 620) game.celebrateWin(crate.position);
  }

  function checkFlagGoal(game) {
    const flag = game.scene.flag;
    if (!flag || game.won) return;
    const vehicles = game.world.bodies.filter(body => body.isChassis);
    const furthest = vehicles.reduce((value, body) => Math.max(value, body.position.x), 250);
    game.goalProgress = CW.V.clamp((furthest - 250) / (flag.x - 250), 0, 1);
    const reached = vehicles.find(body => Math.abs(body.position.x - flag.x) < 89 && body.position.y > 490 && body.position.y < 713);
    if (reached) game.celebrateWin({ x: flag.x, y: flag.y - 70 });
  }

  CW.Levels = {
    build(game, name) {
      game.scene = { events: [], flag: null, crane: null };
      game.goalType = 'gold'; game.goldenCrate = null; game.courseVehicle = null; game.stagedPreview = null;
      buildGround(game);
      switch (name) {
        case 'tower': buildTowerScene(game, false); break;
        case 'flight': buildVehicleCourse(game, true); break;
        case 'goal': buildGoalCelebration(game); break;
        case 'challenge':
          if (game.challengeIndex === 1) buildVehicleCourse(game, false);
          else buildTowerScene(game, true);
          break;
        default: buildBusyYard(game);
      }
      // Start assembled structures in the solver's native rest state. Grabbing,
      // motors, blasts and incoming collisions still wake the same real bodies.
      if (name !== 'goal') {
        for (const body of game.world.bodies) {
          if (body.isStatic) continue;
          body.sleeping = true; body.sleepTime = 2;
          body.velocity.x = body.velocity.y = body.angularVelocity = 0;
        }
      }
    },
    update(game) {
      for (const event of game.scene.events) {
        if (!event.done && game.world.time >= event.at) { event.done = true; event.action(); }
      }
      if (game.goalType === 'flag') checkFlagGoal(game);
      else checkGoldenCrateGoal(game);
    },
    spawnWoodenCrate, buildCrateTower, checkGoldenCrateGoal, checkFlagGoal
  };
}());
