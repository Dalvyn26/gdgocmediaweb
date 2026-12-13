import { RefreshCw } from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';
import { GalleryProvider, useGallery } from './context/GalleryContext';
import { CreativeMediaApp } from './components/CreativeMediaApp';

function AppShell() {
  const { isLoading, syncError, refreshGallery } = useGallery();

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center gap-4">
        <img
          src="/assets/logo-gdgoc.png"
          alt="GDGoC UnHas"
          className="w-16 h-10 object-contain animate-pulse"
        />
        <div className="space-y-1">
          <p className="text-sm font-extrabold text-[#000000]">
            Memuat Galeri Creative Media GDGoC UnHas...
          </p>
          <p className="text-xs text-[#747474]">
            Menghubungkan arsip foto &amp; link Google Drive dari Supabase
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {syncError && (
        <div className="fixed bottom-20 sm:bottom-4 right-4 z-50 max-w-xs bg-[#FEECEB] border border-[#EA4335]/35 text-[#C43225] rounded-2xl p-3 shadow-lg flex items-center gap-2.5 text-xs font-bold">
          <span className="flex-1">{syncError}</span>
          <button
            onClick={() => void refreshGallery()}
            className="p-1.5 rounded-xl bg-white/80 hover:bg-white text-[#C43225] cursor-pointer shrink-0"
            title="Coba sinkron ulang"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <CreativeMediaApp />
    </>
  );
}

export default function App() {
  return (
    <GalleryProvider>
      <AppShell />
      <Analytics />
    </GalleryProvider>
  );
}
