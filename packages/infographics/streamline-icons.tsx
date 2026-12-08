import type { ReactNode } from 'react';

// Streamline Ultimate Colors by Streamline, CC BY 4.0.
// Source: https://github.com/iconify/icon-sets/blob/master/json/streamline-ultimate-color.json
// SVG elements transcribed to JSX with their original geometry and colors.
function streamlineIcon(artwork: ReactNode) {
  return function StreamlineIcon({ width, height }: { width: number; height: number }) {
    return <svg width={width} height={height} viewBox="0 0 24 24">{artwork}</svg>;
  };
}

export const streamlineUltimateColor: Readonly<Record<string, ReturnType<typeof streamlineIcon>>> = {
  'desktop-computer-pc': streamlineIcon(
    <g fill="none">
      <path fill="#e3e3e3" d="M22.043 2.913h-7.652a.956.956 0 0 0-.956.956v16.262c0 .528.428.956.956.956h7.652a.957.957 0 0 0 .957-.956V3.869a.957.957 0 0 0-.957-.956" />
      <path fill="#fff" d="M23 4.826v-.957a.957.957 0 0 0-.957-.956h-7.652a.957.957 0 0 0-.956.956v.957z" />
      <path fill="#66e1ff" d="M13.435 7.696H1.957A.957.957 0 0 0 1 8.652v8.609c0 .528.428.956.957.956h11.478a.956.956 0 0 0 .956-.956V8.652a.956.956 0 0 0-.956-.956" />
      <path fill="#c2f3ff" d="M1.957 18.217h.478L12.957 7.696h-11A.957.957 0 0 0 1 8.652v8.609a.957.957 0 0 0 .957.956" />
      <path stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M13.435 7.696H1.957A.957.957 0 0 0 1 8.652v8.609c0 .528.428.956.957.956h11.478a.956.956 0 0 0 .956-.956V8.652a.956.956 0 0 0-.956-.956m-5.74 10.521v2.87m-2.873 0h5.739" />
      <path stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M13.435 5.783V3.869a.957.957 0 0 1 .956-.956h7.652a.957.957 0 0 1 .957.956v16.262a.957.957 0 0 1-.957.956h-7.652a.957.957 0 0 1-.956-.956M23 6.739h-6.696M23 9.609h-6.696" />
      <path fill="gray" stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M18.218 17.26a1.435 1.435 0 1 0 0-2.869a1.435 1.435 0 0 0 0 2.87" />
    </g>
  ),
  'notes-paper-text': streamlineIcon(
    <g fill="none">
      <path fill="#ffef5e" d="M23 1.957v13.39h-6.696a.957.957 0 0 0-.956.957V23H1.957A.957.957 0 0 1 1 22.044V1.957A.957.957 0 0 1 1.957 1h20.087a.957.957 0 0 1 .956.957" />
      <path fill="#ffbc44" d="M23 15.348L15.348 23v-6.696a.957.957 0 0 1 .956-.956z" />
      <path stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M23 1.957v13.39h-6.696a.957.957 0 0 0-.956.957V23H1.957A.957.957 0 0 1 1 22.044V1.957A.957.957 0 0 1 1.957 1h20.087a.957.957 0 0 1 .956.957" />
      <path stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M23 15.348L15.348 23v-6.696a.957.957 0 0 1 .956-.956zM5.304 10.044l.957-.957a1.354 1.354 0 0 1 1.913 0a1.354 1.354 0 0 0 1.913 0a1.354 1.354 0 0 1 1.913 0a1.353 1.353 0 0 0 1.913 0a1.354 1.354 0 0 1 1.913 0a1.354 1.354 0 0 0 1.913 0l.957-.956M5.304 14.827l.957-.957a1.353 1.353 0 0 1 1.913 0a1.354 1.354 0 0 0 1.913 0" />
    </g>
  ),
  'alarm-bell-ring': streamlineIcon(
    <g fill="none">
      <path fill="#ffef5e" d="M17.959 18.875V14.75a5.96 5.96 0 0 0-3.667-5.5a2.292 2.292 0 1 0-4.583 0a5.96 5.96 0 0 0-3.667 5.5v4.125a1.833 1.833 0 0 1-1.833 1.833h15.583a1.833 1.833 0 0 1-1.833-1.833" />
      <path fill="#fff9bf" d="M12 6.958A2.29 2.29 0 0 0 9.708 9.25a5.96 5.96 0 0 0-3.666 5.5v4.125a1.833 1.833 0 0 1-1.834 1.833H12z" />
      <path fill="#ffbc44" stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M13.833 20.708a1.834 1.834 0 0 1-3.667 0z" />
      <path stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M4.209 9.25A5.04 5.04 0 0 1 9.25 4.208" />
      <path stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M1.459 9.25A7.79 7.79 0 0 1 9.25 1.458M19.792 9.25a5.04 5.04 0 0 0-5.042-5.042" />
      <path stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M22.542 9.25a7.79 7.79 0 0 0-7.792-7.792m3.209 17.417V14.75a5.96 5.96 0 0 0-3.667-5.5a2.292 2.292 0 1 0-4.583 0a5.96 5.96 0 0 0-3.667 5.5v4.125a1.833 1.833 0 0 1-1.833 1.833h15.583a1.833 1.833 0 0 1-1.833-1.833" />
    </g>
  ),
  'database-1': streamlineIcon(
    <g fill="none">
      <path fill="#b2b2b2" d="M20.609 3.869v11.478c0 1.585-3.641 2.87-8.13 2.87s-8.131-1.284-8.131-2.87V3.869z" />
      <path fill="#e3e3e3" d="M12.478 3.869h-8.13v11.478c0 1.584 3.64 2.87 8.13 2.87z" />
      <path stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M20.609 3.869v11.478c0 1.585-3.641 2.87-8.13 2.87s-8.131-1.284-8.131-2.87V3.869" />
      <path fill="gray" stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M12.481 6.74c4.49 0 8.13-1.285 8.13-2.87S16.972 1 12.481 1s-8.13 1.285-8.13 2.87s3.64 2.87 8.13 2.87" />
      <path stroke="#191919" strokeLinecap="round" strokeLinejoin="round" d="M20.609 7.695c0 1.585-3.641 2.87-8.13 2.87S4.347 9.28 4.347 7.694m16.262 3.826c0 1.586-3.641 2.87-8.13 2.87s-8.131-1.283-8.131-2.87M6.26 23h11.48m-5.737-4.783V23" />
      <path stroke="#191919" d="M1.717 22.999a.24.24 0 0 1 0-.478m0 .478a.24.24 0 0 0 0-.478m2.392.478a.24.24 0 0 1 0-.478" />
      <path stroke="#191919" d="M4.108 22.999a.24.24 0 0 0 0-.478m15.784.478a.24.24 0 0 1 0-.478" />
      <path stroke="#191919" d="M19.891 22.999a.24.24 0 0 0 0-.478m2.392.478a.24.24 0 0 1 0-.478" />
      <path stroke="#191919" d="M22.282 22.999a.24.24 0 0 0 0-.478" />
    </g>
  ),
};
