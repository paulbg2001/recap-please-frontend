/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_SPOTIFY_CLIENT_ID?: string
  readonly VITE_RECAP_V2?: string
  readonly VITE_RECAP_PRIORITY_ACCESS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
