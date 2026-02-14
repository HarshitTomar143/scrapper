const { chromium } = require("playwright");
const Hackathon = require("../models/Hackathon");

/* ---------------- HELPERS ---------------- */

function inferMode(location, text) {
  const t = `${location || ""} ${text || ""}`.toLowerCase();
  if (t.includes("online")) return "Online";
  return location ? "Offline" : null;
}

function parseDeadlineFromCountdown(text, scrapedAt) {
  if (!text) return null;

  const match = text.match(/(\d+)d:(\d+)h:(\d+)m/);
  if (!match) return null;

  const [, d, h, m] = match.map(Number);
  const deadline = new Date(scrapedAt);
  deadline.setDate(deadline.getDate() + d);
  deadline.setHours(deadline.getHours() + h);
  deadline.setMinutes(deadline.getMinutes() + m);

  return deadline;
}

/* ---------------- MAIN SCRAPER ---------------- */

async function scrapeDevfolio(limit = 20) {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  console.log("🚀 Devfolio scrape started");

  await page.goto("https://devfolio.co/hackathons", {
    waitUntil: "networkidle",
  });

  // HARD SCROLL (Devfolio is lazy-loaded)
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(1500);
  }

  /* ---------- STEP 1: GET ALL HACKATHON LINKS ---------- */
  const hackathonLinks = await page.evaluate(() => {
    const anchors = [...document.querySelectorAll("a[href*='.devfolio.co']")];

    const links = anchors
      .map((a) => {
        try {
          const url = new URL(a.href);
          if (
            url.hostname.endsWith(".devfolio.co") &&
            !url.hostname.includes("www")
          ) {
            return url.origin;
          }
        } catch {}
        return null;
      })
      .filter(Boolean);

    return [...new Set(links)];
  });

  console.log(`🔍 Found ${hackathonLinks.length} hackathons total`);

  const finalLinks = hackathonLinks ;

  /* ---------- STEP 2: SCRAPE EACH ---------- */
  for (const baseUrl of finalLinks) {
    console.log("➡️ Scraping:", baseUrl);
    const scrapedAt = new Date();

    /* ---------- OVERVIEW ---------- */
    await page.goto(`${baseUrl}/overview`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);

    const overview = await page.evaluate(() => {
      const title = document.querySelector("h1")?.innerText || null;

      const paragraphs = [...document.querySelectorAll("main p")]
        .map((p) => p.innerText.trim())
        .filter(Boolean);

      const image =
        document.querySelector("img[src*='assets.devfolio.co']")?.src || null;

      return { title, paragraphs, image };
    });

    if (!overview.title) {
      console.log("❌ Skipping invalid page");
      continue;
    }

    /* ---------- PRIZES ---------- */
    await page.goto(`${baseUrl}/prizes`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);

    const prizes = await page.evaluate(() =>
      [...document.querySelectorAll("main p")]
        .map((p) => p.innerText.trim())
        .filter((t) => t.includes("$") || t.includes("₹"))
    );

    /* ---------- PARSE DATA ---------- */
    const description = overview.paragraphs.join("\n");

    const locationIndex = overview.paragraphs.findIndex((p) =>
      p.toLowerCase().includes("happening")
    );
    const location =
      locationIndex !== -1
        ? overview.paragraphs[locationIndex + 1]
        : null;

    const closeIndex = overview.paragraphs.findIndex((p) =>
      p.toLowerCase().includes("close")
    );
    const countdown =
      closeIndex !== -1 ? overview.paragraphs[closeIndex + 1] : null;

    const deadline = parseDeadlineFromCountdown(countdown, scrapedAt);
    const mode = inferMode(location, description);

    /* ---------- SAVE ---------- */
    await Hackathon.findOneAndUpdate(
      { link: baseUrl },
      {
        link: baseUrl,
        title: overview.title,
        image_url: overview.image,
        description,
        location,
        mode,
        prizes,
        deadline,
        source: "devfolio",
        scrapedAt,
        detailsScrapedAt: scrapedAt,
      },
      { upsert: true }
    );

    console.log("✅ Saved:", overview.title);
  }

  await browser.close();
  console.log("🏁 Devfolio scrape finished");
}

module.exports = { scrapeDevfolio };

