import express from "express";
import "dotenv/config";
import { handler } from "./controller/controller.js";
const app = express();
app.use(express.json());
const PORT = process.env.PORT || 5000;
app.post("/", async (req, res) => {
  console.log(req.body);
  res.send(await handler(req));
});

app.get("/", async (req, res) => {
  console.log(req.body);
  res.send(await handler(req));
});

app.listen(PORT, (err) => {
  if (err) console.error(err);
  else console.log("Server running on port 5000");
});
