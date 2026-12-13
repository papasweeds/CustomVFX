/* Shared bits of the library tabs (effects, sounds, references).
   cvfxTray(key): panels minimised with their "–" button leave the page and wait as chips in a tray at the bottom of the tab;
   a click on a chip puts the panel back. Which panels are in the tray is kept per tab in localStorage "cvfx.tray.<key>".
   cvfxRename(node,value,save): turns a name on the page into a text field in place; Enter or leaving the field saves, Esc cancels. */
(function(){
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  const L=()=>{try{return JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang||"ru"}catch(e){return"ru"}};
  const TR={en:{"Свёрнуто":"Minimised","Вернуть":"Restore","Свернуть в трей":"Minimise to the tray","Переименовать":"Rename","Открыть":"Open"},uk:{"Свёрнуто":"Згорнуто","Вернуть":"Повернути","Свернуть в трей":"Згорнути в трей","Переименовать":"Перейменувати","Открыть":"Відкрити"}};
  const t=s=>{const d=TR[L()];return d&&d[s]||s};
  window.cvfxT=t;
  window.cvfxTray=function(key){
    const K="cvfx.tray."+key;let S=[];
    try{const v=JSON.parse(localStorage.getItem(K)||"[]");if(Array.isArray(v))S=v.filter(x=>typeof x==="string")}catch(e){}
    const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
    addEventListener("storage",e=>{if(e.key!==K)return;try{const v=JSON.parse(e.newValue||"[]");if(Array.isArray(v))S=v.filter(x=>typeof x==="string")}catch(x){}});
    return{
      has:id=>S.includes(id),
      min(id){if(!S.includes(id)){S.push(id);save()}},
      restore(id){S=S.filter(x=>x!==id);save()},
      /* chips: [{id,name,ico,n,go,drop}] in the order they should show; go() runs on a click, drop(node) may make the chip a drop target.
         label: the words in front of the chips. Returns the tray, or null when there is nothing to show. */
      bar(chips,label){if(!chips.length)return null;const tr=el("div","tr-tray");tr.setAttribute("role","toolbar");tr.setAttribute("aria-label",label||t("Свёрнуто"));
        tr.appendChild(el("span","tr-l",label||t("Свёрнуто")));
        chips.forEach(c=>{const b=el("button","tr-chip");b.type="button";b.title=(c.title||t("Вернуть"))+": "+c.name;if(c.ico)b.innerHTML=c.ico;b.append(el("span",null,c.name));if(c.n!=null)b.append(el("i",null,c.n));b.onclick=c.go;if(c.drop)c.drop(b);tr.appendChild(b)});
        return tr},
      icon:"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M5 14.5h10'/></svg>",
      title:()=>t("Свернуть в трей")};
  };
  window.cvfxRename=function(node,value,save){if(!node||node.querySelector("input"))return;const keep=node.textContent,i=el("input","rn-in");i.value=value;i.maxLength=120;i.setAttribute("aria-label",t("Переименовать"));
    let done=false;const end=ok=>{if(done)return;done=true;const v=i.value.trim();i.remove();node.textContent=ok&&v&&v!==value?v:keep;if(ok&&v&&v!==value)save(v)};
    const was=document.activeElement,back=()=>{const h=node.closest("[tabindex]")||(was&&was!==document.body&&was.isConnected?was:null);if(h&&document.body.contains(h))h.focus({preventScroll:true})};
    i.onkeydown=e=>{e.stopPropagation();if(e.isComposing||e.keyCode===229)return;if(e.key==="Enter"){e.preventDefault();end(true);back()}else if(e.key==="Escape"){e.preventDefault();end(false);back()}};i.onblur=()=>{if(document.hasFocus())end(true)};
    ["click","pointerdown","dblclick","dragstart"].forEach(ev=>i.addEventListener(ev,e=>e.stopPropagation()));
    node.textContent="";node.appendChild(i);i.focus();i.select()};
})();
