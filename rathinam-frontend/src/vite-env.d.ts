/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module 'vanta/dist/vanta.net.min' {
  const NET: (options: Record<string, unknown>) => { destroy: () => void };
  export default NET;
}

interface Window {
  VANTA?: { NET?: (options: Record<string, unknown>) => { destroy: () => void } };
}
