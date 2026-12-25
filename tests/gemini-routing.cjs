const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
function compile(path,replacements={}){const m=new Module(path,module);m.filename=path;m.paths=module.paths;m.require=n=>replacements[n]||require(n);m._compile(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,path);return m.exports;}
const core=compile('lib/server.ts'),planning=compile('lib/planning.ts',{'./server':core});
const paid='fixture-paid-key',free='fixture-free-key',body=JSON.stringify({contents:[{parts:[{text:'original content'}]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:18000,thinkingConfig:{thinkingBudget:0}}});
let attempts=[],freeResponse=()=>Response.json({ok:true}),paidResponse=()=>Response.json({ok:true});
const photo={fields:{visibility:{stringValue:'public'},title:{stringValue:'fixture'},dataUrl:{stringValue:'data:image/webp;base64,UklGRg=='}},updateTime:'v1'};
global.fetch=async(url,init)=>{if(String(url).includes('/images/'))return Response.json(photo);assert.match(String(url),/gemini-3\.5-flash:generateContent$/);attempts.push({key:init.headers['x-goog-api-key'],body:init.body});return init.headers['x-goog-api-key']===free?freeResponse():paidResponse();};
const reset=()=>{process.env.GEMINI_API_KEY=paid;process.env.GEMINI_FREE_KEY=free;attempts=[];freeResponse=()=>Response.json({ok:true});paidResponse=()=>Response.json({ok:true});};
const fail=(status,message='')=>()=>Response.json({error:{message}},{status});
const checkOrder=(...keys)=>assert.deepEqual(attempts.map(a=>a.key),keys);
(async()=>{
 reset();assert.deepEqual(core.geminiKeyStatus(),{paidConfigured:true,freeConfigured:true});assert.equal((await core.requestGemini(body,'generate')).status,200);checkOrder(free);assert.equal(attempts[0].body,body);
 for(const [status,message] of [[429,'RESOURCE_EXHAUSTED'],[503,'UNAVAILABLE'],[400,'API_KEY_INVALID'],[403,'PERMISSION_DENIED'],[404,'NOT_FOUND']]){reset();freeResponse=fail(status,message);assert.equal((await core.requestGemini(body,'generate')).status,200);checkOrder(free,paid);assert.ok(attempts.every(a=>a.body===body));}
 reset();freeResponse=()=>{throw new DOMException('timed out','TimeoutError')};assert.equal((await core.requestGemini(body,'recommend')).status,200);checkOrder(free,paid);
 for(const message of ['invalid argument','blocked prompt safety']){reset();freeResponse=fail(400,message);assert.equal((await core.requestGemini(body,'generate')).status,400);checkOrder(free);}
 reset();delete process.env.GEMINI_FREE_KEY;assert.equal((await core.requestGemini(body,'generate')).status,200);checkOrder(paid);
 reset();process.env.GEMINI_FREE_KEY=paid;assert.equal((await core.requestGemini(body,'generate')).status,200);checkOrder(paid);
 reset();freeResponse=fail(503);paidResponse=fail(429);assert.equal((await core.requestGemini(body,'generate')).status,429);checkOrder(free,paid);
 const result=raw=>Response.json({candidates:[{content:{parts:[{text:JSON.stringify(raw)}]}}]});
 reset();freeResponse=()=>result({title:'기사 제목',sections:[{heading:'본문',body:'정상 본문',imageIndex:0}]});
 const article=await core.generate({format:'article',topic:'fixture',imageIds:['photo-1']},'token');assert.equal(article.title,'기사 제목');checkOrder(free);
 let payload=JSON.parse(attempts[0].body);assert.equal(payload.generationConfig.maxOutputTokens,18000);assert.equal(payload.generationConfig.thinkingConfig.thinkingBudget,0);assert.equal(payload.contents[0].parts[2].inlineData.mimeType,'image/webp');
 reset();freeResponse=fail(429);paidResponse=()=>result({plans:[1,2,3].map(i=>({title:'기획 '+i,audience:'독자',tone:'객관적',instruction:'내용',rationale:'사진 근거',warnings:[]}))});
 const plans=await planning.recommend({format:'article',requestId:'fixture',imageIds:['photo-1']},'token');assert.equal(plans.plans.length,3);checkOrder(free,paid);assert.equal(attempts[0].body,attempts[1].body);assert.equal(JSON.parse(attempts[0].body).generationConfig.temperature,0.4);
 console.log('PASS: free-first, missing and duplicate key, quota/transient/credential/model fallback, safety/invalid request protection, paid failure, unchanged model and generation payload, article and image planning integration');
})().catch(e=>{console.error(e);process.exitCode=1;});
