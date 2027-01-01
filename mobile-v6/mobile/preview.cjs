const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'dist-web');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.css':'text/css','.ttf':'font/ttf','.jpg':'image/jpeg','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2'};
const port=3910;
const server=http.createServer((req,res)=>{
  const reject = code => {res.writeHead(code);res.end()};
  if(req.headers.host!=='127.0.0.1:'+port || !['HEAD','GET'].includes(req.method)) return reject(403);
  let name;
  try {name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)} catch {return reject(400)}
  if(name.includes('\\') || name.includes(':') || name.includes('\0') || name.split('/').includes('..'))return reject(400);
  const target=path.resolve(root,'.'+(path.extname(name)? name : '/index.html'));
  if(!target.startsWith(root+path.sep))return reject(403);
  fs.readFile(target,(err,data)=>{
    if(err)return reject(404);
    res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(data);
  });
});
server.listen(port,'127.0.0.1',()=>{
  console.log('RATATAI  http://127.0.0.1:3910    Ctrl+C to stop');
  if(process.platform==='win32') require('node:child_process').execFile('cmd.exe',['/c','start','','http://127.0.0.1:3910']);
});
