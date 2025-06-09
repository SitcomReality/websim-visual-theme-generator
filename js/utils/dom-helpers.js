export class DOMHelpers {
    static createElement(tag, className = '', innerHTML = '') {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (innerHTML) element.innerHTML = innerHTML;
        return element;
    }

    static addEventListeners(elements, event, handler) {
        if (typeof elements === 'string') {
            elements = document.querySelectorAll(elements);
        }
        if (elements.length === undefined) {
            elements = [elements];
        }
        
        elements.forEach(element => {
            if (element) {
                element.addEventListener(event, handler);
            }
        });
    }

    static removeEventListeners(elements, event, handler) {
        if (typeof elements === 'string') {
            elements = document.querySelectorAll(elements);
        }
        if (elements.length === undefined) {
            elements = [elements];
        }
        
        elements.forEach(element => {
            if (element) {
                element.removeEventListener(event, handler);
            }
        });
    }

    static show(element) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (element) {
            element.style.display = 'block';
        }
    }

    static hide(element) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (element) {
            element.style.display = 'none';
        }
    }

    static toggle(element) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (element) {
            const isHidden = element.style.display === 'none' || 
                           getComputedStyle(element).display === 'none';
            element.style.display = isHidden ? 'block' : 'none';
        }
    }

    static addClass(element, className) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (element) {
            element.classList.add(className);
        }
    }

    static removeClass(element, className) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (element) {
            element.classList.remove(className);
        }
    }

    static hasClass(element, className) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        return element ? element.classList.contains(className) : false;
    }

    static scrollIntoView(element, options = { behavior: 'smooth', block: 'center' }) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (element) {
            element.scrollIntoView(options);
        }
    }

    static fadeIn(element, duration = 300) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (!element) return;

        element.style.opacity = 0;
        element.style.display = 'block';
        
        const start = performance.now();
        const fade = (currentTime) => {
            const elapsed = currentTime - start;
            const progress = Math.min(elapsed / duration, 1);
            
            element.style.opacity = progress;
            
            if (progress < 1) {
                requestAnimationFrame(fade);
            }
        };
        
        requestAnimationFrame(fade);
    }

    static fadeOut(element, duration = 300) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (!element) return;

        const start = performance.now();
        const initialOpacity = parseFloat(getComputedStyle(element).opacity);
        
        const fade = (currentTime) => {
            const elapsed = currentTime - start;
            const progress = Math.min(elapsed / duration, 1);
            
            element.style.opacity = initialOpacity * (1 - progress);
            
            if (progress < 1) {
                requestAnimationFrame(fade);
            } else {
                element.style.display = 'none';
            }
        };
        
        requestAnimationFrame(fade);
    }

    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    static throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
}

