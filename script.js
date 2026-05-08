document.addEventListener('DOMContentLoaded', () => {
    // Backend URL — thay đổi nếu server chạy cổng khác
    const API_BASE = 'http://localhost:3000';

    // DOM Elements
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('fileInput');
    const btnBrowse = document.getElementById('btnBrowse');
    const fileList = document.getElementById('fileList');
    const btnGenerate = document.getElementById('btnGenerate');
    const aiPrompt = document.getElementById('aiPrompt');
    const templateSelect = document.getElementById('templateSelect');

    // Steps
    const step1 = document.getElementById('step-1');
    const step2 = document.getElementById('step-2');
    const step3 = document.getElementById('step-3');

    // Processing UI Elements
    const processTitle = document.getElementById('processTitle');
    const prog1 = document.getElementById('prog-1');
    const prog2 = document.getElementById('prog-2');
    const prog3 = document.getElementById('prog-3');

    // Result UI Elements
    const btnViewCode = document.getElementById('btnViewCode');
    const btnDownload = document.getElementById('btnDownload');
    const btnReset = document.getElementById('btnReset');
    const codePanel = document.getElementById('codePanel');
    const btnCloseCode = document.getElementById('btnCloseCode');
    const codeArea = document.getElementById('latexCode');
    const pdfPreview = document.getElementById('pdfPreview');

    // Lưu trữ các object File thật
    let uploadedFiles = [];
    let generatedPdfUrl = '';

    // --- Drag & Drop Functionality ---
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
    });

    btnBrowse.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fileInput.click();
    });

    fileInput.addEventListener('change', () => {
        handleFiles(fileInput.files);
        fileInput.value = ''; // Reset để có thể chọn lại cùng file
    });

    function handleFiles(files) {
        for (let file of files) {
            // Kiểm tra trùng lặp
            if (uploadedFiles.some(f => f.name === file.name)) continue;

            uploadedFiles.push(file);

            const fileItem = document.createElement('div');
            fileItem.className = 'file-item';
            fileItem.innerHTML = `
                <span><i class="fa-regular fa-file"></i> ${file.name}</span>
                <i class="fa-solid fa-xmark remove-file" data-name="${file.name}"></i>
            `;
            fileList.appendChild(fileItem);

            // Gán sự kiện riêng cho nút xóa vừa tạo
            const removeBtn = fileItem.querySelector('.remove-file');
            removeBtn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                const fileName = this.getAttribute('data-name');
                uploadedFiles = uploadedFiles.filter(f => f.name !== fileName);
                fileItem.remove();
            });
        }
    }

    // --- Hiển thị các bước (utility) ---
    function showStep(stepNum) {
        step1.classList.add('hidden');
        step2.classList.add('hidden');
        step3.classList.add('hidden');
        if (stepNum === 1) step1.classList.remove('hidden');
        if (stepNum === 2) step2.classList.remove('hidden');
        if (stepNum === 3) step3.classList.remove('hidden');
    }

    function resetProgressUI() {
        processTitle.textContent = 'Hệ thống đang xử lý...';
        prog1.className = 'step-item active';
        prog1.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> <span>Phân tích văn bản & hình ảnh</span>';
        prog2.className = 'step-item';
        prog2.innerHTML = '<i class="fa-solid fa-code"></i> <span>Sinh mã code LaTeX</span>';
        prog3.className = 'step-item';
        prog3.style.color = '';
        prog3.innerHTML = '<i class="fa-solid fa-gears"></i> <span>Biên dịch pdflatex (Self-healing)</span>';
    }

    // --- Generation Flow with Real Backend API ---
    btnGenerate.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (uploadedFiles.length === 0 && aiPrompt.value.trim() === '') {
            alert('Vui lòng upload file hoặc nhập mô tả yêu cầu.');
            return;
        }

        // Chuyển sang bước Loading
        resetProgressUI();
        showStep(2);

        try {
            // Chuẩn bị dữ liệu gửi đi (Multipart Form)
            const formData = new FormData();
            formData.append('prompt', aiPrompt.value);
            formData.append('template', templateSelect.value);

            uploadedFiles.forEach(file => {
                formData.append('files', file);
            });

            // Tiến trình: Đã gửi dữ liệu
            prog1.classList.remove('active');
            prog1.classList.add('done');
            prog1.innerHTML = '<i class="fa-solid fa-check"></i> <span>Gửi dữ liệu thành công</span>';

            prog2.classList.add('active');
            processTitle.innerHTML = "AI đang suy nghĩ và sinh mã LaTeX...<br><span style='font-size:1rem;color:#a4b0be'>Quá trình này có thể mất 15-60 giây</span>";

            // Gọi API Backend
            const response = await fetch(`${API_BASE}/api/generate`, {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            // AI đã xử lý xong
            prog2.classList.remove('active');
            prog2.classList.add('done');
            prog2.innerHTML = '<i class="fa-solid fa-check"></i> <span>AI xử lý xong</span>';
            prog3.classList.add('active');

            // Điền code LaTeX thực tế vào Code Panel
            if (data.latexCode) {
                codeArea.textContent = data.latexCode;
                // Highlighting cơ bản cho LaTeX
                let codeHTML = codeArea.innerHTML;
                codeHTML = codeHTML.replace(/(\\[a-zA-Z]+)/g, '<span style="color: #c678dd;">$1</span>');
                codeArea.innerHTML = codeHTML;
            }

            if (data.success) {
                // Thành công!
                prog3.classList.remove('active');
                prog3.classList.add('done');
                prog3.innerHTML = '<i class="fa-solid fa-check"></i> <span>Biên dịch PDF (Thành công)</span>';
                processTitle.textContent = 'Hoàn tất tài liệu!';

                generatedPdfUrl = `${API_BASE}${data.pdfUrl}`;

                // Hiển thị PDF thật trong embed
                pdfPreview.innerHTML = `<embed src="${generatedPdfUrl}" type="application/pdf" width="100%" height="100%" style="border-radius:8px; min-height: 600px;" />`;

                // Chờ 1s rồi chuyển sang trang kết quả
                setTimeout(() => showStep(3), 1000);
            } else {
                // Backend trả về lỗi (sau khi self-healing thất bại)
                throw new Error(data.message || 'Lỗi biên dịch chưa xác định');
            }

        } catch (error) {
            console.error('Generation error:', error);

            processTitle.innerHTML = `⚠️ Có lỗi xảy ra:<br><span style='font-size:1rem;color:#e74c3c'>${error.message}</span>`;

            prog2.classList.remove('active');
            prog2.classList.add('done');
            prog3.classList.remove('active');
            prog3.style.color = '#e74c3c';
            prog3.innerHTML = '<i class="fa-solid fa-xmark"></i> <span>Thất bại</span>';

            // Nút quay lại
            const btnRetry = document.createElement('button');
            btnRetry.className = 'btn-outline';
            btnRetry.style.marginTop = '1rem';
            btnRetry.style.display = 'block';
            btnRetry.style.marginLeft = 'auto';
            btnRetry.style.marginRight = 'auto';
            btnRetry.textContent = '← Quay lại';
            btnRetry.onclick = (ev) => {
                ev.preventDefault();
                resetAll();
            };
            processTitle.appendChild(btnRetry);
        }
    });

    // --- Result View Options ---
    btnViewCode.addEventListener('click', (e) => {
        e.preventDefault();
        codePanel.classList.remove('hidden');
        pdfPreview.style.width = '60%';
    });

    btnCloseCode.addEventListener('click', (e) => {
        e.preventDefault();
        codePanel.classList.add('hidden');
        pdfPreview.style.width = '100%';
    });

    btnDownload.addEventListener('click', (e) => {
        e.preventDefault();
        if (generatedPdfUrl) {
            const link = document.createElement('a');
            link.href = generatedPdfUrl;
            link.download = `Texify_Document_${Date.now()}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    });

    function resetAll() {
        showStep(1);
        resetProgressUI();
        codePanel.classList.add('hidden');
        fileList.innerHTML = '';
        uploadedFiles = [];
        aiPrompt.value = '';
        generatedPdfUrl = '';
        pdfPreview.style.width = '';
        pdfPreview.innerHTML = `
            <div class="pdf-page" id="mockupPage" style="margin: 2rem auto;">
                <div class="pdf-cover">TRƯỜNG ĐẠI HỌC BÁCH KHOA HÀ NỘI</div>
                <div class="pdf-title">BÁO CÁO BÀI TẬP LỚN</div>
                <div class="pdf-author">Họ và tên: Nguyễn Văn A<br>MSSV: 2026xxxx</div>
                <div class="pdf-content">
                    <h3>MỤC LỤC</h3>
                    <div class="toc-line"><span>1. Giới thiệu chung</span><span>1</span></div>
                    <div class="toc-line"><span>2. Cơ sở lý thuyết</span><span>2</span></div>
                </div>
            </div>`;
    }

    btnReset.addEventListener('click', (e) => {
        e.preventDefault();
        resetAll();
    });
});
