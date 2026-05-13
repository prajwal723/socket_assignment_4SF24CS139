const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());

const db = new sqlite3.Database("database.db");


db.run(`
CREATE TABLE IF NOT EXISTS users(
  user_id TEXT,
  name TEXT
)
`);

db.run(`
CREATE TABLE IF NOT EXISTS transactions(
  txn_id TEXT,
  user_id TEXT,
  amount REAL,
  location TEXT
)
`);


io.on("connection", (socket) => {
  socket.on("join_user_room", (user_id) => {
    socket.join(user_id);
  });
});


app.post("/users", (req, res) => {
  const { user_id, name } = req.body;

  db.run(`INSERT INTO users VALUES (?, ?)`, [user_id, name]);

  res.json({
    message: "User Created",
  });
});


app.post("/transactions", (req, res) => {
  const { txn_id, user_id, amount, location } = req.body;

  db.run(`INSERT INTO transactions VALUES (?, ?, ?, ?)`, [
    txn_id,
    user_id,
    amount,
    location,
  ]);

  let fraud = false;
  let message = "";

  // Fraud check 1
  if (amount > 50000) {
    fraud = true;
    message = "High amount transaction";
  }

  db.get(
    `SELECT location FROM transactions
     WHERE user_id=?
     ORDER BY rowid DESC LIMIT 1 OFFSET 1`,
    [user_id],
    (err, row) => {
      if (row && row.location !== location) {
        fraud = true;
        message = "Location changed";
      }

      // Send alert
      if (fraud) {
        io.to(user_id).emit("fraud_alert", {
          txn_id,
          message,
        });
      }

      res.json({
        fraudDetected: fraud,
      });
    },
  );
});


server.listen(5000, () => {
  console.log("Server Running");
});
