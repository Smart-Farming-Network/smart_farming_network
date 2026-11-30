import { createAccount } from "@/libs/userAccount";

export async function POST(request) {
    return createAccount(request);
}
