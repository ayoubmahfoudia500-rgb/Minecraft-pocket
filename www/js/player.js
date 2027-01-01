window.GamePlayer = (function () {
  let camera = null;
  let pos = new THREE.Vector3(0, 12, 0);
  let vel = new THREE.Vector3(0, 0, 0);
  let yaw = 0;
  let pitch = 0;
  let onGround = false;
  let isPlaying = false;
  let gameMode = 'survival';
  let sensitivity = 0.005;
  let selectedBlock = 'grass';

  const moveState = { forward: false, backward: false, left: false, right: false };
  const hotbarItems = [
    { id: 'grass', label: 'عشب', color: '#559933' },
    { id: 'dirt', label: 'تراب', color: '#79553a' },
    { id: 'stone', label: 'حجر', color: '#7d7d7d' },
    { id: 'wood', label: 'خشب', color: '#6b5130' },
    { id: 'plank', label: 'ألواح', color: '#a2824e' },
    { id: 'sand', label: 'رمل', color: '#dbd3a0' },
    { id: 'leaves', label: 'أوراق', color: '#3a7a28' }
  ];

  function init(threeCamera) {
    camera = threeCamera;
    setupControls();
    buildHotbar();
  }

  function buildHotbar() {
    const bar = document.getElementById('hotbar');
    if (!bar) return;
    bar.innerHTML = '';
    hotbarItems.forEach((item, idx) => {
      const slot = document.createElement('div');
      slot.className = 'slot' + (idx === 0 ? ' selected' : '');
      slot.style.backgroundColor = item.color;
      slot.textContent = item.label;
      slot.addEventListener('click', () => {
        document.querySelectorAll('.slot').forEach((s) => s.classList.remove('selected'));
        slot.classList.add('selected');
        selectedBlock = item.id;
      });
      bar.appendChild(slot);
    });
  }

  function setupControls() {
    document.querySelectorAll('.pad-btn').forEach((btn) => {
      const k = btn.dataset.key;
      const start = (e) => { e.preventDefault(); moveState[k] = true; };
      const end = (e) => { e.preventDefault(); moveState[k] = false; };
      btn.addEventListener('touchstart', start, { passive: false });
      btn.addEventListener('touchend', end);
      btn.addEventListener('mousedown', start);
      btn.addEventListener('mouseup', end);
    });

    const btnJump = document.getElementById('btnJump');
    if (btnJump) {
      btnJump.addEventListener('touchstart', (e) => { e.preventDefault(); jump(); }, { passive: false });
      btnJump.addEventListener('click', jump);
    }

    const btnBreak = document.getElementById('btnBreakBlock');
    if (btnBreak) {
      btnBreak.addEventListener('touchstart', (e) => { e.preventDefault(); interactBlock(true); }, { passive: false });
      btnBreak.addEventListener('click', () => interactBlock(true));
    }

    const btnPlace = document.getElementById('btnPlaceBlock');
    if (btnPlace) {
      btnPlace.addEventListener('touchstart', (e) => { e.preventDefault(); interactBlock(false); }, { passive: false });
      btnPlace.addEventListener('click', () => interactBlock(false));
    }

    let lookTouchId = null;
    let lastX = 0;
    let lastY = 0;
    const canvas = document.getElementById('gameCanvas');

    canvas.addEventListener('touchstart', (e) => {
      if (!isPlaying) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (lookTouchId === null) {
          lookTouchId = t.identifier;
          lastX = t.clientX;
          lastY = t.clientY;
        }
      }
    }, { passive: true });

    canvas.addEventListener('touchmove', (e) => {
      if (!isPlaying || lookTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === lookTouchId) {
          const dx = t.clientX - lastX;
          const dy = t.clientY - lastY;
          yaw -= dx * sensitivity;
          pitch = Math.max(-1.45, Math.min(1.45, pitch - dy * sensitivity));
          lastX = t.clientX;
          lastY = t.clientY;
        }
      }
    }, { passive: true });

    canvas.addEventListener('touchend', (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === lookTouchId) lookTouchId = null;
      }
    });
  }

  function jump() {
    if (gameMode === 'creative') {
      vel.y = 0.22;
    } else if (onGround) {
      vel.y = 0.24;
      onGround = false;
    }
  }

  function interactBlock(isBreak) {
    if (!camera) return;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(0, 0), camera);
    ray.far = 6;

    const meshes = [];
    window.GameWorld.getChunkGroups().forEach((g) => meshes.push(...g.children));
    const hits = ray.intersectObjects(meshes, false);
    if (hits.length === 0) return;

    const hit = hits[0];
    const { wx, wy, wz } = hit.object.userData;

    if (isBreak) {
      window.GameWorld.setBlockAt(wx, wy, wz, null);
      if (window.GameMultiplayer) window.GameMultiplayer.broadcastBlock(wx, wy, wz, null);
    } else {
      const n = hit.face.normal;
      const nx = wx + Math.round(n.x);
      const ny = wy + Math.round(n.y);
      const nz = wz + Math.round(n.z);
      window.GameWorld.setBlockAt(nx, ny, nz, selectedBlock);
      if (window.GameMultiplayer) window.GameMultiplayer.broadcastBlock(nx, ny, nz, selectedBlock);
    }
  }

  function spawn(mode, savedPos) {
    gameMode = mode || 'survival';
    isPlaying = true;
    if (savedPos) {
      pos.set(savedPos.x, savedPos.y, savedPos.z);
    } else {
      const h = window.GameWorld.getHeight(0, 0);
      pos.set(0, h + 3, 0);
    }
    vel.set(0, 0, 0);
    const stats = document.getElementById('hudStats');
    if (stats) stats.style.display = gameMode === 'creative' ? 'none' : 'block';
  }

  function update() {
    if (!isPlaying || !camera) return;

    const speed = 0.11;
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    let mx = 0;
    let mz = 0;
    if (moveState.forward) { mx += forwardX; mz += forwardZ; }
    if (moveState.backward) { mx -= forwardX; mz -= forwardZ; }
    if (moveState.right) { mx += rightX; mz += rightZ; }
    if (moveState.left) { mx -= rightX; mz -= rightZ; }

    pos.x += mx * speed;
    pos.z += mz * speed;

    vel.y -= 0.015;
    pos.y += vel.y;

    const groundY = window.GameWorld.getHeight(Math.round(pos.x), Math.round(pos.z)) + 1.7;
    if (pos.y <= groundY) {
      pos.y = groundY;
      vel.y = 0;
      onGround = true;
    }

    camera.position.copy(pos);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;

    window.GameWorld.updateAroundPlayer(pos.x, pos.z);

    const coordsEl = document.getElementById('hudCoords');
    if (coordsEl) {
      coordsEl.textContent = `X:${Math.round(pos.x)} Y:${Math.round(pos.y)} Z:${Math.round(pos.z)}`;
    }

    if (window.GameMultiplayer) {
      window.GameMultiplayer.sendPosition(pos.x, pos.y - 1.5, pos.z, yaw);
    }
  }

  return {
    init,
    spawn,
    update,
    setPlaying: (v) => { isPlaying = v; },
    setSensitivity: (v) => { sensitivity = v * 0.001; },
    getPosition: () => ({ x: pos.x, y: pos.y, z: pos.z })
  };
})();
