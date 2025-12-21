const socket = io();

const lobbySection = document.getElementById('lobbySection');
const chatSection = document.getElementById('chatSection');
const lobbyList = document.getElementById('lobbyList');
const newLobbyName = document.getElementById('newLobbyName');
const createLobbyBtn = document.getElementById('createLobbyBtn');
const nicknameSection = document.getElementById('nicknameSection');
const nicknameInput = document.getElementById('nicknameInput');
const joinBtn = document.getElementById('joinBtn');
const chatContainer = document.getElementById('chatContainer');
const messages = document.getElementById('messages');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const leaveBtn = document.getElementById('leaveBtn');
const currentLobby = document.getElementById('currentLobby');

let currentLobbyName = null;

socket.on('lobbyList', (lobbies) => {
  lobbyList.innerHTML = '';
  lobbies.forEach(lobby => {
    const li = document.createElement('li');
    li.textContent = `${lobby.name} (${lobby.userCount} aktiv)`;
    li.onclick = () => selectLobby(lobby.name);
    lobbyList.appendChild(li);
  });
});

createLobbyBtn.onclick = () => {
  const name = newLobbyName.value.trim();
  if (name) {
    socket.emit('createLobby', name);
    newLobbyName.value = '';
  }
};

socket.on('lobbyCreated', (name) => {
  selectLobby(name);
});

socket.on('error', (msg) => {
  alert(msg);
});

function selectLobby(name) {
  currentLobbyName = name;
  currentLobby.textContent = `Lobby: ${name}`;
  lobbySection.style.display = 'none';
  chatSection.style.display = 'block';
  nicknameSection.style.display = 'block';
  chatContainer.style.display = 'none';
}

joinBtn.onclick = () => {
  const nickname = nicknameInput.value.trim();
  if (nickname) {
    socket.emit('joinLobby', { lobbyName: currentLobbyName, nickname });
  }
};

leaveBtn.onclick = () => {
  socket.emit('leaveLobby');
  resetToLobby();
};

socket.on('joinedLobby', (data) => {
  nicknameSection.style.display = 'none';
  chatContainer.style.display = 'block';
  messages.innerHTML = '';
  data.messages.forEach(displayMessage);
});

socket.on('newMessage', displayMessage);

socket.on('userJoined', (nickname) => {
  const msg = { nickname: 'System', message: `${nickname} ist beigetreten.` };
  displayMessage(msg);
});

socket.on('userLeft', (nickname) => {
  const msg = { nickname: 'System', message: `${nickname} hat verlassen.` };
  displayMessage(msg);
});

function displayMessage(msg) {
  const div = document.createElement('div');
  div.className = 'message ' + (msg.nickname === socket.nickname ? 'own' : 'other');
  div.innerHTML = `<strong>${msg.nickname}:</strong> ${msg.message}`;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

sendBtn.onclick = () => {
  const message = messageInput.value.trim();
  if (message) {
    socket.emit('sendMessage', message);
    messageInput.value = '';
  }
};

function resetToLobby() {
  chatSection.style.display = 'none';
  lobbySection.style.display = 'block';
  nicknameSection.style.display = 'none';
  chatContainer.style.display = 'none';
  currentLobbyName = null;
  messages.innerHTML = '';
  nicknameInput.value = '';
  messageInput.value = '';
}

messageInput.onkeypress = (e) => {
  if (e.key === 'Enter') sendBtn.click();
};