export function readPagination(request, { limitKey = "limit", defaultLimit = 10 } = {}) {
    const query = new URL(request.url).searchParams;
    const page = Number(query.get("page") ?? 1);
    const limit = Number(query.get(limitKey) ?? defaultLimit);
    const skip = (page - 1) * limit;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100 || skip > 2147483647) {
        return { error: Response.json({ error: "Invalid pagination parameters" }, { status: 400 }) };
    }
    return { page, limit, skip, query };
}
