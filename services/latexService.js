const spawn = require('cross-spawn');
const path = require('path');
const fs = require('fs');

/**
 * Biên dịch file .tex thành .pdf
 * @param {string} texFilePath - Đường dẫn tuyệt đối đến file .tex
 * @returns {Promise<{success: boolean, log: string}>}
 */
async function compilePdf(texFilePath) {
    return new Promise((resolve) => {
        const cwd = path.dirname(texFilePath);
        const fileName = path.basename(texFilePath);

        console.log(`Bắt đầu chạy pdflatex cho file: ${fileName}`);

        // Chạy pdflatex. Dùng -halt-on-error để ngừng ngay nếu lỗi quá nghiêm trọng
        // Dùng -interaction=nonstopmode để không bị dừng chờ user input nếu thiếu package
        const child = spawn('pdflatex', [
            '-interaction=nonstopmode',
            '-halt-on-error',
            '-output-directory', cwd,
            fileName
        ], { cwd });

        let stdoutData = '';
        let stderrData = '';

        child.stdout.on('data', (data) => {
            stdoutData += data.toString();
        });

        child.stderr.on('data', (data) => {
            stderrData += data.toString();
        });

        child.on('close', (code) => {
            const success = code === 0;

            // Lấy log lỗi nếu compile xịt (hoặc thành công vẫn có file log)
            let logContent = stdoutData + '\n' + stderrData;

            // Đọc file .log do pdflatex sinh ra (nếu có) để có lỗi chuẩn nhất
            const logFilePath = texFilePath.replace('.tex', '.log');
            if (fs.existsSync(logFilePath)) {
                logContent = fs.readFileSync(logFilePath, 'utf8');
            }

            resolve({ success, log: logContent });
        });

        child.on('error', (err) => {
            console.error('Không tìm thấy pdflatex. Bạn chưa cài TeX Live hoặc MikTeX?', err.message);
            resolve({ success: false, log: `System Error: ${err.message}` });
        });
    });
}

module.exports = { compilePdf };
