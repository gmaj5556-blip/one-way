/* ===== Admin Dashboard JS ===== */

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    Utils.initPage('admin');
    loadStats();
    loadRecentOrders();
    loadActiveRiders();
    loadOrderDistribution();
    updatePendingBadge();
    setCurrentDate();

    // Simulate live updates every 30 seconds
    setInterval(() => {
        loadStats();
        updatePendingBadge();
    }, 30000);
});

window.refresh = function() {
    loadStats();
    loadRecentOrders();
    loadActiveRiders();
    loadOrderDistribution();
    updatePendingBadge();
};

function checkAuth() {
    const user = OneWayDB.getCurrentUser();
    if (!user || user.role !== 'admin') {
        window.location.href = '../index.html';
        return;
    }
    document.getElementById('userName').textContent = user.name;
}

function setCurrentDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('currentDate').textContent = now.toLocaleDateString('ar-EG', options);
}

function loadStats() {
    const stats = OneWayDB.getStats();

    animateCounter('statTotalOrders', stats.totalOrders);
    animateCounter('statPending', stats.pendingOrders);
    animateCounter('statActive', stats.activeOrders);
    animateCounter('statDelivered', stats.deliveredOrders);
    document.getElementById('statRevenue').textContent = Utils.formatCurrency(stats.totalRevenue);
    document.getElementById('statRiders').textContent = `${stats.availableRiders} / ${stats.totalRiders}`;
}

function animateCounter(elementId, target) {
    const el = document.getElementById(elementId);
    if (!el) return;
    const current = parseInt(el.textContent) || 0;
    if (current === target) return;

    const duration = 500;
    const step = (target - current) / (duration / 16);
    let value = current;

    const timer = setInterval(() => {
        value += step;
        if ((step > 0 && value >= target) || (step < 0 && value <= target)) {
            value = target;
            clearInterval(timer);
        }
        el.textContent = Math.round(value);
    }, 16);
}

function loadRecentOrders() {
    const orders = OneWayDB.getOrders().slice(0, 8);
    const tbody = document.getElementById('recentOrdersBody');

    if (orders.length === 0) {
        tbody.innerHTML = `
            <tr><td colspan="6">
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <h3>مفيش طلبات لسه</h3>
                    <p>أول ما يجيلك طلب هيظهر هنا</p>
                </div>
            </td></tr>
        `;
        return;
    }

    tbody.innerHTML = orders.map((order, index) => `
        <tr style="animation: fadeIn 0.3s ease ${index * 0.05}s both;">
            <td><strong style="color:var(--primary-light);">${order.id}</strong></td>
            <td>${order.merchantName}</td>
            <td>${order.customerName}</td>
            <td><strong>${Utils.formatCurrency(order.totalAmount)}</strong></td>
            <td>${Utils.statusBadge(order.status)}</td>
            <td>
                <div class="action-btns">
                    ${getQuickActionButtons(order)}
                </div>
            </td>
        </tr>
    `).join('');
}

function getQuickActionButtons(order) {
    const status = order.status;
    let html = '';

    switch (status) {
        case 'pending':
            html = `
                <button class="btn btn-success btn-sm" onclick="quickApprove('${order.id}')">
                    <i class="fas fa-check"></i> موافقة
                </button>
                <button class="btn btn-danger btn-sm" onclick="quickReject('${order.id}')">
                    <i class="fas fa-times"></i>
                </button>
            `;
            break;
        case 'approved':
            html = `
                <button class="btn btn-primary btn-sm" onclick="openAssignModal('${order.id}')">
                    <i class="fas fa-user-plus"></i> تعيين مندوب
                </button>
            `;
            break;
        case 'assigned':
        case 'accepted':
        case 'on-way':
        case 'picked-up':
        case 'delivering':
            html = `
                <button class="btn btn-secondary btn-sm" onclick="advanceStatus('${order.id}')">
                    <i class="fas fa-forward"></i> التالي
                </button>
            `;
            break;
        default:
            html = `<span style="color:var(--text-muted);font-size:0.75rem;">—</span>`;
    }

    return html;
}

async function quickApprove(orderId) {
    const confirmed = await Utils.showConfirm('موافقة على الطلب؟', `هل أنت متأكد من الموافقة على الطلب ${orderId}؟`, 'success');
    if (!confirmed) return;

    await Utils.simulateDelay(400);
    OneWayDB.updateOrderStatus(orderId, 'approved');
    NotificationSystem.push('order', 'تمت الموافقة', `تمت الموافقة على الطلب ${orderId}`, 'admin');
    Toast.success('تمام 👍', 'تمت الموافقة على الطلب');
    loadRecentOrders();
    loadStats();
    updatePendingBadge();
}

async function quickReject(orderId) {
    const confirmed = await Utils.showConfirm('رفض الطلب؟', `هل أنت متأكد من رفض الطلب ${orderId}؟`, 'danger');
    if (!confirmed) return;

    await Utils.simulateDelay(400);
    OneWayDB.updateOrderStatus(orderId, 'rejected');
    NotificationSystem.push('alert', 'طلب مرفوض', `تم رفض الطلب ${orderId}`, 'admin');
    Toast.warning('تم الرفض', 'تم رفض الطلب');
    loadRecentOrders();
    loadStats();
    updatePendingBadge();
}

function openAssignModal(orderId) {
    const riders = OneWayDB.getAvailableRiders();

    if (riders.length === 0) {
        Toast.warning('مفيش مندوبين', 'مفيش مندوبين متاحين دلوقتي');
        return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div class="modal">
            <div class="modal-header">
                <h3>🏍️ تعيين مندوب للطلب ${orderId}</h3>
                <button class="modal-close" onclick="this.closest('.modal-overlay').classList.remove('active');setTimeout(()=>this.closest('.modal-overlay').remove(),300)">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label>اختر المندوب</label>
                    <select class="form-control" id="assignRiderSelect">
                        <option value="">اختر مندوب...</option>
                        ${riders.map(r => `<option value="${r.id}">${r.name} - ${r.area} (${r.vehicle})</option>`).join('')}
                    </select>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-primary" onclick="assignRider('${orderId}')">
                    <i class="fas fa-check"></i> تعيين
                </button>
                <button class="btn btn-secondary" onclick="this.closest('.modal-overlay').classList.remove('active');setTimeout(()=>this.closest('.modal-overlay').remove(),300)">
                    إلغاء
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('active'));
}

async function assignRider(orderId) {
    const riderId = document.getElementById('assignRiderSelect').value;
    if (!riderId) {
        Toast.error('خطأ', 'لازم تختار مندوب');
        return;
    }

    const rider = OneWayDB.getRiderById(riderId);
    await Utils.simulateDelay(500);

    OneWayDB.updateOrderStatus(orderId, 'assigned', riderId);
    
    // Update order with rider name
    const order = OneWayDB.getOrderById(orderId);
    if (order) {
        order.riderName = rider.name;
        OneWayDB.saveOrder(order);
    }

    // Update rider status
    OneWayDB.updateRiderStatus(riderId, 'busy');

    // Close modal
    const modal = document.querySelector('.modal-overlay');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.remove(), 300);
    }

    NotificationSystem.push('rider', 'تم تعيين مندوب', `${rider.name} تم تعيينه للطلب ${orderId}`, 'admin');
    Toast.success('تمام! 🚀', `تم تعيين ${rider.name} للطلب`);
    SoundFX.playNotification('assigned');

    loadRecentOrders();
    loadStats();
    loadActiveRiders();
}

async function advanceStatus(orderId) {
    const order = OneWayDB.getOrderById(orderId);
    if (!order) return;

    const statusInfo = OneWayDB.STATUS_FLOW[order.status];
    if (!statusInfo || !statusInfo.next) {
        Toast.info('ملاحظة', 'الطلب وصل لآخر مرحلة');
        return;
    }

    const nextStatus = statusInfo.next;
    const nextLabel = OneWayDB.STATUS_FLOW[nextStatus].label;

    const confirmed = await Utils.showConfirm(
        'تحديث الحالة؟',
        `تغيير حالة الطلب ${orderId} إلى "${nextLabel}"؟`,
        'warning'
    );
    if (!confirmed) return;

    await Utils.simulateDelay(400);
    OneWayDB.updateOrderStatus(orderId, nextStatus);

    if (nextStatus === 'delivered') {
        // Free up the rider
        if (order.riderId) {
            OneWayDB.updateRiderStatus(order.riderId, 'available');
        }
        NotificationSystem.push('delivery', 'تم التسليم! 🎉', `الطلب ${orderId} تم تسليمه بنجاح`, 'admin');
        SoundFX.playNotification('delivered');
        Utils.showSuccessAnimation('تم التسليم! 🎉', 'الطلب اتسلم بنجاح');
    } else {
        NotificationSystem.push('order', 'تحديث حالة', `الطلب ${orderId} حالته اتغيرت لـ "${nextLabel}"`, 'admin');
    }

    Toast.success('تم التحديث ✅', `حالة الطلب: ${nextLabel}`);
    loadRecentOrders();
    loadStats();
    loadActiveRiders();
}

function loadActiveRiders() {
    const riders = OneWayDB.getRiders();
    const container = document.getElementById('activeRidersList');

    const riderStatusLabels = {
        'available': 'متاح',
        'busy': 'مشغول',
        'offline': 'غير متصل'
    };

    container.innerHTML = riders.slice(0, 6).map(rider => `
        <div class="rider-item" onclick="window.location.href='riders.html'">
            <div class="rider-avatar ${rider.status}">
                ${rider.name.charAt(0)}
            </div>
            <div class="rider-details">
                <h5>${rider.name}</h5>
                <span>${rider.area} • ${rider.vehicle}</span>
            </div>
            <span class="rider-status ${rider.status}">${riderStatusLabels[rider.status]}</span>
        </div>
    `).join('');
}

function loadOrderDistribution() {
    const stats = OneWayDB.getStats();
    const total = stats.totalOrders || 1;

    const items = [
        { label: 'قيد الانتظار', count: stats.pendingOrders, color: '#FDCB6E' },
        { label: 'تمت الموافقة', count: stats.approvedOrders, color: '#6C5CE7' },
        { label: 'نشطة', count: stats.activeOrders - stats.pendingOrders - stats.approvedOrders, color: '#00CEC9' },
        { label: 'تم التسليم', count: stats.deliveredOrders, color: '#00B894' },
        { label: 'ملغية', count: stats.cancelledOrders, color: '#636E72' },
        { label: 'مرفوضة', count: stats.rejectedOrders, color: '#D63031' }
    ];

    const container = document.getElementById('orderDistribution');
    container.innerHTML = items.map(item => {
        const percent = Math.max((item.count / total) * 100, 0);
        return `
            <div class="dist-item">
                <span class="dist-label">${item.label}</span>
                <div class="dist-bar-wrapper">
                    <div class="dist-bar" style="width:${percent}%;background:${item.color};"></div>
                </div>
                <span class="dist-count">${item.count}</span>
            </div>
        `;
    }).join('');
}

function updatePendingBadge() {
    const pending = OneWayDB.getOrdersByStatus('pending').length;
    const badge = document.getElementById('pendingBadge');
    if (badge) {
        badge.textContent = pending;
        badge.style.display = pending > 0 ? 'inline' : 'none';
    }
}

async function simulateNewOrder() {
    const names = ['أحمد سمير', 'محمد فوزي', 'سارة أحمد', 'نور الدين', 'هدى محمود', 'ياسر كمال'];
    const areas = ['المعادي', 'مدينة نصر', 'التجمع الخامس', 'الشيخ زايد', '6 أكتوبر', 'المهندسين'];
    const merchants = OneWayDB.getMerchants();
    const merchant = merchants[Math.floor(Math.random() * merchants.length)];

    const newOrder = {
        merchantId: merchant.id,
        merchantName: merchant.name,
        customerName: names[Math.floor(Math.random() * names.length)],
        customerPhone: `010${Math.floor(10000000 + Math.random() * 89999999)}`,
        customerAddress: `${Math.floor(Math.random() * 300) + 1} شارع ${['التحرير', 'الجمهورية', 'النيل'][Math.floor(Math.random() * 3)]}، ${areas[Math.floor(Math.random() * areas.length)]}`,
        pickupAddress: merchant.address,
        items: `${Math.floor(Math.random() * 5) + 1} قطعة`,
        totalAmount: Math.floor(Math.random() * 500) + 50,
        deliveryFee: Math.floor(Math.random() * 40) + 15,
        paymentMethod: ['كاش', 'فيزا', 'محفظة إلكترونية'][Math.floor(Math.random() * 3)],
        notes: '',
        status: 'pending',
        statusHistory: [{ status: 'pending', timestamp: new Date().toISOString() }]
    };

    await Utils.simulateDelay(300);
    const saved = OneWayDB.saveOrder(newOrder);

    NotificationSystem.push('order', 'طلب جديد! 🆕', `طلب جديد من ${merchant.name} - ${newOrder.customerName}`, 'admin');
    SoundFX.playNotification('new-order');
    Toast.success('طلب جديد! 📦', `تم استلام طلب جديد من ${merchant.name}`);

    loadRecentOrders();
    loadStats();
    updatePendingBadge();
    loadOrderDistribution();
}

async function resetSystem() {
    const confirmed = await Utils.showConfirm(
        'إعادة تعيين النظام؟',
        'كل البيانات هترجع للأصل. أنت متأكد؟',
        'danger'
    );
    if (!confirmed) return;

    OneWayDB.resetData();
    Toast.info('تم', 'تم إعادة تعيين النظام بنجاح');
    setTimeout(() => location.reload(), 1000);
}

function toggleSound() {
    const enabled = SoundFX.toggle();
    const btn = document.getElementById('soundToggle');
    btn.innerHTML = `<i class="fas fa-volume-${enabled ? 'up' : 'mute'}"></i>`;
    Toast.info(enabled ? 'الصوت شغال 🔊' : 'الصوت مقفول 🔇', '');
}

function logout() {
    OneWayDB.logout();
    window.location.href = '../index.html';
}
