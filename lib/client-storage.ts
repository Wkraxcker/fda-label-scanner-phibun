/**
 * We intentionally avoid a database for this project (see philosophy in the
 * project brief). The scan result only needs to survive a single client-side
 * navigation from /scan -> /result within the same tab, so sessionStorage is
 * sufficient and is cleared automatically when the tab closes.
 */
export const SCAN_RESULT_STORAGE_KEY = "fda-label-scanner:last-result";
