window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 12, 12);

  window.GameWorld.init(scene);
  window.GamePlayer.init(camera);
  window.GameMultiplayer.init(scene);

  const skinCanvas = document.getElementById('skinCanvas');
  const skinRenderer = new THREE.WebGLRenderer({ canvas: skinCanvas, alpha: true });
  skinRenderer.setSize(160, 190);
  const skinScene = new THREE.Scene();
  const skinCam = new THREE.PerspectiveCamera(45, 160 / 190, 0.1, 20);
  skinCam.position.set(0, 1.1, 3.2);
  skinScene.add(new THREE.AmbientLight(0xffffff, 1.1));

  let playerName = localStorage.getItem('cp_player_name') || 'Steve';
  document.getElementById('displayPlayerName').textContent = playerName;

  let previewMesh = window.GameSkins.buildCharacterMesh(0, null);
  skinScene.add(previewMesh);

  function refreshSkinPreview(delta) {
    const s = window.GameSkins.setIndex(window.GameSkins.getIndex() + delta);
    skinScene.remove(previewMesh);
    previewMesh = window.GameSkins.buildCharacterMesh(window.GameSkins.getIndex(), null);
    skinScene.add(previewMesh);
    document.getElementById('skinNameLabel').textContent = `${window.GameSkins.getIndex() + 1} / 30 : ${s.name}`;
  }

  document.getElementById('btnPrevSkin').addEventListener('click', () => refreshSkinPreview(-1));
  document.getElementById('btnNextSkin').addEventListener('click', () => refreshSkinPreview(1));

  document.getElementById('btnChangeName').addEventListener('click', () => {
    const newName = prompt('أدخل اسم اللاعب الجديد:', playerName);
    if (newName && newName.trim()) {
      playerName = newName.trim().slice(0, 16);
      localStorage.setItem('cp_player_name', playerName);
      document.getElementById('displayPlayerName').textContent = playerName;
    }
  });

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    if (id) document.getElementById(id).classList.add('active');
  }

  document.getElementById('btnOpenWorldSetup').addEventListener('click', () => showScreen('worldSetupMenu'));
  document.getElementById('btnOpenMultiplayer').addEventListener('click', () => showScreen('multiplayerMenu'));
  document.getElementById('btnOpenSettings').addEventListener('click', () => showScreen('settingsMenu'));

  document.querySelectorAll('.back-btn').forEach((btn) => {
    btn.addEventListener('click', () => showScreen(btn.dataset.target));
  });

  document.getElementById('btnExitGame').addEventListener('click', () => {
    if (navigator.app && navigator.app.exitApp) navigator.app.exitApp();
    else alert('يمكنك إغلاق التطبيق من زر الرجوع في هاتفك.');
  });

  function launchGame(savedData) {
    const mode = document.getElementById('selectGameMode').value;
    const seed = document.getElementById('inputSeed').value.trim();
    showScreen(null);
    document.getElementById('gameHUD').classList.remove('hidden');
    window.GameWorld.startPlayableWorld(savedData ? String(savedData.seed) : seed, savedData ? savedData.blocks : null);
    window.GamePlayer.spawn(mode, savedData ? savedData.pos : null);
    isInMenu = false;
  }

  document.getElementById('btnStartNewWorld').addEventListener('click', () => launchGame(null));

  document.getElementById('btnLoadSavedWorld').addEventListener('click', () => {
    const raw = localStorage.getItem('cp_saved_world');
    if (!raw) {
      alert('لا يوجد عالم محفوظ سابقاً! اضغط على "إنشاء عالم جديد".');
      return;
    }
    launchGame(JSON.parse(raw));
  });

  const sliderDist = document.getElementById('sliderRenderDist');
  sliderDist.addEventListener('input', () => {
    document.getElementById('renderDistVal').textContent = sliderDist.value;
    window.GameWorld.setRenderDistance(sliderDist.value);
  });

  document.getElementById('sliderSensitivity').addEventListener('input', (e) => {
    window.GamePlayer.setSensitivity(e.target.value);
  });

  document.getElementById('btnPauseGame').addEventListener('click', () => {
    window.GamePlayer.setPlaying(false);
    showScreen('pauseMenu');
  });

  document.getElementById('btnResumeGame').addEventListener('click', () => {
    showScreen(null);
    window.GamePlayer.setPlaying(true);
  });

  document.getElementById('btnSaveAndQuit').addEventListener('click', () => {
    const data = window.GameWorld.exportSaveData();
    data.pos = window.GamePlayer.getPosition();
    localStorage.setItem('cp_saved_world', JSON.stringify(data));
    document.getElementById('gameHUD').classList.add('hidden');
    window.GamePlayer.setPlaying(false);
    window.GameWorld.buildPanorama();
    isInMenu = true;
    showScreen('mainMenu');
  });

  let currentRoomId = '';
  document.getElementById('btnCreateRoom').addEventListener('click', () => {
    document.getElementById('roomStatusText').textContent = 'جاري إنشاء الردهة...';
    window.GameMultiplayer.createRoom(playerName, window.GameSkins.getIndex(), (id) => {
      currentRoomId = id;
      document.getElementById('roomStatusText').textContent = `تم الإنشاء! الرمز: ${id}`;
      document.getElementById('btnCopyRoomCode').disabled = false;
    });
  });

  document.getElementById('btnCopyRoomCode').addEventListener('click', () => {
    if (currentRoomId && navigator.clipboard) {
      navigator.clipboard.writeText(currentRoomId);
      alert('تم نسخ رمز الردهة! أرسله لأصدقائك.');
    }
  });

  document.getElementById('btnJoinRoom').addEventListener('click', () => {
    const code = document.getElementById('inputJoinCode').value.trim();
    if (!code) return alert('الرجاء لصق رمز الردهة أولاً.');
    document.getElementById('roomStatusText').textContent = 'جاري الاتصال بالمضيف...';
    window.GameMultiplayer.joinRoom(code, playerName, window.GameSkins.getIndex(), () => {
      launchGame(null);
    });
  });

  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(20, 40, 20);
  scene.add(sun);

  let isInMenu = true;
  let panoAngle = 0;

  function animate() {
    requestAnimationFrame(animate);
    if (isInMenu) {
      panoAngle += 0.003;
      camera.position.set(Math.sin(panoAngle) * 14, 10, Math.cos(panoAngle) * 14);
      camera.lookAt(0, 4, 0);
      previewMesh.rotation.y += 0.02;
      skinRenderer.render(skinScene, skinCam);
    } else {
      window.GamePlayer.update();
    }
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
});
