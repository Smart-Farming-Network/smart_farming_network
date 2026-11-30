import React from 'react';
import DashboardLayout from '../DashboardLayout';
import { requireRole } from '@/libs/authGuard';

export default async function InvestorsLayout({ children }) {

  // Protect all routes under investors/
  await requireRole(['INVESTOR']);
  const investorMenu = [
    { label: 'Dashboard', icon: 'fa fa-chart-bar', href: '/investors', active: true },
    { label: 'Portfolio', icon: 'fa fa-wallet', href: '/investors#portfolio' },
    { label: 'Market Trends', icon: 'fa fa-chart', href: '/investors#market-trends' },
    { label: 'Account', icon: 'fa fa-user', href: '/dashboard/profile' },
  ];

  return (
    <DashboardLayout title="Investors Board" menuItems={investorMenu}>
      {children}
    </DashboardLayout>
  );
}
