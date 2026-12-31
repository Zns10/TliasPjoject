'use strict';
window.EmployeePage=(()=>{
  const el=id=>document.getElementById(id);
  const state={page:1,size:5,total:0,rows:[],selection:new Set(),departments:new Map(),departmentsLoaded:false,filter:null,all:null,request:0,controller:null,loading:false,active:false,loaded:false};
  const jobs={1:'班主任',2:'讲师',3:'学工主管',4:'教研主管',5:'咨询师'};
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function notify(message){window.alert(message);}
  function date(value,withTime=false){if(!value)return '—';const text=String(value);const d=new Date(value);if(Number.isNaN(d.getTime()))return '—';return withTime?text.replace('T',' ').slice(0,19):text.slice(0,10);}
  function imageUrl(value){if(!value||typeof value!=='string')return '';try{const url=new URL(value,location.href);return ['http:','https:'].includes(url.protocol)?url.href:'';}catch{return '';}}
  function validRow(row){return row&&(typeof row.id==='number'||typeof row.id==='string');}
  async function json(url,signal){const response=await fetch(url,{headers:{Accept:'application/json'},cache:'no-store',signal});const body=await response.json().catch(()=>null);if(!response.ok||!body||body.code!==1)throw Error(body?.msg||`请求失败（HTTP ${response.status}）`);return body.data;}
  async function page(pageNumber,size,signal){const params=new URLSearchParams({page:String(pageNumber),pageSize:String(size)});const data=await json('/emps?'+params,signal);if(!data||!Array.isArray(data.rows)||!data.rows.every(validRow)||!Number.isSafeInteger(Number(data.total))||Number(data.total)<0)throw Error('员工接口返回格式不正确，需要 data.total 和 data.rows');return{rows:data.rows,total:Number(data.total)};}
  function setLoading(value){state.loading=value;el('empRefresh').disabled=value;el('empExport').disabled=value||!state.rows.length;el('empConnection').textContent=value?'正在加载…':'已连接数据库';el('employeeView').setAttribute('aria-busy',String(value));if(value){el('empRows').innerHTML='<tr><td class="empty" colspan="9">正在加载员工数据，请稍候…</td></tr>';el('empSelectAll').disabled=true;el('empPrev').disabled=true;el('empNext').disabled=true;el('empGo').disabled=true;el('empPages').innerHTML='';}}
  async function loadDepartments(signal){if(state.departmentsLoaded)return;try{const rows=await json('/depts',signal);if(!Array.isArray(rows))return;state.departments=new Map(rows.map(row=>[String(row.id),row.name]));state.departmentsLoaded=true;}catch(error){if(error.name==='AbortError')throw error;}}
  async function fetchAll(signal){let current=1,expected=null;const rows=[],seen=new Set();while(expected===null||rows.length<expected){const result=await page(current,100,signal);if(expected===null)expected=result.total;else if(result.total!==expected)throw Error('员工数据已发生变化，请重新查询');const before=rows.length;for(const row of result.rows){const id=String(row.id);if(seen.has(id))throw Error('分页数据出现重复，请刷新后重试');seen.add(id);rows.push(row);}if(rows.length>expected||rows.length===before&&rows.length<expected)throw Error('员工分页返回不完整，请刷新后重试');current++;}return rows;}
  function matching(rows){const f=state.filter;return rows.filter(row=>(!f.name||String(row.name??'').includes(f.name))&&(!f.gender||String(row.gender)===f.gender)&&(!f.begin||String(row.entryDate??'').slice(0,10)>=f.begin)&&(!f.end||Boolean(row.entryDate)&&String(row.entryDate).slice(0,10)<=f.end));}
  async function load(){
    if(state.controller)state.controller.abort();
    const request=++state.request,controller=new AbortController();state.controller=controller;
    const timeout=setTimeout(()=>controller.abort(),20000);setLoading(true);el('empError').hidden=true;state.selection.clear();
    try{
      if(location.protocol==='file:')throw Error('请启动 Spring Boot，并通过 http://localhost:8080/?view=employees 查看真实员工数据');
      await loadDepartments(controller.signal);
      let result;
      if(state.filter){if(!state.all){const all=await fetchAll(controller.signal);if(request!==state.request)return;state.all=all;}const rows=matching(state.all);state.page=Math.min(state.page,Math.max(1,Math.ceil(rows.length/state.size)));result={total:rows.length,rows:rows.slice((state.page-1)*state.size,state.page*state.size)};}
      else{result=await page(state.page,state.size,controller.signal);const last=Math.max(1,Math.ceil(result.total/state.size));if(state.page>last){state.page=last;result=await page(state.page,state.size,controller.signal);}}
      if(request!==state.request)return;
      state.rows=result.rows;state.total=result.total;state.loaded=true;render();
    }catch(error){
      if(request!==state.request||!state.active)return;
      state.rows=[];state.total=0;state.loaded=false;render();
      el('empError').textContent=error.name==='AbortError'?'加载超时，请确认项目已启动，然后点击刷新重试。':error.message;el('empError').hidden=false;
      el('empConnection').textContent='连接失败';
    }finally{clearTimeout(timeout);if(request===state.request){state.controller=null;setLoading(false);if(!el('empError').hidden)el('empConnection').textContent='连接失败';renderControls();}}
  }
  function render(){
    el('empCount').textContent=state.total;
    el('empNotice').hidden=!state.filter;
    el('empNotice').textContent=state.filter?`当前筛选由前端完成，共匹配 ${state.total} 人；分页基于筛选结果。`:'';
    el('empRows').innerHTML=state.rows.length?state.rows.map((row,index)=>{
      const id=String(row.id),name=String(row.name||'未命名'),image=imageUrl(row.image),dept=row.deptName||state.departments.get(String(row.deptId))||'未分配';
      return `<tr class="${state.selection.has(id)?'selected':''}"><td class="check-cell"><input type="checkbox" data-emp-check="${escape(id)}" aria-label="选择${escape(name)}" ${state.selection.has(id)?'checked':''}></td><td><span class="employee-person">${escape(name)}</span></td><td><span class="gender-badge ${Number(row.gender)===2?'female':''}">${Number(row.gender)===1?'男':Number(row.gender)===2?'女':'—'}</span></td><td><span class="employee-photo tone-${index%4}"><span>${escape(name.slice(0,1))}</span>${image?`<img src="${escape(image)}" alt="${escape(name)}的头像" loading="lazy" referrerpolicy="no-referrer">`:''}</span></td><td><span class="employee-dept">${escape(dept)}</span></td><td>${escape(jobs[row.job]||'其他')}</td><td>${escape(date(row.entryDate))}</td><td>${escape(date(row.updateTime,true))}</td><td><div class="row-actions"><button class="row-action" disabled title="员工修改接口尚未接入">编辑</button><button class="row-action delete" disabled title="员工删除接口尚未接入">删除</button></div></td></tr>`;
    }).join(''):`<tr><td class="empty" colspan="9">${state.filter?'没有找到符合条件的员工，请调整筛选条件。':'暂无员工数据'}</td></tr>`;
    renderControls();
  }
  function renderControls(){
    const pages=Math.max(1,Math.ceil(state.total/state.size));
    const start=state.total?(state.page-1)*state.size+1:0,end=Math.min(state.page*state.size,state.total);
    el('empSummary').textContent=`共 ${state.total} 条${state.total?` · 显示 ${start}–${end} 条`:''}${state.selection.size?` · 已选 ${state.selection.size} 人`:''}`;
    const values=[...new Set([1,pages,state.page-1,state.page,state.page+1])].filter(p=>p>0&&p<=pages).sort((a,b)=>a-b);
    el('empPages').innerHTML=values.map((p,i)=>`${i&&p-values[i-1]>1?'<span>…</span>':''}<button type="button" data-emp-page="${p}" class="${p===state.page?'active':''}" ${state.loading?'disabled':''} ${p===state.page?'aria-current="page"':''}>${p}</button>`).join('');
    el('empPrev').disabled=state.loading||state.page<=1;el('empNext').disabled=state.loading||state.page>=pages;el('empGo').disabled=state.loading||state.total===0;el('empJump').max=pages;el('empJump').value=state.page;
    el('empExport').disabled=state.loading||!state.rows.length;
    el('empSelectAll').disabled=state.loading||!state.rows.length;el('empSelectAll').checked=Boolean(state.rows.length)&&state.rows.every(row=>state.selection.has(String(row.id)));el('empSelectAll').indeterminate=state.selection.size>0&&state.selection.size<state.rows.length;
  }
  function go(number){if(state.loading)return;const pages=Math.max(1,Math.ceil(state.total/state.size));if(!Number.isInteger(number)||number<1||number>pages){notify(`请输入 1–${pages} 之间的页码`);return;}if(number!==state.page){state.page=number;load();}}
  function bind(){
    el('empFilters').addEventListener('submit',event=>{event.preventDefault();const f={name:el('empName').value.trim(),gender:el('empGender').value,begin:el('empBegin').value,end:el('empEnd').value};if(f.begin&&f.end&&f.begin>f.end){notify('开始日期不能晚于结束日期');return;}state.filter=Object.values(f).some(Boolean)?f:null;state.all=null;state.page=1;load();});
    el('empReset').addEventListener('click',()=>{el('empName').value='';el('empGender').value='';el('empBegin').value='';el('empEnd').value='';state.filter=null;state.all=null;state.page=1;load();});
    el('empRefresh').addEventListener('click',()=>{state.all=null;state.departmentsLoaded=false;load();});
    el('empSize').addEventListener('change',()=>{state.size=Number(el('empSize').value);state.page=1;load();});
    el('empPrev').addEventListener('click',()=>go(state.page-1));el('empNext').addEventListener('click',()=>go(state.page+1));
    el('empPages').addEventListener('click',event=>{const button=event.target.closest('[data-emp-page]');if(button)go(Number(button.dataset.empPage));});
    el('empGo').addEventListener('click',()=>go(Number(el('empJump').value)));el('empJump').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();go(Number(el('empJump').value));}});
    el('empSelectAll').addEventListener('change',event=>{state.selection.clear();if(event.target.checked)state.rows.forEach(row=>state.selection.add(String(row.id)));render();});
    el('empRows').addEventListener('change',event=>{if(!event.target.matches('[data-emp-check]'))return;const id=event.target.dataset.empCheck;event.target.checked?state.selection.add(id):state.selection.delete(id);renderControls();event.target.closest('tr').classList.toggle('selected',event.target.checked);});
    el('empRows').addEventListener('error',event=>{if(event.target.tagName==='IMG')event.target.remove();},true);
    el('empExport').addEventListener('click',()=>{const rows=state.rows.filter(row=>!state.selection.size||state.selection.has(String(row.id)));if(!rows.length)return;const cell=value=>'"'+String(value??'').replace(/^([\s]*[=+@\-])/,'\'$1').replace(/"/g,'""')+'"';const csv='\uFEFF'+[['姓名','性别','所属部门','职位','入职时间','最后修改时间'],...rows.map(row=>[row.name,Number(row.gender)===1?'男':Number(row.gender)===2?'女':'',row.deptName||state.departments.get(String(row.deptId))||'未分配',jobs[row.job]||'其他',date(row.entryDate),date(row.updateTime,true)])].map(row=>row.map(cell).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='Tlias-员工列表-第'+state.page+'页.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);});
  }
  let bound=false;
  function show(){state.active=true;if(!bound){bind();bound=true;}if(!state.loaded)load();else render();}
  function hide(){state.active=false;if(state.loading){state.request++;if(state.controller)state.controller.abort();state.controller=null;state.loading=false;state.loaded=false;}}
  return{show,hide};
})();
