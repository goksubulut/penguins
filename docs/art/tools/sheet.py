import sys
from PIL import Image
names=['yavru','penguen','imparator']
ims=[Image.open('/home/user/penguins/public/assets/ui/card_level_%s.webp'%n).convert('RGBA') for n in names]
ims.append(Image.open(sys.argv[1]).convert('RGBA'))
s=Image.new('RGBA',(640*4,640),(200,220,235,255))
for i,im in enumerate(ims): s.alpha_composite(im,(640*i,0))
s.save(sys.argv[2])
s.resize((1280,320)).save(sys.argv[2].replace('.png','_small.png'))
