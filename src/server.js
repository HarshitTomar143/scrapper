require("dotenv").config();   // 👈 MUST BE FIRST
console.log("MONGO_URI:", process.env.MONGO_URI ? "FOUND" : "MISSING");

const express = require("express");
const connectDB = require("./db");

const scrapeRoutes = require("./routes/scrape");

const app = express();

connectDB();

app.use(express.json());
app.use("/scrape", scrapeRoutes);

const PORT = 5000;
app.listen(PORT, () =>
  console.log(`🚀 Server running on port ${PORT}`)
);
