window.GameSkins = (function () {
  const skinList = [
    { name: 'Steve', skin: '#c69c72', hair: '#4a3018', shirt: '#00a8a8', pants: '#3b3bb3', eye: '#ffffff' },
    { name: 'Alex', skin: '#e0b088', hair: '#d96b27', shirt: '#5b8c32', pants: '#4d3b2b', eye: '#ffffff' },
    { name: 'Herobrine', skin: '#c69c72', hair: '#4a3018', shirt: '#00a8a8', pants: '#3b3bb3', eye: '#ffffff', glow: true },
    { name: 'Notch', skin: '#d4a373', hair: '#2b1d0e', shirt: '#333333', pants: '#222222', eye: '#ffffff' },
    { name: 'Zombie', skin: '#588246', hair: '#3b592e', shirt: '#00a8a8', pants: '#3b3bb3', eye: '#111111' },
    { name: 'Skeleton', skin: '#d6d6d6', hair: '#bdbdbd', shirt: '#cfcfcf', pants: '#b5b5b5', eye: '#111111' },
    { name: 'Creeper', skin: '#41b837', hair: '#2e8c26', shirt: '#3aa630', pants: '#277a20', eye: '#000000' },
    { name: 'Enderman', skin: '#161616', hair: '#0d0d0d', shirt: '#1a1a1a', pants: '#111111', eye: '#cc00ff' },
    { name: 'Iron Golem', skin: '#d8d2c5', hair: '#b8b2a6', shirt: '#c7c1b4', pants: '#a8a296', eye: '#aa2222' },
    { name: 'Snow Golem', skin: '#f0f8ff', hair: '#e67e22', shirt: '#ffffff', pants: '#e8f4f8', eye: '#000000' },
    { name: 'Blaze', skin: '#f39c12', hair: '#e74c3c', shirt: '#d35400', pants: '#f1c40f', eye: '#ffffff' },
    { name: 'Villager', skin: '#bd8b68', hair: '#6e472b', shirt: '#7a4b2a', pants: '#59361d', eye: '#2ecc71' },
    { name: 'Knight', skin: '#d4a373', hair: '#95a5a6', shirt: '#7f8c8d', pants: '#34495e', eye: '#3498db' },
    { name: 'Ninja', skin: '#d4a373', hair: '#111111', shirt: '#1c1c1c', pants: '#0f0f0f', eye: '#e74c3c' },
    { name: 'Astronaut', skin: '#e0b088', hair: '#ecf0f1', shirt: '#ffffff', pants: '#bdc3c7', eye: '#3498db' },
    { name: 'King', skin: '#d4a373', hair: '#f1c40f', shirt: '#8e44ad', pants: '#2c3e50', eye: '#ffffff' },
    { name: 'Pirate', skin: '#c68642', hair: '#2c3e50', shirt: '#c0392b', pants: '#1a252f', eye: '#ffffff' },
    { name: 'Builder', skin: '#d4a373', hair: '#f39c12', shirt: '#e67e22', pants: '#2980b9', eye: '#ffffff' },
    { name: 'Miner', skin: '#c69c72', hair: '#f1c40f', shirt: '#34495e', pants: '#2c3e50', eye: '#ffffff' },
    { name: 'Cyber Boy', skin: '#e0b088', hair: '#00ffcc', shirt: '#111111', pants: '#009999', eye: '#00ffcc' },
    { name: 'Red Gamer', skin: '#d4a373', hair: '#111111', shirt: '#e74c3c', pants: '#111111', eye: '#ffffff' },
    { name: 'Blue Gamer', skin: '#d4a373', hair: '#111111', shirt: '#2980b9', pants: '#111111', eye: '#ffffff' },
    { name: 'Gold Warrior', skin: '#c69c72', hair: '#f1c40f', shirt: '#d4af37', pants: '#aa8800', eye: '#ffffff' },
    { name: 'Diamond Pro', skin: '#d4a373', hair: '#00ffff', shirt: '#00ced1', pants: '#008b8b', eye: '#ffffff' },
    { name: 'Shadow', skin: '#222222', hair: '#000000', shirt: '#111111', pants: '#050505', eye: '#ff0000' },
    { name: 'Slime', skin: '#6ab04c', hair: '#badc58', shirt: '#6ab04c', pants: '#487eb0', eye: '#000000' },
    { name: 'Pigman', skin: '#f8a5c2', hair: '#588246', shirt: '#79553a', pants: '#59361d', eye: '#ffffff' },
    { name: 'Wither', skin: '#2f3640', hair: '#1e272e', shirt: '#2f3640', pants: '#1e272e', eye: '#dcdde1' },
    { name: 'Farmer', skin: '#d4a373', hair: '#f1c40f', shirt: '#27ae60', pants: '#2980b9', eye: '#ffffff' },
    { name: 'Ender Dragon', skin: '#191919', hair: '#8e44ad', shirt: '#2c2c2c', pants: '#111111', eye: '#e056fd' }
  ];

  let currentSkinIndex = 0;

  function buildCharacterMesh(skinIndex, playerName) {
    const s = skinList[skinIndex % skinList.length];
    const group = new THREE.Group();

    const matSkin = new THREE.MeshLambertMaterial({ color: s.skin });
    const matHair = new THREE.MeshLambertMaterial({ color: s.hair });
    const matShirt = new THREE.MeshLambertMaterial({ color: s.shirt });
    const matPants = new THREE.MeshLambertMaterial({ color: s.pants });
    const matEye = new THREE.MeshBasicMaterial({ color: s.eye });

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), matSkin);
    head.position.y = 1.55;
    group.add(head);

    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.52), matHair);
    hair.position.y = 1.74;
    group.add(hair);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), matEye);
    eyeL.position.set(-0.12, 1.56, 0.25);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), matEye);
    eyeR.position.set(0.12, 1.56, 0.25);
    group.add(eyeL, eyeR);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.28), matShirt);
    body.position.y = 0.95;
    group.add(body);

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.25), matSkin);
    armL.position.set(-0.37, 0.95, 0);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.25), matSkin);
    armR.position.set(0.37, 0.95, 0);
    group.add(armL, armR);

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.6, 0.26), matPants);
    legL.position.set(-0.13, 0.3, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.6, 0.26), matPants);
    legR.position.set(0.13, 0.3, 0);
    group.add(legL, legR);

    if (playerName) {
      const nameSprite = createNameTag(playerName);
      nameSprite.position.y = 2.15;
      group.add(nameSprite);
    }

    return group;
  }

  function createNameTag(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(10, 10, 236, 44);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 32);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.6, 0.4, 1);
    return sprite;
  }

  return {
    skinList,
    getIndex: () => currentSkinIndex,
    setIndex: (idx) => {
      currentSkinIndex = (idx + skinList.length) % skinList.length;
      return skinList[currentSkinIndex];
    },
    buildCharacterMesh
  };
})();
