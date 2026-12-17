"use strict";
const $ = id => document.getElementById(id);
const node = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
const normal = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const format = s => [s.slice(0,4),s.slice(4,6),s.slice(6)].filter(Boolean).join(".");
const law = "https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.pdf";
const roman = "0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV".split(" ");
function theme(dark) {
  document.documentElement.classList.toggle("dark",dark);
  $("theme").textContent = dark ? "☀ Modo claro" : "☾ Modo escuro";
}
try { theme(localStorage.getItem("raiox-theme")==="dark"); } catch { theme(false); }
$("theme").onclick = () => {
  const dark = !document.documentElement.classList.contains("dark");
  theme(dark);
  try { localStorage.setItem("raiox-theme",dark?"dark":"light"); } catch {}
};
const today = new Date().toLocaleDateString("sv-SE",{timeZone:"America/Sao_Paulo"});
const active = classes.filter(c => (!c.end || c.end>=today) && (!c.start || c.start<=today));
for (const c of active) {
  c.text = normal([c.title,c.description,c.group,c.code,c.cst].join(" "));
  if (![...$("filter").options].some(o=>o.value===c.cst))
    $("filter").add(new Option(c.cst+" • "+c.group,c.cst));
}
const products = Object.keys(nomenclature).filter(k=>k.length===8).sort().map(code=>{
  const path = [...new Set([4,5,6,7,8].map(n=>nomenclature[code.slice(0,n)]).filter(Boolean))].join(" › ");
  return {code,path,text:normal(path)};
});
const byCode = new Map(products.map(p=>[p.code,p]));
const excluded = {
  1:["02074300","02075300","03021","03023","03025100","03025200","03025300","03029","03031","03034","03036300","03036400","03036500","03039"],
  7:["0711","0812","08140000","030611","03061500","03063100","03063400","03063910"],
  15:["07095"]
};
function references(code) {
  const refs = new Map();
  for (const [annex, entries] of Object.entries(annexes)) {
    if (excluded[annex]?.some(k=>code.startsWith(k))) continue;
    for (let n=8;n>=2;n--) {
      const prefix=code.slice(0,n);
      if (!entries[prefix]) continue;
      if (annex==="7" && n===2 && (refs.has("1") || Object.keys(annexes[15]).some(k=>code.startsWith(k)))) break;
      refs.set(annex,{prefix,page:entries[prefix]});
      break;
    }
  }
  return refs;
}
// Um capítulo inteiro é uma pista de pesquisa, sem vínculo individual.
const byAnnex = new Map();
const byClass = new Map();
for (const c of active) {
  if (!annexes[c.annex]) continue;
  if (!byAnnex.has(c.annex)) byAnnex.set(c.annex,[]);
  byAnnex.get(c.annex).push(c);
  byClass.set(c.code,[]);
}
// Hipóteses condicionadas à natureza ou destinação da mercadoria.
const rules = [
  [/^(4901|4902|4903|4801)/,["410008"],"Livros, jornais, periódicos ou papel destinado à impressão dessas publicações."],
  [/^300[34]/,["200032","200009","200010"],"Verifique registro, finalidade, adquirente e requisitos dos arts. 133 e 146."],
  [/^300241/,["200053"],"Confirme o registro da vacina na Anvisa."],
  [/^961900/,["200013"],"Apenas os produtos de saúde menstrual previstos no art. 147."],
  [/^(27101259|27101921|27101911|27111210|27111300|38260000)/,["620001","620002","620006"],"Confirme o combustível e a etapa da cadeia sujeita à tributação monofásica."]
];
const classIndex = new Map(active.map(c=>[c.code,c]));
function associate(product,code,ref) {
  const c=classIndex.get(code);
  if (!c || product.links.some(item=>item.c.code===code)) return;
  product.links.push({c,ref});
  if (!byClass.has(code)) byClass.set(code,[]);
  byClass.get(code).push(product);
}
for (const product of products) {
  product.links=[];
  product.chapters=[];
  for (const [annex,ref] of references(product.code)) {
    for (const c of byAnnex.get(annex) || []) {
      if (ref.prefix.length===2) {
        product.chapters.push({c,ref});
        continue;
      }
      associate(product,c.code,ref);
    }
  }
  product.links.sort((a,b)=>b.ref.prefix.length-a.ref.prefix.length);
  for (const [pattern,codes,condition] of rules) {
    if (pattern.test(product.code)) for (const code of codes) associate(product,code,{condition});
  }
  associate(product,"000001",{general:true});
}
function productList(hits,title,open=false,reverse=false) {
  const box=node("details",null,"products");
  box.open=open;
  box.append(node("summary",title+" ("+hits.length+")"));
  let offset=0;
  const next=node("button","Mais mercadorias");
  function load() {
    next.remove();
    for (const p of hits.slice(offset,offset+6)) {
      const btn=node("button");
      btn.append(node("strong",format(p.code)),node("span",p.path));
      if (!reverse) {
        const labels=p.links.filter(item=>!item.ref.general).map(({c})=>c.code);
        btn.append(node("b",labels.length?"cClassTrib possível • "+labels.join(", "):"Regra geral condicional • 000001"));
      }
      btn.onclick=()=>choose(format(p.code));
      box.append(btn);
    }
    offset+=6;
    if (offset<hits.length) box.append(next);
  }
  next.onclick=load;
  load();
  return box;
}
function link(text,url) {
  const a=node("a",text);
  a.href=url;
  a.target="_blank";
  a.rel="noopener noreferrer";
  return a;
}
function card(c) {
  const article=node("article"), meta=node("div",null,"meta");
  article.id="class-"+c.code;
  const copy=node("button","Copiar código","copy");
  copy.onclick=async()=>{
    try { await navigator.clipboard.writeText(c.code); copy.textContent="Copiado ✓"; }
    catch { window.prompt("Copie o cClassTrib",c.code); }
    setTimeout(()=>copy.textContent="Copiar código",1600);
  };
  meta.append(node("strong",c.code,"code"),node("span","CST "+c.cst+" • "+c.group),copy);
  article.append(meta,node("h2",c.title));

  const details=node("details");
  details.append(node("summary","Condições e base legal"),node("p",c.description));
  if (c.ibs!=null && c.cbs!=null) details.append(node("p","Redução de alíquota • IBS "+c.ibs+"% • CBS "+c.cbs+"%"));
  if (c.link?.startsWith("https://")) details.append(link("Consultar legislação ↗",c.link));
  article.append(details);
  const related=byClass.get(c.code);
  if (related?.length) article.append(productList(related,"NCMs relacionados",false,true));
  return article;
}
function choose(value) {
  $("filter").value="";
  $("q").value=value;
  search();
  $("q").focus();
}
function ncmTable(product,rows) {
  const table=node("table");
  const heads=["NCM","Descrição","CST","cClassTrib","Tipo","Descrição cClassTrib","Red. IBS","Red. CBS","Base legal"];
  const head=table.createTHead().insertRow();
  for (const label of heads) head.append(node("th",label));
  const body=table.createTBody();
  const pct=value=>value==null?"—":Number(value).toLocaleString("pt-BR",{minimumFractionDigits:2})+"%";
  for (const c of rows) {
    const {ref}=product.links.find(item=>item.c.code===c.code);
    const row=body.insertRow();
    const type=ref.general?"Regra geral":ref.condition?"Hipótese legal":ref.prefix.length===8?"NCM no anexo":"Grupo de NCM";
    const cells=[product.code,nomenclature[product.code],c.cst,c.code,type,c.description,pct(c.ibs),pct(c.cbs),""];
    const copy=node("button",c.code,"copy");
    copy.title="Copiar cClassTrib "+c.code;
    copy.onclick=async()=>{
      try {await navigator.clipboard.writeText(c.code);copy.textContent="Copiado";setTimeout(()=>copy.textContent=c.code,1400);}
      catch {window.prompt("Copie o cClassTrib",c.code);}
    };
    cells.forEach((text,i)=>{
      const cell=row.insertCell();
      cell.dataset.label=heads[i];
      const content=node("div",text);
      cell.append(content);
      if (i===3) content.replaceChildren(copy);
      if (i===5 && ref.condition) content.append(node("p",ref.condition));
      if (i===8) {
        if (ref.page) content.append(link("Anexo "+roman[c.annex]+" ↗",law+"#page="+ref.page));
        if (c.link?.startsWith("https://")) content.append(link("Lei ↗",c.link));
      }
    });
  }
  $("list").append(table);
}
function search() {
  const info=$("info"),list=$("list"),q=normal($("q").value);
  info.replaceChildren();
  list.replaceChildren();
  const numeric=/^[\d.\s-]+$/.test(q) && /\d/.test(q);
  const digits=q.replace(/\D/g,"");
  const tokens=q.split(/\s+/);
  const match=s=>tokens.every(t=>s.includes(t));
  let rows=active;
  const selected=numeric ? byCode.get(digits) : null;
  if (numeric && digits.length>=8) {
    const product=byCode.get(digits);
    if (product) {
      rows=product.links.map(({c})=>c);
      info.append(node("strong","NCM "+format(digits)),node("p",product.path));
      info.append(node("p",rows.length===1 ?
        "A base não identificou uma regra específica para este NCM. Isso não confirma tributação integral." :
        "Confira a descrição e as condições de cada hipótese. O NCM sozinho não define a tributação."));
      info.append(node("p","CST 000 / cClassTrib 000001 só se aplica se a operação for integralmente tributada. Os percentuais indicam reduções de alíquota. Confirme o enquadramento com seu contador."));
      if (product.chapters.length) {
        const broad=node("details");
        broad.append(node("summary","Referências gerais ao capítulo "+digits.slice(0,2)));
        broad.append(node("p","Essas regras abrangem apenas parte do capítulo. Confira as condições no anexo."));
        for (const {c,ref} of product.chapters) {
          const line=node("p",c.title+" ");
          line.append(link("Anexo "+roman[c.annex]+" ↗",law+"#page="+ref.page));
          broad.append(line);
        }
        info.append(broad);
      }
    } else {
      rows=[];
      info.append(node("strong","NCM não encontrado. Confira os oito dígitos."));
    }
  } else if (q) {
    rows=active.filter(c=>numeric ? digits && c.code.startsWith(digits) : match(c.text));
    if ((numeric && digits.length>=2) || (!numeric && q.length>=3)) {
      const hits=products.filter(p=>(numeric?p.code.startsWith(digits):match(p.text)) &&
        (!$("filter").value || p.links.some(({c})=>c.cst===$("filter").value)));
      if (hits.length) {
        const box=productList(hits,"Mercadorias e cClassTrib",!rows.length || !numeric);
        box.id="products";
        info.append(box);
      }
    }
  }
  info.hidden=!info.childElementCount;
  const filter=$("filter").value;
  if (filter) rows=rows.filter(c=>c.cst===filter);
  $("count").textContent=rows.length+(rows.length===1?" classificação":" classificações")+(selected?" para verificar":"");
  if (!rows.length && $("products") && !filter) $("count").textContent="Escolha uma mercadoria acima para conferir os anexos.";
  if (!rows.length && (info.hidden || filter)) list.append(node("p",filter?"Tente outro CST ou remova o filtro.":"Nenhum resultado. Confira o código ou tente outro termo."));
  let offset=0;
  if (selected) {
    $("more").hidden=true;
    if (rows.length) ncmTable(selected,rows);
    return;
  }
  function more() {
    for (const c of rows.slice(offset,offset+12)) list.append(card(c));
    offset+=12;
    $("more").hidden=offset>=rows.length;
  }
  $("more").onclick=more;
  more();
}
$("q").oninput=search;
$("filter").onchange=search;
$("clear").onclick=()=>choose("");
document.querySelectorAll(".tools button").forEach(b=>b.onclick=()=>choose(b.textContent));
search();
