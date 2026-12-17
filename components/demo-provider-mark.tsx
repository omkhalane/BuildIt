import {ProviderLogo} from "./provider-logo";

// Self-contained marks for the demo providers that do not have a full local mark.
// Text labels remain adjacent to every mark; no third-party image fetch is needed.
export function DemoProviderMark({provider}:{provider:string}){
 const marks:Record<string,React.ReactNode>={
  atcoder:<><path fill="#56667c" d="M2 19 8 4l6 15h-3l-1.3-3.5H6.3L5 19Z"/><path fill="#f0a95b" d="m14 19 0-3.5 7-7V19Z"/></>,
  "atcoder-problems":<><rect x="2" y="4" width="20" height="17" rx="3" fill="#3f6683"/><path d="M8 9h8M8 13h8M8 17h5" stroke="#eaf6fc" strokeWidth="1.6" strokeLinecap="round"/><circle cx="5" cy="9" r="1" fill="#f7bb64"/><circle cx="5" cy="13" r="1" fill="#f7bb64"/></>,
  codechef:<><path d="M6 12c-4-1-4-6 0-7 2-4 6-4 8-1 4-1 8 2 7 5-.3 2-2 3-4 3v6H6z" fill="#987254"/><path d="M6 15h11M10 12v3m4-3v3" stroke="#fff3de" strokeWidth="1.5" strokeLinecap="round"/><path d="M6 20h11" stroke="#987254" strokeWidth="2" strokeLinecap="round"/></>,
  hackerrank:<><path fill="#15945c" d="M12 1 22 6.5v11L12 23 2 17.5v-11Z"/><path d="M8 7v10m8-10v10M8 12h8" stroke="white" strokeWidth="2.5" strokeLinecap="square"/></>,
  gfg:<><path d="M11 7C6 3 2 6 2 12s5 9 9 5V12H6m7-5c5-4 9-1 9 5s-5 9-9 5V12h5" fill="none" stroke="#2c9b63" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6"/></>,
  code360:<><circle cx="12" cy="12" r="10" fill="#ea842a"/><path d="M10 7 5 12l5 5m4-10 5 5-5 5" stroke="white" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></>,
  wakatime:<><path d="M2 5h4l4 10 3-6 3 6 3-10h3l-6 16-3-7-3 7Z" fill="currentColor"/><circle cx="13" cy="5" r="1.8" fill="#30af91"/></>,
  pypi:<><path fill="#3775a9" d="M3 8 12 3l9 5v9l-9 5-9-5Z"/><path fill="#f1c650" d="M3 8l9 5 9-5v9l-9 5v-9L3 8Z"/><path d="m3 8 9 5 9-5M12 13v9" fill="none" stroke="#ffffff" strokeOpacity=".75"/></>,
  rubygems:<><path fill="#cc3445" d="m12 2 9 5v10l-9 5-9-5V7Z"/><path d="m7 9 2-3h6l2 3-5 9Z" fill="#fff0ef"/></>,
  packagist:<><path d="m3 6 9-4 9 4v11l-9 5-9-5zM3 6l9 5 9-5M12 11v11" fill="none" stroke="#e48546" strokeWidth="2" strokeLinejoin="round"/><path d="M7 8v6l3 1.5" fill="none" stroke="#e48546" strokeWidth="1.5"/></>,
  huggingface:<><circle cx="12" cy="12" r="10" fill="#ffcb47"/><path d="M6 10c1-2 3-2 4 0m4 0c1-2 3-2 4 0M8 14q4 5 8 0" fill="none" stroke="#754a20" strokeWidth="1.8" strokeLinecap="round"/><path d="m3 16 4 3m14-3-4 3" stroke="#ed9b42" strokeWidth="4" strokeLinecap="round"/></>
 };
 return marks[provider]?<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">{marks[provider]}</svg>:<ProviderLogo provider={provider}/>;
}
