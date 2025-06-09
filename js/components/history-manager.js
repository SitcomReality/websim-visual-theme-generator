import { DOMHelpers } from '../utils/dom-helpers.js';

export class HistoryManager {
    constructor(storageManager) {
        this.storageManager = storageManager;
        this.history = [];
        this.activeThemeId = null;
        this.domHelpers = new DOMHelpers();
    }

    render() {
        return `
            <div class="history-panel">
                <h2>Theme History</h2>
                <div class="history-controls">
                    <button class="clear-history-btn" id="clear-history">Clear All</button>
                </div>
                <div id="history-list" class="history-list">
                    ${this.renderHistoryList()}
                </div>
            </div>
        `;
    }

    renderHistoryList() {
        if (this.history.length === 0) {
            return this.renderEmptyHistory();
        }

        return this.history
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .map(theme => this.renderHistoryItem(theme))
            .join('');
    }

    renderEmptyHistory() {
        return `
            <div class="empty-history">
                <div class="empty-history-icon">📚</div>
                <p>No themes generated yet.<br>Your theme history will appear here.</p>
            </div>
        `;
    }

    renderHistoryItem(theme) {
        const date = new Date(theme.timestamp).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        const previewColors = theme.colors.slice(0, 5);
        const isActive = this.activeThemeId === theme.id;

        return `
            <div class="history-item ${isActive ? 'active' : ''}" data-theme-id="${theme.id}">
                <div class="history-date">${date}</div>
                <div class="history-preview">
                    ${previewColors.map(color => 
                        `<div class="history-color" style="background-color: ${color.hex}"></div>`
                    ).join('')}
                </div>
                <div class="history-prompt">
                    <strong>${theme.name}</strong><br>
                    ${theme.inputText || 'Image-based theme'}
                </div>
                <div class="history-actions">
                    <button class="history-action-btn load-theme-btn" data-theme-id="${theme.id}">
                        Load
                    </button>
                    <button class="history-action-btn regenerate-theme-btn" data-theme-id="${theme.id}">
                        Regenerate
                    </button>
                    <button class="history-action-btn delete-history-btn" data-theme-id="${theme.id}">
                        Delete
                    </button>
                </div>
            </div>
        `;
    }

    bindEvents() {
        // Clear history button
        const clearButton = document.getElementById('clear-history');
        if (clearButton) {
            clearButton.addEventListener('click', () => this.clearHistory());
        }

        // History item events
        this.bindHistoryItemEvents();
    }

    bindHistoryItemEvents() {
        const historyList = document.getElementById('history-list');
        if (!historyList) return;

        // Event delegation for history items
        historyList.addEventListener('click', (e) => {
            const themeId = e.target.dataset.themeId;
            if (!themeId) return;

            if (e.target.classList.contains('load-theme-btn')) {
                this.loadTheme(themeId);
            } else if (e.target.classList.contains('regenerate-theme-btn')) {
                this.regenerateTheme(themeId);
            } else if (e.target.classList.contains('delete-history-btn')) {
                this.deleteTheme(themeId);
            } else if (e.target.closest('.history-item')) {
                this.loadTheme(themeId);
            }
        });
    }

    async loadHistory() {
        try {
            this.history = await this.storageManager.getHistory() || [];
            this.refreshHistoryDisplay();
        } catch (error) {
            console.error('Error loading history:', error);
            this.history = [];
        }
    }

    async addToHistory(theme) {
        try {
            this.history.unshift(theme); // Add to beginning
            
            // Limit history to 50 items
            if (this.history.length > 50) {
                this.history = this.history.slice(0, 50);
            }

            await this.storageManager.saveHistory(this.history);
            this.setActiveTheme(theme.id);
            this.refreshHistoryDisplay();
        } catch (error) {
            console.error('Error adding to history:', error);
        }
    }

    async loadTheme(themeId) {
        const theme = this.history.find(t => t.id === themeId);
        if (!theme) return;

        this.setActiveTheme(themeId);
        this.refreshHistoryDisplay();

        // Dispatch event to load theme in output panel
        document.dispatchEvent(new CustomEvent('historyItemSelected', {
            detail: theme
        }));
    }

    async regenerateTheme(themeId) {
        const theme = this.history.find(t => t.id === themeId);
        if (!theme) return;

        // Dispatch event to regenerate theme
        document.dispatchEvent(new CustomEvent('regenerateTheme', {
            detail: theme
        }));
    }

    async deleteTheme(themeId) {
        if (!confirm('Are you sure you want to delete this theme?')) return;

        try {
            this.history = this.history.filter(t => t.id !== themeId);
            
            if (this.activeThemeId === themeId) {
                this.activeThemeId = null;
            }

            await this.storageManager.saveHistory(this.history);
            this.refreshHistoryDisplay();
        } catch (error) {
            console.error('Error deleting theme:', error);
        }
    }

    async clearHistory() {
        if (!confirm('Are you sure you want to clear all theme history?')) return;

        try {
            this.history = [];
            this.activeThemeId = null;
            await this.storageManager.saveHistory(this.history);
            this.refreshHistoryDisplay();
        } catch (error) {
            console.error('Error clearing history:', error);
        }
    }

    setActiveTheme(themeId) {
        this.activeThemeId = themeId;
    }

    refreshHistoryDisplay() {
        const historyList = document.getElementById('history-list');
        if (historyList) {
            historyList.innerHTML = this.renderHistoryList();
            this.bindHistoryItemEvents();
        }
    }

    getThemeById(themeId) {
        return this.history.find(t => t.id === themeId);
    }

    exportHistory() {
        const exportData = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            themes: this.history
        };

        const content = JSON.stringify(exportData, null, 2);
        const blob = new Blob([content], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `theme-history-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async importHistory(file) {
        try {
            const text = await file.text();
            const data = JSON.parse(text);
            
            if (data.themes && Array.isArray(data.themes)) {
                // Merge with existing history
                const newThemes = data.themes.filter(theme => 
                    !this.history.some(existing => existing.id === theme.id)
                );
                
                this.history = [...newThemes, ...this.history].slice(0, 50);
                await this.storageManager.saveHistory(this.history);
                this.refreshHistoryDisplay();
                
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Error importing history:', error);
            return false;
        }
    }
}

