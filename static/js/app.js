// Main Application Entry Point
window.App = window.App || {};

// Shared State
window.App.State = {
    images: [],
    selectedId: null
};

window.App.init = function () {
    console.log("Initializing Image SEO Tool (Modular)...");

    // Initialize UI (Navigation, Tabs)
    if (window.App.UI) window.App.UI.init();

    // Initialize Editor Module
    if (window.App.Editor) window.App.Editor.init();

    // Initialize Analyzer Module
    if (window.App.Analyzer) window.App.Analyzer.init();

    // Initialize Map (if applicable, legacy logic kept here or moved to separate Map module later)
    setTimeout(() => {
        if (window.App.initMap) window.App.initMap();
    }, 500);

    // Initial View State
    // Force Editor active state on load
    const editorNav = document.querySelector('.nav-item[data-view="editor"]');
    if (editorNav && window.App.UI) {
        window.App.UI.switchView(editorNav);
    }

    // Hide Preloader
    const preloader = document.getElementById('preloader');
    if (preloader) {
        setTimeout(() => {
            preloader.style.opacity = '0';
            setTimeout(() => { preloader.remove(); }, 500);
        }, 500);
    }
};

// Map Logic (Kept global for now as it's separate from main modules)
window.App.initMap = function () {
    // ... (Keep existing map initialization logic if needed, or stub it) ...
    // Since map was "Removed as per user request" in task.md but code still had it, 
    // I will keep the placeholder or basic logic if it exists, roughly.
    // Based on previous app.js, it had event listeners for map.
    // If map features are disabled/removed, we might just leave this empty to be safe.
};

document.addEventListener('DOMContentLoaded', () => {
    window.App.init();
});
