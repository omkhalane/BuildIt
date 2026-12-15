import {describe,it,expect} from "vitest";
import {createHmac} from "node:crypto";
import {validGithubSignature,githubEventOwner} from "./github-webhook";
describe("signed GitHub events",()=>{
 it("validates the exact bytes, including non-ASCII, and rejects tampering",()=>{const body=Buffer.from('{"name":"é"}'),secret="s".repeat(40),sig="sha256="+createHmac("sha256",secret).update(body).digest("hex");expect(validGithubSignature(body,sig,secret)).toBe(true);expect(validGithubSignature(Buffer.from("{}"),sig,secret)).toBe(false);expect(validGithubSignature(body,sig,"short")).toBe(false);expect(validGithubSignature(body,"sha1=x",secret)).toBe(false)});
 it("uses stable personal repository owner IDs, not sender or organization",()=>{const p={installation:{id:7},repository:{owner:{id:123,type:"User"},private:false},sender:{id:999}};expect(githubEventOwner("push",p)).toBe("123");expect(githubEventOwner("repository",{...p,action:"privatized"})).toBe("123");expect(githubEventOwner("issues",p)).toBeNull();expect(githubEventOwner("push",{...p,repository:{owner:{id:123,type:"Organization"}}})).toBeNull();expect(githubEventOwner("push",{repository:p.repository})).toBeNull()});
});
