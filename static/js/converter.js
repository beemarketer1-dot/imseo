window.converter = {
    initialized: false,
    state: {
        files: [],
        quality: 0.9,
        zip: null
    },

    init: function () {
        if (this.initialized) return;
        console.log("WebP Converter Initialized");
        this.cacheDOM();
        this.bindEvents();

        // Default to List View to match Editor style
        this.toggleView('list');

        this.initialized = true;
    },

    cacheDOM: function () {
        this.dropZone = document.getElementById('converter-upload');
        this.fileInput = document.getElementById('converter-input');
        this.resultsContainer = document.getElementById('converter-results');
        this.controls = document.getElementById('converter-controls');
        this.qualitySlider = document.getElementById('quality-slider');
        this.qualityValue = document.getElementById('quality-value');
        this.containerQuality = document.getElementById('container-quality');
        this.formatSelect = document.getElementById('converter-format');
        this.btnConvertAll = document.getElementById('btn-convert-all');
        this.btnDownloadZip = document.getElementById('btn-download-zip');
        this.btnConverterList = document.getElementById('btn-converter-list');
        this.btnConverterGrid = document.getElementById('btn-converter-grid');

        // Right Panel Elements
        this.btnPanelConvert = document.getElementById('btn-panel-convert');
        this.btnPanelDownload = document.getElementById('btn-panel-download');
        this.btnPanelDownloadAll = document.getElementById('btn-panel-download-all');
        this.progressCircle = document.querySelector('.circular-progress');
        this.progressText = document.getElementById('progress-text');
    },

    bindEvents: function () {
        // Drag & Drop
        if (this.dropZone) {
            this.dropZone.addEventListener('click', () => this.fileInput.click());

            ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
                this.dropZone.addEventListener(eventName, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                }, false);
            });

            this.dropZone.addEventListener('dragover', () => this.dropZone.classList.add('dragover'));
            this.dropZone.addEventListener('dragleave', () => this.dropZone.classList.remove('dragover'));
            this.dropZone.addEventListener('drop', (e) => {
                this.dropZone.classList.remove('dragover');
                const dt = e.dataTransfer;
                const files = dt.files;
                this.handleFiles(files);
            });
        }

        if (this.fileInput) {
            this.fileInput.addEventListener('change', (e) => this.handleFiles(e.target.files));
        }

        if (this.qualitySlider) {
            const updateSlider = (slider) => {
                const val = slider.value;
                const min = slider.min || 0;
                const max = slider.max || 100;
                const percent = ((val - min) / (max - min)) * 100;
                slider.style.backgroundSize = percent + '% 100%';
                if (this.qualityValue) this.qualityValue.textContent = val + '%';
                this.state.quality = val / 100;
            };

            this.qualitySlider.addEventListener('input', (e) => updateSlider(e.target));

            // Init visual state
            updateSlider(this.qualitySlider);
        }



        if (this.btnConvertAll) {
            this.btnConvertAll.addEventListener('click', () => this.convertAllFiles());
        }

        if (this.btnDownloadZip) {
            this.btnDownloadZip.addEventListener('click', () => this.downloadZip());
        }

        // View Toggles
        if (this.btnConverterList) {
            this.btnConverterList.addEventListener('click', () => this.toggleView('list'));
        }
        if (this.btnConverterGrid) {
            this.btnConverterGrid.addEventListener('click', () => this.toggleView('grid'));
        }

        // Right Panel Controls
        if (this.btnPanelConvert) {
            this.btnPanelConvert.addEventListener('click', () => this.convertAllFiles());
        }
        if (this.btnPanelDownload) {
            // Disabled for now or single file download logic
        }
        if (this.btnPanelDownloadAll) {
            this.btnPanelDownloadAll.addEventListener('click', () => this.downloadZip());
        }
    },

    toggleView: function (viewType) {
        this.resultsContainer.classList.remove('image-grid', 'list-view');
        this.resultsContainer.classList.add(viewType === 'grid' ? 'image-grid' : 'list-view');

        // Update Buttons
        this.btnConverterGrid.classList.toggle('active', viewType === 'grid');
        this.btnConverterList.classList.toggle('active', viewType === 'list');
    },

    handleFiles: function (fileList) {
        // Filter images - STRICTLY WebP
        const files = Array.from(fileList).filter(file => file.type === 'image/webp');

        if (files.length === 0) {
            if (fileList.length > 0) alert("Only .webp files are supported in this section.");
            return;
        }

        if (files.length < fileList.length) {
            alert("Some files were skipped. Only .webp files are supported.");
        }

        // Append to existing files instead of replacing
        // Use a Set or check by name to avoid exact duplicates if desired, but simple concat is standard bulk behavior
        const existingNames = new Set(this.state.files.map(f => f.name));
        const newUniqueFiles = files.filter(f => !existingNames.has(f.name));

        if (newUniqueFiles.length === 0 && files.length > 0) {
            // All were duplicates
            // Optional: alert user?
        }

        this.state.files = [...this.state.files, ...newUniqueFiles];

        if (this.controls) this.controls.classList.remove('hidden');
        this.renderPreviews();
        this.updateProgress(0); // Reset progress on new add? Or keep? Resetting makes sense as "Ready" state implies waiting.
    },

    renderPreviews: function () {
        if (!this.resultsContainer) return;
        this.resultsContainer.innerHTML = '';

        this.state.files.forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const card = document.createElement('div');
                card.className = 'image-card glass-card'; // Added glass-card
                // Add index to identify card later
                card.dataset.index = index;

                card.innerHTML = `
                    <div class="img-thumbnail">
                        <img src="${e.target.result}" alt="${file.name}">
                        <div class="status-wrapper">
                             <span class="badge-mini status-pending" style="background: rgba(0,0,0,0.6); backdrop-filter: blur(4px); padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; border: 1px solid rgba(255,255,255,0.1); color: white;">Ready</span>
                        </div>
                    </div>
                    <div class="img-details" style="flex:1; min-width: 0; margin-left: 15px; display: flex; flex-direction: column; justify-content: center;">
                        <input type="text" class="file-rename-input" data-index="${index}" value="${file.customName || file.name}" placeholder="Filename" style="width: 100%; background: transparent; border: none; border-bottom: 1px solid rgba(255,255,255,0.1); color: var(--text-main); padding: 4px 0; outline: none; font-size: 0.9rem; font-weight: 500; transition: border-color 0.3s; margin-bottom: 8px;">
                        <div class="list-actions" style="display: flex; gap: 8px;">
                            <button class="icon-btn btn-remove-file" data-index="${index}" title="Remove Image" style="width: 32px; height: 32px; background: rgba(239, 68, 68, 0.1); color: #ef4444; border-radius: 8px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(239, 68, 68, 0.2); cursor: pointer; transition: all 0.2s;">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `;

                // Bind rename event (Focus styles)
                const renameInput = card.querySelector('.file-rename-input');
                if (renameInput) {
                    renameInput.addEventListener('input', (e) => {
                        this.state.files[index].customName = e.target.value;
                    });
                    renameInput.addEventListener('click', (e) => e.stopPropagation());
                    renameInput.addEventListener('focus', (e) => e.target.style.borderColor = 'var(--accent-primary)');
                    renameInput.addEventListener('blur', (e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)');
                }

                // Bind delete event immediately
                const btnRemove = card.querySelector('.btn-remove-file');
                if (btnRemove) {
                    btnRemove.addEventListener('click', (e) => {
                        e.stopPropagation(); // prevent card click
                        this.removeFile(index);
                    });
                }

                this.resultsContainer.appendChild(card);
            };
            reader.readAsDataURL(file);
        });

        this.resetControls();
    },

    removeFile: function (index) {
        this.state.files.splice(index, 1);
        if (this.state.files.length === 0) {
            this.resultsContainer.innerHTML = ''; // Clear container
            if (this.controls) this.controls.classList.add('hidden'); // Hide if empty
        } else {
            this.renderPreviews(); // Re-render logic handles re-indexing
        }
    },

    resetControls: function () {
        if (this.btnDownloadZip) this.btnDownloadZip.disabled = true;
        if (this.btnPanelDownloadAll) this.btnPanelDownloadAll.classList.add('hidden');
        if (this.btnPanelConvert) {
            this.btnPanelConvert.innerHTML = '<i class="fa-solid fa-gears"></i> Convert Images';
            this.btnPanelConvert.disabled = false;
        }
    },

    updateProgress: function (percent) {
        if (this.progressCircle) {
            // conic-gradient(var(--accent-primary) 0deg, rgba(255,255,255,0.1) 0deg)
            const angle = (percent / 100) * 360;
            this.progressCircle.style.background = `conic-gradient(var(--accent-primary) ${angle}deg, rgba(255,255,255,0.1) ${angle}deg)`;
        }
        if (this.progressText) {
            this.progressText.textContent = Math.round(percent) + '%';
        }
    },

    convertAllFiles: async function () {
        console.log("Starting conversion...");
        const cards = this.resultsContainer.children;
        const total = this.state.files.length;

        if (total === 0) {
            alert("No files to convert!");
            return;
        }

        // JSZip instance - verify it exists
        if (typeof JSZip === 'undefined') {
            console.error("JSZip not loaded");
            alert("Error: Converter library not loaded.");
            return;
        }
        const zip = new JSZip();
        let convertedCount = 0;

        const format = 'jpeg';
        const ext = '.jpg';
        const mimeType = 'image/jpeg';

        // Visual feedback
        if (this.btnConvertAll) {
            this.originalBtnText = this.btnConvertAll.innerHTML;
            this.btnConvertAll.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Converting...';
            this.btnConvertAll.disabled = true;
        }

        if (this.btnPanelConvert) {
            this.btnPanelConvert.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
            this.btnPanelConvert.disabled = true;
        }

        for (let i = 0; i < total; i++) {
            const file = this.state.files[i];
            const card = cards[i];
            const statusBadge = card.querySelector('.status-pending');

            if (statusBadge) {
                statusBadge.textContent = '...';
                statusBadge.style.color = '#3b82f6';
            }

            try {
                // Determine new filename
                // Determine new filename
                let newName = file.customName || file.name;
                // remove extension if present (simple check)
                if (newName.lastIndexOf('.') > 0) {
                    newName = newName.substring(0, newName.lastIndexOf('.'));
                }
                newName = (newName || 'image') + ext;

                const blob = await this.processImage(file, mimeType, this.state.quality);

                // Add to ZIP
                zip.file(newName, blob);

                // Provide download link for individual file
                // New UI: Append to actions container
                const actionsDiv = card.querySelector('.list-actions');
                const url = URL.createObjectURL(blob);

                // Update Badge
                if (statusBadge) {
                    statusBadge.textContent = 'Done';
                    statusBadge.style.background = '#10b981';
                    statusBadge.style.borderColor = '#10b981';
                    statusBadge.style.color = '#fff';
                }

                // Append download icon
                if (actionsDiv) {
                    const btnDownload = document.createElement('a');
                    btnDownload.href = url;
                    btnDownload.download = newName;
                    btnDownload.className = 'icon-btn';
                    btnDownload.innerHTML = '<i class="fa-solid fa-download"></i>';
                    btnDownload.title = `Download ${format.toUpperCase()}`;

                    // Inline style to match delete button
                    btnDownload.style.cssText = `
                        width: 32px; height: 32px; 
                        background: rgba(16, 185, 129, 0.1); color: #10b981; 
                        border-radius: 8px; display: flex; align-items: center; justify-content: center; 
                        border: 1px solid rgba(16, 185, 129, 0.2); cursor: pointer; transition: all 0.2s;
                    `;

                    actionsDiv.appendChild(btnDownload);
                } else {
                    // Fallback for safety
                    const thumbnailDiv = card.querySelector('.img-thumbnail');
                    if (thumbnailDiv) {
                        const btnDownload = document.createElement('a');
                        btnDownload.href = url;
                        btnDownload.download = newName;
                        btnDownload.className = 'download-overlay-btn';
                        btnDownload.innerHTML = '<i class="fa-solid fa-download"></i>';
                        thumbnailDiv.appendChild(btnDownload);
                    }
                }

                convertedCount++;

                // Update Progress
                const progress = ((i + 1) / total) * 100;
                this.updateProgress(progress);

            } catch (err) {
                console.error("Conversion failed for " + file.name, err);
                if (statusBadge) {
                    statusBadge.textContent = 'Error';
                    statusBadge.style.background = '#ef4444';
                }
            }
        }


        // Restore button state
        if (this.btnConvertAll) {
            this.btnConvertAll.innerHTML = this.originalBtnText || 'Convert Images'; // Fallback
            this.btnConvertAll.disabled = false;
        }

        if (this.btnPanelConvert) {
            this.btnPanelConvert.innerHTML = '<i class="fa-solid fa-check"></i> Conversion Complete';
            setTimeout(() => {
                if (this.btnPanelConvert) {
                    this.btnPanelConvert.disabled = false;
                    this.btnPanelConvert.innerHTML = '<i class="fa-solid fa-gears"></i> Convert Images';
                }
            }, 3000);
        }

        if (convertedCount > 0) {
            this.state.zip = zip;
            // Only show ZIP download if more than 1 file converted
            if (convertedCount > 1) {
                if (this.btnDownloadZip) {
                    this.btnDownloadZip.disabled = false;
                    this.btnDownloadZip.classList.remove('btn-outline');
                    this.btnDownloadZip.classList.add('btn-primary');
                }
                if (this.btnPanelDownloadAll) {
                    this.btnPanelDownloadAll.classList.remove('hidden');
                }
            } else {
                if (this.btnDownloadZip) this.btnDownloadZip.disabled = true;
                if (this.btnPanelDownloadAll) this.btnPanelDownloadAll.classList.add('hidden');
            }
        } else {
            alert("No files were converted successfully.");
        }
    },

    processImage: function (file, mimeType, quality) {
        return new Promise((resolve, reject) => {
            console.log(`Processing ${file.name} to ${mimeType}`);
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');

                // Draw white background ONLY for JPEG
                if (mimeType === 'image/jpeg') {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                }

                ctx.drawImage(img, 0, 0);

                canvas.toBlob((blob) => {
                    if (blob) resolve(blob);
                    else reject(new Error('Canvas conversion failed'));
                }, mimeType, quality);
            };
            img.onerror = () => reject(new Error('Image load failed'));
            img.src = URL.createObjectURL(file);
        });
    },

    downloadZip: function () {
        if (!this.state.zip) return;

        const originalText = this.btnDownloadZip.innerHTML;
        this.btnDownloadZip.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Zipping...';

        this.state.zip.generateAsync({ type: "blob" }).then((content) => {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(content);
            link.download = "converted_images.zip";
            link.click();

            this.btnDownloadZip.innerHTML = originalText;
        });
    }
};


