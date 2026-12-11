# مصادر الصور وحقوقها

كل الصور في `assets/images/` صور توضيحية من مكتبة **Pexels**، مرخّصة بموجب
[Pexels License](https://www.pexels.com/license/) — استخدام تجاري مجاني، بدون شرط ذكر المصدر
(الذكر هنا للتوثيق). الصور **مش** من شغل ذوق، وبتتوضيح ده مكتوب تحت قسم «إحساس ذوق» في الرئيسية
وفي نص بديل كل صورة.

ممنوع في ترخيص Pexels: بيع الصورة كما هي، أو الإيحاء بأن أشخاصًا أو علامات ظاهرة في الصور
بتوصي بخدمة معيّنة. الصور المختارة مفيهاش وجوه واضحة ولا علامات تجارية ولا مياه.

| الملف | الموضوع | صفحة المصدر | الترخيص |
|---|---|---|---|
| `chalet-villa-dusk.webp` | فيلا حجرية بإضاءة دافئة ومسبح وقت الغروب | https://www.pexels.com/photo/a-luxury-villa-with-a-swimming-pool-at-dusk-28054849/ | Pexels License |
| `living-dark-wood.webp` | صالة معاصرة بألوان داكنة وخشب دافئ | https://www.pexels.com/photo/modern-minimalist-living-room-with-black-sofa-34549316/ | Pexels License |
| `villa-pool-evening.webp` | انعكاس فيلا على مسبح في المساء | https://www.pexels.com/photo/luxury-villa-reflected-in-evening-pool-40986319/ | Pexels License |
| `living-marble-wall.webp` | ريسبشن بجدار رخامي وستائر خفيفة | https://www.pexels.com/photo/modern-design-living-room-with-marble-wall-accent-6920454/ | Pexels License |
| `bath-marble-white.webp` | حمام حديث بالرخام الأبيض وحوض مزدوج | https://www.pexels.com/photo/light-bathroom-in-modern-apartment-7534565/ | Pexels License |
| `faucet-gold-marble.webp` | خلاط ذهبي على رخام داكن | https://www.pexels.com/photo/modern-gold-faucet-on-luxurious-marble-countertop-29544762/ | Pexels License |
| `marble-texture.webp` | تفصيل قريب لسطح رخام داكن | https://www.pexels.com/photo/close-up-of-stone-surface-18624454/ | Pexels License |
| `terrace-loungers-dusk.webp` | تراس فيلا بكراسي استرخاء ومسبح وقت الغروب | https://www.pexels.com/photo/luxurious-villa-with-pool-at-dusk-35060260/ | Pexels License |

## طريقة التجهيز

نزّلت النسخ الأصلية من `images.pexels.com` بعرض 1600px، ثم صُغّرت إلى 1400px كحد أقصى،
وحُوّلت إلى WebP بجودة 80 مع إزالة الميتاداتا (بأمر `magick -resize -strip -quality 80`).
إجمالي حجم الصور الثمانية أقل من 1.2 ميجابايت.

## استبدالها بصور حقيقية

لما تتوفر صور من شغل ذوق:
1. حط الصور في `assets/images/` بنفس الأسماء (أو أسماء جديدة) بصيغة WebP.
2. عدّل المسارات والنص البديل في `data/content.json` أو من لوحة التحكم.
3. شيل سطر الإخلاء اللي تحت قسم «إحساس ذوق» من `editorial.note` في `content.json`،
   لأن الصور بقت حقيقية.
