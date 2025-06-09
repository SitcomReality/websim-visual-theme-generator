import { OutputFormatter } from './output-formatter.js';
import { ClipboardManager } from './clipboard-manager.js';

export class OutputPanel {
    constructor() {
        this.outputFormatter = new OutputFormatter();
        this.clipboardManager = new ClipboardManager();
        this.currentTheme = null;
    }

    render() {
        return `
            <div class="output-panel">
                <h2>Your Generated Theme</h2>
                <div id="theme-content">
                    ${this.renderEmptyState()}
                </div>
            </div>
        `;
    }

    renderEmptyState() {
        return `
            <div class="empty-state">
                <div class="empty-icon">🎨</div>
                <h3>No theme generated yet</h3>
                <p>Enter a description or upload an image to generate your visual theme.</p>
            </div>
        `;
    }

    renderLoadingState() {
        return `
            <div class="loading-state">
                <div class="loading-spinner"></div>
                <h3>Generating your theme...</h3>
                <p>Creating colors, typography, and style guidelines.</p>
            </div>
        `;
    }

    displayTheme(theme) {
        this.currentTheme = theme;
        const content = document.getElementById('theme-content');
        content.innerHTML = this.renderTheme(theme);
        this.bindThemeEvents();
    }

    renderTheme(theme) {
        return `
            <div class="theme-display">
                <div class="theme-header">
                    <h3>${theme.name}</h3>
                    <p>${theme.description}</p>
                    <div class="theme-mood">Mood: <strong>${theme.mood}</strong></div>
                </div>

                ${this.renderColorsSection(theme.colors)}
                ${theme.typography ? this.renderTypographySection(theme.typography) : ''}
                ${this.renderStyleSection(theme)}
                
                <div class="export-buttons">
                    <button class="export-btn" data-action="export-css">Export CSS</button>
                    <button class="export-btn" data-action="export-scss">Export SCSS</button>
                    <button class="export-btn" data-action="export-json">Export JSON</button>
                    <button class="export-btn" data-action="export-complete">Export Complete</button>
                </div>
            </div>
        `;
    }

    renderColorsSection(colors) {
        return `
            <div class="theme-section">
                <h3>
                    Color Palette 
                    <button class="copy-section-btn" data-section="colors">Copy All</button>
                </h3>
                <div class="colors-grid">
                    ${colors.map(color => this.renderColorItem(color)).join('')}
                </div>
            </div>
        `;
    }

    renderColorItem(color) {
        return `
            <div class="color-item">
                <div class="color-display" style="background-color: ${color.hex}"></div>
                <div class="color-name">${color.name}</div>
                <div class="color-usage">${color.usage}</div>
                <div class="color-values">
                    <div class="color-value">
                        <span>HEX</span>
                        <button class="copy-value-btn" data-value="${color.hex}">
                            ${color.hex}
                        </button>
                    </div>
                    <div class="color-value">
                        <span>HSL</span>
                        <button class="copy-value-btn" data-value="${color.hsl}">
                            ${color.hsl}
                        </button>
                    </div>
                    <div class="color-value">
                        <span>RGB</span>
                        <button class="copy-value-btn" data-value="${color.rgb}">
                            ${color.rgb}
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderTypographySection(typography) {
        return `
            <div class="theme-section">
                <h3>
                    Typography 
                    <button class="copy-section-btn" data-section="typography">Copy All</button>
                </h3>
                <div class="typography-section">
                    ${typography.map(font => this.renderFontItem(font)).join('')}
                </div>
            </div>
        `;
    }

    renderFontItem(font) {
        return `
            <div class="font-item">
                <div class="font-preview">
                    <div class="font-name">${font.name}</div>
                    <div class="font-usage">${font.usage}</div>
                    <div class="font-sample" style="font-family: '${font.family}', ${font.category}">
                        The quick brown fox jumps over the lazy dog
                    </div>
                    <div class="font-details">
                        <strong>Family:</strong> ${font.family}<br>
                        <strong>Category:</strong> ${font.category}<br>
                        <strong>Weights:</strong> ${font.weights.join(', ')}
                    </div>
                </div>
            </div>
        `;
    }

    renderStyleSection(theme) {
        const hasSpacing = theme.spacing && (theme.spacing.scale || theme.spacing.baseUnit);
        const hasStyle = theme.style && (theme.style.borderRadius || theme.style.shadows || theme.style.overall);
        
        if (!hasSpacing && !hasStyle) return '';

        return `
            <div class="theme-section">
                <h3>
                    Style Guidelines 
                    <button class="copy-section-btn" data-section="styles">Copy All</button>
                </h3>
                <div class="style-guidelines">
                    ${hasSpacing ? `
                        <div class="guideline-item">
                            <strong>Spacing Scale:</strong> ${theme.spacing.scale || 'Not specified'}<br>
                            <strong>Base Unit:</strong> ${theme.spacing.baseUnit || 'Not specified'}
                        </div>
                    ` : ''}
                    ${hasStyle ? `
                        <div class="guideline-item">
                            ${theme.style.borderRadius ? `<strong>Border Radius:</strong> ${theme.style.borderRadius}<br>` : ''}
                            ${theme.style.shadows ? `<strong>Shadows:</strong> ${theme.style.shadows}<br>` : ''}
                            ${theme.style.overall ? `<strong>Overall Style:</strong> ${theme.style.overall}` : ''}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }

    bindEvents() {
        // This will be called when the panel is first rendered
    }

    bindThemeEvents() {
        // Copy individual values
        document.querySelectorAll('.copy-value-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const value = e.target.dataset.value;
                this.outputFormatter.copyToClipboard(value, `Copied ${value}!`);
            });
        });

        // Copy sections
        document.querySelectorAll('.copy-section-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const section = e.target.dataset.section;
                this.copySectionData(section);
            });
        });

        // Export buttons
        document.querySelectorAll('.export-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.target.dataset.action;
                this.handleExport(action);
            });
        });

        // Load Google Fonts
        this.loadThemeFonts();
    }

    async copySectionData(section) {
        if (!this.currentTheme) return;

        let content = '';
        
        switch (section) {
            case 'colors':
                content = this.outputFormatter.formatColorsForExport(this.currentTheme.colors, 'css');
                break;
            case 'typography':
                content = this.outputFormatter.formatTypographyForExport(this.currentTheme.typography, 'css');
                break;
            case 'styles':
                content = this.generateStylesCSS();
                break;
        }

        await this.outputFormatter.copyToClipboard(content, `${section} copied to clipboard!`);
    }

    generateStylesCSS() {
        if (!this.currentTheme) return '';

        let css = ':root {\n';
        
        if (this.currentTheme.spacing) {
            if (this.currentTheme.spacing.scale) {
                css += `  --spacing-scale: ${this.currentTheme.spacing.scale};\n`;
            }
            if (this.currentTheme.spacing.baseUnit) {
                css += `  --spacing-base: ${this.currentTheme.spacing.baseUnit};\n`;
            }
        }
        
        if (this.currentTheme.style) {
            if (this.currentTheme.style.borderRadius) {
                css += `  --border-radius: ${this.currentTheme.style.borderRadius};\n`;
            }
        }
        
        css += '}';
        return css;
    }

    async handleExport(action) {
        if (!this.currentTheme) return;

        let content = '';
        let filename = '';

        switch (action) {
            case 'export-css':
                content = this.outputFormatter.formatColorsForExport(this.currentTheme.colors, 'css');
                filename = `${this.currentTheme.name.toLowerCase().replace(/\s+/g, '-')}-colors.css`;
                break;
            case 'export-scss':
                content = this.outputFormatter.formatColorsForExport(this.currentTheme.colors, 'scss');
                filename = `${this.currentTheme.name.toLowerCase().replace(/\s+/g, '-')}-colors.scss`;
                break;
            case 'export-json':
                content = this.outputFormatter.formatColorsForExport(this.currentTheme.colors, 'json');
                filename = `${this.currentTheme.name.toLowerCase().replace(/\s+/g, '-')}-theme.json`;
                break;
            case 'export-complete':
                content = this.outputFormatter.formatCompleteTheme(this.currentTheme);
                filename = `${this.currentTheme.name.toLowerCase().replace(/\s+/g, '-')}-complete-theme.css`;
                break;
        }

        this.downloadFile(content, filename);
    }

    downloadFile(content, filename) {
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.outputFormatter.showToast(`Downloaded ${filename}!`);
    }

    loadThemeFonts() {
        if (!this.currentTheme || !this.currentTheme.typography) return;

        this.currentTheme.typography.forEach(font => {
            if (font.googleFontUrl) {
                this.loadGoogleFont(font.googleFontUrl);
            }
        });
    }

    loadGoogleFont(url) {
        if (!url) return;

        // Make it robust enough for @import or direct URLs
        let href = url;
        if (url.startsWith('@import')) {
            const match = url.match(/url\("(.+?)"\)/);
            if (match) href = match[1];
        }

        // Check if font is already loaded
        const existingLink = document.querySelector(`link[href="${href}"]`);
        if (existingLink) return;

        const link = document.createElement('link');
        link.href = href;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
    }
}