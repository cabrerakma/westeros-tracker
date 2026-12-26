import { campaignFromAddress } from "./data";

/** The campaign this page shows. Fixed until the page loads again: switching opens the other address. */
export const CAMPAIGN = campaignFromAddress(window.location.search);
