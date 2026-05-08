require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const { generateLatex, fixLatexError } = require('./services/aiService');
const { compilePdf } = require('./services/latexService');

const app = express();
const PORT = process.env.PORT || 3000;

// Config middlewares
app.use(cors());
app.use(express.json());
// Phục vụ các file tĩnh (HTML, CSS, JS frontend hiện tại)
app.use(express.static(__dirname));
app.use('/output', express.static(path.join(__dirname, 'temp')));

// Đảm bảo thư mục uploads và temp tồn tại
if (!fs.existsSync(path.join(__dirname, 'uploads'))) fs.mkdirSync(path.join(__dirname, 'uploads'));
if (!fs.existsSync(path.join(__dirname, 'temp'))) fs.mkdirSync(path.join(__dirname, 'temp'));

// Multer cho upload files — lưu giữ tên gốc
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, 'uploads'));
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '_' + file.originalname);
    }
});
const upload = multer({ storage: storage });

app.post('/api/generate', upload.array('files'), async (req, res) => {
    try {
        const prompt = req.body.prompt || '';
        const template = req.body.template || 'report';
        const files = req.files || [];

        // Đọc nội dung file text nếu có
        let fileContents = '';
        for (let file of files) {
            const ext = path.extname(file.originalname).toLowerCase();
            if (['.txt', '.md', '.tex'].includes(ext)) {
                const content = fs.readFileSync(file.path, 'utf8');
                fileContents += `\n--- File: ${file.originalname} ---\n${content}\n`;
            }
            // Trong tương lai có thể xử lý file ảnh bằng OCR hoặc truyền cho AI vision
        }

        // Kiểm tra nếu không có gì để xử lý
        if (!prompt.trim() && !fileContents.trim()) {
            return res.status(400).json({ success: false, message: "Không có nội dung để xử lý. Vui lòng upload file hoặc nhập mô tả." });
        }

        // Gọi AI tạo mã LaTeX gốc
        console.log("1. Gửi dữ liệu tới AI (Gemini)...");
        let latexCode = await generateLatex(prompt, template, fileContents);

        // Vòng lặp tự sửa lỗi và biên dịch (Self-healing Loop)
        const MAX_RETRIES = 3;
        let compileSuccess = false;
        let pdfFilename = '';
        let currentLatexCode = latexCode;
        const jobId = Date.now().toString();

        console.log("2. Bắt đầu quá trình Self-healing Loop...");
        for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
            console.log(`--- Lần biên dịch ${attempt + 1}/${MAX_RETRIES} ---`);

            const texFilePath = path.join(__dirname, 'temp', `doc_${jobId}.tex`);

            // Lưu file tex
            fs.writeFileSync(texFilePath, currentLatexCode, 'utf8');

            // Bắt tay biên dịch
            const compileResult = await compilePdf(texFilePath);

            if (compileResult.success) {
                console.log(`✅ Biên dịch thành công tại lần thử ${attempt + 1}`);
                compileSuccess = true;
                pdfFilename = `doc_${jobId}.pdf`;
                break;
            } else {
                console.log(`❌ Lỗi biên dịch lần ${attempt + 1}.`);

                // Nếu đã hết lần thử, dừng lại
                if (attempt >= MAX_RETRIES - 1) {
                    console.log("⚠️ Đã hết số lần sửa lỗi. Biên dịch thất bại.");
                    break;
                }

                // Trích xuất phần log lỗi quan trọng nhất và gửi cho AI để fix
                console.log(`🔧 AI đang đọc log và tự sửa lỗi...`);
                let errorLog = compileResult.log || '';
                // Lấy phần cuối log (chứa lỗi chính), giới hạn 3000 ký tự
                if (errorLog.length > 3000) {
                    errorLog = errorLog.substring(errorLog.length - 3000);
                }
                currentLatexCode = await fixLatexError(currentLatexCode, errorLog);
            }
        }

        // Dọn dẹp file upload
        for (let file of files) {
            try { fs.unlinkSync(file.path); } catch (e) { /* ignore */ }
        }

        if (compileSuccess) {
            res.json({
                success: true,
                pdfUrl: `/output/${pdfFilename}`,
                latexCode: currentLatexCode
            });
        } else {
            res.status(500).json({
                success: false,
                message: "Không thể biên dịch file PDF sau nhiều lần thử. Vui lòng thử lại với nội dung đơn giản hơn.",
                latexCode: currentLatexCode
            });
        }

    } catch (error) {
        console.error("Lỗi server:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 LaTeX AI Generator chạy tại http://localhost:${PORT}`);
    console.log(`Cần điền GEMINI_API_KEY vào file .env để AI hoạt động!`);
});
