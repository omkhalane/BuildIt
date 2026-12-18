// Imported before the application so Next's fetch instrumentation wraps the fixture transport.
// The production build never imports this script.
import {githubFixtureResponse} from "./cloudflare-github-fixture.mjs";
const upstreamFetch=globalThis.fetch.bind(globalThis);
globalThis.fetch=async (input,init)=>{
 const fixture=githubFixtureResponse(input,init);
 return fixture??upstreamFetch(input,init);
};
