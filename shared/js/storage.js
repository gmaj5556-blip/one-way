/* ===== ONE WAY - Storage Engine v2.0 ===== */
/* Pure data access layer — no seed data here */

const OneWayDB = {
    KEYS: {
        ORDERS: 'oneway_orders',
        RIDERS: 'oneway_riders',
        MERCHANTS: 'oneway_merchants',
        NOTIFICATIONS: 'oneway_notifications',
        USERS: 'oneway_users',
        SETTINGS: 'oneway_settings',
        CURRENT_USER: 'oneway_current_user',
        DATA_VERSION: 'oneway_data_version'
    },

    STATUS_FLOW: {
        'pending':    { next: 'approved',   label: 'قيد الانتظار',  labelClass: 'pending' },
        'approved':   { next: 'assigned',   label: 'تمت الموافقة',  labelClass: 'approved' },
        'assigned':   { next: 'accepted',   label: 'تم التعيين',    labelClass: 'assigned' },
        'accepted':   { next: 'on-way',     label: 'تم القبول',     labelClass: 'accepted' },
        'on-way':     { next: 'picked-up',  label: 'في الطريق للمحل', labelClass: 'on-way' },
        'picked-up':  { next: 'delivering', label: 'تم الاستلام من المحل', labelClass: 'picked-up' },
        'delivering': { next: 'delivered',  label: 'في الطريق للعميل', labelClass: 'delivering' },
        'delivered':  { next: null,         label: 'تم التسليم',    labelClass: 'delivered' },
        'rejected':   { next: null,         label: 'مرفوض',         labelClass: 'rejected' },
        'cancelled':  { next: null,         label: 'ملغي',          labelClass: 'cancelled' },
        'failed':     { next: null,         label: 'فشل التوصيل',   labelClass: 'failed' }
    },

    // ========================
    // Core get/set
    // ========================
    get(key) {
        try { return JSON.parse(localStorage.getItem(key)); }
        catch (e) { return null; }
    },
    set(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); return true; }
        catch (e) { console.error('Storage set error:', e); return false; }
    },

    generateId(prefix = 'ID') {
        return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    },

    // ========================
    // USERS — login, accounts
    // ========================
    getUsers() { return this.get(this.KEYS.USERS) || []; },

    getUserById(id) { return this.getUsers().find(u => u.id === id); },

    getUserByUsername(username) {
        return this.getUsers().find(u => u.username === username);
    },

    getUsersByRole(role) {
        return this.getUsers().filter(u => u.role === role);
    },

    saveUser(user) {
        const users = this.getUsers();
        const idx = users.findIndex(u => u.id === user.id);
        if (idx >= 0) {
            users[idx] = { ...users[idx], ...user, updatedAt: new Date().toISOString() };
        } else {
            user.id = user.id || this.generateId('USR');
            user.createdAt = new Date().toISOString();
            user.updatedAt = new Date().toISOString();
            user.accountStatus = user.accountStatus || 'active';
            users.push(user);
        }
        this.set(this.KEYS.USERS, users);
        return user;
    },

    deleteUser(userId) {
        let users = this.getUsers();
        users = users.filter(u => u.id !== userId);
        this.set(this.KEYS.USERS, users);
    },

    getCurrentUser() { return this.get(this.KEYS.CURRENT_USER); },
    setCurrentUser(user) { this.set(this.KEYS.CURRENT_USER, user); },
    logout() { localStorage.removeItem(this.KEYS.CURRENT_USER); },

    // ========================
    // ORDERS
    // ========================
    getOrders() { return this.get(this.KEYS.ORDERS) || []; },

    getOrderById(id) { return this.getOrders().find(o => o.id === id); },

    saveOrder(order) {
        const orders = this.getOrders();
        const idx = orders.findIndex(o => o.id === order.id);
        if (idx >= 0) {
            orders[idx] = { ...orders[idx], ...order, updatedAt: new Date().toISOString() };
        } else {
            order.id = order.id || this.generateId('ORD');
            order.createdAt = order.createdAt || new Date().toISOString();
            order.updatedAt = new Date().toISOString();
            orders.unshift(order);
        }
        this.set(this.KEYS.ORDERS, orders);
        return order;
    },

    updateOrderStatus(orderId, newStatus, riderId = null) {
        const orders = this.getOrders();
        const idx = orders.findIndex(o => o.id === orderId);
        if (idx < 0) return null;

        orders[idx].status = newStatus;
        orders[idx].updatedAt = new Date().toISOString();
        if (riderId) orders[idx].riderId = riderId;

        if (!orders[idx].statusHistory) orders[idx].statusHistory = [];
        orders[idx].statusHistory.push({
            status: newStatus,
            timestamp: new Date().toISOString(),
            riderId: riderId
        });

        this.set(this.KEYS.ORDERS, orders);
        return orders[idx];
    },

    deleteOrder(orderId) {
        this.set(this.KEYS.ORDERS, this.getOrders().filter(o => o.id !== orderId));
    },

    getOrdersByStatus(status) {
        return this.getOrders().filter(o => o.status === status);
    },

    getOrdersByMerchant(merchantId) {
        return this.getOrders().filter(o => o.merchantId === merchantId);
    },

    getOrdersByRider(riderId) {
        return this.getOrders().filter(o => o.riderId === riderId);
    },

    // ========================
    // RIDERS
    // ========================
    getRiders() { return this.get(this.KEYS.RIDERS) || []; },

    getRiderById(id) { return this.getRiders().find(r => r.id === id); },

    saveRider(rider) {
        const riders = this.getRiders();
        const idx = riders.findIndex(r => r.id === rider.id);
        if (idx >= 0) {
            riders[idx] = { ...riders[idx], ...rider };
        } else {
            rider.id = rider.id || this.generateId('RDR');
            riders.push(rider);
        }
        this.set(this.KEYS.RIDERS, riders);
        return rider;
    },

    deleteRider(riderId) {
        this.set(this.KEYS.RIDERS, this.getRiders().filter(r => r.id !== riderId));
    },

    getAvailableRiders() {
        return this.getRiders().filter(r => r.status === 'available' && r.accountStatus !== 'suspended');
    },

    updateRiderStatus(riderId, status) {
        const riders = this.getRiders();
        const idx = riders.findIndex(r => r.id === riderId);
        if (idx >= 0) {
            riders[idx].status = status;
            this.set(this.KEYS.RIDERS, riders);
            return riders[idx];
        }
        return null;
    },

    // Create rider + user account together
    createRiderWithAccount(riderData, accountData) {
        // Save rider record
        const rider = this.saveRider({
            ...riderData,
            status: riderData.status || 'available',
            accountStatus: riderData.accountStatus || 'active',
            rating: riderData.rating || '4.0',
            totalDeliveries: riderData.totalDeliveries || 0,
            joinDate: new Date().toISOString()
        });

        // Save user account linked to rider
        const user = this.saveUser({
            name: riderData.name,
            username: accountData.username,
            password: accountData.password,
            role: 'rider',
            riderId: rider.id,
            phone: riderData.phone,
            accountStatus: riderData.accountStatus || 'active'
        });

        return { rider, user };
    },

    // Update rider account status (active / suspended)
    updateRiderAccountStatus(riderId, accountStatus) {
        const riders = this.getRiders();
        const idx = riders.findIndex(r => r.id === riderId);
        if (idx >= 0) {
            riders[idx].accountStatus = accountStatus;
            this.set(this.KEYS.RIDERS, riders);
        }
        // Also update user account
        const users = this.getUsers();
        const uIdx = users.findIndex(u => u.riderId === riderId);
        if (uIdx >= 0) {
            users[uIdx].accountStatus = accountStatus;
            this.set(this.KEYS.USERS, users);
        }
    },

    // Get rider's user account
    getRiderUser(riderId) {
        return this.getUsers().find(u => u.role === 'rider' && u.riderId === riderId);
    },

    // ========================
    // MERCHANTS
    // ========================
    getMerchants() { return this.get(this.KEYS.MERCHANTS) || []; },

    getMerchantById(id) { return this.getMerchants().find(m => m.id === id); },

    saveMerchant(merchant) {
        const merchants = this.getMerchants();
        const idx = merchants.findIndex(m => m.id === merchant.id);
        if (idx >= 0) {
            merchants[idx] = { ...merchants[idx], ...merchant };
        } else {
            merchant.id = merchant.id || this.generateId('MRC');
            merchants.push(merchant);
        }
        this.set(this.KEYS.MERCHANTS, merchants);
        return merchant;
    },

    getMerchantUser(merchantId) {
        return this.getUsers().find(u => u.role === 'merchant' && u.merchantId === merchantId);
    },

    // ========================
    // NOTIFICATIONS
    // ========================
    getNotifications(userRole = null) {
        let notifs = this.get(this.KEYS.NOTIFICATIONS) || [];
        if (userRole) {
            notifs = notifs.filter(n => n.target === userRole || n.target === 'all');
        }
        return notifs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    },

    addNotification(notification) {
        const notifs = this.get(this.KEYS.NOTIFICATIONS) || [];
        notification.id = this.generateId('NTF');
        notification.timestamp = new Date().toISOString();
        notification.read = false;
        notifs.unshift(notification);
        if (notifs.length > 100) notifs.length = 100;
        this.set(this.KEYS.NOTIFICATIONS, notifs);
        return notification;
    },

    markNotificationRead(notifId) {
        const notifs = this.get(this.KEYS.NOTIFICATIONS) || [];
        const idx = notifs.findIndex(n => n.id === notifId);
        if (idx >= 0) { notifs[idx].read = true; this.set(this.KEYS.NOTIFICATIONS, notifs); }
    },

    markAllNotificationsRead(userRole) {
        const notifs = this.get(this.KEYS.NOTIFICATIONS) || [];
        notifs.forEach(n => { if (n.target === userRole || n.target === 'all') n.read = true; });
        this.set(this.KEYS.NOTIFICATIONS, notifs);
    },

    getUnreadCount(userRole) {
        return this.getNotifications(userRole).filter(n => !n.read).length;
    },

    // ========================
    // STATS
    // ========================
    getStats() {
        const orders = this.getOrders();
        const riders = this.getRiders();
        const merchants = this.getMerchants();

        return {
            totalOrders: orders.length,
            pendingOrders: orders.filter(o => o.status === 'pending').length,
            approvedOrders: orders.filter(o => o.status === 'approved').length,
            assignedOrders: orders.filter(o => o.status === 'assigned').length,
            activeOrders: orders.filter(o => !['delivered', 'rejected', 'cancelled', 'failed'].includes(o.status)).length,
            deliveredOrders: orders.filter(o => o.status === 'delivered').length,
            cancelledOrders: orders.filter(o => o.status === 'cancelled').length,
            rejectedOrders: orders.filter(o => o.status === 'rejected').length,
            failedOrders: orders.filter(o => o.status === 'failed').length,
            totalRevenue: orders.filter(o => o.status === 'delivered').reduce((s, o) => s + (o.deliveryFee || 0), 0),
            totalRiders: riders.length,
            availableRiders: riders.filter(r => r.status === 'available').length,
            busyRiders: riders.filter(r => r.status === 'busy').length,
            totalMerchants: merchants.length,
            activeMerchants: merchants.filter(m => m.status === 'active').length
        };
    }
};
