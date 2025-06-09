export class ClipboardManager {
    async copy(text) {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (error) {
                console.warn('Clipboard API failed, falling back to execCommand:', error);
                return this.fallbackCopy(text);
            }
        } else {
            return this.fallbackCopy(text);
        }
    }

    fallbackCopy(text) {
        try {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            
            const result = document.execCommand('copy');
            document.body.removeChild(textArea);
            
            return result;
        } catch (error) {
            console.error('Fallback copy failed:', error);
            return false;
        }
    }

    async read() {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                return await navigator.clipboard.readText();
            } catch (error) {
                console.warn('Clipboard read failed:', error);
                return null;
            }
        }
        return null;
    }
}

