const fs=require('node:fs'),path=require('node:path');
const {build}=require('../apps/tutoring/node_modules/esbuild');
const root=path.resolve(__dirname,'..'),output=path.join(root,'apps/web/src/portalOpening.js');
(async()=>{
 const result=await build({absWorkingDir:root,entryPoints:['apps/web/src/portalOpeningSource.js'],bundle:true,format:'iife',platform:'browser',target:'es2020',minify:true,charset:'utf8',legalComments:'none',external:['./i18n/*'],write:false,outfile:output});
 const bytes=result.outputFiles[0].contents;
 if(bytes.length>6500)throw Error('Opening loader exceeded its download budget');
 if(process.argv.includes('--check')){
  if(!fs.existsSync(output)||!Buffer.from(bytes).equals(fs.readFileSync(output)))throw Error('Opening loader is stale; run node scripts/build-portal-opening.cjs');
 }else fs.writeFileSync(output,bytes);
 console.log(JSON.stringify({openingBytes:bytes.length,checked:process.argv.includes('--check')}));
})().catch(error=>{console.error(error.message);process.exitCode=1;});
