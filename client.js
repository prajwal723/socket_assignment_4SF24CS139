const io = require("socket.io-client");

const socket = io("http://localhost:5000");

socket.on("connect", () => {
  console.log("Connected");

  socket.emit("join_user_room", "u1");
});

socket.on("fraud_alert", (data) => {
  console.log("ALERT");
  console.log(data);
});
