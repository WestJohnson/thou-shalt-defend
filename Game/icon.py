from pathlib import Path as P
from PIL import Image,ImageOps,ImageEnhance
import json
base=P('Native/Assets.xcassets');icon=base/'AppIcon.appiconset';icon.mkdir(parents=True,exist_ok=True)
bg=ImageOps.fit(Image.open('Art/sky0.webp').convert('RGB'),(1024,1024));bg=ImageEnhance.Brightness(bg).enhance(.65)
eye=Image.open('Art/hero3.webp').convert('RGBA').resize((1320,1320),Image.Resampling.LANCZOS);bg.paste(eye,(-148,-155),eye);bg.save(icon/'AppIcon.png')
info={'author':'xcode','version':1};(base/'Contents.json').write_text(json.dumps({'info':info}));(icon/'Contents.json').write_text(json.dumps({'images':[{'idiom':'universal','platform':'ios','filename':'AppIcon.png','size':'1024x1024'}],'info':info}))
