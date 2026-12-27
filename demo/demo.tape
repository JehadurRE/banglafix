# Paste Bijoy text and get clean Unicode Bangla back, with a diff.
# The pasted line converts to:
#   আমার সোনার বাংলা। আমরা বন্ধুরা শিক্ষা কেন্দ্র যাই।
# (conjuncts বন্ধুরা / শিক্ষা / কেন্দ্র included on purpose)
# Record from the repo root:
#   npm ci && npm run build
#   npx rolltape@0.6.0 run demo/demo.tape --serve "npx vite preview --port 4173 --host 127.0.0.1"
Output docs/demo.gif docs/demo.png docs/demo.html

Set Viewport 1104x820
Set Fps 12
Set Theme light
Set Locale bn
Set Padding 40
Set WindowFrame browser
Set Cursor smooth
Set Motion spring
Set Scale 2
Set AutoZoom false
Set CaptionStyle lower-third
Set MaxGifSize 4MB
Set Background linear-gradient(145deg, #fdf2f8 0%, #fdf8f2 55%, #ecfdf5 100%)

TitleCard "BanglaFix" "বিজয় থেকে পরিষ্কার ইউনিকোড বাংলা" 1400ms
Chapter "Paste Bijoy"
Goto http://127.0.0.1:4173/
Wait "BanglaFix"
Sleep 700ms
Caption "বিজয় বা এলোমেলো বাংলা পেস্ট করুন" 1300ms
Click "#paste"
Type "#paste" "Avgvi ‡mvbvi evsjv| Avgiv eÜziv wkÿv †K›`ª hvB|" 32ms
Sleep 400ms
Caption "পুরনো বিজয় এনকোডিং, যেমন আছে তেমনই" 1300ms
Chapter "Fix"
Click "ঠিক করুন / Fix my Bangla"
Wait "Bijoy ধরা পড়েছে"
Sleep 700ms
Caption "পরিষ্কার ইউনিকোড, আগে-পরের ডিফসহ" 1600ms
Scroll down 430
Sleep 900ms
Chapter "Clean Unicode"
Caption "যুক্তাক্ষর ঠিকঠাক — বন্ধুরা, শিক্ষা, কেন্দ্র" 1700ms
Highlight "#fixed" 1400ms
Screenshot
Sleep 500ms
OutroCard "BanglaFix" "আমার সোনার বাংলা — পরিষ্কার ইউনিকোডে" 1200ms
