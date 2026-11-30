import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/libs/prisma";
import { sendRegistrationEmail } from "@/libs/mail";
import { normalizeEmail } from "@/libs/userAccount";
import { escapeHtml } from "@/libs/emailLayout";

export async function POST(request) {

    try {

        const body = await request.json().catch(() => null);
        const email = normalizeEmail(body?.email);
        const value = (field) => typeof body?.[field] === "string" ? body[field].trim() : "";
        const { fullName, company, accessLevel, financialCapacity, strategicVision, engagementTimeline, referralSource } = Object.fromEntries(
            ["fullName", "company", "accessLevel", "financialCapacity", "strategicVision", "engagementTimeline", "referralSource"].map((field) => [field, value(field)])
        );

        // =========================
        // VALIDATION
        // =========================

        if (
            !fullName ||
            !email ||
            !accessLevel ||
            !financialCapacity ||
            !strategicVision ||
            !engagementTimeline
        ) {

            return NextResponse.json(
                {
                    success: false,
                    message: "Please complete all required fields."
                },
                {
                    status: 400
                }
            );

        }

        // =========================
        // DUPLICATE CHECK
        // =========================

        const existingApplication =
            await prisma.lP2026Registration.findFirst({
                where: {
                    email: { equals: email, mode: "insensitive" }
                }
            });

        if (existingApplication) {

            return NextResponse.json(
                {
                    success: false,
                    message:
                        "An application already exists for this email address."
                },
                {
                    status: 409
                }
            );

        }

        // =========================
        // APPLICATION NUMBER
        // =========================

        const applicationNumber =
            `LP2026-${crypto.randomInt(100000, 999999)}`;

        // =========================
        // CREATE RECORD
        // =========================

        const registration =
            await prisma.lP2026Registration.create({
                data: {
                    applicationNumber,
                    fullName,
                    company,
                    email,
                    accessLevel,
                    financialCapacity,
                    strategicVision,
                    engagementTimeline,
                    referralSource
                }
            });

        // =========================
        // USER EMAIL
        // =========================

        await sendRegistrationEmail({
            to: email,
            subject:
                "Welcome to the Smart Farmers Movement VIP Waitlist",
            html: `
                <div style="font-family: Arial, sans-serif; line-height:1.7;">

                    <h2>
                        Welcome to the Smart Farmers Movement VIP Waitlist
                    </h2>

                    <p>
                        Dear ${escapeHtml(fullName)},
                    </p>

                    <p>
                        We're beyond excited to have you on this journey.
                    </p>

                    <p>
                        Our team is already reviewing your vision and
                        application, and we will reach out within the
                        next 48 hours to align on the most suitable
                        opportunities and next steps.
                    </p>

                    <p>
                        The Investors & Partners Soirée is designed to bring together
                        visionary founders, investors, institutions,
                        and ecosystem leaders shaping the future of
                        African agriculture.
                    </p>

                    <p>
                        Get ready to unlock premium partnership opportunities.
                    </p>

                    <p>
                        <strong>Your impact starts now.</strong>
                    </p>

                    <hr />

                    <p>
                        Application Number:
                        <strong>${applicationNumber}</strong>
                    </p>

                    <p>
                        GoodLife Smart Farming Network Ltd
                    </p>

                </div>
            `
        });

        // =========================
        // ADMIN NOTIFICATION
        // =========================

        await sendRegistrationEmail({
            to: process.env.ZOHO_SMTP_USER,
            subject:
                `New LP2026 Application - ${fullName}`,
            html: `
                <h2>
                    New Investors & Partners Soirée Application
                </h2>

                <table cellpadding="8">

                    <tr>
                        <td><strong>Application Number</strong></td>
                        <td>${applicationNumber}</td>
                    </tr>

                    <tr>
                        <td><strong>Name</strong></td>
                        <td>${escapeHtml(fullName)}</td>
                    </tr>

                    <tr>
                        <td><strong>Company</strong></td>
                        <td>${escapeHtml(company || "-")}</td>
                    </tr>

                    <tr>
                        <td><strong>Email</strong></td>
                        <td>${escapeHtml(email)}</td>
                    </tr>

                    <tr>
                        <td><strong>Access Level</strong></td>
                        <td>${escapeHtml(accessLevel)}</td>
                    </tr>

                    <tr>
                        <td><strong>Financial Capacity</strong></td>
                        <td>${escapeHtml(financialCapacity)}</td>
                    </tr>

                    <tr>
                        <td><strong>Engagement Timeline</strong></td>
                        <td>${escapeHtml(engagementTimeline)}</td>
                    </tr>

                    <tr>
                        <td><strong>Referral Source</strong></td>
                        <td>${escapeHtml(referralSource || "-")}</td>
                    </tr>

                </table>

                <hr />

                <h4>
                    Strategic Vision
                </h4>

                <p>
                    ${escapeHtml(strategicVision)}
                </p>
            `
        });

        // =========================
        // RESPONSE
        // =========================

        return NextResponse.json(
            {
                success: true,
                message:
                    "Application submitted successfully.",
                data: {
                    id: registration.id,
                    applicationNumber
                }
            },
            {
                status: 201
            }
        );

    } catch (error) {

        console.error(
            "LP2026 REGISTRATION ERROR:",
            error
        );

        return NextResponse.json(
            {
                success: false,
                message:
                    "Something went wrong. Please try again later."
            },
            {
                status: 500
            }
        );

    }

}
