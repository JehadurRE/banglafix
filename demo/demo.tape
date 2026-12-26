# Paste Bijoy text and get clean Unicode Bangla back, with a diff.
# The pasted line converts to:
#   আমার সোনার বাংলা। আমরা বন্ধুরা শিক্ষা কেন্দ্র যাই।
# (conjuncts বন্ধুরা / শিক্ষা / কেন্দ্র included on purpose)
# Record from the repo root:
#   npm ci && npm run build
#   npx rolltape@0.2.1 run demo/demo.tape --serve "npx vite preview --port 4173 --host 127.0.0.1"
Output docs/demo.gif docs/demo.png

Set Viewport 1104x820
Set Fps 12
Set Theme light
Set Locale bn
Set Padding 40
Set WindowFrame browser
Set Cursor smooth
Set AutoZoom false
Set CaptionStyle lower-third
Set MaxGifSize 4MB
Set Background linear-gradient(145deg, #fdf2f8 0%, #fdf8f2 55%, #ecfdf5 100%)

Goto http://127.0.0.1:4173/
Wait "BanglaFix"
Sleep 700ms
Caption "Paste Bijoy or messy Bangla" 1300ms
Click "#paste"
Type "#paste" "Avgvi ‡mvbvi evsjv| Avgiv eÜziv wkÿv †K›`ª hvB|" 32ms
Sleep 400ms
Caption "Old Bijoy encoding, pasted as-is" 1300ms
Click "ঠিক করুন / Fix my Bangla"
Wait "Bijoy ধরা পড়েছে"
Sleep 700ms
Caption "Clean Unicode, with a before/after diff" 1600ms
Scroll down 430
Sleep 900ms
Caption "Conjuncts intact in the fixed text" 1700ms
Hover "#fixed"
Sleep 900ms
Screenshot
Sleep 500ms
