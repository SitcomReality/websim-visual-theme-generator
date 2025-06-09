import { ColorUtils } from '../utils/color-utils.js';

export class ThemeApplicator {
    constructor() {
        this.colorUtils = new ColorUtils();
        this.isApplied = false;
        this.currentTheme = null;
        this.styleElementId = 'dynamic-theme-styles';
        this.styleElement = null;

        this.initStyleElement();
    }

    initStyleElement() {
        this.styleElement = document.getElementById(this.styleElementId);
        if (!this.styleElement) {
            this.styleElement = document.createElement('style');
            this.styleElement.id = this.styleElementId;
            document.head.appendChild(this.styleElement);
        }
    }

    setCurrentTheme(theme) {
        this.currentTheme = theme;
        if (this.isApplied) {
            this.applyTheme(theme);
        }
    }

    toggleTheme() {
        if (this.isApplied) {
            this.resetTheme();
        } else if (this.currentTheme) {
            this.applyTheme(this.currentTheme);
        } else {
            alert("No theme is loaded. Please generate or select a theme first.");
        }
    }

    applyTheme(theme) {
        if (!theme) return;
        
        const css = this.generateThemeCss(theme);
        this.styleElement.innerHTML = css;
        this.isApplied = true;

        const toggleBtn = document.getElementById('toggle-theme-btn');
        if (toggleBtn) {
            toggleBtn.textContent = 'Reset to Default Theme';
            toggleBtn.classList.add('active');
        }
    }

    resetTheme() {
        this.styleElement.innerHTML = '';
        this.isApplied = false;
        
        const toggleBtn = document.getElementById('toggle-theme-btn');
        if (toggleBtn) {
            toggleBtn.textContent = 'Apply Theme to Page';
            toggleBtn.classList.remove('active');
        }
    }

    mapColorsToRoles(colors) {
        const roles = {};
        const sortedByLuminance = [...colors].sort((a, b) => {
            const lumA = this.colorUtils.getLuminance(a);
            const lumB = this.colorUtils.getLuminance(b);
            return lumA - lumB;
        });

        const avgLuminance = colors.reduce((sum, c) => sum + this.colorUtils.getLuminance(c), 0) / colors.length;

        if (avgLuminance > 0.5) { // Light theme
            roles.background = sortedByLuminance[sortedByLuminance.length - 1].hex;
            roles.textOnBackground = sortedByLuminance[0].hex;
            roles.surface = this.colorUtils.darken(roles.background, 0.03);
        } else { // Dark theme
            roles.background = sortedByLuminance[0].hex;
            roles.textOnBackground = sortedByLuminance[sortedByLuminance.length - 1].hex;
            roles.surface = this.colorUtils.lighten(roles.background, 0.05);
        }

        let primaryAssigned = false, secondaryAssigned = false;

        for (const color of colors) {
            const name = color.name.toLowerCase();
            const usage = color.usage.toLowerCase();

            if (!primaryAssigned && (name.includes('primary') || usage.includes('button') || usage.includes('main brand'))) {
                roles.primary = color.hex;
                roles.onPrimary = this.colorUtils.getContrastRatio(color, {hex: '#FFFFFF'}) > 3 ? '#FFFFFF' : '#000000';
                primaryAssigned = true; continue;
            }
            if (!secondaryAssigned && (name.includes('secondary') || name.includes('accent'))) {
                roles.secondary = color.hex;
                roles.onSecondary = this.colorUtils.getContrastRatio(color, {hex: '#FFFFFF'}) > 3 ? '#FFFFFF' : '#000000';
                secondaryAssigned = true; continue;
            }

            if (name.includes('background')) roles.background = color.hex;
            if (name.includes('surface') || name.includes('panel')) roles.surface = color.hex;
            if (name.includes('text') && !name.includes('on-')) roles.textOnBackground = color.hex;
            if (name.includes('heading')) roles.heading = color.hex;
            if (name.includes('border')) roles.border = color.hex;
        }

        if (!primaryAssigned) {
            const primaryColor = colors.find(c => c.hex !== roles.background && c.hex !== roles.textOnBackground) || colors[0];
            roles.primary = primaryColor.hex;
            roles.onPrimary = this.colorUtils.getContrastRatio(primaryColor, {hex: '#FFFFFF'}) > 3 ? '#FFFFFF' : '#000000';
        }
        if (!secondaryAssigned) {
            const secondaryColorCand = colors.find(c => c.hex !== roles.background && c.hex !== roles.textOnBackground && c.hex !== roles.primary);
            const secondaryColor = secondaryColorCand || { hex: roles.primary };
            roles.secondary = secondaryColor.hex;
            roles.onSecondary = this.colorUtils.getContrastRatio(secondaryColor, {hex: '#FFFFFF'}) > 3 ? '#FFFFFF' : '#000000';
        }
        if (!roles.heading) roles.heading = roles.textOnBackground;
        if (!roles.border) {
            roles.border = avgLuminance > 0.5 ? this.colorUtils.darken(roles.surface, 0.1) : this.colorUtils.lighten(roles.surface, 0.1);
        }
        
        return roles;
    }
    
    mapFontsToRoles(typography) {
        const roles = { heading: { family: 'sans-serif', url: null }, body: { family: 'sans-serif', url: null } };
        if (!typography || typography.length === 0) return roles;
        
        roles.body = { family: `"${typography[0].family}", ${typography[0].category}`, url: typography[0].googleFontUrl };
        const headingFont = typography.find(f => f.usage.toLowerCase().includes('heading'));
        roles.heading = headingFont ? { family: `"${headingFont.family}", ${headingFont.category}`, url: headingFont.googleFontUrl } : roles.body;

        return roles;
    }

    getSecondaryTextColor(textColor, surfaceColor) {
        if (!textColor || !surfaceColor) return '#666666'; // fallback
        
        try {
            return this.colorUtils.desaturate(this.colorUtils.lighten(textColor, -0.2), 0.2);
        } catch (error) {
            console.warn('Error generating secondary text color:', error);
            return '#666666'; // fallback
        }
    }

    generateThemeCss(theme) {
        const colorRoles = this.mapColorsToRoles(theme.colors);
        const fontRoles = this.mapFontsToRoles(theme.typography);
        
        if (fontRoles.heading.url) this.loadGoogleFont(fontRoles.heading.url);
        if (fontRoles.body.url) this.loadGoogleFont(fontRoles.body.url);
        
        const borderRadius = theme.style?.borderRadius || '12px';

        return `
:root {
  --theme-color-primary: ${colorRoles.primary};
  --theme-color-on-primary: ${colorRoles.onPrimary};
  --theme-color-secondary: ${colorRoles.secondary};
  --theme-color-on-secondary: ${colorRoles.onSecondary};
  --theme-color-background: ${colorRoles.background};
  --theme-color-surface: ${colorRoles.surface};
  --theme-color-text: ${colorRoles.textOnBackground};
  --theme-color-heading: ${colorRoles.heading};
  --theme-color-border: ${colorRoles.border};
  --theme-font-heading: ${fontRoles.heading.family};
  --theme-font-body: ${fontRoles.body.family};
  --theme-border-radius: ${borderRadius};
}
body {
  background: var(--theme-color-background); color: var(--theme-color-text); font-family: var(--theme-font-body);
}
.app-header h1, .output-panel h2, .history-panel h2, .input-panel h2, h3 { color: var(--theme-color-heading); }
.app-header h1 {
    background: linear-gradient(135deg, var(--theme-color-primary), var(--theme-color-secondary));
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
}
.app-header p, .input-group label, .color-instructions, p { 
    color: ${this.getSecondaryTextColor(colorRoles.textOnBackground, colorRoles.surface)}; 
}
.app-header, .input-panel, .output-section, .history-panel, .history-item, .color-item, .font-item {
  background: var(--theme-color-surface);
  border: 1px solid var(--theme-color-border);
  box-shadow: 0 4px 16px rgba(0,0,0,0.07); border-radius: var(--theme-border-radius);
}
.generate-button, .upload-button, .export-btn {
  background: linear-gradient(135deg, var(--theme-color-primary), var(--theme-color-secondary));
  color: var(--theme-color-on-primary); border: none; border-radius: var(--theme-border-radius);
}
.add-color-btn, .clear-history-btn, .history-action-btn { background-color: var(--theme-color-secondary); color: var(--theme-color-on-secondary); border-radius: 6px; }
.remove-image, .delete-history-btn, .remove-manual-color-btn { background-color: #e53e3e; color: white; }
.remove-image:hover, .delete-history-btn:hover, .remove-manual-color-btn:hover { background-color: #c53030; }
.text-input, #manual-color-hex {
    background-color: ${this.colorUtils.lighten(colorRoles.surface, 0.02)}; color: var(--theme-color-text);
    border: 2px solid var(--theme-color-border); border-radius: var(--theme-border-radius);
}
.text-input:focus, #manual-color-hex:focus {
    border-color: var(--theme-color-primary);
    box-shadow: 0 0 0 3px ${this.colorUtils.formatColor(this.colorUtils.hexToRgb(colorRoles.primary), 'rgba').replace(')', ', 0.2)')};
}
.image-upload-area { border-color: var(--theme-color-border); background-color: ${this.colorUtils.darken(colorRoles.surface, 0.02)}; }
.image-upload-area:hover, .image-upload-area.dragover, .history-item:hover, .history-item.active { border-color: var(--theme-color-primary); }
.loading-spinner { border-top-color: var(--theme-color-primary); }
        `;
    }

    loadGoogleFont(url) {
        if (!url) return;
        let href = url;
        if (url.startsWith('@import')) {
            const match = url.match(/url\("(.+?)"\)/);
            if(match) href = match[1];
        }
        
        const existingLink = document.querySelector(`link[href="${href}"]`);
        if (existingLink) return;

        const link = document.createElement('link');
        link.href = href;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
    }
}