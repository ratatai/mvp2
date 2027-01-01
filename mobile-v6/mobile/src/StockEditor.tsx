import { useState } from 'react';
import { Text, View } from 'react-native';
import type { Listing } from '@/domain/listing.contract';
import { useMarket } from './store';
import { Button, Field, ui } from './ui';
import { editStock } from './stock';
import { useLocale } from './i18n/locale';

export function StockEditor({row}: {row: Listing}) {
  const {set, t, failed} = useMarket();
  const {dict, locale} = useLocale();
  const [editing, open] = useState(false);
  const [price, changePrice] = useState('');
  const [count, changeCount] = useState('');
  const [error, show] = useState('');
  const unit = t('€ / шт.', '€ / vnt.', '€ / pc');
  const qty = t('Остаток', 'Likutis', 'Stock');
  function save() {
    try {
      const updated = editStock(row, price, count);
      set(old => ({...old, mine: old.mine.map(item => item.id === row.id ? updated : item)}));
      open(false);
    } catch (e) {
      show(e instanceof Error && e.message === '€'
        ? t('Проверьте цену за штуку', 'Patikrinkite vieneto kainą', 'Check the unit price')
        : t('Проверьте остаток и условия продажи', 'Patikrinkite likutį ir pardavimo sąlygas', 'Check stock and sale terms'));
    }
  }
  return <View style={{gap: 8}}>
    <Text style={ui.text}>{row.price.toLocaleString(locale)} {unit} · {qty} {row.status === 'sold' ? 0 : row.quantity}</Text>
    {failed || row.status !== 'active' ? null : editing ? <>
      <Field label={unit} value={price} onChangeText={changePrice} keyboardType="decimal-pad"/>
      <Field label={qty} value={count} onChangeText={changeCount} keyboardType="number-pad"/>
      {!!error && <Text accessibilityRole="alert" style={{color:'orange'}}>{error}</Text>}
      <Button primary label={dict.common.save} press={save}/>
      <Button label={t('Отмена','Atšaukti','Cancel')} press={()=>open(false)}/>
    </> : row.status === 'active' ? <Button label={t('Цена и остаток','Kaina ir likutis','Price and stock')} press={()=>{
      changePrice(String(row.price)); changeCount(String(row.quantity)); show(''); open(true);
    }}/> : null}
  </View>;
}
