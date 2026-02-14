const mongoose = require("mongoose");

const HackathonSchema = new mongoose.Schema(
  {
    source: { type: String, enum: ["unstop", "devfolio"], required: true },
    link: { type: String, unique: true, required: true },
    title: { type: String, required: true },
    image_url: { type: String, default: null },
    organizer: { type: String, default: null },
    location: { type: String, default: null },
    mode: { type: String, enum: ["Online", "Offline"], default: null },
    deadline: { type: String, default: null },
    date_range: { type: String, default: null },
    prizes: { type: [String], default: [] },
    eligibility: { type: String, default: null },
    description: { type: String, default: null },
    page: { type: Number, default: 1 },
    scrapedAt: { type: Date, default: Date.now },
    detailsScrapedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Hackathon", HackathonSchema);
