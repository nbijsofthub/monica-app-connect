# Monica App Connect

A cross-platform Android and iOS mobile app for Monica Classic Apartment, built with a shared Angular app and Capacitor native shells. The same codebase can also run as a website.

## Technology stack

| Area | Technology | Why it is used |
|---|---|---|
| Front end | Angular 22 standalone components and Router | Organizes the dashboard, directory, and admin features into maintainable pages, with client-side navigation and route guards. |
| Language | TypeScript 6 | Adds static types to resident, flat, vehicle, and account data, helping catch errors during development. |
| Forms | Angular Forms | Supports the data-entry screens and their validation and state binding. |
| Styling | Responsive CSS | Keeps the directory and admin workflows usable on both phone and desktop screen sizes. |
| Native mobile apps | Capacitor 9 for Android and iOS | Packages the shared Angular interface in native Android/iOS projects and provides a path to native device APIs through plugins. |
| API | ASP.NET Core 10 Web API | Provides one authenticated HTTPS service for the website, Android app, and iOS app. |
| Persistence | Entity Framework Core 10 with Azure SQL | Stores the shared society record durably and detects conflicting edits from different devices. SQLite is used only for local development. |
| Authentication | JWT bearer tokens and ASP.NET password hashing | Verifies accounts on the server, stores password hashes rather than passwords, and protects admin-only changes. |
| Development and builds | Node.js 24+, npm, and Angular CLI | Installs dependencies, runs the local development server, and creates the web assets used by both the website and mobile apps. |
| Web hosting | Static web hosting plus a separately hosted API | Lets the Angular site remain static while all shared data and authentication are handled by the API. |

The mobile apps use a native shell with the Angular interface running inside a WebView. The API is the shared source of truth; the apps keep only the signed-in bearer token on the device.

## Run the API locally

The API uses a local SQLite database by default when running in Development. From the repository root, configure local-only secrets (choose your own administrator password):

```powershell
$jwtKey = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
dotnet user-secrets set "Jwt:SigningKey" $jwtKey --project server\Monica.Api
dotnet user-secrets set "BootstrapAdmin:Username" "admin" --project server\Monica.Api
dotnet user-secrets set "BootstrapAdmin:Password" "<your-password-of-at-least-12-characters>" --project server\Monica.Api
dotnet run --project server\Monica.Api --launch-profile http
```

The first run creates the local database and administrator account. The password is hashed in the database; secrets are kept in the per-user .NET Secret Manager and are not committed.

## Run the app locally

In a second terminal at the repository root:

```powershell
npm install
npm start
```

Open `http://localhost:4200` and sign in with the administrator username and password configured above. On the first administrator sign-in, the API initializes society data from this browser's previous local data when available, otherwise it loads the sample society. Resident accounts must be created by the administrator.

### Open the development site on a phone over Wi-Fi

This tests the responsive website in the phone's browser; it does not install the Android/iOS app. Keep the API and Angular development server running.

1. Connect the computer and phone to the same trusted Wi-Fi network. Avoid guest Wi-Fi or networks that block communication between devices.
2. From the project folder on the computer, start Angular so other devices on the network can reach it:

   ```powershell
   npm start -- --host 0.0.0.0 --port 4200
   ```

3. If needed, restart the API so it listens on the network interface:

   ```powershell
   dotnet run --project server\Monica.Api --launch-profile http --urls http://0.0.0.0:5102
   ```

4. If Windows Firewall prompts you, allow Node.js and the API on **Private networks**.
5. On Windows, run `ipconfig` and find the **IPv4 Address** for the active Wi-Fi adapter (for example, `192.168.1.25`).
6. On the phone, open `http://192.168.1.25:4200`, replacing the example address with the computer's IPv4 address. The Angular development proxy forwards `/api` requests to the computer's API.

Keep both servers running while testing and press `Ctrl+C` to stop each one.

## Configure the API for deployment

The API reads configuration from environment variables or a secret store; no database credentials or signing keys belong in source control. For Azure App Service, configure:

- `Database__Provider=SqlServer`
- `ConnectionStrings__Default` with the Azure SQL connection string (prefer managed identity or a secret store).
- `Jwt__SigningKey` with a randomly generated secret of at least 32 bytes.
- `BootstrapAdmin__Username` and `BootstrapAdmin__Password` before the database's first startup. The initial password is hashed; changing these settings later does not reset an existing account.
- `Cors__AllowedOrigins__0`, `Cors__AllowedOrigins__1`, etc. with the exact deployed website origin and Capacitor origins needed by the mobile apps.

The API applies the checked-in SQL Server EF migration on startup. It refuses to use the local SQLite provider outside Development. Host the web app and API with HTTPS. If they use different domains, set `apiBaseUrl` in `public/app-config.json` to the API origin (for example, `https://api.example.com`, without `/api`) and rebuild/redeploy the web or native app. Leave it empty when a same-origin reverse proxy forwards `/api`.

The database stores one versioned society document containing phases, wings, flats, residents, vehicles, colors, and notifications. The existing admin screens still add, edit, and remove each of these objects; the API commits the resulting society update atomically and returns a conflict instead of silently overwriting a newer edit. For a society of about 100 flats, this keeps the implementation simple without sacrificing cross-device consistency.

JSON remains available for backup import/export. It is not the live writable database file: writing a bundled JSON asset from an installed app would not synchronize users or devices.

## Build and run Android/iOS apps

The repository includes Capacitor native projects in `android/` and `ios/`.

### Android

Install Android Studio 2026.1.4 or later and an Android SDK (API 26 or later), then from the repository root run:

```powershell
# Set apiBaseUrl in public/app-config.json to your HTTPS API origin before packaging.
npm run android:sync
npm run android:open
```

In Android Studio, select an emulator or connected device and run the app. For a physical Android phone, enable Developer options and USB debugging, connect it to the computer, and approve the debugging prompt. You can also use `npm run android:run` when the Android SDK and device/emulator are configured. The app bundles its web files, so the installed native app does not need the computer and phone to be on the same Wi-Fi.

#### Create an Android APK or AAB

After `npm run android:sync`, open the project in Android Studio with `npm run android:open`.

- For a quick test APK, choose **Build > Build Bundle(s) / APK(s) > Build APK(s)**. Android Studio creates `android/app/build/outputs/apk/debug/app-debug.apk`, which you can copy to an Android device and install.
- For a signed release, choose **Build > Generate Signed Bundle / APK**, then select **APK** or **Android App Bundle**. Create or select a signing keystore when prompted. Keep the keystore and passwords private and backed up; do not commit them to the repository.
- For Google Play distribution, choose **Android App Bundle (AAB)** unless the Play Console instructions for your release say otherwise.

### iOS

iOS apps must be built and signed on macOS with Xcode 27 or later (the Capacitor 9 requirement). From the repository root on the Mac, run:

```bash
npm install
npm run ios:sync
npm run ios:open
```

Select an iOS simulator or connected device in Xcode to run it. Publishing to the Apple App Store additionally requires Apple signing and developer account setup. This Windows development environment cannot build or run the iOS app.

#### Create an iOS IPA

Apple devices do not use APK files. The iOS package is an `.ipa`. After syncing on a Mac, open the project in Xcode, select the **App** scheme and a generic iOS device, then choose **Product > Archive**. In the Organizer window, choose **Distribute App** and follow the signing and export steps for development, ad hoc testing, or App Store Connect. App Store and TestFlight distribution require Apple signing and developer account setup.

After changing Angular code, run the matching platform `*:sync` command to rebuild the web assets and copy them into the native project.

## Build

```powershell
npm run build
```

The deployable files are written to `dist/monica-app/browser`. For Azure Static Web Apps, set the app location to `/`, leave API location blank when the API is hosted separately, and set output location to `dist/monica-app/browser`. Configure the allowed website origin in the API CORS settings.

## Data storage

The API persists the society document and account credentials in the configured database. Passwords are hashed and are never included in the society response or JSON export. Existing `monica-society-data` in a browser is migrated to a newly initialized database when an administrator first signs in from that browser; when the database already contains society data, the API remains authoritative. Export a JSON backup before making a manual import that replaces shared data.

The API endpoints are rooted at `/api`: `POST /auth/login`, `GET /auth/me`, `PUT /auth/profile`, `GET /society`, `POST /society/initialize`, `PUT /society`, and notification read endpoints. All society data endpoints require a valid token; only administrators can initialize or edit the shared society record.
