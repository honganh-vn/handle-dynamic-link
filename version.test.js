// Chạy: node --test
// version nằm ở package.json; index.html và _worker.js chỉ giữ placeholder, CI điền lúc deploy.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { version } = require("./package.json");
const { FILES, PLACEHOLDER, injectVersion } = require("./scripts/inject-version.js");

test("package.json có version dạng X.Y.Z", () => {
  assert.match(version, /^\d+\.\d+\.\d+$/);
});

for (const name of FILES) {
  test(`${name} giữ placeholder, không ghi cứng version`, () => {
    const found = fs.readFileSync(path.join(__dirname, name), "utf8").match(/<version>[^<]*<\/version>/g);
    assert.deepEqual(found, [`<version>v${PLACEHOLDER}</version>`]);
  });
}

test("injectVersion thay placeholder bằng version", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "inject-"));
  for (const name of FILES) fs.copyFileSync(path.join(__dirname, name), path.join(dir, name));
  injectVersion(dir, "9.8.7");
  for (const name of FILES) {
    assert.match(fs.readFileSync(path.join(dir, name), "utf8"), /<version>v9\.8\.7<\/version>/);
  }
});

// tag-release.sh --dry-run trên một repo git tạm
function tagFor(ver) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tag-"));
  const git = (...a) => execFileSync("git", a, { cwd: dir, encoding: "utf8" });
  git("init", "-q");
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ version: ver }));
  git("add", ".");
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "x");
  return execFileSync("bash", [path.join(__dirname, "scripts/tag-release.sh"), "HEAD", "--dry-run"], {
    cwd: dir,
    encoding: "utf8",
  });
}

test("tag-release: 1.2.0 -> v1.2.0", () => assert.match(tagFor("1.2.0"), /^tag=v1\.2\.0$/m));
test("tag-release: bản thử 1.2.0-rc.1 không gắn tag", () => {
  const out = tagFor("1.2.0-rc.1");
  assert.match(out, /no tag/);
  assert.doesNotMatch(out, /^tag=/m);
});
test("tag-release: version sai thì lỗi", () => assert.throws(() => tagFor("1.2")));
