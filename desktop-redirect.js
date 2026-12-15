// Máy tính mở link dlink thì sang web (shop.honganh.vn), đúng trang. Điện thoại và máy tính bảng ở lại trang "Mở ứng dụng".
// Chuyển bằng JavaScript trong trang, KHÔNG bằng HTTP 302 theo User-Agent: bot của Zalo/Messenger/Facebook không chạy JS, nên vẫn
// đọc được thẻ og: (tên và ảnh sản phẩm) của trang này. Nạp đồng bộ đầu <head>, trước mọi script khác.
(function (root) {
  var WEB_URL = "https://shop.honganh.vn";

  // true khi đây là máy tính: không phải iPhone/iPad/iPod/Android, và không phải iPad ở chế độ máy tính
  // (UA là Macintosh nhưng có cảm ứng). Địa chỉ gốc "/" ở lại: đó là link của trang Đăng ký trên web (mã QR), không có trang để sang.
  function shouldGoToWeb(userAgent, maxTouchPoints, pathname) {
    var ua = userAgent || "";
    if (!ua) return false;
    if (pathname === "/") return false;
    if (/iPhone|iPad|iPod|Android/i.test(ua)) return false;
    if (/Macintosh/i.test(ua) && maxTouchPoints > 1) return false;
    return true;
  }

  // Cùng đường dẫn, query và hash ở web. Luôn bắt đầu bằng WEB_URL + "/": đường dẫn lạ không đổi được máy chủ.
  function webAddress(location) {
    var path = String(location.pathname || "/");
    if (path.charAt(0) !== "/") path = "/" + path;
    return WEB_URL + path + (location.search || "") + (location.hash || "");
  }

  var api = { WEB_URL: WEB_URL, shouldGoToWeb: shouldGoToWeb, webAddress: webAddress };

  if (typeof module !== "undefined" && module.exports) module.exports = api; // node --test
  if (root && root.location && root.navigator && shouldGoToWeb(root.navigator.userAgent, root.navigator.maxTouchPoints, root.location.pathname)) {
    root.location.replace(webAddress(root.location));
  }
})(typeof window !== "undefined" ? window : null);
