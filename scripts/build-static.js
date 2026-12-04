import fs from 'node:fs';
import path from 'node:path';
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist',{recursive:true});
for(const f of ['index.html','legacy.html'])fs.copyFileSync(f,path.join('dist',f));
for(const d of ['js','css','data','assets']){fs.cpSync(d,path.join('dist',d),{recursive:true});}
console.log('Static site built: dist/');
