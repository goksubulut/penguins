import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGBA').resize((640,640),Image.LANCZOS); im.save(sys.argv[2])
