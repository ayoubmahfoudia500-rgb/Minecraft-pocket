window.GameMultiplayer = (function () {
  const MAX_PLAYERS = 8;
  let peer = null;
  let connections = [];
  let hostConn = null;
  let isHost = false;
  let remotePlayers = new Map();
  let scene = null;

  function init(threeScene) {
    scene = threeScene;
  }

  function updateCountUI() {
    const count = 1 + remotePlayers.size;
    const st = document.getElementById('roomStatusText');
    if (st) st.textContent = `الحالة: متصل (اللاعبون: ${count}/${MAX_PLAYERS})`;
    const hudC = document.getElementById('hudPlayersCount');
    if (hudC) hudC.textContent = `اللاعبون: ${count}/${MAX_PLAYERS}`;
  }

  function createRoom(playerName, skinIdx, onReady) {
    if (peer) peer.destroy();
    isHost = true;
    connections = [];
    peer = new Peer();

    peer.on('open', (id) => {
      updateCountUI();
      if (onReady) onReady(id);
    });

    peer.on('connection', (conn) => {
      if (connections.length + 1 >= MAX_PLAYERS) {
        conn.close();
        return;
      }
      connections.push(conn);
      setupConn(conn, playerName, skinIdx);
    });
  }

  function joinRoom(roomId, playerName, skinIdx, onConnected) {
    if (peer) peer.destroy();
    isHost = false;
    peer = new Peer();

    peer.on('open', () => {
      hostConn = peer.connect(roomId);
      hostConn.on('open', () => {
        setupConn(hostConn, playerName, skinIdx);
        if (onConnected) onConnected();
      });
    });
  }

  function setupConn(conn, myName, mySkin) {
    conn.send({ type: 'hello', name: myName, skin: mySkin });

    conn.on('data', (data) => {
      if (data.type === 'hello') {
        spawnRemotePlayer(conn.peer, data.name, data.skin);
        updateCountUI();
      } else if (data.type === 'move') {
        updateRemotePlayer(conn.peer, data);
        if (isHost) {
          connections.forEach((c) => {
            if (c.peer !== conn.peer && c.open) c.send({ ...data, id: conn.peer });
          });
        }
      } else if (data.type === 'block') {
        window.GameWorld.setBlockAt(data.x, data.y, data.z, data.bType);
      }
    });

    conn.on('close', () => {
      removeRemotePlayer(conn.peer);
      connections = connections.filter((c) => c.peer !== conn.peer);
      updateCountUI();
    });
  }

  function spawnRemotePlayer(id, name, skinIdx) {
    if (remotePlayers.has(id) || !scene) return;
    const mesh = window.GameSkins.buildCharacterMesh(skinIdx || 0, name || 'Player');
    scene.add(mesh);
    remotePlayers.set(id, mesh);
  }

  function updateRemotePlayer(id, data) {
    const targetId = data.id || id;
    if (!remotePlayers.has(targetId)) {
      spawnRemotePlayer(targetId, data.name || 'Player', data.skin || 0);
    }
    const mesh = remotePlayers.get(targetId);
    if (mesh) {
      mesh.position.set(data.x, data.y, data.z);
      mesh.rotation.y = data.yaw + Math.PI;
    }
  }

  function removeRemotePlayer(id) {
    if (remotePlayers.has(id)) {
      scene.remove(remotePlayers.get(id));
      remotePlayers.delete(id);
    }
  }

  function sendPosition(x, y, z, yaw) {
    const payload = { type: 'move', x, y, z, yaw };
    if (isHost) {
      connections.forEach((c) => { if (c.open) c.send(payload); });
    } else if (hostConn && hostConn.open) {
      hostConn.send(payload);
    }
  }

  function broadcastBlock(x, y, z, bType) {
    const payload = { type: 'block', x, y, z, bType };
    if (isHost) {
      connections.forEach((c) => { if (c.open) c.send(payload); });
    } else if (hostConn && hostConn.open) {
      hostConn.send(payload);
    }
  }

  return {
    init,
    createRoom,
    joinRoom,
    sendPosition,
    broadcastBlock
  };
})();
