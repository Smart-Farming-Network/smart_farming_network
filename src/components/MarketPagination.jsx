export default function MarketPagination({ action, page, lastPage }) {
    if (page === 1 && lastPage <= 1) return null;
    return (
        <form action={action} method="get" aria-label="Market results pages" className="d-flex justify-content-end align-items-center gap-3 mt-3">
            <button type="submit" name="page" value={Math.min(lastPage, page - 1)} disabled={page <= 1} className="btn btn-sm btn-outline-secondary">Previous</button>
            <span className="small text-muted">Page {page} of {lastPage}</span>
            <button type="submit" name="page" value={page + 1} disabled={page >= lastPage} className="btn btn-sm btn-outline-secondary">Next</button>
        </form>
    );
}
