window.GameWorld = (function () {
  const CHUNK_SIZE = 12;
  let renderDistance = 3;
  let scene = null;
  let chunks = new Map();
  let modifiedBlocks = new Map();
  let worldSeed = 12345;
  let isPanoramaMode = true;

  function init(threeScene) {
    scene = threeScene;
    scene.background = new THREE.Color(0x87ceeb);
    updateFog();
    buildPanorama();
  }

  function updateFog() {
    if (!scene) return;
    const maxDist = renderDistance * CHUNK_SIZE;
    scene.fog = new THREE.Fog(0x87ceeb, maxDist * 0.45, maxDist * 0.95);
  }

  function setRenderDistance(dist) {
    renderDistance = parseInt(dist, 10) || 3;
    updateFog();
  }

  function setSeed(seedStr) {
    if (!seedStr) {
      worldSeed = Math.floor(Math.random() * 999999);
    } else {
      let hash = 0;
      for (let i = 0; i < seedStr.length; i++) {
        hash = (hash << 5) - hash + seedStr.charCodeAt(i);
        hash |= 0;
      }
      worldSeed = Math.abs(hash) || 12345;
    }
  }

  function getHeight(x, z) {
    const n1 = Math.sin((x + worldSeed) * 0.08) * Math.cos((z + worldSeed) * 0.08);
    const n2 = Math.sin((x - worldSeed) * 0.03) * 2.5;
    return Math.floor(6 + n1 * 4 + n2);
  }

  function key(x, y, z) {
    return `${x},${y},${z}`;
  }

  function getBlockAt(x, y, z) {
    const k = key(x, y, z);
    if (modifiedBlocks.has(k)) return modifiedBlocks.get(k);
    const h = getHeight(x, z);
    if (y > h) return null;
    if (y === h) return 'grass';
    if (y >= h - 2) return 'dirt';
    return 'stone';
  }

  function setBlockAt(x, y, z, type) {
    modifiedBlocks.set(key(x, y, z), type);
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    rebuildChunk(cx, cz);
    if (x % CHUNK_SIZE === 0) rebuildChunk(cx - 1, cz);
    if (Math.abs(x % CHUNK_SIZE) === CHUNK_SIZE - 1) rebuildChunk(cx + 1, cz);
    if (z % CHUNK_SIZE === 0) rebuildChunk(cx, cz - 1);
    if (Math.abs(z % CHUNK_SIZE) === CHUNK_SIZE - 1) rebuildChunk(cx, cz + 1);
  }

  function buildChunk(cx, cz) {
    const cKey = `${cx},${cz}`;
    if (chunks.has(cKey)) return;

    const group = new THREE.Group();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = cx * CHUNK_SIZE + lx;
        const wz = cz * CHUNK_SIZE + lz;
        const h = getHeight(wx, wz);

        for (let wy = Math.max(1, h - 3); wy <= h + 4; wy++) {
          const bType = getBlockAt(wx, wy, wz);
          if (!bType) continue;

          const exposed =
            !getBlockAt(wx + 1, wy, wz) ||
            !getBlockAt(wx - 1, wy, wz) ||
            !getBlockAt(wx, wy + 1, wz) ||
            !getBlockAt(wx, wy - 1, wz) ||
            !getBlockAt(wx, wy, wz + 1) ||
            !getBlockAt(wx, wy, wz - 1);

          if (!exposed) continue;

          const mesh = new THREE.Mesh(boxGeo, window.GameTextures.mats[bType]);
          mesh.position.set(wx, wy, wz);
          mesh.userData = { wx, wy, wz, bType };
          group.add(mesh);
        }
      }
    }

    scene.add(group);
    chunks.set(cKey, group);
  }

  function rebuildChunk(cx, cz) {
    const cKey = `${cx},${cz}`;
    if (chunks.has(cKey)) {
      scene.remove(chunks.get(cKey));
      chunks.delete(cKey);
    }
    buildChunk(cx, cz);
  }

  function clearAllChunks() {
    chunks.forEach((grp) => scene.remove(grp));
    chunks.clear();
  }

  function updateAroundPlayer(px, pz) {
    if (isPanoramaMode) return;
    const pcx = Math.floor(px / CHUNK_SIZE);
    const pcz = Math.floor(pz / CHUNK_SIZE);
    const needed = new Set();

    for (let dx = -renderDistance; dx <= renderDistance; dx++) {
      for (let dz = -renderDistance; dz <= renderDistance; dz++) {
        if (dx * dx + dz * dz <= renderDistance * renderDistance + 1) {
          const cx = pcx + dx;
          const cz = pcz + dz;
          const k = `${cx},${cz}`;
          needed.add(k);
          if (!chunks.has(k)) buildChunk(cx, cz);
        }
      }
    }

    chunks.forEach((grp, k) => {
      if (!needed.has(k)) {
        scene.remove(grp);
        chunks.delete(k);
      }
    });
  }

  function buildPanorama() {
    isPanoramaMode = true;
    clearAllChunks();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const panoGroup = new THREE.Group();
    for (let x = -12; x <= 12; x++) {
      for (let z = -12; z <= 12; z++) {
        const h = getHeight(x, z);
        const mesh = new THREE.Mesh(boxGeo, window.GameTextures.mats.grass);
        mesh.position.set(x, h - 6, z);
        panoGroup.add(mesh);
      }
    }
    scene.add(panoGroup);
    chunks.set('panorama', panoGroup);
  }

  function startPlayableWorld(seedStr, savedMap) {
    isPanoramaMode = false;
    clearAllChunks();
    modifiedBlocks.clear();
    setSeed(seedStr);
    if (savedMap) {
      Object.entries(savedMap).forEach(([k, v]) => modifiedBlocks.set(k, v));
    }
    updateAroundPlayer(0, 0);
  }

  function exportSaveData() {
    const obj = {};
    modifiedBlocks.forEach((v, k) => {
      obj[k] = v;
    });
    return { seed: worldSeed, blocks: obj };
  }

  return {
    init,
    setRenderDistance,
    updateAroundPlayer,
    startPlayableWorld,
    buildPanorama,
    getBlockAt,
    setBlockAt,
    getHeight,
    exportSaveData,
    getChunkGroups: () => Array.from(chunks.values())
  };
})();
