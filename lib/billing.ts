import Stripe from "stripe";
export function billingEnabled(){return !!(process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")&&process.env.STRIPE_WEBHOOK_SECRET&&process.env.STRIPE_CAREER_PRICE_ID&&process.env.APP_URL)}
export function stripe(){if(!billingEnabled())throw new Error("Test billing not configured");return new Stripe(process.env.STRIPE_SECRET_KEY!)}
export function appOrigin(){const url=new URL(process.env.APP_URL!);if(url.protocol!=="https:"&&!(url.protocol==="http:"&&url.hostname==="localhost"))throw new Error("APP_URL must be HTTPS");return url.origin}
