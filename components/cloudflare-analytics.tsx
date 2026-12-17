"use client";

import {useEffect} from "react";

const productionOrigin = "https://getbuildit.pages.dev";
const beaconUrl = "https://static.cloudflareinsights.com/beacon.min.js";
const beaconToken = "4961f5b1ddd94e7284d114b147723d47";

// Do not send localhost, fictional demo, preview, or mirror traffic to production analytics.
export function installCloudflareAnalytics(doc: Document, origin: string) {
  if (origin !== productionOrigin || doc.querySelector(`script[src="${beaconUrl}"]`)) return;
  const script = doc.createElement("script");
  script.type = "module";
  script.src = beaconUrl;
  script.setAttribute("data-cf-beacon", JSON.stringify({token: beaconToken}));
  doc.body.appendChild(script);
}

export function CloudflareAnalytics() {
  useEffect(() => {
    installCloudflareAnalytics(document, window.location.origin);
  }, []);
  return null;
}
