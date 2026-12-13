'use strict';
const path=require('node:path');
const esbuild=require('esbuild');
esbuild.buildSync({entryPoints:[path.join(__dirname,'../src/main.js')],bundle:true,platform:'node',format:'cjs',target:'es2020',external:['obsidian'],outfile:path.join(__dirname,'../main.js'),logLevel:'info'});
