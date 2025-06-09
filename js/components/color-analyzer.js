import { ColorUtils } from '../utils/color-utils.js';

export class ColorAnalyzer {
    constructor() {
        this.colorUtils = new ColorUtils();
    }

    analyzeColors(canvas) {
        const ctx = canvas.getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        const colorCounts = new Map();
        const sampleRate = 4; // Sample every 4th pixel for performance
        
        // Extract colors with sampling
        for (let i = 0; i < data.length; i += 4 * sampleRate) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];
            
            // Skip transparent or near-transparent pixels
            if (a < 128) continue;
            
            // Quantize colors to reduce noise
            const quantizedColor = this.quantizeColor(r, g, b);
            const colorKey = `${quantizedColor.r},${quantizedColor.g},${quantizedColor.b}`;
            
            colorCounts.set(colorKey, (colorCounts.get(colorKey) || 0) + 1);
        }
        
        // Sort by frequency and get top colors
        const sortedColors = Array.from(colorCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 12) // Get top 12 colors
            .map(([colorKey, count]) => {
                const [r, g, b] = colorKey.split(',').map(Number);
                return {
                    r, g, b,
                    hex: this.colorUtils.rgbToHex(r, g, b),
                    hsl: this.colorUtils.rgbToHsl(r, g, b),
                    count,
                    percentage: (count / (canvas.width * canvas.height / sampleRate)) * 100
                };
            });

        // Filter out colors that are too similar
        return this.filterSimilarColors(sortedColors);
    }

    quantizeColor(r, g, b, levels = 8) {
        const factor = 256 / levels;
        return {
            r: Math.floor(r / factor) * factor,
            g: Math.floor(g / factor) * factor,
            b: Math.floor(b / factor) * factor
        };
    }

    filterSimilarColors(colors, threshold = 30) {
        const filtered = [];
        
        for (const color of colors) {
            const isSimilar = filtered.some(existing => 
                this.colorUtils.getColorDistance(color, existing) < threshold
            );
            
            if (!isSimilar) {
                filtered.push(color);
            }
        }
        
        return filtered.slice(0, 8); // Return top 8 unique colors
    }

    analyzeColorHarmony(colors) {
        if (colors.length < 2) return 'monochromatic';
        
        const hues = colors.map(color => color.hsl.h);
        const hueSpread = Math.max(...hues) - Math.min(...hues);
        
        if (hueSpread < 30) return 'monochromatic';
        if (hueSpread < 60) return 'analogous';
        if (hueSpread < 120) return 'triadic';
        return 'complementary';
    }

    getDominantColorScheme(colors) {
        if (colors.length === 0) return 'neutral';
        
        const avgSaturation = colors.reduce((sum, c) => sum + c.hsl.s, 0) / colors.length;
        const avgLightness = colors.reduce((sum, c) => sum + c.hsl.l, 0) / colors.length;
        
        if (avgSaturation < 20) return 'monochrome';
        if (avgLightness > 80) return 'light';
        if (avgLightness < 20) return 'dark';
        if (avgSaturation > 70) return 'vibrant';
        return 'balanced';
    }
}

