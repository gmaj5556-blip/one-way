/* ===== ONE WAY - Demo Data Seeder ===== */
/* Seeds localStorage with realistic testing data */

const DataSeed = {
    init() {
        if (OneWayDB.get('oneway_seeded')) return;

        console.log('🌱 Seeding database...');
        this.seedUsersAndProfiles();
        this.seedOrders();
        this.seedSettings();
        
        OneWayDB.set('oneway_seeded', true);
        console.log('✅ Database seeded successfully!');
    },

    seedUsersAndProfiles() {
        // 1. Admin Account
        OneWayDB.saveUser({
            id: 'USR-ADMIN',
            name: 'أحمد المدير',
            username: 'admin',
            password: 'admin123',
            role: 'admin',
            phone: '01001234567'
        });

        // 2. Merchants
        const merchantsData = [
            { name: 'مطعم الشيف', username: 'chef01', owner: 'محمود سامي' },
            { name: 'بيت الكبابجي', username: 'kebab01', owner: 'سيد علي' }
        ];

        merchantsData.forEach((m, idx) => {
            const merchant = OneWayDB.saveMerchant({
                name: m.name,
                ownerName: m.owner,
                phone: `011${String(10000000 + idx)}`,
                area: ['المعادي', 'مدينة نصر'][idx % 2],
                address: `شارع التحرير، عمارة ${idx + 2}`,
                status: 'active',
                rating: 4.5
            });

            OneWayDB.saveUser({
                name: m.owner,
                username: m.username,
                password: '123456',
                role: 'merchant',
                merchantId: merchant.id,
                phone: merchant.phone
            });
        });

        // 3. Unique Riders
        const ridersData = [
            { name: 'عمر المندوب', username: 'omar01' },
            { name: 'أحمد محمد', username: 'ahmed.m' },
            { name: 'محمد علي', username: 'mohamed.ali' }
        ];

        ridersData.forEach((r, idx) => {
            OneWayDB.createRiderWithAccount({
                name: r.name,
                phone: `012${String(10000000 + idx)}`,
                area: ['المعادي', 'الدقي', 'المهندسين'][idx % 3],
                vehicle: ['موتوسيكل', 'عربية', 'سكوتر'][idx % 3],
                status: 'available',
                rating: (4 + (idx * 0.2)).toFixed(1)
            }, {
                username: r.username,
                password: '123456'
            });
        });
    },

    seedOrders() {
        const merchants = OneWayDB.getMerchants();
        const riders = OneWayDB.getAvailableRiders();
        if(!merchants.length || !riders.length) return;

        const sampleOrders = [
            { status: 'pending', mId: merchants[0].id },
            { status: 'assigned', mId: merchants[1].id, rId: riders[0].id },
            { status: 'delivering', mId: merchants[0].id, rId: riders[1].id },
            { status: 'delivered', mId: merchants[1].id, rId: riders[2].id }
        ];

        sampleOrders.forEach((o, idx) => {
            OneWayDB.saveOrder({
                merchantId: o.mId,
                merchantName: OneWayDB.getMerchantById(o.mId).name,
                riderId: o.rId || null,
                riderName: o.rId ? OneWayDB.getRiderById(o.rId).name : null,
                customerName: `عميل ${idx + 1}`,
                customerPhone: '01012345678',
                customerAddress: `عنوان العميل ${idx + 1}`,
                items: `وجبة كومبو x${idx + 1}`,
                totalAmount: (idx + 1) * 150,
                deliveryFee: 25,
                paymentMethod: 'كاش',
                status: o.status,
                statusHistory: [{ status: 'pending', timestamp: new Date().toISOString() }]
            });
        });
    },

    seedSettings() {
        OneWayDB.set(OneWayDB.KEYS.SETTINGS, {
            companyName: 'ONE WAY',
            currency: 'جنيه',
            defaultDeliveryFee: 25
        });
    }
};

// Initialize instantly if loaded
DataSeed.init();
