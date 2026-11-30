import { requireRole, getCurrentUser } from "@/libs/authGuard";
import { redirect } from "next/navigation";
import AccountProfile from "@/components/profiles/AccountProfile";

export default async function FarmerProfilePage() {
    await requireRole(["FARMER"]);
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    return <AccountProfile account={{
        email: user.email,
        firstName: user.profile?.firstName ?? "",
        lastName: user.profile?.lastName ?? "",
        phone: user.profile?.phone ?? "",
        farmLocation: user.profile?.roleSpecific?.farmLocation ?? "",
        verificationStatus: user.verificationStatus,
        completion: user.profileCompletionPct,
    }} farmer/>;
}
