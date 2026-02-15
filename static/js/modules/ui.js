window.App = window.App || {};

window.App.UI = {
    init: function () {
        this.cacheDOM();
        this.bindEvents();
        this.initMobileNav(); // Initialize Mobile Navigation
        this.setupCustomDropdowns();
        this.handleHashRouting(); // Check URL hash
        console.log("UI Module Initialized");
    },

    handleHashRouting: function () {
        const hash = window.location.hash.substring(1);
        if (hash) {
            const navItem = document.querySelector(`.mobile-bottom-nav .nav-item[data-view="${hash}"]`);
            if (navItem) navItem.click();
        }
    },

    // ... cacheDOM and bindEvents ...

    initMobileNav: function () {
        const navItems = document.querySelectorAll('.mobile-bottom-nav .nav-item');
        const isApp = document.getElementById('dashboard-app'); // More robust check

        navItems.forEach(item => {
            // Clone to remove old listeners (Nuclear option to prevent double-binding)
            const newItem = item.cloneNode(true);
            item.parentNode.replaceChild(newItem, item);
        });

        // Re-select fresh items
        const newNavItems = document.querySelectorAll('.mobile-bottom-nav .nav-item');

        newNavItems.forEach(item => {
            item.addEventListener('click', (e) => {
                const view = item.dataset.view;

                // 1. LANDING PAGE Context
                if (!isApp) {
                    // Logic: If link is hash-based (#editor) or home, let it navigate naturally.
                    // preventDefault only if it's a dummy link (shouldn't be in this case)
                    if (view !== 'home' && item.getAttribute('href').startsWith('tools.html')) {
                        return; // Allow navigation to tools.html
                    }
                    if (view === 'home') {
                        e.preventDefault(); // Already here
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                    return;
                }

                // 2. APP CONTEXT
                e.preventDefault();

                // Home -> Go back to Landing
                if (view === 'home') {
                    window.location.href = 'index.html';
                    return;
                }

                // App Navigation
                newNavItems.forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');

                // Scroll to top when switching views
                window.scrollTo(0, 0);

                this.switchView(item);
            });
        });
    },

    setupCustomDropdowns: function () {
        const wrappers = document.querySelectorAll('.custom-select-wrapper');

        wrappers.forEach(wrapper => {
            const select = wrapper.querySelector('.custom-select');
            const trigger = wrapper.querySelector('.custom-select__trigger');
            const triggerText = trigger.querySelector('span');
            const options = wrapper.querySelectorAll('.custom-option');
            const hiddenInput = wrapper.querySelector('input[type="hidden"]');

            // Toggle Dropdown
            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                // Close other open dropdowns
                document.querySelectorAll('.custom-select.open').forEach(s => {
                    if (s !== select) s.classList.remove('open');
                });
                select.classList.toggle('open');
            });

            // Option Selection
            options.forEach(option => {
                option.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const value = option.dataset.value;
                    const text = option.textContent;

                    // Update UI
                    triggerText.textContent = text;
                    options.forEach(o => o.classList.remove('selected'));
                    option.classList.add('selected');
                    select.classList.remove('open');

                    // Update Hidden Input
                    if (hiddenInput) {
                        hiddenInput.value = value;
                        // Dispatch change event if needed for other listeners
                        hiddenInput.dispatchEvent(new Event('change'));
                    }
                });
            });
        });

        // Close when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.custom-select-wrapper')) {
                document.querySelectorAll('.custom-select.open').forEach(s => s.classList.remove('open'));
            }
        });
    },

    cacheDOM: function () {
        this.sidebarToggle = document.getElementById('sidebar-toggle');
        this.dashboardApp = document.getElementById('dashboard-app');
        this.navItems = document.querySelectorAll('.nav-item');
        this.sidebarNavItems = document.querySelectorAll('.sidebar-menu .nav-item'); // Fixed: Added missing selection

        // Views
        this.viewEditor = document.getElementById('view-editor');
        this.viewAnalyzer = document.getElementById('view-analyzer');
        this.viewConverter = document.getElementById('view-converter');

        // Right Panel Sections
        this.rightPanelTitle = document.getElementById('panel-title');
        this.editorTools = document.getElementById('editor-tools');
        this.analyzerReport = document.getElementById('analyzer-report');
        this.converterTools = document.getElementById('converter-tools');
        this.converterFooter = document.getElementById('converter-footer');
        this.editorFooter = document.getElementById('editor-footer');

        // Tabs
        this.tabBtns = document.querySelectorAll('.tab-btn');
        this.tabContents = document.querySelectorAll('.tab-content');

        // Map Elements (if any)
        this.btnOpenMap = document.getElementById('btn-open-map');
    },

    bindEvents: function () {
        // Sidebar Toggle
        if (this.sidebarToggle) {
            this.sidebarToggle.addEventListener('click', () => {
                const container = document.querySelector('.dashboard-container');
                container.classList.toggle('collapsed-mode');
            });
        }

        // Right Panel Toggle (Unified)
        const togglePanelBtn = document.getElementById('right-panel-toggle');
        if (togglePanelBtn) {
            togglePanelBtn.addEventListener('click', () => {
                const rightPanel = document.querySelector('.right-panel');
                const dashboardContainer = document.querySelector('.dashboard-container');
                /* Rotate icon logic handled via CSS */

                if (rightPanel && dashboardContainer) {
                    rightPanel.classList.toggle('closed');
                    dashboardContainer.classList.toggle('panel-closed');
                }
            });
        }

        // Navigation (View Switching) - SIDEBAR ONLY
        this.sidebarNavItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchView(item);
            });
        });

        // Tabs (Editor Panel)
        this.tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.tabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const tabId = btn.dataset.tab;
                this.tabContents.forEach(c => c.classList.add('hidden'));
                document.getElementById(`tab-${tabId}`).classList.remove('hidden');

                // Refresh map if switching to EXIF tab?
                if (tabId === 'exif' && window.App.initMap) {
                    setTimeout(() => window.App.initMap(), 100);
                }
            });
        });
    },

    switchView: function (item) {
        const view = item.dataset.view;
        console.log(`Switching View to: ${view}`);

        // Sync Active State across ALL nav items (Sidebar + Mobile)
        const allNavItems = document.querySelectorAll('.nav-item');
        allNavItems.forEach(n => {
            if (n.dataset.view === view) {
                n.classList.add('active');
            } else {
                n.classList.remove('active');
            }
        });

        // 1. Hide All Main Views
        if (this.viewEditor) this.viewEditor.classList.add('hidden');
        if (this.viewAnalyzer) this.viewAnalyzer.classList.add('hidden');
        if (this.viewConverter) this.viewConverter.classList.add('hidden');

        // 2. Hide All Right Panel Content (Force Hide)
        const hide = (el) => { if (el) { el.classList.add('hidden'); el.style.display = 'none'; } };
        const show = (el) => { if (el) { el.classList.remove('hidden'); el.style.display = 'block'; } };

        hide(this.editorTools);
        hide(this.analyzerReport);
        hide(this.converterTools);
        hide(this.converterFooter);
        hide(this.editorFooter);

        // Hide dynamic placeholders
        const editorPlaceholder = document.getElementById('editor-placeholder');
        if (editorPlaceholder) hide(editorPlaceholder);

        // --- NEW: Mobile Flow Enforcement ---
        // Always close the right panel when switching views on mobile
        // This ensures the user sees the "Main Content" (Ads/Upload) first
        const rightPanel = document.querySelector('.right-panel');
        if (rightPanel && window.innerWidth <= 768) {
            rightPanel.classList.add('closed');
            rightPanel.style.right = '-100%';
            // Reset z-index if it was raised
            rightPanel.style.zIndex = '';
        }

        // 3. Show Active View & Panel
        if (view === 'editor') {
            if (this.viewEditor) this.viewEditor.classList.remove('hidden');
            if (this.rightPanelTitle) this.rightPanelTitle.innerHTML = '<i class="fa-solid fa-sliders"></i> Image Details';

            // Show placeholder if no image selected, otherwise show tools
            if (!window.App.State.selectedId) {
                if (editorPlaceholder) show(editorPlaceholder);
            } else {
                show(this.editorTools);
                show(this.editorFooter);
            }

        } else if (view === 'analyzer') {
            if (this.viewAnalyzer) this.viewAnalyzer.classList.remove('hidden');
            if (this.rightPanelTitle) this.rightPanelTitle.innerHTML = '<i class="fa-solid fa-chart-pie"></i> Analysis Report';

            show(this.analyzerReport);
            // Analyzer note: Triggering analysis usually opens the panel later

        } else if (view === 'converter') {
            if (this.viewConverter) this.viewConverter.classList.remove('hidden');
            if (this.rightPanelTitle) this.rightPanelTitle.innerHTML = '<i class="fa-solid fa-gears"></i> Converter Tools';

            show(this.converterTools);
            show(this.converterFooter);

            // Initialize Converter if needed
            if (window.converter && !window.converter.initialized) {
                try {
                    window.converter.init();
                    window.converter.initialized = true;
                } catch (e) { console.error("Converter init failed", e); }
            }
        }
    }
};
