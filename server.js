const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let users = {};
let messages = [];

io.on("connection", (socket) => {
    socket.on("login", (username) => {
        users[socket.id] = { username, anonymous: false };

        console.log(`${username} joined`);
        io.emit("user-joined", { user: username, users: getActiveUsers() });

        socket.emit("chat-history", messages);
    });

    socket.on("chat-message", (msg) => {
        if (!users[socket.id]) return;
        const { username, anonymous } = users[socket.id];
        const displayName = anonymous ? "Anonymous" : username;

        const message = {
            id: Date.now() + "_" + socket.id,
            user: displayName,
            text: msg,
            readBy: [displayName],
        };

        messages.push(message);
        io.emit("chat-message", message);
    });

    socket.on("toggle-anonymous", () => {
        if (users[socket.id]) {
            users[socket.id].anonymous = !users[socket.id].anonymous;
            socket.emit("anonymous-status", users[socket.id].anonymous);
        }
    });

    socket.on("message-read", (messageId) => {
        const user = users[socket.id];
        if (!user) return;
        const displayName = user.anonymous ? "Anonymous" : user.username;

        const message = messages.find((m) => m.id === messageId);
        if (message && !message.readBy.includes(displayName)) {
            message.readBy.push(displayName);
            io.emit("message-updated", message);
        }
    });

    socket.on("disconnect", () => {
        if (!users[socket.id]) return;
        const username = users[socket.id].username;
        console.log(`${username} disconnected`);
        delete users[socket.id];
        io.emit("user-left", { user: username, users: getActiveUsers() });
    });
});

function getActiveUsers() {
    return Object.values(users).map((u) => u.anonymous ? "Anonymous" : u.username);
}

server.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});
