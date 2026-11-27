import { createServer } from 'node:http';

const origin = 'http://localhost:5500';
const secureHealth = 'http://localhost:5174/api/health';
const page = `<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TC08 · Minh họa CORS</title>
<style>
  :root { font: 16px/1.6 system-ui, sans-serif; color: #1c2b36; background: #edf2f4 }
  body { margin: 0; padding: 42px 20px }
  main { max-width: 1050px; margin: auto }
  h1 { font-size: clamp(1.8rem, 5vw, 3rem); line-height: 1.15; margin: 8px 0 }
  h2 { font-size: 1.2rem; margin: 0 0 12px }
  p { margin: 0 0 16px }
  .intro { margin: 0 0 24px }
  .label { color: #3c6172; font-weight: 650; font-size: .9rem }
  .panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 350px), 1fr)); gap: 16px }
  section { background: white; border: 1px solid #d3dee4; border-radius: 12px; padding: 20px }
  button { font: inherit; font-weight: 650; color: white; background: #205779; border: 0; padding: 9px 14px; border-radius: 7px; cursor: pointer }
  button:disabled { opacity: .65 }
  [role=status] { margin-top: 14px }
  table { width: 100%; border-collapse: collapse; text-align: left }
  th, td { padding: 6px; border-bottom: 1px solid #d3dee4 }
  code { overflow-wrap: anywhere }
</style>
<main>
  <p class="label">BookGuard · Anh Thuan · TC08</p>
  <h1>Minh họa kiểm soát CORS</h1>
  <p class="intro">Phần Baseline dùng đơn hàng mẫu. Phần Secure kiểm tra response công khai từ <code>/api/health</code>.</p>
  <div class="panels">
    <section>
      <h2>Baseline · Dữ liệu minh họa</h2>
      <button id="show-example">Hiện đơn hàng mẫu</button>
      <table id="sample-orders" hidden>
        <thead><tr><th>Mã đơn mẫu</th><th>Tổng tiền</th><th>Trạng thái</th></tr></thead>
        <tbody>
          <tr><td>MẪU-001</td><td>185.000 ₫</td><td>Hoàn tất</td></tr>
          <tr><td>MẪU-002</td><td>328.000 ₫</td><td>Đang giao</td></tr>
          <tr><td>MẪU-003</td><td>249.000 ₫</td><td>Chờ xác nhận</td></tr>
        </tbody>
      </table>
    </section>
    <section>
      <h2>Secure · Kiểm tra CORS trên API health</h2>
      <p>Origin của trình duyệt là <code>http://localhost:5500</code>.</p>
      <button id="check-secure">Kiểm tra Secure</button>
      <p id="secure-status" role="status"></p>
    </section>
  </div>
</main>
<script>
  document.getElementById('show-example').onclick = () => {
    document.getElementById('sample-orders').hidden = false;
  };
  const check = document.getElementById('check-secure');
  const status = document.getElementById('secure-status');
  check.onclick = async () => {
    check.disabled = true;
    status.textContent = 'Đang kiểm tra…';
    try {
      const response = await fetch('/secure-health', { credentials: 'omit' });
      const headers = await response.json();
      if (!response.ok || headers.status !== 200) {
        status.textContent = 'Secure chưa trả HTTP 200 ở /api/health. Chưa kết luận CORS.';
        return;
      }
      const allowed = headers.allowedOrigin;
      let readable = false;
      try {
        const checked = await fetch(${JSON.stringify(secureHealth)}, {
          credentials: 'omit', signal: AbortSignal.timeout(5000)
        });
        await checked.json();
        readable = true;
      } catch {}
      const header = 'HTTP 200 · Access-Control-Allow-Origin: ' + (allowed || 'không có');
      if (readable) {
        status.textContent = header + ' · Trình duyệt đọc được API health.';
      } else if (allowed !== location.origin && allowed !== '*') {
        status.textContent = header + ' · Header không cấp quyền đọc cho cổng 5500.';
      } else {
        status.textContent = header + ' · Trình duyệt không đọc được API health. Chưa xác định nguyên nhân.';
      }
    } catch {
      status.textContent = 'Không kiểm tra được API health. Hãy xem trạng thái cổng 5174.';
    } finally {
      check.disabled = false;
    }
  };
</script>
</html>`;

const server = createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(page);
    return;
  }
  if (req.method === 'GET' && req.url === '/secure-health') {
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    try {
      const response = await fetch('http://127.0.0.1:5174/api/health', {
        headers: { Origin: origin },
        credentials: 'omit',
        redirect: 'error',
        signal: AbortSignal.timeout(3500)
      });
      res.end(JSON.stringify({
        status: response.status,
        allowedOrigin: response.headers.get('access-control-allow-origin')
      }));
      await response.body?.cancel();
    } catch {
      if (!res.writableEnded) {
        res.statusCode = 502;
        res.end(JSON.stringify({ error: 'Secure health unavailable' }));
      }
    }
    return;
  }
  res.writeHead(404).end();
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Cổng 5500 đã được một dịch vụ khác sử dụng.' : error.message);
  process.exitCode = 1;
});
server.listen(5500, '127.0.0.1', () => console.log('TC08 · Minh họa CORS đang chạy tại ' + origin));
