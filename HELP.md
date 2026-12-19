# Monica Classic Apartment - Help and Test Guide

## Purpose

Monica Classic Apartment is a cross-platform Angular and Capacitor app backed by an ASP.NET Core API. Web, Android, and iOS clients share data through the configured database. SQLite is used only for local API development; deployed environments use Azure SQL.

## Sign-in

There are no built-in demo credentials. The administrator account is created from server-side `BootstrapAdmin` settings on the database's first startup. Administrators create resident accounts from **Admin Config** and provide each resident with their username and password.

## Master data and resident accounts

The Admin Config screen keeps setup and resident administration separate:

- **Master data** is a collapsible section for phases, wings, and flats, plus JSON backup actions.
- **Residents & accounts** is a separate collapsible section for flat vehicle assignments and owner/tenant account management.
- **Directory color coding** lets admins choose distinct colors for owners and tenants. Text labels remain visible so roles are not identified by color alone.

## Create or edit an owner/tenant account

1. Sign in as Admin.
2. Open **Admin Config**.
3. Expand **Residents & accounts**.
4. Under **Owner & tenant credentials**, select a flat and choose Owner or Tenant.
5. Enter the resident name, optional gender, phone, username, and an initial password of at least 6 characters. When editing an account, leave the password blank to keep its current password.
6. Select **Add resident & create account**.

Saving also updates the selected flat's owner or tenant details used by the directory. Residents must replace their initial password with a password of at least 12 characters at first sign-in before accessing society data. Admins can edit or disable accounts from the same section. Use **Vehicle assignments** to manage that flat's vehicles separately.

## Profile and notifications

After signing in, use the avatar menu in the top-right to edit the displayed name and phone number or sign out. A member's changes also update their resident account and corresponding flat contact in the shared database.

The bell shows an unread count when there are notifications. Creating a resident account generates an update for Admin and a welcome notification for that resident. Open the bell to read updates or mark all as read. Notifications are stored in the shared society data.

## Complete test cases

### Authentication

| ID | Test | Expected result |
|---|---|---|
| AUTH-01 | Log in using the configured administrator credentials | Dashboard opens; Admin Config is visible |
| AUTH-02 | Log in as a resident account created by Admin | Dashboard opens; Admin Config is absent |
| AUTH-03 | Enter invalid credentials | Login error appears |
| AUTH-04 | Member visits `/admin` directly | Redirected to Dashboard |
| AUTH-05 | Logout | Session is cleared and Login opens |
| AUTH-06 | Open avatar menu and edit profile | Name and phone can be saved; member contact details update in the directory |
| AUTH-07 | Create a resident account as Admin | Bell shows unread count; Admin sees account-created notice and new member sees welcome notice |
| AUTH-08 | Mark a notification read | Unread count decreases; Mark all read clears the remaining count |

### Configuration

| ID | Test | Expected result |
|---|---|---|
| CFG-01 | Add `Phase 3` | It appears in configuration and directory filters |
| CFG-02 | Rename a phase | Its name updates everywhere |
| CFG-03 | Add Wing C with 5 floors to a phase | Wing appears under that phase |
| CFG-04 | Delete a wing or phase | Data is removed after confirmation |
| CFG-05 | Generate flats for selected wing/floors | Correct flat numbers and types are created |
| CFG-06 | Refresh after changes or sign in on another device | Shared database changes persist |
| CFG-07 | Change Owner and Tenant colors in Admin Config | Directory cards and contact accents update and remain after refresh |

### Members and vehicles

| ID | Test | Expected result |
|---|---|---|
| MEM-01 | Add owner details and keep owner living | Tenant fields remain hidden and owner status saves |
| MEM-02 | Set owner not living | Tenant name and phone become required |
| MEM-03 | Add 2W and 4W vehicles | Enter vehicle type, name/model, registration, and optional photo; numbers normalize to uppercase without spaces |
| MEM-04 | Add an existing vehicle number | Duplicate warning appears and entry is prevented |
| MEM-05 | Remove a vehicle and save | Vehicle disappears from search |

### Directory and parking lookup

| ID | Test | Expected result |
|---|---|---|
| SRCH-01 | Search an exact registration | Matching flat, resident, and contact appear |
| SRCH-02 | Search lowercase or partial text such as `mh 12` or `1234` | Matching vehicles appear |
| SRCH-03 | Search `ZZ99XX0000` | Friendly no-result state appears |
| SRCH-04 | Tap a phone number | Device dialer opens with `tel:` |
| SRCH-05 | View as member | No add, edit, delete, or configuration controls appear |
| SRCH-06 | Combine Phase, Wing, Floor, and Flat Type filters | Only matching flats appear |
| SRCH-07 | Tap a 2W or 4W count on a flat card | Matching vehicle names and registration numbers expand; a photo appears when one has been added |
| SRCH-08 | Search dashboard by resident name, flat number, phone digits, or vehicle number | Matching flats show owner/current resident contacts, location, and vehicles |

### Backup and restore

| ID | Test | Expected result |
|---|---|---|
| DATA-01 | Export JSON | Download contains society, phases, wings, flats, residents, and vehicles; passwords are excluded |
| DATA-02 | Import a backup | The shared society data is replaced by the imported records |

## API and web deployment

Host the API separately from the static Angular site. Configure Azure SQL, JWT signing key, initial administrator credentials, and exact CORS origins using server-side app settings or a secret store. Set `apiBaseUrl` in `public/app-config.json` to the API's HTTPS origin when the site and API use different domains; leave it empty when a same-origin reverse proxy forwards `/api`.

See [README.md](./README.md) for local setup, network testing, API settings, and Android/iOS build instructions. The API applies its SQL Server migration at startup. JSON files are for backup import/export, not writable shared storage.
