// Donation receipt email: the one donors get right after giving.
//
// Used by server.js (real donations) and scripts/send-test-receipt.js
// (a test copy with stand-in data). Edit the look here and both follow.
//
// Email rules this follows:
// - Every style is inline. Gmail and Outlook drop or ignore <style> blocks,
//   so the small <style> in <head> is only a bonus for Apple Mail and iOS
//   (web fonts, dark mode). Nothing depends on it.
// - Tables for layout, 600px wide at most. No flexbox or grid.
// - DM Sans and Playfair Display come first in the font stacks, but most
//   clients won't load them, so the design is tuned for the fallbacks:
//   Helvetica/Arial for text and Georgia for headings.
// - The tax block is live text, never an image, so the EIN and the "no goods
//   or services" sentence can be read with images turned off.
// - Dark mode: every block sets its own background (bgcolor attribute and
//   inline style) and its own text color, so a client that recolors one
//   can't leave dark text on a dark background.

// Site palette (client/src/styles/globals.css)
const NAVY = "#1E3A5F";
const NAVY_DEEP = "#14253F";
const NAVY_INK = "#10203A";
const AMBER = "#FBBF24";
const AMBER_SOFT = "#FEF3C7";
const WASH = "#EDF4FF";
const INK = "#1A1F2B";
const INK_SOFT = "#404756";
const MUTED = "#5B6372";
const LINE = "#DCE4EF";
const ON_NAVY = "#D5DDE9";

const FONT_BODY = "'DM Sans', Helvetica, Arial, sans-serif";
const FONT_HEADING = "'Playfair Display', Georgia, 'Times New Roman', serif";

function esc(value) {
    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function row(label, value, { valueStyle = "", labelStyle = "", top = 6, bottom = 6 } = {}) {
    return `<tr>
          <td class="av-label" valign="top" width="38%" style="width:38%;padding:${top}px 12px ${bottom}px 0;font-family:${FONT_BODY};font-size:15px;line-height:22px;color:${MUTED};${labelStyle}">${label}</td>
          <td valign="top" align="right" style="padding:${top}px 0 ${bottom}px 0;font-family:${FONT_BODY};font-size:15px;line-height:22px;color:${NAVY_INK};font-weight:bold;text-align:right;${valueStyle}">${value}</td>
        </tr>`;
}

/**
 * @returns {{ subject: string, html: string }}
 */
function donationReceiptEmail({
    donorFirstName,
    donorName,
    donationDate,
    description,
    transactionId,
    amountPaid,
    paypalFee = 0,
    netReceived = amountPaid,
    currency,
}) {
    const subject = `Thank you for your donation - Receipt #${transactionId}`;
    const cur = esc(currency);

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(subject)}</title>
<style>
  @import url("https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;700&family=Playfair+Display:wght@700&display=swap");
  :root { color-scheme: light; supported-color-schemes: light; }
  @media (max-width: 620px) {
    .av-pad { padding-left: 20px !important; padding-right: 20px !important; }
    .av-h1 { font-size: 26px !important; line-height: 32px !important; }
    .av-box { padding-left: 16px !important; padding-right: 16px !important; }
    .av-label { width: 50% !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${WASH};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${WASH}" style="background-color:${WASH};">
  <tr>
    <td align="center" style="padding:24px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="width:100%;max-width:600px;background-color:#FFFFFF;border:1px solid ${LINE};">

        <!-- Gold rule -->
        <tr><td height="6" bgcolor="${AMBER}" style="height:6px;line-height:6px;font-size:6px;background-color:${AMBER};">&nbsp;</td></tr>

        <!-- Header -->
        <tr>
          <td class="av-pad" bgcolor="${NAVY_DEEP}" style="background-color:${NAVY_DEEP};padding:36px 40px 32px;">
            <h1 class="av-h1" style="margin:0 0 8px;font-family:${FONT_HEADING};font-size:30px;line-height:36px;font-weight:bold;color:#FFFFFF;">Thank You for Your Donation!</h1>
            <p style="margin:0;font-family:${FONT_BODY};font-size:16px;line-height:24px;color:${ON_NAVY};">Your gift keeps our workshops free.</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td class="av-pad" bgcolor="#FFFFFF" style="background-color:#FFFFFF;padding:32px 40px 8px;">
            <p style="margin:0 0 16px;font-family:${FONT_BODY};font-size:16px;line-height:24px;color:${INK};">Hi ${esc(donorFirstName) || "there"},</p>
            <p style="margin:0 0 28px;font-family:${FONT_BODY};font-size:16px;line-height:26px;color:${INK_SOFT};">Thank you for supporting Almaden Voices. Your gift helps students overcome stage fright, learn to speak clearly, and build lifelong confidence through our public speaking program. Below is your official donation receipt for your records.</p>

            <!-- Receipt -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="background-color:#FFFFFF;border:1px solid ${LINE};border-top:4px solid ${NAVY};">
              <tr>
                <td class="av-box" style="padding:22px 24px 18px;">
                  <h2 style="margin:0 0 14px;font-family:${FONT_HEADING};font-size:22px;line-height:28px;font-weight:bold;color:${NAVY_INK};">Donation Receipt</h2>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                    ${row("Donor", esc(donorName))}
                    ${row("Date", esc(donationDate))}
                    ${row("Description", esc(description))}
                    ${row("Transaction ID", esc(transactionId), { valueStyle: "font-family:'Courier New',Courier,monospace;font-size:13px;font-weight:normal;word-break:break-all;" })}
                    <tr><td colspan="2" style="padding:10px 0 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="1" bgcolor="${LINE}" style="height:1px;line-height:1px;font-size:1px;background-color:${LINE};">&nbsp;</td></tr></table></td></tr>
                    ${row("Total amount paid", `$${amountPaid.toFixed(2)} ${cur}`, { top: 12, valueStyle: `font-size:18px;color:${NAVY};white-space:nowrap;` })}
                    ${paypalFee > 0 ? row("PayPal processing fee", `- $${paypalFee.toFixed(2)} ${cur}`, { valueStyle: "font-weight:normal;white-space:nowrap;" }) : ""}
                    ${paypalFee > 0 ? row("Net to Almaden Voices", `$${netReceived.toFixed(2)} ${cur}`, { labelStyle: `color:${NAVY_INK};font-weight:bold;`, valueStyle: "white-space:nowrap;" }) : ""}
                  </table>
                </td>
              </tr>
            </table>

            <!-- Tax information: live text, never an image -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${AMBER_SOFT}" style="background-color:${AMBER_SOFT};border-left:4px solid ${AMBER};margin:20px 0 0;">
              <tr>
                <td style="padding:18px 20px;font-family:${FONT_BODY};font-size:14px;line-height:22px;color:${NAVY_INK};">
                  <strong style="color:${NAVY_INK};">Tax Information:</strong> Almaden Voices is a registered 501(c)(3) nonprofit organization (EIN: <span style="white-space:nowrap;">39-4978818</span>). Your donation is tax-deductible to the fullest extent allowed by law. No goods or services were provided in exchange for this contribution. Please keep this receipt for your tax records.
                </td>
              </tr>
            </table>

            <p style="margin:28px 0 32px;font-family:${FONT_BODY};font-size:16px;line-height:24px;color:${INK};">With gratitude,<br><strong style="color:${NAVY};">The Almaden Voices Team</strong></p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td class="av-pad" align="center" bgcolor="${NAVY_DEEP}" style="background-color:${NAVY_DEEP};padding:28px 40px;text-align:center;">
            <h3 style="margin:0 0 12px;font-family:${FONT_HEADING};font-size:18px;line-height:24px;font-weight:bold;color:#FFFFFF;">Stay Connected</h3>
            <p style="margin:0 0 6px;font-family:${FONT_BODY};font-size:14px;line-height:22px;color:${ON_NAVY};">Website: <a href="https://almadenvoices.org" style="color:${AMBER};text-decoration:underline;font-weight:bold;">almadenvoices.org</a></p>
            <p style="margin:0 0 16px;font-family:${FONT_BODY};font-size:14px;line-height:22px;color:${ON_NAVY};">Email: <a href="mailto:almadenvoices@gmail.com" style="color:${AMBER};text-decoration:underline;font-weight:bold;">almadenvoices@gmail.com</a></p>
            <p style="margin:0;font-family:${FONT_BODY};font-size:12px;line-height:18px;color:${ON_NAVY};">Almaden Voices is a 501(c)(3) nonprofit (EIN: <span style="white-space:nowrap;">39-4978818</span>) based in San Jose, CA.</p>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

    return { subject, html };
}

module.exports = { donationReceiptEmail };
