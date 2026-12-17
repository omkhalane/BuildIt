"use client";
import {useEffect,useRef,useTransition,type ReactNode} from "react";
import {useRouter} from "next/navigation";

const localRoutes=new Set(["/login","/showcase/demo","/explore","/privacy","/terms","/cookies","/features","/showcase"]);
export function LandingMotion({children}:{children:ReactNode}){
 const root=useRef<HTMLDivElement>(null);
 const router=useRouter();
 const [pending,startTransition]=useTransition();
 useEffect(()=>{
  const host=root.current;if(!host)return;
  const tabs=Array.from(host.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const selectView=(id:string)=>{
   const panel=host.querySelector<HTMLElement>("#view-"+id);if(!panel)return;
   host.querySelectorAll<HTMLElement>(".v4-view").forEach(v=>{v.hidden=v!==panel});
   host.querySelectorAll<HTMLButtonElement>(".v4-sideitem").forEach(b=>{const active=b.dataset.view===id;b.classList.toggle("v4-active",active);b.setAttribute("aria-pressed",String(active))});
   tabs.forEach(b=>{const active=b.dataset.view===id;b.setAttribute("aria-selected",String(active));b.tabIndex=active?0:-1});
  };
  selectView("overview");
  const preview=host.querySelector<HTMLElement>(".v4-liveport");
  const onClick=(event:MouseEvent)=>{
   if(!(event.target instanceof Element))return;
   const target=event.target;
   const view=target.closest<HTMLElement>("[data-view]");if(view?.dataset.view){selectView(view.dataset.view);if(view.closest(".v4-view"))host.querySelector<HTMLElement>("#view-"+view.dataset.view)?.focus()}
   const theme=target.closest<HTMLButtonElement>("[data-v4-template]");
   if(theme?.dataset.v4Template&&preview){preview.dataset.v4PreviewTemplate=theme.dataset.v4Template;host.querySelectorAll("[data-v4-template]").forEach(b=>b.setAttribute("aria-pressed",String(b===theme)))}
   const color=target.closest<HTMLButtonElement>("[data-v4-color]");
   if(color?.dataset.v4Color&&preview){preview.style.setProperty("--live",color.dataset.v4Color);host.querySelectorAll("[data-v4-color]").forEach(b=>b.setAttribute("aria-pressed",String(b===color)))}
   const link=target.closest<HTMLAnchorElement>("a[href]");
   const href=link?.getAttribute("href");
   if(!event.defaultPrevented&&event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&link&&!link.target&&href&&localRoutes.has(href)){
    event.preventDefault();startTransition(()=>router.push(href));
   }
  };
  const onKey=(event:KeyboardEvent)=>{
   const i=tabs.indexOf(document.activeElement as HTMLButtonElement);
   if(i<0||!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
   event.preventDefault();
   const n=event.key==="Home"?0:event.key==="End"?tabs.length-1:(i+(event.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;
   const tab=tabs[n];if(tab?.dataset.view){selectView(tab.dataset.view);tab.focus()}
  };
  host.addEventListener("click",onClick);host.addEventListener("keydown",onKey);
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  let observer:IntersectionObserver|undefined;
  const fine=window.matchMedia("(hover: hover) and (pointer: fine)");
  const spot=(event:PointerEvent)=>{
   if(media.matches||!fine.matches||!(event.target instanceof Element))return;
   const card=event.target.closest<HTMLElement>(".v4-feature");if(!card)return;
   const rect=card.getBoundingClientRect();
   card.style.setProperty("--spot-x",event.clientX-rect.left+"px");
   card.style.setProperty("--spot-y",event.clientY-rect.top+"px");
  };
  host.addEventListener("pointermove",spot,{passive:true});
  if(!media.matches){
   host.querySelectorAll<SVGPathElement>('.v4-linechart path[stroke="#7046f5"]').forEach(path=>{path.setAttribute("pathLength","1");path.setAttribute("data-v4-draw","")});
   if("IntersectionObserver" in window){
    observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add("v4-revealed");observer?.unobserve(entry.target)}}},{threshold:.08});
    host.querySelectorAll(".v4-sectionhead,.v4-feature,.v4-networkwrap,.v4-step,.v4-faq,.v4-closing,.v4-film,.v4-providerband").forEach(el=>observer?.observe(el));
   }
  }
  return()=>{host.removeEventListener("click",onClick);host.removeEventListener("keydown",onKey);host.removeEventListener("pointermove",spot);observer?.disconnect()};
 },[router,startTransition]);
 return <div id="buildit-v4" ref={root}><a href="#v4-main" className="v4-skip">Skip to content</a>{pending&&<div role="status" className="v4-route-loading"><i aria-hidden="true"/><span className="v4-sr">Loading page…</span></div>}{children}</div>
}

