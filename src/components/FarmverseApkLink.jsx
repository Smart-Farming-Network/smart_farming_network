import Link from "next/link";

export default function FarmverseApkLink({ source, className, children }) {
    return (
        <Link
            href={`/downloads/farmverse-apk?source=${source}`}
            prefetch={false}
            target="_blank"
            rel="noopener noreferrer"
            className={className}
        >
            {children}
        </Link>
    );
}
