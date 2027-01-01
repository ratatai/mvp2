import {useState} from 'react';
import {Text,View,Platform} from 'react-native';
import {Stack} from 'expo-router';
import * as Picker from 'expo-document-picker';
import {File} from 'expo-file-system';
import {formatPrice} from '@/lib/format';
import {readSnapshot} from '~/siteCatalog';
import {useMarket} from '~/store';
import {useLocale} from '~/i18n/locale';
import {Page,Field,Button,ui} from '~/ui';
import sample from '../catalog.example.json';

export default function SiteCatalog(){
  const {t}=useMarket();
  const {locale,dict}=useLocale();
  const [data,set]=useState<ReturnType<typeof readSnapshot>>();
  const [query,search]=useState('');
  const [state,mode]=useState<'sample'|'file'|'error'|'busy'>();
  async function pick(){
    mode('busy');
    try{
      const result=await Picker.getDocumentAsync({type:'*/*',copyToCacheDirectory:true});
      if(result.canceled){set(undefined);mode(undefined);return}
      const item=result.assets[0]!;
      if((item.size??0)>500000) throw Error();
      const text=Platform.OS==='web'?await item.file!.text():await new File(item.uri).text();
      set(readSnapshot(text));search('');mode('file');
    }catch{set(undefined);mode('error')}
  }
  const title=t('Каталог сайта','Svetainės katalogas','Website catalog');
  const rows=data?.rows.filter(r=>[r.title,r.city,r.size].join(' ').toLowerCase().includes(query.trim().toLowerCase()))??[];
  return <Page>
    <Stack.Screen options={{title}}/>
    <Text style={ui.text}>{t('Снимок каталога для просмотра. Без синхронизации и изменений склада.','Katalogo kopija tik peržiūrai. Sandėlis nesikeičia.','Read-only snapshot. No sync or inventory changes.')}</Text>
    {state!=='busy'&&<>
      <Button primary label={t('Открыть JSON','Atidaryti JSON','Open JSON')} press={pick}/>
      <Button label={t('Показать пример','Rodyti pavyzdį','Show sample')} press={()=>{set(readSnapshot(JSON.stringify(sample)));search('');mode('sample')}}/>
    </>}
    {state==='busy'&&<Text style={ui.text}>…</Text>}
    {state==='error'&&<Text accessibilityRole="alert" style={ui.strong}>{t('Проверьте файл','Patikrinkite failą','Check the file')} · JSON ≤ 500 KB · ≤ 100</Text>}
    {data&&state!=='busy'&&<>
      <Text style={ui.strong}>{state==='sample'?t('Пример','Pavyzdys','Sample'):'JSON'} · {rows.length}/{data.rows.length} · {t('Пропущено','Praleista','Skipped')} {data.skipped}</Text>
      <Field label={t('Размер, марка или город','Dydis, markė arba miestas','Size, brand or city')} value={query} onChangeText={search}/>
      {rows.map(r=><View key={r.id} style={ui.box}>
        <Text style={ui.strong}>{r.title}</Text>
        <Text style={ui.text}>{r.size} · {r.city} · {r.quantity} {dict.common.pieces}{r.depth!=null?' · '+r.depth.toLocaleString(locale)+(locale==='ru'?' мм':' mm'):''}</Text>
        {r.unitKnown?<Text style={ui.title}>{formatPrice(r.price,locale)} / 1 {dict.common.pieces}</Text>:
          <Text style={{color:'#ffd185'}}>{t('Уточните цену за штуку у продавца','Vieneto kainos teiraukitės pardavėjo','Ask the seller for the unit price')}</Text>}
      </View>)}
    </>}
  </Page>
}
