import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { Button, useToolStyles } from './ToolKit';
import { Card } from '../ui/primitives';
import { fetchLivestockPrices, LivestockPrice } from '../../services/livestockMarket';
import { LanguageCode } from '../../types/app';

const currentTime = Date.now();

export function LivestockMarket({ lang, district }: { lang: LanguageCode; district: string }) {
  const ts = useToolStyles();
  const [products, setProducts] = useState<LivestockPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [cached, setCached] = useState(false);
  const [reload, setReload] = useState(0);
  const label = (en: string, rw: string, fr: string) => lang === 'rw' ? rw : lang === 'fr' ? fr : en;
  useEffect(() => {
    let active = true;
    fetchLivestockPrices(district).then(result => {
      if (active) { setProducts(result.products); setCached(result.cached); setLoading(false); }
    }).catch(() => { if (active) { setCached(true); setLoading(false); } });
    return () => { active = false; };
  }, [reload, district]);
  return <>
    <Text style={ts.h3}>{label('Livestock and products', 'Amatungo n’ibiyakomokaho', 'Bétail et produits')}</Text>
    <Text style={ts.muted}>{label('WFP retail prices where available. Reference estimates are labelled.', 'Ibiciro bya WFP aho biboneka. Iby’igereranyo biragaragazwa.', 'Prix de détail WFP si disponibles. Les estimations sont indiquées.')}</Text>
    {loading && <ActivityIndicator />}
    {!loading && !cached && products.length === 0 && <Text style={ts.muted}>{label('No reported WFP prices available.', 'Nta biciro bya WFP biboneka.', 'Aucun prix PAM disponible.')}</Text>}
    {cached && <Text style={ts.muted}>{label('Offline or unavailable. Showing saved prices when available.', 'Nta murongo. Herekanwa ibiciro byabitswe.', 'Connexion indisponible. Prix enregistrés si disponibles.')}</Text>}
    {products.map(p => <Card key={p.id}>
      <Text style={ts.h3}>{p.label[lang]}</Text>
      <Text style={ts.body}>{p.refPrice === null ? '—' : p.refPrice.toLocaleString()} RWF / {p.unit}</Text>
      <Text style={ts.muted}>{p.estimated ? label('Reference estimate', 'Ikigereranyo', 'Estimation indicative') : p.market + ' · ' + p.month + ' · WFP'}</Text>
      {p.month && currentTime - Date.parse(p.month + '-01') > 183 * 86400000 && <Text style={ts.muted}>{label('Historical price', 'Igiciro cyo mu gihe cyashize', 'Prix historique')}</Text>}
    </Card>)}
    <Button label={label('Refresh', 'Ongera urebe', 'Actualiser')} variant="soft" onPress={() => { setLoading(true); setReload(n => n + 1); }} />
  </>;
}
