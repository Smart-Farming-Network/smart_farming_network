import { redirect } from "next/navigation";
import Link from "next/link";
import { getRedirectByRole } from "@/libs/roleRedirect";
import { getCurrentUser } from '@/libs/authGuard';
import StartProfile from '@/components/dashboard/states/StartProfile';
import ProfileInProgress from '@/components/dashboard/states/ProfileInProgress'
import PendingVerification from '@/components/dashboard/states/PendingVerification';
import RejectedVerification from '@/components/dashboard/states/RejectedVerification';

export default async function DashboardPage() {
    const user = await getCurrentUser();
    if (!user) redirect('/login');
    const destination = getRedirectByRole(user.role);
    if (destination !== '/dashboard') redirect(destination);

    if (user.profileStage === 0) {
        return <StartProfile />;
    }

    if (user.profileStage < 4) {
        return <ProfileInProgress user={user} />;
    }

    if (user.verificationStatus === 'PENDING') {
        return <PendingVerification />;
    }

    if (user.verificationStatus === 'REJECTED') {
        return <RejectedVerification />;
    }

    return (
        <section className="container py-4">
            <h1>Your account</h1>
            <p>Your profile has been verified.</p>
            <Link className="btn btn-success" href="/dashboard/profile">View Profile</Link>
        </section>
    );
}
