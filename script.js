/* PartyBox Forge — Powered by Patheon Team
 * Vanilla JavaScript. Nenhum serviço de rede ou biblioteca externa é necessário.
 * O PNG principal captura a infobox renderizada via SVG/foreignObject e Canvas.
 */
(() => {
'use strict';
const KEY = 'partybox-forge-v1';
const SECTION_NAMES = {basic:'Informações básicas',leadership:'Liderança',history:'Origens e sucessão',ideology:'Ideologia e posição',colors:'Cores partidárias',affiliations:'Filiações',wings:'Organizações e alas',other:'Outras informações',seats:'Representação',extras:'Campos personalizados',elections:'Resultados eleitorais'};
const ORDER = Object.keys(SECTION_NAMES);
const $ = (s, root=document) => root.querySelector(s);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const filled = v => String(v ?? '').trim().length>0;
const hex = v => /^#[0-9a-fA-F]{6}$/.test(String(v||'')) ? v : '#54595d';
const urlSafe = value => { try { const u = new URL(String(value||'')); return ['https:','http:'].includes(u.protocol) ? u.href : ''; } catch {return '';} };
const imageSafe = value => { const s = String(value||'');return /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(s) ? s : urlSafe(s);};
const fresh = () => ({
  basic:{name:'',native:'',abbreviation:'',country:'',slogan:'',founded:'',dissolved:''},
  logo:{src:'',size:150,fullWidth:false},
  colors:{official:[{name:'',hex:'#54595d'}],defacto:[],override:false,header:'#54595d'},
  leadership:[],history:{predecessors:[],successors:[],mergers:[],splits:[]},
  ideology:{items:[],position:'',showSpectrum:false,spectrum:50,showAxes:false,social:'',fiscal:''},
  affiliations:[],wings:[],other:{headquarters:'',newspaper:'',thinktank:'',members:'',membersYear:'',religion:'',website:''},
  seats:[],extras:[],elections:[],meta:{showEmpty:false,showHeadings:false,hiddenGroups:[]},order:[...ORDER]
});
const presets = {
  aurora:()=>{const d=fresh();d.basic={name:'Partido da Aurora',native:'Partia Aurorae',abbreviation:'PA',country:'República de Asteria',slogan:'Um novo horizonte para todos',founded:'12 de março de 1987',dissolved:''};d.colors.official=[{name:'Azul-cerúleo',hex:'#245da8'},{name:'Dourado',hex:'#dbb14b'}];d.leadership=[{role:'Presidente',name:'Helena Valença'},{role:'Secretário-geral',name:'Tomás Alencar'},{role:'Fundador',name:'Artur Monteiro'}];d.history.predecessors=['União Republicana'];d.ideology.items=['Liberalismo cívico','Federalismo','Reformismo'];d.ideology.position='Centro a centro-direita';d.ideology.showSpectrum=true;d.ideology.spectrum=59;d.affiliations=[{type:'Nacional',name:'Frente Democrática'}];d.wings=[{type:'Juventude',name:'Juventude Aurora'}];d.other.headquarters='Nova Esperança, Asteria';d.other.members='42.800';d.other.membersYear='2025';d.seats=[{name:'Assembleia Nacional',won:71,total:240},{name:'Senado Federal',won:15,total:80}];d.elections=[{year:'2024',election:'Legislativas',votes:'1.348.000',percentage:'29,6%',seats:'71/240'}];return d;},
  union:()=>{const d=fresh();d.basic={name:'União Federal',native:'Federal Union',abbreviation:'UF',country:'Federação de Vesper',slogan:'Unidade na diversidade',founded:'4 de julho de 2001',dissolved:''};d.colors.official=[{name:'Vermelho',hex:'#9c2836'},{name:'Branco',hex:'#ffffff'}];d.leadership=[{role:'Líder',name:'Leonardo Faria'},{role:'Presidente',name:'Catarina Diniz'}];d.ideology.items=['Conservadorismo liberal','Federalismo'];d.ideology.position='Centro-direita';d.affiliations=[{type:'Internacional',name:'Aliança da Liberdade'}];d.other.headquarters='Círia, Vesper';d.seats=[{name:'Câmara dos Deputados',won:106,total:300}];return d;},
  ecology:()=>{const d=fresh();d.basic={name:'Aliança Verde',native:'Green Alliance',abbreviation:'AV',country:'República de Solária',slogan:'Um futuro vivo',founded:'21 de setembro de 1996',dissolved:''};d.colors.official=[{name:'Verde-escuro',hex:'#287d50'},{name:'Verde-claro',hex:'#91c788'}];d.leadership=[{role:'Porta-voz',name:'Marina Lemos'}];d.ideology.items=['Política verde','Sustentabilidade','Democracia participativa'];d.ideology.position='Centro-esquerda';d.wings=[{type:'Estudantil',name:'Verdes Universitários'}];d.seats=[{name:'Parlamento',won:23,total:180}];return d;},
  empty:fresh
};
let model=fresh(), undo=[], redo=[], lastEdit={key:'',time:0}, saveTimer=0, toastTimer=0;
const clone = x => structuredClone(x);
const editor = $('#editorContent');
const mount = $('#infoboxMount');
const field = (label,path,type='text',extra='') => {
  const id='field-'+path.replace(/[^a-z0-9]+/gi,'-')+(type==='color'?'-picker':'');
  const value=get(path);
  if(type==='checkbox')return `<label class="check-row"><input id="${id}" data-path="${esc(path)}" type="checkbox" ${value?'checked':''}>${esc(label)}</label>`;
  if(type==='textarea')return `<div class="field ${extra}"><label for="${id}">${esc(label)}</label><textarea id="${id}" data-path="${esc(path)}">${esc(value)}</textarea></div>`;
  const attrs=type==='number'?'min="0" step="1"':type==='range'?'min="0" max="100" step="1"':'';
  return `<div class="field ${extra}"><label for="${id}">${esc(label)}</label><input id="${id}" data-path="${esc(path)}" type="${type}" ${attrs} value="${esc(value)}"></div>`;
};
const get = path => path.split('.').reduce((acc,key)=>acc?.[key],model);
function set(path,value){const keys=path.split('.');let obj=model;for(let i=0;i<keys.length-1;i++)obj=obj[keys[i]];obj[keys.at(-1)]=value;}
const sec=(key,content) => `<details class="editor-section" data-section="${key}"><summary>${SECTION_NAMES[key]} <small>${key==='basic'?'essencial':key==='extras'?'livre':''}</small></summary><div class="section-body">${content}</div></details>`;
const listTitle=(name,path,kind,labels) => `<div class="subheading">${esc(name)}</div>${list(path,kind,labels)}`;
function list(path,kind,labels=[]){const a=get(path)||[];
 const cards=a.map((entry,i)=>{
   const p=`${path}.${i}`;
   let inner='';
   if(kind==='text')inner=field('Nome / descrição',p,'text');
   if(kind==='pair')inner=`<div class="multi-fields">${field(labels[0]||'Tipo',p+'.'+(labels[2]||'type'))}${field(labels[1]||'Nome',p+'.'+(labels[3]||'name'))}</div>`;
   if(kind==='color')inner=`${field('Cor',p+'.hex','color','color-picker')}${field('Nome da cor',p+'.name')}${field('HEX',p+'.hex','text','compact')}`;
   if(kind==='seat')inner=`<div class="multi-fields three">${field('Câmara',p+'.name')}${field('Assentos',p+'.won','number')}${field('Total',p+'.total','number')}</div>`;
   if(kind==='election')inner=`<div class="multi-fields five">${field('Ano',p+'.year')}${field('Eleição',p+'.election')}${field('Votos',p+'.votes')}${field('Percentual',p+'.percentage')}${field('Assentos',p+'.seats')}</div>`;
   return `<div class="item-card">${inner}<button class="remove-row" type="button" data-remove="${esc(path)}" data-index="${i}" title="Remover entrada" aria-label="Remover entrada ${i+1}">×</button></div>`;
 }).join('');
 const names={text:'linha',pair:'linha',color:'cor',seat:'câmara',election:'resultado'};
 return `<div class="item-list">${cards}</div><button class="btn-add" type="button" data-add="${esc(path)}" data-kind="${kind}">+ Adicionar ${names[kind]}</button>`;
}
const sections = {
 basic:()=>sec('basic',`<div class="field-grid">${field('Nome do partido','basic.name','text','wide')}${field('Nome nativo','basic.native')}${field('Abreviação','basic.abbreviation')}${field('País / Estado','basic.country')}${field('Slogan','basic.slogan')}${field('Fundação','basic.founded')}${field('Dissolução (opcional)','basic.dissolved')}</div><div class="section-divider"></div><div class="subheading">Logotipo / emblema</div>${field('URL do logotipo','logo.src','url','') }<div class="upload-row"><button class="small-btn" type="button" data-action="choose-logo">Selecionar arquivo</button><input id="logoFileInput" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden><button class="small-btn" data-action="remove-logo" type="button">Remover</button></div><div class="mini-preview" id="smallLogo">${imageSafe(model.logo.src)?`<img src="${esc(imageSafe(model.logo.src))}" alt="Prévia do logotipo">`:'Nenhum logotipo selecionado'}</div><p class="hint">PNG, JPG, WebP ou GIF, até 3 MB. Arquivos locais funcionam offline e no PNG.</p><div class="field-grid">${field('Largura do logotipo (px)','logo.size','number')}</div>${field('Ocupar toda a largura','logo.fullWidth','checkbox')}`),
 leadership:()=>sec('leadership',list('leadership','pair',['Cargo / título','Nome','role','name'])),
 history:()=>sec('history',listTitle('Antecessores','history.predecessors','text')+listTitle('Sucessores','history.successors','text')+listTitle('Partidos resultantes de fusão','history.mergers','text')+listTitle('Cisões / originado de','history.splits','text')),
 colors:()=>sec('colors',listTitle('Cores oficiais','colors.official','color')+listTitle('Cores de facto','colors.defacto','color')+`<div class="section-divider"></div>${field('Substituir cor principal do cabeçalho','colors.override','checkbox')}${field('Cor manual do cabeçalho','colors.header','color')}<p class="hint">Por padrão, a primeira cor oficial define automaticamente o cabeçalho.</p>`),
 ideology:()=>sec('ideology',listTitle('Ideologias','ideology.items','text')+`<div class="section-divider"></div>${field('Posição política textual','ideology.position')}${field('Exibir espectro esquerda–direita','ideology.showSpectrum','checkbox')}${field('Marcador do espectro (0 = esquerda; 100 = direita)','ideology.spectrum','range')}${field('Exibir posições social e econômica','ideology.showAxes','checkbox')}<div class="field-grid">${field('Posição social','ideology.social')}${field('Posição econômica / fiscal','ideology.fiscal')}</div>`),
 affiliations:()=>sec('affiliations',list('affiliations','pair',['Âmbito (nacional, internacional…)','Organização','type','name'])),
 wings:()=>sec('wings',list('wings','pair',['Tipo (juventude, feminino…)','Nome','type','name'])),
 other:()=>sec('other',`<div class="field-grid">${field('Sede','other.headquarters','text','wide')}${field('Jornal oficial','other.newspaper')}${field('Think tank','other.thinktank')}${field('Número de membros','other.members')}${field('Ano dos membros','other.membersYear')}${field('Religião (opcional)','other.religion')}${field('Website','other.website','url','wide')}</div>`),
 seats:()=>sec('seats',list('seats','seat')),
 extras:()=>sec('extras',list('extras','pair',['Título','Conteúdo','label','value'])),
 elections:()=>sec('elections',list('elections','election'))
};
function renderEditor(){
 const prev=[...editor.querySelectorAll('details')].filter(e=>e.open).map(e=>e.dataset.section);
 const open=prev.length||!editor.children.length ? (prev.length?prev:['basic','colors','leadership','ideology','seats']) : [];
 editor.innerHTML=ORDER.map(k=>sections[k]()).join('') + `<details class="editor-section" data-section="options"><summary>Exibição e organização</summary><div class="section-body">${field('Mostrar campos vazios','meta.showEmpty','checkbox')}${field('Mostrar cabeçalhos de seções','meta.showHeadings','checkbox')}<p class="hint">Use as setas abaixo para reordenar os grupos de informações na infobox.</p><div id="sectionSort">${model.order.map((k,i)=>`<div class="order-item"><input type="checkbox" data-group-visible="${k}" aria-label="Mostrar ${esc(SECTION_NAMES[k])}" ${model.meta.hiddenGroups.includes(k)?'':'checked'}><span>${esc(SECTION_NAMES[k])}</span><button type="button" data-move="${i}" data-direction="-1" aria-label="Subir ${esc(SECTION_NAMES[k])}" ${i===0?'disabled':''}>↑</button><button type="button" data-move="${i}" data-direction="1" aria-label="Descer ${esc(SECTION_NAMES[k])}" ${i===model.order.length-1?'disabled':''}>↓</button></div>`).join('')}</div></div></details>`;
 for(const d of editor.querySelectorAll('details')) d.open=open.includes(d.dataset.section);
 const biglogo = $('[data-path="logo.fullWidth"]',editor);
 if(biglogo)biglogo.checked=Boolean(model.logo.fullWidth);
}
function listHTML(a){const b=a.map(v=>String(v||'').trim()).filter(Boolean);return b.length?`<ul class="ibox-list">${b.map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`:'';}
function valueHTML(t){return filled(t)?esc(t):'';}
function row(label,content){if(!content&&!model.meta.showEmpty)return '';return `<tr><th class="ibox-label" scope="row">${esc(label)}</th><td class="ibox-value">${content||'<span class="ibox-empty">—</span>'}</td></tr>`;}
function colorItems(arr){return arr.filter(c=>filled(c.name)||filled(c.hex)).map(c=>`<span class="color-token"><span class="color-swatch" style="background:${hex(c.hex)}"></span>${esc(c.name||c.hex)}</span>`).join('');}
function headerColor(){return model.colors.override?hex(model.colors.header):hex(model.colors.official[0]?.hex||'#54595d');}
function inkColor(color){const h=hex(color).slice(1);const c=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2] > .45?'#202122':'#ffffff';}
const sectionGroup={
 basic:()=>row('País',valueHTML(model.basic.country))+row('Sigla',valueHTML(model.basic.abbreviation))+row('Nome nativo',valueHTML(model.basic.native))+row('Lema',valueHTML(model.basic.slogan))+row('Fundação',valueHTML(model.basic.founded))+row('Dissolução',valueHTML(model.basic.dissolved)),
 leadership:()=>model.leadership.map(l=>row(l.role||'Cargo',valueHTML(l.name))).join(''),
 history:()=>row('Precedido por',listHTML(model.history.predecessors))+row('Sucedido por',listHTML(model.history.successors))+row('Fusão de',listHTML(model.history.mergers))+row('Cisão de',listHTML(model.history.splits)),
 colors:()=>row('Cores oficiais',colorItems(model.colors.official))+row('Cores de facto',colorItems(model.colors.defacto)),
 ideology:()=>{const i=model.ideology;let r=row('Ideologia',listHTML(i.items))+row('Posição política',valueHTML(i.position));if(i.showSpectrum){r+=row('Espectro político',`<div class="position-spectrum"><div class="spectrum-marker" style="left:calc(${Math.max(0,Math.min(100,Number(i.spectrum)||0))}% - 2px)"></div></div><div class="spectrum-labels"><span>Esquerda</span><span>Direita</span></div>`);}if(i.showAxes)r+=row('Posição social',valueHTML(i.social))+row('Posição econômica',valueHTML(i.fiscal));return r;},
 affiliations:()=>model.affiliations.map(a=>row(a.type||'Filiação',valueHTML(a.name))).join(''),
 wings:()=>model.wings.map(a=>row(a.type||'Ala',valueHTML(a.name))).join(''),
 other:()=>{const o=model.other;const website=urlSafe(o.website);return row('Sede',valueHTML(o.headquarters))+row('Jornal',valueHTML(o.newspaper))+row('Think tank',valueHTML(o.thinktank))+row('Membros',filled(o.members)?`${esc(o.members)}${filled(o.membersYear)?` <small>(${esc(o.membersYear)})</small>`:''}`:'')+row('Religião',valueHTML(o.religion))+row('Website',website?`<a href="${esc(website)}" target="_blank" rel="noopener noreferrer">${esc(o.website)}</a>`:'');},
 seats:()=>model.seats.map(s=>{const n=Number(s.won),d=Number(s.total);const valid=Number.isFinite(n)&&Number.isFinite(d)&&d>0;const ratio=valid?Math.max(0,Math.min(100,n/d*100)):0;return row(s.name||'Assentos',`${valid||filled(s.won)||filled(s.total)?`<div class="seat-label"><span>${esc(s.won??'0')} / ${esc(s.total??'0')}</span>${valid?`<span>${ratio.toFixed(1).replace('.',',')}%</span>`:''}</div>`:''}${valid?`<div class="seat-bar"><div class="seat-fill" style="width:${ratio}%"></div></div>`:''}`);}).join(''),
 extras:()=>model.extras.map(r=>row(r.label||'Personalizado',valueHTML(r.value))).join(''),
 elections:()=>{const a=model.elections.filter(r=>Object.values(r).some(filled));if(!a.length)return model.meta.showEmpty?row('Resultados eleitorais',''):'';const table=`<table class="election-table"><thead><tr><th>Ano</th><th>Eleição</th><th>Votos</th><th>%</th><th>Assentos</th></tr></thead><tbody>${a.map(r=>`<tr>${['year','election','votes','percentage','seats'].map(k=>`<td>${esc(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;return `<tr><td colspan="2" style="padding:0"><div class="ibox-section">Resultados eleitorais</div><div style="padding:6px">${table}</div></td></tr>`;}
};
function renderPreview(){
 const color=headerColor(),name=model.basic.name||'Nome do partido';
 const src=imageSafe(model.logo.src);
 const img=src?`<tr><td colspan="2" class="ibox-logo-cell"><img class="ibox-logo" alt="Logotipo de ${esc(name)}" src="${esc(src)}" style="width:${model.logo.fullWidth?'100%':`${Math.max(30,Math.min(310,Number(model.logo.size)||150))}px`}"></td></tr>`:'';
 const sections=model.order.map(k=>{if(model.meta.hiddenGroups.includes(k))return '';const content=sectionGroup[k]?.()||'';return content?`${model.meta.showHeadings&&k!=='elections'?`<tr><th colspan="2" class="ibox-section">${esc(SECTION_NAMES[k])}</th></tr>`:''}${content}`:'';}).join('');
 mount.innerHTML=`<table class="wiki-infobox" id="wikiInfobox" style="--party-color:${color};--party-ink:${inkColor(color)}" aria-label="Infobox do partido ${esc(name)}"><tbody><tr><th class="ibox-title" colspan="2">${esc(name)}${filled(model.basic.abbreviation)?`<div class="ibox-subtitle">${esc(model.basic.abbreviation)}</div>`:''}</th></tr>${img}${sections}</tbody></table>`;
}
function stats(){const d=Date.now();$('#saveStatus').textContent='Alterações salvas localmente';clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(model));}catch{ $('#saveStatus').textContent='Armazenamento local indisponível';}},280);}
function historyPush(key=''){const now=Date.now();if(key!==lastEdit.key||now-lastEdit.time>650){undo.push(clone(model));if(undo.length>60)undo.shift();redo=[];}lastEdit={key,time:now};refreshControls();}
function refreshControls(){$('#undoBtn').disabled=!undo.length;$('#redoBtn').disabled=!redo.length;}
function updated(key='',redrawEditor=false){renderPreview();if(redrawEditor)renderEditor();stats();refreshControls();}
const toast=(msg)=>{const t=$('#toast');t.textContent=msg;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),4500);};
const blankItem = kind => ({text:'',pair:{type:'',name:''},color:{name:'',hex:'#54595d'},seat:{name:'',won:0,total:100},election:{year:'',election:'',votes:'',percentage:'',seats:''}})[kind];
function handleField(el){const path=el.dataset.path;if(!path)return;
 historyPush(path);
 const value=el.type==='checkbox'?el.checked:el.type==='number'||el.type==='range'?Number(el.value)||0:el.value;
 set(path,value);
 if(path==='logo.src'){const mini=$('#smallLogo');if(mini)mini.innerHTML=imageSafe(value)?`<img src="${esc(imageSafe(value))}" alt="Prévia do logotipo">`:'Nenhum logotipo selecionado';}
 if(path.endsWith('.hex')){const card=el.closest('.item-card');if(card){card.querySelectorAll('input[data-path="'+path+'"]').forEach(other=>{if(other!==el&&(/^#[0-9a-f]{6}$/i.test(el.value)||other.type!=='color'))other.value=el.value;});}}
 updated(path);
}
editor.addEventListener('input',e=>{const el=e.target;if(el.dataset.path){if(el.type==='color' || el.type==='range' || el.type==='text'||el.type==='url'||el.type==='number'||el.tagName==='TEXTAREA')handleField(el);}});
editor.addEventListener('change',async e=>{
 const el=e.target;
 if(el.id==='logoFileInput'){
  const f=el.files?.[0];if(!f)return;
  if(!['image/png','image/jpeg','image/webp','image/gif'].includes(f.type)){toast('Formato não permitido. Use PNG, JPG, WebP ou GIF.');return;}
  if(f.size>3*1024*1024){toast('Imagem muito grande. Limite de 3 MB.');return;}
  const r=new FileReader();r.onload=()=>{historyPush('logo.src');model.logo.src=String(r.result);updated('logo.src',true);toast('Logotipo local carregado.');};r.onerror=()=>toast('Não foi possível ler a imagem.');r.readAsDataURL(f);return;
 }
 if(el.dataset.groupVisible){historyPush('visible:'+el.dataset.groupVisible);model.meta.hiddenGroups=el.checked?model.meta.hiddenGroups.filter(k=>k!==el.dataset.groupVisible):[...model.meta.hiddenGroups,el.dataset.groupVisible];updated();return;}
 if(el.dataset.path&&el.type==='checkbox'){handleField(el);}
 if(el.dataset.path&&el.type==='color' && el.value) { /* processed on input */ }
});
editor.addEventListener('click',e=>{
 if(e.target.closest('[data-action="choose-logo"]')){ $('#logoFileInput').click();return; }
 const add=e.target.closest('[data-add]');if(add){const path=add.dataset.add;historyPush('add:'+path);get(path).push(clone(path==='leadership'?{role:'',name:''}:path==='extras'?{label:'',value:''}:blankItem(add.dataset.kind)));updated('',true);return;}
 const del=e.target.closest('[data-remove]');if(del){historyPush('del:'+del.dataset.remove);get(del.dataset.remove).splice(Number(del.dataset.index),1);updated('',true);return;}
 const move=e.target.closest('[data-move]');if(move){const i=Number(move.dataset.move),next=i+Number(move.dataset.direction);if(next<0||next>=model.order.length)return;historyPush('order');[model.order[i],model.order[next]]=[model.order[next],model.order[i]];updated('',true);return;}
 if(e.target.closest('[data-action="remove-logo"]')){historyPush('remove-logo');model.logo.src='';updated('',true);}
});
function restore(next){model=normalise(next);lastEdit={key:'',time:0};renderEditor();updated();}
$('#undoBtn').addEventListener('click',()=>{if(!undo.length)return;redo.push(clone(model));restore(undo.pop());});
$('#redoBtn').addEventListener('click',()=>{if(!redo.length)return;undo.push(clone(model));restore(redo.pop());});
function switchPreset(which){historyPush('preset');restore((presets[which]||presets.aurora)());toast('Modelo carregado.');}
$('#presetSelect').addEventListener('change',e=>{if(confirm('Substituir os dados atuais pelo modelo selecionado?'))switchPreset(e.target.value);else e.target.value='';});
$('#clearBtn').addEventListener('click',()=>{if(!confirm('Limpar todos os campos do projeto?'))return;historyPush('clear');restore(fresh());$('#presetSelect').value='empty';toast('Campos limpos.');});
function normalise(input){if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('JSON inválido');const d=fresh();const overlay=(dst,src)=>{for(const k of Object.keys(dst)){if(src?.[k]===undefined)continue;if(Array.isArray(dst[k]))dst[k]=Array.isArray(src[k])?src[k].slice(0,150):dst[k];else if(dst[k]&&typeof dst[k]==='object'&&!Array.isArray(dst[k]))overlay(dst[k],src[k]);else dst[k]=(typeof src[k]===typeof dst[k])?src[k]:dst[k];}};overlay(d,input);
 for(const k of ['leadership','affiliations','wings','seats','extras','elections'])d[k]=d[k].filter(v=>v&&typeof v==='object'&&!Array.isArray(v));
 for(const k of ['predecessors','successors','mergers','splits'])d.history[k]=d.history[k].filter(v=>typeof v==='string');
 d.ideology.items=d.ideology.items.filter(v=>typeof v==='string');
 for(const k of ['official','defacto'])d.colors[k]=d.colors[k].filter(v=>v&&typeof v==='object');
 d.meta.hiddenGroups=d.meta.hiddenGroups.filter(k=>ORDER.includes(k));d.logo.src=imageSafe(d.logo.src);d.order=[...new Set((Array.isArray(d.order)?d.order:[]).filter(k=>ORDER.includes(k)))];d.order.push(...ORDER.filter(k=>!d.order.includes(k)));
 return d;
}
function downloadFile(content,name,type){const blob=content instanceof Blob?content:new Blob([content],{type});const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
const slug=()=>String(model.basic.name||'partido').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'partido';
$('#jsonExportBtn').addEventListener('click',()=>{downloadFile(JSON.stringify(model,null,2),`${slug()}.partybox.json`,'application/json;charset=utf-8');toast('JSON exportado.');});
$('#jsonImportBtn').addEventListener('click',()=>$('#jsonFileInput').click());
$('#jsonFileInput').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>5*1024*1024)throw Error('Arquivo acima de 5 MB');const imported=normalise(JSON.parse(await f.text()));historyPush('import');restore(imported);toast('Projeto importado.');}catch(err){toast('Erro ao importar: '+err.message);}finally{e.target.value='';}});
async function clipboard(value){if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(value);return true;}catch{}}const t=document.createElement('textarea');t.value=value;document.body.appendChild(t);t.select();let ok=false;try{ok=document.execCommand('copy');}catch{}t.remove();return ok;}
/* Copia os estilos computados de cada elemento: HTML independente da CSS do editor. */
function styledClone(root){const cl=root.cloneNode(true);const walk=(original,copy)=>{
  const css=getComputedStyle(original);let s='';for(let i=0;i<css.length;i++){const prop=css[i];if(prop.startsWith('animation')||prop.startsWith('transition'))continue;s+=`${prop}:${css.getPropertyValue(prop)};`;}
  copy.setAttribute('style',s);for(let i=0;i<original.children.length;i++)walk(original.children[i],copy.children[i]);
 };walk(root,cl);cl.setAttribute('xmlns','http://www.w3.org/1999/xhtml');return cl;}
$('#htmlBtn').addEventListener('click',async()=>{const cl=styledClone($('#wikiInfobox'));cl.removeAttribute('id');const html=cl.outerHTML;const ok=await clipboard(html);toast(ok?'HTML independente copiado!':'Não foi possível acessar a área de transferência.');});
function b64encode(bytes){let b='';for(const x of bytes)b+=String.fromCharCode(x);return btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function b64decode(str){const s=str.replace(/-/g,'+').replace(/_/g,'/');const raw=atob(s);return Uint8Array.from(raw,c=>c.charCodeAt(0));}
async function shareCode(data){const bytes=new TextEncoder().encode(JSON.stringify(data));if(typeof CompressionStream==='function'){
 const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));const buff=await new Response(stream).arrayBuffer();return 'g'+b64encode(new Uint8Array(buff));
 }return 'j'+b64encode(bytes);
}
async function unshareCode(raw){const type=raw.slice(0,1);const bytes=b64decode(raw.slice(1));if(type==='g'){
 if(typeof DecompressionStream!=='function')throw Error('Seu navegador não suporta links compactados');
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));return JSON.parse(new TextDecoder().decode(await new Response(stream).arrayBuffer()));
 }if(type==='j')return JSON.parse(new TextDecoder().decode(bytes));throw Error('Link desconhecido');}
$('#shareBtn').addEventListener('click',async()=>{try{const state=clone(model);let omit=false;if(state.logo.src.startsWith('data:')&&state.logo.src.length>12000){state.logo.src='';omit=true;}const encoded=await shareCode(state);if(encoded.length>16000){toast('Projeto grande demais para um link. Exporte o JSON, especialmente com logotipos.');return;}const u=new URL(location.href);u.hash='p='+encoded;const ok=await clipboard(u.href);if(ok)history.replaceState(null,'',u.hash);toast(ok?`Link copiado!${omit?' A imagem local foi omitida por tamanho.':''}`:'Copie a URL exibida na barra de endereços.');}catch(e){toast('Falha ao gerar link: '+e.message);}});
/* PNG: a imagem final é produzida do próprio DOM renderizado, sem CDN. */
function dataURI(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});}
async function inlineImages(node){for(const image of node.querySelectorAll('img')){
 const source=image.getAttribute('src')||'';if(source.startsWith('data:'))continue;
 if(!urlSafe(source))continue;
 try{const response=await fetch(source,{mode:'cors'});if(!response.ok)throw Error(`HTTP ${response.status}`);const blob=await response.blob();if(!blob.type.startsWith('image/'))throw Error('Resposta não é imagem');image.setAttribute('src',await dataURI(blob));}
 catch{throw Error('O servidor do logotipo bloqueia a exportação (CORS). Envie a imagem pelo botão “Selecionar arquivo” e tente novamente.');}
 }}
function loadImg(source){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Seu navegador não conseguiu rasterizar a infobox'));i.src=source;});}
/* Rasterizador de reserva: redesenha diretamente os elementos medidos pelo
 * navegador. Não utiliza SVG foreignObject, evitando canvas contaminado.
 * As caixas, textos e posições são calculados a partir do DOM real da infobox. */
async function canvasFallback(root, cloned, w, h, scale=3){
 const canvas=document.createElement('canvas');canvas.width=w*scale;canvas.height=h*scale;
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas indisponível');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.scale(scale,scale);const origin=root.getBoundingClientRect();ctx.translate(-origin.left,-origin.top);
 const imgs=[...cloned.querySelectorAll('img')];const sources=[];
 for(const el of imgs){const src=el.getAttribute('src');sources.push(src?await loadImg(src):null);}
 let index=0;
 function colorVisible(s){return s&&s!=='transparent'&&s!=='rgba(0, 0, 0, 0)'&&s!=='#00000000';}
 function paintElement(node){
  if(node.nodeType===Node.TEXT_NODE){paintText(node);return;}
  if(node.nodeType!==Node.ELEMENT_NODE)return;
  const css=getComputedStyle(node);if(css.display==='none'||css.visibility==='hidden')return;
  const r=node.getBoundingClientRect();
  if(r.width&&r.height){
   if(colorVisible(css.backgroundColor)){
    ctx.fillStyle=css.backgroundColor;ctx.fillRect(r.left,r.top,r.width,r.height);
   }
   if(node.classList.contains('position-spectrum')){
    const gradient=ctx.createLinearGradient(r.left,0,r.right,0);gradient.addColorStop(0,'#ad3838');gradient.addColorStop(.5,'#ffffff');gradient.addColorStop(1,'#326fbb');ctx.fillStyle=gradient;ctx.fillRect(r.left,r.top,r.width,r.height);
   }
   const borders=[['Top','top'],['Right','right'],['Bottom','bottom'],['Left','left']];
   for(const [key,side] of borders){
    const thickness=parseFloat(css['border'+key+'Width'])||0;
    const borderColor=css['border'+key+'Color'];
    if(thickness>0&&css['border'+key+'Style']!=='none'&&colorVisible(borderColor)){
     ctx.fillStyle=borderColor;
     if(side==='top')ctx.fillRect(r.left,r.top,r.width,thickness);
     else if(side==='bottom')ctx.fillRect(r.left,r.bottom-thickness,r.width,thickness);
     else if(side==='left')ctx.fillRect(r.left,r.top,thickness,r.height);
     else ctx.fillRect(r.right-thickness,r.top,thickness,r.height);
    }
   }
  }
  if(node.tagName==='IMG'){
   const im=sources[index++];if(im&&r.width&&r.height){
    const ratio=Math.min(r.width/im.naturalWidth,r.height/im.naturalHeight);
    const dw=im.naturalWidth*ratio,dh=im.naturalHeight*ratio;
    ctx.drawImage(im,r.left+(r.width-dw)/2,r.top+(r.height-dh)/2,dw,dh);
   }
  }
  if(node.tagName==='LI'&&css.listStyleType==='disc'){
   const font=parseFloat(css.fontSize)||12;
   ctx.fillStyle=css.color;ctx.beginPath();ctx.arc(r.left-7,r.top+font*.72,1.8,0,Math.PI*2);ctx.fill();
  }
  for(const child of node.childNodes)paintElement(child);
 }
 function paintText(node){
  const text=node.textContent;if(!text||!text.trim())return;
  const parent=node.parentElement;if(!parent)return;
  const css=getComputedStyle(parent);
  if(css.visibility==='hidden'||css.display==='none')return;
  const size=parseFloat(css.fontSize)||12.5;
  const fontFamily=css.fontFamily;
  ctx.font=`${css.fontStyle} ${css.fontWeight} ${size}px ${fontFamily}`;
  ctx.fillStyle=css.color||'#202122';ctx.textBaseline='alphabetic';
  const range=document.createRange();const re=/\S+/g;let match;
  while((match=re.exec(text))!==null){
   const left=match.index,right=left+match[0].length;
   range.setStart(node,left);range.setEnd(node,right);
   const boxes=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
   if(!boxes.length)continue;
   // A caixa de texto do Range segue as métricas da fonte, independentemente do padding.
   const r=boxes[0];
   const textMetric=ctx.measureText(match[0]);
   const baseline=r.bottom-(r.height-size)*.5-size*.19;
   // Textos muito longos quebrados pelo navegador são redesenhados em fragmentos.
   if(boxes.length===1){ctx.fillText(match[0],r.left,baseline);}
   else{for(let n=left;n<right;n++){
     range.setStart(node,n);range.setEnd(node,n+1);
     const rr=range.getBoundingClientRect();if(rr.width)ctx.fillText(text[n],rr.left,rr.bottom-(rr.height-size)*.5-size*.19);
   }}
  }
  range.detach?.();
 }
 paintElement(root);
 return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Falha ao gerar PNG')),'image/png'));
}
async function pngFromDOM(){const element=$('#wikiInfobox');if(!element)throw Error('Infobox indisponível');await document.fonts?.ready;
 const box=element.getBoundingClientRect();const w=Math.ceil(box.width),h=Math.ceil(box.height);if(w<1||h<1||h>16000)throw Error('Dimensões inválidas para exportação');
 const cl=styledClone(element);await inlineImages(cl);
 const serializer=new XMLSerializer();const content=serializer.serializeToString(cl);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><foreignObject x="0" y="0" width="100%" height="100%">${content}</foreignObject></svg>`;
 const objectURL=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));let im;
 try{im=await loadImg(objectURL);}finally{URL.revokeObjectURL(objectURL);}
 const scale=3;const can=document.createElement('canvas');can.width=w*scale;can.height=h*scale;const c=can.getContext('2d',{alpha:false});if(!c)throw Error('Canvas não suportado');c.fillStyle='#fff';c.fillRect(0,0,can.width,can.height);c.scale(scale,scale);c.drawImage(im,0,0,w,h);
 try{const blob=await new Promise((resolve,reject)=>{try{can.toBlob(blob=>blob?resolve(blob):reject(Error('PNG vazio')),'image/png',1);}catch(e){reject(e);}});return blob;}catch(err){console.info('Ativando captura Canvas direta:',err.message);return await canvasFallback(element,cl,w,h,scale);}
}
$('#pngBtn').addEventListener('click',async()=>{const btn=$('#pngBtn');btn.disabled=true;const t=btn.textContent;btn.textContent='Gerando PNG…';try{const blob=await pngFromDOM();downloadFile(blob,`${slug()}-infobox-3x.png`,'image/png');toast('PNG em resolução 3× exportado!');}catch(e){console.error(e);toast('Exportação: '+e.message);}finally{btn.disabled=false;btn.textContent=t;}});
window.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const el=document.activeElement;const editing=el&&/INPUT|TEXTAREA/.test(el.tagName);if(e.key.toLowerCase()==='z'&&!e.shiftKey&&!editing){e.preventDefault();$('#undoBtn').click();}if((e.key.toLowerCase()==='y'||(e.key.toLowerCase()==='z'&&e.shiftKey))&&!editing){e.preventDefault();$('#redoBtn').click();}});
async function boot(){let initial=null;try{const h=location.hash.match(/(?:^#|&)p=([^&]+)/);if(h)initial=normalise(await unshareCode(h[1]));}catch(e){toast('Link não pôde ser carregado: '+e.message);}
 if(!initial){try{const saved=localStorage.getItem(KEY);if(saved)initial=normalise(JSON.parse(saved));}catch{}}
 model=initial||presets.aurora();renderEditor();renderPreview();refreshControls();}
boot();
})();
