import {t,useAdminLanguage} from '../lib/i18n'
import ProtectedFile from './ProtectedFile'
export default function SpecialOrderPhoto({item,orderId,size=48}:{item:any;orderId:string|number;size?:40|48}){
 useAdminLanguage()

 const value=item._specialImageRef||item.image;if(!value)return null
 return <ProtectedFile file={{ kind: 'order-photo', id: orderId, item: item._fileItemIndex }} revision={value} aria-label={t("Открыть фото: {0}",[item.name||'Спецзаказ'])} className="shrink-0" imageClassName={`${size===40?'w-10 h-10':'w-12 h-12'} object-cover rounded-lg border border-[#E8E2D5] dark:border-dark-border`}/>
}
