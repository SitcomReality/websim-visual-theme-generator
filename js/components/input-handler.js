import { ImageProcessor } from './image-processor.js';
import { ThemeGenerator } from './theme-generator.js';

export class InputHandler {
    constructor() {
        this.imageProcessor = new ImageProcessor();
        this.themeGenerator = new ThemeGenerator();
        this.currentImage = null;
        this.detectedColors = [];
        this.manualColors = [];
        this.prioritizedColors = [];
    }

    render() {
        return `
            <div class="input-panel">
                <h2>Create Your Theme</h2>
                
                <div class="input-group">
                    <label for="text-input">Describe your vision:</label>
                    <textarea 
                        id="text-input" 
                        class="text-input" 
                        placeholder="Describe the mood, style, or theme you want... (e.g., 'modern minimalist website for a tech startup', 'warm cozy coffee shop branding', 'vibrant music festival poster')"
                    ></textarea>
                </div>

                <div class="input-group">
                    <label>Upload inspiration image (optional):</label>
                    <div class="image-upload-area" id="image-upload-area">
                        <div class="upload-icon">📷</div>
                        <div class="upload-text">Drag & drop an image here</div>
                        <button type="button" class="upload-button" id="upload-button">
                            Choose File
                        </button>
                        <input type="file" id="file-input" class="file-input" accept="image/*">
                    </div>
                    <div id="image-preview" class="image-preview" style="display: none;"></div>
                </div>

                <div class="input-group">
                    <label for="manual-color-hex">Add custom colors (optional):</label>
                    <div class="manual-color-input-area">
                        <input type="color" id="manual-color-picker" value="#ffffff" aria-label="Color Picker">
                        <input type="text" id="manual-color-hex" placeholder="#RRGGBB" maxlength="7">
                        <button type="button" id="add-color-btn" class="add-color-btn">Add</button>
                    </div>
                </div>

                <div class="input-group" id="color-management-area" style="display: none;">
                    <label>Your Colors:</label>
                    <p class="color-instructions">Click a color to prioritize it. Manually added colors can be removed.</p>
                    <div id="combined-colors" class="combined-colors"></div>
                </div>

                <button type="button" class="generate-button" id="generate-button">
                    Generate Theme
                </button>

                <div class="regenerate-section" id="regenerate-section" style="display: none;">
                    <label for="additional-input">Adjust your theme:</label>
                    <textarea 
                        id="additional-input" 
                        class="additional-input" 
                        placeholder="Add adjustments or new ideas... (e.g., 'make it more vibrant', 'add earth tones', 'make it more professional')"
                    ></textarea>
                    <button type="button" class="regenerate-button" id="regenerate-button">
                        Regenerate Theme
                    </button>
                </div>
            </div>
        `;
    }

    bindEvents() {
        // File input events
        const fileInput = document.getElementById('file-input');
        const uploadButton = document.getElementById('upload-button');
        const uploadArea = document.getElementById('image-upload-area');

        uploadButton.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => this.handleFileSelect(e.target.files[0]));

        // Drag and drop events
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            this.handleFileSelect(e.dataTransfer.files[0]);
        });

        // Manual color input events
        const manualColorPicker = document.getElementById('manual-color-picker');
        const manualColorHex = document.getElementById('manual-color-hex');
        const addColorBtn = document.getElementById('add-color-btn');

        manualColorPicker.addEventListener('input', (e) => {
            manualColorHex.value = e.target.value.toUpperCase();
        });
        manualColorHex.addEventListener('input', (e) => {
            if (/^#[0-9A-F]{6}$/i.test(e.target.value)) {
                manualColorPicker.value = e.target.value;
            }
        });

        addColorBtn.addEventListener('click', () => this.addManualColor());
        manualColorHex.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.addManualColor();
            }
        });

        // Color management events
        const combinedColors = document.getElementById('combined-colors');
        combinedColors.addEventListener('click', (e) => {
            const swatch = e.target.closest('.user-color-swatch');
            if (!swatch) return;

            const hex = swatch.dataset.hex;

            if (e.target.classList.contains('remove-manual-color-btn')) {
                e.stopPropagation();
                this.removeManualColor(hex);
            } else {
                this.toggleColorPriority(hex);
            }
        });

        // Generate button
        const generateButton = document.getElementById('generate-button');
        generateButton.addEventListener('click', () => this.generateTheme());

        // Regenerate button
        const regenerateButton = document.getElementById('regenerate-button');
        regenerateButton.addEventListener('click', () => this.regenerateTheme());
    }

    async handleFileSelect(file) {
        if (!file || !file.type.startsWith('image/')) {
            alert('Please select a valid image file.');
            return;
        }

        try {
            this.currentImage = await this.imageProcessor.processImage(file);
            this.detectedColors = await this.imageProcessor.extractColors(file);
            this.displayImagePreview();
            this.renderCombinedColors();
        } catch (error) {
            console.error('Error processing image:', error);
            alert('Error processing image. Please try another file.');
        }
    }

    displayImagePreview() {
        const preview = document.getElementById('image-preview');
        preview.style.display = 'block';
        preview.innerHTML = `
            <img src="${this.currentImage.dataUrl}" alt="Preview" class="preview-image">
            <br>
            <button type="button" class="remove-image" id="remove-image">Remove Image</button>
        `;

        document.getElementById('remove-image').addEventListener('click', () => {
            this.currentImage = null;
            const detectedHexes = this.detectedColors.map(c => c.hex);
            this.detectedColors = [];

            // Remove priorities for colors that were from the image, unless they are also manual colors.
            this.prioritizedColors = this.prioritizedColors.filter(hex => {
                const wasDetected = detectedHexes.includes(hex);
                const isManual = this.manualColors.includes(hex);
                return !wasDetected || isManual;
            });

            preview.style.display = 'none';
            document.getElementById('file-input').value = '';
            this.renderCombinedColors();
        });
    }

    renderCombinedColors() {
        const managementArea = document.getElementById('color-management-area');
        const container = document.getElementById('combined-colors');

        const detected = this.detectedColors.map(c => ({ hex: c.hex.toUpperCase(), manual: false }));
        const manual = this.manualColors.map(hex => ({ hex: hex.toUpperCase(), manual: true }));
        
        const allColorsMap = new Map();
        [...detected, ...manual].forEach(color => {
            if (!allColorsMap.has(color.hex)) {
                allColorsMap.set(color.hex, color);
            } else if (color.manual) {
                // Prioritize manual over detected if hex is same
                allColorsMap.set(color.hex, color);
            }
        });

        const allColors = Array.from(allColorsMap.values());

        if (allColors.length === 0) {
            managementArea.style.display = 'none';
            container.innerHTML = '';
            return;
        }

        managementArea.style.display = 'block';
        container.innerHTML = allColors.map(({ hex, manual }) => {
            const isPrioritized = this.prioritizedColors.includes(hex);
            return `
                <div 
                    class="user-color-swatch ${isPrioritized ? 'prioritized' : ''} ${manual ? 'manual' : ''}" 
                    data-hex="${hex}" 
                    style="background-color: ${hex};"
                    title="${hex} - Click to ${isPrioritized ? 'deprioritize' : 'prioritize'}"
                >
                    <div class="priority-indicator">★</div>
                    ${manual ? `<button class="remove-manual-color-btn" data-hex="${hex}" title="Remove color">&times;</button>` : ''}
                </div>
            `;
        }).join('');
    }

    addManualColor() {
        const hexInput = document.getElementById('manual-color-hex');
        let hex = hexInput.value.trim().toUpperCase();

        if (hex.length === 0) return;

        if (!hex.startsWith('#')) {
            hex = '#' + hex;
        }

        if (!/^#[0-9A-F]{6}$/i.test(hex)) {
            alert('Please enter a valid 6-digit hex color code (e.g., #1A2B3C).');
            return;
        }

        const allCurrentHexes = [...this.detectedColors.map(c => c.hex.toUpperCase()), ...this.manualColors];
        if (allCurrentHexes.includes(hex)) {
            alert('This color is already in your list.');
            return;
        }

        this.manualColors.push(hex);
        this.renderCombinedColors();
        hexInput.value = '';
        document.getElementById('manual-color-picker').value = '#ffffff';
    }

    removeManualColor(hex) {
        this.manualColors = this.manualColors.filter(c => c !== hex);
        this.prioritizedColors = this.prioritizedColors.filter(c => c !== hex);
        this.renderCombinedColors();
    }

    toggleColorPriority(hex) {
        const index = this.prioritizedColors.indexOf(hex);
        if (index > -1) {
            this.prioritizedColors.splice(index, 1);
        } else {
            this.prioritizedColors.push(hex);
        }
        this.renderCombinedColors();
    }

    async generateTheme() {
        const textInput = document.getElementById('text-input').value.trim();
        
        if (!textInput && !this.currentImage) {
            alert('Please provide either text description or an image.');
            return;
        }

        const generateButton = document.getElementById('generate-button');
        generateButton.disabled = true;
        generateButton.textContent = 'Generating...';

        try {
            const theme = await this.themeGenerator.generateTheme({
                text: textInput,
                image: this.currentImage,
                colors: {
                    detected: this.detectedColors,
                    manual: this.manualColors,
                    prioritized: this.prioritizedColors
                }
            });

            // Dispatch event with generated theme
            document.dispatchEvent(new CustomEvent('themeGenerated', {
                detail: theme
            }));

            // Show regenerate section
            document.getElementById('regenerate-section').style.display = 'block';

        } catch (error) {
            console.error('Error generating theme:', error);
            alert('Error generating theme. Please try again.');
        } finally {
            generateButton.disabled = false;
            generateButton.textContent = 'Generate Theme';
        }
    }

    async regenerateTheme(existingTheme = null) {
        const textInput = document.getElementById('text-input').value.trim();
        const additionalInput = document.getElementById('additional-input').value.trim();

        const regenerateButton = document.getElementById('regenerate-button');
        regenerateButton.disabled = true;
        regenerateButton.textContent = 'Regenerating...';

        try {
            const theme = await this.themeGenerator.regenerateTheme({
                text: textInput,
                additionalText: additionalInput,
                image: this.currentImage,
                colors: {
                    detected: this.detectedColors,
                    manual: this.manualColors,
                    prioritized: this.prioritizedColors
                },
                existingTheme: existingTheme
            });

            // Dispatch event with regenerated theme
            document.dispatchEvent(new CustomEvent('themeGenerated', {
                detail: theme
            }));

            // Clear additional input
            document.getElementById('additional-input').value = '';

        } catch (error) {
            console.error('Error regenerating theme:', error);
            alert('Error regenerating theme. Please try again.');
        } finally {
            regenerateButton.disabled = false;
            regenerateButton.textContent = 'Regenerate Theme';
        }
    }
}