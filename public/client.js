const socket = io();
const messagesDiv = document.getElementById("messages");
const form = document.getElementById("chat-form");
const input = document.getElementById("msg-input");
const userList = document.getElementById("user-list");
const anonBtn = document.getElementById("toggle-anon");
const anonImg = anonBtn.querySelector("img");
const anonNotice = document.getElementById("anon-notice");


let myUsername = localStorage.getItem("username") || null;
let isAnonymous = false;

if (!myUsername) {
    window.location.href = "index.html";
} else {
    socket.emit("login", myUsername);
}

socket.on("chat-history", (history) => {
    history.forEach(addMessage);
});

socket.on("user-joined", (data) => updateUserList(data.users));
socket.on("user-left", (data) => updateUserList(data.users));

socket.on("chat-message", (msg) => {
    addMessage(msg);
    socket.emit("message-read", msg.id);
});

socket.on("message-updated", (msg) => {
    const msgDiv = document.getElementById(msg.id);
    if (msgDiv) {
        const receipts = msgDiv.querySelector(".read-receipts");
        receipts.textContent = msg.readBy.length > 1 ? "✓✓" : "✓";
    }
});

anonBtn.addEventListener("click", () => {
    socket.emit("toggle-anonymous");
});

socket.on("anonymous-status", (status) => {
    isAnonymous = status;

    anonBtn.appendChild(anonImg);

    anonImg.style.filter = isAnonymous ? "invert(1)" : "invert(0)";
    anonNotice.style.display = isAnonymous ? "block" : "none";
});

form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    socket.emit("chat-message", text);
    input.value = "";
});

function addMessage(msg) {
    const div = document.createElement("div");
    div.classList.add("message");

    const myDisplayName = isAnonymous ? "Anonymous" : myUsername;
    if (msg.user === myDisplayName) div.classList.add("mine");
    else div.classList.add("other");

    div.id = msg.id;

    const bubble = document.createElement("div");
    bubble.classList.add("message-bubble");
    bubble.innerHTML = `
      <div><strong>${msg.user}</strong>: ${msg.text}</div>
      <div class="message-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
      <div class="read-receipts">${msg.readBy.length > 1 ? "✓✓" : "✓"}</div>
    `;

    div.appendChild(bubble);
    messagesDiv.appendChild(div);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function updateUserList(users) {
    userList.innerHTML = "";
    users.forEach((u) => {
        const li = document.createElement("li");
        li.textContent = u;
        userList.appendChild(li);
    });
}


