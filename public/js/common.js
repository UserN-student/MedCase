function element(parent,tag,text='',className=''){
 const node=document.createElement(tag)
 node.textContent=text
 node.className=className
 parent.append(node)
 return node
}
const view=$('#view')
function button(parent,text,action,style='secondary'){
 const node=element(parent,'button',text,style)
 node.type='button'
 node.onclick=action
 return node
}
function page(title){
 view.replaceChildren()
 $('#error').hidden=true
 const header=element(view,'header')
 element(header,'h1',title)
 window.scrollTo(0,0)
 return header
}
function card(task){
 const box=element(view,'section')
 element(box,'small',task.category)
 element(box,'h2',task.title)
 return box
}
function patient(parent,t){
 element(parent,'small',t.category)
 element(parent,'h2',t.title)
 element(parent,'p','Пол · '+t.patient_gender+'   /   Возраст (лет) · '+t.patient_age)
 for(const [key,label] of Object.entries({description:'Клиническая ситуация',complaints:'Жалобы',symptoms:'Симптомы',examination_results:'Обследования'})){
 if(t[key]){
 element(parent,'b',label)
 element(parent,'p',t[key])
 }
 }
 element(parent,'h3','Выберите диагноз')
}
function choice(parent,group,value,text,checked=false){
 const label=element(parent,'label','','choice')
 const input=element(label,'input')
 Object.assign(input,{type:'radio',name:group,required:true,value,checked})
 element(label,'span',text)
 return input
}
$('#list').onclick=showList
