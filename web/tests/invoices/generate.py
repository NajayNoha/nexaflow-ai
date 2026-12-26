from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import ImageReader
from PIL import Image, ImageDraw

base=Path(__file__).parent
lines=["Supplier: Atlas Demo Services","Invoice number: PDF-104","Invoice date: 2026-12-18","Currency: MAD","Subtotal: 1200.00","Tax: 240.00","Total: 1440.00"]
def page(c):
    c.setFillColorRGB(.08,.15,.24)
    c.rect(0,695,595,147,fill=1,stroke=0)
    c.setFillColorRGB(1,1,1)
    c.setFont("Helvetica-Bold",24)
    c.drawString(48,765,"INVOICE")
    c.setFont("Helvetica",11)
    c.drawString(48,730,"NEXAFLOW   /   SYNTHETIC EXAMPLE")
    c.setFillColorRGB(.08,.15,.24)
    for i,line in enumerate(lines):
        c.setFont("Helvetica-Bold" if i==6 else "Helvetica",15)
        c.drawString(48,635-i*56,line)
        c.setStrokeColorRGB(.8,.84,.88)
        c.line(48,617-i*56,547,617-i*56)
    c.setFont("Helvetica",10)
    c.drawString(48,60,"Fictional invoice for testing. No payment due.")
    c.showPage()

for name,count in [("digital",1),("eleven-pages",11)]:
    c=Canvas(str(base/(name+".pdf")),pagesize=(595,842),invariant=1)
    for _ in range(count):
        page(c)
    c.save()
im=Image.new("RGB",(500,700),"white")
draw=ImageDraw.Draw(im)
for i,line in enumerate(lines):
    draw.text((20,50+i*40),line,fill="black")
c=Canvas(str(base/"scan.pdf"),pagesize=(500,700),invariant=1)
c.drawImage(ImageReader(im),0,0)
c.save()
