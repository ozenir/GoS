import { Image } from 'expo-image';
import { View } from 'react-native';

import { institutionById } from '@/core';

import { Icon } from '../components/Icon';
import { useTheme } from '../theme';

/**
 * Símbolos oficiais, só para identificar a instituição da pessoa. São marcas de seus titulares.
 * Desenhos do pacote react-bancos (MIT); a licença está em public/licenca-icones.html.
 */
const LOGOS: Record<string, number> = {
  nubank: require('../../../assets/images/bancos/nubank.webp'),
  bb: require('../../../assets/images/bancos/bb.webp'),
  caixa: require('../../../assets/images/bancos/caixa.webp'),
  itau: require('../../../assets/images/bancos/itau.webp'),
  bradesco: require('../../../assets/images/bancos/bradesco.webp'),
  santander: require('../../../assets/images/bancos/santander.webp'),
  inter: require('../../../assets/images/bancos/inter.webp'),
  c6: require('../../../assets/images/bancos/c6.webp'),
  mercadopago: require('../../../assets/images/bancos/mercadopago.webp'),
  picpay: require('../../../assets/images/bancos/picpay.webp'),
  btg: require('../../../assets/images/bancos/btg.webp'),
  xp: require('../../../assets/images/bancos/xp.webp'),
  sicredi: require('../../../assets/images/bancos/sicredi.webp'),
  sicoob: require('../../../assets/images/bancos/sicoob.webp'),
  sofisa: require('../../../assets/images/bancos/sofisa.webp'),
};

export const hasLogo = (institutionId: string | undefined): institutionId is string => !!institutionId && institutionId in LOGOS;

export function BankBadge({ institutionId, size = 40 }: { institutionId: string; size?: number }) {
  const { c, isDark } = useTheme();
  const bank = institutionById(institutionId);
  const logo = LOGOS[bank.id];
  const edge = size * 0.32;
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: edge, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: logo ? bank.color : c.fill, alignItems: 'center', justifyContent: 'center' }}>
      {logo ? <Image source={logo} accessible={false} contentFit="cover" cachePolicy="memory-disk" style={{ width: size, height: size }} /> : <Icon name="banco" size={size * 0.5} color={c.textSecondary} />}
      {/* Selo preto some no tema escuro sem um contorno. */}
      {logo && isDark ? <View style={{ position: 'absolute', inset: 0, borderRadius: edge, borderCurve: 'continuous', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }} /> : null}
    </View>
  );
}
