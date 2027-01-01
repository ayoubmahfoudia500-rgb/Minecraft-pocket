window.addEventListener('DOMContentLoaded', () => {
  // 1. تفعيل أزرار القوائم والاسم أولاً قبل أي محرك ثلاثي الأبعاد
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    if (id) {
      const target = document.getElementById(id);
      if (target) target.classList.add('active');
    }
  }

  let playerName = localStorage.getItem('cp_player_name') || 'Steve';
  const nameDisplay = document.getElementById('displayPlayerName');
  if (nameDisplay) nameDisplay.textContent = playerName;

  document.getElementById('btnOpenWorldSetup').onclick = () => showScreen('worldSetupMenu');
  document.getElementById('btnOpenMultiplayer').onclick = () => showScreen('multiplayerMenu');
  document.getElementById('btnOpenSettings').onclick = () => showScreen('settingsMenu');

  document.querySelectorAll('.back-btn').forEach((btn) => {
    btn.onclick = () => showScreen(btn.dataset.target);
  });

  document.getElementById('btnExitGame').onclick = () => {
    if (navigator.app && navigator.app.exitApp) navigator.app.exitApp();
    else alert('يمكنك إغلاق التطبيق من زر الرجوع في هاتفك.');
  };

  document.getElementById('btnChangeName').onclick = () => {
    const newName = prompt('أدخل اسم اللاعب الجديد:', playerName);
    if (newName && newName.trim()) {
      playerName = newName.trim().slice(0, 16);
      localStorage.setItem('cp_player_name', playerName);
      if (nameDisplay) nameDisplay.textContent = playerName;
    }
  };

  // 2. التحقق من وجود مكتبة Three.js وتشغيل المحرك
  if (typeof THREE === 'undefined') {
    alert('خطأ: مكتبة الرسوميات غير محملة، تأكد من تحديث التطبيق.');
    return;
  }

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

  // 3. معاينة السكنات الـ 30
  let skinRenderer = null, skinScene = null, skinCam = null, previewMesh = null;
  try {
    const skinCanvas = document.getElementById('skinCanvas');
    skinRenderer = new THREE.WebGLRenderer({ canvas: skinCanvas, alpha: true });
    skinRenderer.setSize(160, 190);
    skinScene = new THREE.Scene();
    skinCam = new THREE.PerspectiveCamera(45, 160 / 190, 0.1, 20);
    skinCam.position.set(0, 1.1, 3.2);
    skinScene.add(new THREE.AmbientLight(0xffffff, 1.2));

    previewMesh = window.GameSkins.buildCharacterMesh(0, null);
    skinScene.add(previewMesh);
  } catch (e) {
    console.warn('Skin preview fallback:', e);
  }

  function refreshSkinPreview(delta) {
    const s = window.GameSkins.setIndex(window.GameSkins.getIndex() + delta);
    document.getElementById('skinNameLabel').textContent = `${window.GameSkins.getIndex() + 1} / 30 : ${s.name}`;
    if (skinScene && previewMesh) {
      skinScene.remove(previewMesh);
      previewMesh = window.GameSkins.buildCharacterMesh(window.GameSkins.getIndex(), null);
      skinScene.add(previewMesh);
    }
  }

  document.getElementById('btnPrevSkin').onclick = () => refreshSkinPreview(-1);
  document.getElementById('btnNextSkin').onclick = () => refreshSkinPreview(1);

  // 4. بدء العالم واللعب
  let isInMenu = true;

  function launchGame(savedData) {
    const mode = document.getElementById('selectGameMode').value;
    const seed = document.getElementById('inputSeed').value.trim();
    showScreen(null);
    document.getElementById('gameHUD').classList.remove('hidden');
    window.GameWorld.startPlayableWorld(savedData ? String(savedData.seed) : seed, savedData ? savedData.blocks : null);
    window.GamePlayer.spawn(mode, savedData ? savedData.pos : null);
    isInMenu = false;
  }

  document.getElementById('btnStartNewWorld').onclick = () => launchGame(null);

  document.getElementById('btnLoadSavedWorld').onclick = () => {
    const raw = localStorage.getItem('cp_saved_world');
    if (!raw) {
      alert('لا يوجد عالم محفوظ سابقاً! اضغط على "إنشاء عالم جديد".');
      return;
    }
    launchGame(JSON.parse(raw));
  };

  // الإعدادات
  const sliderDist = document.getElementById('sliderRenderDist');
  sliderDist.oninput = () => {
    document.getElementById('renderDistVal').textContent = sliderDist.value;
    window.GameWorld.setRenderDistance(sliderDist.value);
  };

  document.getElementById('sliderSensitivity').oninput = (e) => {
    window.GamePlayer.setSensitivity(e.target.value);
  };

  // الإيقاف والحفظ
  document.getElementById('btnPauseGame').onclick = () => {
    window.GamePlayer.setPlaying(false);
    showScreen('pauseMenu');
  };

  document.getElementById('btnResumeGame').onclick = () => {
    showScreen(null);
    window.GamePlayer.setPlaying(true);
  };

  document.getElementById('btnSaveAndQuit').onclick = () => {
    const data = window.GameWorld.exportSaveData();
    data.pos = window.GamePlayer.getPosition();
    localStorage.setItem('cp_saved_world', JSON.stringify(data));
    document.getElementById('gameHUD').classList.add('hidden');
    window.GamePlayer.setPlaying(false);
    window.GameWorld.buildPanorama();
    isInMenu = true;
    showScreen('mainMenu');
  };

  // اللعب الجماعي
  let currentRoomId = '';
  document.getElementById('btnCreateRoom').onclick = () => {
    if (typeof Peer === 'undefined') return alert('مكتبة اللعب الجماعي غير متوفرة.');
    document.getElementById('roomStatusText').textContent = 'جاري إنشاء الردهة...';
    window.GameMultiplayer.createRoom(playerName, window.GameSkins.getIndex(), (id) => {
      currentRoomId = id;
      document.getElementById('roomStatusText').textContent = `تم الإنشاء! الرمز: ${id}`;
      document.getElementById('btnCopyRoomCode').disabled = false;
    });
  };

  document.getElementById('btnCopyRoomCode').onclick = () => {
    if (currentRoomId && navigator.clipboard) {
      navigator.clipboard.writeText(currentRoomId);
      alert('تم نسخ رمز الردهة! أرسله لأصدقائك.');
    }
  };

  document.getElementById('btnJoinRoom').onclick = () => {
    const code = document.getElementById('inputJoinCode').value.trim();
    if (!code) return alert('الرجاء لصق رمز الردهة أولاً.');
    document.getElementById('roomStatusText').textContent = 'جاري الاتصال بالمضيف...';
    window.GameMultiplayer.joinRoom(code, playerName, window.GameSkins.getIndex(), () => {
      launchGame(null);
    });
  };

  // الإضاءة وحلقة التحديث
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(20, 40, 20);
  scene.add(sun);

  let panoAngle = 0;
  function animate() {
    requestAnimationFrame(animate);
    if (isInMenu) {
      panoAngle += 0.003;
      camera.position.set(Math.sin(panoAngle) * 14, 10, Math.cos(panoAngle) * 14);
      camera.lookAt(0, 4, 0);
      if (previewMesh && skinRenderer) {
        previewMesh.rotation.y += 0.02;
        skinRenderer.render(skinScene, skinCam);
      }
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
