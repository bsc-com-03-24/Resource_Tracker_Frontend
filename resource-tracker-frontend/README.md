# Resource Tracker Frontend

## About the Project

Resource Tracker is a web application for managing resource requests within an organization. It will allow teams to submit requests and managers to review, approve, or reject them.

This repository contains the frontend of the application.

## Technologies Used

* Next.js
* React
* TypeScript
* Tailwind CSS
* ESLint
* Prettier

## Project Structure

```text
app/
  (team-lead)/
  (department-manager)/
  (managing-director)/
  layout.tsx
  page.tsx
  globals.css

components/
  ui/
  dashboard/
  inventory/
  layout/
  notifications/
  requests/

hooks/
lib/
mocks/
types/
public/
```

* `app/` contains the pages and layouts.
* `components/` contains reusable UI and feature components.
* `hooks/` contains custom React hooks.
* `lib/` contains helper functions and shared utilities.
* `mocks/` contains sample data used during development.
* `types/` contains shared TypeScript types.
* `public/` contains static files such as images and icons.

## Getting Started

Make sure Node.js and npm are installed.

Clone the repository, open the project folder in your terminal, and install the dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Backend API

The frontend uses the Resource Tracker API at `http://localhost:8080` by default.
The Next.js API routes proxy authenticated requests and keep access and refresh
tokens in HttpOnly cookies.

Password setup and recovery use the API's single-use eight-digit code flow.
Changing a password while signed in uses `POST /auth/change-password` through
the authenticated `/api/v1` proxy. The backend should accept
`{ "currentPassword": "…", "newPassword": "…" }`, verify the current password
against the authenticated account, and return a successful 2xx response only
after persisting the new password. Password reset remains on the login page and
uses the existing code flow.
User creation, role changes, deactivation, and setup-resend endpoint contracts
must be confirmed against the backend implementation. The frontend restricts
the Users page to ADMIN; the API must enforce the same authorization for user
management operations. Hiding links or client-side route checks is not an
authorization boundary. Password strength and code expiry must also be enforced
by the API, not only by frontend validation.


## Working on the Project

* Use TypeScript when writing application code.
* Follow the project's ESLint and Prettier configurations.
* Keep reusable components in the appropriate folders.
* Test your changes before opening a pull request.
* Coordinate changes to shared files with the rest of the team.


Planned Pages

The application will have dashboards and pages for the following roles:

Team Lead
Department Manager
Managing Director

Other planned pages include:

Login
Registration
User Profile
Resource Requests
Inventory
Audit Log
Components

## Documentation

* [Next.js](https://nextjs.org/docs)
* [React](https://react.dev/)
* [TypeScript](https://www.typescriptlang.org/docs/)
* [Tailwind CSS](https://tailwindcss.com/docs)
