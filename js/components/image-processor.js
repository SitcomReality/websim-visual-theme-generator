import { ColorAnalyzer } from './color-analyzer.js';

export class ImageProcessor {
    constructor() {
        this.colorAnalyzer = new ColorAnalyzer();
    }

    async processImage(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    
                    // Resize if too large
                    const maxSize = 800;
                    let { width, height } = img;
                    
                    if (width > maxSize || height > maxSize) {
                        const ratio = Math.min(maxSize / width, maxSize / height);
                        width *= ratio;
                        height *= ratio;
                    }
                    
                    canvas.width = width;
                    canvas.height = height;
                    ctx.drawImage(img, 0, 0, width, height);
                    
                    resolve({
                        dataUrl: e.target.result,
                        canvas: canvas,
                        width: width,
                        height: height,
                        fileSize: file.size,
                        fileName: file.name,
                        fileType: file.type
                    });
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    async extractColors(file) {
        try {
            const imageData = await this.processImage(file);
            return this.colorAnalyzer.analyzeColors(imageData.canvas);
        } catch (error) {
            console.error('Error extracting colors:', error);
            return [];
        }
    }

    getImageMetadata(imageData) {
        return {
            dimensions: `${imageData.width}x${imageData.height}`,
            fileSize: this.formatFileSize(imageData.fileSize),
            fileName: imageData.fileName,
            fileType: imageData.fileType,
            aspectRatio: (imageData.width / imageData.height).toFixed(2)
        };
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

