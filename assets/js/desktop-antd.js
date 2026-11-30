// Giao diện desktop/iPad dựng bằng Ant Design (React + antd bản UMD, tự host trong /assets/vendor).
// Điện thoại: không tải gì, giữ nguyên trang gốc và KHÔNG hiện QR.
(function () {
  var ua = navigator.userAgent;
  var isTablet =
    /iPad|Tablet/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) || // iPadOS giả danh Mac
    (/Android/i.test(ua) && !/Mobile/i.test(ua));
  var isPhone = !isTablet && /iPhone|iPod|Android|Mobile/i.test(ua);
  if (isPhone) return;

  var root = document.documentElement;
  // Màn hình hẹp (điện thoại, hoặc cửa sổ trình duyệt bị thu nhỏ) -> không hiện QR
  var narrow = window.matchMedia("(max-width: 575px)");
  var started = false, rendered = false;

  var base = "/assets/vendor/";
  var files = ["react.min.js", "react-dom.min.js", "dayjs.min.js", "antd.min.js"];

  function load(i, done, fail) {
    if (i >= files.length) return done();
    var s = document.createElement("script");
    s.src = base + files[i];
    s.onload = function () { load(i + 1, done, fail); };
    s.onerror = fail;
    document.head.appendChild(s);
  }

  function fallback() {
    root.classList.remove("antd-loading"); // lỗi tải -> hiện lại trang gốc
  }

  function whenReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  function render() {
    var React = window.React, antd = window.antd;
    var h = React.createElement;
    var ConfigProvider = antd.ConfigProvider, Card = antd.Card, Button = antd.Button,
      QRCode = antd.QRCode, Typography = antd.Typography, Tag = antd.Tag,
      Divider = antd.Divider, Grid = antd.Grid;

    var BRAND = "#0c374b";
    var LOGO = "/assets/images/logo-honganh-new.png";

    function openApp() {
      if (typeof handleOpenApp === "function") handleOpenApp();
    }

    function Left() {
      return h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 20, textAlign: "center" } },
        h("img", { src: LOGO, alt: "Hồng Anh B2B", style: { width: 96, height: 96, padding: 16, boxSizing: "border-box", borderRadius: 28, background: "#fff", boxShadow: "0 12px 30px -8px rgba(12,55,75,.3)" } }),
        h("div", null,
          h(Typography.Title, { level: 2, style: { margin: 0, color: BRAND } }, "Hồng Anh B2B"),
          h(Typography.Text, { type: "secondary" }, "Nền tảng đặt hàng dành cho đại lý")),
        h(Button, { type: "primary", size: "large", onClick: openApp, style: { height: 52, padding: "0 36px", fontSize: 18, fontWeight: 600, borderRadius: 14, boxShadow: "0 12px 24px -10px rgba(12,55,75,.6)" } }, "Mở ứng dụng  →"),
        h(Tag, { bordered: false, style: { margin: 0 } }, "v1.1.76"));
    }

    function Right() {
      return h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 16, textAlign: "center" } },
        h("div", { style: { padding: 14, background: "#fff", border: "1px solid #e8eef1", borderRadius: 20, boxShadow: "0 10px 30px -12px rgba(12,55,75,.25)" } },
          h(QRCode, { value: window.location.href, size: 200, errorLevel: "H", icon: LOGO, iconSize: 44, color: BRAND, bordered: false })),
        h("div", null,
          h(Typography.Text, { strong: true, style: { fontSize: 16, color: BRAND, display: "block" } }, "Quét mã bằng điện thoại"),
          h(Typography.Text, { type: "secondary" }, "Dùng camera để mở ứng dụng")));
    }

    // Đường nét đứt dọc, chữ "hoặc" ở giữa
    function VDivider() {
      var line = { flex: 1, borderLeft: "1px dashed #cfd9de" };
      return h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", alignSelf: "stretch", padding: "0 28px" } },
        h("div", { style: line }),
        h("span", { style: { padding: "10px 0", color: "#8a9aa3", fontSize: 13, textTransform: "uppercase", letterSpacing: 1 } }, "hoặc"),
        h("div", { style: line }));
    }

    function App() {
      var screens = Grid.useBreakpoint();
      var wide = !!screens.md;
      return h("div", { style: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, boxSizing: "border-box",
        background: "radial-gradient(900px 500px at 8% 0%, rgba(163,230,53,.18), transparent 60%), radial-gradient(900px 600px at 100% 100%, rgba(12,55,75,.14), transparent 60%), #f5f8f9" } },
        h(Card, { variant: "borderless", style: { width: "100%", maxWidth: 860, borderRadius: 28, boxShadow: "0 30px 80px -20px rgba(12,55,75,.28)" }, styles: { body: { padding: wide ? "56px 48px" : "40px 24px" } } },
          wide
            ? h("div", { style: { display: "flex", alignItems: "center" } },
                h("div", { style: { flex: 1 } }, h(Left)),
                h(VDivider),
                h("div", { style: { flex: 1 } }, h(Right)))
            : h("div", null,
                h(Left),
                h(Divider, { dashed: true, style: { margin: "32px 0", color: "#8a9aa3", fontSize: 13, textTransform: "uppercase" } }, "hoặc"),
                h(Right))));
    }

    var mount = document.createElement("div");
    mount.id = "desktop-root";
    document.body.appendChild(mount);
    var tree = h(ConfigProvider, { theme: { token: { colorPrimary: BRAND, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" } } }, h(App));
    window.ReactDOM.createRoot(mount).render(tree);
    rendered = true;
    apply();
  }

  function start() {
    started = true;
    root.classList.add("antd-loading"); // ẩn trang gốc trong lúc tải để khỏi nháy
    load(0, function () {
      whenReady(function () {
        try { render(); } catch (e) { console.error(e); fallback(); }
      });
    }, fallback);
  }

  // Quyết định hiện/ẩn theo chiều rộng hiện tại (cũng chạy khi kéo giãn cửa sổ)
  function apply() {
    if (narrow.matches) {
      root.classList.remove("antd-loading", "antd-ready"); // hiện trang gốc, không QR
      return;
    }
    if (rendered) {
      root.classList.remove("antd-loading");
      root.classList.add("antd-ready");
    } else if (!started) {
      start(); // chỉ tải antd khi thật sự cần
    }
  }

  if (narrow.addEventListener) narrow.addEventListener("change", apply);
  else narrow.addListener(apply);
  apply();
})();
