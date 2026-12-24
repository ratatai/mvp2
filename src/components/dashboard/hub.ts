import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { Json } from '@/lib/supabase/database.types';

export interface Stats { views:number; likes:number; removed:string|null }
export interface Overview { stats:Record<string,Stats>|null; unread:number; closing:boolean }
export interface Entry {id:string; amount:number; reason:string; date:string}
export interface Product {item:string; title:string|null; price:number; slug:string; city:string}
export interface Message {id:string; item:string; peer:string; name:string|null; title:string|null; date:string; seen:boolean; mine:boolean; body:string; seller:boolean; rating:number|null}
export interface Shop {name:string|null; stars:number|null; votes:number; items:Product[]}
export async function hub<T=boolean>(op:string,args:Json={}) {
  const db=createSupabaseBrowserClient();
  const {data,error}=op==='wallet'
    ? await db.rpc('agent_credits',{action:'wallet'})
    : await db.rpc('market_hub',{op,args});
  if(error || data===null) throw new Error('market_hub');
  return data as T;
}
export function money(locale:string,cents:number){
  return new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(cents/100);
}
export const copy = {
ru:{
 favorites:'Избранное',inbox:'Сообщения',alerts:'Уведомления',wallet:'Кошелёк',trash:'Корзина',stats:'Статистика',
 views:'Просмотры',metric:'Один просмотр на авторизованного покупателя в день. Свои просмотры не учитываются.',
 restore:'Восстановить в черновики',move:'В корзину',explain:'Объявление исчезнет из каталога. Его можно восстановить вместе с фотографиями.',
 select:'Выбрать',all:'Выбрать все',clear:'Снять выбор',empty:'Здесь пока пусто',unavailable:'Объявление недоступно',
 balance:'Баланс',history:'История операций',disabled:'Пополнение, оплата и вывод пока недоступны. Отметка о продаже не зачисляет деньги.',
 seller:'Профиль продавца',send:'Отправить',write:'Написать продавцу',message:'Текст сообщения',reply:'Ответить',sent:'Отправлено',read:'Прочитано',new:'Новые сообщения',rate:'Оценить общение',votes:'Оценок',none:'Пока нет оценок',
 save:'В избранное',forget:'Убрать из избранного',refresh:'Обновить',close:'Запросить удаление аккаунта',cancel:'Отозвать запрос',requested:'Запрос сохранён. Аккаунт остаётся активным до ручной обработки.',warning:'Отправить запрос на ручное удаление аккаунта? Данные пока сохранятся.', login:'Войти для переписки и избранного',user:'Пользователь',error:'Не удалось выполнить действие. Повтори попытку.',back:'К списку',your:'Твоя оценка',hint:'Добавляй объявления в избранное на странице товара.'
},
lt:{
 favorites:'Įsiminti',inbox:'Žinutės',alerts:'Pranešimai',wallet:'Piniginė',trash:'Šiukšlinė',stats:'Statistika',
 views:'Peržiūros',metric:'Viena peržiūra prisijungusiam pirkėjui per dieną. Savo peržiūrų neskaičiuojame.',
 restore:'Grąžinti į juodraščius',move:'Į šiukšlinę',explain:'Skelbimas bus paslėptas. Galėsi atkurti su nuotraukomis.',
 select:'Pasirinkti',all:'Pasirinkti visus',clear:'Atžymėti',empty:'Kol kas tuščia',unavailable:'Skelbimas nepasiekiamas',
 balance:'Likutis',history:'Operacijų istorija',disabled:'Papildymas, apmokėjimas ir išėmimas neveikia. Pažymėjus pardavimą pinigai nepridedami.',
 seller:'Pardavėjo profilis',send:'Siųsti',write:'Rašyti pardavėjui',message:'Žinutės tekstas',reply:'Atsakyti',sent:'Išsiųsta',read:'Perskaityta',new:'Naujos žinutės',rate:'Įvertinti bendravimą',votes:'Įvertinimai',none:'Dar nėra įvertinimų',
 save:'Įsiminti',forget:'Pamiršti',refresh:'Atnaujinti',close:'Prašyti ištrinti paskyrą',cancel:'Atšaukti prašymą',requested:'Prašymas išsaugotas. Paskyra aktyvi iki peržiūros.',warning:'Prašyti ištrinti paskyrą? Iki peržiūros duomenys bus išsaugoti.',login:'Prisijungti ir rašyti arba įsiminti',user:'Naudotojas',error:'Nepavyko. Bandyk dar kartą.',back:'Atgal',your:'Tavo įvertinimas',hint:'Skelbimus gali įsiminti jų puslapyje.'
},
en:{
 favorites:'Favorites',inbox:'Messages',alerts:'Notifications',wallet:'Wallet',trash:'Trash',stats:'Statistics',
 views:'Views',metric:'One view per signed-in buyer per day. Your own visits are excluded.',
 restore:'Restore to drafts',move:'Move to trash',explain:'This hides the listing. You can restore it with its photos.',
 select:'Select',all:'Select all',clear:'Clear selection',empty:'Nothing here yet',unavailable:'Listing unavailable',
 balance:'Balance',history:'Transaction history',disabled:'Deposits, payments and withdrawals are disabled. Marking an item sold does not credit your balance.',
 seller:'Seller profile',send:'Send',write:'Message seller',message:'Message',reply:'Reply',sent:'Sent',read:'Read',new:'New messages',rate:'Rate communication',votes:'Ratings',none:'No ratings yet',
 save:'Save to favorites',forget:'Remove from favorites',refresh:'Refresh',close:'Request account deletion',cancel:'Cancel request',requested:'Request saved. Your account stays active until manual review.',warning:'Request manual account deletion? Your data will be kept pending review.',login:'Sign in to message or save',user:'Member',error:'Unable to complete this action. Please try again.',back:'Back to list',your:'Your rating',hint:'Add favorites from any listing page.'
}
};
