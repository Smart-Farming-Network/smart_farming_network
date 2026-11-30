import Link from "next/link";

export default async function PaymentSuccessPage({ searchParams }) {
    const { reference } = await searchParams;

    return (
        <div className="container py-5 text-center">
            <h2 className="text-success mb-3">Payment Successful 🎉</h2>
            <p>Your order has been confirmed.</p>

            {typeof reference === "string" && reference && (
                <small className="text-muted">
                    Reference: <strong>{reference}</strong>
                </small>
            )}

            <div className="mt-4">
                <Link href="/market-place" className="btn btn-success">
                    Continue Shopping
                </Link>
            </div>
        </div>
    );
}
