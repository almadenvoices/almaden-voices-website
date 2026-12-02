// The banner's opening line changes each day of the campaign, by the date in
// San José (Pacific time). After Friday the banner stops rendering entirely
// (see CAMPAIGN_ENDS in CampaignBanner.js).

const REST = "to rent community rooms so we can teach beyond our garage.";

const BY_DAY = {
    "2026-12-01": `It's Giving Tuesday. We're raising $1,000 by Friday ${REST}`,
    "2026-12-02": `Giving Tuesday was yesterday, and there's still time. We're raising $1,000 by Friday ${REST}`,
    "2026-12-03": `Two days left in our Giving Tuesday drive. We're raising $1,000 by Friday ${REST}`,
    "2026-12-04": `Last day of our Giving Tuesday drive. We're raising $1,000 by tonight ${REST}`,
};

// "2026-12-02" for the given moment, in Pacific time.
export function pacificDate(now = new Date()) {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Los_Angeles",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(now);
}

export function bannerMessage(now = new Date()) {
    return BY_DAY[pacificDate(now)] || BY_DAY["2026-12-01"];
}
