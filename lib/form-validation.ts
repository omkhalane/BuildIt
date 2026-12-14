import {z} from "zod";
// FormData may contain null, File, empty strings, or scientific notation.
// Accept only explicit decimal integers, then enforce safe bounds.
export function decimalFormInteger(min:number,max:number){return z.string().regex(/^\d{1,10}$/).transform(Number).pipe(z.number().int().min(min).max(max))}
