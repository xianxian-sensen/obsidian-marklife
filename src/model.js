'use strict';
const uid=()=>globalThis.crypto?.randomUUID?.()||'mt-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const clone=x=>JSON.parse(JSON.stringify(x));
const TYPES={number:['123','数值','价格、杯数、重量'],single:['check','单选','从预设中选择一项'],multi:['list','多选','同时选择多个选项'],text:['type','文本','名称、地点、备注'],toggle:['toggle-left','开关','记录是或否'],rating:['star','评分','为体验打分'],time:['clock','时间','记录一个时间点']};
const COLORS=['#5B7CFA','#F07B8E','#5BBE7D','#A17BD5','#D78A40','#3B9FA5'];
const pad=n=>String(n).padStart(2,'0');
function day(value=new Date()){const d=new Date(value);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;}
function local(value=new Date()){const d=new Date(value);return day(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes());}
const empty=v=>v===undefined||v===null||v===''||(typeof v==='string'&&!v.trim())||(Array.isArray(v)&&v.length===0);
const plain=v=>v&&Object.getPrototypeOf(v)===Object.prototype;
function id(v){if(typeof v!=='string'||!/^[-\w]{1,100}$/.test(v))throw Error('无效的数据 ID');return v;}
function value(a,v,required=true){
 if(empty(v)){if(required&&a.required&&!a.hidden)throw Error('请填写「'+a.name+'」');return undefined;}
 if(a.type==='text')return String(v).slice(0,20000);
 if(a.type==='toggle'){if(typeof v!=='boolean')throw Error(a.name+'须为开或关');return v;}
 if(a.type==='single'){if(!a.options.includes(v))throw Error(a.name+'选项不存在');return v;}
 if(a.type==='multi'){if(!Array.isArray(v)||v.some(x=>!a.options.includes(x)))throw Error(a.name+'选项不存在');return [...new Set(v)];}
 if(a.type==='time'){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))throw Error(a.name+'时间无效');return v;}
 const n=Number(v);if(!Number.isFinite(n))throw Error(a.name+'须为有效数字');
 if(a.type==='rating'&&(!Number.isInteger(n)||n<1||n>a.max))throw Error(a.name+'超出评分范围');return n;
}
function event(input){
 if(!plain(input)||!String(input.name||'').trim())throw Error('请填写事件名称');
 const e=clone(input);e.id=id(e.id||uid());e.name=String(e.name).trim().slice(0,100);e.icon=String(e.icon||'person-standing');e.color=/^#[\da-f]{6}$/i.test(e.color)?e.color:COLORS[0];e.group=String(e.group||'').trim().slice(0,80);e.quick=!!e.quick;e.archived=!!e.archived;e.createdAt=e.createdAt||new Date().toISOString();
 if(!Array.isArray(e.attributes)||e.attributes.length>60)throw Error('属性最多 60 项');const ids=new Set(),names=new Set();
 e.attributes=e.attributes.map(a=>{if(!plain(a)||!TYPES[a.type]||!String(a.name||'').trim())throw Error('属性名称或类型无效');const b={...a,id:id(a.id||uid()),name:String(a.name).trim(),required:!!a.required,unit:String(a.unit||'').slice(0,20)};if(ids.has(b.id)||names.has(b.name))throw Error('属性名称与 ID 不能重复');ids.add(b.id);names.add(b.name);b.options=[...new Set((a.options||[]).map(String).map(s=>s.trim()).filter(Boolean))];if(b.options.length>200)throw Error('选项最多 200 个');b.max=Math.max(1,Math.min(10,Number(a.max)||5));if(!empty(b.defaultValue))b.defaultValue=value(b,b.defaultValue,false);else delete b.defaultValue;return b;});
 if(e.periodic?.enabled){if(!['daily','weekly','monthly'].includes(e.periodic.rule)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.periodic.time))throw Error('定期提醒时间无效');if(e.periodic.rule==='weekly'&&(!Array.isArray(e.periodic.days)||!e.periodic.days.length||e.periodic.days.some(d=>!Number.isInteger(d)||d<0||d>6)))throw Error('请选择提醒星期');if(e.periodic.rule==='monthly'&&(!Number.isInteger(e.periodic.date)||e.periodic.date<1||e.periodic.date>31))throw Error('请选择每月日期');}
 if(e.interval?.enabled&&(!Number.isInteger(e.interval.days)||e.interval.days<1||e.interval.days>3650))throw Error('提醒间隔须为 1–3650 天');
 if(e.goal?.enabled&&(!Number.isInteger(e.goal.count)||e.goal.count<1||!['week','month','year'].includes(e.goal.period)))throw Error('目标次数或周期无效');return e;
}
function record(input,e,now=Date.now(),historical=false){
 if(!plain(input)||!e||input.eventId!==e.id)throw Error('记录所属事件不存在');const r=clone(input);r.id=id(r.id||uid());const t=new Date(r.recordTime).getTime();if(!Number.isFinite(t)||(!historical&&t>now))throw Error('记录时间不能在未来');r.recordTime=new Date(t).toISOString();if(!plain(r.values))throw Error('记录属性无效');
 for(const a of e.attributes){if(a.hidden)continue;const v=value(a,r.values[a.id],!historical);if(v===undefined)delete r.values[a.id];else r.values[a.id]=v;}
 r.note=String(r.note||'').slice(0,100000);r.photos=r.photos||[];if(!Array.isArray(r.photos)||r.photos.length>18||r.photos.some(p=>typeof p!=='string'||!p||p.startsWith('/')||p.split('/').some(x=>x==='..'||x==='.')||/^[a-z]+:/i.test(p)))throw Error('附件路径无效或超过 18 张');return r;
}
function defaults(e){const values={};for(const a of e.attributes)if(!a.hidden){if(a.defaultValue!==undefined)values[a.id]=clone(a.defaultValue);else if(a.type==='toggle')values[a.id]=false;}return values;}
function quickRecord(e){return record({eventId:e.id,recordTime:new Date().toISOString(),values:defaults(e)},e);}
function period(mode,anchor=new Date()){
 const start=new Date(anchor);start.setHours(0,0,0,0);if(mode==='week')start.setDate(start.getDate()-((start.getDay()+6)%7));else if(mode==='month')start.setDate(1);else {start.setMonth(0,1);}
 const end=new Date(start);if(mode==='week')end.setDate(end.getDate()+7);else if(mode==='month')end.setMonth(end.getMonth()+1);else end.setFullYear(end.getFullYear()+1);
 const days=[];for(let d=new Date(start);d<end;d.setDate(d.getDate()+1))days.push(day(d));return {start,end,days};
}
function shift(mode,anchor,delta){const d=new Date(anchor);if(mode==='week')d.setDate(d.getDate()+delta*7);else if(mode==='month'){d.setDate(1);d.setMonth(d.getMonth()+delta);}else {d.setMonth(0,1);d.setFullYear(d.getFullYear()+delta);}return d;}
function overview(events,records,p,now=new Date()){
 const all=records.filter(r=>new Date(r.recordTime)<p.end&&new Date(r.recordTime)>=p.start);const earliest=records.length?Math.min(...records.map(r=>new Date(r.recordTime).getTime())):null;
 // 使用天数 = 首次记录到当前日的日历跨度；周期内记录天数单独计算。
 const used=earliest===null?0:Math.max(1,Math.round((Date.UTC(...day(now).split('-').map((v,i)=>i===1?Number(v)-1:Number(v)))-Date.UTC(...day(earliest).split('-').map((v,i)=>i===1?Number(v)-1:Number(v))))/86400000)+1);
 return {events:events.filter(e=>!e.archived).length,count:all.length,used,days:new Set(all.map(r=>day(r.recordTime))).size,records:all};
}
function format(a,v){if(empty(v))return '';return (Array.isArray(v)?v.join('、'):typeof v==='boolean'?(v?'是':'否'):String(v))+(a.unit||'');}
function preset(kind){const a=(name,type,extra={})=>({id:uid(),name,type,...extra});const base={id:uid(),name:'',icon:'person-standing',color:COLORS[2],group:'',quick:false,attributes:[]};const presets={tea:{name:'奶茶',icon:'cup-soda',color:COLORS[0],attributes:[a('品牌','single',{required:true,options:['喜茶','七分甜','乐乐茶','奈雪','Coco都可','蜜雪冰城','1点点','茶百道','桂桂茶','宝珠奶酪','悸动烧仙草']}),a('饮品名','text'),a('杯数','number',{required:true,defaultValue:1,unit:'杯'}),a('金额','number',{unit:'元'}),a('小料','multi',{options:['波波','珍珠','椰果','茶冻','椰冻']}),a('甜度','single',{options:['正常','7分甜','5分甜','3分甜']}),a('评价','single',{required:true,options:['满意','一般','很差']})]},vitamin:{name:'维生素',icon:'pill',color:COLORS[1],quick:true,attributes:[]},expense:{name:'支出',icon:'wallet',attributes:[a('金额','number',{required:true,unit:'元'}),a('分类','single',{required:true,options:['餐饮','交通','购物','学习','娱乐','其他']})]},book:{name:'读书',icon:'book-open',attributes:[a('书名','text',{required:true}),a('状态','single',{options:['想读','在读','读完']}),a('评分','rating',{max:5})]},movie:{name:'观影',icon:'clapperboard',attributes:[a('片名','text',{required:true}),a('评分','rating',{max:5})]}};return {...base,...presets[kind]};}
module.exports={uid,clone,TYPES,COLORS,day,local,empty,plain,id,value,event,record,defaults,quickRecord,period,shift,overview,format,preset};
