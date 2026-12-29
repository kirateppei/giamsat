// Bộ dữ liệu giả (đã giải mã) theo lược đồ suy ra từ index.html + bang_xu_ly.js
const nowIso = (offMin = 0) => {
  // giờ VN (+07:00) dạng ISO có offset
  const d = new Date(Date.now() + offMin * 60000 + 7 * 3600000);
  return d.toISOString().slice(0, 19) + "+07:00";
};
const XSS = `<b>&"'</b><img src=x onerror=window.__xss=1>`;
const LONG = "Trạm điện mặt trời áp mái nhà xưởng công ty TNHH một thành viên sản xuất thương mại dịch vụ ".repeat(3);
const sp42 = [...Array(42)].map((_, i) => (i < 3 || i > 38 ? null : Math.round(Math.sin(Math.PI * i / 41) * 80)));
export function full(over = {}) {
  const st = [
    { key: "sungrow|1001", n: "Trạm A", c: "Công ty  Alpha", v: "sungrow", st: "ok", o: 0, is: [], kwp: 100, p: 60, sp: sp42, e: 250, run: 2, exp: 2, m: 5000, days: [400, 380, 0, 410], ym: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9000, 12000], a7: 400, rep: [],
      inv: [{ n: "INV-1", sn: "SN1", kw: 30, e: 120, t: 0, ch: [8, 8, "29/12"], st: "ok", ts: "10:00" }, { n: "INV-2", sn: "SN2", kw: 30, e: 130, t: 80, ch: ["10", "9", "29/12"], st: "fault", ts: "10:00" }] },
    // st ok, o=0 nhưng có lỗi đỏ -> vẫn "Bình thường"?
    { key: "huawei|2002", n: "Trạm B có lỗi đỏ", c: "Công ty Beta", v: "huawei", st: "ok", o: 0, is: [{ lv: "bad", t: "Chuỗi PV3 mất", d: "0 A" }], kwp: 50, p: 20, sp: [5], e: 90, run: 1, exp: 1, m: 2000, days: [100], rep: [], inv: [] },
    // offline
    { key: "deye|3003", n: "Trạm C ngoại tuyến", c: "Công ty Beta", v: "deye", st: "off", o: 2, is: [{ lv: "warn", t: "Ngoại tuyến 3 giờ" }, { lv: "bad", t: "x1" }, { lv: "bad", t: "x2" }, { lv: "bad", t: "x3" }], kwp: 0, p: 15, sp: [], e: 0, run: 0, exp: 3, m: null, days: [], rep: [{}], inv: [{ n: "I", sn: "S", st: "offline", skip: false }, { n: "Đang tháo", sn: "S9", st: "offline", skip: true }] },
    // nodata
    { key: "goodwe|4004", n: "Trạm D chưa có số liệu", c: "", v: "goodwe", st: "nodata", o: 0, kwp: 30, p: null, sp: null, e: null, run: 0, exp: 4, m: 0, rep: [], inv: [] },
    // trạng thái lạ "offline" (giống inverter) và tên/kí tự đặc biệt
    { key: "solis|5005'x", n: XSS + LONG, c: XSS, v: "solis", st: "offline", o: 0, is: [{ lv: 'bad" onmouseover="window.__xss2=1', t: XSS }], kwp: 10, p: -3, sp: [1, 2], e: 5, pu: "<i>11:20</i>", run: 3, exp: 2, m: 30, days: [5, -2], rep: [], inv: [] },
    // st ok nhưng o>0 -> warn
    { key: "sungrow|6006", n: "Trạm F", c: "Công ty Alpha", v: "sungrow", st: "ok", o: 1, is: [], kwp: 20, p: 10, sp: sp42.concat(sp42), e: 40, run: 1, exp: 1, m: 600, days: [20, 22], rep: [], inv: [] },
  ];
  const ev = [
    { key: "deye|3003", s: "Trạm C ngoại tuyến", k: "Ngoại tuyến", t: "07:10 29/12", min: 190, l: 15, lk: 30, a: "", x: "Mất tín hiệu logger" },
    { key: "huawei|2002", s: "Trạm B", k: "Điện áp PV thấp", d: "INV-1", w: 1, t: "06:00", min: 30, l: 5, lk: 12, x: "cảnh báo chuỗi" },
    { key: "sungrow|1001", s: "Trạm A", k: "Lỗi cách điện", d: "INV-2", sn: "SN2", t: "08:00", min: -5, l: 0, lk: 0, a: "Người A", h: XSS },
    { key: "sungrow|1001", s: "Trạm A", k: "Lỗi cách điện", d: "INV-2", sn: "SN2", t: "08:00", min: -5, l: 0, lk: 0, a: "Người A" }, // trùng lặp
  ];
  const item = (ref, o = {}) => ({ ref, key: "sungrow|1001", station: "Trạm A", device: "INV-2", serial: "SN2", title: "Lỗi cách điện", han: "Trong ngày", viec: "Đo cách điện", evidence: "Riso 0.05 MΩ", since: "2026-12-29T08:00:00", vendor: "sungrow", code: "1001", kind: "alarm", block: "chua", ...o });
  const D = {
    v: 1, ts: nowIso(-5), luc: "10:05 29/12", may: "PC-HMT", ten_cong_ty: "HMT <test>", night: 0, hours: "5h–19h", last: "18:40",
    kwp: 210, power: 102, energy: 385, month: 8000, money: 750000, dem: 0, month_label: "12/2026",
    stations: st, events: ev, done: [{ key: "sungrow|1001", s: "Trạm A", k: "Quá nhiệt", t: "07:00", end: "07:30", min: 30 }],
    board: {
      luc: "2026-12-29T10:05:00", so_lieu_luc: null, han: ["Giao ngay trong ngày", "Trong ngày", "24–48 giờ"],
      so_sanh: { luc: "2026-12-29T09:10", moi: 1, phuc_hoi: 2, tai_dien: 0, chi_so: [{ ten: "Bình thường", truoc: 10, nay: 12 }, { ten: "Ngoại tuyến", truoc: 3, nay: 1, bot: 2 }] },
      tom_tat: { binh_thuong: 3, loi: 1, mat_ket_noi: 1, chua_co_so_lieu: 1, tram: 6, inv_chay: 5, inv_cho: 1, inv_ngoai_tuyen: 2, canh_bao_nang: 3 },
      luot_doc: [{ hang: "Sungrow", doc: 2, tong: 3, tu: "10:00", den: "10:04", thieu: ["Trạm X"] }, { hang: "Deye", doc: 1, tong: 1, den: "10:01", thieu: [] }],
      dem_nhanh: [{ hang: "Deye", luc: "2026-12-29T10:00:00", chay: 1, cho: 0, ngoai_tuyen: 1, loi: 0, tong: 2 }],
      blocks: {
        moi_ps: [item("r1", { han: "Giao ngay trong ngày", repeat: 1, count: 3, ngay: 2, loss_kw: 12.6 })],
        moi: [item("r2", { title: XSS, evidence: XSS, children: [{ key: "deye|3003", station: "Trạm C", device: "INV", repeat: 1, count: 2, evidence: "e" }] })],
        chua: [item("r3", { xl: { id: 7, who: "Người B", at: "2026-12-01T08:00", note: "đã reset", until: "2026-12-08T08:00" } })],
        phuc_hoi: [item("r4", { block: "phuc_hoi" })],
        da_xu_ly: [],
      },
      thong_tin: XSS, ghi_chu: ["ghi chú <1>"],
      uu_tien: [{ stt: 1, han: "Ngay", hang: "Sungrow", key: "sungrow|1001", station: "Trạm A", device: "INV-2", serial: "SN2", title: "t", evidence: "ev", de_xuat: "dx", hoan_tat: "ht" },
        { stt: "<b>2</b>", han: "48 giờ", hang: "Deye", key: "deye|3003", station: "C", title: "t2", evidence: "e2", de_xuat: "d2", hoan_tat: "h2" }],
      an_toan: ["Cắt điện trước khi đo"],
    },
    nghiem_thu: [{ dong_luc: "2026-12-28T15:00", vendor: "sungrow", station_code: "1001", station: "Trạm A", serial: "SN2", ma_loi: "E01", bat_dau: "2026-12-27T08:00", cach_xu_ly: "Thay MC4",
      truoc: { luc: "2026-12-27T08:00", kw: 10.25, nhiet: 55, riso: 0.05, nhanh: { "1": 0.1, "2": 8 } }, sau: {}, so_sanh: { truoc: 3.1, sau: null, chenh: null, ngay_truoc: 3, ngay_sau: 1 }, don_vi: "kWh/kWp" },
      { dong_luc: "2026-12-20T15:00", vendor: "deye", station_code: "3003", station: "C", ma_loi: "E02", bat_dau: "2026-12-19T08:00", truoc: null, sau: { kw: 3 }, so_sanh: { truoc: 3.1, sau: 2.9, chenh: -6.5, ngay_truoc: 3, ngay_sau: 2 }, don_vi: "kWh/kWp" }],
    bao_tri: [{ n: "Trạm A", c: "Alpha", w: 2, std: [4, 6], lw: "01/09/2026", g: 1, lg: "01/10/2026", lk: "", pb: 0, q: 1, qd: "05/11/2026", dirty: 1 },
      { n: "Trạm C", c: "Beta", w: 0, lw: "2026-11-30", g: 0 }, { n: "Trạm E", c: "Beta", w: 1, std: [4, 6], lw: "20/12/2026", g: 0 }],
    kho: [{ sn: "K1", loai: "SG50", cua: "A", o: "Kho", tt: "Sửa xong chưa lắp", gc: "" }, { sn: "K2", loai: "SG50", cua: "A", o: "Hãng", tt: "Đang bảo hành" },
      { sn: "K3", loai: "SG50", cua: "A", o: "?", tt: "Hỏng không sửa được" }, { sn: "K4", loai: "X", cua: "B", o: "Trạm B", tt: "Đã sửa, đã lắp" }],
    ton_dong: [{ da: "Trạm A", tb: "INV-2", sn: "SN2", loi: "Cách điện", kn: "Thay", tt: "Đề nghị sửa chữa" }, { da: "Trạm B", tb: "INV", sn: "", loi: "", kn: "", tt: "Được bảo hành" },
      { da: "Trạm C", tb: "INV", tt: "Đã sửa chữa" }, { da: "Trạm D", tb: "INV", tt: "Đã xử lý" }, { da: "Trạm E", tb: "INV", tt: "Đã sửa chữa".normalize("NFD") },
      { da: "Trạm F", tb: "INV", tt: "Chưa sửa được, đã sửa tạm" }],
    truc: { tuan: [{ thu: "T2", d: "29/12", truc: "A", phu: ["B"] }], thang: [], le: [{ thu: "T5", d: "01/01", ten: "Tết Dương lịch" }] },
    he_thong: { may: "PC", dt: "1.9", moi: "1.10", hang: [{ h: "Sungrow", ts: "10:00", phut: 45, n: 3 }] },
  };
  return Object.assign(D, over);
}
