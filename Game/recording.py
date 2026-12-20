"""Record Chrome's composite surface at live wall-clock speed, with no game clock overrides."""
import base64,subprocess,tempfile,os,json
from pathlib import Path
class Capture:
    def __init__(self,page,out):
        self.cdp=page.context.new_cdp_session(page);self.output=Path(out).resolve();self.frames=[]
        self.tmp=tempfile.TemporaryDirectory(dir=os.environ.get('TMPDIR'));self.path=Path(self.tmp.name)
        # Tap the same limited stereo bus as the speakers, never a microphone.
        self.page=page
        self.audio_epoch=page.evaluate('''()=>{
          if(sound.state!=='running')throw Error('Start recording after audio unlock');
          const stream=sound.createMediaStreamDestination();mix.output.connect(stream);
          const recorder=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000});
          const chunks=[];recorder.ondataavailable=e=>chunks.push(e.data);
          window.finishCapture=()=>new Promise(resolve=>{
            recorder.onstop=()=>{
              mix.output.disconnect(stream);stream.stream.getTracks().forEach(t=>t.stop());
              const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);
              reader.readAsDataURL(new Blob(chunks,{type:recorder.mimeType}));
            };recorder.stop();
          });
          recorder.start(1000);return (performance.timeOrigin+performance.now())/1000;
        }''')
        self.cdp.on('Page.screencastFrame',self.frame)
        self.cdp.send('Page.startScreencast',dict(format='jpeg',quality=94,everyNthFrame=1))
    def frame(self,e):
        t=e['metadata']['timestamp'];name=f'{len(self.frames):05}.jpg'
        (self.path/name).write_bytes(base64.b64decode(e['data']));self.frames.append((name,t))
        self.cdp.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
    def stop(self):
        self.cdp.send('Page.stopScreencast');self.cdp.remove_listener('Page.screencastFrame',self.frame)
        (self.path/'mix.webm').write_bytes(base64.b64decode(self.page.evaluate('finishCapture()'),validate=True))
        assert len(self.frames)>10
        # At high refresh rates JPEG callbacks can arrive out of order. Use
        # compositor time, keeping the last image for a repeated instant.
        by_time={t:name for name,t in self.frames}
        self.frames=[(by_time[t],t) for t in sorted(by_time)]
        span=self.frames[-1][1]-self.frames[0][1]
        # Avoid repeating the last inter-frame gap at EOF on a static win screen.
        ticks=round(span*60)+1
        with (self.path/'time.ffconcat').open('w') as f:
            f.write('ffconcat version 1.0\n')
            for (name,t),(_,end) in zip(self.frames,self.frames[1:]):
                if end>t:f.write(f'file {name}\noption framerate 1000\nduration {end-t:.6f}\n')
            f.write('file '+self.frames[-1][0]+'\noption framerate 1000\n')
        offset=self.frames[0][1]-self.audio_epoch
        assert -.1<offset<2,('Audio/compositor timebase mismatch',offset)
        subprocess.run(['ffmpeg','-loglevel','error','-y','-safe','0','-i','time.ffconcat',
                        '-ss',str(max(0,offset)),'-i','mix.webm','-map','0:v','-map','1:a',
                        '-vf','fps=60,scale=trunc(iw/2)*2:trunc(ih/2)*2','-frames:v',str(ticks),
                        '-c:v','libx264','-crf','14','-preset','veryfast','-pix_fmt','yuv420p',
                        '-c:a','aac','-b:a','192k','-t',str(ticks/60),'-movflags','+faststart',str(self.output)],cwd=self.path,check=True)
        print('Chrome composite frames',len(self.frames),'wall seconds',span,'source frames/sec',(len(self.frames)-1)/span)
        self.output.with_suffix('.times.json').write_text(json.dumps([t-self.frames[0][1] for _,t in self.frames]));self.tmp.cleanup()
