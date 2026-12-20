import { describe, expect, it } from "vitest";
import { GA_MEASUREMENT_ID, gtagConfigScript, gtagScriptUrl } from "./analytics";

describe("analytics", () => {
  it("uses the measurement ID of the lucash.org stream", () => {
    expect(GA_MEASUREMENT_ID).toBe("G-TTC7KEE5XH");
  });

  it("loads gtag.js for the measurement ID", () => {
    expect(gtagScriptUrl()).toBe("https://www.googletagmanager.com/gtag/js?id=G-TTC7KEE5XH");
  });

  it("queues the gtag commands as arguments objects, the way gtag.js reads them", () => {
    const window = {} as { dataLayer?: unknown[] };
    new Function("window", `with (window) { ${gtagConfigScript()} }`)(window);

    expect(window.dataLayer).toHaveLength(2);
    const [start, config] = (window.dataLayer ?? []) as IArguments[];
    expect(Object.prototype.toString.call(start)).toBe("[object Arguments]");
    expect(start?.[0]).toBe("js");
    expect(Array.from(config ?? [])).toEqual(["config", "G-TTC7KEE5XH"]);
  });
});
