const express = require("express");
const { scrapeDevfolio } = require("../scraper/devfolio");

const router = express.Router();

router.post("/devfolio", async (req, res) => {
  await scrapeDevfolio(2); // change to 10 later
  res.json({ message: "Devfolio scraping completed" });
});

module.exports = router;
