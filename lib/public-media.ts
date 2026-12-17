import {db} from "./db";
import {normalizeUsername} from "./username";
import {validAvatarJpeg} from "./avatar";
export async function readPublicMedia(username:string,media:string){
 const name=normalizeUsername(username);if(!name||media.length>120)return null;
 const avatar=media==="avatar",match=avatar?null:/^project-(.+)-([0-2])$/.exec(media);
 if(!avatar&&(!match||match[1].length>100))return null;
 const project=match?.[1]??"",index=Number(match?.[2]??0);
 const [row]=await db()`SELECT buildit_media_resolve(p.github_id,
  CASE WHEN ${avatar} THEN p.published->>'avatar' ELSE
   (SELECT x->'showcase'->'screenshots'->>${index}::int FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p.published->'projects')='array' THEN p.published->'projects' ELSE '[]'::jsonb END) x
    WHERE x->>'id'=${project} AND COALESCE(x->'visible','true'::jsonb)='true'::jsonb
    AND NOT COALESCE(p.published->'appearance'->'hidden' ? 'projects',false) LIMIT 1)
  END) AS image,
  (p.published->'searchIndexEnabled'='true'::jsonb AND p.published->>'githubLogin' NOT LIKE 'buildit-demo-%') AS indexable
  FROM portfolios p WHERE p.username=${name} AND p.published IS NOT NULL AND p.suspended_at IS NULL
  AND NOT EXISTS(SELECT 1 FROM publication_suspensions h WHERE h.github_id=p.github_id)`;
 const image=row?.image;if(typeof image!=="string"||!validAvatarJpeg(image,avatar?256:640,avatar?256:360,avatar?200000:120000))return null;
 return {image,indexable:row.indexable===true};
}
