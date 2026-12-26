import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tmpdir} from 'node:os';
import game from '../api/game.js';
import {project} from '../firebase-project.js';
test("Production API fails closed and authorizes separate Firebase providers",async t=>{
 const dir=fs.mkdtempSync(tmpdir()+'/empire-'),cwd=process.cwd();
 process.chdir(dir);
 t.after(()=>{process.chdir(cwd);fs.rmSync(dir,{recursive:true,force:true})});
 const call=async token=>{
 const res={setHeader(){},status(code){this.code=code;return this},json(body){return {status:this.code,body}}};
 return game({method:"POST",headers:{"content-type":"application/json","x-tab-id":"qa",authorization:token?"Bearer "+token:""},body:{op:"view"}},res);
 };
 assert.equal((await call()).status,503);
 fs.mkdirSync(".runtime");
 fs.writeFileSync(".runtime/world.json",JSON.stringify({localId:"test-server",refreshToken:"mock"}));
 assert.equal((await call()).status,401);
 for(const provider of ["anonymous","google.com","password"]){
 const uid="test"+provider.replace(".",""),claims={aud:project,sub:uid,exp:Date.now()/1000+100,firebase:{sign_in_provider:provider}};
 const token="mock."+Buffer.from(JSON.stringify(claims)).toString("base64url")+".mock";
 const mock=t.mock.method(globalThis,"fetch",async (url,opts)=>{
 if(url.includes("accounts:lookup"))return Response.json({users:[{localId:uid,providerUserInfo:[{providerId:provider}]}]});
 if(url.includes("securetoken"))return Response.json({id_token:"mock",user_id:"test-server"});
 if(url.endsWith(":batchGet"))return Response.json(JSON.parse(opts.body).documents.map(missing=>({missing})));
 if(url.endsWith(":commit"))return Response.json({});
 throw Error("Unexpected endpoint");
 });
 const result=await call(token);
 assert.equal(result.status,provider==="password"?401:200);
 if(result.status===200)assert.equal(result.body.me.uid,uid);
 mock.mock.restore();
 }
});
