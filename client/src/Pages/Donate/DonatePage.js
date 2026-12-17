import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import s from "./Donate.module.css";
import usePayPalScript from "../../hooks/usePayPalScript";
import usePageMeta from "../../hooks/usePageMeta";
import ProgressBar from "./ProgressBar";

/**
 * The amount raised now comes from the server (/api/donations/total), which
 * adds up every PayPal donation as it is captured. This number is only a
 * fallback, shown if that request fails.
 */
const GIVING_TUESDAY_RAISED_FALLBACK = 433.95; // as of Dec 4, 2026
const GIVING_TUESDAY_GOAL = 1000;

// Use relative URL so it works on both localhost and production
const API_BASE_URL = "";

// What each amount pays for. Keep in step with the Giving Tuesday email.
const AMOUNTS = [
    { value: 25, label: "Covers one workshop: materials, printing and supplies" },
    { value: 100, label: "Covers a library room booking for one session" },
    { value: 125, label: "Covers a full workshop, room included" },
];
const DEFAULT_AMOUNT = 100;

// What PayPal charges this account per payment: 3.49% + $0.49 (its standard
// checkout rate). Checked against real donations in Dec 2026: $25 paid a
// $1.36 fee and $100 paid $3.98. Some cards are charged a little less, so
// this can leave a few cents extra, never a shortfall. If PayPal approves
// the discounted nonprofit rate, change these two numbers.
const PAYPAL_PERCENT = 0.0349;
const PAYPAL_FIXED = 0.49;

// The fee to add so that, after PayPal takes its cut, the full gift reaches
// us. Rounded UP to the cent so rounding can never leave us a penny short.
function feeFor(amount) {
    if (!amount) return 0;
    const totalCents = Math.ceil(((amount + PAYPAL_FIXED) / (1 - PAYPAL_PERCENT)) * 100 - 1e-9);
    return Math.round(totalCents - amount * 100) / 100;
}

const money = (n) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);

export default function DonatePage() {
    usePageMeta(
        "Donate",
        "Help Almaden Voices raise $1,000 by Friday, December 4 to rent community rooms for free public speaking workshops."
    );
    const navigate = useNavigate();

    // Live total for the progress bar; the bar stays hidden until it arrives.
    const [raised, setRaised] = useState(0);
    useEffect(() => {
        let cancelled = false;
        fetch(`${API_BASE_URL}/api/donations/total`)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
            .then((d) => {
                if (!cancelled) setRaised(Math.max(Number(d.raised) || 0, 0));
            })
            .catch(() => {
                if (!cancelled) setRaised(GIVING_TUESDAY_RAISED_FALLBACK);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // A link like /donate?amount=25 pre-selects that amount.
    const prefilled = Number(new URLSearchParams(window.location.search).get("amount"));
    const prefilledIsPreset = AMOUNTS.some((a) => a.value === prefilled);

    const [choice, setChoice] = useState(
        prefilled > 0 ? (prefilledIsPreset ? prefilled : "other") : DEFAULT_AMOUNT
    );
    const [custom, setCustom] = useState(prefilled > 0 && !prefilledIsPreset ? String(prefilled) : "");
    const [coverFee, setCoverFee] = useState(true);
    const [message, setMessage] = useState(null); // { tone: "info" | "error", text }
    const [busy, setBusy] = useState(false);

    const { loaded: paypalLoaded, error: paypalError } = usePayPalScript();

    const amount = useMemo(() => {
        const v = choice === "other" ? Number(custom) : choice;
        return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
    }, [choice, custom]);
    const fee = feeFor(amount);
    const charge = coverFee ? Math.round((amount + fee) * 100) / 100 : amount;

    // The PayPal buttons are rendered once; they read the latest amount from
    // here, so changing the amount doesn't make them flicker and re-draw.
    const chargeRef = useRef(charge);
    chargeRef.current = charge;

    const onCustomChange = (e) => {
        setCustom(e.target.value.replace(/[^\d.]/g, ""));
        setChoice("other");
    };

    useEffect(() => {
        if (!paypalLoaded || !window.paypal) return undefined;
        const container = document.getElementById("paypal-buttons-container");
        if (!container) return undefined;
        container.innerHTML = "";

        const buttons = window.paypal.Buttons({
            style: { layout: "vertical", shape: "rect", color: "gold", label: "donate", height: 48 },

            onClick: (data, actions) => {
                if (!chargeRef.current) {
                    setMessage({ tone: "error", text: "Choose an amount first." });
                    return actions.reject();
                }
                setMessage(null);
                return actions.resolve();
            },

            createOrder: async () => {
                setBusy(true);
                try {
                    const res = await fetch(`${API_BASE_URL}/api/paypal/orders`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ amount: chargeRef.current, frequency: "once" }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok || !data.id) throw new Error(data.error || `Server ${res.status}`);
                    return data.id;
                } catch (err) {
                    console.error("Create order failed:", err);
                    setBusy(false);
                    setMessage({
                        tone: "error",
                        text: "We couldn't start the checkout. Please try again in a moment.",
                    });
                    throw err;
                }
            },

            // Only send the donor to the thank-you page once our server has
            // captured the payment and PayPal reports it COMPLETED. Anything
            // else stays on this page with an explanation.
            onApprove: async (data) => {
                try {
                    const res = await fetch(
                        `${API_BASE_URL}/api/paypal/orders/${data.orderID}/capture`,
                        { method: "POST" }
                    );
                    if (!res.ok) throw new Error(`Capture failed: ${res.status}`);
                    const details = await res.json();
                    const capture = details?.purchase_units?.[0]?.payments?.captures?.[0];
                    if (details.status !== "COMPLETED" || capture?.status !== "COMPLETED") {
                        throw new Error(`Capture not completed: ${details.status} / ${capture?.status}`);
                    }
                    navigate("/donate/thank-you", {
                        state: {
                            donated: true,
                            firstName: details?.payer?.name?.given_name || "",
                            email: details?.payer?.email_address || "",
                        },
                    });
                } catch (err) {
                    console.error(err);
                    setBusy(false);
                    setMessage({
                        tone: "error",
                        text: "We couldn't confirm your payment. If no receipt arrives in your email within a few minutes, you were not charged. Questions? Email almadenvoices@gmail.com.",
                    });
                }
            },

            onCancel: () => {
                setBusy(false);
                setMessage({ tone: "info", text: "Checkout closed. Nothing was charged." });
            },

            onError: (err) => {
                console.error("PayPal error:", err);
                setBusy(false);
                setMessage({
                    tone: "error",
                    text: "Something went wrong with PayPal. Nothing was charged. Please try again.",
                });
            },
        });

        buttons.render(container).catch((err) => console.error("PayPal render failed:", err));
        return () => {
            try {
                buttons.close();
            } catch {
                // Already gone.
            }
        };
    }, [paypalLoaded, navigate]);

    return (
        <div className={s.page}>
            <div className={s.layout}>
                <header className={s.intro}>
                    <p className={s.kicker}>Giving Tuesday, through Friday, December 4</p>
                    <h1 className={s.title}>Help us teach beyond the garage</h1>
                    <p className={s.lede}>
                        We&apos;re raising $1,000 by Friday to rent community rooms, so
                        families who live further away can come to our free public
                        speaking workshops.
                    </p>
                    <ProgressBar raised={raised} goal={GIVING_TUESDAY_GOAL} />
                </header>

                <section className={s.give} aria-labelledby="give-title">
                    <h2 id="give-title" className={s.giveTitle}>Choose your gift</h2>

                    <fieldset className={s.amounts}>
                        <legend className={s.srOnly}>Donation amount</legend>
                        {AMOUNTS.map((a) => (
                            <label
                                key={a.value}
                                className={`${s.amount} ${choice === a.value ? s.selected : ""}`}
                            >
                                <input
                                    type="radio"
                                    name="amount"
                                    className={s.radio}
                                    checked={choice === a.value}
                                    onChange={() => setChoice(a.value)}
                                />
                                <span className={s.amountValue}>${a.value}</span>
                                <span className={s.amountLabel}>{a.label}</span>
                            </label>
                        ))}
                        <label className={`${s.amount} ${s.other} ${choice === "other" ? s.selected : ""}`}>
                            <input
                                type="radio"
                                name="amount"
                                className={s.radio}
                                checked={choice === "other"}
                                onChange={() => setChoice("other")}
                            />
                            <span className={s.amountLabel}>Another amount</span>
                            <span className={s.customBox}>
                                <span aria-hidden="true">$</span>
                                <input
                                    inputMode="decimal"
                                    value={custom}
                                    onChange={onCustomChange}
                                    onFocus={() => setChoice("other")}
                                    aria-label="Another amount, in dollars"
                                    className={s.customInput}
                                />
                            </span>
                        </label>
                    </fieldset>

                    <ul className={s.assurances}>
                        <li>Tax-deductible. Receipt emailed right away.</li>
                        <li>
                            Many Bay Area employers match donations, which would double
                            this{amount > 0 ? ` to ${money(amount * 2)}` : ""}.
                        </li>
                    </ul>

                    {amount > 0 && (
                        <label className={s.fee}>
                            <input
                                type="checkbox"
                                checked={coverFee}
                                onChange={(e) => setCoverFee(e.target.checked)}
                                className={s.feeCheck}
                            />
                            <span>
                                Add ${fee.toFixed(2)} to cover PayPal&apos;s fee, so all {money(amount)} reaches us
                            </span>
                        </label>
                    )}

                    <p className={s.total} aria-live="polite">
                        {amount > 0 ? (
                            <>You&apos;re giving <strong>${charge.toFixed(2)}</strong></>
                        ) : (
                            "Enter an amount to continue"
                        )}
                    </p>

                    {paypalError ? (
                        <p className={s.error}>
                            PayPal didn&apos;t load. Check your connection and refresh the page.
                        </p>
                    ) : (
                        <div id="paypal-buttons-container" className={s.paypal} />
                    )}

                    {busy && <p className={s.status}>Opening secure checkout…</p>}
                    {message && (
                        <p className={message.tone === "error" ? s.error : s.status} role="status">
                            {message.text}
                        </p>
                    )}

                    <p className={s.fine}>
                        Secure checkout through PayPal. No PayPal account needed: you can pay
                        with any debit or credit card. Prefer a check?{" "}
                        <a href="#check" className={s.fineLink}>Here&apos;s how</a>.
                    </p>
                </section>

                <div className={s.story}>
                    <section className={s.block}>
                        <h2 className={s.h2}>Tax-deductible, and often matched</h2>
                        <p>
                            Almaden Voices is a 501(c)(3) nonprofit, EIN 39-4978818. Your
                            donation is tax-deductible, and we email you a receipt as soon as
                            you give.{" "}
                            <a
                                href="/docs/irs-letter-947-confirmation-of-501c3-status.pdf"
                                className={s.textLink}
                            >
                                See our IRS letter
                            </a>
                        </p>
                        <p>
                            Many Bay Area employers match donations to nonprofits, so a $100
                            gift can become $200. Look for Almaden Voices in your company&apos;s
                            giving portal, or send HR our EIN and your receipt.
                        </p>
                    </section>

                    <section className={s.block}>
                        <h2 className={s.h2}>Why rooms, and why it stays free</h2>
                        <p>
                            This year we taught <strong>375+ students across 17 sessions</strong>,
                            all free, mostly out of a garage. A garage works for families who
                            live nearby. Renting library and community rooms is what lets us
                            reach families further away. Every workshop stays free whether or
                            not anyone donates: your gift decides how many families we can
                            reach, not who gets to come.
                        </p>
                    </section>

                    <section className={s.block} id="check">
                        <h2 className={s.h2}>Giving by check</h2>
                        <p>
                            Make it payable to <strong>Almaden Voices</strong> and email{" "}
                            <a href="mailto:almadenvoices@gmail.com" className={s.textLink}>
                                almadenvoices@gmail.com
                            </a>{" "}
                            for our mailing address. Include your email with the check if you&apos;d
                            like a receipt.
                        </p>
                    </section>
                </div>
            </div>
        </div>
    );
}
