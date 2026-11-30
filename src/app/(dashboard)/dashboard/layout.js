import DashboardLayout from '../DashboardLayout';
import { requireAuth } from '@/libs/authGuard';

export default async function DashboardLayoutRoot({ children }) {
    await requireAuth();

    const menuItems = [
        { label: 'Dashboard', icon: 'fa fa-home', href: '/dashboard', active: true },
        { label: 'Profile', icon: 'fa fa-user', href: '/dashboard/profile' },
    ];

    return (
        <DashboardLayout title="User Dashboard" menuItems={menuItems}>
            {children}
        </DashboardLayout>
    );
}
