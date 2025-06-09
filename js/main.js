import { InputHandler } from './components/input-handler.js';
import { OutputPanel } from './components/output-panel.js';
import { HistoryManager } from './components/history-manager.js';
import { StorageManager } from './utils/storage.js';
import { ThemeApplicator } from './components/theme-applicator.js';

class ThemeGeneratorApp {
    constructor() {
        this.storageManager = new StorageManager();
        this.init();
    }

    async init() {
        // Load CSS for components
        await this.loadComponentStyles();
        
        // Initialize components
        this.inputHandler = new InputHandler();
        this.outputPanel = new OutputPanel();
        this.historyManager = new HistoryManager(this.storageManager);
        this.themeApplicator = new ThemeApplicator();

        // Setup event listeners
        this.setupEventListeners();

        // Render components
        this.render();

        // Load history
        await this.historyManager.loadHistory();
    }

    async loadComponentStyles() {
        const styles = [
            'styles/components/input-panel.css',
            'styles/components/output-panel.css',
            'styles/components/history-panel.css'
        ];

        const loadPromises = styles.map(href => {
            return new Promise((resolve, reject) => {
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = href;
                link.onload = resolve;
                link.onerror = reject;
                document.head.appendChild(link);
            });
        });

        await Promise.all(loadPromises);
    }

    setupEventListeners() {
        // Listen for theme generation events
        document.addEventListener('themeGenerated', (event) => {
            this.outputPanel.displayTheme(event.detail);
            this.historyManager.addToHistory(event.detail);
            this.themeApplicator.setCurrentTheme(event.detail);
        });

        // Listen for history selection events
        document.addEventListener('historyItemSelected', (event) => {
            this.outputPanel.displayTheme(event.detail);
            this.themeApplicator.setCurrentTheme(event.detail);
        });

        // Listen for regeneration requests
        document.addEventListener('regenerateTheme', (event) => {
            this.inputHandler.regenerateTheme(event.detail);
        });

        // Listen for theme toggle button
        const toggleBtn = document.getElementById('toggle-theme-btn');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                this.themeApplicator.toggleTheme();
            });
        }
    }

    render() {
        // Render input panel
        const inputPanel = document.getElementById('input-panel');
        inputPanel.innerHTML = this.inputHandler.render();
        this.inputHandler.bindEvents();

        // Render output panel
        const outputPanel = document.getElementById('output-panel');
        outputPanel.innerHTML = this.outputPanel.render();
        this.outputPanel.bindEvents();

        // Render history panel
        const historyPanel = document.getElementById('history-panel');
        historyPanel.innerHTML = this.historyManager.render();
        this.historyManager.bindEvents();
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ThemeGeneratorApp();
});