import { ColorUtils } from '../utils/color-utils.js';

export class ThemeGenerator {
    constructor() {
        this.colorUtils = new ColorUtils();
    }

    async generateTheme(input) {
        const { text, image, colors } = input;
        
        // Prepare the prompt for AI
        const prompt = this.buildPrompt(text, image, colors);
        
        try {
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `You are a professional UI/UX designer and color theorist. Generate a comprehensive visual theme based on the user's input. 

Your response must be valid JSON following this exact schema:
{
  "name": "string (theme name)",
  "description": "string (brief description)",
  "mood": "string (mood/feeling)",
  "colors": [
    {
      "name": "string (e.g., 'Primary Blue')",
      "hex": "string (e.g., '#3B82F6')",
      "hsl": "string (e.g., 'hsl(217, 91%, 60%)')",
      "rgb": "string (e.g., 'rgb(59, 130, 246)')",
      "usage": "string (e.g., 'Main brand color, buttons, links')"
    }
  ],
  "typography": [
    {
      "name": "string (e.g., 'Heading Font')",
      "family": "string (e.g., 'Inter')",
      "category": "string (e.g., 'sans-serif')",
      "usage": "string (e.g., 'Headlines, titles')",
      "weights": ["400", "600", "700"],
      "googleFontUrl": "string (Google Fonts URL if applicable)"
    }
  ],
  "spacing": {
    "scale": "string (e.g., '1.5')",
    "baseUnit": "string (e.g., '16px')"
  },
  "style": {
    "borderRadius": "string (e.g., '8px')",
    "shadows": "string (e.g., 'soft')",
    "overall": "string (e.g., 'modern minimalist')"
  }
}`
                    },
                    {
                        role: "user",
                        content: prompt
                    }
                ],
                json: true
            });

            const themeData = JSON.parse(completion.content);
            
            // Add metadata
            themeData.id = this.generateId();
            themeData.timestamp = new Date().toISOString();
            themeData.inputText = text;
            themeData.hasImage = !!image;
            themeData.sourceColors = colors;

            return themeData;

        } catch (error) {
            console.error('Error generating theme:', error);
            throw new Error('Failed to generate theme');
        }
    }

    async regenerateTheme(input) {
        const { text, additionalText, image, colors, existingTheme } = input;
        
        // Build a more specific prompt for regeneration
        let prompt = this.buildPrompt(text, image, colors);
        
        if (additionalText) {
            prompt += `\n\nADDITIONAL ADJUSTMENTS: ${additionalText}`;
        }
        
        if (existingTheme) {
            prompt += `\n\nPREVIOUS THEME CONTEXT: The user previously generated a theme called "${existingTheme.name}" with the mood "${existingTheme.mood}". Consider this context but create a variation or improvement.`;
        }

        prompt += `\n\nIMPORTANT: Generate a new variation that incorporates the requested adjustments while maintaining visual harmony.`;

        try {
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `You are a professional UI/UX designer and color theorist. Generate a comprehensive visual theme based on the user's input and adjustments.

Your response must be valid JSON following this exact schema:
{
  "name": "string (theme name)",
  "description": "string (brief description)",
  "mood": "string (mood/feeling)",
  "colors": [
    {
      "name": "string (e.g., 'Primary Blue')",
      "hex": "string (e.g., '#3B82F6')",
      "hsl": "string (e.g., 'hsl(217, 91%, 60%)')",
      "rgb": "string (e.g., 'rgb(59, 130, 246)')",
      "usage": "string (e.g., 'Main brand color, buttons, links')"
    }
  ],
  "typography": [
    {
      "name": "string (e.g., 'Heading Font')",
      "family": "string (e.g., 'Inter')",
      "category": "string (e.g., 'sans-serif')",
      "usage": "string (e.g., 'Headlines, titles')",
      "weights": ["400", "600", "700"],
      "googleFontUrl": "string (Google Fonts URL if applicable)"
    }
  ],
  "spacing": {
    "scale": "string (e.g., '1.5')",
    "baseUnit": "string (e.g., '16px')"
  },
  "style": {
    "borderRadius": "string (e.g., '8px')",
    "shadows": "string (e.g., 'soft')",
    "overall": "string (e.g., 'modern minimalist')"
  }
}`
                    },
                    {
                        role: "user",
                        content: prompt
                    }
                ],
                json: true
            });

            const themeData = JSON.parse(completion.content);
            
            // Add metadata
            themeData.id = this.generateId();
            themeData.timestamp = new Date().toISOString();
            themeData.inputText = text;
            themeData.additionalText = additionalText;
            themeData.hasImage = !!image;
            themeData.sourceColors = colors;
            themeData.isRegeneration = true;

            return themeData;

        } catch (error) {
            console.error('Error regenerating theme:', error);
            throw new Error('Failed to regenerate theme');
        }
    }

    buildPrompt(text, image, colors) {
        let prompt = '';
        
        if (text) {
            prompt += `USER DESCRIPTION: "${text}"\n\n`;
        }
        
        if (image) {
            prompt += `IMAGE PROVIDED: Yes, the user uploaded an image for inspiration.\n`;
            if (image.width && image.fileName) {
                prompt += `Image metadata: ${image.width}x${image.height}, ${image.fileName}\n\n`;
            }
        }
        
        const { detected, manual, prioritized } = colors;

        if (detected && detected.length > 0) {
            prompt += `EXTRACTED COLORS FROM IMAGE:\n`;
            detected.forEach((color, index) => {
                prompt += `${index + 1}. ${color.hex} (${color.percentage.toFixed(1)}% of image)\n`;
            });
            prompt += '\n';
        }

        if (manual && manual.length > 0) {
            prompt += `USER-DEFINED COLORS:\n`;
            manual.forEach((color, index) => {
                prompt += `${index + 1}. ${color}\n`;
            });
            prompt += '\n';
        }

        if (prioritized && prioritized.length > 0) {
            prompt += `PRIORITIZED COLORS:\nThe user has specifically prioritized the following colors. Please give them significant weight and prominence in the final theme.\n`;
            prioritized.forEach((color) => {
                prompt += `- ${color}\n`;
            });
            prompt += '\n';
        }
        
        prompt += `Please generate a cohesive visual theme that includes:
1. A 5-8 color palette with specific usage guidelines
2. Typography recommendations with actual font names
3. Spacing and style guidelines
4. Overall design direction

Make the theme practical for web/digital design use. Ensure color accessibility and visual harmony.`;

        return prompt;
    }

    generateId() {
        return 'theme_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
}