import {afterEach,expect,it,vi} from "vitest";
import {fetchWithoutRedirect} from "./provider-http";
afterEach(()=>vi.unstubAllGlobals());
it("does not use the unsupported redirect:error option in Workers",async()=>{
 const f=vi.fn(async(_url:string|URL,init:RequestInit)=>{if(init.redirect==="error")throw new TypeError("unsupported redirect mode");return Response.json({ok:true})});
 vi.stubGlobal("fetch",f);
 const r=await fetchWithoutRedirect("https://api.github.com/user/123",{cache:"no-store",headers:{Authorization:"Bearer fixture"}});
 expect(await r.json()).toEqual({ok:true});expect(f.mock.calls[0][1]).toMatchObject({redirect:"manual",cache:"no-store",headers:{Authorization:"Bearer fixture"}});
});
it.each([301,302,303,307,308])("rejects HTTP %s and never follows to a second origin",async(status)=>{
 const f=vi.fn().mockResolvedValue(new Response(null,{status,headers:{Location:"https://example.invalid/collect"}}));
 vi.stubGlobal("fetch",f);
 await expect(fetchWithoutRedirect("https://api.github.com/user",{headers:{Authorization:"Bearer fixture"},redirect:"follow"})).rejects.toThrow("Unexpected upstream redirect");
 expect(f).toHaveBeenCalledTimes(1);expect(f.mock.calls[0][1].redirect).toBe("manual");
});
it("preserves upstream authorization errors for provider-specific handling",async()=>{
 vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(null,{status:401})));
 expect((await fetchWithoutRedirect("https://api.github.com/user")).status).toBe(401);
});
