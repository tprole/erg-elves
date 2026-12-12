# Erg Elves on Firebase: setup

This version has no server to run. Firebase handles logins (Firebase Authentication), the shared data (Firestore) and the web hosting. Everything here fits in Firebase's free Spark plan, so no card is needed.

You do this once, on a computer. It takes about 15 minutes.

## 1. Create the Firebase project

1. Go to https://console.firebase.google.com and sign in with a Google account.
2. Click **Create a project**, name it (for example `erg-elves`) and finish the wizard. Google Analytics can be off.

## 2. Turn on logins

1. In the left menu choose **Build > Authentication** and click **Get started**.
2. Under **Sign-in method** choose **Email/Password**, switch on the first toggle (leave "Email link" off) and save.

## 3. Create the database

1. Choose **Build > Firestore Database** and click **Create database**.
2. Pick a location close to you (for the UK, `eur3` or `europe-west2`). The location cannot be changed later.
3. Choose **Production mode** and finish. The rules in this folder are deployed in step 7.

## 4. Add your web app and copy its config

1. Click the gear icon, then **Project settings**.
2. Under **Your apps** click the web icon `</>`, give it a nickname and register it. You do not need to tick Firebase Hosting here.
3. You will see a `firebaseConfig` block. Copy its values into `public/firebase-config.js`, replacing every `PASTE_...` placeholder. These values are not secrets. The security rules and logins protect your data.

## 5. Create the team code

Anyone who knows this code can join the team, so choose one and share it only with your sister and friends.

1. In **Firestore Database > Data** click **Start collection**.
2. Collection ID: `config`. Document ID: `team`.
3. Add one field: name `code`, type `string`, value your code in **capital letters and numbers**, for example `XMAS26`. Save.

The spelling matters. It must be exactly `config`, `team` and `code`.

## 6. Install the Firebase tool and sign in

You need Node 18 or newer from https://nodejs.org.

    npm install -g firebase-tools
    firebase login

## 7. Deploy

1. Open `.firebaserc` and replace `YOUR-PROJECT-ID` with your project ID (shown in Project settings).
2. From this folder run:

        firebase deploy --only firestore:rules,hosting

3. If it says Hosting is not set up for the project, run `firebase init hosting` once. Answer **No** when asked to overwrite `public/index.html` or to set up a single-page app, keep `public` as the public directory, then run the deploy again.

When it finishes it prints a Hosting URL such as `https://erg-elves.web.app`.

## 8. Join

1. Open the URL on your phone and tap **New here? Join the team**.
2. Enter your name, email, a password (8 or more characters), the team code and a colour.
3. Send your sister the URL and the team code. She joins the same way.
4. Use **Add to Home Screen** in the phone browser menu to get an app icon.

## Everyday things

- **Forgotten password:** tap **Forgot password?** on the login screen. Firebase emails a reset link.
- **Add more people:** send them the URL and team code.
- **Change the team code:** edit the `code` field in Firestore. People already in stay in.
- **Remove someone:** delete them under Authentication > Users, then delete their document under the `users` collection and any `logs` documents with their `uid` in Firestore. Members cannot delete other people's data from the app.
- **Backup:** Edit (on your card) > Account > Download a backup.
- **Change workouts and points:** the numbers are at the top of `public/app.js`. Run the deploy command again after editing.
- **Update the app:** run `firebase deploy --only hosting`.

## How the data is protected

`firestore.rules` is what keeps your data private.

- Only people who joined with the team code can read anything.
- Joining checks the code against `config/team`. A wrong code is refused and the half-made login is removed.
- You can only add or delete your own workouts and edit your own name and colour.
- A workout must be one of the four types and have a valid date.

Anyone can technically create a login with an email address, but without the team code they cannot see or change anything.

## If something goes wrong

| What you see | What to check |
|---|---|
| "Firebase is not set up yet" | `public/firebase-config.js` still has `PASTE_` placeholders, or you have not redeployed after editing it. |
| "Email and password sign-in is not switched on" | Step 2. |
| "That team code is not right" with the correct code | The `config/team` document must exist with a string field `code` in capitals, and the rules must be deployed (step 7). |
| Blank page, nothing loads | Open the browser console. A message about a blocked script means the `Content-Security-Policy` header in `firebase.json` needs the host named in the message. |

## Honest limits of what was tested

The app screens and logic were tested against a simulated Firebase here: joining, the wrong-code case, two people syncing, deleting, editing a name, changing a password, logout and login. The security rules and the real Firebase service could not be tested from where this was built, so please do a quick check with two accounts after your first deploy.
