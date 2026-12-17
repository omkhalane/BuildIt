// Validate the supplied launch artwork. Static assets are checked in; no image-generation service.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const read=path=>readFile(new URL("../"+path,import.meta.url));
const sizes={"public/social-card.png":[1200,630],"public/app-icon-512.png":[512,512],"public/app-icon-192.png":[192,192],"public/apple-touch-icon.png":[180,180]};
for(const [path,[width,height]] of Object.entries(sizes)){const b=await read(path);assert.equal(b.subarray(0,8).toString("hex"),"89504e470d0a1a0a",path+" PNG signature");assert.equal(b.readUInt32BE(16),width,path+" width");assert.equal(b.readUInt32BE(20),height,path+" height")}
assert.equal((await read("app/icon.svg")).toString().trim(),(await read("public/brand.svg")).toString().trim(),"Brand SVGs must match");
assert.equal((await read("public/favicon.ico")).readUInt16LE(2),1,"ICO signature");
