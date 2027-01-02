import { EmptyState } from '@/ui/components/Bits';
import { Screen } from '@/ui/components/Screen';
import { router } from 'expo-router';

export default function NaoEncontrada() {
  return <Screen title="Página não encontrada" demoNotice={false}><EmptyState icon="map-pin" title="Este caminho não existe" body="Volte ao início e siga por lá." action="Ir para o início" onAction={() => router.replace('/')} /></Screen>;
}
