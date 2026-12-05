import fs from "node:fs/promises";

const required = [
  "public/index.html",
  "public/enhancements.css",
  "public/app-enhancements.js",
  "api/live.js",
  "api/history.js",
  "api/companies.js",
  "public/data/latest-export.json"
];

for (const file of required) {
  await fs.access(file);
}

const enhancements = await fs.readFile("public/app-enhancements.js", "utf8");
for (const requiredText of ["history-chart", "Last 25", "Last 5 years", "/api/history", "RELATIVE MACRO WHEEL"]) {
  if (!enhancements.includes(requiredText)) throw new Error(`Historical charts are missing ${requiredText}`);
}

const snapshot = JSON.parse(await fs.readFile("public/data/latest-export.json", "utf8"));
if (!Array.isArray(snapshot.assets) || snapshot.assets.length === 0) {
  throw new Error("Latest export has no market data rows");
}

const page = await fs.readFile("public/index.html", "utf8");
for (const requiredText of ["data-page=\"countries\"", "data-page=\"country\"", "data-page=\"markets\"", "data-page=\"calendar\"", "data-page=\"companies\"", "data-page=\"company\"", "data-page=\"trading-plan\"", "id=\"plan-chart\"", "id=\"refresh-number\"", "id=\"landing-news-grid\""]) {
  if (!page.includes(requiredText)) throw new Error(`Dashboard UI is missing ${requiredText}`);
}

console.log(`Static dashboard ready with ${snapshot.assets.length} market rows.`);

await fs.mkdir("public/desk", {recursive:true});
await fs.copyFile("node_modules/exceljs/dist/exceljs.min.js","public/desk/exceljs.min.js");
