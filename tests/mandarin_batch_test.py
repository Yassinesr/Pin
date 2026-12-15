import json,sys,tempfile,unittest,subprocess
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import mandarin_batch as m
class TestBatch(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(setattr,m,'D',m.D)
        self.root=Path(tmp.name)
        m.D=self.root/'private-audio/elevenlabs'
        m.D.mkdir(parents=True)
        self.lines=['要不要加点糖？','要不要加点糖?','要不要加点糖！']
        self.rows=[dict(text=t,spoken=t,id=m.sha(t.encode())) for t in self.lines]
        (m.D/'queue.json').write_text(json.dumps(self.rows[:2]))
    def test_dedup(self):
        batch=m.plan(self.rows,10,10)[0]
        self.assertEqual([len(x['items']) for x in batch],[2,1])
        (m.D/(self.rows[0]['id']+'.pending')).touch()
        self.assertEqual(m.plan(self.rows[:2],10,10),[])
    def test_changed(self):
        self.rows[0]['id']='x'
        with self.assertRaises(ValueError):m.plan(self.rows,10,10)
    def test_paid(self):
        p=self.root/'master.mp3'
        p.write_bytes(b'fixture')
        batch=m.plan(self.rows[:2],10,10)[0]
        meta=dict(id='job',prompt=self.lines[0],model='fixture')
        m.receipt(batch,p,meta)
        m.receipt(batch,p,meta)
        self.assertFalse(m.plan(self.rows[:2],10,10))
        self.assertRaises(ValueError,m.receipt,batch,p,dict(meta,prompt='wrong'))
        subprocess.run([sys.executable,Path(m.__file__).with_name('mandarin-render.py'),'--characters','100'],cwd=self.root,check=True)
    def test_quarantine(self):
        (self.root/'review.json').write_text(json.dumps([dict(qc=dict(hold=True))]))
        m.stage(self.root)
        self.assertFalse(list(m.D.glob('*.mp3')))
if __name__=='__main__':unittest.main()
