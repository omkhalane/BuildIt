import {describe,it,expect} from "vitest";
import {createHmac} from "node:crypto";
import {validGithubSignature,githubEventOwner} from "./github-webhook";
describe("signed GitHub events",()=>{
 it("validates the exact bytes, including non-ASCII, and rejects tampering",()=>{const body=Buffer.from('{"name":"é"}'),secret="s".repeat(40),sig="sha256="+createHmac("sha256",secret).update(body).digest("hex");expect(validGithubSignature(body,sig,secret)).toBe(true);expect(validGithubSignature(Buffer.from("{}"),sig,secret)).toBe(false);expect(validGithubSignature(body,sig,"short")).toBe(false);expect(validGithubSignature(body,"sha1=x",secret)).toBe(false)});
 it("uses stable personal repository owner IDs, not sender or organization",()=>{const p={installation:{id:7},repository:{owner:{id:123,type:"User"},private:false},sender:{id:999}};expect(githubEventOwner("push",p)).toBe("123");expect(githubEventOwner("repository",{...p,action:"privatized"})).toBe("123");expect(githubEventOwner("issues",p)).toBeNull();expect(githubEventOwner("push",{...p,repository:{owner:{id:123,type:"Organization"}}})).toBeNull();expect(githubEventOwner("push",{repository:p.repository})).toBeNull()});
});

import {POST} from "../app/api/github/webhook/route";
import {vi} from "vitest";
it("rejects disabled, unsigned, forged and oversized webhook requests before touching the database",async()=>{
 const secret="s".repeat(40),body=Buffer.from("{}"),headers={"x-github-delivery":"c0ffee00-0000-4000-8000-000000000001","x-github-event":"ping","x-hub-signature-256":"sha256="+createHmac("sha256",secret).update(body).digest("hex")};
 const request=(data:BodyInit,h:HeadersInit=headers)=>new Request("https://getbuildit.pages.dev/api/github/webhook",{method:"POST",headers:h,body:data});
 vi.stubEnv("BUILDIT_DEMO_MODE","0");vi.stubEnv("GITHUB_APP_WEBHOOKS_ENABLED","true");vi.stubEnv("GITHUB_PUBLIC_API_TOKEN","fixture");
 try{vi.stubEnv("GITHUB_APP_WEBHOOK_SECRET","");expect((await POST(request("{}"))).status).toBe(404);vi.stubEnv("GITHUB_APP_WEBHOOK_SECRET",secret);
 expect((await POST(request("{}",{}))).status).toBe(400);expect((await POST(request("{ }"))).status).toBe(401);expect((await POST(request("{}"))).status).toBe(204);expect((await POST(request("x".repeat(262145)))).status).toBe(413)}finally{vi.unstubAllEnvs()}
});
