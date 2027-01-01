window.GameTextures = (function () {
  function createBlockTexture(type) {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');

    const palettes = {
      grass_top: ['#559933', '#4d8c2e', '#62ab3c'],
      grass_side: ['#79553a', '#6b4931', '#855f42'],
      dirt: ['#79553a', '#6b4931', '#855f42'],
      stone: ['#7d7d7d', '#6e6e6e', '#8c8c8c'],
      wood: ['#6b5130', '#594225', '#785b36'],
      leaves: ['#3a7a28', '#2f6620', '#458f31'],
      sand: ['#dbd3a0', '#cfc691', '#e3dca9'],
      plank: ['#a2824e', '#917342', '#b08f59']
    };

    const colors = palettes[type] || palettes.dirt;

    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (type === 'grass_side' && y < 4) {
          ctx.fillStyle = palettes.grass_top[(x + y) % 3];
        } else {
          const idx = Math.floor(Math.abs(Math.sin(x * 12.9898 + y * 78.233)) * colors.length);
          ctx.fillStyle = colors[idx];
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  const mats = {
    grass: [
      new THREE.MeshLambertMaterial({ map: createBlockTexture('grass_side') }),
      new THREE.MeshLambertMaterial({ map: createBlockTexture('grass_side') }),
      new THREE.MeshLambertMaterial({ map: createBlockTexture('grass_top') }),
      new THREE.MeshLambertMaterial({ map: createBlockTexture('dirt') }),
      new THREE.MeshLambertMaterial({ map: createBlockTexture('grass_side') }),
      new THREE.MeshLambertMaterial({ map: createBlockTexture('grass_side') })
    ],
    dirt: new THREE.MeshLambertMaterial({ map: createBlockTexture('dirt') }),
    stone: new THREE.MeshLambertMaterial({ map: createBlockTexture('stone') }),
    wood: new THREE.MeshLambertMaterial({ map: createBlockTexture('wood') }),
    leaves: new THREE.MeshLambertMaterial({ map: createBlockTexture('leaves') }),
    sand: new THREE.MeshLambertMaterial({ map: createBlockTexture('sand') }),
    plank: new THREE.MeshLambertMaterial({ map: createBlockTexture('plank') })
  };

  return { mats };
})();
