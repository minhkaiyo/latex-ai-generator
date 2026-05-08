const axios = require('axios');

async function generateLatex(userPrompt, template, fileContents) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
        throw new Error("Vui lòng điền GEMINI_API_KEY vào file .env!");
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const systemInstruction = `
Bạn là một chuyên gia về LaTeX. Nhiệm vụ của bạn là chuyển đổi nội dung và yêu cầu của người dùng thành mã LaTeX chuẩn, có thể biên dịch được bằng pdflatex.

QUY TẮC BẮT BUỘC:
1. CHỈ trả về MÃ LATEX THUẦN TÚY. KHÔNG giải thích, KHÔNG thêm text bên ngoài code block.
2. Bọc toàn bộ mã trong \`\`\`latex ... \`\`\`.
3. Luôn sử dụng các gói sau cho tiếng Việt:
   \\usepackage[utf8]{inputenc}
   \\usepackage[T1]{fontenc}
   \\usepackage[vietnamese]{babel}
4. Đảm bảo mã hoàn chỉnh từ \\documentclass đến \\end{document}.
5. KHÔNG sử dụng các package không phổ biến hoặc có thể gây lỗi biên dịch.
6. Sử dụng \\usepackage{graphicx} nếu cần chèn ảnh.
7. Sử dụng \\usepackage{amsmath, amssymb} nếu có công thức toán.
8. Template yêu cầu: ${template}.
`;

    const fullPrompt = `${systemInstruction}\n\nNội dung thô từ file:\n${fileContents || '(Không có file)'}\n\nYêu cầu của người dùng:\n${userPrompt || '(Không có yêu cầu cụ thể, hãy tạo báo cáo mẫu)'}`;

    try {
        const response = await axios.post(endpoint, {
            contents: [{ parts: [{ text: fullPrompt }] }]
        }, {
            timeout: 60000 // 60 giây timeout
        });

        let textResponse = response.data.candidates[0].content.parts[0].text;

        // Lấy nội dung trong block latex (hỗ trợ cả \r\n và \n)
        const match = textResponse.match(/```(?:latex|tex)\r?\n([\s\S]*?)```/);
        if (match && match[1]) {
            return match[1].trim();
        }

        // Nếu AI trả về trực tiếp mã LaTeX không bọc code block
        if (textResponse.includes('\\documentclass')) {
            // Cắt lấy từ \documentclass đến \end{document}
            const startIdx = textResponse.indexOf('\\documentclass');
            const endIdx = textResponse.lastIndexOf('\\end{document}');
            if (startIdx !== -1 && endIdx !== -1) {
                return textResponse.substring(startIdx, endIdx + '\\end{document}'.length).trim();
            }
        }

        // Fallback: trả toàn bộ
        return textResponse.trim();
    } catch (error) {
        console.error("AI Generation Error:", error.response?.data || error.message);
        throw new Error("Lỗi khi kết nối với máy chủ AI Gemini. Vui lòng kiểm tra API Key và kết nối mạng.");
    }
}

async function fixLatexError(code, errorLog) {
    const apiKey = process.env.GEMINI_API_KEY;
    // Dùng cùng model flash để nhanh và rẻ hơn
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const prompt = `
Tôi có đoạn mã LaTeX sau đang bị lỗi khi biên dịch bằng pdflatex. Bạn hãy tìm và sửa lỗi.

QUY TẮC:
- Đừng thay đổi nội dung văn bản, chỉ sửa lỗi cú pháp LaTeX hoặc thêm các package còn thiếu.
- TRẢ VỀ DUY NHẤT MÃ LATEX ĐÃ SỬA, bọc trong \`\`\`latex ... \`\`\`. 
- KHÔNG giải thích. KHÔNG thêm bất kỳ text nào ngoài code block.

[MÃ LATEX GỐC]
${code}

[LOG LỖI BIÊN DỊCH]
${errorLog}
`;

    try {
        const response = await axios.post(endpoint, {
            contents: [{ parts: [{ text: prompt }] }]
        }, {
            timeout: 60000
        });

        let textResponse = response.data.candidates[0].content.parts[0].text;
        const match = textResponse.match(/```(?:latex|tex)\r?\n([\s\S]*?)```/);
        if (match && match[1]) {
            return match[1].trim();
        }

        // Fallback: tìm \documentclass
        if (textResponse.includes('\\documentclass')) {
            const startIdx = textResponse.indexOf('\\documentclass');
            const endIdx = textResponse.lastIndexOf('\\end{document}');
            if (startIdx !== -1 && endIdx !== -1) {
                return textResponse.substring(startIdx, endIdx + '\\end{document}'.length).trim();
            }
        }

        return textResponse.trim();
    } catch (error) {
        console.error("Error fixing latex:", error.message);
        return code; // Nếu lỗi từ API thì trả về mã cũ
    }
}

module.exports = { generateLatex, fixLatexError };
