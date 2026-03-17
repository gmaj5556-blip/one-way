/* ===== ONE WAY - Toast Notification System ===== */

const Toast = {
    container: null,

    init() {
        if (this.container) return;
        this.container = document.createElement('div');
        this.container.className = 'toast-container';
        this.container.id = 'toastContainer';
        document.body.appendChild(this.container);
    },

    show(title, message, type = 'info', duration = 4000) {
        this.init();

        const icons = {
            success: 'fas fa-check',
            error: 'fas fa-times',
            warning: 'fas fa-exclamation',
            info: 'fas fa-info'
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="${icons[type] || icons.info}"></i>
            </div>
            <div class="toast-body">
                <h5>${title}</h5>
                <p>${message}</p>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        // Set progress animation duration
        toast.style.setProperty('--toast-duration', `${duration}ms`);
        const beforeStyle = toast.querySelector('.toast-close');
        toast.style.cssText += `--progress-dur: ${duration}ms;`;

        this.container.appendChild(toast);

        // Auto remove
        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, duration);

        return toast;
    },

    success(title, message) {
        return this.show(title, message, 'success');
    },

    error(title, message) {
        return this.show(title, message, 'error');
    },

    warning(title, message) {
        return this.show(title, message, 'warning');
    },

    info(title, message) {
        return this.show(title, message, 'info');
    }
};
