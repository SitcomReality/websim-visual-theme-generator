import { ImageProcessor } from './image-processor.js';
import { ThemeGenerator } from './theme-generator.js';

export class InputHandler {
    constructor() {
        this.imageProcessor = new ImageProcessor();
        this.themeGenerator = new ThemeGenerator();
        this.currentImage = null;
        this.detectedColors = [];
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
                    <div id="color-preview" class="color-preview" style="display: none;"></div>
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
            this.displayColorPreview();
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
            this.detectedColors = [];
            preview.style.display = 'none';
            document.getElementById('color-preview').style.display = 'none';
            document.getElementById('file-input').value = '';
        });
    }

    displayColorPreview() {
        const colorPreview = document.getElementById('color-preview');
        if (this.detectedColors.length > 0) {
            colorPreview.style.display = 'block';
            colorPreview.innerHTML = `
                <label>Detected colors:</label>
                <div class="detected-colors">
                    ${this.detectedColors.map(color => 
                        `<div class="color-swatch" style="background-color: ${color.hex}" title="${color.hex}"></div>`
                    ).join('')}
                </div>
            `;
        }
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
                colors: this.detectedColors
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
                colors: this.detectedColors,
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

