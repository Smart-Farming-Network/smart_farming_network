# Goodlife Smart Farming Network

Goodlife Smart Farming Network connects farmers, investors, and agricultural businesses. The application uses the Next.js App Router, React, Prisma, and PostgreSQL.

## Features

- Public pages for GSFN, Project Farm 100, services, and Farmverse.
- Marketplace with product categories, guest and account carts, Paystack checkout, and prices derived from marketplace records.
- Services catalog with bank transfer instructions and WhatsApp receipt submission.
- Farmer community with posts, replies, helpful votes, saved posts, and reporting.
- Knowledge Hub articles, smart agriculture training registration, and Open-Meteo weather intelligence.
- Smart Farmers Movement ticket payments, Investors & Partners Soirée applications, and Farmverse waitlist.
- Account registration, password recovery, profile verification, and role-based dashboards.
- Admin management for users, permissions, profile verification, products, projects, services, and training registrations.
- Market trends from sourced commodity quotes, with separate price-direction and volatility signals.
- Admin analytics for homepage traffic, unique browsers, completed registrations, and Farmverse APK requests.
- Admin bulk email with rich-text composition, pasted recipients, preview, and delivery status.
- Edna, the Gemini-powered agricultural assistant.

The farmer dashboard includes sample farm and chart data. The verification wizard stores selected document details. Service receipts are reviewed through the existing WhatsApp workflow.

## Local development

1. Copy `.env.example` to `.env`. Configure a local PostgreSQL database and a unique `AUTH_SECRET`.
2. Run `npm ci` to install dependencies and generate the Prisma client.
3. Run `npx prisma migrate deploy` to apply the checked-in migrations to your local database.
4. Run `npm run dev` and open http://localhost:3000.

Use `npm run lint`, `npx prisma validate`, and `npm run build` to check a change. The production build uses Turbopack. Run `npm start` to serve the result.

Paystack test keys enable payment testing. SMTP, Cloudinary, Gemini, and service-payment bank details are configured separately in `.env`. See [the configuration template](.env.example).

## Analytics

Admin → Analytics reports in UTC for the last 7, 30, or 90 days. Registration totals come from existing records and count Smart Farmers Movement passes once payment is confirmed. Registration summaries are cached across reporting windows for one minute.

Set `ANALYTICS_REDIS_REST_URL` and `ANALYTICS_REDIS_REST_TOKEN` for an Upstash Redis instance, or use the existing `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` pair. Site visits and APK requests write only to Redis. Daily traffic expires after 100 days and unique browsers are estimated with HyperLogLog. The all-time APK counter persists from the day collection begins. Google Drive serves the file, so the site measures download requests it sends to Drive. `FARMVERSE_APK_URL` can override the existing destination.

## Market trends

In **Admin → Market Prices**, record a sourced NGN quote with the commodity, location, unit, and observation date. Include the market name when tracking multiple markets in the same location. Use **Record observation** on the series for later quotes or to correct a date already recorded. Keep the grade and unit consistent within each series so the prices are comparable.

The homepage ticker, `/market-trends`, and the investor dashboard use these quotes. Direction and volatility use up to 30 days of observations and require at least five observation dates spanning seven or more days. Quotes older than seven days are marked stale. The public Market Trends page describes the thresholds.

## Bulk email

Apply the bulk email migration with `npx prisma migrate deploy` and configure the existing Zoho SMTP variables. In **Admin → Bulk Email**, enter a subject, paste up to 1,000 addresses, format the message, and review it before sending.

For mail merge, import a CSV with an `email` column and an optional `fullName` column, such as a Training Registrations export. The composer also accepts `Name` or separate `First Name` and `Last Name` columns. Insert `{{participant_name}}` in your subject or greeting. Use the recipient selector in the preview to check the merged message. Missing names display as “Participant.” The import reads email addresses and names from the CSV.

Keep the page open during delivery. Reopen a campaign from **Recent campaigns** to resume pending recipients. Review failed and unconfirmed addresses in the campaign’s delivery report.
