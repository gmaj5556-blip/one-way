/* ===== ONE WAY - Authentication System ===== */

const Auth = {
    /**
     * Login with username + password. Role is auto-detected from account.
     * Returns user object on success, or { error: string } on failure.
     */
    login(username, password) {
        const users = OneWayDB.getUsers();
        const user = users.find(u => u.username === username && u.password === password);

        if (!user) return { error: 'invalid', message: 'اسم المستخدم أو كلمة المرور غلط' };
        if (user.accountStatus === 'suspended') return { error: 'suspended', message: 'الحساب ده موقوف. تواصل مع الإدارة' };

        // Set session
        OneWayDB.setCurrentUser(user);
        return { success: true, user };
    },

    /** Logout current user */
    logout() {
        OneWayDB.logout();
    },

    /** Get current logged-in user */
    getCurrentUser() {
        return OneWayDB.getCurrentUser();
    },

    /** Check if user is logged in */
    isLoggedIn() {
        return !!this.getCurrentUser();
    },

    /**
     * Require a specific role. Redirects to login if not authenticated or wrong role.
     * Returns user object if authenticated.
     */
    requireRole(role) {
        const user = this.getCurrentUser();
        if (!user || user.role !== role) {
            this.logout();
            window.location.href = '../index.html';
            return null;
        }
        // Re-verify account is still active (admin might have suspended it)
        const freshUser = OneWayDB.getUserById(user.id);
        if (!freshUser || freshUser.accountStatus === 'suspended') {
            this.logout();
            window.location.href = '../index.html';
            return null;
        }
        return freshUser;
    },

    /** Get redirect URL based on user role */
    getRedirectUrl(user) {
        switch (user.role) {
            case 'admin':    return 'admin/dashboard.html';
            case 'merchant': return 'merchant/dashboard.html';
            case 'rider':    return 'rider/dashboard.html';
            default:         return 'index.html';
        }
    },

    /** Change password for current user */
    changePassword(oldPassword, newPassword) {
        const user = this.getCurrentUser();
        if (!user) return { error: 'لازم تسجل دخول الأول' };

        const freshUser = OneWayDB.getUserById(user.id);
        if (freshUser.password !== oldPassword) return { error: 'كلمة المرور القديمة غلط' };

        freshUser.password = newPassword;
        OneWayDB.saveUser(freshUser);
        OneWayDB.setCurrentUser(freshUser);
        return { success: true };
    },

    /** Admin: reset a user's password */
    adminResetPassword(userId, newPassword) {
        const admin = this.getCurrentUser();
        if (!admin || admin.role !== 'admin') return { error: 'لازم تكون أدمن' };

        const user = OneWayDB.getUserById(userId);
        if (!user) return { error: 'المستخدم مش موجود' };

        user.password = newPassword;
        OneWayDB.saveUser(user);
        return { success: true };
    }
};
