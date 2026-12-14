import type {Portfolio,Project} from "./portfolio";
export type ProfileEditorData=Pick<Portfolio,"name"|"headline"|"bio"|"skills"|"theme"|"location"|"avatar"|"available"|"contactEnabled"|"discoverable"|"analyticsEnabled"|"searchIndexEnabled">;
export function profileEditorData(p:Portfolio):ProfileEditorData{const {name,headline,bio,skills,theme,location,avatar,available,contactEnabled,discoverable,analyticsEnabled,searchIndexEnabled}=p;return {name,headline,bio,skills,theme,location,avatar,available,contactEnabled,discoverable,analyticsEnabled,searchIndexEnabled}}
export type ProjectPickerData=Pick<Project,"id"|"name"|"description"|"language"|"url"|"stars"|"visible"|"source">;
export function projectPickerData(projects:Project[]):ProjectPickerData[]{return projects.map(({id,name,description,language,url,stars,visible,source})=>({id,name,description:description.slice(0,300),language,url,stars,visible,source}))}
