import type {Instrumentation} from "next";
import {safeServiceLog} from "./lib/service-log";
export const onRequestError:Instrumentation.onRequestError=async(error,_request,context)=>{safeServiceLog("next-"+context.routeType,error)};
