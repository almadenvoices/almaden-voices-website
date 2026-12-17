#!/usr/bin/env node
// Sends a test copy of the donation receipt email, filled with stand-in
// data, so you can see exactly what a donor gets. It does not touch PayPal,
// record a donation or send the "New Donation" admin email.
//
//   npm run test-receipt -- someone@example.com     send a test receipt
//   npm run test-receipt -- --preview               just write the HTML to
//                                                    receipt-preview.html
//
// The Gmail login comes from EMAIL_USER / EMAIL_PASS if they're set, and
// otherwise from Google Secret Manager through your signed-in gcloud (the
// same account you deploy with). Nothing secret is printed.

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const nodemailer = require("nodemailer");
const { donationReceiptEmail } = require("../emails/donationReceipt");

const GCP_PROJECT_ID = "almaden-voices-486006";

// Realistic stand-ins: a $100 gift with the PayPal fee covered.
const SAMPLE = {
    donorFirstName: "Jordan",
    donorName: "Jordan Lee",
    donationDate: new Date().toLocaleDateString("en-US", {
        year: "numeric", month: "long", day: "numeric", timeZone: "America/Los_Angeles",
    }),
    description: "One-time donation to Almaden Voices",
    transactionId: "7KX49302RT185503M",
    amountPaid: 104.13,
    paypalFee: 4.12,
    netReceived: 100.01,
    currency: "USD",
};

function secret(name) {
    if (process.env[name]) return process.env[name];
    const env = {
        ...process.env,
        PATH: `/opt/homebrew/share/google-cloud-sdk/bin:/opt/homebrew/bin:${process.env.PATH}`,
    };
    try {
        return execFileSync(
            "gcloud",
            ["secrets", "versions", "access", "latest", `--secret=${name}`, `--project=${GCP_PROJECT_ID}`],
            { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
        ).trim();
    } catch (err) {
        console.error(`Couldn't read ${name} from Secret Manager. Are you signed in? Try: gcloud auth login`);
        process.exit(1);
    }
}

async function main() {
    const args = process.argv.slice(2);
    const { subject, html } = donationReceiptEmail(SAMPLE);

    if (args.includes("--preview")) {
        const out = path.join(process.cwd(), "receipt-preview.html");
        fs.writeFileSync(out, html);
        console.log(`Wrote ${out}`);
        return;
    }

    const to = args.find((a) => a.includes("@"));
    if (!to) {
        console.error("Who should get the test? Example: npm run test-receipt -- you@example.com");
        process.exit(1);
    }

    const user = secret("EMAIL_USER");
    const pass = secret("EMAIL_PASS");
    const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 587,
        secure: false,
        auth: { user, pass },
    });

    const info = await transporter.sendMail({
        from: `"Almaden Voices" <${user}>`,
        to,
        subject,
        html,
    });
    console.log(`Sent test receipt to ${to} (${info.response.split(" ").slice(0, 3).join(" ")})`);
}

main().catch((err) => {
    console.error("Sending failed:", err.message);
    process.exit(1);
});
