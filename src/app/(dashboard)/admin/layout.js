import DashboardLayout from '../DashboardLayout';
import { requireRole } from '@/libs/authGuard';

// Server Component – hard guard
export default async function AdminLayout({ children }) {
  await requireRole(['ADMIN']);

  const adminMenu = [
    { label: 'Overview', icon: 'fa fa-home', href: '/admin' },
    { label: 'Analytics', icon: 'fa fa-chart-line', href: '/admin/analytics' },
    { label: 'Bulk Email', icon: 'fa fa-envelope', href: '/admin/bulk-email' },
    { label: 'Users', icon: 'fa fa-users', href: '/admin/users' },
    { label: 'Marketplace', icon: 'fa fa-store', href: '/admin/market-place' },
    { label: 'Market Prices', icon: 'fa fa-chart-bar', href: '/admin/market-prices' },
    { label: 'Projects', icon: 'fa fa-diagram-project', href: '/admin/projects' },
    { label: 'Services', icon: 'fa fa-cogs', href: '/admin/services' },
    { label: 'Training Registrations', icon: 'fa fa-graduation-cap', href: '/admin/knowledge-hub/training-registration' },
    { label: 'SFM Submissions', icon: 'fa fa-handshake', href: '/admin/sfm-interests' },
  ];

  return (
    <DashboardLayout title="Admin Control Panel" menuItems={adminMenu}>
      {children}
    </DashboardLayout>
  );
}
