/* ===== ONE WAY - Notification System ===== */

const NotificationSystem = {
    bellElement: null,
    dropdownElement: null,
    countElement: null,
    listElement: null,
    userRole: 'admin',
    isOpen: false,
    pollingInterval: null,

    init(role = 'admin') {
        this.userRole = role;
        this.bellElement = document.getElementById('notificationBell');
        this.dropdownElement = document.getElementById('notificationDropdown');
        this.countElement = document.getElementById('notificationCount');
        this.listElement = document.getElementById('notificationList');

        if (this.bellElement) {
            this.bellElement.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggle();
            });
        }

        // Close on click outside
        document.addEventListener('click', (e) => {
            if (this.isOpen && !e.target.closest('.notification-bell')) {
                this.close();
            }
        });

        this.refresh();
        this.startPolling();
    },

    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    },

    open() {
        if (this.dropdownElement) {
            this.dropdownElement.classList.add('active');
            this.isOpen = true;
            this.renderNotifications();
        }
    },

    close() {
        if (this.dropdownElement) {
            this.dropdownElement.classList.remove('active');
            this.isOpen = false;
        }
    },

    refresh() {
        const count = OneWayDB.getUnreadCount(this.userRole);
        if (this.countElement) {
            if (count > 0) {
                this.countElement.textContent = count > 9 ? '9+' : count;
                this.countElement.style.display = 'flex';
            } else {
                this.countElement.style.display = 'none';
            }
        }
    },

    renderNotifications() {
        if (!this.listElement) return;

        const notifications = OneWayDB.getNotifications(this.userRole).slice(0, 20);

        if (notifications.length === 0) {
            this.listElement.innerHTML = `
                <div class="notification-empty">
                    <i class="fas fa-bell-slash"></i>
                    <p>مفيش إشعارات جديدة</p>
                </div>
            `;
            return;
        }

        const typeIcons = {
            'order': { icon: 'fas fa-shopping-bag', class: 'order' },
            'rider': { icon: 'fas fa-motorcycle', class: 'rider' },
            'delivery': { icon: 'fas fa-check-circle', class: 'delivery' },
            'alert': { icon: 'fas fa-exclamation-triangle', class: 'alert' },
            'info': { icon: 'fas fa-info-circle', class: 'info' }
        };

        this.listElement.innerHTML = notifications.map(n => {
            const typeInfo = typeIcons[n.type] || typeIcons['info'];
            const timeAgo = this.timeAgo(n.timestamp);

            return `
                <div class="notification-item ${n.read ? '' : 'unread'}" onclick="NotificationSystem.markRead('${n.id}')">
                    <div class="notification-icon ${typeInfo.class}">
                        <i class="${typeInfo.icon}"></i>
                    </div>
                    <div class="notification-content">
                        <h5>${n.title}</h5>
                        <p>${n.message}</p>
                        <span class="notification-time">${timeAgo}</span>
                    </div>
                </div>
            `;
        }).join('');
    },

    markRead(notifId) {
        OneWayDB.markNotificationRead(notifId);
        this.refresh();
        this.renderNotifications();
    },

    markAllRead() {
        OneWayDB.markAllNotificationsRead(this.userRole);
        this.refresh();
        this.renderNotifications();
        Toast.success('تم', 'تم تحديد كل الإشعارات كمقروءة');
    },

    // Push a new notification
    push(type, title, message, target = null) {
        const notification = OneWayDB.addNotification({
            type,
            title,
            message,
            target: target || this.userRole
        });

        this.refresh();

        // Animate bell
        if (this.bellElement) {
            const bellIcon = this.bellElement.querySelector('.bell-icon') || this.bellElement.querySelector('i');
            if (bellIcon) {
                bellIcon.classList.remove('animate-bell');
                void bellIcon.offsetWidth; // Force reflow
                bellIcon.classList.add('animate-bell');
            }
        }

        // Play sound
        const soundMap = {
            'order': 'new-order',
            'rider': 'assigned',
            'delivery': 'delivered',
            'alert': 'error'
        };
        SoundFX.playNotification(soundMap[type] || 'default');

        // If dropdown is open, refresh it
        if (this.isOpen) {
            this.renderNotifications();
        }

        return notification;
    },

    timeAgo(timestamp) {
        const now = new Date();
        const then = new Date(timestamp);
        const diff = Math.floor((now - then) / 1000);

        if (diff < 60) return 'دلوقتي';
        if (diff < 3600) return `من ${Math.floor(diff / 60)} دقيقة`;
        if (diff < 86400) return `من ${Math.floor(diff / 3600)} ساعة`;
        if (diff < 604800) return `من ${Math.floor(diff / 86400)} يوم`;
        return then.toLocaleDateString('ar-EG');
    },

    startPolling() {
        // Simulate real-time updates
        this.pollingInterval = setInterval(() => {
            this.refresh();
        }, 5000);
    },

    stopPolling() {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
        }
    }
};
