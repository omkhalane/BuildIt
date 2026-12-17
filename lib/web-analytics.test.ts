import {describe, expect, it, vi} from "vitest";
import {installCloudflareAnalytics} from "../components/cloudflare-analytics";

function documentFixture() {
  const script = {type: "", src: "", setAttribute: vi.fn()};
  let installed = false;
  const querySelector = vi.fn(() => installed ? script : null);
  const createElement = vi.fn(() => script);
  const appendChild = vi.fn(() => { installed = true; });
  const doc = {querySelector, createElement, body: {appendChild}} as unknown as Document;
  return {doc, script, querySelector, createElement, appendChild};
}

describe("Cloudflare Web Analytics", () => {
  it.each([
    "http://localhost:3000",
    "http://127.0.0.1:8789",
    "https://preview.getbuildit.pages.dev",
    "https://getbuildit.pages.dev.example.com",
    "http://getbuildit.pages.dev",
    "https://getbuildit.pages.dev:8443"
  ])("never initializes the production beacon on %s", (origin) => {
    const {doc, createElement, appendChild} = documentFixture();
    installCloudflareAnalytics(doc, origin);
    expect(createElement).not.toHaveBeenCalled();
    expect(appendChild).not.toHaveBeenCalled();
  });

  it("installs the configured module exactly once on the canonical HTTPS origin", () => {
    const {doc, script, createElement, appendChild} = documentFixture();
    installCloudflareAnalytics(doc, "https://getbuildit.pages.dev");
    installCloudflareAnalytics(doc, "https://getbuildit.pages.dev");
    expect(createElement).toHaveBeenCalledTimes(1);
    expect(createElement).toHaveBeenCalledWith("script");
    expect(script.type).toBe("module");
    expect(script.src).toBe("https://static.cloudflareinsights.com/beacon.min.js");
    expect(script.setAttribute).toHaveBeenCalledTimes(1);
    expect(script.setAttribute).toHaveBeenCalledWith(
      "data-cf-beacon",
      JSON.stringify({token: "4961f5b1ddd94e7284d114b147723d47"})
    );
    expect(appendChild).toHaveBeenCalledTimes(1);
    expect(appendChild).toHaveBeenCalledWith(script);
  });
});
