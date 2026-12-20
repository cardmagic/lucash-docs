/** The measurement ID of the web stream "lucash.org" in the GA4 property "lucash.org". play.lucash.org uses it too. */
export const GA_MEASUREMENT_ID = "G-TTC7KEE5XH";

/** The URL of gtag.js for the measurement ID. */
export function gtagScriptUrl(): string {
  return `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
}

/** The inline script of the Google tag: it queues the commands that gtag.js runs when it loads. */
export function gtagConfigScript(): string {
  return [
    "window.dataLayer = window.dataLayer || [];",
    "function gtag(){dataLayer.push(arguments);}",
    "gtag('js', new Date());",
    `gtag('config', '${GA_MEASUREMENT_ID}');`,
  ].join("\n");
}
