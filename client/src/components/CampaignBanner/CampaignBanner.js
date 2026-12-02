import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import CloseIcon from '@mui/icons-material/Close';
import s from './CampaignBanner.module.css';

/**
 * Giving Tuesday 2026 banner, shown above the navbar.
 *
 * It switches itself off: from midnight Pacific at the end of Friday,
 * December 4, 2026 it no longer renders, so nobody has to remember to
 * remove it.
 *
 * Not shown on the donate page or the thank-you page: the visitor is
 * already where it points. The home page gets a bigger, gold version;
 * every other page gets the slim navy bar.
 *
 * A visitor who closes it won't see it again on this device. If the
 * browser blocks storage the banner still shows; closing it then only
 * lasts until the next page load.
 */
const CAMPAIGN_ENDS = new Date('2026-12-05T00:00:00-08:00');
const DISMISS_KEY = 'av-giving-tuesday-2026-dismissed';

function wasDismissed() {
    try {
        return window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
        return false;
    }
}

function rememberDismissal() {
    try {
        window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
        // Storage blocked (private mode, strict settings). Fine: it stays
        // hidden for this page view.
    }
}

export default function CampaignBanner() {
    const { pathname } = useLocation();
    const [hidden, setHidden] = useState(wasDismissed);

    if (hidden || Date.now() >= CAMPAIGN_ENDS.getTime()) return null;
    if (pathname.startsWith('/donate')) return null;

    const isHome = pathname === '/';

    const dismiss = () => {
        rememberDismissal();
        setHidden(true);
    };

    return (
        <aside
            className={`${s.banner} ${isHome ? s.home : ''}`}
            aria-label="Giving Tuesday campaign"
        >
            <p className={s.text}>
                It&apos;s Giving Tuesday. We&apos;re raising $1,000 by Friday to rent
                community rooms so we can teach beyond our garage.{' '}
                <Link to="/donate" className={s.link}>Donate</Link>
            </p>
            <button
                type="button"
                className={s.close}
                onClick={dismiss}
                aria-label="Close the Giving Tuesday banner"
            >
                <CloseIcon fontSize={isHome ? 'medium' : 'small'} />
            </button>
        </aside>
    );
}
