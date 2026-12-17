import {redirect} from "next/navigation";
import {demoEnabled} from "./demo-mode";
import {requireAdmin} from "./admin";
import {plannedFeatures,type PlannedFeature} from "./workspace-release";

// Only the existing, strictly isolated local development demo can exercise prototypes.
export function prototypesEnabled(){return demoEnabled()}
export function requirePrototype(feature:PlannedFeature){if(!prototypesEnabled())redirect(plannedFeatures[feature].href)}
// Keep moderation operations recoverable without exposing a console in the workspace.
// An operator must explicitly enable the private route and already be an authorized admin.
export async function requireOperatorConsole(){const actor=await requireAdmin();if(!demoEnabled()&&process.env.BUILDIT_OPERATOR_CONSOLE_ENABLED!=="true")redirect("/dashboard");return actor}
