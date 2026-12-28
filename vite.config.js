import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fetchGoogleDriveXlsxBuffer } from './api/fetch-gdrive-xlsx.js';

function localGdriveProxyPlugin() {
  return {
    name: 'local-gdrive-xlsx-proxy',
    configureServer(server) {
      server.middlewares.use('/api/fetch-gdrive-xlsx', async (req, res) => {
        try {
          const parsed = new URL(req.url || '/', 'http://localhost');
          const rawUrl = parsed.searchParams.get('url') || parsed.searchParams.get('fileId') || '';
          const result = await fetchGoogleDriveXlsxBuffer(rawUrl);
          if (!result.ok) {
            res.statusCode = result.status;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: result.error }));
            return;
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          res.setHeader('Cache-Control', 'no-store');
          res.end(result.buffer);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: err?.message || 'Internal error' }));
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localGdriveProxyPlugin()],
});
