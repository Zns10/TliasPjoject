'use strict';
const $=id=>document.getElementById(id),key='tlias-departments-preview-v1';
const state={rows:[],query:'',page:1,size:6,selected:new Set(),local:false,source:'loading',editing:null,deleting:null,deletePending:false,savePending:false,editLoading:false,editLoaded:null,detailRequest:0,detailController:null};
const demo=['学工部','教研部','咨询部','就业部','人事部','行政部'].map((name,i)=>({id:i+1,name,createTime:`2024-09-${12+i}T09:30:00`,updateTime:`2024-10-${20+i}T14:25:00`}));
let toastTimer,view='departments';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3500);}
function time(value){if(!value)return '—';const date=new Date(value);return Number.isNaN(date.getTime())?'—':new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(date);}
function valid(rows){return Array.isArray(rows)&&rows.every(r=>r&&(typeof r.id==='number'||typeof r.id==='string')&&typeof r.name==='string');}
function restore(){try{const rows=JSON.parse(localStorage.getItem(key));return valid(rows)?rows:null;}catch{return null;}}
function persist(){state.local=true;state.selected.clear();try{localStorage.setItem(key,JSON.stringify(state.rows));}catch{toast('浏览器存储不可用，修改仅在当前页面保留');}render();}
async function load(){if($('refresh').disabled)return;$('refresh').disabled=true;$('connection').innerHTML='<i></i>正在连接';const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6500);try{if(location.protocol==='file:')throw Error('preview');const response=await fetch('/depts',{signal:controller.signal,headers:{Accept:'application/json'},cache:'no-store'});if(!response.ok)throw Error(response.status);const body=await response.json();if(body.code!==1||!valid(body.data))throw Error('invalid response');state.rows=body.data.map(r=>({...r}));state.source='api';state.local=false;try{localStorage.removeItem(key);}catch{}}catch{const saved=restore();state.rows=saved||demo.map(r=>({...r}));state.source='demo';state.local=Boolean(saved);}finally{clearTimeout(timeout);state.page=1;state.selected.clear();$('refresh').disabled=false;render();}}
function filtered(){const q=state.query.trim().toLocaleLowerCase();return state.rows.filter(r=>r.name.toLocaleLowerCase().includes(q)).sort((a,b)=>$('sort').value==='name'?a.name.localeCompare(b.name,'zh-CN'):$('sort').value==='latest'?new Date(b.updateTime||0)-new Date(a.updateTime||0):Number(a.id)-Number(b.id));}
function render(){const now=new Date(),month=state.rows.filter(r=>{const d=new Date(r.createTime);return d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth();}).length,dates=state.rows.map(r=>new Date(r.updateTime)).filter(d=>!Number.isNaN(d.getTime())),latest=dates.length?new Date(Math.max(...dates)):null;
$('total').textContent=String(state.rows.length).padStart(2,'0');$('month').textContent=String(month).padStart(2,'0');$('monthCaption').textContent=`${now.getMonth()+1} 月新建部门`;$('latest').textContent=latest?time(latest).slice(0,10):'暂无更新';$('latestCaption').textContent=latest?`最近维护于 ${time(latest).slice(11,16)}`:'暂无部门维护记录';$('count').textContent=state.rows.length;
const local=state.local||state.source!=='api';$('connection').classList.toggle('local',local);$('connection').innerHTML=`<i></i>${state.local?'本地修改':state.source==='api'?'已连接数据库':'演示数据'}`;$('notice').hidden=!local;$('notice').textContent=state.local?'你正在查看本地缓存。请先刷新获取服务器数据，再修改或删除部门。':'暂时无法连接部门接口，当前展示演示数据。请启动项目，通过 http://localhost:8080 打开页面后刷新。';
const rows=filtered(),pages=Math.max(1,Math.ceil(rows.length/state.size));state.page=Math.min(state.page,pages);const start=(state.page-1)*state.size,current=rows.slice(start,start+state.size);
$('rows').innerHTML=current.length?current.map((r,i)=>`<tr class="${state.selected.has(String(r.id))?'selected':''}"><td class="check-cell"><input type="checkbox" data-check="${esc(r.id)}" aria-label="选择${esc(r.name)}" ${state.selected.has(String(r.id))?'checked':''}></td><td>${String(start+i+1).padStart(2,'0')}</td><td><div class="department-name"><span class="department-avatar tone-${i%4}">${esc(r.name.slice(0,1))}</span>${esc(r.name)}</div></td><td>${esc(time(r.createTime))}</td><td>${esc(time(r.updateTime))}</td><td><div class="row-actions"><button class="row-action" data-edit="${esc(r.id)}">${icon('edit')}编辑</button><button class="row-action delete" data-delete="${esc(r.id)}">${icon('trash')}删除</button></div></td></tr>`).join(''):'<tr><td colspan="6" class="empty">没有找到符合条件的部门，试试其他关键词吧。</td></tr>';
$('summary').textContent=`共 ${rows.length} 条记录${rows.length?`，显示第 ${start+1}–${Math.min(start+state.size,rows.length)} 条`:''}${state.selected.size?` · 已选 ${state.selected.size} 项`:''}`;
const pageSet=[...new Set([1,pages,state.page-1,state.page,state.page+1])].filter(p=>p>=1&&p<=pages).sort((a,b)=>a-b);$('pages').innerHTML=pageSet.map((p,i)=>`${i&&p-pageSet[i-1]>1?'<span>…</span>':''}<button data-page="${p}" class="${p===state.page?'active':''}" ${p===state.page?'aria-current="page"':''}>${p}</button>`).join('');$('prev').disabled=state.page<=1;$('next').disabled=state.page>=pages;const selected=current.filter(r=>state.selected.has(String(r.id))).length;$('selectAll').checked=Boolean(current.length)&&selected===current.length;$('selectAll').indeterminate=selected>0&&selected<current.length;updateOverview();}
function search(){state.query=$('search').value;state.page=1;state.selected.clear();render();}
function cancelDetail(){
  state.detailRequest++;
  if(state.detailController)state.detailController.abort();
  state.detailController=null;state.editLoading=false;state.editLoaded=null;
}
async function openEdit(id=null){
  if(state.savePending||state.deletePending)return;
  const isEditing=id!==null;
  if(isEditing&&(state.source!=='api'||state.local||location.protocol==='file:')){toast('请先刷新并连接真实部门列表，再修改部门');return;}
  cancelDetail();
  state.editing=id;
  $('dialogTitle').textContent=isEditing?'修改部门':'新增部门';
  $('departmentName').value='';
  $('departmentName').placeholder=isEditing?'正在查询部门信息…':'请输入部门名称';
  $('departmentName').disabled=isEditing;
  $('saveDepartment').disabled=isEditing;
  $('saveDepartment').textContent=isEditing?'查询中…':'保存';
  $('editNote').hidden=true;
  $('formError').textContent='';
  $('editDialog').showModal();
  if(!isEditing){setTimeout(()=>$('departmentName').focus(),50);return;}
  state.editLoading=true;
  const request=++state.detailRequest,controller=new AbortController();
  state.detailController=controller;
  const timeout=setTimeout(()=>controller.abort(),10000);
  try{
    const response=await fetch(`/depts/${encodeURIComponent(id)}`,{headers:{Accept:'application/json'},cache:'no-store',signal:controller.signal});
    const body=await response.json().catch(()=>null);
    if(request!==state.detailRequest)return;
    if(!response.ok||!body||body.code!==1)throw Error(body?.msg||`查询失败（HTTP ${response.status}）`);
    if(!body.data)throw Error('查询接口未返回部门数据，请检查接口返回的 data 字段。');
    if(String(body.data.id)!==String(id)||typeof body.data.name!=='string')throw Error('查询返回的部门信息不完整或 ID 不一致，请关闭弹窗后重试。');
    state.editLoaded=String(body.data.id);
    $('departmentName').value=body.data.name;
    $('departmentName').disabled=false;
    $('saveDepartment').disabled=false;
    setTimeout(()=>$('departmentName').focus(),50);
  }catch(error){
    if(request!==state.detailRequest)return;
    $('formError').textContent=error.name==='AbortError'?'查询超时，请关闭弹窗后重试。':error.message;
  }finally{
    clearTimeout(timeout);
    if(request===state.detailRequest){state.editLoading=false;state.detailController=null;$('saveDepartment').textContent='保存';$('departmentName').placeholder='请输入部门名称';}
  }
}
$('editForm').addEventListener('submit',async event=>{
  event.preventDefault();
  if(state.savePending||state.editLoading)return;
  const isEditing=state.editing!==null;
  const id=state.editing;
  if(isEditing&&state.editLoaded!==String(id)){$('formError').textContent='请先成功查询部门信息，再提交修改。';return;}
  const name=$('departmentName').value.trim();
  if(!name||name.length>30){$('formError').textContent='请输入 1–30 个字符的部门名称';$('departmentName').focus();return;}
  if(state.rows.some(r=>r.name===name&&String(r.id)!==String(state.editing))){$('formError').textContent='该部门名称已存在';return;}
  if(location.protocol==='file:'){$('formError').textContent='请通过 http://localhost:8080/depts 打开页面后保存部门';return;}
  state.savePending=true;
  $('formError').textContent='';
  $('saveDepartment').disabled=true;$('saveDepartment').textContent='保存中…';
  $('departmentName').disabled=true;
  document.querySelectorAll('.close-dialog').forEach(button=>button.disabled=true);
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  try{
    const response=await fetch('/depts',{
      method:isEditing?'PUT':'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify(isEditing?{id:Number(id),name}:{name}),signal:controller.signal
    });
    const body=await response.json().catch(()=>null);
    if(!response.ok||!body||body.code!==1)throw Error(body?.msg||`${isEditing?'修改':'新增'}失败（HTTP ${response.status}）`);
    $('editDialog').close();
    state.query='';$('search').value='';state.page=1;state.selected.clear();
    $('sort').value='latest';
    try{
      const refreshed=await fetch('/depts',{headers:{Accept:'application/json'},cache:'no-store',signal:controller.signal});
      const latest=await refreshed.json();
      if(!refreshed.ok||latest.code!==1||!valid(latest.data))throw Error('refresh failed');
      state.rows=latest.data;state.source='api';state.local=false;
      try{localStorage.removeItem(key);}catch{}
      render();
      if(isEditing&&!state.rows.some(row=>String(row.id)===String(id)&&row.name===name))toast('接口返回成功，但列表未查到修改后的部门信息，请刷新核对');
      else toast(`${isEditing?'修改':'新增'}成功，部门列表已刷新`);
    }catch{toast(`${isEditing?'修改':'新增'}成功，但列表刷新失败，请点击刷新核对，无需重复提交`);}
  }catch(error){
    $('formError').textContent=error.name==='AbortError'?'请求超时，保存结果尚未确认。请关闭弹窗刷新列表核对后再操作。':error.message;
  }finally{
    clearTimeout(timeout);state.savePending=false;
    $('saveDepartment').disabled=false;$('saveDepartment').textContent='保存';
    $('departmentName').disabled=false;
    document.querySelectorAll('.close-dialog').forEach(button=>button.disabled=false);
  }
});
$('add').addEventListener('click',()=>openEdit());
document.querySelectorAll('.close-dialog').forEach(button=>button.addEventListener('click',()=>{if(!state.savePending){cancelDetail();$('editDialog').close();}}));
$('editDialog').addEventListener('cancel',event=>{if(state.savePending)event.preventDefault();else cancelDetail();});
$('editDialog').addEventListener('close',cancelDetail);
$('rows').addEventListener('click',event=>{const edit=event.target.closest('[data-edit]'),remove=event.target.closest('[data-delete]');if(edit)openEdit(edit.dataset.edit);if(remove){const row=state.rows.find(r=>String(r.id)===remove.dataset.delete);if(row){if(state.source!=='api'||state.local){toast('请先刷新并连接真实部门列表，再执行数据库删除');return;}state.deleting=String(row.id);$('deleteError').textContent='';$('deleteDescription').textContent=`确定要删除「${row.name}」吗？`;$('deleteDialog').showModal();}}});
$('rows').addEventListener('change',event=>{if(!event.target.matches('[data-check]'))return;const id=event.target.dataset.check;event.target.checked?state.selected.add(id):state.selected.delete(id);render();});
$('selectAll').addEventListener('change',event=>{filtered().slice((state.page-1)*state.size,state.page*state.size).forEach(r=>event.target.checked?state.selected.add(String(r.id)):state.selected.delete(String(r.id)));render();});
$('deleteForm').addEventListener('submit',async event=>{
  event.preventDefault();
  if(state.deletePending)return;
  if(state.source!=='api'||state.local){toast('请先刷新并连接真实部门列表，再执行数据库删除');return;}
  const id=state.deleting;
  if(!id||!state.rows.some(row=>String(row.id)===id)){toast('未找到该部门，请刷新列表');return;}
  state.deletePending=true;
  $('confirmDelete').disabled=true;
  $('confirmDelete').textContent='删除中…';
  $('deleteError').textContent='';
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  try{
    const response=await fetch(`/depts?id=${encodeURIComponent(id)}`,{method:'DELETE',headers:{Accept:'application/json'},signal:controller.signal});
    const body=await response.json().catch(()=>null);
    if(!response.ok||!body||body.code!==1)throw Error(body?.msg||`删除失败（HTTP ${response.status}）`);
    state.rows=state.rows.filter(row=>String(row.id)!==id);
    state.selected.delete(id);
    render();
    $('deleteDialog').close();
    try{
      const refreshed=await fetch('/depts',{headers:{Accept:'application/json'},cache:'no-store',signal:controller.signal});
      const latest=await refreshed.json();
      if(!refreshed.ok||latest.code!==1||!valid(latest.data))throw Error('refresh failed');
      state.rows=latest.data;
      render();
      if(state.rows.some(row=>String(row.id)===id))toast('删除后仍查到该部门，请检查数据库或刷新列表');
      else toast('部门已从数据库删除，列表已刷新');
    }catch{toast('删除成功，列表重新加载失败，请稍后刷新');}
  }catch(error){
    $('deleteError').textContent=error.name==='AbortError'?'请求超时，删除结果尚未确认，请刷新列表核对。':error.message;
  }finally{
    clearTimeout(timeout);state.deletePending=false;
    $('confirmDelete').disabled=false;$('confirmDelete').textContent='确认删除';
  }
});
$('cancelDelete').addEventListener('click',()=>{if(!state.deletePending)$('deleteDialog').close();});
$('deleteDialog').addEventListener('cancel',event=>{if(state.deletePending)event.preventDefault();});
$('search').addEventListener('input',search);$('query').addEventListener('click',search);$('reset').addEventListener('click',()=>{$('search').value='';$('sort').value='id';search();});$('sort').addEventListener('change',()=>{state.page=1;render();});$('pageSize').addEventListener('change',()=>{state.size=Number($('pageSize').value);state.page=1;render();});$('prev').addEventListener('click',()=>{state.page--;render();});$('next').addEventListener('click',()=>{state.page++;render();});$('pages').addEventListener('click',event=>{const b=event.target.closest('[data-page]');if(b){state.page=Number(b.dataset.page);render();}});
$('refresh').addEventListener('click',()=>{if(state.local&&!confirm('刷新会清除本地演示修改并重新读取服务器数据。是否继续？'))return;load();});
$('export').addEventListener('click',()=>{const rows=filtered().filter(r=>!state.selected.size||state.selected.has(String(r.id)));if(!rows.length){toast('暂无可导出的部门数据');return;}const cell=value=>'"'+String(value??'').replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"',csv='\uFEFF'+[['部门ID','部门名称','创建时间','最后操作时间'],...rows.map(r=>[r.id,r.name,time(r.createTime),time(r.updateTime)])].map(r=>r.map(cell).join(',')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'})),link=document.createElement('a');link.href=url;link.download=`Tlias-部门列表${state.local||state.source==='demo'?'-本地演示':''}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);toast(`已导出 ${rows.length} 条部门数据`);});
const views={overview:['工作台概览','教学管理的每一步，都清晰可见。','WORKSPACE OVERVIEW'],departments:['部门管理','有序连接每个团队，让教学协作更高效。','ORGANIZATION MANAGEMENT'],classes:['班级管理','连接教学与成长，构建有序的班级空间。','CLASS MANAGEMENT'],students:['学员管理','关注每一位学员，陪伴每一步成长。','STUDENT MANAGEMENT'],employees:['员工管理','汇聚优秀教育者，共建高效教学团队。','EMPLOYEE MANAGEMENT'],statistics:['数据统计','让数据成为教学决策的可靠依据。','DATA INSIGHTS']};
function updateOverview(){if(view!=='overview'&&view!=='statistics')return;$('otherView').innerHTML=`${icon('chart')}<h2>${view==='overview'?'教学组织概览':'部门数据概览'}</h2><p>以下统计基于当前部门列表${state.local||state.source==='demo'?'（本地演示）':''}</p><div class="overview-stats"><div><strong>${state.rows.length}</strong>部门总数</div><div><strong>${$('month').textContent}</strong>本月新增</div><div><strong>${$('latest').textContent}</strong>最近更新日期</div></div><button class="button primary" data-return>查看部门列表 →</button>`;}
function setView(next,updateUrl=true){if(updateUrl && location.protocol!=='file:'){const target=next==='departments'?'/depts':'/?view='+encodeURIComponent(next);if(location.pathname+location.search!==target)history.pushState({view:next},'',target);}view=next;const [title,description,eyebrow]=views[next];$('title').textContent=title;$('breadcrumb').textContent=title;$('description').textContent=description;$('eyebrow').textContent=eyebrow;$('departmentView').hidden=next!=='departments';$('headingActions').hidden=next!=='departments';$('employeeView').hidden=next!=='employees';$('otherView').hidden=next==='departments'||next==='employees';if(next==='employees')window.EmployeePage.show();else window.EmployeePage.hide();document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===next);b.removeAttribute('aria-current');if(b.dataset.view===next)b.setAttribute('aria-current','page');});if(next==='overview'||next==='statistics')updateOverview();else if(next!=='departments'&&next!=='employees')$('otherView').innerHTML=`${icon(next==='classes'?'book':'users')}<h2>${esc(title)}</h2><p>该模块尚未接入业务接口。<br>当前可使用部门管理，查看、搜索并导出已有部门数据。</p><button class="button primary" data-return>前往部门管理 →</button>`;$('sidebar').classList.remove('open');$('shade').classList.remove('open');}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));$('otherView').addEventListener('click',event=>{if(event.target.closest('[data-return]'))setView('departments');});$('notifications').addEventListener('click',()=>toast('暂无新的系统通知'));$('profile').addEventListener('click',()=>toast('当前为管理员工作台，尚未接入登录与账号接口'));$('menu').addEventListener('click',()=>{$('sidebar').classList.toggle('open');$('shade').classList.toggle('open');});$('shade').addEventListener('click',()=>{$('sidebar').classList.remove('open');$('shade').classList.remove('open');});
document.addEventListener('keydown',event=>{if(event.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!$('editDialog').open&&!$('deleteDialog').open){event.preventDefault();setView('departments');$('search').focus();}});
const now=new Date();$('today').textContent=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(now);$('year').textContent=now.getFullYear();load();

function viewFromUrl(){const requested=new URLSearchParams(location.search).get('view');return location.pathname==='/depts'?'departments':Object.hasOwn(views,requested)?requested:'departments';}
window.addEventListener('popstate',()=>setView(viewFromUrl(),false));
if(location.protocol!=='file:')setView(viewFromUrl(),false);
