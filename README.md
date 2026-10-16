# Resource_Tracker_Frontend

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
  (line-manager)/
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


## Working on the Project

* Use TypeScript when writing application code.
* Follow the project's ESLint and Prettier configurations.
* Keep reusable components in the appropriate folders.
* Test your changes before opening a pull request.
* Coordinate changes to shared files with the rest of the team.


Planned Pages

The application will have dashboards and pages for the following roles:

Team Lead
Line Manager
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


## Shared data contract and mock API

All frontend data shapes are defined in `resource-tracker-frontend/lib/types.ts`. Shared fixtures for users (including every role), departments, teams, requests, notifications, and inventory live in `lib/mock-data.ts`. Pages should load data through the typed functions in `lib/api.ts` instead of defining their own fixtures. Mock API calls are asynchronous and wait 350 ms to make loading states observable.

The mock login accepts the email address of any fixture user and any password. It returns that user or rejects with an error for an unknown email.

## Switching to the REST API

Keep the exported function signatures in `lib/api.ts` as the frontend contract. When the backend is ready, replace each function body with a `fetch` call to the corresponding endpoint, check HTTP errors, and return the decoded response using the existing types. Configure the API base URL through a public environment variable such as `NEXT_PUBLIC_API_BASE_URL`; remove the artificial delay and stop importing `mock-data.ts`. Pages can continue calling the same API functions, so the backend change does not require page-level data rewrites.
