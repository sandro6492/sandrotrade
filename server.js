const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.use(express.static('public'));

let lobbies = {}; // { lobbyName: { users: { socketId: nickname }, messages: [] } }

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('joinLobby', (data) => {
    const { lobbyName, nickname } = data;
    if (!lobbies[lobbyName]) {
      lobbies[lobbyName] = { users: {}, messages: [] };
    }
    const lobby = lobbies[lobbyName];
    if (Object.values(lobby.users).includes(nickname)) {
      socket.emit('error', 'Nickname already taken in this lobby');
      return;
    }
    // Leave previous lobby if any
    if (socket.lobby) {
      leaveLobby(socket);
    }
    socket.lobby = lobbyName;
    socket.nickname = nickname;
    lobby.users[socket.id] = nickname;
    socket.join(lobbyName);
    io.to(lobbyName).emit('userJoined', nickname);
    socket.emit('joinedLobby', { lobbyName, messages: lobby.messages });
    updateLobbyList();
  });

  socket.on('createLobby', (lobbyName) => {
    if (!lobbies[lobbyName]) {
      lobbies[lobbyName] = { users: {}, messages: [] };
      updateLobbyList();
      socket.emit('lobbyCreated', lobbyName);
    } else {
      socket.emit('error', 'Lobby already exists');
    }
  });

  socket.on('sendMessage', (message) => {
    if (socket.lobby && socket.nickname) {
      const lobby = lobbies[socket.lobby];
      const msg = { nickname: socket.nickname, message, timestamp: new Date() };
      lobby.messages.push(msg);
      io.to(socket.lobby).emit('newMessage', msg);
    }
  });

  socket.on('leaveLobby', () => {
    leaveLobby(socket);
    updateLobbyList();
  });

  socket.on('disconnect', () => {
    leaveLobby(socket);
    updateLobbyList();
  });

  function leaveLobby(sock) {
    if (sock.lobby) {
      const lobby = lobbies[sock.lobby];
      delete lobby.users[sock.id];
      io.to(sock.lobby).emit('userLeft', sock.nickname);
      if (Object.keys(lobby.users).length === 0) {
        delete lobbies[sock.lobby];
      }
      sock.leave(sock.lobby);
      sock.lobby = null;
      sock.nickname = null;
    }
  }

  function updateLobbyList() {
    const lobbyList = Object.keys(lobbies).map(name => ({
      name,
      userCount: Object.keys(lobbies[name].users).length
    }));
    io.emit('lobbyList', lobbyList);
  }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});