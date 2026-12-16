// Điền version trong package.json vào chỗ giữ chỗ `v__VERSION__` của index.html và _worker.js.
// CI chạy bước này ngay trước khi deploy; file trong git luôn giữ placeholder.
//   node scripts/inject-version.js
const fs = require("node:fs");
const path = require("node:path");

const FILES = ["index.html", "_worker.js"];
const PLACEHOLDER = "__VERSION__";

function injectVersion(root, version) {
  for (const name of FILES) {
    const file = path.join(root, name);
    const src = fs.readFileSync(file, "utf8");
    if (!src.includes(PLACEHOLDER)) throw new Error(`Không thấy ${PLACEHOLDER} trong ${name}`);
    fs.writeFileSync(file, src.split(PLACEHOLDER).join(version));
  }
}

if (require.main === module) {
  const root = path.join(__dirname, "..");
  const { version } = require(path.join(root, "package.json"));
  injectVersion(root, version);
  console.log(`Đã điền version v${version} vào ${FILES.join(", ")}`);
}

module.exports = { FILES, PLACEHOLDER, injectVersion };
