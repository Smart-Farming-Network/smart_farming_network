import { parse } from "csv-parse/browser/esm/sync";
import { parseRecipientRows } from "./bulkEmailContent.js";

export const MAX_RECIPIENT_CSV_BYTES = 5 * 1024 * 1024;

const options = { bom: true, skip_empty_lines: true, trim: true };
const headerKey = (label) => label.toLowerCase().replace(/[^a-z0-9]/g, "");

export function parseEmailCsv(source) {
    for (const delimiter of [",", ";", "\t"]) {
        let header;
        try {
            [header] = parse(source, { ...options, delimiter, to: 1 });
        } catch {
            continue;
        }
        const columns = (header ?? []).map(headerKey);
        const find = (...keys) => keys.map((key) => columns.indexOf(key)).find((index) => index !== -1) ?? -1;
        const emailColumn = find("email", "emailaddress");
        if (emailColumn === -1) continue;

        const nameColumn = find("fullname", "participantname", "name");
        const firstNameColumn = find("firstname", "givenname");
        const lastNameColumn = find("lastname", "surname", "familyname");
        let records;
        try {
            [, ...records] = parse(source, { ...options, delimiter });
        } catch {
            throw new Error("The CSV has a malformed record. Check its columns and quotes, then import it again.");
        }

        return parseRecipientRows(records.map((record, index) => ({
            email: record[emailColumn],
            name: record[nameColumn]?.trim() || [record[firstNameColumn], record[lastNameColumn]].filter(Boolean).join(" "),
            label: record[emailColumn] ? `CSV record ${index + 1} (${record[emailColumn]})` : `CSV record ${index + 1} (missing email)`,
        })));
    }
    throw new Error("The CSV needs a header row with an email column.");
}
