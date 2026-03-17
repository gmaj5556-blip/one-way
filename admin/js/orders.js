/* ===== Admin Orders Page JS ===== */

let currentFilter = 'all';
let currentSearch = '';
let currentPage = 1;
const perPage = 10;

document.addEventListener('DOMContentLoaded', () => {
    const user = OneWayDB.getCurrentUser();
    if (!user || user.role !== 'admin') { window.location.href = '../index.html'; return; }
    Utils.initPage('admin');
    updateCounts();
    renderOrders();
});

function updateCounts() {
    const orders = OneWayDB.getOrders();
    const activeStatuses = ['accepted', 'on-way', 'picked-up', 'delivering'];

    document.getElementById('countAll').textContent = orders.length;
    document.getElementById('countPending').textContent = orders.filter(o => o.status === 'pending').length;
    document.getElementById('countApproved').textContent = orders.filter(o => o.status === 'approved').length;
    document.getElementById('countAssigned').textContent = orders.filter(o => o.status === 'assigned').length;
    document.getElementById('countActive').textContent = orders.filter(o => activeStatuses.includes(o.status)).length;
    document.getElementById('countDelivered').textContent = orders.filter(o => o.status === 'delivered').length;
    document.getElementById('countCancelled').textContent = orders.filter(o => ['cancelled', 'rejected', 'failed'].includes(o.status)).length;

    const pendingBadge = document.getElementById('pendingBadge');
    const pendingCount = orders.filter(o => o.status === 'pending').length;
    if (pendingBadge) {
        pendingBadge.textContent = pendingCount;
        pendingBadge.style.display = pendingCount > 0 ? 'inline' : 'none';
    }
}

function filterOrders(status, tab) {
    currentFilter = status;
    currentPage = 1;

    // Update active tab
    document.querySelectorAll('.status-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');

    const titles = {
        'all': '📦 كل الطلبات',
        'pending': '⏳ طلبات قيد الانتظار',
        'approved': '✅ طلبات تمت الموافقة',
        'assigned': '🏍️ طلبات تم تعيينها',
        'active': '🚚 طلبات نشطة',
        'delivered': '🎉 طلبات تم تسليمها',
        'cancelled': '❌ طلبات ملغية/مرفوضة'
    };
    document.getElementById('tableTitle').textContent = titles[status] || '📦 الطلبات';

    renderOrders();
}

function searchOrders(query) {
    currentSearch = query.trim().toLowerCase();
    currentPage = 1;
    renderOrders();
}

function getFilteredOrders() {
    let orders = OneWayDB.getOrders();
    const activeStatuses = ['accepted', 'on-way', 'picked-up', 'delivering'];

    // Apply status filter
    if (currentFilter === 'active') {
        orders = orders.filter(o => activeStatuses.includes(o.status));
    } else if (currentFilter === 'cancelled') {
        orders = orders.filter(o => ['cancelled', 'rejected', 'failed'].includes(o.status));
    } else if (currentFilter !== 'all') {
        orders = orders.filter(o => o.status === currentFilter);
    }

    // Apply search
    if (currentSearch) {
        orders = orders.filter(o =>
            o.id.toLowerCase().includes(currentSearch) ||
            o.customerName.toLowerCase().includes(currentSearch) ||
            o.merchantName.toLowerCase().includes(currentSearch) ||
            (o.riderName && o.riderName.toLowerCase().includes(currentSearch)) ||
            o.customerPhone.includes(currentSearch)
        );
    }

    return orders;
}

function renderOrders() {
    const filtered = getFilteredOrders();
    const totalPages = Math.ceil(filtered.length / perPage);
    const start = (currentPage - 1) * perPage;
    const pageOrders = filtered.slice(start, start + perPage);

    const tbody = document.getElementById('ordersTableBody');

    if (pageOrders.length === 0) {
        tbody.innerHTML = `
            <tr><td colspan="9">
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <h3>مفيش طلبات</h3>
                    <p>مفيش طلبات بالفلتر ده</p>
                </div>
            </td></tr>
        `;
        document.getElementById('pagination').innerHTML = '';
        return;
    }

    tbody.innerHTML = pageOrders.map((order, i) => `
        <tr style="animation: fadeIn 0.3s ease ${i * 0.03}s both;" class="order-row">
            <td>
                <strong style="color:var(--primary-light);cursor:pointer;" onclick="showOrderDetail('${order.id}')">
                    ${order.id}
                </strong>
            </td>
            <td>${order.merchantName}</td>
            <td>
                <div class="order-customer-info">
                    <span class="name">${order.customerName}</span>
                    <span class="phone">${Utils.formatPhone(order.customerPhone)}</span>
                </div>
            </td>
            <td><span class="order-address" title="${order.customerAddress}">${order.customerAddress}</span></td>
            <td><strong>${Utils.formatCurrency(order.totalAmount)}</strong></td>
            <td>
                ${order.riderName ? `
                    <div class="order-rider-info">
                        <div class="rider-mini-avatar">${order.riderName.charAt(0)}</div>
                        <span>${order.riderName}</span>
                    </div>
                ` : '<span style="color:var(--text-muted);">—</span>'}
            </td>
            <td>${Utils.statusBadge(order.status)}</td>
            <td><span class="order-date">${Utils.timeAgo(order.createdAt)}</span></td>
            <td>
                <div class="action-btns">
                    ${getOrderActions(order)}
                </div>
            </td>
        </tr>
    `).join('');

    renderPagination(totalPages);
}

function getOrderActions(order) {
    let buttons = `
        <button class="btn btn-secondary btn-icon btn-sm" onclick="showOrderDetail('${order.id}')" title="تفاصيل">
            <i class="fas fa-eye"></i>
        </button>
    `;

    switch (order.status) {
        case 'pending':
            buttons += `
                <button class="btn btn-success btn-icon btn-sm" onclick="approveOrder('${order.id}')" title="موافقة">
                    <i class="fas fa-check"></i>
                </button>
                <button class="btn btn-danger btn-icon btn-sm" onclick="rejectOrder('${order.id}')" title="رفض">
                    <i class="fas fa-times"></i>
                </button>
            `;
            break;
        case 'approved':
            buttons += `
                <button class="btn btn-primary btn-icon btn-sm" onclick="openAssignModal('${order.id}')" title="تعيين مندوب">
                    <i class="fas fa-user-plus"></i>
                </button>
            `;
            break;
        case 'assigned':
        case 'accepted':
        case 'on-way':
        case 'picked-up':
        case 'delivering':
            buttons += `
                <button class="btn btn-warning btn-icon btn-sm" onclick="advanceOrderStatus('${order.id}')" title="المرحلة التالية">
                    <i class="fas fa-forward"></i>
                </button>
                <button class="btn btn-danger btn-icon btn-sm" onclick="cancelOrder('${order.id}')" title="إلغاء">
                    <i class="fas fa-ban"></i>
                </button>
            `;
            break;
    }

    return buttons;
}

async function approveOrder(orderId) {
    const confirmed = await Utils.showConfirm('موافقة على الطلب؟', `الموافقة على الطلب ${orderId}؟`, 'success');
    if (!confirmed) return;

    await Utils.simulateDelay(400);
    OneWayDB.updateOrderStatus(orderId, 'approved');
    NotificationSystem.push('order', 'تمت الموافقة ✅', `تمت الموافقة على الطلب ${orderId}`, 'admin');
    Toast.success('تمام! 👍', 'تمت الموافقة على الطلب');
    refresh();
}

async function rejectOrder(orderId) {
    const confirmed = await Utils.showConfirm('رفض الطلب؟', `هل أنت متأكد من رفض الطلب ${orderId}؟`, 'danger');
    if (!confirmed) return;

    await Utils.simulateDelay(400);
    OneWayDB.updateOrderStatus(orderId, 'rejected');
    NotificationSystem.push('alert', 'طلب مرفوض ❌', `تم رفض الطلب ${orderId}`, 'admin');
    Toast.warning('تم الرفض', 'الطلب تم رفضه');
    SoundFX.playNotification('error');
    refresh();
}

async function cancelOrder(orderId) {
    const confirmed = await Utils.showConfirm('إلغاء الطلب؟', `هل أنت متأكد من إلغاء الطلب ${orderId}؟`, 'danger');
    if (!confirmed) return;

    const order = OneWayDB.getOrderById(orderId);
    await Utils.simulateDelay(400);

    OneWayDB.updateOrderStatus(orderId, 'cancelled');

    // Free rider if assigned
    if (order && order.riderId) {
        OneWayDB.updateRiderStatus(order.riderId, 'available');
    }

    NotificationSystem.push('alert', 'طلب ملغي ❌', `الطلب ${orderId} تم إلغاؤه`, 'admin');
    Toast.warning('تم الإلغاء', 'الطلب تم إلغاؤه');
    refresh();
}

function openAssignModal(orderId) {
    const riders = OneWayDB.getAvailableRiders();

    if (riders.length === 0) {
        Toast.warning('مفيش مندوبين 😞', 'مفيش مندوبين متاحين دلوقتي');
        return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div class="modal">
            <div class="modal-header">
                <h3>🏍️ تعيين مندوب</h3>
                <button class="modal-close" onclick="closeModal(this)"><i class="fas fa-times"></i></button>
            </div>
            <div class="modal-body">
                <p style="color:var(--text-secondary);margin-bottom:16px;">اختر مندوب للطلب <strong style="color:var(--primary-light);">${orderId}</strong></p>
                <div class="form-group">
                    <label>المندوب المتاح</label>
                    <select class="form-control" id="assignRiderSelect">
                        <option value="">اختر مندوب...</option>
                        ${riders.map(r => `<option value="${r.id}">🏍️ ${r.name} — ${r.area} (${r.vehicle}) ⭐ ${r.rating}</option>`).join('')}
                    </select>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-primary" onclick="assignRiderToOrder('${orderId}')">
                    <i class="fas fa-check"></i> تعيين المندوب
                </button>
                <button class="btn btn-secondary" onclick="closeModal(this)">إلغاء</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('active'));
}

async function assignRiderToOrder(orderId) {
    const riderId = document.getElementById('assignRiderSelect').value;
    if (!riderId) { Toast.error('خطأ', 'لازم تختار مندوب'); return; }

    const rider = OneWayDB.getRiderById(riderId);
    await Utils.simulateDelay(500);

    OneWayDB.updateOrderStatus(orderId, 'assigned', riderId);
    const order = OneWayDB.getOrderById(orderId);
    if (order) { order.riderName = rider.name; OneWayDB.saveOrder(order); }
    OneWayDB.updateRiderStatus(riderId, 'busy');

    closeActiveModal();

    NotificationSystem.push('rider', 'تم التعيين 🏍️', `${rider.name} اتعين للطلب ${orderId}`, 'admin');
    Toast.success('تمام! 🚀', `${rider.name} اتعين للطلب`);
    SoundFX.playNotification('assigned');
    refresh();
}

async function advanceOrderStatus(orderId) {
    const order = OneWayDB.getOrderById(orderId);
    if (!order) return;

    const statusInfo = OneWayDB.STATUS_FLOW[order.status];
    if (!statusInfo || !statusInfo.next) {
        Toast.info('ملاحظة', 'الطلب وصل لآخر مرحلة');
        return;
    }

    const nextStatus = statusInfo.next;
    const nextLabel = OneWayDB.STATUS_FLOW[nextStatus].label;

    const confirmed = await Utils.showConfirm('تحديث الحالة؟', `تغيير الحالة لـ "${nextLabel}"؟`, 'warning');
    if (!confirmed) return;

    await Utils.simulateDelay(400);
    OneWayDB.updateOrderStatus(orderId, nextStatus);

    if (nextStatus === 'delivered') {
        if (order.riderId) OneWayDB.updateRiderStatus(order.riderId, 'available');
        NotificationSystem.push('delivery', 'تم التسليم! 🎉', `الطلب ${orderId} تم تسليمه`, 'admin');
        SoundFX.playNotification('delivered');
        Utils.showSuccessAnimation('تم التسليم! 🎉', 'الطلب اتسلم بنجاح');
    } else {
        NotificationSystem.push('order', 'تحديث حالة', `${orderId} → ${nextLabel}`, 'admin');
    }

    Toast.success('تم التحديث ✅', nextLabel);
    refresh();
}

function showOrderDetail(orderId) {
    const order = OneWayDB.getOrderById(orderId);
    if (!order) return;

    const statusInfo = Utils.getStatusInfo(order.status);

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div class="modal" style="max-width:650px;">
            <div class="modal-header">
                <h3>📦 تفاصيل الطلب ${order.id}</h3>
                <button class="modal-close" onclick="closeModal(this)"><i class="fas fa-times"></i></button>
            </div>
            <div class="modal-body">
                <div style="text-align:center;margin-bottom:20px;">
                    ${Utils.statusBadge(order.status)}
                </div>

                <div class="order-detail-grid">
                    <div class="order-detail-section">
                        <h4>👤 بيانات العميل</h4>
                        <div class="detail-row"><span class="label">الاسم</span><span class="value">${order.customerName}</span></div>
                        <div class="detail-row"><span class="label">التليفون</span><span class="value">${Utils.formatPhone(order.customerPhone)}</span></div>
                        <div class="detail-row"><span class="label">العنوان</span><span class="value">${order.customerAddress}</span></div>
                    </div>

                    <div class="order-detail-section">
                        <h4>🏪 بيانات التاجر</h4>
                        <div class="detail-row"><span class="label">التاجر</span><span class="value">${order.merchantName}</span></div>
                        <div class="detail-row"><span class="label">عنوان الاستلام</span><span class="value">${order.pickupAddress}</span></div>
                    </div>
                </div>

                <div class="order-detail-section">
                    <h4>💰 تفاصيل مالية</h4>
                    <div class="detail-row"><span class="label">المبلغ</span><span class="value">${Utils.formatCurrency(order.totalAmount)}</span></div>
                    <div class="detail-row"><span class="label">رسوم التوصيل</span><span class="value">${Utils.formatCurrency(order.deliveryFee)}</span></div>
                    <div class="detail-row"><span class="label">طريقة الدفع</span><span class="value">${order.paymentMethod}</span></div>
                    <div class="detail-row"><span class="label">الأصناف</span><span class="value">${order.items}</span></div>
                    ${order.notes ? `<div class="detail-row"><span class="label">ملاحظات</span><span class="value">${order.notes}</span></div>` : ''}
                </div>

                ${order.riderName ? `
                <div class="order-detail-section">
                    <h4>🏍️ بيانات المندوب</h4>
                    <div class="detail-row"><span class="label">المندوب</span><span class="value">${order.riderName}</span></div>
                </div>
                ` : ''}

                ${order.statusHistory && order.statusHistory.length > 0 ? `
                <div class="order-detail-section">
                    <h4>📜 سجل الحالات</h4>
                    <div class="status-timeline">
                        ${order.statusHistory.map((sh, i) => `
                            <div class="timeline-item ${i === order.statusHistory.length - 1 ? 'active' : ''}">
                                <strong>${OneWayDB.STATUS_FLOW[sh.status]?.label || sh.status}</strong>
                                <div class="time">${Utils.formatDateTime(sh.timestamp)}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}
            </div>
            <div class="modal-footer">
                ${getModalActions(order)}
                <button class="btn btn-secondary" onclick="closeModal(this)">إغلاق</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('active'));
}

function getModalActions(order) {
    switch (order.status) {
        case 'pending':
            return `
                <button class="btn btn-success" onclick="closeActiveModal();approveOrder('${order.id}')"><i class="fas fa-check"></i> موافقة</button>
                <button class="btn btn-danger" onclick="closeActiveModal();rejectOrder('${order.id}')"><i class="fas fa-times"></i> رفض</button>
            `;
        case 'approved':
            return `<button class="btn btn-primary" onclick="closeActiveModal();openAssignModal('${order.id}')"><i class="fas fa-user-plus"></i> تعيين مندوب</button>`;
        case 'assigned':
        case 'accepted':
        case 'on-way':
        case 'picked-up':
        case 'delivering':
            return `<button class="btn btn-warning" onclick="closeActiveModal();advanceOrderStatus('${order.id}')"><i class="fas fa-forward"></i> المرحلة التالية</button>`;
        default:
            return '';
    }
}

function closeModal(btn) {
    const overlay = btn.closest('.modal-overlay');
    if (overlay) {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
    }
}

function closeActiveModal() {
    const overlay = document.querySelector('.modal-overlay.active');
    if (overlay) {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
    }
}

function renderPagination(totalPages) {
    const container = document.getElementById('pagination');
    if (totalPages <= 1) { container.innerHTML = ''; return; }

    let html = `<button onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}><i class="fas fa-chevron-right"></i></button>`;

    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 1) {
            html += `<button class="${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
        } else if (Math.abs(i - currentPage) === 2) {
            html += `<button disabled>…</button>`;
        }
    }

    html += `<button onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}><i class="fas fa-chevron-left"></i></button>`;
    container.innerHTML = html;
}

function goToPage(page) {
    const total = Math.ceil(getFilteredOrders().length / perPage);
    if (page < 1 || page > total) return;
    currentPage = page;
    renderOrders();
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
    OneWayDB.saveOrder(newOrder);
    NotificationSystem.push('order', 'طلب جديد! 🆕', `طلب جديد من ${merchant.name}`, 'admin');
    SoundFX.playNotification('new-order');
    Toast.success('طلب جديد! 📦', `طلب جديد من ${merchant.name}`);
    refresh();
}

function refresh() {
    updateCounts();
    renderOrders();
}

function logout() {
    OneWayDB.logout();
    window.location.href = '../index.html';
}
