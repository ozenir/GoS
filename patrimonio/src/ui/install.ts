/** No aplicativo da loja não há o que instalar. */
export type InstallWay = 'botao' | 'iphone' | 'menu' | 'feito' | null;
export const useInstall = (): InstallWay => null;
export const installApp = async (): Promise<boolean> => false;
