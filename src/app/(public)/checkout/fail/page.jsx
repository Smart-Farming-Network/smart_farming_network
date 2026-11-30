import Link from "next/link";

export default async function PaymentFailPage({ searchParams }) {
    const { reference } = await searchParams;

    return (
        <div className="container py-5 text-center">
            <h2 className="text-danger mb-3">Payment Failed ❌</h2>
            <p>We couldn’t complete your payment.</p>

            {typeof reference === "string" && reference && (
                <small className="text-muted">
                    Reference: <strong>{reference}</strong>
                </small>
            )}

            <div className="mt-4 d-flex gap-2 justify-content-center">
                <Link href="/checkout" className="btn btn-outline-danger">
                    Try Again
                </Link>
                <Link href="/" className="btn btn-secondary">
                    Go Home
                </Link>
            </div>
        </div>
    );
}
