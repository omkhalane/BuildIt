/** @type {import('next').NextConfig} */
const config={poweredByHeader:false,devIndicators:false,experimental:{serverActions:{bodySizeLimit:"2mb"}},async headers(){return [{source:"/:path*",headers:[{key:"X-Content-Type-Options",value:"nosniff"},{key:"X-Frame-Options",value:"DENY"},{key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},{key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=(), payment=()"}]}]}};
export default config;
