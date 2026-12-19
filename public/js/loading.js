// Loading State Management Utility
(() => {
    'use strict';

    let loadingOverlay = null;
    let messageContainer = null;
    let activeMessages = [];

    // Initialize loading overlay and message container
    function init() {
        if (loadingOverlay) return;

        // Create loading overlay
        loadingOverlay = document.createElement('div');
        loadingOverlay.className = 'loading-overlay';
        loadingOverlay.setAttribute('role', 'status');
        loadingOverlay.setAttribute('aria-live', 'polite');
        loadingOverlay.innerHTML = `
            <div class="loading-content">
                <div class="spinner" aria-hidden="true">
                    <div class="spinner-ring"></div>
                    <div class="spinner-ring"></div>
                    <div class="spinner-ring"></div>
                </div>
                <p class="loading-text" id="loadingText">Loading</p>
                <p class="loading-subtext" id="loadingSubtext"></p>
            </div>
        `;
        document.body.appendChild(loadingOverlay);

        // Create message container
        messageContainer = document.createElement('div');
        messageContainer.className = 'loading-messages';
        messageContainer.setAttribute('aria-live', 'polite');
        document.body.appendChild(messageContainer);
    }

    // Show full-screen loading overlay
    function show(text = 'Loading', subtext = '') {
        init();
        const textEl = document.getElementById('loadingText');
        const subtextEl = document.getElementById('loadingSubtext');
        if (textEl) textEl.textContent = text;
        if (subtextEl) {
            subtextEl.textContent = subtext;
            subtextEl.style.display = subtext ? 'block' : 'none';
        }
        loadingOverlay.classList.add('active');
        document.body.classList.add('loading-active');
    }

    // Hide full-screen loading overlay
    function hide() {
        if (!loadingOverlay) return;
        loadingOverlay.classList.remove('active');
        document.body.classList.remove('loading-active');
    }

    // Show loading message (toast-style notification)
    function showMessage(text, type = 'info', duration = 3000) {
        init();
        
        const message = document.createElement('div');
        message.className = `loading-message ${type}`;
        
        const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : '⟳';
        const spinner = type === 'info' ? '<div class="spinner-inline"></div>' : '';
        
        message.innerHTML = `
            ${spinner}
            <span>${icon}</span>
            <span>${escapeHtml(text)}</span>
        `;
        
        messageContainer.appendChild(message);
        activeMessages.push(message);
        
        // Trigger animation
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                message.classList.add('show');
            });
        });
        
        // Auto-remove
        if (duration > 0) {
            setTimeout(() => {
                removeMessage(message);
            }, duration);
        }
        
        return message;
    }

    // Remove a specific message
    function removeMessage(message) {
        message.classList.remove('show');
        setTimeout(() => {
            message.remove();
            const index = activeMessages.indexOf(message);
            if (index > -1) activeMessages.splice(index, 1);
        }, 300);
    }

    // Set button loading state
    function setButtonLoading(button, loading, originalText = null) {
        if (!button) return;
        
        if (loading) {
            button.dataset.originalText = button.textContent;
            button.classList.add('loading');
            button.disabled = true;
        } else {
            button.classList.remove('loading');
            button.disabled = false;
            if (originalText) {
                button.textContent = originalText;
            } else if (button.dataset.originalText) {
                button.textContent = button.dataset.originalText;
                delete button.dataset.originalText;
            }
        }
    }

    // Wrap async function with loading state
    async function withLoading(asyncFn, options = {}) {
        const {
            showOverlay = false,
            overlayText = 'Loading',
            overlaySubtext = '',
            button = null,
            successMessage = null,
            errorMessage = 'Operation failed',
            onSuccess = null,
            onError = null,
        } = options;

        if (showOverlay) {
            show(overlayText, overlaySubtext);
        }
        
        if (button) {
            setButtonLoading(button, true);
        }

        try {
            const result = await asyncFn();
            
            if (successMessage) {
                showMessage(successMessage, 'success');
            }
            
            if (onSuccess) {
                onSuccess(result);
            }
            
            return result;
        } catch (error) {
            console.error('Loading error:', error);
            
            const errMsg = error.message || errorMessage;
            showMessage(errMsg, 'error');
            
            if (onError) {
                onError(error);
            }
            
            throw error;
        } finally {
            if (showOverlay) {
                hide();
            }
            
            if (button) {
                setButtonLoading(button, false);
            }
        }
    }

    // Escape HTML to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Add loading class to element
    function addLoadingClass(element, className = 'loading') {
        if (element) element.classList.add(className);
    }

    // Remove loading class from element
    function removeLoadingClass(element, className = 'loading') {
        if (element) element.classList.remove(className);
    }

    // Progress bar helper
    function createProgressBar(container, text = '') {
        const wrapper = document.createElement('div');
        wrapper.style.marginBottom = '16px';
        
        if (text) {
            const label = document.createElement('div');
            label.textContent = text;
            label.style.marginBottom = '8px';
            label.style.fontSize = '14px';
            label.style.opacity = '0.8';
            wrapper.appendChild(label);
        }
        
        const progress = document.createElement('div');
        progress.className = 'progress-loading';
        progress.innerHTML = '<div class="progress-loading-bar"></div>';
        wrapper.appendChild(progress);
        
        if (container) {
            container.appendChild(wrapper);
        }
        
        return {
            element: wrapper,
            remove: () => wrapper.remove(),
        };
    }

    // Export public API
    window.Loading = {
        show,
        hide,
        showMessage,
        removeMessage,
        setButtonLoading,
        withLoading,
        addLoadingClass,
        removeLoadingClass,
        createProgressBar,
    };

    // Auto-initialize on first use
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
