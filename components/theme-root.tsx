"use client";
import {useEffect} from "react";
export type ThemeMode="system"|"light"|"dark";
export function readTheme():ThemeMode{let mode:string|null=null;try{mode=localStorage.getItem("buildit-theme")}catch{}if(mode==="system"||mode==="light"||mode==="dark")return mode;const cookie=document.cookie.match(/(?:^|;\s*)buildit-theme=(system|light|dark)(?:;|$)/);return cookie?cookie[1] as ThemeMode:"system"}
export function applyTheme(mode=readTheme()){document.documentElement.dataset.theme=mode==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):mode}
export function writeTheme(mode:ThemeMode){try{localStorage.setItem("buildit-theme",mode)}catch{}try{document.cookie="buildit-theme="+mode+"; Path=/; Max-Age=31536000; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"")}catch{}applyTheme(mode);window.dispatchEvent(new Event("buildit-theme-change"))}
export function ThemeRoot(){useEffect(()=>{const media=matchMedia("(prefers-color-scheme: light)");const apply=()=>applyTheme();apply();media.addEventListener("change",apply);window.addEventListener("buildit-theme-change",apply);window.addEventListener("storage",apply);return()=>{media.removeEventListener("change",apply);window.removeEventListener("buildit-theme-change",apply);window.removeEventListener("storage",apply)}},[]);return null}
