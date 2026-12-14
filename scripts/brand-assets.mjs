// Build the raster share image locally; no runtime rendering or external image service.
import sharp from "sharp";
import {readFile} from "node:fs/promises";
const source=await readFile(new URL("../public/social-card.svg",import.meta.url));
await sharp(source).png({palette:true,colours:32,compressionLevel:9}).toFile(new URL("../public/social-card.png",import.meta.url).pathname);
