// Chạy: node --test   (không cần cài gì)
// Máy tính mở link dlink thì sang web shop.honganh.vn, đúng trang; điện thoại và máy tính bảng ở lại trang "Mở ứng dụng".
const test = require("node:test");
const assert = require("node:assert/strict");
const { WEB_URL, shouldGoToWeb, webAddress } = require("./desktop-redirect.js");

const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15";
const LINUX = "Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1";
const IPAD = "Mozilla/5.0 (iPad; CPU OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1";
const ANDROID_PHONE = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const ANDROID_TABLET = "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

test("địa chỉ web là shop.honganh.vn", () => {
  assert.equal(WEB_URL, "https://shop.honganh.vn");
});

test("máy tính (Windows, Mac, Linux) sang web", () => {
  for (const ua of [WINDOWS, MAC, LINUX]) assert.equal(shouldGoToWeb(ua, 0, "/product"), true, ua);
});

test("màn hình cảm ứng của Windows vẫn là máy tính", () => {
  assert.equal(shouldGoToWeb(WINDOWS, 10, "/product"), true);
});

test("điện thoại và máy tính bảng ở lại trang Mở ứng dụng", () => {
  for (const ua of [IPHONE, IPAD, ANDROID_PHONE, ANDROID_TABLET]) assert.equal(shouldGoToWeb(ua, 5, "/product"), false, ua);
});

test("iPad ở chế độ máy tính (UA là Macintosh, có cảm ứng) ở lại; Mac thường không có cảm ứng", () => {
  assert.equal(shouldGoToWeb(MAC, 5, "/product"), false);
  assert.equal(shouldGoToWeb(MAC, 1, "/product"), true);
  assert.equal(shouldGoToWeb(MAC, undefined, "/product"), true);
});

test("địa chỉ gốc (link của trang Đăng ký trên web, mã QR) không chuyển", () => {
  assert.equal(shouldGoToWeb(WINDOWS, 0, "/"), false);
  assert.equal(shouldGoToWeb(MAC, 0, "/"), false);
});

test("chỉ địa chỉ gốc được giữ lại, không phải mọi địa chỉ bắt đầu bằng dấu gạch", () => {
  assert.equal(shouldGoToWeb(WINDOWS, 0, "/products"), true);
  assert.equal(shouldGoToWeb(WINDOWS, 0, "/index.html"), true);
});

test("không đoán được người dùng thì ở lại (không có UA)", () => {
  assert.equal(shouldGoToWeb("", 0, "/product"), false);
  assert.equal(shouldGoToWeb(undefined, 0, "/product"), false);
});

test("địa chỉ web giữ đường dẫn, query và hash", () => {
  assert.equal(webAddress({ pathname: "/product", search: "?id=7&thumbnail=a", hash: "" }), "https://shop.honganh.vn/product?id=7&thumbnail=a");
  assert.equal(webAddress({ pathname: "/products", search: "?product_ids=1,2", hash: "#top" }), "https://shop.honganh.vn/products?product_ids=1,2#top");
  assert.equal(webAddress({ pathname: "/cart", search: "", hash: "" }), "https://shop.honganh.vn/cart");
});

test("địa chỉ web không bao giờ đổi máy chủ, kể cả khi đường dẫn có dạng lạ", () => {
  const host = (location) => new URL(webAddress(location)).host;
  assert.equal(host({ pathname: "//evil.test/x", search: "", hash: "" }), "shop.honganh.vn");
  assert.equal(host({ pathname: "/\\evil.test", search: "", hash: "" }), "shop.honganh.vn");
  assert.equal(host({ pathname: "@evil.test", search: "", hash: "" }), "shop.honganh.vn");
});

// Chạy file như trình duyệt chạy: với một cửa sổ giả, xem có gọi location.replace không.
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(`${__dirname}/desktop-redirect.js`, "utf8");

function openIn(userAgent, maxTouchPoints, location) {
  const replaced = [];
  const window = { navigator: { userAgent, maxTouchPoints }, location: { ...location, replace: (url) => replaced.push(url) } };
  vm.runInNewContext(source, { window });
  return replaced;
}

test("trong trình duyệt máy tính: gọi location.replace một lần, tới đúng trang ở web", () => {
  assert.deepEqual(openIn(WINDOWS, 0, { pathname: "/product", search: "?id=7", hash: "" }), ["https://shop.honganh.vn/product?id=7"]);
});

test("trong trình duyệt điện thoại, iPad, hay ở địa chỉ gốc: không chuyển", () => {
  assert.deepEqual(openIn(IPHONE, 5, { pathname: "/product", search: "?id=7", hash: "" }), []);
  assert.deepEqual(openIn(MAC, 5, { pathname: "/product", search: "?id=7", hash: "" }), []);
  assert.deepEqual(openIn(WINDOWS, 0, { pathname: "/", search: "?utm_source=seller_web", hash: "" }), []);
});

// Cả hai trang dlink phải nạp script này đầu <head>, trước desktop-antd.js (trang máy tính cũ với mã QR).
for (const file of ["index.html", "_worker.js"]) {
  test(`${file} nạp desktop-redirect.js trong <head>, trước desktop-antd.js`, () => {
    const text = fs.readFileSync(`${__dirname}/${file}`, "utf8");
    const redirect = text.indexOf('<script src="/desktop-redirect.js"></script>');
    assert.notEqual(redirect, -1, "thiếu thẻ script");
    assert.ok(redirect < text.indexOf('<script src="/assets/js/desktop-antd.js"></script>'), "phải nằm trước desktop-antd.js");
    assert.ok(redirect < text.indexOf("</head>"), "phải nằm trong <head>");
  });
}

test("_worker.js không chuyển hướng bằng HTTP theo User-Agent (bot không chạy JS, phải nhận trang có thẻ og:)", () => {
  const text = fs.readFileSync(`${__dirname}/_worker.js`, "utf8");
  assert.doesNotMatch(text, /Response\.redirect|status:\s*30[1278]|user-agent/i);
});
