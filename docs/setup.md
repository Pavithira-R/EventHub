# Setup guide

EventHub has two parts that run side by side:

- **Mobile app** in the main folder: React Native with Expo
- **Backend** in `backend/`: Express API with a PostgreSQL database

## Requirements

- Node.js 22.13 or newer (22.x or 24.x)
- PostgreSQL, running on your computer
- One of: a phone with Expo Go, an Android emulator, or a browser

## 1. Backend

Run these commands in the `backend` folder.

1. Install the packages:

   ```
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in two values:

   | Setting | Value |
   | --- | --- |
   | `DATABASE_URL` | Replace `YOUR_PASSWORD` with your PostgreSQL password. Write symbols in encoded form, for example `%40` for `@`. |
   | `JWT_SECRET` | A private random text of at least 32 characters. The file shows a command that creates one. |

   Never commit `.env`. Git already ignores it.

3. Create the database and its tables:

   ```
   npx prisma migrate dev
   ```

4. Add the sample data. **This deletes all existing users, events and bookings first.**

   ```
   npm run seed
   ```

5. Start the backend:

   ```
   npm run dev
   ```

Open <http://localhost:5000/api/health> to check that it is running.

### Sample accounts

| Role | Email | Password |
| --- | --- | --- |
| Student | `student@kln.ac.lk` | `password123` |
| Organizer | `organizer@kln.ac.lk` | `organizer123` |

These are for development only.

## 2. Mobile app

Keep the backend running, and use a second terminal in the main folder.

```
npm install
npx expo start
```

### On a phone

1. Install the version of Expo Go for **SDK 57** from <https://expo.dev/go>. Other versions cannot open this project.
2. Connect the phone and the computer to the same Wi-Fi.
3. Scan the QR code in the terminal: with Expo Go on Android, or with the camera on an iPhone.

### On an emulator or in the browser

Press `a` in the terminal for the Android emulator, or `w` for the browser.

### How the app finds the backend

During development the app looks for the backend on the computer that runs Expo, on port 5000. If the backend runs somewhere else, copy `.env.example` to `.env` in the main folder, set `EXPO_PUBLIC_API_URL`, and restart Expo.

## 3. Tests

| Part | Folder | Command | Needs PostgreSQL |
| --- | --- | --- | --- |
| Mobile app | main folder | `npm test` | No |
| Backend | `backend` | `npm test` | Yes |

The backend tests use the database in `DATABASE_URL`. They create their own records and remove them afterwards.

`npm run typecheck` checks the types in either folder.

## Common problems

| Problem | Solution |
| --- | --- |
| "Database connection failed" | Check that PostgreSQL is running and that the password in `DATABASE_URL` is correct. |
| "JWT_SECRET must be set" | Add `JWT_SECRET` to `backend/.env` and start the backend again. |
| "Could not reach the EventHub server" on a phone | Check that the backend is running, that both devices use the same Wi-Fi, and that the firewall allows Node.js. |
| The phone cannot connect on university Wi-Fi | Such networks often keep devices apart. Turn on the phone's hotspot and connect the computer to it. |
| Expo Go says the project is incompatible | Install Expo Go for SDK 57, as described above. |
