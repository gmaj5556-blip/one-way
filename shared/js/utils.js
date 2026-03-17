/* ===== ONE WAY - Shared Utilities ===== */

const Utils = {
    // Format currency in EGP
    formatCurrency(amount) {
        return `${Number(amount).toLocaleString('ar-EG')} جنيه`;
    },

    // Format date in Arabic
    formatDate(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    },

    // Format time
    formatTime(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleTimeString('ar-EG', {
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    // Format date and time
    formatDateTime(dateStr) {
        return `${this.formatDate(dateStr)} ${this.formatTime(dateStr)}`;
    },

    // Format Egyptian phone
    formatPhone(phone) {
        if (!phone) return '';
        return phone.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
    },

    // Get status info
    getStatusInfo(status) {
        return OneWayDB.STATUS_FLOW[status] || { label: status, labelClass: 'pending' };
    },

    // Create status badge HTML
    statusBadge(status) {
        const info = this.getStatusInfo(status);
        return `<span class="status-badge ${info.labelClass}">${info.label}</span>`;
    },

    // Time ago (Egyptian style)
    timeAgo(dateStr) {
        const now = new Date();
        const then = new Date(dateStr);
        const diff = Math.floor((now - then) / 1000);

        if (diff < 60) return 'دلوقتي';
        if (diff < 3600) return `من ${Math.floor(diff / 60)} دقيقة`;
        if (diff < 86400) return `من ${Math.floor(diff / 3600)} ساعة`;
        if (diff < 604800) return `من ${Math.floor(diff / 86400)} يوم`;
        return this.formatDate(dateStr);
    },

    // Debounce function
    debounce(func, wait = 300) {
        let timeout;
        return function executedFunction(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    },

    // Simulate loading delay
    async simulateDelay(ms = 500) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    // Show loading overlay
    showLoading(element) {
        if (!element) return;
        element.classList.add('loading');
        element.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:center;padding:40px;gap:12px;">
                <div class="spinner" style="width:24px;height:24px;border:3px solid var(--border-color);border-top:3px solid var(--primary);border-radius:50%;animation:spin 0.8s linear infinite;"></div>
                <span style="color:var(--text-muted);">جاري التحميل...</span>
            </div>
        `;
    },

    // Hide loading
    hideLoading(element) {
        if (!element) return;
        element.classList.remove('loading');
    },

    // Show success animation
    showSuccessAnimation(title = 'تمام!', message = 'العملية تمت بنجاح') {
        const overlay = document.createElement('div');
        overlay.className = 'success-overlay';
        overlay.innerHTML = `
            <div class="success-animation">
                <div class="success-checkmark">
                    <i class="fas fa-check"></i>
                </div>
                <h2>${title}</h2>
                <p>${message}</p>
            </div>
        `;
        document.body.appendChild(overlay);

        requestAnimationFrame(() => overlay.classList.add('active'));

        setTimeout(() => {
            overlay.classList.remove('active');
            setTimeout(() => overlay.remove(), 300);
        }, 2000);
    },

    // Show confirm dialog
    showConfirm(title, message, type = 'warning') {
        return new Promise((resolve) => {
            const icons = {
                warning: 'fas fa-exclamation-triangle',
                danger: 'fas fa-trash-alt',
                success: 'fas fa-check'
            };

            const overlay = document.createElement('div');
            overlay.className = 'modal-overlay';
            overlay.innerHTML = `
                <div class="modal" style="max-width:420px;">
                    <div class="modal-body">
                        <div class="confirm-dialog">
                            <div class="confirm-icon ${type}">
                                <i class="${icons[type] || icons.warning}"></i>
                            </div>
                            <h3>${title}</h3>
                            <p>${message}</p>
                            <div style="display:flex;gap:12px;justify-content:center;">
                                <button class="btn btn-${type === 'danger' ? 'danger' : 'primary'}" id="confirmYes">
                                    <i class="fas fa-check"></i> أيوه، متأكد
                                </button>
                                <button class="btn btn-secondary" id="confirmNo">
                                    <i class="fas fa-times"></i> لا، ارجع
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(overlay);
            requestAnimationFrame(() => overlay.classList.add('active'));

            overlay.querySelector('#confirmYes').addEventListener('click', () => {
                overlay.classList.remove('active');
                setTimeout(() => overlay.remove(), 300);
                resolve(true);
            });

            overlay.querySelector('#confirmNo').addEventListener('click', () => {
                overlay.classList.remove('active');
                setTimeout(() => overlay.remove(), 300);
                resolve(false);
            });

            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    overlay.classList.remove('active');
                    setTimeout(() => overlay.remove(), 300);
                    resolve(false);
                }
            });
        });
    },

    // Toggle mobile sidebar
    toggleSidebar() {
        const sidebar = document.querySelector('.sidebar');
        if (sidebar) {
            sidebar.classList.toggle('open');
        }
    },

    // Initialize page common elements
    initPage(role = 'admin') {
        // Mobile toggle
        const mobileToggle = document.querySelector('.mobile-toggle');
        if (mobileToggle) {
            mobileToggle.addEventListener('click', this.toggleSidebar);
        }

        // Initialize notification system
        NotificationSystem.init(role);

        // Add spin animation
        const style = document.createElement('style');
        style.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
        document.head.appendChild(style);

        // Auto-refresh across tabs
        window.addEventListener('storage', (e) => {
            if (e.key && e.key.startsWith('oneway_')) {
                // If the app exports a global refresh/loadDashboard function, call it
                if (typeof window.refresh === 'function') {
                    this.debounce(window.refresh, 500)();
                } else if (typeof window.loadDashboard === 'function') {
                    this.debounce(window.loadDashboard, 500)();
                }
                
                // Refresh notifications
                NotificationSystem.refresh();
            }
        });
    }
};
