import json, urllib.request, urllib.error, datetime, os, subprocess, tempfile, time

def run():
  with tempfile.TemporaryDirectory() as d:
    env={**os.environ,'DEMO_MODE':'1','NODE_ENV':'development','PORT':'18765','DB_PATH':d+'/test.sqlite'}
    p=subprocess.Popen(['node','server.mjs'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    def api(path,data=None,expected=200):
      req=urllib.request.Request('http://127.0.0.1:18765'+path,data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json'})
      try:
        with urllib.request.urlopen(req,timeout=5) as r: status=r.status; out=json.load(r)
      except urllib.error.HTTPError as e: status=e.code; out=json.load(e)
      assert status==expected,(path,status,out); return out
    try:
      for _ in range(50):
        try: api('/health');break
        except OSError:time.sleep(.1)
      else: raise RuntimeError('server not started')
      init=api('/api/init');assert init['admin'] and not init['games']; g=api('/api/admin/game',{'name':'Тест','description':'Тестовая игра','formats':['Своя игра','Классический квиз','Раунд со ставками'],'visible':True});assert api('/api/init')['games'][0]['id']==g['id'];d=(datetime.date.today()+datetime.timedelta(days=45)).isoformat();order={'players':16,'game':g['id'],'rounds':['Своя игра','Классический квиз','Раунд со ставками'],'location':'local','date':d,'time':'12:00','address':'Тестовая площадка','contact':'Тестовый контакт'};assert '12:00' in api('/api/slots',order)['times'];o=api('/api/book',order,201);assert o['total']==18000 and o['deposit']==9000 and o['status']=='request';api('/api/admin/order',{'id':o['id'],'action':'hold'});assert '12:00' not in api('/api/slots',order)['times'];api('/api/admin/order',{'id':o['id'],'action':'confirm','paid':8999},400);assert api('/api/admin/order',{'id':o['id'],'action':'confirm','paid':9000})['status']=='confirmed';api('/api/book',order,400);assert '15:00' in api('/api/slots',order)['times'];order['time']='15:00';api('/api/book',order,201);assert len(api('/api/mine'))==2;print('PASS: catalog, quote, booking, hold, deposit validation, confirmation, conflict protection, second booking')
      # persistent database across restart
      p.terminate();p.wait();p=subprocess.Popen(['node','server.mjs'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
      for _ in range(50):
        try: result=api('/api/admin');break
        except OSError:time.sleep(.1)
      assert len(result['orders'])==2 and result['orders'][0]['status']=='confirmed'; print('PASS: SQLite persistence after restart')
    finally: p.terminate();p.wait()
if __name__=='__main__':run()
