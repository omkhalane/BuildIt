import {it,expect} from "vitest";import {cronAuthorized} from "./scheduled-refresh";
it("fails closed on absent and invalid scheduler credentials",()=>{const s="s".repeat(40);expect(cronAuthorized(null,s)).toBe(false);expect(cronAuthorized("Bearer "+s,"short")).toBe(false);expect(cronAuthorized("Bearer "+"t".repeat(40),s)).toBe(false);expect(cronAuthorized("Bearer "+s,s)).toBe(true)});
