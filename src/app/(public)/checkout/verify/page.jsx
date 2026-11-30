'use client';

import { Suspense, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";

export default function PaymentVerifyPage() {
    return <Suspense fallback={<VerificationStatus />}><VerifyPayment /></Suspense>;
}

function VerifyPayment() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const reference = searchParams.get("reference");

    useEffect(() => {
        if (!reference) {
            router.replace("/checkout/fail");
            return;
        }

        async function verifyPayment() {
            try {
                const query = new URLSearchParams({ reference });
                const res = await fetch(`/api/payment/verify?${query}`);
                const data = await res.json();

                if (data.success) {
                    router.replace(`/checkout/success?${query}`);
                } else {
                    router.replace(`/checkout/fail?${query}`);
                }
            } catch (err) {
                console.error(err);
                router.replace(`/checkout/fail?reference=${encodeURIComponent(reference)}`);
            }
        }

        verifyPayment();
    }, [reference, router]);

    return <VerificationStatus />;
}

function VerificationStatus() {
    return (
        <div className="container py-5 text-center">
            <div className="spinner-border text-success mb-3"></div>
            <h5>Verifying your payment…</h5>
            <p>Please do not close this page.</p>
        </div>
    );
}
