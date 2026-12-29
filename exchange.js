"use strict";
// A section only exchanges a small allowlist of text fields. No binary payloads,
// external previews, browser preferences, notes, directory handles or source files.
window.cvfxUI=(()=>{
  const labels={
    grid:["Общий список","All together","Загальний список"],
    alpha:["По названию","By name","За назвою"],
    sections:["По разделам","Sections","За розділами"],
    hidden:["Скрытые","Hidden","Приховані"],
    hide:["Скрыть","Hide","Приховати"],
    restore:["Вернуть","Restore","Повернути"],
    view:["Вид библиотеки","Library view","Вигляд бібліотеки"],
    results:["Найдено","Results","Знайдено"],
    names:["Название","Title","Назва"],cats:["Раздел","Section","Розділ"],
    move:["Перенос","Move","Переміщення"],add:["Новый слот","New slot","Новий слот"],
    style:["Стиль","Style","Стиль"],provider:["Студия","Studio","Студія"],dev:["Сайт","Website","Сайт"],
    access:["Доступ","Access","Доступ"],countries:["Страны","Countries","Країни"],
    retry:["Повторить","Retry","Повторити"],
    clear:["Сбросить фильтры","Reset filters","Скинути фільтри"],
    more:["Ещё","More","Ще"],
    local:["Только в этом браузере","Only in this browser","Лише в цьому браузері"],
    session:["До перезагрузки","Until reload","До перезавантаження"],
    share:["Обмен","Exchange","Обмін"],
    title:["Изменения в этом браузере","Changes in this browser","Зміни в цьому браузері"],
    about:["Передайте JSON коллеге вручную. Импорт меняет только этот браузер. Файлы, заметки и избранное остаются у вас.",
      "Share the JSON manually. Import affects only this browser. Files, notes and favourites stay private.",
      "Передайте JSON колезі вручну. Імпорт змінює лише цей браузер. Файли, нотатки й обране залишаються у вас."],
    refs:["Ссылки, студии, стили и доступ","Links, studios, styles and access","Посилання, студії, стилі й доступ"],
    layout:["Названия и перемещения","Names and category moves","Назви та переміщення"],
    download:["Скачать изменения","Download changes","Завантажити зміни"],
    load:["Открыть JSON","Open JSON","Відкрити JSON"],
    apply:["Применить","Apply","Застосувати"],
    empty:["Нет изменений для передачи","No changes to share","Немає змін для передачі"],
    skip:["Пропущены дубли и конфликты","Duplicates and conflicts skipped","Пропущено дублікати й конфлікти"],
    invalid:["Проверьте раздел и формат файла. Данные не изменены.","Check the section and file format. Nothing changed.","Перевірте розділ і формат файлу. Дані не змінено."],
    failed:["Не удалось сохранить изменения","Could not save changes","Не вдалося зберегти зміни"],
    close:["Закрыть","Close","Закрити"],
    fav:["Избранное","Favourites","Обране"],
    compact:["Компактная сетка","Compact grid","Щільна сітка"],
    preview:["Только превью · исходник у владельца библиотеки","Preview only · ask the library owner for the source","Лише перегляд · оригінал у власника бібліотеки"],
    solo:["Только эффект","Effect only","Лише ефект"],
    demo:["В игре","In game","У грі"],
    badMedia:["Превью недоступно","Preview unavailable","Перегляд недоступний"],
    unknown:["Эффект не найден","Effect not found","Ефект не знайдено"],
    lookup:["Найти обложку через Microlink","Find cover via Microlink","Знайти обкладинку через Microlink"],
    hint:["Название и студия заполняются локально. Поиск обложки передаст ссылку в Microlink.",
      "Title and studio are filled locally. Cover search sends the link to Microlink.",
      "Назва та студія заповнюються локально. Пошук обкладинки передасть посилання в Microlink."],
    duplicate:["Слот уже есть в библиотеке","Slot already in library","Слот уже є в бібліотеці"]
  };
  function t(k){
    let l;try{l=JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang}catch{}
    return labels[k][l==="en"?1:l==="uk"?2:0];
  }
  function el(tag,text,cls){
    const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;
  }
  const button=(id,fn)=>{const b=el("button",t(id),"fl-dl cx-"+id);b.type="button";b.onclick=fn;return b};
  function notice(msg,id,fn){
    const box=el("div",null,"rf-empty cx-status");box.setAttribute("role","status");
    box.append(el("span",msg),button(id,fn));return box;
  }
  async function json(url){
    const controller=new AbortController(),tm=setTimeout(()=>controller.abort(),12000);
    try{
      const r=await fetch(url,{cache:"no-cache",signal:controller.signal});
      if(!r.ok)throw Error(r.status);
      return await r.json();
    }finally{clearTimeout(tm)}
  }
  const check=v=>{if(!v)throw Error("format")};
  const plain=o=>o&&typeof o==="object"&&!Array.isArray(o);
  const str=(s,len=120)=>typeof s==="string"&&s.length<=len&&!/[\x00-\x1f]/.test(s);
  const known=id=>str(id,180)&&/^[a-zA-Z0-9_.-]+$/.test(id)&&!(id in Object.prototype);
  function web(link){
    check(str(link,2048));const u=new URL(link);
    check(/^https?:$/.test(u.protocol)&&!u.username&&!u.password);return u.href;
  }
  function exchange(section,key,get,commit){
    return button("share",()=>{
      const {state,items,cats}=get(),ref=section==="refs";
      let stamp;
      try{stamp=localStorage.getItem(key)}catch{}
      const ids=new Map(items.map(i=>[i.id,i])),groups=new Map(cats.map(c=>[c.id,c.name]));
      const fields=ref?["style","provider","access","countries","dev"]:["names","move","cats"];
      const out=[];
      if(ref){
        for(const i of state.added)out.push(["add",i.id,[i.title,i.provider,i.style,i.url]]);
        for(const [id,o] of Object.entries(state.edits))
          for(const k of fields)if(Object.hasOwn(o,k))out.push([k,id,o[k]]);
      }else{
        for(const k of fields)for(const [id,v] of Object.entries(state[k]))
          if((k==="cats"?groups:ids).has(id))out.push([k,id,v]);
      }
      const dlg=el("dialog",null,"fl-dlg cx-dialog"),list=el("ol"),status=el("p"),bar=el("div",null,"fl-da");
      const close=button("close",()=>dlg.close()),file=el("input");
      file.type="file";file.accept=".json,application/json";file.hidden=true;
      const load=button("load",()=>file.click());
      const save=button("download",()=>{
        const a=el("a");a.download="CustomVFX-"+section+".json";
        a.href=URL.createObjectURL(new Blob([JSON.stringify({section,version:1,changes:out})],{type:"application/json"}));
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
      });
      const apply=button("apply");apply.hidden=true;apply.classList.add("pri");
      const display=rows=>{
        list.replaceChildren();
        for(const [k,id,v] of rows){
          const item=ids.get(id),name=k==="add"?v[0]:k==="cats"?groups.get(id):item?.title||item?.name||id;
          const desc=k==="add"?[v[1],groups.get(v[2]),v[3]].filter(Boolean).join(" · "):["move","style"].includes(k)?groups.get(v):Array.isArray(v)?v.join(" · "):v;
          list.append(el("li",name+" · "+t(k)+" → "+desc));
        }
      };
      function prepare(data){
        check(plain(data)&&data.section===section&&data.version===1&&Array.isArray(data.changes)&&data.changes.length<=3000);
        const next=structuredClone(state),rows=[],added=new Set(),skipped=new Set();
        const urls=new Set(items.map(i=>{try{return web(i.url)}catch{return i.url}}));
        for(const row of data.changes){
          check(Array.isArray(row)&&row.length===3);
          const [k,id,v]=row;check(known(id));
          if(ref&&k==="add"){
            check(/^u_/.test(id)&&!added.has(id)&&Array.isArray(v)&&v.length===4);
            const [title,provider,style,link]=v,url=web(link);
            check(str(title,240)&&title.trim()&&str(provider)&&groups.has(style));
            added.add(id);
            if(ids.has(id)||urls.has(url)){skipped.add(id);continue}
            next.added.push({id,title,provider,style,url,img:"",access:"unknown",countries:[],note:""});
            urls.add(url);
          }else{
            check(fields.includes(k));
            if(k==="move"||k==="style")check(groups.has(v));
            else if(k==="access")check(["ok","vpn","blocked","unknown"].includes(v));
            else if(k==="countries")check(Array.isArray(v)&&v.length<=80&&v.every(x=>str(x,80)));
            else if(k==="dev"){if(v!=="")web(v)}
            else check(str(v)&&(k==="provider"||v.trim()));
            if(skipped.has(id))continue;
            check(k==="cats"?groups.has(id):ids.has(id)||added.has(id));
            const target=ref?(next.edits[id]??={}):next[k],field=ref?k:id;
            if(Object.hasOwn(target,field))continue;
            target[field]=v;
          }
          rows.push(row);
        }
        return {next,rows};
      }
      function error(){apply.hidden=true;save.hidden=true;list.replaceChildren();status.textContent=t("invalid")}
      try{
        if(out.length){prepare({section,version:1,changes:out});display(out)}
        else{save.disabled=true;status.textContent=t("empty")}
      }catch{error()}
      file.onchange=async()=>{
        const f=file.files[0];if(!f)return;
        file.value="";apply.hidden=save.hidden=true;load.disabled=true;
        try{
          check(f.size<=1024*1024);
          const data=JSON.parse(await f.text()),{next,rows}=prepare(data);
          display(rows);
          status.textContent=t("skip")+" · "+(data.changes.length-rows.length);
          apply.textContent=t("apply")+" · "+rows.length;apply.hidden=!rows.length;
          check(stamp!==undefined);
          apply.onclick=()=>{
            try{
              check(localStorage.getItem(key)===stamp&&state===get().state);
              localStorage.setItem(key,JSON.stringify(next));
            }catch{status.textContent=t("failed");apply.hidden=true;return}
            dlg.close();commit(next);
          };
        }catch{error()}finally{load.disabled=false}
      };
      bar.append(save,load,apply,close);status.setAttribute("role","status");
      dlg.setAttribute("aria-label",t("title"));
      dlg.append(el("h3",t("title")),el("p",t("about")),el("b",t(ref?"refs":"layout")),list,status,bar,file);
      dlg.onclose=()=>dlg.remove();document.body.append(dlg);dlg.showModal();
    });
  }
  return {t,notice,exchange,json};
})();
