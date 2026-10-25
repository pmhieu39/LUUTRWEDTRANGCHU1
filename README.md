# 💎 KNOWLEDGE HUB — Thư Viện Tài Liệu Học Tập Liquid Glass Premium

Chào mừng bạn đến với **KNOWLEDGE HUB** ("Your Knowledge, One Place.") — nền tảng tập trung toàn bộ đường link dẫn đến các website học tập, kho tài liệu đại cương, chuyên ngành, bài giảng, đề thi và công cụ nghiên cứu với giao diện **Liquid Glass** hiện đại.

Điểm đặc biệt nhất của dự án: **Kiến trúc tách biệt hoàn toàn Dữ liệu (JSON) và Giao diện (React + TypeScript)**. Bạn **TUYỆT ĐỐI KHÔNG CẦN sửa bất kỳ dòng code HTML, CSS hay React nào** mỗi khi muốn thêm tài liệu hoặc danh mục mới!

---

## 📁 Cấu Trúc Thư Mục Dự Án

```text
knowledge-hub/
├── public/
│   ├── data/
│   │   ├── categories.json    <-- Nơi bạn thêm/sửa/xóa Danh mục
│   │   └── documents.json     <-- Nơi bạn thêm/sửa/xóa Link tài liệu
│   └── images/
├── src/
│   ├── components/
│   │   └── DynamicIcon.tsx    <-- Tự động nhận diện icon hoặc dùng icon mặc định
│   ├── hooks/
│   │   └── useLocalStorage.ts <-- Lưu Yêu thích, Giao diện Sáng/Tối, Lịch sử
│   ├── services/
│   │   └── dataService.ts     <-- Đọc JSON, kiểm tra lỗi, chặn URL độc hại
│   ├── styles/
│   │   └── liquid-glass.css   <-- Hiệu ứng kính mờ đa lớp & giảm chuyển động
│   ├── types/
│   │   └── index.ts           <-- Định nghĩa kiểu dữ liệu TypeScript
│   ├── App.tsx                <-- Giao diện chính Liquid Glass
│   └── main.tsx               <-- Điểm khởi chạy ứng dụng
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy Dự Án (Dành Cho Người Mới)

### Bước 1: Cài đặt Node.js (nếu máy bạn chưa có)
1. Truy cập trang chủ [https://nodejs.org](https://nodejs.org).
2. Tải phiên bản **LTS (Khuyên dùng)** và cài đặt như phần mềm bình thường (nhấn *Next* liên tục đến khi hoàn tất).
3. Kiểm tra bằng cách mở **Terminal** (trên macOS/Linux) hoặc **Command Prompt / PowerShell** (trên Windows) và gõ:
   ```bash
   node -v
   npm -v
   ```
   Nếu hiện ra số phiên bản (ví dụ `v20.x.x`) là bạn đã cài thành công!

### Bước 2: Mở thư mục dự án
Giải nén file `knowledge-hub.zip` (nếu tải về dạng nén), sau đó mở Terminal tại thư mục dự án hoặc mở bằng phần mềm **VS Code** (*File -> Open Folder... -> chọn thư mục `knowledge-hub`*).

### Bước 3: Cài đặt các thư viện cần thiết
Trong cửa sổ Terminal tại thư mục `knowledge-hub`, gõ lệnh sau và nhấn Enter:
```bash
npm install
```
*(Chờ khoảng 15–30 giây để npm tải React, Tailwind CSS, Framer Motion và Lucide Icons).*

### Bước 4: Chạy website trên máy cá nhân
Gõ lệnh:
```bash
npm run dev
```

### Bước 5: Mở địa chỉ localhost trên trình duyệt
Sau khi chạy lệnh trên, Terminal sẽ hiển thị đường dẫn:
- Mở trình duyệt và truy cập: **`http://localhost:5173`**
- Website sẽ hiện ra ngay lập tức với đầy đủ hiệu ứng Liquid Glass!

---

## ➕ Bước 6: Cách Thêm Link Tài Liệu Mới Vào `documents.json` (Không Cần Sửa Code!)

Mỗi khi có link tài liệu, bài giảng hoặc công cụ mới:

1. Mở file **`public/data/documents.json`** bằng Notepad, VS Code hoặc bất kỳ trình soạn thảo văn bản nào.
2. Thêm một khối `{ ... }` mới vào danh sách (ngăn cách với mục trước bằng dấu phẩy `,`).

### Ví dụ mẫu một tài liệu trong `public/data/documents.json`:

```json
[
  {
    "id": "tai-lieu-dai-cuong",
    "title": "Kho tài liệu đại cương",
    "description": "Tổng hợp tài liệu và bài giảng các môn đại cương.",
    "url": "https://ocw.mit.edu",
    "category": "dai-cuong",
    "tags": ["đại cương", "bài giảng", "giáo trình"],
    "icon": "book-open",
    "featured": true,
    "isNew": true,
    "order": 1,
    "addedAt": "2026-10-25"
  },
  {
    "id": "tai-lieu-tu-dong-hoa",
    "title": "Tài liệu ngành Tự động hóa",
    "description": "Nguồn tài liệu tham khảo cho ngành Tự động hóa.",
    "url": "https://control.com/textbook/",
    "category": "chuyen-nganh",
    "tags": ["tự động hóa", "điện", "kỹ thuật"],
    "icon": "cpu",
    "featured": false,
    "isNew": false,
    "order": 2,
    "addedAt": "2026-10-25"
  }
]
```

### Giải thích các trường trong `documents.json`:
- **`id`** *(Bắt buộc, Duy nhất)*: Mã định danh không trùng nhau, viết liền bằng dấu gạch ngang (ví dụ: `"giai-tich-1"`).
- **`title`** *(Bắt buộc)*: Tên hiển thị của tài liệu.
- **`description`**: Mô tả ngắn gọn tài liệu gồm những gì.
- **`url`** *(Bắt buộc)*: Đường dẫn thật bắt đầu bằng `https://` hoặc `http://` (hệ thống tự động chặn các giao thức nguy hiểm như `javascript:`). **Lưu ý:** Bạn chỉ cần thay URL mẫu bằng URL thật của Google Drive, OneDrive, Notion hoặc website học tập của bạn.
- **`category`**: Mã `id` của danh mục khai báo bên file `categories.json`. Nếu bạn gõ nhầm mã danh mục chưa có trong `categories.json`, website vẫn hoạt động an toàn và tự động xếp vào nhóm *"Danh mục tự tạo / Khác"* chứ không bao giờ bị sập!
- **`tags`**: Danh sách các từ khóa đặt trong ngoặc vuông `["từ khóa 1", "từ khóa 2"]`.
- **`icon`**: Tên biểu tượng (`"book-open"`, `"cpu"`, `"code-2"`, `"presentation"`, `"file-check-2"`, `"wrench"`, `"globe"`, `"library"`, `"graduation-cap"`, `"sparkles"`, `"zap"`, `"terminal"`). Nếu viết sai hoặc bỏ trống, website tự dùng icon quyển sách mặc định.
- **`featured`**: Đặt `true` nếu muốn **Ghim lên đầu (Pinned / Nổi bật)**, hoặc `false` nếu là tài liệu bình thường.
- **`isNew`**: Đặt `true` nếu muốn gắn nhãn **"Mới"** lấp lánh trên góc card.
- **`order`**: Số thứ tự ưu tiên hiển thị (số nhỏ đứng trước: `1`, `2`, `3`...).

Sau khi lưu file `documents.json`, bạn chỉ cần nhấn nút **"Làm mới dữ liệu"** trên thanh công cụ của website (hoặc nhấn F5) là tài liệu mới xuất hiện ngay lập tức!

---

## 🗂️ Bước 7: Cách Thêm Danh Mục Mới Vào `categories.json`

1. Mở file **`public/data/categories.json`**.
2. Thêm một object danh mục mới như sau:

```json
{
  "id": "ngoai-ngu",
  "name": "Ngoại ngữ & IELTS",
  "description": "Tài liệu luyện thi TOEIC, IELTS và tiếng Anh chuyên ngành",
  "icon": "globe",
  "color": "cyan",
  "order": 10
}
```
3. Lưu file lại. Các màu sắc (`color`) hỗ trợ hiệu ứng kính cực đẹp: `"blue"`, `"purple"`, `"cyan"`, `"indigo"`, `"emerald"`, `"amber"`, `"rose"`, `"sky"`, `"violet"`.

---

## 🛠️ Bước 8: Cách Kiểm Tra Và Sửa Lỗi Cú Pháp JSON

Khi chỉnh sửa file `.json`, có 3 lỗi phổ biến mà người mới thường gặp:
1. **Thiếu dấu phẩy `,`** giữa hai ngoặc nhọn `}, {`.
2. **Dư dấu phẩy `,`** ở ngay sau phần tử cuối cùng trước dấu đóng ngoặc vuông `]`.
3. **Dùng nháy đơn `'...'`** thay vì nháy kép `"..."` (JSON bắt buộc dùng dấu nháy kép `"`).

💡 **Cơ chế bảo vệ dữ liệu tự động:**
- Website được thiết kế chỉ để **hiển thị, lọc và tìm kiếm tài liệu**; toàn bộ việc thêm, sửa hoặc xóa đường link được quản lý trực tiếp trong 2 file `public/data/documents.json` và `public/data/categories.json`.
- Sau khi sửa và lưu file JSON, bạn chỉ cần nhấn nút **"Làm mới dữ liệu"** ngay trên trang thư viện để nạp lại dữ liệu mới mà không cần khởi động lại website.
- Nếu một tài liệu trong file có lỗi thiếu trường bắt buộc (`id`, `title`, `url`) hoặc trùng `id`, hệ thống sẽ hiển thị cảnh báo chi tiết và bỏ qua mục lỗi đó mà **không làm sập trang web**.

---

## 📦 Bước 9: Cách Build Dự Án Ra Bản Production

Khi muốn đóng gói website để đưa lên mạng internet, bạn chạy lệnh:
```bash
npm run build
```
Lệnh này sẽ kiểm tra toàn bộ kiểu dữ liệu TypeScript và tạo ra thư mục **`dist/`** đã được tối ưu hóa tốc độ tải trang.

---

## 🌐 Bước 10: Cách Triển Khai (Deploy) Website Lên Hosting Tĩnh Miễn Phí

Bạn có thể đưa website lên mạng hoàn toàn miễn phí chỉ trong 2 phút với:
- **Vercel** (`https://vercel.com`): Đăng nhập bằng GitHub -> Chọn *Add New Project* -> Đưa thư mục code lên -> Nhấn *Deploy*.
- **Netlify** (`https://netlify.com`): Kéo thả trực tiếp thư mục `dist/` (sau khi chạy `npm run build`) vào trang Netlify Drop.
- **GitHub Pages / Cloudflare Pages**: Kết nối kho chứa GitHub của bạn, chọn lệnh build là `npm run build` và thư mục đầu ra là `dist`.

---

## 🔄 Bước 11: Cách Cập Nhật Dữ Liệu Khi Website Đã Được Triển Khai Lên Mạng

> **⚠️ LƯU Ý QUAN TRỌNG VỀ CƠ CHẾ HOẠT ĐỘNG:**
> - Khi website đã được đưa lên máy chủ trực tuyến (Vercel, Netlify, GitHub Pages...), việc bạn sửa file `documents.json` trên máy tính cá nhân **sẽ KHÔNG tự động cập nhật lên website trên mạng** nếu bạn chưa tải (upload/push) file mới đó lên máy chủ.
> - Tương tự, các tùy chỉnh cá nhân trên trình duyệt (như Đánh dấu yêu thích, Giao diện Sáng/Tối, Lịch sử mở link) được lưu trong **LocalStorage** của trình duyệt người dùng và không ghi đè ngược vào file JSON gốc trên máy chủ.

**Để cập nhật thêm link mới cho website đã online:**
1. Mở file `public/data/documents.json` trong thư mục dự án của bạn và thêm link mới.
2. Nếu dùng Hosting cho phép cập nhật file tĩnh trực tiếp (như FTP/cPanel/S3/Netlify Drag & Drop): bạn chỉ cần tải đè file `data/documents.json` mới lên thư mục `data/` trên máy chủ **mà không cần chạy lại `npm run build`**. Sau đó nhấn nút **"Làm mới dữ liệu"** trên website để nạp JSON mới nhất.
3. Nếu dùng GitHub kết nối tự động với Vercel/Netlify: chỉ cần `git commit` và `git push` file `public/data/documents.json` lên GitHub, hệ thống sẽ tự động cập nhật website sau 20 giây!
