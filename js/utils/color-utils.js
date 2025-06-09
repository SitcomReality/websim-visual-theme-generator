export class ColorUtils {
    // Convert RGB to HEX
    rgbToHex(r, g, b) {
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    // Convert HEX to RGB
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    }

    // Convert RGB to HSL
    rgbToHsl(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;

        if (max === min) {
            h = s = 0; // achromatic
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }

        return {
            h: Math.round(h * 360),
            s: Math.round(s * 100),
            l: Math.round(l * 100)
        };
    }

    // Convert HSL to RGB
    hslToRgb(h, s, l) {
        h /= 360;
        s /= 100;
        l /= 100;

        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1/6) return p + (q - p) * 6 * t;
            if (t < 1/2) return q;
            if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
            return p;
        };

        let r, g, b;

        if (s === 0) {
            r = g = b = l; // achromatic
        } else {
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }

        return {
            r: Math.round(r * 255),
            g: Math.round(g * 255),
            b: Math.round(b * 255)
        };
    }

    // Format color to various formats
    formatColor(color, format) {
        const rgb = color.r !== undefined ? color : this.hexToRgb(color.hex || color);
        
        switch (format) {
            case 'hex':
                return this.rgbToHex(rgb.r, rgb.g, rgb.b);
            case 'rgb':
                return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
            case 'rgba':
                const alpha = color.a !== undefined ? color.a : 1;
                return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
            case 'hsl':
                const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
                return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
            case 'hsla':
                const hsla = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
                const alphaHsl = color.a !== undefined ? color.a : 1;
                return `hsla(${hsla.h}, ${hsla.s}%, ${hsla.l}%, ${alphaHsl})`;
            default:
                return this.rgbToHex(rgb.r, rgb.g, rgb.b);
        }
    }

    // Calculate color distance (Euclidean distance in RGB space)
    getColorDistance(color1, color2) {
        const rgb1 = color1.r !== undefined ? color1 : this.hexToRgb(color1.hex || color1);
        const rgb2 = color2.r !== undefined ? color2 : this.hexToRgb(color2.hex || color2);
        
        return Math.sqrt(
            Math.pow(rgb1.r - rgb2.r, 2) +
            Math.pow(rgb1.g - rgb2.g, 2) +
            Math.pow(rgb1.b - rgb2.b, 2)
        );
    }

    // Calculate relative luminance
    getLuminance(color) {
        const rgb = color.r !== undefined ? color : this.hexToRgb(color.hex || color);
        
        const rsRGB = rgb.r / 255;
        const gsRGB = rgb.g / 255;
        const bsRGB = rgb.b / 255;

        const r = rsRGB <= 0.03928 ? rsRGB / 12.92 : Math.pow((rsRGB + 0.055) / 1.055, 2.4);
        const g = gsRGB <= 0.03928 ? gsRGB / 12.92 : Math.pow((gsRGB + 0.055) / 1.055, 2.4);
        const b = bsRGB <= 0.03928 ? bsRGB / 12.92 : Math.pow((bsRGB + 0.055) / 1.055, 2.4);

        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    // Calculate contrast ratio between two colors
    getContrastRatio(color1, color2) {
        const lum1 = this.getLuminance(color1);
        const lum2 = this.getLuminance(color2);
        
        const brightest = Math.max(lum1, lum2);
        const darkest = Math.min(lum1, lum2);
        
        return (brightest + 0.05) / (darkest + 0.05);
    }

    // Check if color combination meets WCAG accessibility standards
    isAccessible(foreground, background, level = 'AA') {
        const ratio = this.getContrastRatio(foreground, background);
        
        switch (level) {
            case 'AAA':
                return ratio >= 7;
            case 'AA-large':
                return ratio >= 3;
            case 'AA':
            default:
                return ratio >= 4.5;
        }
    }

    // Generate a lighter version of a color
    lighten(color, amount = 0.1) {
        if (!color) return '#FFFFFF'; // fallback for null/undefined
        
        const rgb = color.r !== undefined ? color : this.hexToRgb(color.hex || color);
        if (!rgb) return '#FFFFFF'; // fallback if hexToRgb fails
        
        const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
        
        hsl.l = Math.min(100, hsl.l + (amount * 100));
        
        const newRgb = this.hslToRgb(hsl.h, hsl.s, hsl.l);
        return this.rgbToHex(newRgb.r, newRgb.g, newRgb.b);
    }

    // Generate a darker version of a color
    darken(color, amount = 0.1) {
        if (!color) return '#000000'; // fallback for null/undefined
        
        const rgb = color.r !== undefined ? color : this.hexToRgb(color.hex || color);
        if (!rgb) return '#000000'; // fallback if hexToRgb fails
        
        const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
        
        hsl.l = Math.max(0, hsl.l - (amount * 100));
        
        const newRgb = this.hslToRgb(hsl.h, hsl.s, hsl.l);
        return this.rgbToHex(newRgb.r, newRgb.g, newRgb.b);
    }

    // Generate a more saturated version of a color
    saturate(color, amount = 0.1) {
        if (!color) return '#FF0000'; // fallback for null/undefined
        
        const rgb = color.r !== undefined ? color : this.hexToRgb(color.hex || color);
        if (!rgb) return '#FF0000'; // fallback if hexToRgb fails
        
        const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
        
        hsl.s = Math.min(100, hsl.s + (amount * 100));
        
        const newRgb = this.hslToRgb(hsl.h, hsl.s, hsl.l);
        return this.rgbToHex(newRgb.r, newRgb.g, newRgb.b);
    }

    // Generate a less saturated version of a color
    desaturate(color, amount = 0.1) {
        if (!color) return '#000000'; // fallback for null/undefined
        
        const rgb = color.r !== undefined ? color : this.hexToRgb(color.hex || color);
        if (!rgb) return '#000000'; // fallback if hexToRgb fails
        
        const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
        
        hsl.s = Math.max(0, hsl.s - (amount * 100));
        
        const newRgb = this.hslToRgb(hsl.h, hsl.s, hsl.l);
        return this.rgbToHex(newRgb.r, newRgb.g, newRgb.b);
    }

    // Generate color palette variations
    generatePalette(baseColor, type = 'monochromatic') {
        const rgb = baseColor.r !== undefined ? baseColor : this.hexToRgb(baseColor.hex || baseColor);
        const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
        const palette = [];

        switch (type) {
            case 'monochromatic':
                for (let i = 0; i < 5; i++) {
                    const lightness = Math.max(10, Math.min(90, hsl.l + (i - 2) * 20));
                    const newRgb = this.hslToRgb(hsl.h, hsl.s, lightness);
                    palette.push(this.rgbToHex(newRgb.r, newRgb.g, newRgb.b));
                }
                break;
            case 'analogous':
                for (let i = -2; i <= 2; i++) {
                    const hue = (hsl.h + i * 30 + 360) % 360;
                    const newRgb = this.hslToRgb(hue, hsl.s, hsl.l);
                    palette.push(this.rgbToHex(newRgb.r, newRgb.g, newRgb.b));
                }
                break;
            case 'complementary':
                palette.push(this.rgbToHex(rgb.r, rgb.g, rgb.b));
                const compHue = (hsl.h + 180) % 360;
                const compRgb = this.hslToRgb(compHue, hsl.s, hsl.l);
                palette.push(this.rgbToHex(compRgb.r, compRgb.g, compRgb.b));
                break;
            case 'triadic':
                for (let i = 0; i < 3; i++) {
                    const hue = (hsl.h + i * 120) % 360;
                    const newRgb = this.hslToRgb(hue, hsl.s, hsl.l);
                    palette.push(this.rgbToHex(newRgb.r, newRgb.g, newRgb.b));
                }
                break;
        }

        return palette;
    }
}