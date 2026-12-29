/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MUSETE_DEBUG?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
