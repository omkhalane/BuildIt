import {db} from "./db";
import {vaultKey,openTokens} from "./token-vault";
import {wakaConfig,revokeWaka} from "./wakatime";
import {safeServiceLog} from "./service-log";

// Delete active user data in one committed transaction. Security moderation
// holds and audit records intentionally survive to prevent suspension evasion.
export async function deleteAccountData(owner:string,expectedGeneration?:string){
  const result=await db().begin(async tx=>{
    if(expectedGeneration!==undefined){const [session]=await tx`SELECT 1 FROM account_sessions WHERE github_id=${owner} AND generation::text=${expectedGeneration} FOR UPDATE`;if(!session)throw new Error("Session no longer current");}
    await tx`DELETE FROM account_sessions WHERE github_id=${owner}`;
    const [account]=await tx`SELECT username FROM portfolios WHERE github_id=${owner} FOR UPDATE`;
    if(!account)return {username:null,encrypted:null};
    const [waka]=await tx`SELECT encrypted_tokens FROM waka_connections WHERE github_id=${owner} FOR UPDATE`;
    // These references are not cascading foreign keys.
    await tx`UPDATE billing_reviews SET reviewer_id=NULL WHERE reviewer_id=${owner}`;
    // Remove reports submitted by this user; reports against them cascade.
    await tx`DELETE FROM profile_reports WHERE reporter_id=${owner}`;
    await tx`DELETE FROM portfolios WHERE github_id=${owner}`;
    return {username:String(account.username),encrypted:typeof waka?.encrypted_tokens==="string"?waka.encrypted_tokens:null};
  });
  // Provider failure must never undo or prevent local deletion. No credential
  // is retained for retry; the former user can revoke access at the provider.
  let wakaRevoked=true;
  if(result.encrypted){
    wakaRevoked=false;
    try{
      const config=wakaConfig(),key=vaultKey();
      if(config&&key)wakaRevoked=await revokeWaka(config,openTokens(owner,result.encrypted,key).refresh);
    }catch(error){safeServiceLog("account-delete-waka",error)}
  }
  return {username:result.username,wakaRevoked};
}
