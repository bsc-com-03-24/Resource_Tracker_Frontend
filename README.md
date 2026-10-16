# Resource_Tracker_Frontend

## Shared data contract and mock API

All frontend data shapes are defined in `resource-tracker-frontend/lib/types.ts`. Shared fixtures for users (including every role), departments, teams, requests, notifications, and inventory live in `lib/mock-data.ts`. Pages should load data through the typed functions in `lib/api.ts` instead of defining their own fixtures. Mock API calls are asynchronous and wait 350 ms to make loading states observable.

The mock login accepts the email address of any fixture user and any password. It returns that user or rejects with an error for an unknown email.

## Switching to the REST API

Keep the exported function signatures in `lib/api.ts` as the frontend contract. When the backend is ready, replace each function body with a `fetch` call to the corresponding endpoint, check HTTP errors, and return the decoded response using the existing types. Configure the API base URL through a public environment variable such as `NEXT_PUBLIC_API_BASE_URL`; remove the artificial delay and stop importing `mock-data.ts`. Pages can continue calling the same API functions, so the backend change does not require page-level data rewrites.

### Audit Trail

The Audit Trail page displays recorded system activities to support accountability and tracking. It provides a view of audit entries with relevant user, action, and timestamp information. The page includes filtering to help users find specific activities.

#### Navigation Menu Setup

The navigation menu provides links to the main application pages, including Dashboard, Requests, Inventory and Notifications etc. The active page is highlighted based on the current route. Navigation links use Next.js routing to direct users to the corresponding pages.

