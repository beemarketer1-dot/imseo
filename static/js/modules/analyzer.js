window.App = window.App || {};

window.App.Analyzer = {
    init: function () {
        this.cacheDOM();
        this.bindEvents();
        console.log("Analyzer Module Initialized");
    },

    cacheDOM: function () {
        this.analyzeUpload = document.getElementById('analyze-upload');
        this.analyzeInput = document.getElementById('analyze-input');
        this.metadataResults = document.getElementById('metadata-results');
        this.analyzerPreviewContainer = document.getElementById('analyzer-preview-container');
        this.analyzerPreviewImg = document.getElementById('analyzer-preview-img');
        this.btnReanalyze = document.getElementById('btn-reanalyze');
        this.analyzerReport = document.getElementById('analyzer-report');
        this.mobileAnalyzerReport = document.getElementById('mobile-analyzer-report'); // New Mobile Container
        this.editorTools = document.getElementById('editor-tools'); // Need this to hide it
    },

    bindEvents: function () {
        // Analyzer Upload
        if (this.analyzeUpload) {
            this.analyzeUpload.addEventListener('click', () => this.analyzeInput.click());

            this.analyzeUpload.addEventListener('dragover', (e) => {
                e.preventDefault();
                this.analyzeUpload.classList.add('dragover');
            });

            this.analyzeUpload.addEventListener('dragleave', () => {
                this.analyzeUpload.classList.remove('dragover');
            });

            this.analyzeUpload.addEventListener('drop', (e) => {
                e.preventDefault();
                this.analyzeUpload.classList.remove('dragover');
                if (e.dataTransfer.files.length > 0) {
                    this.handleAnalyzeFile(e.dataTransfer.files[0]);
                }
            });

            this.analyzeInput.addEventListener('change', (e) => this.handleAnalyzeFile(e.target.files[0]));
        }

        if (this.btnReanalyze) {
            this.btnReanalyze.addEventListener('click', () => {
                this.analyzeUpload.classList.remove('hidden');
                this.analyzerPreviewContainer.classList.add('hidden');
                this.metadataResults.classList.add('hidden');
                this.metadataResults.innerHTML = '';
                this.analyzerReport.innerHTML = `
                <div class="placeholder-text" style="color:var(--text-muted); text-align:center; padding:40px 0;">
                    <i class="fa-solid fa-chart-pie" style="font-size:3rem; margin-bottom:15px; opacity:0.5;"></i>
                    <p>Upload an image to see full analysis report here.</p>
                </div>`;
                this.analyzeInput.value = ''; // Reset input
            });
        }
    },

    handleAnalyzeFile: function (file) {
        if (!file) return;

        // Show Preview and Hide Upload
        this.analyzeUpload.classList.add('hidden');
        this.analyzerPreviewContainer.classList.remove('hidden');
        this.metadataResults.classList.remove('hidden');

        // Ensure Report is Visible
        if (this.editorTools) this.editorTools.classList.add('hidden'); // Ensure editor tools are hidden if we are in analyzer mode
        this.analyzerReport.innerHTML = '<div style="text-align:center; padding:40px;"><i class="fa-solid fa-spinner fa-spin"></i> Analyzing...</div>';
        this.analyzerReport.classList.remove('hidden');

        const reader = new FileReader();
        reader.onload = (e) => {
            const dataURL = e.target.result;
            this.analyzerPreviewImg.src = dataURL;

            // Initialize Report Data
            const reportData = {
                fileInfo: {
                    name: file.name,
                    size: (file.size / 1024).toFixed(2) + ' KB',
                    type: file.type,
                    lastModified: new Date(file.lastModified).toLocaleDateString()
                },
                seo: { score: 0, factors: [] },
                exif: {},
                xmp: {}
            };

            // 1. READ EXIF
            try {
                const exifObj = piexif.load(dataURL);
                reportData.exif = this.flattenEXIF(exifObj);
            } catch (err) { console.warn("EXIF Read Error", err); }

            // 2. READ XMP
            try {
                if (typeof XMPUtils !== 'undefined') {
                    reportData.xmp = XMPUtils.extractXMP(dataURL) || {};
                }
            } catch (err) { console.warn("XMP Read Error", err); }

            // 3. CALCULATE SCORES
            this.calculateSEOScore(reportData);

            // 4. RENDER UI
            this.renderAnalyzerUI(reportData);
        };
        reader.readAsDataURL(file);
    },

    flattenEXIF: function (exifObj) {
        let flat = {};
        const safeStr = (v) => String(v).replace(/\0/g, '').trim();

        if (exifObj['0th']) {
            if (exifObj['0th'][piexif.ImageIFD.Make]) flat['Camera Make'] = safeStr(exifObj['0th'][piexif.ImageIFD.Make]);
            if (exifObj['0th'][piexif.ImageIFD.Model]) flat['Camera Model'] = safeStr(exifObj['0th'][piexif.ImageIFD.Model]);
            if (exifObj['0th'][piexif.ImageIFD.Software]) flat['Software'] = safeStr(exifObj['0th'][piexif.ImageIFD.Software]);
            if (exifObj['0th'][piexif.ImageIFD.ImageDescription]) flat['Image Description'] = safeStr(exifObj['0th'][piexif.ImageIFD.ImageDescription]);
            if (exifObj['0th'][piexif.ImageIFD.Artist]) flat['Artist'] = safeStr(exifObj['0th'][piexif.ImageIFD.Artist]);
            if (exifObj['0th'][piexif.ImageIFD.Copyright]) flat['Copyright'] = safeStr(exifObj['0th'][piexif.ImageIFD.Copyright]);
        }
        if (exifObj['Exif']) {
            if (exifObj['Exif'][piexif.ExifIFD.DateTimeOriginal]) flat['Date Taken'] = safeStr(exifObj['Exif'][piexif.ExifIFD.DateTimeOriginal]);
            if (exifObj['Exif'][piexif.ExifIFD.ExposureTime]) flat['Exposure Time'] = "1/" + Math.round(1 / exifObj['Exif'][piexif.ExifIFD.ExposureTime][0]);
            if (exifObj['Exif'][piexif.ExifIFD.FNumber]) flat['F-Stop'] = "f/" + exifObj['Exif'][piexif.ExifIFD.FNumber];
            if (exifObj['Exif'][piexif.ExifIFD.ISOSpeedRatings]) flat['ISO'] = exifObj['Exif'][piexif.ExifIFD.ISOSpeedRatings];
        }
        return flat;
    },

    calculateSEOScore: function (data) {
        let score = 0;
        let factors = [];

        // Filename Check
        if (!/image|photo|dsc|img/i.test(data.fileInfo.name)) {
            score += 15;
            factors.push({ label: 'Descriptive Filename', status: 'good' });
        } else {
            factors.push({ label: 'Generic Filename', status: 'bad' });
        }

        // Title (XMP or EXIF)
        const title = (data.xmp && data.xmp.title) || data.exif['Image Description'];
        if (title) {
            score += 20;
            factors.push({ label: 'Title Metadata', status: 'good' });
        } else {
            factors.push({ label: 'Missing Title', status: 'warning' });
        }

        // Description/Alt (XMP)
        if ((data.xmp && data.xmp.description) || (data.xmp && data.xmp.caption)) {
            score += 20;
            factors.push({ label: 'Description/Caption', status: 'good' });
        } else {
            factors.push({ label: 'Missing Description', status: 'warning' });
        }

        // Copyright/Author
        const auth = (data.xmp && data.xmp.author) || data.exif['Artist'];
        const copy = (data.xmp && data.xmp.copyright) || data.exif['Copyright'];
        if (auth || copy) {
            score += 15;
            factors.push({ label: 'Copyright/Author Info', status: 'good' });
        } else {
            factors.push({ label: 'Missing Copyright', status: 'warning' });
        }

        // Keywords
        if (data.xmp && data.xmp.keywords) {
            score += 20;
            factors.push({ label: 'Keywords Tags', status: 'good' });
        } else {
            factors.push({ label: 'No Keywords', status: 'bad' });
        }

        // Software Trace
        if (data.exif['Software'] && /photoshop|gimp/i.test(data.exif['Software'])) {
            factors.push({ label: 'Edited (Software Trace)', status: 'info' });
        } else {
            score += 10;
        }

        data.seo.score = Math.min(score, 100);
        data.seo.factors = factors;
    },

    renderAnalyzerUI: function (data) {
        // 1. Right Panel Report
        let factorsHTML = data.seo.factors.map(f => {
            let color = f.status === 'good' ? '#10b981' : (f.status === 'bad' ? '#ef4444' : '#facc15');
            let icon = f.status === 'good' ? 'fa-check' : (f.status === 'bad' ? 'fa-xmark' : 'fa-exclamation');
            return `<div style="display:flex; justify-content:space-between; margin-bottom:5px; font-size:0.85rem;">
                <span><i class="fa-solid ${icon}" style="color:${color}; width:20px;"></i> ${f.label}</span>
            </div>`;
        }).join('');

        let reportHTML = `
            <div class="glass-card" style="padding:20px; margin-bottom:20px;">
                <h4 style="margin-bottom:15px; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:10px;">IM SEO Score</h4>
                <div style="display:flex; align-items:center; gap:20px; margin-bottom:15px;">
                    <div style="width:70px; height:70px; border-radius:50%; background:conic-gradient(var(--accent-primary) ${data.seo.score}%, rgba(255,255,255,0.1) 0); display:flex; align-items:center; justify-content:center; box-shadow:0 0 20px rgba(6,182,212,0.3);">
                        <span style="font-weight:700; font-size:1.2rem;">${data.seo.score}</span>
                    </div>
                    <div style="flex:1;">
                        <div style="font-size:0.9rem; font-weight:600; color:var(--text-muted); margin-bottom:5px;">Ranking Potential</div>
                        <div style="height:6px; background:rgba(255,255,255,0.1); border-radius:3px;">
                            <div style="width:${data.seo.score}%; height:100%; background:var(--accent-primary); border-radius:3px; transition:width 1s ease;"></div>
                        </div>
                    </div>
                </div>
                <div class="seo-factors">
                    ${factorsHTML}
                </div>
            </div>

            <div class="meta-group">
                <div class="meta-group-header">File Details</div>
                <table class="meta-table" style="width:100%; text-align:left;">
                    <tr><td class="meta-tag">Name</td><td>${data.fileInfo.name}</td></tr>
                    <tr><td class="meta-tag">Size</td><td>${data.fileInfo.size}</td></tr>
                    <tr><td class="meta-tag">Type</td><td>${data.fileInfo.type}</td></tr>
                </table>
            </div>
            
            <div class="meta-group">
                <div class="meta-group-header">XMP / SEO Data</div>
                ${data.xmp && Object.keys(data.xmp).length > 0 ?
                `<table class="meta-table" style="width:100%; text-align:left;">
                        ${Object.keys(data.xmp).map(k => `<tr><td class="meta-tag" style="text-transform:capitalize;">${k}</td><td>${data.xmp[k]}</td></tr>`).join('')}
                    </table>` :
                '<p class="text-sm text-muted">No XMP data found.</p>'}
            </div>
        `;

        this.analyzerReport.innerHTML = reportHTML;

        // Mobile Report (Clone)
        if (this.mobileAnalyzerReport) {
            this.mobileAnalyzerReport.innerHTML = reportHTML;
            this.mobileAnalyzerReport.classList.remove('hidden');
        }

        // 2. Main Area "All Properties"
        let mainDumpHTML = '';

        if (Object.keys(data.exif).length > 0) {
            mainDumpHTML += `
            <div class="glass-card" style="padding:20px; margin-bottom:20px;">
                <h3 style="margin-bottom:15px; color:var(--accent-secondary);"><i class="fa-solid fa-camera"></i> EXIF Data</h3>
                <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap:15px;">
                    ${Object.keys(data.exif).map(k => `
                        <div style="border-bottom:1px solid rgba(255,255,255,0.05); padding-bottom:5px;">
                            <span style="color:var(--text-muted); font-size:0.8rem; display:block;">${k}</span>
                            <span style="color:var(--text-main); font-size:0.95rem;">${data.exif[k]}</span>
                        </div>
                    `).join('')}
                </div>
            </div>`;
        }

        this.metadataResults.innerHTML = mainDumpHTML || '<p style="text-align:center;">No extended EXIF data found.</p>';
    }
};
