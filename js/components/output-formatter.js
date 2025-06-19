import { ClipboardManager } from './clipboard-manager.js';

export class OutputFormatter {
    constructor() {
        this.clipboardManager = new ClipboardManager();
    }

    formatColorsForExport(colors, format = 'css') {
        switch (format) {
            case 'css':
                return this.formatColorsCss(colors);
            case 'scss':
                return this.formatColorsScss(colors);
            case 'json':
                return this.formatColorsJson(colors);
            case 'tailwind':
                return this.formatColorsTailwind(colors);
            default:
                return this.formatColorsCss(colors);
        }
    }

    formatColorsCss(colors) {
        const cssVars = colors.map(color => {
            const varName = this.sanitizeColorName(color.name);
            const usageComment = color.usage ? ` /* Usage: ${color.usage} */` : '';
            return `  --color-${varName}: ${color.hex};${usageComment}`;
        }).join('\n');

        return `:root {\n${cssVars}\n}`;
    }

    formatColorsScss(colors) {
        return colors.map(color => {
            const varName = this.sanitizeColorName(color.name);
            const usageComment = color.usage ? ` // Usage: ${color.usage}` : '';
            return `$color-${varName}: ${color.hex};${usageComment}`;
        }).join('\n');
    }

    formatColorsJson(colors) {
        const colorObj = {};
        colors.forEach(color => {
            const key = this.sanitizeColorName(color.name);
            colorObj[key] = {
                hex: color.hex,
                hsl: color.hsl,
                rgb: color.rgb,
                usage: color.usage
            };
        });
        return JSON.stringify(colorObj, null, 2);
    }

    formatColorsTailwind(colors) {
        const colorItems = colors.map((color, index) => {
            const key = this.sanitizeColorName(color.name);
            const usageComment = color.usage ? ` // ${color.usage}` : '';
            const isLast = index === colors.length - 1;
            const lineEnd = isLast ? '' : ',';
            return `        '${key}': '${color.hex}'${lineEnd}${usageComment}`;
        }).join('\n');

        return `module.exports = {
  theme: {
    extend: {
      colors: {
${colorItems}
      }
    }
  }
}`;
    }

    formatTypographyForExport(typography, format = 'css') {
        switch (format) {
            case 'css':
                return this.formatTypographyCss(typography);
            case 'imports':
                return this.formatTypographyImports(typography);
            default:
                return this.formatTypographyCss(typography);
        }
    }

    formatTypographyCss(typography) {
        return typography.map(font => {
            const className = this.sanitizeFontName(font.name);
            return `.font-${className} {
  font-family: "${font.family}", ${font.category};
  /* Usage: ${font.usage} */
}`;
        }).join('\n\n');
    }

    formatTypographyImports(typography) {
        const googleFonts = typography
            .filter(font => font.googleFontUrl)
            .map(font => font.googleFontUrl);

        const cssImports = googleFonts.map(url => `@import url("${url}");`).join('\n');
        const htmlLinks = googleFonts.map(url => {
            const href = url.replace('@import url("', '').replace('");', '');
            return `<link href="${href}" rel="stylesheet">`;
        }).join('\n');

        return `/* CSS Imports */\n${cssImports}\n\n/* HTML Links */\n${htmlLinks}`;
    }

    formatCompleteTheme(theme) {
        const sections = [];

        // Theme information
        sections.push(`/* ${theme.name} */
/* ${theme.description} */
/* Mood: ${theme.mood} */
`);

        // Colors
        sections.push('/* Colors */');
        sections.push(this.formatColorsForExport(theme.colors, 'css'));

        // Typography
        if (theme.typography && theme.typography.length > 0) {
            sections.push('\n/* Typography */');
            sections.push(this.formatTypographyForExport(theme.typography, 'css'));
        }

        // Spacing and styles
        if (theme.spacing || theme.style) {
            sections.push('\n/* Spacing & Styles */');
            let styles = ':root {\n';
            
            if (theme.spacing) {
                styles += `  --spacing-scale: ${theme.spacing.scale};\n`;
                styles += `  --spacing-base: ${theme.spacing.baseUnit};\n`;
            }
            
            if (theme.style) {
                if (theme.style.borderRadius) {
                    styles += `  --border-radius: ${theme.style.borderRadius};\n`;
                }
            }
            
            styles += '}';
            sections.push(styles);
        }

        return sections.join('\n\n');
    }

    sanitizeColorName(name) {
        return name.toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .trim();
    }

    sanitizeFontName(name) {
        return name.toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .replace(/\s+/g, '-')
            .trim();
    }

    async copyToClipboard(content, successMessage = 'Copied to clipboard!') {
        try {
            await this.clipboardManager.copy(content);
            this.showToast(successMessage);
        } catch (error) {
            console.error('Failed to copy to clipboard:', error);
            this.showToast('Failed to copy to clipboard', 'error');
        }
    }

    showToast(message, type = 'success') {
        // Remove existing toasts
        const existingToasts = document.querySelectorAll('.toast-notification');
        existingToasts.forEach(toast => toast.remove());

        const toast = document.createElement('div');
        toast.className = `toast-notification ${type}`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        // Trigger show animation
        setTimeout(() => toast.classList.add('show'), 100);
        
        // Remove after delay
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}