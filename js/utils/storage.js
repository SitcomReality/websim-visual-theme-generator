export class StorageManager {
    constructor() {
        this.storageKey = 'theme-generator-history';
        this.settingsKey = 'theme-generator-settings';
    }

    async saveHistory(history) {
        try {
            const data = JSON.stringify(history);
            localStorage.setItem(this.storageKey, data);
            return true;
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            return false;
        }
    }

    async getHistory() {
        try {
            const data = localStorage.getItem(this.storageKey);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return [];
        }
    }

    async clearHistory() {
        try {
            localStorage.removeItem(this.storageKey);
            return true;
        } catch (error) {
            console.error('Error clearing localStorage:', error);
            return false;
        }
    }

    async saveSettings(settings) {
        try {
            const data = JSON.stringify(settings);
            localStorage.setItem(this.settingsKey, data);
            return true;
        } catch (error) {
            console.error('Error saving settings:', error);
            return false;
        }
    }

    async getSettings() {
        try {
            const data = localStorage.getItem(this.settingsKey);
            return data ? JSON.parse(data) : this.getDefaultSettings();
        } catch (error) {
            console.error('Error reading settings:', error);
            return this.getDefaultSettings();
        }
    }

    getDefaultSettings() {
        return {
            defaultColorFormat: 'hex',
            autoLoadFonts: true,
            historyLimit: 50,
            exportFormat: 'css'
        };
    }

    async exportData() {
        const history = await this.getHistory();
        const settings = await this.getSettings();
        
        return {
            version: '1.0',
            exportDate: new Date().toISOString(),
            history: history,
            settings: settings
        };
    }

    async importData(data) {
        try {
            if (data.history) {
                await this.saveHistory(data.history);
            }
            
            if (data.settings) {
                await this.saveSettings(data.settings);
            }
            
            return true;
        } catch (error) {
            console.error('Error importing data:', error);
            return false;
        }
    }

    getStorageInfo() {
        const history = localStorage.getItem(this.storageKey);
        const settings = localStorage.getItem(this.settingsKey);
        
        const historySize = history ? new Blob([history]).size : 0;
        const settingsSize = settings ? new Blob([settings]).size : 0;
        
        return {
            historySize: this.formatBytes(historySize),
            settingsSize: this.formatBytes(settingsSize),
            totalSize: this.formatBytes(historySize + settingsSize),
            itemCount: history ? JSON.parse(history).length : 0
        };
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

