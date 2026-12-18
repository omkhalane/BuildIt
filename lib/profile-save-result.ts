export type ProfileSaveResult={ok:true;revision:string}|{ok:false;message:string;conflict?:boolean};
export type ProfileDraftAction=(form:FormData)=>Promise<ProfileSaveResult>;
