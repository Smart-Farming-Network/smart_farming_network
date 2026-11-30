// app/dashboard/farmers/layout.js
import DashboardLayout from '../DashboardLayout';
import { requireRole } from '@/libs/authGuard';

// Make this a **server component**
export default async function FarmersLayout({ children }) {
  // Protect all routes under farmers/
  await requireRole(['FARMER']);

  const farmerMenu = [
    { label: 'Dashboard', icon: 'fa fa-home', href: '/farmers', active: true },
    { label: 'Farms', icon: 'fa fa-leaf', href: '/farmers#projects' },
    { label: 'Analytics', icon: 'fas fa-chart-line', href: '/farmers#analytics' },
    { label: 'Profile', icon: 'fa fa-user', href: '/farmers/profile' },
  ];

  return (
    <DashboardLayout title="Farmers Board" menuItems={farmerMenu}>
      {children}
    </DashboardLayout>
  );
}
