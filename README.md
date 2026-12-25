# Bonafide Maker

Makes bonafide certificates for Eaglewood Polytechnic Institute in the college's own format. Download them as PDF, PNG or JPG. It runs entirely in the browser: student details are not uploaded or saved.

## Try it on this computer

Double-click `index.html`.

## Put it on GitHub Pages

Do this on a computer.

1. Sign in at github.com. Click **+**, then **New repository**.
2. Name it `bonafide-maker`, choose **Public**, and click **Create repository**. A free account needs a public repository for Pages.
3. Click **uploading an existing file**.
4. Drag in these eleven files, then click **Commit changes**: `index.html`, `style.css`, `app.js`, `courses.js`, `logo.js`, `lock.js`, `locked.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `README.md`.
5. Open **Settings**, then **Pages**. Under **Branch**, choose `main` and `/ (root)`, then click **Save**.
6. Wait a few minutes. The site opens at `https://YOUR-USERNAME.github.io/bonafide-maker/`.

**Never upload the seal, the Principal's stamp or signature as pictures, or any student's photo.** Anyone can open the repository and the site. The seal and stamp are inside `locked.js`, which can't be opened without the ID and password. To make it again, open the app on the Mac, choose the pictures, click **Lock for the website**, write down the new password, and upload the new `locked.js`.

## Set it up on your phone

1. Open the site's link in Safari on an iPhone, or Chrome on Android.
2. Add it to the home screen. iPhone: **Share**, then **Add to Home Screen**. Android: the **⋮** menu, then **Add to Home screen** or **Install app**.
3. Open it **from the new icon**, not from the browser. On an iPhone the two do not share saved pictures.
4. Type the ID and password, then tap **Log in**. This is needed only once. On a shared computer, use a private window or click **Log out** when you finish.

For good pictures, stamp on plain white paper, keep the signature just above the stamp without touching it, photograph from straight above without shadows, and crop so that only the stamp and white paper show. The white paper is removed automatically.

The pictures stay on the phone. Removing the app or clearing the browser's data deletes them, so keep the originals somewhere private. Lock the phone, because anyone using it could make certificates.

## Make a certificate

1. Fill in the form and check the details against the college records.
2. Add the student's photo, or take one with the camera. Move the frame over the face, drag a corner to resize it, and tap **Done**. **Crop photo** opens it again. The seal is printed only when there is a photo.
3. Tap **Save or share PDF**. The phone then offers to save, print or send it. On a computer the button downloads the file.
4. To upload it to a site such as MahaDBT, tick **Small file** first. The PDF or JPG is then under 250 KB. Leave it off for printing.
5. Print on A4 at 100% or "Actual size".
6. Tap **Next student**. Diploma or B.Tech, the course, year and date stay the same for the next one.

## Change something

On GitHub, open the file, click the pencil, edit it and commit.

| To change | Edit |
|---|---|
| The courses | `courses.js` |
| The heading on B.Tech certificates | `BTECH`, near the top of `app.js` |
| The last academic year in the list | `LAST_ACADEMIC_YEAR`, near the top of `app.js` |
| The address, phone or codes | `COLLEGE`, at the top of `app.js` |
| The wording | `wording`, near the top of `app.js` |
| The ink colours of the Principal's signature and stamp | `SIGN_COLOUR` and `STAMP_COLOUR`, near the top of `app.js` |
