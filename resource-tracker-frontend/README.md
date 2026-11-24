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
### Users, departments, teams, and resources

The management pages and API clients follow the endpoint and DTO contracts in
the Resource Tracker API document:

| Area | Frontend operations and documented request fields |
| --- | --- |
| Users | `GET /users` uses paged results. `POST /users` sends required `username`, `email`, `firstName`, `lastName`, and `role`, plus optional `middleName`, `position`, `phone`, `address`, `title`, and `departmentId`. `teamIds` is optional and is omitted when no assignment is made. Profile edits and role/status changes use `PUT /users/{id}` with `firstName`, `middleName`, `lastName`, `position`, `phone`, `address`, `title`, `role`, and/or `active`. Setup email resend uses `POST /users/{id}/resend-setup`. |
| Departments | `GET /departments` and `GET /departments/{id}` support the documented role-specific response. Creation uses `POST /departments` with `name` and optional `description`. Managing Directors edit with `PUT /departments/{id}` using `name`, `description`, `active`, and a selected `managerId`. |
| Teams | `GET /teams` and team-member lists use their documented response shapes. Creation uses `POST /teams` with `name`, `departmentId`, `managerId`, optional `description`, `projectIds`, and `memberUsernames`. Updates use `PUT /teams/{id}` with optional `name`, `departmentId`, `managerId`, `projectIds`, `memberUsernames`, and `isActive`. Membership add, transfer, and removal use the documented username-based routes and request fields. |
| Resources | `GET /resources` is paged; details and movement history use their documented GET routes. Creation uses `POST /resources` with `name`, `type`, `category`, `unitOfMeasure`, and optional `description`, `quantity`, `location`, `reorderLevel`, and `preferredVendorId`. Updates use `PUT /resources/{id}` with the supported optional resource fields, including `departmentId`, `preferredVendorId`, and `active`. Stock correction uses `POST /resources/{id}/corrections` with `newQuantity` and `reason`. |

Paged collection responses use the same zero-based shape throughout the
frontend and backend: `content`, `page`, `size`, `totalElements`, and
`totalPages`. The resource list, user list, team list, and department list send
the backend `page` and `size` values directly and use the returned pagination
metadata for their controls. Team-member GETs are documented as lists, not
`PagedResponse` objects, so the member views do not send page parameters or
render pagination controls.

ID-valued request fields are kept as internal select values rather than shown
as numbers. The visible choices are names loaded from the relevant GET routes:
departments and team/project references for team forms; a department and
department-manager choice for department updates; departments for user forms;
and departments/vendors for resource updates. Request-form resource, project,
team, and vendor references are selected by readable names while their IDs are
retained for the request payload. The current authenticated department manager
is used as the required manager reference when creating a team, avoiding an
unsupported user-list lookup for that role.

Forms expose the fields relevant to their operation: user create and profile
update fields match their respective DTOs; department creation is limited to
its two request fields while update exposes its optional fields; team create
and update include description, projects, member usernames, and active state;
and resource create/update/correction use separate forms for their distinct
request bodies. Response-only resource quantities and history are shown as
details, not editable identifiers.

The documentation does not define DELETE endpoints for user accounts,
departments, teams, or resources. User deactivation/reactivation therefore
uses `PUT /users/{id}` with `active`; team membership removal is the documented
`DELETE /teams/{id}/members/{username}` operation. ADMIN user management and
department lookup are exposed, but ADMIN is not given team or inventory
controls. Managing Directors can manage users, departments, and resources;
Department Managers manage teams within their assigned department. Backend
authorization remains authoritative; frontend visibility is not an
authorization boundary. Password strength and code expiry must also be
enforced by the API, not only by frontend validation.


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
