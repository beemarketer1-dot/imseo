window.App = window.App || {};

window.App.Editor = {
    init: function () {
        this.cacheDOM();
        this.bindEvents();
        // Show placeholder initially if no image selected
        if (!window.App.State.selectedId) {
            this.showPlaceholder();
        }
        console.log("Editor Module Initialized");
    },

    showPlaceholder: function () {
        // Force hide tools
        if (this.editorTools) {
            this.editorTools.classList.add('hidden');
            this.editorTools.style.display = 'none';
        }
        if (this.editorFooter) {
            this.editorFooter.classList.add('hidden');
            this.editorFooter.style.display = 'none';
        }
        if (this.editorPreviewContainer) {
            this.editorPreviewContainer.classList.add('hidden');
            this.editorPreviewContainer.style.display = 'none';
        }

        // Check if placeholder exists, else create it
        let placeholder = document.getElementById('editor-placeholder');
        if (!placeholder) {
            placeholder = document.createElement('div');
            placeholder.id = 'editor-placeholder';
            placeholder.innerHTML = `
                <div class="placeholder-text" style="color:var(--text-muted); text-align:center; padding:40px 20px;">
                    <i class="fa-solid fa-image" style="font-size:3rem; margin-bottom:15px; opacity:0.5;"></i>
                    <p>Select an image from the list to edit details.</p>
                </div>
            `;
            // Insert before editorTools
            if (this.editorTools && this.editorTools.parentNode) {
                this.editorTools.parentNode.insertBefore(placeholder, this.editorTools);
            }
        } else {
            placeholder.classList.remove('hidden');
            placeholder.style.display = 'block'; // Ensure visible
        }
    },

    hidePlaceholder: function () {
        const placeholder = document.getElementById('editor-placeholder');
        if (placeholder) {
            placeholder.classList.add('hidden');
            placeholder.style.display = 'none';
        }
        if (this.editorTools) {
            this.editorTools.classList.remove('hidden');
            this.editorTools.style.display = ''; // Clear inline style (restore css)
        }
        if (this.editorFooter) {
            this.editorFooter.classList.remove('hidden');
            this.editorFooter.style.display = ''; // Clear inline style
        }
    },

    cacheDOM: function () {
        this.uploadZone = document.getElementById('upload-zone');
        this.fileInput = document.getElementById('file-input');
        this.imageList = document.getElementById('image-list');
        this.rightPanelTitle = document.getElementById('panel-title');

        // Editor Panel Elements
        this.editorTools = document.getElementById('editor-tools');
        this.editorFooter = document.getElementById('editor-footer');

        // --- NEW: Editor Preview Container ---
        // Dynamically add a preview container to the top of editorTools if not exists
        if (this.editorTools && !document.getElementById('editor-preview-container')) {
            const previewContainer = document.createElement('div');
            previewContainer.id = 'editor-preview-container';
            previewContainer.className = 'editor-preview-container hidden';
            previewContainer.innerHTML = `
                <div class="glass-card" style="padding:15px; margin-bottom:20px; text-align:center; position:relative;">
                    <img id="editor-preview-img" src="" alt="Preview" style="max-height:200px; max-width:100%; border-radius:8px; object-fit:contain; box-shadow:0 4px 15px rgba(0,0,0,0.3);">
                    <div style="margin-top:10px; font-size:0.85rem; color:var(--text-muted);">
                        <span id="preview-dims"></span> &bull; <span id="preview-size"></span>
                    </div>
                </div>
             `;
            this.editorTools.insertBefore(previewContainer, this.editorTools.firstChild);
        }
        this.editorPreviewContainer = document.getElementById('editor-preview-container');
        this.editorPreviewImg = document.getElementById('editor-preview-img');
        this.previewDims = document.getElementById('preview-dims');
        this.previewSize = document.getElementById('preview-size');

        // Inputs
        this.inpFilename = document.getElementById('inp-filename');
        this.inpAlt = document.getElementById('inp-alt');
        this.inpTitle = document.getElementById('inp-title');
        this.inpCaption = document.getElementById('inp-caption');
        this.inpDescription = document.getElementById('inp-description');
        this.inpKeywords = document.getElementById('inp-keywords');
        this.inpAuthor = document.getElementById('inp-author');
        this.inpCopyright = document.getElementById('inp-copyright');
        this.inpGeo = document.getElementById('inp-geo');
        this.inpSchema = document.getElementById('inp-schema'); // Schema Output

        // Camera Options
        this.chkCameraOptions = document.getElementById('chk-camera-options');
        this.cameraOptionsContainer = document.getElementById('camera-options-container');

        // Buttons
        this.btnSave = document.getElementById('btn-save');
        this.btnDownload = document.getElementById('btn-download');
        this.btnDownloadAll = document.getElementById('btn-download-all'); // Located in editor-footer

        // View Toggles (List/Grid) for Editor
        this.btnViewList = document.getElementById('btn-view-list');
        this.btnViewGrid = document.getElementById('btn-view-grid');
    },

    bindEvents: function () {
        // ... (Previous existing bindEvents content) ...

        // Editor Upload
        if (this.uploadZone) {
            this.uploadZone.addEventListener('click', () => this.fileInput.click());
            this.uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); this.uploadZone.classList.add('dragover'); });
            this.uploadZone.addEventListener('dragleave', () => this.uploadZone.classList.remove('dragover'));
            this.uploadZone.addEventListener('drop', (e) => {
                e.preventDefault();
                this.uploadZone.classList.remove('dragover');
                this.handleFiles(e.dataTransfer.files);
            });
            this.fileInput.addEventListener('change', (e) => this.handleFiles(e.target.files));
        }

        // --- NEW: Event Delegation for Image List ---
        if (this.imageList) {
            this.imageList.addEventListener('click', (e) => {
                const card = e.target.closest('.image-card');
                const toggleBtn = e.target.closest('.btn-toggle-editor');

                // 1. Handle Delete
                if (delBtn) {
                    e.stopPropagation();
                    const id = parseFloat(delBtn.dataset.id);
                    this.deleteImage(id);
                    return;
                }

                // 2. Handle Toggle / Select
                if (toggleBtn) {
                    e.stopPropagation();
                    const id = parseFloat(toggleBtn.dataset.id);
                    this.selectImage(id); // SelectImage now handles the moving
                    return;
                }

                // 3. Handle Card Click (Select)
                if (card) {
                    const id = parseFloat(card.dataset.id);
                    this.selectImage(id);
                }
            });
        }

        // Action Buttons
        if (this.btnSave) {
            this.btnSave.addEventListener('click', () => this.saveMetadata());
        }
        if (this.btnDownloadAll) {
            this.btnDownloadAll.addEventListener('click', () => this.handleDownloadAll());
        }

        // Input Changes (Real-time update)
        const inputs = ['inp-filename', 'inp-alt', 'inp-title', 'inp-caption', 'inp-description', 'inp-keywords', 'inp-author', 'inp-copyright', 'inp-geo'];
        inputs.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('input', (e) => this.updateImageDetails(e));
        });
    },

    // ... (Other methods) ...

    handleFiles: function (files) {
        if (!files || files.length === 0) return;

        Array.from(files).forEach(file => {
            // Validate Image
            if (!file.type.match('image.*')) {
                alert("Only images are allowed!");
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                const id = Date.now() + Math.random(); // Unique ID

                const newImg = {
                    id: id,
                    file: file,
                    src: e.target.result,
                    name: file.name,
                    size: (file.size / 1024).toFixed(2) + ' KB',
                    type: file.type,
                    // Metadata defaults
                    alt: '',
                    title: '',
                    caption: '',
                    description: '',
                    keywords: '',
                    author: '',
                    copyright: '',
                    geo: ''
                };

                window.App.State.images.push(newImg);
                this.renderImageList();

                // Select the first image if it's the only one
                if (window.App.State.images.length === 1) {
                    this.selectImage(id);
                }
            };
            reader.readAsDataURL(file);
        });
    },

    renderImageList: function () {
        // RESCUE TOOLS: Before wiping the list, ensure editor tools are safe in the panel
        // This prevents them being detached if they were legitimately inside a card (accordion mode)
        // or if generic DOM thrashing occurs.
        const rightPanel = document.querySelector('.right-panel');
        const panelContent = rightPanel ? rightPanel.querySelector('.panel-scroll-content') : null;

        if (this.editorTools && !document.body.contains(this.editorTools)) {
            // It's already detached or in a fragment about to be deleted
            console.warn("Rescue: Editor Tools were detached. Re-attaching to Panel.");
            if (panelContent) panelContent.appendChild(this.editorTools);
        } else if (this.editorTools && this.imageList.contains(this.editorTools)) {
            // It is inside the list! Move it out before we wipe the list.
            console.log("Rescue: Moving Editor Tools out of Image List before render.");
            if (panelContent) panelContent.appendChild(this.editorTools);
        }

        if (this.editorFooter && this.imageList.contains(this.editorFooter)) {
            if (panelContent) panelContent.appendChild(this.editorFooter);
        }

        this.imageList.innerHTML = '';

        // Handle Download All Visibility
        if (this.btnDownloadAll) {
            this.btnDownloadAll.classList.add('hidden');
        }

        window.App.State.images.forEach(img => {
            const div = document.createElement('div');
            // Add data-id for delegation
            div.className = `image-card glass-card ${window.App.State.selectedId === img.id ? 'selected' : ''}`;
            div.dataset.id = img.id;

            // Mobile-optimized Card Structure
            div.innerHTML = `
                <div class="card-main-row" style="display:flex; align-items:center; gap:15px; width:100%;">
                    <div class="img-thumbnail">
                        <img src="${img.src}" alt="${img.alt}">
                        <button class="delete-btn-overlay" data-id="${img.id}">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                    <div class="img-details" style="flex:1;">
                        <!-- Name removed per user request -->
                    </div>
                    <button class="btn-toggle-editor" data-id="${img.id}">
                        <i class="fa-solid fa-chevron-down"></i>
                    </button>
                </div>
            `;
            // No individual listeners needed (delegation handles it)
            this.imageList.appendChild(div);
        });

        // Show Download All if applicable
        if (this.btnDownloadAll && window.App.State.images.length > 1) {
            // ...
        }
    },

    deleteImage: function (id) {
        window.App.State.images = window.App.State.images.filter(img => img.id !== id);

        if (window.App.State.selectedId === id) {
            window.App.State.selectedId = null;
            if (window.App.State.images.length > 0) {
                this.selectImage(window.App.State.images[window.App.State.images.length - 1].id);
            } else {
                this.clearInputs();
                this.showPlaceholder();
            }
        }
        this.renderImageList();
    },

    clearInputs: function () {
        if (this.inpFilename) this.inpFilename.value = '';
        if (this.inpAlt) this.inpAlt.value = '';
        if (this.inpTitle) this.inpTitle.value = '';
        if (this.inpCaption) this.inpCaption.value = '';
        if (this.inpDescription) this.inpDescription.value = '';
        if (this.inpKeywords) this.inpKeywords.value = '';
        if (this.inpAuthor) this.inpAuthor.value = '';
        if (this.inpCopyright) this.inpCopyright.value = '';
        if (this.inpGeo) this.inpGeo.value = '';
        if (this.inpSchema) this.inpSchema.value = '';
    },

    selectImage: function (id) {
        try {
            if (!window.App || !window.App.State) {
                console.error("App State not initialized");
                return;
            }
            window.App.State.selectedId = id;
            console.log("Selected Image ID:", id);

            // --- 1. MOBILE UI: FORCE PANEL OPEN FIRST (Critical Fix) ---
            // We do this EARLY so even if data population fails, the user sees the panel.
            const isMobile = window.innerWidth <= 768;
            const rightPanel = document.querySelector('.right-panel');
            const panelContent = rightPanel ? rightPanel.querySelector('.panel-scroll-content') : null;

            if (rightPanel && isMobile) {
                // Force Open Immediately
                rightPanel.classList.remove('closed');
                rightPanel.style.cssText = 'right: 0 !important; z-index: 2005 !important; display: flex !important; visibility: visible !important;';

                // Ensure Sidebar is away
                const sidebar = document.querySelector('.sidebar');
                if (sidebar) sidebar.style.left = '-280px';

                // Safety Delay (Double Tap)
                setTimeout(() => {
                    rightPanel.style.right = '0';
                }, 50);
            } else if (rightPanel) {
                // Desktop
                rightPanel.classList.remove('closed');
                rightPanel.style.right = '0';
            }

            // --- 2. RESCUE TOOLS (If needed) ---
            if (panelContent && this.editorTools && this.editorFooter) {
                if (!panelContent.contains(this.editorTools)) {
                    // console.log("Rescue: Tools missing from panel, appending...");
                    panelContent.appendChild(this.editorTools);
                    panelContent.appendChild(this.editorFooter);
                }
                // Ensure visibility
                this.editorTools.classList.remove('hidden');
                this.editorTools.style.display = 'block';
                this.editorFooter.classList.remove('hidden');
                this.editorFooter.style.display = 'block';

                if (panelContent) {
                    panelContent.style.opacity = '1';
                    panelContent.style.pointerEvents = 'auto';
                }
            }

            // --- 3. UI STATE ALIGNMENT ---
            if (this.btnDownload) this.btnDownload.classList.add('hidden');
            if (this.btnDownloadAll) this.btnDownloadAll.classList.add('hidden');

            const img = window.App.State.images.find(i => i.id === id);
            if (!img) {
                console.error("Image not found in state:", id);
                return;
            }

            // Reveal Form (Hide Placeholder)
            this.hidePlaceholder();

            // Highlight Selected Card (Visual Feedback)
            if (this.imageList) {
                const cards = this.imageList.querySelectorAll('.image-card');
                cards.forEach(c => {
                    const cardId = parseFloat(c.dataset.id);
                    if (cardId === id) {
                        c.classList.add('selected');
                        const icon = c.querySelector('.btn-toggle-editor i');
                        if (icon) icon.className = 'fa-solid fa-chevron-right';
                    } else {
                        c.classList.remove('selected');
                        const icon = c.querySelector('.btn-toggle-editor i');
                        if (icon) icon.className = 'fa-solid fa-chevron-down';
                    }
                });
            }

            // --- 4. POPULATE DATA ---
            if (this.inpFilename) this.inpFilename.value = img.name || '';
            if (this.inpAlt) this.inpAlt.value = img.alt || '';
            if (this.inpTitle) this.inpTitle.value = img.title || '';
            if (this.inpCaption) this.inpCaption.value = img.caption || '';
            if (this.inpDescription) this.inpDescription.value = img.description || '';
            if (this.inpKeywords) this.inpKeywords.value = img.keywords || '';
            if (this.inpAuthor) this.inpAuthor.value = img.author || '';
            if (this.inpCopyright) this.inpCopyright.value = img.copyright || '';
            if (this.inpGeo) this.inpGeo.value = img.geo || '';

            // Update Panel Preview
            if (this.editorPreviewContainer && this.editorPreviewImg) {
                this.editorPreviewContainer.classList.remove('hidden');
                this.editorPreviewContainer.style.display = '';
                this.editorPreviewImg.src = img.src;

                // Get dimensions
                const i = new Image();
                i.onload = () => {
                    if (this.previewDims) this.previewDims.textContent = `${i.width} x ${i.height}px`;
                };
                i.src = img.src;

                if (this.previewSize) this.previewSize.textContent = img.size || '';
            }

            this.updateSchema();

        } catch (err) {
            console.error("CRITICAL ERROR in selectImage:", err);
            // Fallback: Try to open panel anyway
            const rightPanel = document.querySelector('.right-panel');
            if (rightPanel) rightPanel.style.right = '0';
        }
    },

    updateImageDetails: function (e) {
        if (!window.App.State.selectedId) return;
        const img = window.App.State.images.find(i => i.id === window.App.State.selectedId);
        const map = {
            'inp-filename': 'name', 'inp-alt': 'alt', 'inp-title': 'title',
            'inp-caption': 'caption', 'inp-description': 'description',
            'inp-keywords': 'keywords', 'inp-author': 'author',
            'inp-copyright': 'copyright', 'inp-geo': 'geo'
        };
        const prop = map[e.target.id];
        if (prop) img[prop] = e.target.value;
    },

    processImage: function (imgObj, format) {
        // ... (Keep existing processImage logic, ensuring shared Utils usage) ...
        return new Promise((resolve, reject) => {
            if (format === 'original') {
                const ext = imgObj.name.split('.').pop().toLowerCase();
                if (ext === 'png') format = 'image/png';
                else if (ext === 'webp') format = 'image/webp';
                else format = 'image/jpeg';
            }

            const img = new Image();
            img.crossOrigin = "Anonymous";

            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                // Quality fixed at 1.0 for now, could be passed in
                let dataURL = canvas.toDataURL(format, 1.0);

                if (format === 'image/jpeg') {
                    try {
                        const zeroth = {};
                        const exif = {};
                        const gps = {};

                        if (imgObj.author) zeroth[piexif.ImageIFD.Artist] = imgObj.author;
                        if (imgObj.copyright) zeroth[piexif.ImageIFD.Copyright] = imgObj.copyright;
                        if (imgObj.title) zeroth[piexif.ImageIFD.ImageDescription] = imgObj.title;

                        if (imgObj.keywords) {
                            const k = imgObj.keywords.split('').map(x => x.charCodeAt(0));
                            zeroth[piexif.ImageIFD.XPKeywords] = k.concat([0]);
                        }

                        const exifObj = { "0th": zeroth, "Exif": exif, "GPS": gps };
                        const exifBytes = piexif.dump(exifObj);
                        dataURL = piexif.insert(exifBytes, dataURL);
                    } catch (e) { console.error("EXIF Embed Error:", e); }

                    try {
                        if (typeof XMPUtils !== 'undefined') {
                            dataURL = XMPUtils.insertXMP(dataURL, {
                                title: imgObj.title, destination: imgObj.description,
                                author: imgObj.author, copyright: imgObj.copyright,
                                keywords: imgObj.keywords, caption: imgObj.caption,
                                geo: imgObj.geo
                            });
                        }
                    } catch (e) { console.error("XMP Embed Error:", e); }
                }

                let ext = 'jpg';
                if (format === 'image/png') ext = 'png';
                if (format === 'image/webp') ext = 'webp';

                let baseName = imgObj.name;
                if (baseName.toLowerCase().match(/\.(jpg|jpeg|png|webp)$/)) {
                    baseName = baseName.substring(0, baseName.lastIndexOf('.'));
                }

                resolve({
                    dataURL: dataURL,
                    filename: `${baseName}.${ext}`
                });
            };
            img.onerror = (err) => reject(err);
            img.src = imgObj.src;
        });
    },

    saveMetadata: function () {
        if (!window.App.State.selectedId) return;
        const imgObj = window.App.State.images.find(i => i.id === window.App.State.selectedId);
        const btnSave = this.btnSave;
        const exportFormatSelect = document.getElementById('export-format');
        let format = exportFormatSelect ? exportFormatSelect.value : 'image/jpeg';

        btnSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
        btnSave.disabled = true;

        this.processImage(imgObj, format)
            .then(({ dataURL, filename: processedFilename }) => {
                this.btnDownload.classList.remove('hidden');

                let finalFilename = this.inpFilename && this.inpFilename.value ? this.inpFilename.value : processedFilename;
                let ext = 'jpg';
                if (format === 'image/png') ext = 'png';
                if (format === 'image/webp') ext = 'webp';

                if (finalFilename.toLowerCase().match(/\.(jpg|jpeg|png|webp)$/)) {
                    finalFilename = finalFilename.substring(0, finalFilename.lastIndexOf('.'));
                }
                finalFilename = `${finalFilename}.${ext}`;

                const newBtn = this.btnDownload.cloneNode(true);
                this.btnDownload.parentNode.replaceChild(newBtn, this.btnDownload);
                this.btnDownload = newBtn;

                this.btnDownload.onclick = () => {
                    const link = document.createElement('a');
                    link.href = dataURL;
                    link.download = finalFilename;
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                };

                btnSave.innerHTML = '<i class="fa-solid fa-check"></i> Metadata Embedded!';

                if (this.btnDownloadAll && window.App.State.images.length > 1) {
                    this.btnDownloadAll.classList.remove('hidden');
                }

                setTimeout(() => {
                    btnSave.innerHTML = '<i class="fa-solid fa-file-pen"></i> Embed Metadata';
                    btnSave.disabled = false;
                }, 2000);
            })
            .catch(err => {
                console.error("Processing Failed:", err);
                btnSave.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Error';
                setTimeout(() => {
                    btnSave.innerHTML = '<i class="fa-solid fa-file-pen"></i> Embed Metadata';
                    btnSave.disabled = false;
                }, 2000);
            });
    },

    handleDownloadAll: function () {
        if (!window.App.State.images || window.App.State.images.length === 0) {
            alert("No images to download.");
            return;
        }

        const zip = new JSZip();
        const folder = zip.folder("processed_images");
        const getBase64Values = (imgData) => imgData.src.split(',')[1];

        window.App.State.images.forEach((imgData) => {
            folder.file(imgData.file.name, getBase64Values(imgData), { base64: true });
        });

        zip.generateAsync({ type: "blob" })
            .then(function (content) {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(content);
                a.download = "images_bundle.zip";
                a.click();
            });
    }
};
