# AutoLog

AutoLog is a mobile vehicle logbook built for the SoftUni React Native exam. It brings vehicle information, maintenance records, reminders and expenses into one place.

## Download APK

**Pending publication.** The planned Android release is v1.0.0. The download will be available after the APK is attached to the GitHub Release.

Planned download: [AutoLog-v1.0.0.apk](https://github.com/Hik0lai/AutoLog/releases/download/v1.0.0/AutoLog-v1.0.0.apk)

Once published, download the APK to an Android device, open it and approve installation from the downloading app if Android asks. The standalone APK runs without Expo Go or a development server. Access to Supabase requires an internet connection.

## Main Features

- Manage several vehicles and attach a photo to each one.
- Record servicing, repairs, expenses and fuel purchases in EUR.
- Track maintenance by date, mileage or both, and mark reminders as completed.
- Review recent activity, monthly spending and average fuel consumption.
- Use the interface in Bulgarian or English. AutoLog remembers the selected language.

## Technology Stack

| Area | Tools |
| --- | --- |
| Application | JavaScript, React 19, React Native 0.88, Expo SDK 58 |
| Navigation | React Navigation with bottom tabs and native stacks |
| Backend | Supabase Auth, PostgreSQL and Storage |
| Local persistence and translation | AsyncStorage, i18next and react-i18next |
| Device features | Expo ImagePicker, native date picker and React Native Safe Area Context |

## Project Structure

```text
App.js                 App startup and root providers
app.json               Expo and Android configuration
.env.example           Required environment variable names
src/
  navigation/          Auth stack, main tabs and nested stacks
  screens/             Lists, details, forms, dashboard and profile
  components/          Shared alerts, recent activity and fuel statistics
  context/             Authentication state
  services/            Supabase client and data access
  i18n/                Language setup and BG/EN dictionaries
  constants/           Colors, typography and layout styles
  utils/               Formatting, reminder status and fuel calculations
```

## Installation and Setup

Use Node.js 24 and npm. The lockfile was checked with `npm ci --dry-run` on Node.js 24.21.0 and npm 11.19.0. A full clean installation was not tested.

```sh
git clone https://github.com/Hik0lai/AutoLog.git
cd AutoLog
npm ci
```

`npm ci` installs the locked dependency versions. The dry run passed with legacy peer dependency handling disabled. If PowerShell blocks the npm script shim, use `npm.cmd ci`.

Copy `.env.example` to `.env` in the project root. Replace the placeholders with the URL and publishable client key for a configured Supabase project.

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_public_key
```

`.env` is ignored by Git. Expo includes `EXPO_PUBLIC_` values in the client bundle, so use a publishable key and keep server-side keys outside the app.

An independent Supabase project needs the tables, relationships, and policies described in [Data Source & Backend](#6-data-source--backend), as well as email/password authentication. If email confirmation is enabled, configure the redirect allowlist for `autolog://auth/callback`. This repository does not include SQL migrations. An empty Supabase project is insufficient.

## Running the Application

```sh
npm start
```

- On a physical Android device, open the QR code in an Expo Go version compatible with SDK 58. Keep the computer and device on the same network.
- On an Android emulator, start the emulator and press `a` in the Expo terminal. `npm run android` starts Expo with the Android target.

## Functional Guide

### 1. Project Overview

- **Application name:** AutoLog
- **Category:** Vehicle maintenance and expense tracking

AutoLog helps drivers keep a history of each vehicle's maintenance and running costs. A driver can find past work, track upcoming deadlines and review fuel costs and consumption without keeping separate notes or spreadsheets.

### 2. User Access & Permissions

- **Guest:** Can open Login and Register, navigate between them and submit those forms. The garage, records and profile are available after authentication.
- **Authenticated user:** Can open Dashboard, Garage, Reminders, Expenses and Profile. Users can view, create, edit and delete their vehicles, service records, reminders and expenses, and mark reminders as completed or active again.
- **Ownership:** Records belong to the signed-in user. Client queries scope records by user ID. Owner-only access depends on the database and storage policies configured in Supabase.

### 3. Authentication & Session Handling

At startup, AutoLog initializes localization and asks Supabase for the stored session with `getSession()`. A loading screen is shown while the session is being checked. `AuthProvider` also listens for authentication state changes.

Users log in with email and password or register with their full name, email and password. If Supabase requires email confirmation, AutoLog displays instructions and returns to Login. The user confirms the address from the email and signs in. When Supabase returns an authenticated session, the root navigator opens the main tabs.

Supabase persists the session in AsyncStorage and is configured to refresh tokens. After a restart, a valid session is restored and the user can continue in the main app. Signing out from Profile clears the session and returns the user to the authentication stack.

### 4. Navigation Structure

`RootNavigator` shows `AuthStackNavigator` for guests and `MainTabNavigator` for signed-in users. The main navigator uses bottom tabs, with native stacks for Garage, Reminders and Expenses.

| Navigator or tab | Reachable routes and screen components |
| --- | --- |
| `AuthStackNavigator` | `Login` → `LoginScreen`; `Register` → `RegisterScreen` |
| `MainTabNavigator` — `Начало` (Home) | `DashboardScreen` |
| `Гараж` (Garage) — `GarageStackNavigator` | `Vehicles` → `VehiclesScreen`; `VehicleForm` → `VehicleFormScreen`; `VehicleDetails` → `VehicleDetailsScreen`; `ServiceHistory` → `ServiceHistoryScreen`; `ServiceForm` → `ServiceFormScreen`; `ServiceDetails` → `ServiceDetailsScreen` |
| `Напомняния` (Reminders) — `RemindersStackNavigator` | `RemindersList` → `RemindersScreen`; `ReminderForm` → `ReminderFormScreen`; `ReminderDetails` → `ReminderDetailsScreen` |
| `Разходи` (Expenses) — `ExpensesStackNavigator` | `ExpensesList` → `ExpensesScreen`; `ExpenseForm` → `ExpenseFormScreen`; `ExpenseDetails` → `ExpenseDetailsScreen`; shared `ServiceDetails` and `ServiceForm` routes |
| `MainTabNavigator` — `Профил` (Profile) | `ProfileScreen` |

The four details screens are dynamic. Service History is also scoped to a selected vehicle. Form routes use optional record parameters to switch from creation to editing.

### 5. List-to-Details Flow

| List | What the user sees and does | Route parameters |
| --- | --- | --- |
| Vehicles | Browse vehicles with brand, model, registration and mileage. Tap a vehicle to see its photo, specifications and service history. | `Vehicles` sends `{ vehicle }` to `VehicleDetails`. |
| Service history | Browse one vehicle's service records, including service type, date and cost. Tap a record to view details. | `VehicleDetails` sends `{ vehicle }` to `ServiceHistory`. The list sends `{ record, vehicle }` to `ServiceDetails`. |
| Reminders | Filter active, completed or all reminders. Tap a reminder to view its vehicle, deadlines and status. | `RemindersList` sends `{ reminderId }` to `ReminderDetails`, which fetches the selected record. |
| Expenses | Review totals and filter by vehicle, period and category. Tap an ordinary expense to view its details, or tap a row marked “From service history” to open the original service record in the Expenses tab. | `ExpensesList` sends `{ expenseId }` to `ExpenseDetails` or the original `{ record, vehicle }` to `ServiceDetails`. |

Dashboard's Recent Activity also opens expense details with `{ expenseId }` or service details with `{ record, vehicle }`.

### 6. Data Source & Backend

`src/services/supabase.js` initializes the Supabase client. The services in `src/services/` perform real network requests to Supabase Auth, PostgreSQL and Storage.

- PostgreSQL tables are `vehicles`, `service_records`, `reminders` and `expenses`. Service records, reminders and expenses are linked to vehicles.
- Row Level Security is enabled on all four tables. Policies allow authenticated users to read, insert, update and delete only their own rows. Client-side user filters complement these policies.
- The private `vehicle-images` bucket stores photos under user-specific paths. Owner-only storage policies restrict authenticated users to their own files. The vehicle row stores the object path in `image_url`, and the app requests a temporary signed URL for display.

### 7. Data Operations (CRUD)

| Record | Read | Create and update | Delete |
| --- | --- | --- | --- |
| Vehicles | Load the Garage list and refresh the selected vehicle's details. | Add a vehicle or edit its data and photo. | Delete the vehicle from its details screen after confirmation. |
| Service records | Load the selected vehicle's service history. | Add or edit a dated service entry with mileage and optional cost and description. | Delete from service details after confirmation. |
| Reminders | Load the reminder list and fetch details by ID. | Add or edit a reminder. Mark it completed or reactivate it from details. | Delete from reminder details after confirmation. |
| Expenses | Load expenses and service costs together and fetch ordinary expense details by ID. | Add or edit an ordinary expense, including fuel or charging entries. Edit a service-origin row through its service details. Saving updates the original service record and returns to its updated details. | Delete from the corresponding details screen after confirmation. Service-origin deletion removes the original service record. |

After a successful save or delete, lists fetch data again when they regain focus. Expenses recalculates totals and preserves the selected filters when returning from service details. Pull down in Vehicles, Service History, Reminders or Expenses to request fresh data. Loading indicators show progress during fetches or refreshes. Errors appear in alerts or dedicated error states, depending on the screen.

### 8. Forms & Validation

| Form | Controls and validation |
| --- | --- |
| Login | Email field and masked password field. Both are required. |
| Registration | Name, email, masked password and confirmation are required. The email must match the expected format. The password needs at least eight characters, one uppercase Latin letter and one digit. The two passwords must match. |
| Vehicle creation and editing | Text and number fields, fuel selectors and a photo picker. Brand, model, year, registration and mileage are required. The year must be an integer from 1900 through next year. Mileage must be a non-negative integer. |
| Service record creation and editing | Service-type selector, a date entered as `YYYY-MM-DD`, numeric mileage and optional description and cost. The date must exist on the calendar. Mileage is a required non-negative integer. An entered cost must be non-negative with up to two decimal places. |
| Reminder creation and editing | Vehicle and category selectors, title, optional notes, a date picker, numeric fields and switches for deadline options. Vehicle, category, title and at least one deadline are required. Date-only categories require a date. Mileage and applicable advance thresholds must be non-negative integers. Advance threshold settings are stored with the reminder. |
| Expense creation and editing | Vehicle and category selectors, a date picker, numeric fields and optional description. Vehicle and category are required. Ordinary amounts must be positive with up to two decimal places. Fuel entries require a fuel type and positive quantity and unit price with up to three decimal places. The total is calculated from quantity and unit price. Mileage, when entered, must be a non-negative integer and is required for a full-tank entry. A full-tank switch is available for non-electric fuel entries. |

The forms use keyboard-aware containers and scrollable content. Android uses keyboard resize mode, the status bar uses light icons, and the shared Safe Area boundary keeps content clear of the status bar and display cutouts.

### 9. List of All Application Forms

1. Login — `LoginScreen`.
2. Registration — `RegisterScreen`.
3. Vehicle creation and editing — `VehicleFormScreen`.
4. Service record creation and editing — `ServiceFormScreen`.
5. Reminder creation and editing — `ReminderFormScreen`.
6. Expense creation and editing — `ExpenseFormScreen`.

### 10. Native Device Features

In the vehicle form, Expo ImagePicker lets the user choose and crop an existing photo. Android opens the system picker without requesting access to the entire media library. On iOS, the form checks photo library permission and shows a message if access is denied.

The form previews the selected photo and uploads it to Supabase Storage when the vehicle is saved. The dashboard and vehicle details display saved photos using signed URLs. The user can also replace or remove the photo from the edit form.

### 11. Typical User Flow

1. Register, confirm the email address if prompted, then log in.
2. Add a vehicle in Garage and choose a photo.
3. Open the vehicle's service history and add an entry.
4. Create a maintenance reminder by date or mileage.
5. Record an ordinary expense and add fuel purchases with mileage and full-tank status when applicable.
6. Review monthly totals and recent activity on Dashboard. In Expenses, select the vehicle to see average fuel consumption once there are enough valid full-tank records for the same fuel type.
7. Switch between Bulgarian and English in Profile.
8. Restart the app to resume the session, or sign out from Profile.

### 12. Error & Edge Case Handling

- **Authentication:** Missing credentials, invalid credentials and sign-in failures show localized feedback. Registration errors and the email confirmation step are also shown to the user.
- **Invalid inputs:** Forms show field errors or alerts and stop the save. Delete actions ask for confirmation.
- **Network and backend errors:** Lists show an alert or an error state. Pull-to-refresh retries list requests, and failed saves or deletes report an error.
- **Empty or missing records:** Lists explain when no records or matching results exist. Reminder and expense details show a message when the selected record cannot be loaded.
- **Photos:** Cancelling the picker leaves the current photo in place. Selection, image read and upload failures show an error. When a saved photo is unavailable, the dashboard and vehicle details can show a placeholder.

## License

See the repository's [MIT license notice](LICENSE).
