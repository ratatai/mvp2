import { it, expect, vi, afterEach } from 'vitest';
import { POST } from '@/app/api/tire-photo/route';
import { getSessionUser } from '@/lib/supabase/server';
vi.mock('@/lib/supabase/server', () => ({ getSessionUser: vi.fn() }));

function request(photo = 'data:image/jpeg;base64,/9j/AAAA') {
  const body = JSON.stringify({photos:[photo],note:'4 x 40 EUR'});
  return new Request('https://example.test/api/tire-photo', {
    method:'POST', body,
    headers:{'content-type':'application/json','content-length':String(body.length),'x-ratatai':'photo'}
  });
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
it('blocks anonymous users, other sellers and remote URLs before sending data', async () => {
  const call = vi.fn();
  vi.stubGlobal('fetch',call);
  vi.stubEnv('RATATAI_PILOT_ID','pilot');
  vi.stubEnv('OPENAI_API_KEY','mock');
  vi.mocked(getSessionUser).mockResolvedValueOnce(null).mockResolvedValueOnce({id:'other',email:null}).mockResolvedValueOnce({id:'pilot',email:null});
  expect((await POST(request())).status).toBe(403);
  expect((await POST(request())).status).toBe(403);
  expect((await POST(request('https://example.test/file.jpg'))).status).toBe(400);
  expect(call).not.toHaveBeenCalled();
});
it('returns only draft values and limits repeated API calls', async () => {
  vi.stubEnv('RATATAI_PILOT_ID','pilot');
  vi.stubEnv('OPENAI_API_KEY','mock');
  vi.mocked(getSessionUser).mockResolvedValue({id:'pilot',email:null});
  const call = vi.fn().mockResolvedValue(Response.json({choices:[{finish_reason:'stop',message:{
    content:JSON.stringify({brand:'Kleber',unit_eur:40,quantity:4,status:'active'})
  }}]}));
  vi.stubGlobal('fetch',call);
  expect(await (await POST(request())).json()).toEqual({values:{brand:'Kleber',quantity:'4',price:'160'},unit:40});
  expect((await POST(request())).status).toBe(429);
  expect(call).toHaveBeenCalledTimes(1);
});
