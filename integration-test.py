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
      # whole-day closure: request/reservation protection, public availability and no bookings
      closed=(datetime.date.fromisoformat(d)+datetime.timedelta(days=1)).isoformat()
      api('/api/admin/day',{'date':d,'action':'close'},400)
      block=api('/api/admin/day',{'date':closed,'action':'close'})
      assert block['fullDay'] and block['to']-block['from']==86400000
      assert api('/api/admin/day',{'date':closed,'action':'close'})['id']==block['id']
      probe={**order,'date':closed,'time':'12:00'}
      assert api('/api/calendar/month',{**probe,'month':closed[:7]})['days'][closed]=='busy'
      assert api('/api/calendar/day',probe)['times']==[]
      assert api('/api/slots',probe)['times']==[]
      api('/api/book',probe,400)
      api('/api/admin/manual',{**probe,'contact':'Тест','paid':0},400)
      print('PASS: whole-day closure, existing bookings protected, customer and manual bookings rejected')
      # persistent database across restart
      p.terminate();p.wait();p=subprocess.Popen(['node','server.mjs'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
      for _ in range(50):
        try: result=api('/api/admin');break
        except OSError:time.sleep(.1)
      assert len(result['orders'])==2 and result['orders'][0]['status']=='confirmed'; assert api('/api/calendar/day',probe)['times']==[]
      api('/api/admin/day',{'date':closed,'action':'open'})
      assert '12:00' in api('/api/calendar/day',probe)['times']
      print('PASS: SQLite persistence after restart, reopening day')
    finally: p.terminate();p.wait()
if __name__=='__main__':run()
