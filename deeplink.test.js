// Chạy: node --test   (không cần cài gì)
// Điện thoại và máy tính bảng tự thử mở app một lần khi tải trang; lần tự thử không tự sang kho, nút bấm thì có.
const test = require("node:test");
const assert = require("node:assert/strict");
const { initDeepLinker, shouldAutoOpen } = require("./deeplink.js");

const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1";
const IPAD = "Mozilla/5.0 (iPad; CPU OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1";
const ANDROID_PHONE = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const ANDROID_ZALO = "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Zalo/24.1";

test("điện thoại và máy tính bảng tự mở app", () => {
  for (const ua of [IPHONE, IPAD, ANDROID_PHONE, ANDROID_ZALO]) assert.equal(shouldAutoOpen(ua, 5, false), true, ua);
});

test("iPad ở chế độ máy tính (UA là Macintosh nhưng có cảm ứng) tự mở app", () => {
  assert.equal(shouldAutoOpen(MAC, 5, false), true);
});

test("máy tính không tự mở app", () => {
  assert.equal(shouldAutoOpen(WINDOWS, 0, false), false);
  assert.equal(shouldAutoOpen(WINDOWS, 10, false), false);
  assert.equal(shouldAutoOpen(MAC, 0, false), false);
});

test("UA rỗng hoặc thiếu không tự mở app", () => {
  for (const ua of ["", undefined, null]) assert.equal(shouldAutoOpen(ua, 5, false), false, String(ua));
});

test("đã thử trong phiên này thì không tự mở lần hai", () => {
  for (const ua of [IPHONE, ANDROID_PHONE]) assert.equal(shouldAutoOpen(ua, 5, true), false, ua);
});

// Cửa sổ giả đủ cho DeepLinker; hẹn giờ giả để chạy hết 2 giây chờ ngay.
function fakeBrowser(t, userAgent) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const window = {
    location: { pathname: "/product", search: "?id=A_1", href: "https://dlink.honganh.vn/product?id=A_1" },
    navigator: { userAgent },
    addEventListener() {},
    removeEventListener() {},
  };
  const document = { hidden: false, addEventListener() {}, removeEventListener() {} };
  initDeepLinker(window, document);
  return window;
}

test("tự mở không đặt hẹn giờ sang kho: mở scheme rồi để nguyên trang", (t) => {
  const window = fakeBrowser(t, ANDROID_ZALO);
  const events = [];
  new window.DeepLinker({ onFallback: () => events.push("fallback"), onSuccess: () => events.push("success") }).openOnApp({ store: false });
  assert.match(String(window.location), /^cplatform:\/\/shop\.honganh\.vn\/product\?id=A_1&uuid=/);
  const opened = window.location;
  t.mock.timers.tick(5000);
  assert.equal(window.location, opened, "không chuyển trang sau 2 giây");
  assert.deepEqual(events, []);
});

test("bấm nút vẫn sang kho sau 2 giây khi app không mở", (t) => {
  const window = fakeBrowser(t, ANDROID_PHONE);
  const events = [];
  new window.DeepLinker({ onFallback: () => events.push("fallback") }).openOnApp();
  t.mock.timers.tick(2000);
  assert.match(String(window.location), /play\.google\.com\/store\/apps\/details\?id=com\.honganhprod\.sellermobile/);
  assert.deepEqual(events, ["fallback"]);
});

test("bấm nút trên iPhone sang App Store", (t) => {
  const window = fakeBrowser(t, IPHONE);
  new window.DeepLinker({}).openOnApp();
  t.mock.timers.tick(2000);
  assert.match(String(window.location), /apps\.apple\.com/);
});

// Cả hai trang dlink (index.html và HTML dựng trong _worker.js cho link có tên/ảnh sản phẩm) phải tự thử đúng một lần.
for (const file of ["index.html", "_worker.js"]) {
  test(`${file} tự thử mở app một lần, không sang kho; nút bấm giữ nguyên`, () => {
    const text = require("node:fs").readFileSync(`${__dirname}/${file}`, "utf8");
    assert.match(text, /shouldAutoOpen\(navigator\.userAgent, navigator\.maxTouchPoints, tried\)\) linker\.openOnApp\(\{ store: false \}\)/);
    assert.match(text, /sessionStorage\.setItem\(key, "1"\)/);
    assert.match(text, /const handleOpenApp = \(\) => \{\s*linker\.openOnApp\(\);\s*\};/);
    assert.ok(text.indexOf('src="/deeplink.js"') < text.indexOf("shouldAutoOpen("), "deeplink.js phải nạp trước khi gọi shouldAutoOpen");
  });
}
