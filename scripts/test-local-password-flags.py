import os, subprocess, json, secrets, tempfile, socketserver, threading, time, urllib.request, re
from email.parser import BytesParser
from pathlib import Path

NAME = 'loft-auth-222-strict-local'
LOCAL_AUTH = 'supabase_auth_loft-security-keys'
ROOT = Path(__file__).resolve().parents[1]
def call(*args, **kw): return subprocess.run(list(args),capture_output=True,check=True,**kw).stdout
assert call('docker','context','inspect','--format','{{.Endpoints.docker.Host}}').strip().startswith(b'unix://')
assert call('docker','port','supabase_kong_loft-security-keys','8000/tcp').strip()==b'127.0.0.1:56421'
container=json.loads(call('docker','inspect',LOCAL_AUTH))[0]
assert list(container['NetworkSettings']['Networks'])==['loft-security-keys-loopback']
original=dict(e.split('=',1) for e in container['Config']['Env'])
assert 'supabase_db_loft-security-keys' in original['GOTRUE_DB_DATABASE_URL']
status=json.loads(call('supabase','--workdir','/private/tmp/loft-security-keys','status','-o','json'))
with tempfile.TemporaryDirectory(prefix='loft-auth-222-strict-') as scratch:
 capture=Path(scratch)/'message'
 class SMTP(socketserver.StreamRequestHandler):
  def handle(self):
   self.wfile.write(b'220 localhost fixture SMTP\r\n'); accepted=False
   for raw in self.rfile:
    line=raw.decode('utf-8','replace').strip()
    verb=line.split(' ',1)[0].upper() if line else ''
    if verb in ('EHLO','HELO'): self.wfile.write(b'250 localhost\r\n')
    elif verb=='RCPT':
     accepted='@example.test>' in line.lower()
     self.wfile.write(b'250 local fixture only\r\n' if accepted else b'550 synthetic recipients only\r\n')
    elif verb=='DATA' and accepted:
     self.wfile.write(b'354 end with dot\r\n')
     msg=b''
     for body in self.rfile:
      if body==b'.\r\n': break
      msg+=body
     mail=BytesParser().parsebytes(msg)
     part=[p.get_payload(decode=True) or b'' for p in mail.walk() if p.get_content_maintype()=='text']
     texts=b'\n'.join(part)
     matches=set(re.findall(rb'(?<!\d)[0-9]{8}(?!\d)',texts))
     if len(matches)==1:
      capture.write_bytes(next(iter(matches))); capture.chmod(0o600)
     self.wfile.write(b'250 local capture\r\n')
    elif verb=='QUIT':
     self.wfile.write(b'221 done\r\n');break
    else: self.wfile.write(b'250 ok\r\n')
 with socketserver.TCPServer(('127.0.0.1',56591),SMTP) as smtp:
  threading.Thread(target=smtp.serve_forever,daemon=True).start()
  cfg={
   'GOTRUE_DB_DRIVER':'postgres','GOTRUE_DB_DATABASE_URL':original['GOTRUE_DB_DATABASE_URL'],
   'GOTRUE_DB_AUTOMIGRATE':'false','GOTRUE_DB_MAX_POOL_SIZE':'2',
   'GOTRUE_SITE_URL':'http://127.0.0.1:56590','API_EXTERNAL_URL':'http://127.0.0.1:56590',
   'GOTRUE_API_HOST':'0.0.0.0','GOTRUE_API_PORT':'9999','GOTRUE_JWT_SECRET':secrets.token_hex(48),
   'GOTRUE_JWT_AUD':'authenticated','GOTRUE_JWT_EXP':'3600','GOTRUE_JWT_DEFAULT_GROUP_NAME':'authenticated',
   'GOTRUE_DISABLE_SIGNUP':'true','GOTRUE_EXTERNAL_EMAIL_ENABLED':'true',
   'GOTRUE_MFA_TOTP_VERIFY_ENABLED':'true','GOTRUE_MFA_TOTP_ENROLL_ENABLED':'true',
   'GOTRUE_SECURITY_UPDATE_PASSWORD_REQUIRE_REAUTHENTICATION':'true',
   'GOTRUE_SECURITY_UPDATE_PASSWORD_REQUIRE_CURRENT_PASSWORD':'true',
   'GOTRUE_PASSWORD_MIN_LENGTH':'14','GOTRUE_MAILER_OTP_LENGTH':'8',
   'GOTRUE_SMTP_HOST':'host.docker.internal','GOTRUE_SMTP_PORT':'56591',
   'GOTRUE_SMTP_ADMIN_EMAIL':'auth@example.test','GOTRUE_SMTP_SENDER_NAME':'LOFT Fixture',
   'GOTRUE_SMTP_MAX_FREQUENCY':'1s','GOTRUE_LOG_LEVEL':'warn',
  }
  envfile=Path(scratch)/'auth.env'
  envfile.write_text(''.join(f'{k}={v}\n' for k,v in cfg.items()));envfile.chmod(0o600)
  made=False
  try:
   call('docker','run','--rm','-d','--name',NAME,'--network','loft-security-keys-loopback','-p','127.0.0.1:56590:9999','--env-file',str(envfile),'public.ecr.aws/supabase/gotrue:v2.198.0','auth')
   made=True
   for _ in range(40):
    try:
     with urllib.request.urlopen('http://127.0.0.1:56590/health',timeout=.5) as h: break
    except Exception: time.sleep(.25)
   else:
    print('Local strict Auth did not become ready')
    raise SystemExit(1)
   environ={**os.environ,'LOCAL_OWNER_KEY':status['SECRET_KEY'],'LOCAL_MAIL_CAPTURE':str(capture)}
   raise SystemExit(subprocess.run(['node','--input-type=module','-'],cwd=ROOT,input=(ROOT/'scripts/test-local-password-flags.mjs').read_bytes(),env=environ).returncode)
  finally:
   if made: subprocess.run(['docker','stop',NAME],capture_output=True)
