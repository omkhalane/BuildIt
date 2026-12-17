import {readFileSync} from "node:fs";
import {describe,it,expect} from "vitest";
const css=readFileSync(new URL("../app/design-foundation.css",import.meta.url),"utf8");
function luminance(hex:string){const channels=hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*channels[0]+.7152*channels[1]+.0722*channels[2]}
function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
describe("BuildIt design foundation",()=>{
 for(const [mode,block] of [["dark",css.match(/:root\s*\{([^}]+)\}/)![1]],["light",css.match(/html\[data-theme=light\]\s*\{([^}]+)\}/)![1]]] as const){
  const token=(name:string)=>block.match(new RegExp("--"+name+":(#[0-9a-f]{6})","i"))![1];
  it(mode+" text and controls meet contrast targets",()=>{for(const surface of ["bg","surface","surface-raised"]){expect(contrast(token("text"),token(surface))).toBeGreaterThanOrEqual(4.5);expect(contrast(token("muted"),token(surface))).toBeGreaterThanOrEqual(4.5);expect(contrast(token("focus"),token(surface))).toBeGreaterThanOrEqual(3)}expect(contrast(token("accent"),token("accent-ink"))).toBeGreaterThanOrEqual(4.5);expect(contrast(token("control-line"),token("surface"))).toBeGreaterThanOrEqual(3)});
 }
 it("uses one scalable brand mark and correct product name",()=>{const read=(p:string)=>readFileSync(new URL("../"+p,import.meta.url),"utf8");expect(read("app/icon.svg").trim()).toBe(read("public/brand.svg").trim());const image=readFileSync(new URL("../public/social-card.png",import.meta.url));expect(image.readUInt32BE(16)).toBe(1200);expect(image.readUInt32BE(20)).toBe(630);expect(read("components/brand.tsx")).toContain('/brand.svg');expect(read("app/layout.tsx")).not.toContain("GetBuildIt")});
});
