'use strict';
const {setIcon,Notice}=require('obsidian');
function el(tag,cls,text,parent){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined&&text!==null)n.textContent=String(text);parent?.appendChild(n);return n;}
function icon(parent,name){const n=el('span','mt-icon',null,parent);setIcon(n,name);return n;}
function button(parent,text,fn,cls=''){const b=el('button','mt-button '+cls,text,parent);b.type='button';if(fn)b.addEventListener('click',()=>Promise.resolve().then(fn).catch(error=>new Notice(error.message)));return b;}
function iconButton(parent,name,label,fn){const b=button(parent,'',fn,'mt-icon-button');b.setAttribute('aria-label',label);b.title=label;icon(b,name);return b;}
function input(parent,type,value='',placeholder=''){const n=el('input','mt-input',null,parent);n.type=type;n.value=value;n.placeholder=placeholder;return n;}
function select(parent,options,value){const s=el('select','mt-input',null,parent);for(const [v,label] of options){const o=el('option','',label,s);o.value=v;}s.value=value;return s;}
function toggle(parent,on,change){const b=button(parent,'',()=>{on=!on;b.setAttribute('aria-checked',String(on));change(on);},'mt-switch');b.setAttribute('role','switch');b.setAttribute('aria-checked',String(!!on));return b;}
function badge(parent,e,size=''){const b=el('span','mt-badge '+size,null,parent);b.style.setProperty('--event-color',e.color);icon(b,e.icon);return b;}
function field(parent,label,required=false){const f=el('div','mt-field',null,parent),l=el('label','mt-label',label,f);if(required)el('span','mt-required',' *',l);return f;}
function section(parent,title){const s=el('section','mt-section',null,parent);el('h2','mt-section-title',title,s);return s;}
function row(parent,label){const r=el('div','mt-row',null,parent);el('span','',label,r);return r;}
function empty(parent,title,detail,action){const box=el('div','mt-empty',null,parent);icon(box,'notebook-pen');el('h2','',title,box);if(detail)el('p','',detail,box);if(action)button(box,action.label,action.run,'mt-primary');return box;}
function error(parent,message){el('div','mt-error',message,parent);}
function formatMonth(d){return d.getFullYear()+'年'+(d.getMonth()+1)+'月';}
module.exports={el,icon,button,iconButton,input,select,toggle,badge,field,section,row,empty,error,formatMonth};
