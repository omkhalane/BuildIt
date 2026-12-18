// Isolated Worker smoke-test transport. Production Workers never import this module.
export const githubFixtureAccounts = {
 success: {id: 987654321, login:"ci-profile-fixture"},
 limited: {id: 987654322, login:"ci-rate-limit-fixture"}
};

export function githubFixtureResponse(input,init){
 const target=new URL(input instanceof Request ? input.url : String(input));
 if(target.origin!=="https://api.github.com")return null;
 const method=init?.method??(input instanceof Request?input.method:"GET");
 if(method!=="GET")return Response.json({message:"Unexpected fixture method"},{status:405});
 const {success,limited}=githubFixtureAccounts;
 const account=Object.values(githubFixtureAccounts).find(a=>target.pathname==="/user/"+a.id);
 if(account&&!target.search)return Response.json({...account,name:"Fixture developer"});
 const repoQuery="?per_page=100&type=owner&sort=full_name&direction=asc&page=1";
 if(target.pathname==="/users/"+success.login+"/repos"&&target.search===repoQuery){
  const repo={id:987654330,name:"fixture-repository",description:"Public fixture project",html_url:"https://github.com/"+success.login+"/fixture-repository",language:"TypeScript",stargazers_count:5,private:false,fork:false,owner:{id:success.id}};
  return Response.json([repo,{...repo,id:987654331,private:true},{...repo,id:987654332,fork:true},{...repo,id:987654333,owner:{id:999}}]);
 }
 if(target.pathname==="/users/"+limited.login+"/repos"&&target.search===repoQuery){
  return Response.json({message:"Fixture rate limit exceeded"},{status:429,headers:{"x-ratelimit-remaining":"0","x-ratelimit-reset":String(Math.floor(Date.now()/1000)+3600)}});
 }
 // Fail closed for unexpected API requests, never fall through to the real GitHub API.
 return Response.json({message:"Unexpected GitHub fixture request"},{status:500});
}
