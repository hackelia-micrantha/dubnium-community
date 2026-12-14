const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/../site/theme.js','utf8'), html=fs.readFileSync(__dirname+'/../site/index.html','utf8');
function setup({dark=false,stored=null,blocked=false,missingCss=false}={}){
 const handlers={}, listeners={}, root={dataset:{}}, meta={content:'',isConnected:false,remove(){this.isConnected=false}}, values=new Map();
 if(stored!==null) values.set('dubnium.theme',stored);
 const storage={getItem:k=>{if(blocked)throw Error('blocked');return values.get(k)??null},setItem:(k,v)=>{if(blocked)throw Error('blocked');values.set(k,v)},removeItem:k=>{if(blocked)throw Error('blocked');values.delete(k)}};
 const elements={};for(const id of ['theme-toggle','theme-system','theme-state','theme-settings'])elements[id]={hidden:true,attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this[k]=f}};
 let ready=false;
 const media={matches:dark,addEventListener:(k,f)=>handlers.media=f};
 const document={documentElement:root,createElement:tag=>{assert.equal(tag,'meta');return meta},head:{append:node=>{assert.equal(node,meta);node.isConnected=true}},getElementById:id=>ready?elements[id]:null,addEventListener:(k,f)=>handlers[k]=f};
 const window={matchMedia:()=>media,localStorage:storage,addEventListener:(k,f)=>listeners[k]=f,getComputedStyle:element=>{assert.equal(element,root);return {backgroundColor:missingCss?'rgba(0, 0, 0, 0)':(root.dataset.phyllotaxisScheme??(media.matches?'dark':'light'))==='dark'?'rgb(18, 19, 20)':'rgb(253, 254, 255)'}}};
 vm.runInNewContext(code,{window,document});ready=true;handlers.DOMContentLoaded();
 return {root,meta,elements,values,media,storage,handlers,listeners};
}
const scheme=x=>x.root.dataset.phyllotaxisScheme;
let x=setup();assert.equal(scheme(x),undefined);assert.equal(x.meta.content,'rgb(253, 254, 255)');assert.equal(x.meta.isConnected,true);assert.equal(x.elements['theme-toggle'].attrs['aria-pressed'],'false');assert.equal(x.elements['theme-toggle'].hidden,false);console.log('PASS light initialization and visible control');
x=setup({dark:true});assert.equal(scheme(x),undefined);assert.equal(x.meta.content,'rgb(18, 19, 20)');assert.equal(x.elements['theme-toggle'].attrs['aria-pressed'],'true');console.log('PASS dark system initialization');
x.elements['theme-toggle'].click();assert.equal(scheme(x),'light');assert.equal(x.meta.content,'rgb(253, 254, 255)');assert.equal(x.values.get('dubnium.theme'),'light');x.media.matches=false;x.handlers.media();x.media.matches=true;x.handlers.media();assert.equal(scheme(x),'light');console.log('PASS explicit override and OS changes');
x.elements['theme-system'].click();assert.equal(scheme(x),undefined);assert.equal(x.values.has('dubnium.theme'),false);x.elements['theme-system'].click();assert.equal(scheme(x),undefined);x.media.matches=false;x.handlers.media();assert.equal(scheme(x),undefined);assert.equal(x.meta.content,'rgb(253, 254, 255)');assert.equal(x.meta.isConnected,true);assert.equal(x.elements['theme-toggle'].attrs['aria-pressed'],'false');console.log('PASS system reset, idempotence and live changes');
x=setup({dark:false,stored:'dark'});assert.equal(scheme(x),'dark');x.listeners.storage({key:'dubnium.theme',newValue:'light',storageArea:x.storage});assert.equal(scheme(x),'light');x.listeners.storage({key:null,newValue:null,storageArea:x.storage});assert.equal(scheme(x),undefined);console.log('PASS persisted preference and cross-tab reset');
x=setup({dark:true,stored:'invalid'});assert.equal(scheme(x),undefined);assert.equal(x.elements['theme-toggle'].attrs['aria-pressed'],'true');console.log('PASS invalid preference fallback');
x=setup({blocked:true});x.elements['theme-toggle'].click();assert.equal(scheme(x),'dark');x.elements['theme-system'].click();assert.equal(scheme(x),undefined);console.log('PASS blocked storage fallback');
const button=html.match(/<button class="theme-toggle"[\s\S]*?<\/button>/)[0];assert(button.includes('type="button"'));assert(button.includes('aria-label="Dark mode"'));assert(button.includes('aria-pressed="false"'));assert(button.includes('aria-hidden="true"'));assert(!button.replace(/<[^>]*>/g,'').trim());const css=html.match(/\.theme-toggle \{[\s\S]*?\}/)[0];assert(css.includes('width: 44px'));assert(css.includes('height: 44px'));assert(css.includes('border: 0'));assert(css.includes('background: transparent'));assert(html.includes('button:focus-visible'));assert(html.includes('outline: 3px solid'));console.log('PASS static icon-only, target and focus contract');

assert(!/<html[^>]+data-phyllotaxis-scheme/.test(html)); assert(html.includes('href="assets/phyllotaxis/chroma.css"')); assert(!/--phyllotaxis-[\w-]+\s*:/.test(html)); console.log('PASS package-owned Chroma and automatic scheme');

x=setup({missingCss:true});assert.equal(x.meta.isConnected,false);x.elements['theme-toggle'].click();assert.equal(x.meta.isConnected,false);assert(!/<meta[^>]+name="theme-color"/.test(html));console.log('PASS no stale theme metadata when CSS or JS is unavailable');
