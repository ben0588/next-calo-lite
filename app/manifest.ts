import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CaloLite 輕卡日記',
    short_name: 'CaloLite',
    description: '極簡每日熱量速記，無負擔管理飲食',
    start_url: '/',
    id: '/',
    display: 'standalone',
    orientation: 'portrait',
    lang: 'zh-TW',
    categories: ['health', 'lifestyle', 'productivity'],
    background_color: '#09090b',
    theme_color: '#09090b',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}