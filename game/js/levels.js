/* Every postcard is a live world, built from the same editable parts. */
(function () {
  'use strict';
  const CW = window.CW;

  function spawnWoodenCrate(game, x, y, size, options) {
    return game.world.addBody(CW.makeBox(x, y, size || 59, size || 59,
      Object.assign({ material: 'wood', quiet: true }, options)));
  }

  function buildGround(game) {
    game.world.addBody(CW.makeBox(640, 760, 6000, 140, { isStatic: true, isGround: true, material: 'wood', quiet: true }));
    game.world.addBody(CW.makeBox(-650, 300, 60, 1800, { isStatic: true, isGround: true, quiet: true }));
    game.world.addBody(CW.makeBox(2200, 300, 60, 1800, { isStatic: true, isGround: true, quiet: true }));
  }

  function buildCrateTower(game, x, rows, options) {
    const opts = options || {}, crates = [];
    const baseY = 660;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < 2; column++) {
        const crate = spawnWoodenCrate(game, x + (column ? 36 : -36), baseY - row * 59, 58,
          { material: row === 0 && opts.metalFeet ? 'metal' : 'wood' });
        crates.push(crate);
      }
    }
    const top = baseY - (rows - 1) * 59 - 29;
    const cap = game.world.addBody(CW.makePlank(x, top - 11, 170, { material: 'wood', quiet: true }));
    const goldenCrate = spawnWoodenCrate(game, x, top - 53, 61, { material: 'gold', isGold: true });
    game.goldenCrate = goldenCrate;
    game.goldStartY = goldenCrate.position.y;
    return { crates, cap, goldenCrate };
  }

  function hangWreckingBall(game, anchor, position, velocity) {
    const ball = game.world.addBody(CW.makeWreckingBall(position.x, position.y, 48, { quiet: true }));
    ball.velocity.x = velocity ? velocity.x : 0;
    ball.velocity.y = velocity ? velocity.y : 0;
    game.world.addJoint(null, ball, {
      type: 'distance', anchor,
      length: Math.hypot(position.x - anchor.x, position.y - anchor.y)
    });
    return ball;
  }

  function scatterSpareParts(game) {
    game.world.addBody(CW.makeWheel(1100, 655, 33, { quiet: true }));
    game.world.addBody(CW.makeWheel(1170, 660, 29, { quiet: true }));
    game.world.addBody(CW.makePlank(1130, 613, 157, { angle: -0.13, quiet: true }));
    spawnWoodenCrate(game, 1070, 578, 53);
    game.world.addBody(CW.makeBall(1228, 655, 33, { material: 'ice', quiet: true }));
    game.world.addBody(CW.makeTriangle(170, 662, 100, 75, { material: 'metal', quiet: true }));
    game.world.addBody(CW.makeBall(80, 659, 29, { material: 'rubber', quiet: true }));
  }

  function buildBusyYard(game) {
    const scene = game.scene;
    scene.headline = ['MAKE A LITTLE', 'MAYHEM.'];
    scene.subtitle = 'A few spare parts. Endless possibilities.';
    scene.crane = { x: 550, y: 112, end: 720 };
    scene.annotation = { x: 753, y: 235, text: 'PRECISION? OPTIONAL.' };
    buildCrateTower(game, 866, 5, { metalFeet: true });
    const ball = hangWreckingBall(game, { x: 699, y: 112 }, { x: 660, y: 375 }, { x: 75, y: 12 });
    ball.angularVelocity = 0.5;
    game.vehicle.buildVehicle(420, 629, { cargo: true });
    scatterSpareParts(game);
    game.world.addBody(CW.makePlank(675, 669, 165, { angle: -0.12, quiet: true }));
    spawnWoodenCrate(game, 1030, 381, 56, { angle: 0.25, vx: -30, vy: 60, angularVelocity: 1.4 });
    game.buildGrid = true;
    game.stagedPreview = { x: 280, y: 365 };
  }

  function buildTowerScene(game, calm) {
    const scene = game.scene;
    scene.headline = calm ? ['THINK BIG.', 'TOPPLE BIGGER.'] : ['BUILT TO', 'COME DOWN.'];
    scene.subtitle = calm ? 'Bring the gold down. The method is up to you.' : 'An extremely temporary feat of engineering.';
    scene.crane = { x: 489, y: 83, end: 660 };
    scene.annotation = { x: 953, y: 216, text: 'GOLD GOES DOWN ↓' };
    const tower = buildCrateTower(game, 851, 8, { metalFeet: true });
    const ball = hangWreckingBall(game, { x: 639, y: 83 }, { x: 459, y: 336 },
      calm ? { x: 0, y: 0 } : { x: 455, y: 324 });
    scatterSpareParts(game);
    game.vehicle.buildVehicle(304, 630);
    game.buildGrid = false;
    if (!calm) {
      scene.events.push({ at: 0.68, action() {
        const crate = tower.crates[9];
        crate.applyImpulse({ x: crate.mass * 125, y: -crate.mass * 35 }, { x: crate.position.x, y: crate.position.y - 18 });
        game.renderer.particles.dust(crate.position.x, crate.position.y, 280);
        game.renderer.addShake(2);
      } });
    } else {
      ball.velocity.x = 18;
    }
  }

  function buildVehicleCourse(game, launched) {
    const scene = game.scene;
    scene.headline = launched ? ['LESS ROAD.', 'MORE AIR.'] : ['SPARE PARTS.', 'REAL AMBITION.'];
    scene.subtitle = launched ? 'Aerodynamics sold separately.' : 'Make it over the ramp. Find your finish line.';
    scene.annotation = { x: 485, y: 472, text: 'A / D → GIVE IT SOME' };
    scene.flag = { x: 1188, y: 690 };
    game.goalType = 'flag';
    game.buildGrid = false;
    const ramp = game.world.addBody(CW.makeTriangle(647, 639, 330, 153,
      { isStatic: true, material: 'metal', quiet: true }));
    ramp.label = 'LAUNCH / 08';
    // The same pin-jointed rover used by the build tools.
    const rover = game.vehicle.buildVehicle(launched ? 733 : 290, launched ? 354 : 633,
      launched ? { vx: 380, vy: -400 } : { cargo: true });
    game.courseVehicle = rover;
    if (launched) {
      for (const body of [rover.chassis, ...rover.wheels]) body.angularVelocity = -0.7;
      for (const wheel of rover.wheels) wheel.angularVelocity = 15;
      game.renderer.particles.emit(704, 529, 27, { speed: 150, size: 8, life: 1.8, lift: 80 });
      scene.events.push({ at: 0.3, action() {
        // A second airborne chassis keeps the scene lively beyond the first frame.
        game.renderer.particles.dust(817, 546, 320);
      } });
    }
    spawnWoodenCrate(game, 100, 660, 58);
    spawnWoodenCrate(game, 100, 601, 58);
    game.world.addBody(CW.makeWheel(190, 658, 30, { quiet: true }));
    spawnWoodenCrate(game, 1090, 661, 57);
    game.world.addBody(CW.makePlank(1040, 682, 145, { quiet: true }));
  }

  function buildGoalCelebration(game) {
    buildTowerScene(game, true);
    game.scene.headline = ['THAT’S A', 'SOLID RESULT.'];
    game.scene.subtitle = 'Another successful structural disagreement.';
    game.scene.annotation = { x: 743, y: 470, text: 'GRAVITY: 1 / TOWER: 0' };
    // Drop the actual objective onto the floor; normal goal detection awards it.
    const gold = game.goldenCrate;
    gold.position = { x: 1000, y: 652 };
    gold.velocity = { x: 175, y: 80 };
    gold.angle = -0.17; gold.angularVelocity = 2;
    for (const body of game.world.bodies) {
      if (body.material.name === 'wood' && !body.isStatic && body.position.x > 700 && body.position.y < 640) {
        body.position.x += (Math.random() - 0.2) * 130;
        body.position.y += 30;
        body.angle = (Math.random() - 0.5) * 0.55;
        body.velocity.x = 100 + Math.random() * 170;
        body.angularVelocity = (Math.random() - 0.5) * 5;
      }
    }
    game.scene.events.push({ at: 0.65, action() {
      game.renderer.particles.confetti(890, 190);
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
      game.goalType = 'gold'; game.goldenCrate = null; game.courseVehicle = null;
      game.stagedPreview = null;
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
