import Link from "next/link";import {Icon} from "./icon";
export function Brand(){return <Link href="/" className="brand" aria-label="Buildit home"><span className="brand-mark"><Icon name="logo" width="24" height="24"/></span><span>buildit<span className="brand-dot">.</span></span></Link>}
