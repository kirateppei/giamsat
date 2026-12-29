# Kiểm thử trang xem (index.html, bang_xu_ly.js)

Chạy trang trong node + jsdom với số liệu GIẢ (data_gen.mjs), mã hoá giống data.json thật. Không cần và không dùng số liệu thật hay mã PIN thật.

    cd tests && npm install jsdom@24
    TZ=Asia/Ho_Chi_Minh node t1.mjs      # t1..t12, ts1..ts3
    TZ=Asia/Ho_Chi_Minh node y/y1.mjs    # qua năm 31/12 → 08/01 (thử thêm TZ=UTC, TZ=America/Los_Angeles)

Mỗi tệp kết thúc bằng process.exit(0). t3 mục 15 cố ý chạy chế độ sửa trên trang tĩnh nên báo lỗi toast; t8 mục 6 báo "Assignment to constant variable" là do chính bài thử, không phải lỗi trang.
