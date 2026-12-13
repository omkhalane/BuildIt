// The demo provider is never available in a production build or on the real database.
export const DEMO_ID="buildit-demo-om";
export const DEMO_DB="postgresql://buildit:buildit_local@localhost:5433/buildit_demo";
export function demoEnabled(){return process.env.NODE_ENV==="development"&&process.env.BUILDIT_DEMO_MODE==="1"&&process.env.DATABASE_URL===DEMO_DB&&process.env.APP_URL==="http://localhost:3000"&&process.env.AUTH_URL==="http://localhost:3000"&&(process.env.BUILDIT_DEMO_KEY?.length??0)>=32}
