import {test} from "node:test";
import assert from "node:assert/strict";
import {githubFixtureAccounts as accounts,githubFixtureResponse} from "./cloudflare-github-fixture.mjs";
const repos=account=>"https://api.github.com/users/"+account.login+"/repos?per_page=100&type=owner&sort=full_name&direction=asc&page=1";
test("fixture models the success and ineligible repository shapes",async()=>{
 const profile=await githubFixtureResponse("https://api.github.com/user/"+accounts.success.id).json();
 assert.equal(profile.id,accounts.success.id);
 const rows=await githubFixtureResponse(repos(accounts.success)).json();
 assert.equal(rows.length,4);
 assert.equal(rows.filter(x=>!x.private&&!x.fork&&x.owner.id===profile.id).length,1);
});
test("fixture covers a quota failure and never calls unexpected GitHub routes",async()=>{
 assert.equal(githubFixtureResponse(repos(accounts.limited)).status,429);
 assert.equal(githubFixtureResponse("https://api.github.com/unexpected").status,500);
 assert.equal(githubFixtureResponse(new Request(repos(accounts.success),{method:"POST"})).status,405);
 assert.equal(githubFixtureResponse("https://example.com"),null);
});
