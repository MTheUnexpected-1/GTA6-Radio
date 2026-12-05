"""Prepare a clean sky plate and transparent airborne objects for the Ocean Drive loop."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parents[1]
source = next((root / 'generated_images').glob('exec-9d*.png'))
image = Image.open(source).convert('RGB')
target = root / 'public' / 'media'
sky = image.copy()
objects = [
    ('helicopter', [(733,101),(775,112),(853,100),(849,107),(811,119),(836,133),(832,149),(809,160),(775,158),(758,152),(751,124),(775,129),(793,120)], (728,96,856,165), (0,73)),
    ('airship', [(1035,130),(1044,118),(1097,101),(1133,98),(1146,94),(1157,104),(1155,126),(1138,137),(1099,149),(1062,150),(1040,145)], (1031,91,1162,153), (6,-59)),
]
for name, points, box, (dx, dy) in objects:
    mask = Image.new('L',image.size)
    ImageDraw.Draw(mask).polygon(points,fill=255)
    layer = image.convert('RGBA')
    layer.putalpha(mask.filter(ImageFilter.GaussianBlur(.7)))
    clean_layer = Image.new('RGBA', image.size)
    clean_layer.paste(layer.crop(box),box[:2])
    clean_layer.save(target / (name+'.webp'),quality=89)
    patch = image.crop((box[0]+dx,box[1]+dy,box[2]+dx,box[3]+dy))
    patchmask = mask.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4)).crop(box)
    sky.paste(patch,box[:2],patchmask)
sky.save(target / 'ocean-motion.webp',quality=91)
