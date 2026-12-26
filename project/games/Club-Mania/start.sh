#!/data/data/com.termux/files/usr/bin/bash
cd "$(dirname "$0")" || exit 1
echo "============================================"
echo "  CLUB MANIA — LOCAL TEST SERVER"
echo "  Buka di Browser Tablet: http://localhost:8080"
echo "  Tekan CTRL+C untuk menghentikan server"
echo "============================================"
if command -v python >/dev/null 2>&1; then
  exec python -m http.server 8080
elif command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server 8080
else
  exec node -e "
const http=require('http'),fs=require('fs'),path=require('path');
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
http.createServer((req,res)=>{
  const p=path.join('.',req.url==='/'?'index.html':req.url.split('?')[0]);
  fs.readFile(p,(e,d)=>{if(e){res.writeHead(404);res.end('Not found');return;}res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(d);});
}).listen(8080,()=>console.log('Serving on http://localhost:8080'));
"
fi
