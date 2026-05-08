# 📄 Texify — AI-Powered LaTeX Document Generator 🤖

[![Status](https://img.shields.io/badge/Status-Beta-orange)](https://github.com/minhkaiyo/latex-ai-generator)
[![Tech Stack](https://img.shields.io/badge/Stack-Node.js%20%7C%20Express%20%7C%20OpenAI-blue)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-ISC-green)](https://opensource.org/licenses/ISC)

**Texify** là một công cụ mạnh mẽ giúp đơn giản hóa việc soạn thảo tài liệu học thuật. Với sức mạnh của AI, Texify tự động chuyển đổi các yêu cầu văn bản và hình ảnh của bạn thành mã nguồn LaTeX chuẩn và biên dịch trực tiếp sang file PDF chất lượng cao.

---

## ✨ Tính năng nổi bật

- **🧠 Smart LaTeX Generation**: Chỉ cần nhập mô tả hoặc tải lên tài liệu mẫu, AI sẽ tự động sinh mã LaTeX tối ưu cho báo cáo, tiểu luận, hoặc bài tập lớn.
- **🖼️ Image-to-LaTeX**: Hỗ trợ nhận diện cấu trúc từ hình ảnh để chuyển đổi sang bảng biểu hoặc công thức toán học.
- **⚡ Real-time PDF Preview**: Xem trước kết quả PDF ngay lập tức sau khi sinh mã.
- **🛠 Self-healing Compiler**: Tự động sửa các lỗi cú pháp LaTeX phổ biến trong quá trình biên dịch (pdflatex).
- **📂 Project Templates**: Cung cấp các mẫu tài liệu chuẩn của Bách Khoa Hà Nội (HUST).

---

## 🛠 Tech Stack

- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Node.js, Express.js
- **AI Engine**: OpenAI API (GPT-4o) / Custom AI Services
- **Document Processing**: `pdflatex` (TeX Live), `multer` for file handling
- **Styling**: Font Awesome & Google Fonts

---

## 🚀 Khởi chạy Local

### Yêu cầu
- Node.js & npm
- Đã cài đặt TeX Live (hoặc MikTeX) để có lệnh `pdflatex` trong hệ thống.

### Các bước thực hiện
```powershell
# 1. Clone repository
git clone https://github.com/minhkaiyo/latex-ai-generator.git

# 2. Cài đặt dependencies
npm install

# 3. Cấu hình môi trường
# Tạo file .env và thêm OPENAI_API_KEY=your_key_here

# 4. Chạy server
npm start
```

Sau đó truy cập `http://localhost:3000` trên trình duyệt.

---

**Developed by Pham Van Minh - Hanoi University of Science and Technology.**
