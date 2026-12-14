# הבדיקות של אפליקציית החבורה

רצות לפני **כל** תיוג גרסה: `bash tools/test.sh`. אם משהו נכשל – לא מתייגים.

## איך זה עובד
- `harness.js` מרים שרת מקומי ל־`index.html` ומגיש את `mock-ext.js` במקום `ext.js` – "Firebase מדומה" שהנתונים שלו
  יושבים בתהליך הבדיקה. כך כמה "מכשירים" (מנחה, שחקנים, טלפון, טאבלט) חולקים שרת אחד, בלי לגעת בנתונים אמיתיים ובלי עלות.
- כל מכשיר הוא `H.device(name,{user,w,h,dark,hash})` עם אחסון משלו. `p.E("...")` מריץ קוד בתוך האפליקציה עצמה.
- מתגים בדף: `window.__offline=true` (אין שרת), `SW_EXT.__kill()` (החיבור מת בשקט, כמו אחרי שינה), `SW_EXT.reconnect()`.
- עזרים: `newGame`, `join`, `openSet`, `shot` (צילום ל־`tests/shots/`), `until` (מחכה לתנאי), `wait`.
- כל קובץ הוא `suite(...)` עם `T.check(name, ok, info)`; שגיאות בדף נכשלות אוטומטית.

## שלוש שכבות
- `smoke/` – כל מסך נפתח: מחשב/טלפון, בהיר/כהה, מנחה/שחקן, עם צילומים.
- `features/` – קובץ לכל תחום/פיצ'ר. **כל פיצ'ר חדש מגיע עם בדיקות כאן.**
- `bugs/` – קובץ לכל באג: `YYYY-MM-DD-short-name.test.js`, עם תיאור הבאג ובאיזו גרסה תוקן.
  **כל באג שנמצא מקבל בדיקה שנכשלת לפני התיקון ועוברת אחריו.**

## הרצה
- הכול: `bash tools/test.sh` · רק חלק: `bash tools/test.sh bugs` · קובץ אחד: `cd tests && node features/side-menu.test.js`
- דפדפן: `SW_CHROME` (ברירת מחדל: הכרומיום של סביבת Claude).

## ב־GitHub
- בכל דחיפה ל־main רץ `Tests and tag` (‏.github/workflows/tag-version.yml): בנייה, בדיקה ש־index.html נבנה מ־src/app.html, וכל הבדיקות.
  קומיט "Version X.YY" מקבל תג ו־release **רק אם הבדיקות עברו**. צילומי המסך נשמרים 14 יום (Artifacts של הריצה).
- כשריצה נכשלת, GitHub שולח מייל לבעל המאגר (ברירת המחדל: Settings › Notifications › Actions).
  Claude בודק את תוצאת הריצה אחרי כל דחיפה (`gh run watch`) ולפני כל דיווח על תיוג.
- קובץ שנתקע נעצר אחרי 200 שניות (SW_FILE_LIMIT) ונספר ככישלון.
