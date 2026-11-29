/* The parts bin is real DOM: labeled, focusable, and usable without guessing icons. */
(function () {
  'use strict';
  const CW = window.CW;
  const icons = {
    box: '<path d="m4 7 8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10M8 5l8 4"/>',
    ball: '<circle cx="12" cy="12" r="8"/><path d="M7 7c5 0 10 5 10 10M6 16C6 9 11 5 16 5"/>',
    plank: '<path d="m3 13 15-8 3 5-15 8zM6 15l12-7M9 12l2 3M15 9l2 3"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
    wedge: '<path d="M3 19 21 5v14zM7 17h11M18 9v8"/>',
    wrecking: '<path d="M12 2v7M10 2h4M9 5h6"/><circle cx="12" cy="15" r="7"/><path d="m9 12 6 6m0-6-6 6"/>',
    blast: '<path d="m13 2 1 7 7-3-4 6 5 4-8-1-2 7-2-7-8 1 5-5-3-6 7 4z"/>',
    eraser: '<path d="m4 13 10-10 7 7-10 10H8zM10 7l7 7M11 20h10"/>',
    move: '<path d="M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4"/>',
    tower: '<path d="M3 21h18M5 21v-6h6v6M13 21v-6h6v6M9 13V7h6v6M11 5V2h2v3"/>',
    clear: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    play: '<path d="m8 4 12 8-12 8z"/>',
    flag: '<path d="M5 22V3c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
    sound: '<path d="m3 9 5 0 5-5v16l-5-5H3zM17 8c3 2 3 6 0 8M20 4c6 5 6 11 0 16"/>',
    mute: '<path d="m3 9 5 0 5-5v16l-5-5H3zM17 9l6 6m0-6-6 6"/>',
    reset: '<path d="M4 10a8 8 0 1 1 1 9M4 3v7h7"/>',
    logo: '<path d="m2 12 10-5 10 5-10 5zM2 12v10l10 5 10-5V12M12 17v10M8 9V3l10-5 10 5v10l-6 3M8 3l10 5 10-5M18 8v6"/>'
  };
  function icon(name, size) {
    return '<svg width="' + (size || 22) + '" height="' + (size || 22) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
      (icons[name] || icons.box) + '</svg>';
  }

  class Toolbar {
    constructor(game) {
      this.game = game;
      this.root = document.getElementById('ui');
      this.installStyles();
      this.buildInterface();
      this.updateToolSelection();
      this.updateMaterialSelection();
    }

    installStyles() {
      const style = document.createElement('style');
      style.textContent = `
        .topbar{position:absolute;top:0;left:0;right:0;height:80px;display:flex;align-items:center;justify-content:space-between;padding:0 25px;background:#f6f3e9;border-bottom:2px solid #314b43;z-index:3}
        .brand{display:flex;align-items:center;gap:13px}.brand-mark{background:#efb248;border:2px solid #2b4242;border-radius:7px;width:43px;height:43px;display:grid;place-items:center;box-shadow:2px 2px 0 #314b43}
        .brand-title{font-size:24px;font-weight:900;letter-spacing:-1.2px;line-height:1.1}.brand-title span{color:#b76c35}.brand-sub{font:9px monospace;letter-spacing:2px;color:#6a7d70;margin-top:6px}
        .top-right{display:flex;align-items:center;gap:23px}.live-label{font:10px monospace;letter-spacing:1px;display:flex;gap:8px;align-items:center}.live-dot{width:7px;height:7px;border-radius:50%;background:#5d8b65;box-shadow:0 0 0 4px #5d8b6516}
        .reset-button{border:1.5px solid #7e9382;border-radius:6px;display:flex;align-items:center;gap:8px;background:transparent;padding:10px 15px;color:#344e44;font-size:11px;font-weight:bold}.reset-button:hover{background:#e7e9da}
        .tool-shelf{position:absolute;left:15px;top:98px;bottom:60px;width:194px;background:#f7f4ea;border:1.5px solid #a7b59e;border-radius:9px;box-shadow:3px 4px 0 #91a18d25;overflow:auto;padding:15px 12px;scrollbar-width:thin;scrollbar-color:#b5c4ae transparent}
        .shelf-heading{display:flex;justify-content:space-between;align-items:center;font:bold 10px monospace;letter-spacing:1.4px;color:#627760;margin:0 0 13px}.shelf-heading span:last-child{font-size:15px;letter-spacing:0}
        .tool-button{display:flex;align-items:center;gap:12px;width:100%;height:39px;background:#efeee2;border:1px solid #c1c9b6;border-radius:5px;margin:0 0 5px;padding:0 12px;color:#40564b;font-size:12px;font-weight:700;text-align:left;transition:background .12s,transform .12s}
        .tool-button:hover{background:#e2e7d9;transform:translateX(2px)}.tool-button.selected{background:#f0b94f;border:1.5px solid #34493d;color:#293f39;box-shadow:2px 2px 0 #63775b}
        .tool-button .key{margin-left:auto;color:#7d8f76;font:9px monospace}.tool-button.selected .key{color:#5f572f}.tool-divider{border-top:1px dashed #b9c6b0;margin:12px 0}
        .material-label{font:bold 9px monospace;letter-spacing:1.1px;display:flex;justify-content:space-between;color:#667d65;margin:14px 0 9px}.material-label strong{font:9px monospace;letter-spacing:0;color:#9e6833}
        .material-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.material-button{height:39px;border:1.5px solid #c4cbb8;border-radius:5px;background:#eeeee2;display:grid;place-items:center;padding:3px}.material-button.selected{border:2px solid #3c6152;background:#e0e7d4;box-shadow:0 0 0 2px #bbcbb440}.swatch{width:22px;height:22px;border-radius:3px;border:1px solid #5c6a5755;position:relative;overflow:hidden}.swatch:after{content:'';position:absolute;inset:6px 0;border-top:1px solid #ffffff66;border-bottom:1px solid #384c4233;transform:rotate(-25deg)}
        .shelf-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:14px}.action-button{border:1px solid #b6c2ab;border-radius:5px;background:#eeeee2;color:#49614e;height:36px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:10px;font-weight:bold}.action-button:hover{background:#dde5d2}.action-button.wide{grid-column:1/-1;justify-content:flex-start;padding-left:12px}.action-button.active{background:#dbe5cf;border-color:#6d8e63}.action-button svg{width:17px;height:17px}
        .shelf-note{font:9px/1.6 monospace;color:#839078;text-align:center;margin:13px 0 0}.footer{position:absolute;bottom:0;left:0;right:0;height:42px;background:#f4f1e6;border-top:1px solid #b0bea8;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 24px;font:10px monospace;color:#6e8069;z-index:3}.footer strong{color:#3c5949;font-weight:normal}.footer kbd{font:9px monospace;background:#e5e8d9;border:1px solid #c5ceb9;border-radius:3px;padding:2px 4px;color:#5a7057}.footer-controls{display:flex;gap:17px}.footer-tag{letter-spacing:1px;font-size:9px}
        .yard-status{position:absolute;right:23px;top:101px;display:flex;gap:12px;align-items:center;font:10px monospace;color:#5d795f}.part-count{border:1px solid #aebfa4;border-radius:20px;padding:7px 12px;background:#f3f3e2b3;letter-spacing:1px}.part-count b{color:#2c5749}.mode-label{letter-spacing:1.6px}
        .goal-card{position:absolute;right:23px;bottom:65px;width:274px;background:#f5f1e5ed;border:1.5px solid #8ba17f;border-radius:8px;padding:15px 16px;box-shadow:3px 3px 0 #5a745321}.goal-eyebrow{font:bold 9px monospace;letter-spacing:1.5px;color:#718161;display:flex;justify-content:space-between;align-items:center}.goal-title{font-size:16px;letter-spacing:-.3px;font-weight:800;margin:8px 0 6px}.goal-description{font:11px/1.5 Arial;color:#748068}.goal-progress{height:4px;background:#dce3cc;margin-top:11px;border-radius:5px;overflow:hidden}.goal-progress span{height:100%;width:15%;display:block;background:#eab349;transition:width .3s}.goal-next{display:none;border:0;padding:7px 0 0;background:transparent;font:bold 10px monospace;color:#497158;cursor:pointer}.goal-next.visible{display:block}
        .goal-strip{display:flex;gap:4px;margin-top:10px}.goal-strip span{flex:1;height:5px;border-radius:3px;background:#dce3cc}.goal-strip span.on{background:#eab349}
        .goal-meta{display:flex;justify-content:space-between;align-items:center;margin-top:9px;font:bold 10px monospace;color:#718161}.goal-meta .goal-score b{color:#2c5749;font-size:13px}.goal-combo{color:#b76c35}.goal-stars{color:#eab349;font-size:15px;letter-spacing:2px}
        .toast{position:absolute;left:calc(50% + 90px);bottom:72px;transform:translateX(-50%);background:#2d4842;color:#fff0c8;border:1px solid #a5b38b;border-radius:6px;padding:11px 18px;font:11px monospace;opacity:0;transition:opacity .18s;pointer-events:none!important;max-width:400px;text-align:center}.toast.visible{opacity:1}
        @media(max-height:790px){.tool-shelf{top:92px;padding-top:12px}.tool-button{height:33px;margin-bottom:4px}.shelf-heading{margin-bottom:8px}.tool-divider{margin:9px 0}.material-label{margin-top:10px}.shelf-actions{margin-top:10px}.shelf-note{margin-top:9px}.action-button{height:32px}}
        @media(max-width:1000px){.brand-title{font-size:21px}.top-right{gap:12px}.live-label{display:none}.footer-controls{gap:10px}.footer-tag{display:none}.goal-card{width:230px}.yard-status{right:17px}}
        @media(max-width:759px){.tool-shelf{left:9px;width:150px;padding:10px 8px}.tool-button{font-size:10px;gap:8px;padding:0 8px}.tool-button svg{width:18px}.tool-button .key{display:none}.shelf-heading{font-size:9px;letter-spacing:0}.brand-sub{letter-spacing:1px;font-size:8px}.topbar{padding:0 14px}.brand-title{font-size:18px}.brand{gap:9px}.reset-button{font-size:0;padding:8px}.footer{padding:0 12px;font-size:9px}.footer-controls span:nth-child(n+3){display:none}.goal-card{width:200px;right:12px;padding:10px}.mode-label{display:none}.shelf-note{font-size:8px}.material-grid{gap:3px}.swatch{width:20px;height:20px}.action-button{font-size:9px;gap:3px}}
      `;
      document.head.appendChild(style);
    }

    buildInterface() {
      const tools = [
        ['box', 'Box', '1'], ['ball', 'Ball', '2'], ['plank', 'Plank', '3'],
        ['wheel', 'Wheel', '4'], ['wedge', 'Wedge', '5'], ['wrecking', 'Wrecking Ball', '6'],
        ['blast', 'Blast', 'B'], ['eraser', 'Eraser', 'E'], ['move', 'Move / Drag', 'V']
      ];
      this.root.innerHTML = `
        <header class="topbar">
          <div class="brand"><div class="brand-mark">${icon('box', 29)}</div><div>
            <div class="brand-title">CRATEWORKS <span>YARD</span></div>
            <div class="brand-sub">BUILD. BREAK. REPEAT. / PHYSICS PLAYGROUND</div>
          </div></div>
          <div class="top-right"><div class="live-label"><i class="live-dot"></i><span id="live-text">PHYSICS ONLINE</span></div>
          <button class="reset-button" id="reset-yard" title="Rebuild the current scene">${icon('reset', 15)} RESET YARD</button></div>
        </header>
        <aside class="tool-shelf" aria-label="Parts and sandbox controls">
          <div class="shelf-heading"><span>01 / PARTS BIN</span><span>⊞</span></div>
          <div class="tool-list">${tools.map(([id, name, key], i) =>
            (i === 6 ? '<div class="tool-divider"></div>' : '') +
            `<button class="tool-button" data-tool="${id}" aria-label="${name}" aria-pressed="false" title="${name} (${key})">${icon(id)}<span>${name}</span><span class="key">${key}</span></button>`).join('')}</div>
          <div class="material-label"><span>02 / MATERIAL</span><strong id="material-name">WOOD</strong></div>
          <div class="material-grid">${['wood', 'metal', 'rubber', 'ice'].map(name =>
            `<button class="material-button" data-material="${name}" aria-label="${name} material" title="${name}"><span class="swatch" style="background:${CW.Materials[name].color}"></span></button>`).join('')}</div>
          <div class="shelf-actions">
            <button id="pause-button" class="action-button">${icon('pause')}<span>Pause</span></button>
            <button id="clear-button" class="action-button">${icon('clear')}<span>Clear</span></button>
            <button id="tower-button" class="action-button wide">${icon('tower')}<span>Demo Tower</span></button>
            <button id="goal-button" class="action-button wide" aria-pressed="false">${icon('flag')}<span>Goal Mode</span><span id="goal-toggle" style="margin-left:auto;font:9px monospace">OFF</span></button>
            <button id="sound-button" class="action-button wide" aria-pressed="true">${icon('sound')}<span>Sound on</span></button>
          </div>
          <p class="shelf-note">Good things come to<br>those who tinker.</p>
        </aside>
        <div class="yard-status"><span class="mode-label" id="mode-label">FREE PLAY / YARD 08</span><span class="part-count"><b id="part-count">00</b> PARTS</span></div>
        <section class="goal-card" aria-label="Current challenge">
          <div class="goal-eyebrow"><span id="goal-eyebrow">YARD CHALLENGE / 01</span><span>↗</span></div>
          <div class="goal-title" id="goal-title">Topple the Gold</div>
          <div class="goal-description" id="goal-description">Get the golden crate to the ground.<br>Gravity is on your side.</div>
          <div class="goal-progress"><span id="goal-progress"></span></div>
          <div class="goal-strip" id="goal-strip"></div>
          <div class="goal-meta"><span class="goal-score">SCORE <b id="goal-score">000000</b></span><span class="goal-combo" id="goal-combo"></span><span class="goal-stars" id="goal-stars">☆☆☆</span></div>
          <button id="goal-next" class="goal-next">NEXT CHALLENGE →</button>
        </section>
        <div class="toast" id="toast" role="status"></div>
        <footer class="footer"><span><strong>YOUR YARD. YOUR RULES.</strong></span>
          <div class="footer-controls"><span><kbd>CLICK</kbd> place / grab</span><span><kbd>R</kbd> rotate</span><span><kbd>A</kbd> <kbd>D</kbd> drive</span><span><kbd>SPACE</kbd> pause</span><span><kbd>B</kbd> blast</span></div>
          <span class="footer-tag">NO BLUEPRINT REQUIRED ↗</span>
        </footer>`;
      this.root.querySelectorAll('[data-tool]').forEach(button => button.addEventListener('click', () => this.game.selectTool(button.dataset.tool)));
      this.root.querySelectorAll('[data-material]').forEach(button => button.addEventListener('click', () => {
        this.game.material = button.dataset.material;
        this.game.rebuildPlacementPreview();
        this.updateMaterialSelection(); this.game.sound.click();
      }));
      this.root.querySelector('#pause-button').addEventListener('click', () => this.game.togglePause());
      this.root.querySelector('#clear-button').addEventListener('click', () => this.game.clearYard());
      this.root.querySelector('#tower-button').addEventListener('click', () => this.game.loadScene('tower'));
      this.root.querySelector('#reset-yard').addEventListener('click', () => this.game.loadScene(this.game.sceneName));
      this.root.querySelector('#goal-button').addEventListener('click', () => {
        this.game.goalMode = !this.game.goalMode;
        this.game.loadScene(this.game.goalMode ? 'challenge' : 'build');
      });
      this.root.querySelector('#sound-button').addEventListener('click', () => {
        const muted = this.game.sound.toggleMute();
        this.root.querySelector('#sound-button').innerHTML = icon(muted ? 'mute' : 'sound') + '<span>Sound ' + (muted ? 'off' : 'on') + '</span>';
        this.root.querySelector('#sound-button').setAttribute('aria-pressed', String(!muted));
      });
      this.root.querySelector('#goal-next').addEventListener('click', () => {
        this.game.goalMode = true;
        this.game.challengeIndex = this.game.challengeIndex === 0 ? 1 : 0;
        this.game.loadScene('challenge');
      });
    }

    updateToolSelection() {
      this.root.querySelectorAll('[data-tool]').forEach(button => {
        const selected = button.dataset.tool === this.game.tool;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    }

    updateMaterialSelection() {
      this.root.querySelector('#material-name').textContent = this.game.material.toUpperCase();
      this.root.querySelectorAll('[data-material]').forEach(button => {
        const selected = button.dataset.material === this.game.material;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    }

    updateScene() {
      const game = this.game, flagGoal = game.goalType === 'flag';
      this.root.querySelector('#mode-label').textContent = game.goalMode ? 'GOAL MODE / ' + (game.challengeIndex + 1) : 'FREE PLAY / YARD 08';
      this.root.querySelector('#goal-toggle').textContent = game.goalMode ? 'ON' : 'OFF';
      this.root.querySelector('#goal-button').classList.toggle('active', game.goalMode);
      this.root.querySelector('#goal-button').setAttribute('aria-pressed', String(game.goalMode));
      this.root.querySelector('#goal-title').textContent = flagGoal ? 'Reach the Flag' : 'Topple the Gold';
      this.root.querySelector('#goal-description').textContent = flagGoal ? 'Drive the rover over the ramp to the flag. Hold A / D or the arrow keys.' : 'Get the golden crate to the ground. Gravity is on your side.';
      this.root.querySelector('#goal-eyebrow').textContent = flagGoal ? 'YARD CHALLENGE / 02' : 'YARD CHALLENGE / 01';
      const ch = game.scene.challenge;
      if (ch) {
        this.root.querySelector('#goal-eyebrow').textContent = 'YARD CHALLENGE / ' + String(ch.index).padStart(2, '0') + ' OF ' + ch.total;
        this.root.querySelector('#goal-title').textContent = ch.title;
        this.root.querySelector('#goal-description').textContent = ch.desc;
        this.root.querySelector('#mode-label').textContent = (game.goalMode ? 'GOAL MODE / ' : 'SHOWCASE / ') + ch.name;
      }
      this.root.querySelector('#goal-strip').innerHTML = Array.from({ length: 6 }, (_, i) =>
        '<span' + (ch && i < ch.index ? ' class="on"' : '') + '></span>').join('');
    }

    update() {
      const game = this.game;
      this.root.querySelector('#goal-score').textContent = String(game.score || 0).padStart(6, '0');
      this.root.querySelector('#goal-combo').textContent = game.combo >= 2 ? 'COMBO ×' + game.combo : '';
      const filled = Math.max(0, Math.min(3, game.won ? game.starsEarned : Math.floor((game.goalProgress || 0) * 3.999)));
      this.root.querySelector('#goal-stars').textContent = '★'.repeat(filled) + '☆'.repeat(3 - filled);
      this.root.querySelector('#part-count').textContent = String(game.world.bodies.filter(body => !body.isStatic).length).padStart(2, '0');
      this.root.querySelector('#live-text').textContent = game.paused ? 'PHYSICS PAUSED' : 'PHYSICS ONLINE';
      this.root.querySelector('#pause-button').innerHTML = icon(game.paused ? 'play' : 'pause') + '<span>' + (game.paused ? 'Play' : 'Pause') + '</span>';
      this.root.querySelector('#goal-progress').style.width = (game.won ? 100 : game.goalProgress * 85 + 8) + '%';
      this.root.querySelector('#goal-next').classList.toggle('visible', game.won);
      this.root.querySelector('#toast').classList.toggle('visible', performance.now() < this.toastUntil);
    }

    toast(message) {
      this.root.querySelector('#toast').textContent = message;
      this.toastUntil = performance.now() + 2600;
    }
  }
  CW.Toolbar = Toolbar;
}());
