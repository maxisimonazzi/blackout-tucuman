import {useId} from 'vue'

export function inkSet() {
  const p='street-'+useId()+'-'
  const id=(name:string)=>p+name
  return {id,ref:(name:string)=>'#'+id(name),paint:(name:string)=>'url(#'+id(name)+')'}
}
export type InkSet=ReturnType<typeof inkSet>
