import {mkdir,rm,cp,readdir} from 'node:fs/promises';
const root = new URL('../',import.meta.url);
await rm(new URL('dist/',root),{recursive:true,force:true});
await mkdir(new URL('dist/',root));
for(const file of ['index.html','favicon.svg','src']) await cp(new URL(file,root),new URL('dist/'+file,root),{recursive:true});
const names=await readdir(new URL('dist/',root));
console.log('Compilación estática correcta:',names.join(', '));
